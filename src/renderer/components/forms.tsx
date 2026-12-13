import React, { useMemo, useState } from 'react'
import { ImagePlus, Plus, Sparkles, Trash2 } from 'lucide-react'
import { Modal } from './Modal'
import { Photo } from './Photo'
import { Stars } from './Stars'
import { useApp } from '../state/store'
import { byId, categoriaPath, cpOf, fotosOf, formalidadLabel, looksInStyle, shortDate, surprise, styleTree } from '../lib/utils'
import { CAPAS, Categoria, Estilo, FAMILIAS_MATRIZ, GRUPOS, Look, Matriz, OCASIONES, Prenda, SLOTS, TEMPORADAS, Conjunto, Capa } from '../lib/types'
import { PANTONE_COLORS, hexForColorName } from '../lib/pantone'
import { RATING_META, RatingKey } from './Stars'

function Field({ label, children, hint, wide = false }: { label: string; children: React.ReactNode; hint?: string; wide?: boolean }) {
  return <label className={`field ${wide ? 'field-wide' : ''}`}><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>
}

function ChipSelect({ options, value, onChange, colorOf }: {
  options: string[] | { id: number | string; nombre: string; color?: string }[]; value: (number | string)[]
  onChange: (v: any[]) => void; colorOf?: (o: any) => string | undefined
}) {
  const toggle = (v: number | string) => onChange(value.includes(v) ? value.filter((x) => x !== v) : [...value, v])
  return (
    <div className="chips-select">
      {options.map((o) => {
        const id = typeof o === 'object' ? o.id : o
        const label = typeof o === 'object' ? o.nombre : o
        const active = value.includes(id)
        return (
          <button type="button" key={id} className={`chip ${active ? 'active' : ''}`}
            style={active && colorOf ? { '--chip': colorOf(o) } as React.CSSProperties : undefined}
            onClick={() => toggle(id)}>{label}</button>
        )
      })}
    </div>
  )
}

const COLOR_SWATCHES = ['#718d77', '#87a48e', '#ab8c62', '#8b9164', '#41536c', '#5f7392', '#b27d55', '#5f8c93', '#8f7190', '#a15c5c']

function PhotoPicker({ type, id, pending, setPending }: {
  type: 'prenda' | 'conjunto' | 'look' | 'matriz'; id?: number; pending: File[]; setPending: (f: File[]) => void
}) {
  const { data, addFotoFor, removeFoto, toast } = useApp()
  const existing = id ? fotosOf(data, type, id) : []
  const add = async (files: FileList | null) => {
    if (!files?.length) return
    if (id) { for (const f of Array.from(files)) await addFotoFor(f, type, id) }
    else { setPending([...pending, ...Array.from(files)]); toast(`${files.length} ${files.length === 1 ? 'foto lista' : 'fotos listas'} para guardar`) }
  }
  return (
    <div className="photo-picker">
      <div className="photo-picker-grid">
        {existing.map((f) => (
          <div className="photo-picker-item" key={f.id}>
            <Photo name={f.path} label="Foto" />
            <button type="button" onClick={() => removeFoto(f.id)} title="Eliminar foto"><Trash2 size={14} /></button>
          </div>
        ))}
        {pending.map((f, i) => <div className="photo-picker-item pending" key={i}><span>{f.name}</span></div>)}
        <label className="photo-drop" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); add(e.dataTransfer.files) }}>
          <ImagePlus size={20} />
          <span>Arrastra fotos o haz clic</span>
          <input type="file" accept="image/*" multiple hidden onChange={(e) => { add(e.target.files); e.target.value = '' }} />
        </label>
      </div>
    </div>
  )
}

export function PrendaForm({ prenda, onClose }: { prenda?: Prenda; onClose: () => void }) {
  const { data, create, save, addFotoFor, navigate } = useApp()
  const [f, setF] = useState<any>({
    nombre: prenda?.nombre || '', categoria_id: prenda?.categoria_id || '', color: prenda?.color || '',
    color_hex: prenda?.color_hex || hexForColorName(prenda?.color) || '',
    material: prenda?.material || '', formalidad: prenda?.formalidad ?? 3,
    estilos: prenda?.estilos || [], temporadas: prenda?.temporadas || ['Todo el año'],
    ocasiones: prenda?.ocasiones || ['Diario'], tags: prenda?.tags || [], notas: prenda?.notas || '',
    favorito: prenda?.favorito || false, calor: prenda?.calor || 0, frio: prenda?.frio || 0, estetica: prenda?.estetica || 0,
  })
  const [pending, setPending] = useState<File[]>([])
  const [busy, setBusy] = useState(false)
  const set = (k: string, v: any) => setF((s: any) => ({ ...s, [k]: v }))
  const setColorText = (value: string) => {
    setF((s: any) => ({ ...s, color: value, color_hex: hexForColorName(value) || s.color_hex }))
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!f.nombre.trim()) return
    setBusy(true)
    try {
      const payload = { ...f, categoria_id: f.categoria_id ? Number(f.categoria_id) : null, demo: false }
      if (prenda) {
        await save('prendas', { ...payload, id: prenda.id, uso_count: prenda.uso_count, last_worn: prenda.last_worn, created_at: prenda.created_at })
        for (const file of pending) await addFotoFor(file, 'prenda', prenda.id)
      } else {
        const id = await create('prendas', payload)
        for (const file of pending) await addFotoFor(file, 'prenda', id)
        navigate({ kind: 'prenda', id })
      }
      onClose()
    } finally { setBusy(false) }
  }

  return (
    <Modal title={prenda ? 'Editar prenda' : 'Nueva prenda'} subtitle="Qué es, dónde la usas y con qué se lleva." onClose={onClose} wide>
      <form onSubmit={submit} className="form-grid">
        <Field label="Nombre *" wide><input autoFocus value={f.nombre} onChange={(e) => set('nombre', e.target.value)} placeholder="Ej. Vaqueros rectos azules" required /></Field>
        <Field label="Categoría">
          <select value={f.categoria_id} onChange={(e) => set('categoria_id', e.target.value)}>
            <option value="">Sin categoría</option>
            {GRUPOS.map((g) => <optgroup key={g.key} label={g.label}>
              {data.categorias.filter((c) => c.grupo === g.key).map((c) =>
                <option key={c.id} value={c.id}>{categoriaPath(data, c.id)}</option>)}
            </optgroup>)}
          </select>
        </Field>
        <Field label="Color principal"><input value={f.color} onChange={(e) => setColorText(e.target.value)} placeholder="Azul marino" /></Field>
        <Field label="Pantone / color exacto">
          <div className="color-field">
            <input type="color" value={f.color_hex || '#718d77'} onChange={(e) => set('color_hex', e.target.value)} />
            <button type="button" className="chip" onClick={() => set('color_hex', '')}>Sin color</button>
          </div>
          <div className="swatches pantone-swatches">
            {PANTONE_COLORS.map((c) => (
              <button type="button" key={c.hex} className={`swatch ${f.color_hex === c.hex ? 'active' : ''}`}
                style={{ background: c.hex }} title={`${c.nombre} ${c.hex}`}
                onClick={() => setF((s: any) => ({ ...s, color_hex: c.hex, color: s.color || c.nombre }))} />
            ))}
          </div>
        </Field>
        <Field label="Material"><input value={f.material} onChange={(e) => set('material', e.target.value)} placeholder="Algodón, lana, denim…" /></Field>
        <div className="field">
          <span>Formalidad: <b>{formalidadLabel(f.formalidad)}</b> ({f.formalidad}/5)</span>
          <input type="range" min="1" max="5" value={f.formalidad} onChange={(e) => set('formalidad', Number(e.target.value))} />
          <small>1 = chándal · 5 = traje. Se usa para avisar de mezclas raras.</small>
        </div>
        <Field label="Valoraciones" wide hint="Van abajo en la tarjeta y no clasifican la prenda.">
          <div className="form-rating-grid">
            {(['frio', 'calor', 'estetica'] as RatingKey[]).map((key) => (
              <div className="form-rating-row" key={key}>
                <span>{RATING_META[key].label}</span>
                <Stars value={f[key]} size={17} onChange={(v) => set(key, v)} />
              </div>
            ))}
          </div>
        </Field>
        <Field label="Estilos (puede estar en varios)" wide>
          <ChipSelect options={data.estilos} value={f.estilos} onChange={(v) => set('estilos', v)} colorOf={(o: any) => o.color} />
        </Field>
        <Field label="Temporadas"><ChipSelect options={TEMPORADAS} value={f.temporadas} onChange={(v) => set('temporadas', v)} /></Field>
        <Field label="Ocasiones"><ChipSelect options={OCASIONES} value={f.ocasiones} onChange={(v) => set('ocasiones', v)} /></Field>
        <Field label="Etiquetas libres" wide>
          <input value={f.tags.join(', ')} onChange={(e) => set('tags', e.target.value.split(',').map((s) => s.trim()).filter(Boolean))} placeholder="favorito, otoño, oficina…" />
        </Field>
        <Field label="Notas" wide><textarea rows={2} value={f.notas} onChange={(e) => set('notas', e.target.value)} placeholder="Talla, cuidados, dónde la compré…" /></Field>
        <div className="field field-wide"><span>Fotos</span><PhotoPicker type="prenda" id={prenda?.id} pending={pending} setPending={setPending} /></div>
        <div className="form-actions field-wide">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancelar</button>
          <button className="btn btn-primary" disabled={busy || !f.nombre.trim()}>{busy ? 'Guardando…' : prenda ? 'Guardar cambios' : 'Añadir prenda'}</button>
        </div>
      </form>
    </Modal>
  )
}

export function LookForm({ look, onClose }: { look?: Look; onClose: () => void }) {
  const { data, create, save } = useApp()
  const [f, setF] = useState<any>({
    nombre: look?.nombre || '', descripcion: look?.descripcion || '', estilo_id: look?.estilo_id || data.estilos[0]?.id || '',
    slots: look?.slots || ['inferior', 'superior', 'calzado'], favorito: look?.favorito || false,
  })
  const set = (k: string, v: any) => setF((s: any) => ({ ...s, [k]: v }))
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const payload = { ...f, estilo_id: Number(f.estilo_id), demo: false }
    if (look) await save('looks', { ...payload, id: look.id })
    else await create('looks', payload)
    onClose()
  }
  return (
    <Modal title={look ? 'Editar look' : 'Nuevo look'} subtitle="Una idea de combinación, con sus huecos (slots)." onClose={onClose}>
      <form onSubmit={submit} className="form-grid">
        <Field label="Nombre del look *" wide><input autoFocus required value={f.nombre} onChange={(e) => set('nombre', e.target.value)} placeholder="Ej. Camisa y chinos" /></Field>
        <Field label="Estilo">
          <select value={f.estilo_id} onChange={(e) => set('estilo_id', e.target.value)}>
            {data.estilos.map((s) => <option key={s.id} value={s.id}>{s.padre_id ? '  ↳ ' : ''}{s.nombre}</option>)}
          </select>
        </Field>
        <Field label="Favorito"><button type="button" className={`chip ${f.favorito ? 'active' : ''}`} onClick={() => set('favorito', !f.favorito)}>{f.favorito ? '★ En favoritos' : '☆ Marcar favorito'}</button></Field>
        <Field label="Descripción" wide><textarea rows={2} value={f.descripcion} onChange={(e) => set('descripcion', e.target.value)} placeholder="Cómo se ve, cuándo usarlo…" /></Field>
        <Field label="Slots de este look" wide>
          <ChipSelect options={SLOTS.map((s) => ({ id: s.key, nombre: s.label }))} value={f.slots} onChange={(v) => set('slots', v)} />
          <small>El orden de la lista es el orden en que aparecerán.</small>
        </Field>
        <div className="form-actions field-wide">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancelar</button>
          <button className="btn btn-primary" disabled={!f.nombre.trim()}>Guardar look</button>
        </div>
      </form>
    </Modal>
  )
}

export function EstiloForm({ estilo, onClose }: { estilo?: Estilo; onClose: () => void }) {
  const { data, create, save } = useApp()
  const [f, setF] = useState<any>({
    nombre: estilo?.nombre || '', descripcion: estilo?.descripcion || '', color: estilo?.color || '#718d77',
    padre_id: estilo?.padre_id || '',
  })
  const set = (k: string, v: any) => setF((s: any) => ({ ...s, [k]: v }))
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const payload = { ...f, padre_id: f.padre_id ? Number(f.padre_id) : null, orden: estilo?.orden ?? data.estilos.length + 1 }
    if (estilo) await save('estilos', { ...payload, id: estilo.id })
    else await create('estilos', payload)
    onClose()
  }
  return (
    <Modal title={estilo ? 'Editar estilo' : 'Nuevo estilo'} subtitle="Crea ramas: Formal → Clásico, Dominguero → En casa…" onClose={onClose}>
      <form onSubmit={submit} className="form-grid">
        <Field label="Nombre *" wide><input autoFocus required value={f.nombre} onChange={(e) => set('nombre', e.target.value)} placeholder="Ej. Arreglado informal" /></Field>
        <Field label="Estilo padre"><select value={f.padre_id} onChange={(e) => set('padre_id', e.target.value)}>
          <option value="">Ninguno (raíz)</option>
          {data.estilos.filter((s) => s.id !== estilo?.id).map((s) => <option key={s.id} value={s.id}>{s.nombre}</option>)}
        </select></Field>
        <Field label="Color de acento">
          <div className="color-field">
            <input type="color" value={f.color} onChange={(e) => set('color', e.target.value)} />
            <div className="swatches">{COLOR_SWATCHES.map((c) => <button type="button" key={c} className={`swatch ${f.color === c ? 'active' : ''}`} style={{ background: c }} onClick={() => set('color', c)} />)}</div>
          </div>
        </Field>
        <Field label="Descripción" wide><textarea rows={2} value={f.descripcion} onChange={(e) => set('descripcion', e.target.value)} placeholder="Qué significa este estilo para ti" /></Field>
        <div className="form-actions field-wide">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancelar</button>
          <button className="btn btn-primary" disabled={!f.nombre.trim()}>Guardar estilo</button>
        </div>
      </form>
    </Modal>
  )
}

export function CategoriaForm({ categoria, onClose }: { categoria?: Categoria; onClose: () => void }) {
  const { data, create, save } = useApp()
  const [f, setF] = useState<any>({
    nombre: categoria?.nombre || '', grupo: categoria?.grupo || 'inferior', padre_id: categoria?.padre_id || '',
  })
  const set = (k: string, v: any) => setF((s: any) => ({ ...s, [k]: v }))
  const parents = data.categorias.filter((c) => c.grupo === f.grupo && !c.padre_id && c.id !== categoria?.id)
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const payload = { ...f, padre_id: f.padre_id ? Number(f.padre_id) : null, orden: categoria?.orden ?? data.categorias.length + 1 }
    if (categoria) await save('categorias', { ...payload, id: categoria.id })
    else await create('categorias', payload)
    onClose()
  }
  return (
    <Modal title={categoria ? 'Editar categoría' : 'Nueva categoría'} onClose={onClose}>
      <form onSubmit={submit} className="form-grid">
        <Field label="Nombre *" wide><input autoFocus required value={f.nombre} onChange={(e) => set('nombre', e.target.value)} placeholder="Ej. Plumas" /></Field>
        <Field label="Grupo"><select value={f.grupo} onChange={(e) => { set('grupo', e.target.value); set('padre_id', '') }}>
          {GRUPOS.map((g) => <option key={g.key} value={g.key}>{g.label}</option>)}
        </select></Field>
        <Field label="Categoría padre"><select value={f.padre_id} onChange={(e) => set('padre_id', e.target.value)}>
          <option value="">Ninguna (grupo principal)</option>
          {parents.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
        </select></Field>
        <div className="form-actions field-wide">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancelar</button>
          <button className="btn btn-primary" disabled={!f.nombre.trim()}>Guardar categoría</button>
        </div>
      </form>
    </Modal>
  )
}

export function ConjuntoForm({ conjunto, lookId, styleId, matrizId, onClose }: {
  conjunto?: Conjunto; lookId?: number; styleId?: number; matrizId?: number; onClose: () => void
}) {
  const { data, create, save, setCp, addFotoFor, navigate } = useApp()
  const initialLook = conjunto?.look_id || lookId || ''
  const initialStyle = conjunto?.estilo_id || styleId || data.estilos[0]?.id || ''
  const initialMatrix = byId(data.matrices, conjunto?.matriz_id || matrizId)
  const [f, setF] = useState<any>({
    nombre: conjunto?.nombre || initialMatrix?.nombre || '', estilo_id: initialStyle, look_id: initialLook,
    matriz_id: conjunto?.matriz_id || matrizId || '',
    ocasiones: conjunto?.ocasiones || ['Diario'], temporadas: conjunto?.temporadas || ['Todo el año'],
    notas: conjunto?.notas || '', favorito: conjunto?.favorito || false,
    calor: conjunto?.calor ?? initialMatrix?.calor ?? 0,
    frio: conjunto?.frio ?? initialMatrix?.frio ?? 0,
    estetica: conjunto?.estetica ?? initialMatrix?.estetica ?? 0,
  })
  const initialSlots: Record<string, string> = {}
  if (conjunto) cpOf(data, conjunto.id).forEach((cp) => { initialSlots[cp.slot] = String(cp.prenda_id) })
  else if (initialMatrix) initialMatrix.capas.forEach((capa) => { initialSlots[capa.slot] = initialSlots[capa.slot] || '' })
  const [slots, setSlots] = useState<Record<string, string>>(initialSlots)
  const [pending, setPending] = useState<File[]>([])
  const [busy, setBusy] = useState(false)
  const set = (k: string, v: any) => setF((s: any) => ({ ...s, [k]: v }))
  const looks = useMemo(() => looksInStyle(data, Number(f.estilo_id)), [data, f.estilo_id])
  const look = byId(data.looks, f.look_id)
  const matrix = byId(data.matrices, f.matriz_id)
  const matrixSlots = matrix?.capas?.map((c) => c.slot) || []
  const activeSlots = matrixSlots.length
    ? Array.from(new Set([...matrixSlots, ...Object.keys(slots).filter((k) => slots[k])]))
    : look?.slots?.length ? look.slots : Object.keys(slots).length ? Object.keys(slots) : ['inferior', 'superior', 'calzado']

  const changeStyle = (id: string) => {
    set('estilo_id', id)
    set('look_id', '')
    set('matriz_id', '')
    setSlots({})
  }

  const changeMatrix = (id: string) => {
    set('matriz_id', id)
    const m = byId(data.matrices, id ? Number(id) : null)
    if (!m) return
    const next: Record<string, string> = {}
    m.capas.forEach((capa) => { next[capa.slot] = slots[capa.slot] || '' })
    setSlots(next)
    if (m.estilo_id) set('estilo_id', String(m.estilo_id))
    if (m.temperatura === 'frio') set('temporadas', ['Invierno'])
    else if (m.temperatura === 'calor') set('temporadas', ['Verano'])
    else set('temporadas', ['Todo el año'])
    setF((s: any) => ({ ...s, frio: m.frio, calor: m.calor, estetica: m.estetica || s.estetica }))
  }

  const applyLayerStars = () => {
    const filled = Array.from(new Set(Object.entries(slots).filter(([, pid]) => pid).map(([slot]) => slot)))
    const layerSlots = filled.length ? filled : Array.from(new Set(matrix?.capas?.map((c) => c.slot) || []))
    let frio = 2 + layerSlots.filter((s) => ['superior', 'interior', 'capa', 'exterior'].includes(s)).length
    const exterior = byId(data.prendas, Number(slots.exterior))
    if (exterior && /abrigo|plumas|parka|acolch/i.test(exterior.nombre)) frio += 1
    frio = Math.max(1, Math.min(5, frio))
    const calor = Math.max(1, Math.min(5, 6 - frio))
    setF((s: any) => ({ ...s, frio, calor, estetica: s.estetica || 3 }))
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    try {
      const payload = {
        nombre: f.nombre || look?.nombre || matrix?.nombre || 'Conjunto sin nombre',
        estilo_id: Number(f.estilo_id), look_id: f.look_id ? Number(f.look_id) : null,
        matriz_id: f.matriz_id ? Number(f.matriz_id) : null,
        ocasiones: f.ocasiones, temporadas: f.temporadas, notas: f.notas, favorito: f.favorito, demo: false,
        calor: Number(f.calor) || 0, frio: Number(f.frio) || 0, estetica: Number(f.estetica) || 0,
      }
      let id = conjunto?.id
      if (conjunto) await save('conjuntos', { ...payload, id: conjunto.id, created_at: conjunto.created_at })
      else id = await create('conjuntos', payload)
      const items = Object.entries(slots).filter(([, pid]) => pid).map(([slot, pid]) => ({ slot, prenda_id: Number(pid) }))
      await setCp(id!, items)
      for (const file of pending) await addFotoFor(file, 'conjunto', id!)
      if (!conjunto) navigate({ kind: 'conjunto', id: id! })
      onClose()
    } finally { setBusy(false) }
  }

  const spread = (() => {
    const ids = Object.values(slots).filter(Boolean).map(Number).map((id) => byId(data.prendas, id)?.formalidad).filter(Boolean) as number[]
    if (ids.length < 2) return null
    return Math.max(...ids) - Math.min(...ids)
  })()

  return (
    <Modal title={conjunto ? 'Editar conjunto' : 'Nuevo conjunto'} subtitle="Materializa un look o una matriz con tus prendas reales." onClose={onClose} wide>
      <form onSubmit={submit} className="form-grid">
        <Field label="Nombre"><input value={f.nombre} onChange={(e) => set('nombre', e.target.value)} placeholder={look?.nombre || matrix?.nombre || 'Ej. Camisa y chinos'} /></Field>
        <Field label="Estilo"><select value={f.estilo_id} onChange={(e) => changeStyle(e.target.value)}>
          {data.estilos.map((s) => <option key={s.id} value={s.id}>{s.padre_id ? '  ↳ ' : ''}{s.nombre}</option>)}
        </select></Field>
        <Field label="Look (opcional)"><select value={f.look_id} onChange={(e) => { const id = e.target.value; set('look_id', id); if (id) { set('matriz_id', ''); setSlots({}) } }}>
          <option value="">Sin look concreto</option>
          {looks.map((l) => <option key={l.id} value={l.id}>{l.nombre}</option>)}
        </select></Field>
        <Field label="Matriz / patrón (opcional)">
          <select value={f.matriz_id} onChange={(e) => changeMatrix(e.target.value)}>
            <option value="">Sin matriz</option>
            {data.matrices.map((m) => <option key={m.id} value={m.id}>{m.nombre}</option>)}
          </select>
        </Field>
        <Field label="Favorito"><button type="button" className={`chip ${f.favorito ? 'active' : ''}`} onClick={() => set('favorito', !f.favorito)}>{f.favorito ? '★ En favoritos' : '☆ Marcar favorito'}</button></Field>
        <Field label="Ocasiones"><ChipSelect options={OCASIONES} value={f.ocasiones} onChange={(v) => set('ocasiones', v)} /></Field>
        <Field label="Temporadas"><ChipSelect options={TEMPORADAS} value={f.temporadas} onChange={(v) => set('temporadas', v)} /></Field>
        <Field label="Valoraciones" wide hint="Van abajo en la tarjeta. No clasifican el conjunto.">
          <div className="form-rating-grid">
            {(['frio', 'calor', 'estetica'] as RatingKey[]).map((key) => (
              <div className="form-rating-row" key={key}>
                <span>{RATING_META[key].label}</span>
                <Stars value={f[key]} size={17} onChange={(v) => set(key, v)} />
              </div>
            ))}
          </div>
          <div className="rating-suggest">
            <button type="button" className="btn btn-ghost btn-small" onClick={applyLayerStars}>Calcular según capas</button>
            <small>Suéter + sobre camisa + chaqueta = 5★ frío. Si quitas una capa baja a 4 o 3.</small>
          </div>
        </Field>
        <div className="field field-wide">
          <span>Prendas por capa</span>
          <div className="slot-form">
            {activeSlots.map((slot) => {
              const def = SLOTS.find((s) => s.key === slot)
              const matchingLayer = matrix?.capas?.find((c) => c.slot === slot)
              const options = data.prendas.filter((p) => !def || byId(data.categorias, p.categoria_id)?.grupo === def.grupo)
              return (
                <label key={slot} className="slot-form-row">
                  <span>{def?.label || slot}{matchingLayer ? ` · ${matchingLayer.nombre}` : ''}</span>
                  <select value={slots[slot] || ''} onChange={(e) => setSlots({ ...slots, [slot]: e.target.value })}>
                    <option value="">— Vacío —</option>
                    {options.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
                  </select>
                </label>
              )
            })}
          </div>
          {matrix && <small className="layer-note">Matriz «{matrix.nombre}»: asigna una prenda a cada capa o guarda el patrón sin completarlo.</small>}
          {spread !== null && spread >= 3 && <small className="warning-note">⚠ Mezclas formalidad muy distante ({spread} puntos). Puedes guardarlo igualmente.</small>}
          {spread !== null && spread < 3 && <small className="ok-note">✓ Formalidad coherente.</small>}
        </div>
        <Field label="Notas" wide><textarea rows={2} value={f.notas} onChange={(e) => set('notas', e.target.value)} placeholder="Qué tal quedó, ajustes, ideas…" /></Field>
        <div className="field field-wide"><span>Fotos del conjunto</span><PhotoPicker type="conjunto" id={conjunto?.id} pending={pending} setPending={setPending} /></div>
        <div className="form-actions field-wide">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancelar</button>
          <button className="btn btn-primary" disabled={busy}>{busy ? 'Guardando…' : 'Guardar conjunto'}</button>
        </div>
      </form>
    </Modal>
  )
}

export function MatrizForm({ matriz, onClose }: { matriz?: Matriz; onClose: () => void }) {
  const { data, create, save, addFotoFor } = useApp()
  const [f, setF] = useState<any>({
    nombre: matriz?.nombre || '', estilo_id: matriz?.estilo_id || data.estilos[0]?.id || '',
    familia: matriz?.familia || 'Invierno', temperatura: matriz?.temperatura || 'frio',
    notas: matriz?.notas || '', calor: matriz?.calor || 0, frio: matriz?.frio || 0, estetica: matriz?.estetica || 0,
  })
  const [capas, setCapas] = useState<Capa[]>(matriz?.capas || [])
  const [pending, setPending] = useState<File[]>([])
  const [busy, setBusy] = useState(false)
  const set = (k: string, v: any) => setF((s: any) => ({ ...s, [k]: v }))

  const sameCapa = (a: Capa, b: Capa) => (a.key && b.key ? a.key === b.key : a.nombre === b.nombre)
  const toggleCapa = (capa: Capa) => {
    const exists = capas.some((c) => sameCapa(c, capa))
    const next = exists ? capas.filter((c) => !sameCapa(c, capa)) : [...capas, { ...capa }]
    const orderOf = (c: Capa) => {
      const i = CAPAS.findIndex((x) => x.key === c.key || x.nombre === c.nombre)
      return i < 0 ? 999 : i
    }
    next.sort((a, b) => orderOf(a) - orderOf(b))
    setCapas(next)
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!f.nombre.trim()) return
    setBusy(true)
    try {
      const payload = {
        nombre: f.nombre.trim(), estilo_id: f.estilo_id ? Number(f.estilo_id) : null,
        familia: f.familia, temperatura: f.temperatura, capas, notas: f.notas,
        calor: Number(f.calor) || 0, frio: Number(f.frio) || 0, estetica: Number(f.estetica) || 0,
        demo: false, orden: matriz?.orden ?? data.matrices.length + 1,
      }
      if (matriz) {
        await save('matrices', { ...payload, id: matriz.id, created_at: matriz.created_at })
        for (const file of pending) await addFotoFor(file, 'matriz', matriz.id)
      } else {
        const id = await create('matrices', payload)
        for (const file of pending) await addFotoFor(file, 'matriz', id)
      }
      onClose()
    } finally { setBusy(false) }
  }

  return (
    <Modal title={matriz ? 'Editar matriz' : 'Nueva matriz'} subtitle="Una receta de capas para asociar a conjuntos." onClose={onClose} wide>
      <form onSubmit={submit} className="form-grid">
        <Field label="Nombre *" wide><input autoFocus required value={f.nombre} onChange={(e) => set('nombre', e.target.value)} placeholder="Ej. Suéter + sobre camisa + pantalón" /></Field>
        <Field label="Estilo"><select value={f.estilo_id} onChange={(e) => set('estilo_id', e.target.value)}>
          {data.estilos.map((s) => <option key={s.id} value={s.id}>{s.padre_id ? '  ↳ ' : ''}{s.nombre}</option>)}
        </select></Field>
        <Field label="Familia"><select value={f.familia} onChange={(e) => set('familia', e.target.value)}>
          {FAMILIAS_MATRIZ.map((x) => <option key={x} value={x}>{x}</option>)}
        </select></Field>
        <Field label="Temperatura">
          <select value={f.temperatura} onChange={(e) => set('temperatura', e.target.value)}>
            <option value="frio">Frío</option>
            <option value="templado">Entretiempo</option>
            <option value="calor">Calor</option>
          </select>
        </Field>
        <Field label="Valoraciones" wide hint="Las estrellas van abajo y no clasifican la matriz.">
          <div className="form-rating-grid">
            {(['frio', 'calor', 'estetica'] as RatingKey[]).map((key) => (
              <div className="form-rating-row" key={key}>
                <span>{RATING_META[key].label}</span>
                <Stars value={f[key]} size={17} onChange={(v) => set(key, v)} />
              </div>
            ))}
          </div>
        </Field>
        <div className="field field-wide">
          <span>Capas de la matriz</span>
          <small>El suéter va debajo de la sobre camisa; la chaqueta o el abrigo van por fuera. Pulsa para añadir o quitar capas.</small>
          <div className="layer-picker">
            {CAPAS.map((capa) => {
              const active = capas.some((c) => sameCapa(c, capa))
              return (
                <button type="button" key={capa.key} className={`chip ${active ? 'active' : ''}`}
                  onClick={() => toggleCapa(capa)} title={capa.slot}>
                  {capa.nombre}
                </button>
              )
            })}
          </div>
          {!!capas.length && <div className="layer-preview">
            {capas.map((c, i) => <span key={`${c.key || c.nombre}-${i}`} className={`layer-prev layer-${c.rol || 'base'}`}>{c.nombre}</span>)}
          </div>}
        </div>
        <Field label="Notas" wide><textarea rows={2} value={f.notas} onChange={(e) => set('notas', e.target.value)} placeholder="Cuándo funciona, qué cambiar, variantes con/sin gorro…" /></Field>
        <div className="field field-wide"><span>Foto de ejemplo</span><PhotoPicker type="matriz" id={matriz?.id} pending={pending} setPending={setPending} /></div>
        <div className="form-actions field-wide">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancelar</button>
          <button className="btn btn-primary" disabled={busy || !f.nombre.trim()}>{busy ? 'Guardando…' : 'Guardar matriz'}</button>
        </div>
      </form>
    </Modal>
  )
}

export function SurpriseModal({ initialStyle, onClose }: { initialStyle?: number; onClose: () => void }) {
  const { data, create, setCp, addUso, navigate, toast } = useApp()
  const roots = styleTree(data)
  const [styleId, setStyleId] = useState<number>(initialStyle || roots[0]?.id || 0)
  const [lookId, setLookId] = useState<number | undefined>()
  const [result, setResult] = useState<any>(() => surprise(data, initialStyle || roots[0]?.id || 0))
  const [saved, setSaved] = useState<number | null>(null)
  const looks = looksInStyle(data, styleId)

  const roll = () => setResult(surprise(data, styleId, lookId))
  const changeStyle = (id: number) => { setStyleId(id); setLookId(undefined); setResult(surprise(data, id)); setSaved(null) }

  const saveAsConjunto = async () => {
    if (!result) return
    const id = await create('conjuntos', {
      nombre: `Sorpresa · ${result.look.nombre}`, estilo_id: styleId, look_id: result.look.id,
      ocasiones: ['Diario'], temporadas: ['Todo el año'], notas: 'Generado por Sorpréndeme', favorito: false, demo: false,
    })
    await setCp(id, result.items.map((i: any) => ({ slot: i.slot, prenda_id: i.prenda.id })))
    setSaved(id)
    toast('Conjunto guardado en tu armario')
  }

  return (
    <Modal title="Sorpréndeme" subtitle="Elijo un look y relleno los huecos con lo que más usas… o con lo que tienes olvidado." onClose={onClose} wide>
      <div className="surprise-controls">
        <label className="field"><span>Estilo</span><select value={styleId} onChange={(e) => changeStyle(Number(e.target.value))}>
          {roots.map((s) => <option key={s.id} value={s.id}>{s.nombre}</option>)}
        </select></label>
        <label className="field"><span>Look</span><select value={lookId || ''} onChange={(e) => { setLookId(e.target.value ? Number(e.target.value) : undefined); setResult(surprise(data, styleId, e.target.value ? Number(e.target.value) : undefined)) }}>
          <option value="">Cualquiera</option>
          {looks.map((l) => <option key={l.id} value={l.id}>{l.nombre}</option>)}
        </select></label>
        <button className="btn btn-primary" onClick={roll}><Sparkles size={16} /> Otra idea</button>
      </div>
      {!result ? (
        <p className="muted">No hay suficientes prendas en este estilo para rellenar ningún look.</p>
      ) : (
        <>
          <div className="surprise-title">
            <span className="dot-tag" style={{ '--dot': byId(data.estilos, styleId)?.color } as React.CSSProperties}>{byId(data.estilos, styleId)?.nombre}</span>
            <h3>{result.look.nombre}</h3>
            <p>{result.look.descripcion}</p>
          </div>
          <div className="surprise-grid">
            {result.items.map((item: any) => (
              <button key={item.slot} className="surprise-item" onClick={() => navigate({ kind: 'prenda', id: item.prenda.id })}>
                <Photo name={fotosOf(data, 'prenda', item.prenda.id)[0]?.path} label={item.prenda.nombre} />
                <span className="surprise-slot">{item.slot}</span>
                <strong>{item.prenda.nombre}</strong>
                <small>{item.prenda.color} · usada {item.prenda.uso_count} veces</small>
              </button>
            ))}
          </div>
          <div className="form-actions">
            <button className="btn btn-ghost" onClick={onClose}>Cerrar</button>
            {saved === null ? <button className="btn btn-primary" onClick={saveAsConjunto}><Plus size={16} /> Guardar conjunto</button>
              : <><button className="btn btn-ghost" onClick={() => { addUso(saved); onClose() }}>Guardar y registrar uso</button>
                <button className="btn btn-primary" onClick={() => navigate({ kind: 'conjunto', id: saved })}>Ver conjunto →</button></>}
          </div>
        </>
      )}
    </Modal>
  )
}
