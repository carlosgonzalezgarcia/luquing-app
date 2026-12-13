export type PantoneColor = {
  nombre: string
  hex: string
  familia: 'neutro' | 'frio' | 'calido' | 'chillon'
}

/**
 * Orden vertical del Pantone: neutros y colores chillones mezclados a propósito.
 * No es una clasificación; es una guía visual para encontrar combinaciones.
 */
export const PANTONE_COLORS: PantoneColor[] = [
  { nombre: 'Blanco óptico', hex: '#f7f4ec', familia: 'neutro' },
  { nombre: 'Negro azabache', hex: '#141414', familia: 'neutro' },
  { nombre: 'Gris perla', hex: '#c9c6be', familia: 'neutro' },
  { nombre: 'Rojo cereza', hex: '#b32631', familia: 'chillon' },
  { nombre: 'Blanco roto', hex: '#efe9dc', familia: 'neutro' },
  { nombre: 'Negro carbón', hex: '#2a2a2a', familia: 'neutro' },
  { nombre: 'Gris marengo', hex: '#5c6166', familia: 'neutro' },
  { nombre: 'Fucsia', hex: '#c0447a', familia: 'chillon' },
  { nombre: 'Beige arena', hex: '#cdb99a', familia: 'neutro' },
  { nombre: 'Azul eléctrico', hex: '#2d5bd1', familia: 'chillon' },
  { nombre: 'Gris niebla', hex: '#a8a9a4', familia: 'neutro' },
  { nombre: 'Naranja quemado', hex: '#c26a32', familia: 'calido' },
  { nombre: 'Camel', hex: '#b48a5c', familia: 'calido' },
  { nombre: 'Verde oliva', hex: '#59633a', familia: 'frio' },
  { nombre: 'Rosa palo', hex: '#d8a7a1', familia: 'calido' },
  { nombre: 'Amarillo mostaza', hex: '#c9a227', familia: 'calido' },
  { nombre: 'Marrón cuero', hex: '#6b4a33', familia: 'calido' },
  { nombre: 'Turquesa', hex: '#2f8f8a', familia: 'frio' },
  { nombre: 'Azul marino', hex: '#1f2a44', familia: 'frio' },
  { nombre: 'Lila', hex: '#9a86b8', familia: 'frio' },
  { nombre: 'Azul cielo', hex: '#a9c6dd', familia: 'frio' },
  { nombre: 'Verde bosque', hex: '#2d4a36', familia: 'frio' },
  { nombre: 'Burdeos', hex: '#6e2638', familia: 'calido' },
  { nombre: 'Crema', hex: '#e6d8bd', familia: 'neutro' },
]

const norm = (s: string) => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()

const ALIASES: Record<string, string> = {
  'blanco': '#f7f4ec',
  'blanco optico': '#f7f4ec',
  'blanco roto': '#efe9dc',
  'negro': '#141414',
  'negro azabache': '#141414',
  'negro carbon': '#2a2a2a',
  'gris': '#a8a9a4',
  'gris claro': '#c9c6be',
  'gris perla': '#c9c6be',
  'gris medio': '#7b7f84',
  'gris oscuro': '#4a4f56',
  'gris marengo': '#5c6166',
  'beige': '#cdb99a',
  'beige arena': '#cdb99a',
  'camel': '#b48a5c',
  'marron': '#6b4a33',
  'marron cuero': '#6b4a33',
  'azul marino': '#1f2a44',
  'azul claro': '#7fa4c9',
  'azul cielo': '#a9c6dd',
  'azul electrico': '#2d5bd1',
  'verde oliva': '#59633a',
  'verde bosque': '#2d4a36',
  'rojo': '#b32631',
  'rojo cereza': '#b32631',
  'burdeos': '#6e2638',
  'rosa palo': '#d8a7a1',
  'fucsia': '#c0447a',
  'lila': '#9a86b8',
  'turquesa': '#2f8f8a',
  'mostaza': '#c9a227',
  'amarillo mostaza': '#c9a227',
  'naranja': '#c26a32',
  'naranja quemado': '#c26a32',
  'crema': '#e6d8bd',
}

export function isHex(value: string | null | undefined): value is string {
  return !!value && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(value)
}

export function hexForColorName(name: string | null | undefined): string | null {
  const n = norm(name || '')
  if (!n) return null
  if (ALIASES[n]) return ALIASES[n]
  const exact = PANTONE_COLORS.find((c) => norm(c.nombre) === n)
  if (exact) return exact.hex
  const partial = PANTONE_COLORS.find((c) => n.includes(norm(c.nombre)) || norm(c.nombre).includes(n))
  return partial?.hex || null
}

export function colorNameForHex(hex: string | null | undefined): string {
  const value = (hex || '').toLowerCase()
  if (!isHex(value)) return ''
  const exact = PANTONE_COLORS.find((c) => c.hex.toLowerCase() === value)
  if (exact) return exact.nombre
  return value
}

export function pantoneForHex(hex: string | null | undefined): PantoneColor | null {
  const value = (hex || '').toLowerCase()
  if (!isHex(value)) return null
  return PANTONE_COLORS.find((c) => c.hex.toLowerCase() === value) || null
}

export function isDark(hex: string | null | undefined): boolean {
  if (!isHex(hex)) return false
  let value = hex.slice(1)
  if (value.length === 3) value = value.split('').map((c) => c + c).join('')
  const r = parseInt(value.slice(0, 2), 16)
  const g = parseInt(value.slice(2, 4), 16)
  const b = parseInt(value.slice(4, 6), 16)
  return (r * 299 + g * 587 + b * 114) / 1000 < 145
}
