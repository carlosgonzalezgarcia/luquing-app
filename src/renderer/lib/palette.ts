import { Conjunto, DBState, Prenda } from '../lib/types'
import { byId, fotosOf, prendasOfConjunto } from './utils'
import { hexForColorName } from './pantone'

export type PaletteBlock = {
  key: string
  label: string
  slot: string
  color: string
  colorName: string
  prenda?: Prenda
}

const LABEL: Record<string, string> = {
  pelo: 'Pelo',
  exterior: 'Chaqueta / abrigo',
  capa: 'Sobre camisa',
  interior: 'Suéter',
  superior: 'Camiseta / camisa',
  inferior: 'Pantalón',
  calzado: 'Zapatos',
  accesorios: 'Accesorio',
}

export function colorOfPrenda(p?: Prenda | null): string {
  if (!p) return '#d8d5cc'
  return p.color_hex || hexForColorName(p.color) || '#d8d5cc'
}

export function paletteFromConjunto(data: DBState, conjunto: Conjunto): PaletteBlock[] {
  const items = prendasOfConjunto(data, conjunto.id)
  const blocks: PaletteBlock[] = []

  // Arriba: pelo por defecto (negro) o gorro si existe.
  const hat = items.find(({ slot, prenda }) => slot === 'accesorios' && /gorro|gorra|sombrero/i.test(prenda.nombre))
  if (hat) {
    blocks.push({ key: 'gorro', label: 'Gorro', slot: 'accesorios', color: colorOfPrenda(hat.prenda), colorName: hat.prenda.color || '', prenda: hat.prenda })
  } else {
    blocks.push({ key: 'pelo', label: 'Pelo', slot: 'pelo', color: '#171717', colorName: 'Negro' })
  }

  const slotOrder = ['exterior', 'capa', 'interior', 'superior', 'inferior', 'calzado']
  for (const slot of slotOrder) {
    const found = items.find((i) => i.slot === slot)
    if (!found) continue
    blocks.push({
      key: `${slot}-${found.prenda.id}`,
      label: LABEL[slot] || slot,
      slot,
      color: colorOfPrenda(found.prenda),
      colorName: found.prenda.color || '',
      prenda: found.prenda,
    })
  }

  // Otros accesorios (reloj, bolso...) al final.
  for (const item of items) {
    if (item.slot !== 'accesorios') continue
    if (hat && item.prenda.id === hat.prenda.id) continue
    blocks.push({
      key: `acc-${item.prenda.id}`,
      label: item.prenda.nombre,
      slot: 'accesorios',
      color: colorOfPrenda(item.prenda),
      colorName: item.prenda.color || '',
      prenda: item.prenda,
    })
  }

  return blocks
}

export function paletteSignature(blocks: PaletteBlock[]): string {
  return blocks.map((b) => `${b.slot}:${b.color.toLowerCase()}`).join('|')
}

export function outfitPhoto(data: DBState, conjuntoId: number) {
  return fotosOf(data, 'conjunto', conjuntoId)[0] || null
}
