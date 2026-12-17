/**
 * Capa de datos. SQLite embebido (sql.js) persistido en un único archivo.
 * Todas las tablas se exponen mediante una API pequeña y genérica; la UI no
 * conoce SQL, así que añadir campos o tablas no obliga a reescribirla.
 */
const fs = require('fs')
const path = require('path')

const COLUMNS = {
  categorias: ['id', 'nombre', 'grupo', 'padre_id', 'icono', 'orden'],
  estilos: ['id', 'nombre', 'descripcion', 'color', 'padre_id', 'orden'],
  prendas: [
    'id', 'nombre', 'categoria_id', 'color', 'color_hex', 'material', 'formalidad',
    'estilos', 'temporadas', 'ocasiones', 'tags', 'favorito', 'notas',
    'demo', 'uso_count', 'last_worn', 'created_at',
    'calor', 'frio', 'estetica',
  ],
  looks: ['id', 'estilo_id', 'nombre', 'descripcion', 'slots', 'favorito', 'demo'],
  conjuntos: [
    'id', 'nombre', 'estilo_id', 'look_id', 'ocasiones', 'temporadas',
    'notas', 'favorito', 'demo', 'created_at', 'calor', 'frio', 'estetica', 'matriz_id',
  ],
  matrices: [
    'id', 'nombre', 'estilo_id', 'familia', 'capas', 'temperatura',
    'calor', 'frio', 'estetica', 'notas', 'demo', 'orden', 'created_at',
  ],
  conjunto_prendas: ['conjunto_id', 'prenda_id', 'slot', 'orden'],
  fotos: ['id', 'entity_type', 'entity_id', 'path', 'orden'],
  usos: ['id', 'prenda_id', 'conjunto_id', 'fecha', 'nota'],
}

const JSON_COLS = {
  prendas: ['estilos', 'temporadas', 'ocasiones', 'tags'],
  looks: ['slots'],
  conjuntos: ['ocasiones', 'temporadas'],
  matrices: ['capas'],
}
const BOOL_COLS = {
  prendas: ['favorito', 'demo'],
  looks: ['favorito', 'demo'],
  conjuntos: ['favorito', 'demo'],
  matrices: ['demo'],
}
const DEFAULTS = {
  prendas: { formalidad: 3, uso_count: 0, calor: 0, frio: 0, estetica: 0 },
  estilos: { orden: 0 },
  categorias: { orden: 0 },
  fotos: { orden: 0 },
  conjunto_prendas: { orden: 0 },
  conjuntos: { calor: 0, frio: 0, estetica: 0 },
  matrices: { calor: 0, frio: 0, estetica: 0, orden: 0 },
}

const SCHEMA = `
CREATE TABLE IF NOT EXISTS categorias (id INTEGER PRIMARY KEY, nombre TEXT, grupo TEXT, padre_id INTEGER, icono TEXT, orden INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS estilos (id INTEGER PRIMARY KEY, nombre TEXT, descripcion TEXT, color TEXT, padre_id INTEGER, orden INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS prendas (id INTEGER PRIMARY KEY, nombre TEXT, categoria_id INTEGER, color TEXT, color_hex TEXT, material TEXT, formalidad INTEGER DEFAULT 3, estilos TEXT, temporadas TEXT, ocasiones TEXT, tags TEXT, favorito INTEGER DEFAULT 0, notas TEXT, demo INTEGER DEFAULT 0, uso_count INTEGER DEFAULT 0, last_worn TEXT, created_at TEXT, calor INTEGER DEFAULT 0, frio INTEGER DEFAULT 0, estetica INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS looks (id INTEGER PRIMARY KEY, estilo_id INTEGER, nombre TEXT, descripcion TEXT, slots TEXT, favorito INTEGER DEFAULT 0, demo INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS conjuntos (id INTEGER PRIMARY KEY, nombre TEXT, estilo_id INTEGER, look_id INTEGER, ocasiones TEXT, temporadas TEXT, notas TEXT, favorito INTEGER DEFAULT 0, demo INTEGER DEFAULT 0, created_at TEXT, calor INTEGER DEFAULT 0, frio INTEGER DEFAULT 0, estetica INTEGER DEFAULT 0, matriz_id INTEGER);
CREATE TABLE IF NOT EXISTS matrices (id INTEGER PRIMARY KEY, nombre TEXT, estilo_id INTEGER, familia TEXT, capas TEXT, temperatura TEXT, calor INTEGER DEFAULT 0, frio INTEGER DEFAULT 0, estetica INTEGER DEFAULT 0, notas TEXT, demo INTEGER DEFAULT 0, orden INTEGER DEFAULT 0, created_at TEXT);
CREATE TABLE IF NOT EXISTS conjunto_prendas (conjunto_id INTEGER, prenda_id INTEGER, slot TEXT, orden INTEGER DEFAULT 0, PRIMARY KEY (conjunto_id, prenda_id, slot));
CREATE TABLE IF NOT EXISTS fotos (id INTEGER PRIMARY KEY, entity_type TEXT, entity_id INTEGER, path TEXT, orden INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS usos (id INTEGER PRIMARY KEY, prenda_id INTEGER, conjunto_id INTEGER, fecha TEXT, nota TEXT);
CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT);
`

// Columnas añadidas después de la primera versión. CREATE TABLE IF NOT EXISTS no
// toca bases ya creadas, así que se aplican con ALTER TABLE al arrancar.
const MIGRATIONS = {
  prendas: {
    color_hex: 'TEXT',
    calor: 'INTEGER DEFAULT 0',
    frio: 'INTEGER DEFAULT 0',
    estetica: 'INTEGER DEFAULT 0',
  },
  conjuntos: {
    calor: 'INTEGER DEFAULT 0',
    frio: 'INTEGER DEFAULT 0',
    estetica: 'INTEGER DEFAULT 0',
    matriz_id: 'INTEGER',
  },
}

// Valoraciones y colores de las prendas de ejemplo. Las estrellas no clasifican:
// solo indican cómo de bien funcionan para el frío, el calor o la estética.
const PRENDA_META = {
  101: { color_hex: '#2f4a6b', frio: 2, calor: 3, estetica: 4 },
  102: { color_hex: '#1b1b1b', frio: 3, calor: 2, estetica: 4 },
  103: { color_hex: '#cbb28c', frio: 2, calor: 3, estetica: 4 },
  104: { color_hex: '#4a4f56', frio: 3, calor: 2, estetica: 4 },
  105: { color_hex: '#59633a', frio: 2, calor: 4, estetica: 4 },
  106: { color_hex: '#7b7f84', frio: 4, calor: 1, estetica: 5 },
  107: { color_hex: '#1f1f1f', frio: 1, calor: 2, estetica: 2 },
  108: { color_hex: '#7fa4c9', frio: 1, calor: 5, estetica: 4 },
  109: { color_hex: '#f4f1ea', frio: 1, calor: 4, estetica: 3 },
  110: { color_hex: '#171717', frio: 1, calor: 4, estetica: 3 },
  111: { color_hex: '#a9c6dd', frio: 2, calor: 3, estetica: 5 },
  112: { color_hex: '#f7f4ec', frio: 2, calor: 3, estetica: 5 },
  113: { color_hex: '#c8ae8a', frio: 3, calor: 3, estetica: 4 },
  114: { color_hex: '#1f2a44', frio: 4, calor: 1, estetica: 4 },
  115: { color_hex: '#4f5f3a', frio: 3, calor: 2, estetica: 4 },
  116: { color_hex: '#6e7278', frio: 5, calor: 1, estetica: 5 },
  117: { color_hex: '#b7b9b6', frio: 3, calor: 2, estetica: 3 },
  118: { color_hex: '#f2efe7', frio: 1, calor: 3, estetica: 4 },
  119: { color_hex: '#141414', frio: 2, calor: 2, estetica: 5 },
  120: { color_hex: '#6b4a33', frio: 4, calor: 1, estetica: 4 },
  121: { color_hex: '#f8f5ee', frio: 2, calor: 2, estetica: 3 },
  122: { color_hex: '#7a5236', frio: 2, calor: 2, estetica: 4 },
  123: { color_hex: '#efeee8', frio: 2, calor: 3, estetica: 4 },
}

const CONJUNTO_META = {
  1: { frio: 2, calor: 4, estetica: 4 },
  2: { frio: 3, calor: 3, estetica: 5 },
  3: { frio: 3, calor: 3, estetica: 4 },
  4: { frio: 3, calor: 3, estetica: 4 },
  5: { frio: 4, calor: 2, estetica: 4 },
  6: { frio: 4, calor: 2, estetica: 5 },
  7: { frio: 5, calor: 1, estetica: 5 },
  8: { frio: 3, calor: 2, estetica: 3 },
  9: { frio: 3, calor: 2, estetica: 3 },
  10: { frio: 5, calor: 1, estetica: 5 },
  11: { frio: 2, calor: 4, estetica: 5 },
  12: { frio: 4, calor: 2, estetica: 4, matriz_id: 4 },
  13: { frio: 2, calor: 4, estetica: 4, matriz_id: 7 },
}

function encode(table, obj) {
  const out = {}
  for (const col of COLUMNS[table]) {
    let v = obj[col] !== undefined ? obj[col] : DEFAULTS[table]?.[col]
    if (JSON_COLS[table]?.includes(col)) v = JSON.stringify(v || [])
    else if (BOOL_COLS[table]?.includes(col)) v = v ? 1 : 0
    else if (v === undefined) v = null
    out[col] = v
  }
  return out
}

function decode(table, row) {
  const out = { ...row }
  for (const col of JSON_COLS[table] || []) {
    try { out[col] = JSON.parse(row[col] || '[]') } catch { out[col] = [] }
  }
  for (const col of BOOL_COLS[table] || []) out[col] = !!row[col]
  for (const [col, def] of Object.entries(DEFAULTS[table] || {})) if (out[col] == null) out[col] = def
  return out
}

class Database {
  constructor(SQL, db, dataDir) {
    this.SQL = SQL
    this.db = db
    this.dataDir = dataDir
    this.file = path.join(dataDir, 'luquing.sqlite')
    this.fotosDir = path.join(dataDir, 'fotos')
    fs.mkdirSync(this.fotosDir, { recursive: true })
    // Cargar la base existente. Sin esto cada arranque volvía a sembrar los
    // datos de ejemplo y se perdían los cambios del usuario.
    if (fs.existsSync(this.file)) {
      try {
        const bytes = fs.readFileSync(this.file)
        if (bytes.length) this.db = new SQL.Database(bytes)
      } catch (e) {
        console.error('No se pudo abrir la base de datos, se crea una nueva:', e)
      }
    }
    this.db.run(SCHEMA)
    this.migrate()
    if (this.queryAll('SELECT COUNT(*) AS n FROM estilos')[0].n === 0) this.seed()
    // Las matrices se siembran una sola vez: tras «Borrar datos de ejemplo» no
    // deben reaparecer en el siguiente arranque. En bases v1 se siembran al
    // actualizar porque la marca todavía no existe.
    if (!this.getMeta('matrices_seeded')) {
      if (this.queryAll('SELECT COUNT(*) AS n FROM matrices')[0].n === 0) this.seedMatrices()
      this.setMeta('matrices_seeded', '1')
    }
    this.persist()
  }

  getMeta(key) {
    const row = this.queryAll('SELECT value FROM meta WHERE key=?', [key])[0]
    return row ? row.value : null
  }

  setMeta(key, value) {
    this.db.run('INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value', [key, String(value)])
  }

  migrate() {
    for (const [table, columns] of Object.entries(MIGRATIONS)) {
      const current = new Set(this.queryAll(`PRAGMA table_info(${table})`).map((r) => r.name))
      for (const [col, def] of Object.entries(columns)) {
        if (!current.has(col)) this.db.run(`ALTER TABLE ${table} ADD COLUMN ${col} ${def}`)
      }
    }
  }

  queryAll(sql, params = []) {
    const stmt = this.db.prepare(sql)
    if (params.length) stmt.bind(params)
    const rows = []
    while (stmt.step()) rows.push(stmt.getAsObject())
    stmt.free()
    return rows
  }

  persist() {
    const bytes = this.db.export()
    const tmp = this.file + '.tmp'
    fs.writeFileSync(tmp, Buffer.from(bytes))
    fs.renameSync(tmp, this.file)
  }

  list(table) {
    if (!COLUMNS[table]) throw new Error('Tabla desconocida: ' + table)
    return this.queryAll(`SELECT * FROM ${table}`).map((r) => decode(table, r))
  }

  all() {
    const out = {}
    for (const table of Object.keys(COLUMNS)) out[table] = this.list(table)
    return out
  }

  insert(table, obj) {
    const row = encode(table, obj)
    const hasId = obj.id !== undefined && obj.id !== null && COLUMNS[table].includes('id')
    const cols = COLUMNS[table].filter((c) => c !== 'id' || hasId)
    if (hasId) row.id = obj.id
    const sql = `INSERT INTO ${table} (${cols.join(',')}) VALUES (${cols.map(() => '?').join(',')})`
    this.db.run(sql, cols.map((c) => row[c] ?? null))
    this.persist()
    return hasId ? obj.id : this.queryAll('SELECT last_insert_rowid() AS id')[0].id
  }

  update(table, obj) {
    const current = this.queryAll(`SELECT * FROM ${table} WHERE id = ?`, [obj.id])[0]
    if (!current) return false
    const merged = { ...decode(table, current), ...obj }
    const row = encode(table, merged)
    const cols = COLUMNS[table].filter((c) => c !== 'id')
    this.db.run(`UPDATE ${table} SET ${cols.map((c) => c + '=?').join(',')} WHERE id=?`, [...cols.map((c) => row[c] ?? null), obj.id])
    this.persist()
    return true
  }

  remove(table, id) {
    const n = Number(id)
    if (table === 'prendas') {
      this.db.run('DELETE FROM conjunto_prendas WHERE prenda_id=?', [n])
      this.db.run("DELETE FROM fotos WHERE entity_type='prenda' AND entity_id=?", [n])
    } else if (table === 'conjuntos') {
      this.db.run('DELETE FROM conjunto_prendas WHERE conjunto_id=?', [n])
      this.db.run("DELETE FROM fotos WHERE entity_type='conjunto' AND entity_id=?", [n])
      this.db.run('DELETE FROM usos WHERE conjunto_id=?', [n])
    } else if (table === 'looks') {
      this.db.run('UPDATE conjuntos SET look_id=NULL WHERE look_id=?', [n])
    } else if (table === 'matrices') {
      this.db.run('UPDATE conjuntos SET matriz_id=NULL WHERE matriz_id=?', [n])
      this.db.run("DELETE FROM fotos WHERE entity_type='matriz' AND entity_id=?", [n])
    }
    this.db.run(`DELETE FROM ${table} WHERE id=?`, [n])
    this.persist()
    return true
  }

  setConjuntoPrendas(conjuntoId, items) {
    this.db.run('DELETE FROM conjunto_prendas WHERE conjunto_id=?', [Number(conjuntoId)])
    items.forEach((it, i) => {
      this.db.run('INSERT OR REPLACE INTO conjunto_prendas (conjunto_id, prenda_id, slot, orden) VALUES (?,?,?,?)', [
        Number(conjuntoId), Number(it.prenda_id), it.slot || 'accesorios', i,
      ])
    })
    this.persist()
  }

  addFoto(filename, entityType, entityId) {
    const id = this.insert('fotos', { entity_type: entityType, entity_id: Number(entityId), path: filename, orden: 0 })
    return id
  }

  removeFoto(id) {
    const foto = this.list('fotos').find((f) => f.id === Number(id))
    this.db.run('DELETE FROM fotos WHERE id=?', [Number(id)])
    this.persist()
    if (foto) {
      const full = path.join(this.fotosDir, path.basename(foto.path))
      try { fs.unlinkSync(full) } catch {}
    }
  }

  saveFoto(dataUrl) {
    const match = /^data:image\/([a-zA-Z0-9+.-]+);base64,(.*)$/s.exec(dataUrl || '')
    if (!match) throw new Error('Formato de imagen no soportado')
    const ext = match[1].toLowerCase() === 'jpeg' ? 'jpg' : match[1].slice(0, 5)
    const name = `${Date.now()}-${Math.random().toString(36).slice(2, 9)}.${ext}`
    fs.writeFileSync(path.join(this.fotosDir, name), Buffer.from(match[2], 'base64'))
    return name
  }

  readFoto(name) {
    const full = path.join(this.fotosDir, path.basename(name || ''))
    if (!fs.existsSync(full)) return null
    const ext = path.extname(full).slice(1).toLowerCase()
    const mime = ext === 'jpg' ? 'image/jpeg' : ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : ext === 'gif' ? 'image/gif' : 'image/svg+xml'
    return `data:${mime};base64,${fs.readFileSync(full).toString('base64')}`
  }

  addUso(conjuntoId, fecha, nota) {
    const cp = this.list('conjunto_prendas').filter((r) => r.conjunto_id === Number(conjuntoId))
    const when = fecha || new Date().toISOString()
    cp.forEach((r) => {
      this.db.run('INSERT INTO usos (prenda_id, conjunto_id, fecha, nota) VALUES (?,?,?,?)', [r.prenda_id, Number(conjuntoId), when, nota || null])
      this.db.run('UPDATE prendas SET uso_count = uso_count + 1, last_worn = ? WHERE id=?', [when, r.prenda_id])
    })
    this.persist()
    return cp.length
  }

  exportData() {
    return JSON.stringify({ app: 'Luquing', version: 1, exported_at: new Date().toISOString(), tables: this.all() }, null, 2)
  }

  importData(json) {
    const parsed = typeof json === 'string' ? JSON.parse(json) : json
    if (!parsed.tables) throw new Error('Archivo no válido')
    for (const table of Object.keys(COLUMNS)) this.db.run(`DELETE FROM ${table}`)
    for (const table of Object.keys(COLUMNS)) {
      for (const row of parsed.tables[table] || []) this.insert(table, row)
    }
    this.persist()
  }

  clearDemo() {
    const demoConjuntos = this.list('conjuntos').filter((c) => c.demo).map((c) => c.id)
    const demoLooks = this.list('looks').filter((l) => l.demo).map((l) => l.id)
    const demoMatrices = this.list('matrices').filter((m) => m.demo).map((m) => m.id)
    demoConjuntos.forEach((id) => this.remove('conjuntos', id))
    demoLooks.forEach((id) => this.remove('looks', id))
    demoMatrices.forEach((id) => this.remove('matrices', id))
    this.list('prendas').filter((p) => p.demo).forEach((p) => this.remove('prendas', p.id))
    this.persist()
  }

  // --- Datos iniciales: la taxonomía que pidió el usuario, ya ampliada ---
  seed() {
    const now = new Date().toISOString()
    const daysAgo = (d) => new Date(Date.now() - d * 86400000).toISOString()
    const cat = (id, nombre, grupo, padre_id, orden) => this.insert('categorias', { id, nombre, grupo, padre_id, orden })
    const est = (id, nombre, descripcion, color, padre_id, orden) => this.insert('estilos', { id, nombre, descripcion, color, padre_id, orden })
    const look = (id, estilo_id, nombre, descripcion, slots, favorito = 0) => this.insert('looks', { id, estilo_id, nombre, descripcion, slots, favorito, demo: 1 })
    const prenda = (id, nombre, categoria_id, color, material, formalidad, estilos, temporadas, ocasiones, uso_count, last_worn, favorito = 0, tags = []) =>
      this.insert('prendas', { id, nombre, categoria_id, color, material, formalidad, estilos, temporadas, ocasiones, tags, favorito, notas: '', demo: 1, uso_count, last_worn, created_at: now, ...(PRENDA_META[id] || {}) })
    const conjunto = (id, nombre, estilo_id, look_id, favorito = 0) =>
      this.insert('conjuntos', { id, nombre, estilo_id, look_id, ocasiones: ['Diario'], temporadas: ['Todo el año'], notas: '', favorito, demo: 1, created_at: now, ...(CONJUNTO_META[id] || {}) })
    const cp = (conjunto_id, items) => this.setConjuntoPrendas(conjunto_id, items.map(([prenda_id, slot]) => ({ prenda_id, slot })))

    cat(1, 'Pantalones largos', 'inferior', null, 1)
    ;[[11, 'Vaqueros'], [12, 'Chinos'], [13, 'Cargo'], [14, 'De traje'], [15, 'De chándal']].forEach(([i, n], k) => cat(i, n, 'inferior', 1, k))
    cat(2, 'Pantalones cortos', 'inferior', null, 2)
    ;[[21, 'Bermudas'], [22, 'Shorts'], [23, 'Shorts de chándal']].forEach(([i, n], k) => cat(i, n, 'inferior', 2, k))
    cat(3, 'Camisetas y camisas', 'torso', null, 3)
    ;[[31, 'Camisetas'], [32, 'Camisas'], [33, 'Polos'], [34, 'Sobrecamisas'], [35, 'Jerséis'], [36, 'Trajes']].forEach(([i, n], k) => cat(i, n, 'torso', 3, k))
    cat(4, 'Chaquetas y abrigos', 'capas', null, 4)
    ;[[41, 'Chaquetas ligeras'], [42, 'Bomber'], [43, 'Chaquetas de paño'], [44, 'Abrigos'], [45, 'Plumas'], [46, 'Sudaderas']].forEach(([i, n], k) => cat(i, n, 'capas', 4, k))
    cat(5, 'Calzado', 'calzado', null, 5)
    ;[[51, 'Zapatillas'], [52, 'Zapatos formales'], [53, 'Botines'], [54, 'Sandalias']].forEach(([i, n], k) => cat(i, n, 'calzado', 5, k))
    cat(6, 'Detalles', 'accesorios', null, 6)
    ;[[61, 'Calcetería'], [62, 'Cinturones'], [63, 'Relojes'], [64, 'Gorras'], [65, 'Bolso y mochila'], [66, 'Gafas']].forEach(([i, n], k) => cat(i, n, 'accesorios', 6, k))

    est(1, 'Casual', 'El día a día. Vaqueros, camisetas, chinos y zapatillas.', '#718d77', null, 1)
    est(2, 'Casual urbano', 'Camiseta o camisa con vaqueros y zapatillas.', '#87a48e', 1, 1)
    est(3, 'Arreglado informal', 'Un paso más: sobrecamisas, jerséis y buenos zapatos.', '#ab8c62', 1, 2)
    est(4, 'Cargo / utilitario', 'Cargo, bomber y botines. Cómodo con intención.', '#8b9164', 1, 3)
    est(5, 'Formal', 'Camisa, pantalón de traje y zapato. Dos extremos: clásico y moderno.', '#41536c', null, 2)
    est(6, 'Formal clásico', 'Traje, camisa blanca y zapato negro.', '#35445c', 5, 1)
    est(7, 'Formal moderno', 'Camisa con chinos, sin corbata pero impecable.', '#5f7392', 5, 2)
    est(8, 'Formal de verano', 'Tejidos ligeros y tonos claros, sin perder forma.', '#8c9cb1', 5, 3)
    est(9, 'Dominguero', 'Chándal, sudadera y zapatillas. Para estar a gusto.', '#b27d55', null, 3)
    est(10, 'En casa', 'Lo más cómodo, sin salir de puerta.', '#c3946b', 9, 1)
    est(11, 'Dominguero de calle', 'Chándal arreglado para la calle.', '#9c6b48', 9, 2)
    est(12, 'Deportivo', 'Entrenar o moverse, con criterio.', '#5f8c93', null, 4)
    est(13, 'Especial', 'Eventos, bodas y ocasiones que piden otro nivel.', '#8f7190', null, 5)

    look(1, 2, 'Camiseta y vaqueros', 'El combo base del casual urbano.', ['inferior', 'superior', 'calzado', 'accesorios'], 1)
    look(2, 2, 'Camisa y chinos', 'Camisa remangada, chinos y zapatillas limpias.', ['inferior', 'superior', 'calzado', 'accesorios'])
    look(3, 3, 'Sobrecamisa sobre camiseta', 'Capas ligeras para el entretiempo.', ['inferior', 'superior', 'capa', 'calzado'])
    look(4, 4, 'Look cargo', 'Pantalón cargo, camiseta y botines.', ['inferior', 'superior', 'calzado', 'accesorios'])
    look(5, 3, 'Jersey y chinos', 'Textura y tonos mates.', ['inferior', 'superior', 'calzado', 'accesorios'])
    look(6, 6, 'Camisa y pantalón de traje', 'Sin corbata, con zapato de piel.', ['inferior', 'superior', 'calzado', 'accesorios'])
    look(7, 6, 'Traje completo', 'Pantalón, chaqueta y camisa a juego.', ['inferior', 'superior', 'capa', 'calzado', 'accesorios'])
    look(8, 7, 'Formal moderno', 'Camisa y chinos oscuros, sin chaqueta.', ['inferior', 'superior', 'calzado', 'accesorios'])
    look(9, 8, 'Formal de verano', 'Camisa clara y pantalón ligero.', ['inferior', 'superior', 'calzado'])
    look(10, 10, 'Sudadera y chándal', 'El uniforme de domingo.', ['inferior', 'superior', 'calzado'])
    look(11, 11, 'Dominguero de calle', 'Chándal con zapatillas y calcetines visibles.', ['inferior', 'superior', 'calzado', 'accesorios'])
    look(12, 12, 'Deportivo', 'Conjunto técnico y zapatillas de entrenamiento.', ['inferior', 'superior', 'calzado', 'accesorios'])
    look(13, 13, 'Look de evento', 'Traje, camisa y detalles cuidados.', ['inferior', 'superior', 'capa', 'calzado', 'accesorios'])

    const todo = ['Todo el año']
    prenda(101, 'Vaqueros rectos azules', 11, 'Azul marino', 'Denim', 2, [1, 2, 4], todo, ['Diario'], 14, daysAgo(3), 1, ['favorito'])
    prenda(102, 'Vaqueros negros', 11, 'Negro', 'Denim', 3, [1, 2, 3], todo, ['Diario', 'Noche'], 5, daysAgo(21))
    prenda(103, 'Chinos beige', 12, 'Beige', 'Algodón', 3, [1, 2, 3, 7], todo, ['Diario', 'Oficina'], 9, daysAgo(9))
    prenda(104, 'Chinos oscuros', 12, 'Gris oscuro', 'Algodón', 4, [3, 7, 8], todo, ['Oficina'], 4, daysAgo(38))
    prenda(105, 'Pantalón cargo verde', 13, 'Verde oliva', 'Sarga', 2, [1, 4, 5], ['Primavera', 'Verano', 'Otoño'], ['Diario', 'Oficina'], 7, daysAgo(14))
    prenda(106, 'Pantalón de traje gris', 14, 'Gris medio', 'Lana', 5, [5, 6, 13], ['Otoño', 'Invierno'], ['Oficina', 'Evento'], 3, daysAgo(66))
    prenda(107, 'Pantalón de chándal negro', 15, 'Negro', 'Felpa', 1, [9, 10, 11, 12], todo, ['Diario', 'Casa'], 22, daysAgo(1), 1)
    prenda(108, 'Shorts vaqueros', 22, 'Azul claro', 'Denim', 2, [1, 2], ['Verano'], ['Diario'], 6, daysAgo(48))
    prenda(109, 'Camiseta blanca', 31, 'Blanco', 'Algodón', 2, [1, 2, 3, 4], todo, ['Diario'], 18, daysAgo(2), 1)
    prenda(110, 'Camiseta negra', 31, 'Negro', 'Algodón', 2, [1, 2, 4], todo, ['Diario', 'Noche'], 11, daysAgo(11))
    prenda(111, 'Camisa azul clara', 32, 'Azul cielo', 'Algodón', 4, [1, 2, 3, 6, 7], todo, ['Diario', 'Oficina'], 12, daysAgo(5))
    prenda(112, 'Camisa blanca', 32, 'Blanco', 'Algodón', 5, [5, 6, 7, 8, 13], todo, ['Oficina', 'Evento'], 6, daysAgo(31))
    prenda(113, 'Sobrecamisa beige', 34, 'Beige', 'Algodón', 3, [3, 4], ['Primavera', 'Otoño'], ['Diario'], 2, daysAgo(95))
    prenda(114, 'Jersey marino', 35, 'Azul marino', 'Lana', 3, [1, 3, 7, 8], ['Otoño', 'Invierno'], ['Diario', 'Oficina'], 8, daysAgo(19))
    prenda(115, 'Bomber verde', 42, 'Verde oliva', 'Nylon', 2, [1, 2, 4], ['Primavera', 'Otoño'], ['Diario'], 10, daysAgo(7))
    prenda(116, 'Chaqueta de paño gris', 43, 'Gris medio', 'Lana', 5, [5, 6, 13], ['Otoño', 'Invierno'], ['Oficina', 'Evento'], 4, daysAgo(72))
    prenda(117, 'Sudadera gris', 46, 'Gris claro', 'Felpa', 1, [9, 10, 11], todo, ['Casa', 'Diario'], 20, daysAgo(2))
    prenda(118, 'Zapatillas blancas', 51, 'Blanco', 'Piel sintética', 2, [1, 2, 9, 11, 12], todo, ['Diario'], 30, daysAgo(1), 1)
    prenda(119, 'Zapatos negros', 52, 'Negro', 'Piel', 5, [5, 6, 13], todo, ['Oficina', 'Evento'], 5, daysAgo(45))
    prenda(120, 'Botines marrones', 53, 'Marrón', 'Piel', 3, [3, 4, 8], ['Otoño', 'Invierno'], ['Diario', 'Oficina'], 9, daysAgo(16))
    prenda(121, 'Calcetines blancos', 61, 'Blanco', 'Algodón', 2, [1, 9, 11, 12], todo, ['Diario'], 25, daysAgo(1))
    prenda(122, 'Cinturón marrón', 62, 'Marrón', 'Piel', 4, [3, 4, 6, 7], todo, ['Diario', 'Oficina'], 7, daysAgo(27))
    prenda(123, 'Camiseta manga larga blanca', 31, 'Blanco roto', 'Algodón', 3, [1, 3, 5, 7], ['Primavera', 'Otoño', 'Invierno'], ['Diario', 'Oficina'], 0, null, 0, ['manga larga'])

    conjunto(1, 'Vaqueros y camiseta blanca', 2, 1, 1)
    cp(1, [[101, 'inferior'], [109, 'superior'], [118, 'calzado'], [121, 'accesorios']])
    conjunto(2, 'Camisa y chinos', 2, 2)
    cp(2, [[103, 'inferior'], [111, 'superior'], [118, 'calzado'], [122, 'accesorios']])
    conjunto(3, 'Sobrecamisa de entretiempo', 3, 3)
    cp(3, [[101, 'inferior'], [109, 'superior'], [113, 'capa'], [120, 'calzado']])
    conjunto(4, 'Cargo de calle', 4, 4)
    cp(4, [[105, 'inferior'], [110, 'superior'], [118, 'calzado'], [115, 'capa']])
    conjunto(5, 'Jersey y chinos', 3, 5)
    cp(5, [[103, 'inferior'], [114, 'superior'], [120, 'calzado']])
    conjunto(6, 'Oficina clásica', 6, 6)
    cp(6, [[106, 'inferior'], [112, 'superior'], [119, 'calzado'], [122, 'accesorios']])
    conjunto(7, 'Traje gris completo', 6, 7)
    cp(7, [[106, 'inferior'], [112, 'superior'], [116, 'capa'], [119, 'calzado']])
    conjunto(8, 'Domingo en casa', 10, 10)
    cp(8, [[107, 'inferior'], [117, 'superior'], [118, 'calzado']])
    conjunto(9, 'Dominguero de calle', 11, 11)
    cp(9, [[107, 'inferior'], [117, 'superior'], [118, 'calzado'], [121, 'accesorios']])
    conjunto(10, 'Look de evento', 13, 13)
    cp(10, [[106, 'inferior'], [112, 'superior'], [116, 'capa'], [119, 'calzado'], [122, 'accesorios']])
    conjunto(11, 'Verano arreglado', 8, 9)
    cp(11, [[104, 'inferior'], [112, 'superior'], [119, 'calzado']])
    conjunto(12, 'Pantalones cargo con suéter', 5, null)
    cp(12, [[105, 'inferior'], [114, 'interior'], [120, 'calzado']])
    conjunto(13, 'Pantalones cargo con camiseta de manga larga', 5, null)
    cp(13, [[105, 'inferior'], [123, 'superior'], [120, 'calzado']])
  }

  // Matrices de estilos: recetas de capas que sirven de menú visual. No son
  // prendas reales; se pueden asociar a conjuntos y personalizar.
  seedMatrices() {
    const now = new Date().toISOString()
    const LAYERS = {
      camiseta: { key: 'camiseta', nombre: 'Camiseta', slot: 'superior', rol: 'base' },
      'camiseta-larga': { key: 'camiseta-larga', nombre: 'Camiseta larga', slot: 'superior', rol: 'base' },
      camisa: { key: 'camisa', nombre: 'Camisa', slot: 'superior', rol: 'base' },
      sueter: { key: 'sueter', nombre: 'Suéter', slot: 'interior', rol: 'interior' },
      sudadera: { key: 'sudadera', nombre: 'Sudadera', slot: 'interior', rol: 'interior' },
      sobrecamisa: { key: 'sobrecamisa', nombre: 'Sobre camisa', slot: 'capa', rol: 'media' },
      chaqueta: { key: 'chaqueta', nombre: 'Chaqueta', slot: 'exterior', rol: 'exterior' },
      'chaqueta-gorro': { key: 'chaqueta-gorro', nombre: 'Chaqueta con gorro', slot: 'exterior', rol: 'exterior' },
      'chaqueta-sin-gorro': { key: 'chaqueta-sin-gorro', nombre: 'Chaqueta sin gorro', slot: 'exterior', rol: 'exterior' },
      abrigo: { key: 'abrigo', nombre: 'Abrigo', slot: 'exterior', rol: 'exterior' },
      pantalon: { key: 'pantalon', nombre: 'Pantalón', slot: 'inferior', rol: 'base' },
      'pantalon-corto': { key: 'pantalon-corto', nombre: 'Pantalón corto', slot: 'inferior', rol: 'base' },
      calzado: { key: 'calzado', nombre: 'Calzado', slot: 'calzado', rol: 'base' },
      gorro: { key: 'gorro', nombre: 'Gorro', slot: 'accesorios', rol: 'accesorio' },
    }
    const c = (...keys) => keys.map((k) => ({ ...LAYERS[k] }))
    const m = (id, nombre, estilo_id, familia, temperatura, calores, capas, notas = '') =>
      this.insert('matrices', {
        id, nombre, estilo_id, familia, temperatura, capas,
        calor: calores[0], frio: calores[1], estetica: calores[2],
        notas, demo: 1, orden: id, created_at: now,
      })

    m(1, 'Suéter + sobre camisa + pantalón', 1, 'Invierno', 'frio', [2, 4, 4], c('sueter', 'sobrecamisa', 'pantalon', 'calzado'), 'El suéter va debajo de la sobre camisa. Quita una capa y baja a 3–4 estrellas de frío.')
    m(2, 'Suéter + sobre camisa + chaqueta + pantalón', 1, 'Invierno', 'frio', [1, 5, 4], c('sueter', 'sobrecamisa', 'chaqueta', 'pantalon', 'calzado'), 'La combinación completa para el frío: cinco estrellas.')
    m(3, 'Suéter + sobre camisa + abrigo + pantalón', 3, 'Invierno', 'frio', [1, 5, 4], c('sueter', 'sobrecamisa', 'abrigo', 'pantalon', 'calzado'), 'Misma receta, con abrigo en vez de chaqueta.')
    m(4, 'Suéter + pantalón', 1, 'Invierno', 'frio', [3, 3, 4], c('sueter', 'pantalon', 'calzado'), 'Sin sobre camisa: más ligero, tres estrellas de frío.')
    m(5, 'Sobre camisa + pantalón', 1, 'Entretiempo', 'templado', [3, 3, 4], c('sobrecamisa', 'pantalon', 'calzado'), 'Sin suéter. Una capa media para el entretiempo.')
    m(6, 'Camiseta + sobre camisa + pantalón', 1, 'Entretiempo', 'templado', [3, 3, 4], c('camiseta', 'sobrecamisa', 'pantalon', 'calzado'), 'La camiseta sustituye al suéter.')
    m(7, 'Camiseta larga + pantalón', 1, 'Entretiempo', 'templado', [4, 2, 4], c('camiseta-larga', 'pantalon', 'calzado'), 'Manga larga sin capas extra.')
    m(8, 'Camiseta + pantalón', 2, 'Verano', 'calor', [4, 2, 3], c('camiseta', 'pantalon', 'calzado'), 'La base de verano.')
    m(9, 'Camiseta + pantalón corto', 2, 'Verano', 'calor', [5, 1, 3], c('camiseta', 'pantalon-corto', 'calzado'), 'Cinco estrellas de calor.')
    m(10, 'Formal · chaqueta sin gorro', 5, 'Formal', 'templado', [2, 4, 5], c('camisa', 'chaqueta-sin-gorro', 'pantalon', 'calzado'), 'Formal clásico, sin gorro.')
    m(11, 'Formal · chaqueta con gorro', 5, 'Formal', 'frio', [1, 5, 4], c('camisa', 'chaqueta-gorro', 'gorro', 'pantalon', 'calzado'), 'También se puede ir formal con gorro. Chaqueta con gorro + gorro.')
    m(12, 'Formal · abrigo de invierno', 5, 'Formal', 'frio', [1, 5, 5], c('camisa', 'sueter', 'abrigo', 'pantalon', 'calzado'), 'Formal de invierno con suéter y abrigo.')
    m(13, 'Kid · chaqueta sin gorro', 1, 'Kid', 'templado', [3, 3, 4], c('camiseta', 'chaqueta-sin-gorro', 'pantalon', 'calzado'), 'Versión kid, sin gorro.')
    m(14, 'Kid · chaqueta con gorro', 1, 'Kid', 'frio', [2, 4, 4], c('camiseta', 'chaqueta-gorro', 'gorro', 'pantalon', 'calzado'), 'Versión kid con gorro.')
    m(15, 'Camisa + suéter + pantalón', 3, 'Entretiempo', 'frio', [2, 4, 5], c('camisa', 'sueter', 'pantalon', 'calzado'), 'Camisa debajo del suéter, sin sobre camisa.')
    m(16, 'Camiseta + sobre camisa + chaqueta + pantalón', 4, 'Invierno', 'frio', [2, 4, 4], c('camiseta', 'sobrecamisa', 'chaqueta', 'pantalon', 'calzado'), 'Tres capas de torso para el frío.')
    m(17, 'Sudadera + abrigo + pantalón', 9, 'Invierno', 'frio', [1, 5, 3], c('camiseta', 'sudadera', 'abrigo', 'pantalon', 'calzado'), 'Cómodo y muy caliente.')
    m(18, 'Camisa + pantalón + chaqueta ligera', 7, 'Entretiempo', 'templado', [3, 3, 5], c('camisa', 'chaqueta', 'pantalon', 'calzado'), 'Formal moderno de entretiempo.')
  }
}

module.exports = { Database }
