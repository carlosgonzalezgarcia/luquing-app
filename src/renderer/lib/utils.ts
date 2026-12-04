import { Categoria, Conjunto, DBState, Estilo, Foto, Look, Prenda, SLOTS } from './types'

export const byId = <T extends { id: number }>(arr: T[], id: number | null | undefined) =>
  id == null ? undefined : arr.find((x) => x.id === Number(id))

export function styleTree(data: DBState, parent: number | null = null): Estilo[] {
  return data.estilos
    .filter((e) => (e.padre_id ?? null) === parent)
    .sort((a, b) => (a.orden || 0) - (b.orden || 0) || a.nombre.localeCompare(b.nombre))
}

export function styleDescendants(data: DBState, id: number): number[] {
  const out = [id]
  let added = true
  while (added) {
    added = false
    for (const e of data.estilos) {
      if (e.padre_id != null && out.includes(e.padre_id) && !out.includes(e.id)) { out.push(e.id); added = true }
    }
  }
  return out
}

export function categoriaPath(data: DBState, id: number | null): string {
  if (!id) return 'Sin categoría'
  const c = byId(data.categorias, id)
  if (!c) return 'Sin categoría'
  const p = c.padre_id ? byId(data.categorias, c.padre_id) : null
  return p ? `${p.nombre} · ${c.nombre}` : c.nombre
}

export function fotosOf(data: DBState, type: Foto['entity_type'], id: number): Foto[] {
  return data.fotos.filter((f) => f.entity_type === type && f.entity_id === Number(id)).sort((a, b) => a.orden - b.orden)
}

export function cpOf(data: DBState, conjuntoId: number) {
  return data.conjunto_prendas.filter((c) => c.conjunto_id === Number(conjuntoId)).sort((a, b) => a.orden - b.orden)
}

export function prendasOfConjunto(data: DBState, conjuntoId: number): { slot: string; prenda: Prenda }[] {
  return cpOf(data, conjuntoId)
    .map((cp) => ({ slot: cp.slot, prenda: byId(data.prendas, cp.prenda_id) }))
    .filter((x): x is { slot: string; prenda: Prenda } => !!x.prenda)
}

export function conjuntosOfPrenda(data: DBState, prendaId: number): Conjunto[] {
  const ids = data.conjunto_prendas.filter((cp) => cp.prenda_id === Number(prendaId)).map((cp) => cp.conjunto_id)
  return data.conjuntos.filter((c) => ids.includes(c.id)).sort((a, b) => Number(b.favorito) - Number(a.favorito) || a.id - b.id)
}

export function looksInStyle(data: DBState, styleId: number): Look[] {
  const ids = styleDescendants(data, styleId)
  return data.looks.filter((l) => ids.includes(l.estilo_id))
}

export function conjuntosInStyle(data: DBState, styleId: number): Conjunto[] {
  const ids = styleDescendants(data, styleId)
  return data.conjuntos.filter((c) => c.estilo_id != null && ids.includes(c.estilo_id))
}

export function prendasInStyle(data: DBState, styleId: number): Prenda[] {
  const ids = styleDescendants(data, styleId)
  return data.prendas.filter((p) => p.estilos.some((s) => ids.includes(s)))
}

export function gaps(data: DBState, look?: Look): { look: Look; missing: string[] }[] {
  const looks = look ? [look] : data.looks
  return looks.map((l) => {
    const conjuntos = data.conjuntos.filter((c) => c.look_id === l.id)
    const usedSlots = new Set(data.conjunto_prendas.filter((cp) => conjuntos.some((c) => c.id === cp.conjunto_id)).map((cp) => cp.slot))
    return { look: l, missing: l.slots.filter((s) => !usedSlots.has(s)) }
  }).filter((x) => x.missing.length > 0)
}

export function olvidadas(data: DBState, days = 45): Prenda[] {
  const limit = Date.now() - days * 86400000
  return data.prendas
    .filter((p) => !p.last_worn || new Date(p.last_worn).getTime() < limit)
    .sort((a, b) => (a.last_worn ? new Date(a.last_worn).getTime() : 0) - (b.last_worn ? new Date(b.last_worn).getTime() : 0))
}

export function formalidadLabel(n: number): string {
  return ['', 'Muy informal', 'Informal', 'Casual', 'Arreglado', 'Formal'][n] || 'Casual'
}

export function formalidadSpread(data: DBState, conjuntoId: number): { min: number; max: number } | null {
  const ps = prendasOfConjunto(data, conjuntoId).map((x) => x.prenda.formalidad)
  if (ps.length < 2) return null
  return { min: Math.min(...ps), max: Math.max(...ps) }
}

/** Sugerencia respetando estilo, slots y formalidad; prioriza favoritas y poco usadas. */
export function surprise(data: DBState, styleId: number, lookId?: number) {
  const lookPool = looksInStyle(data, styleId)
  const look = lookId ? lookPool.find((l) => l.id === lookId) || lookPool[0] : lookPool[Math.floor(Math.random() * lookPool.length)]
  if (!look) return null
  const styleIds = styleDescendants(data, styleId)
  const items: { slot: string; prenda: Prenda }[] = []
  for (const slot of look.slots) {
    const def = SLOTS.find((s) => s.key === slot)
    let candidates = data.prendas.filter((p) =>
      p.estilos.some((s) => styleIds.includes(s)) &&
      (!def || categoriaPathGroup(data, p.categoria_id) === def.grupo))

    // Prendas usadas por este look son las mejores candidatas.
    const lookConjuntos = data.conjuntos.filter((c) => c.look_id === look.id)
    const prefered = data.conjunto_prendas
      .filter((cp) => lookConjuntos.some((c) => c.id === cp.conjunto_id) && cp.slot === slot)
      .map((cp) => byId(data.prendas, cp.prenda_id))
      .filter((p): p is Prenda => !!p)
    if (prefered.length) candidates = prefered

    if (!candidates.length) continue
    const ranked = candidates.map((p) => ({
      p,
      score: (p.favorito ? 4 : 0) + Math.max(0, 6 - p.uso_count) * 0.4 + Math.random() * 3,
    })).sort((a, b) => b.score - a.score)
    items.push({ slot, prenda: ranked[0].p })
  }
  if (!items.length) return null
  return { look, items }
}

function categoriaPathGroup(data: DBState, id: number | null): string | null {
  const c = byId(data.categorias, id)
  return c?.grupo || null
}

export function shortDate(iso: string | null): string {
  if (!iso) return 'Nunca'
  const d = new Date(iso)
  const days = Math.floor((Date.now() - d.getTime()) / 86400000)
  if (days <= 0) return 'Hoy'
  if (days === 1) return 'Ayer'
  if (days < 30) return `Hace ${days} días`
  return d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' })
}

export function hashColor(text: string): string {
  let h = 0
  for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) % 360
  return `hsl(${h} 22% 42%)`
}
