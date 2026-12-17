export type Categoria = {
  id: number; nombre: string; grupo: string; padre_id: number | null; icono?: string; orden: number
}
export type Estilo = {
  id: number; nombre: string; descripcion: string; color: string; padre_id: number | null; orden: number
}
export type Prenda = {
  id: number; nombre: string; categoria_id: number | null; color: string; color_hex: string | null; material: string
  formalidad: number; estilos: number[]; temporadas: string[]; ocasiones: string[]
  tags: string[]; favorito: boolean; notas: string; demo: boolean
  uso_count: number; last_worn: string | null; created_at: string
  calor: number; frio: number; estetica: number
}
export type Look = {
  id: number; estilo_id: number; nombre: string; descripcion: string
  slots: string[]; favorito: boolean; demo: boolean
}
export type Conjunto = {
  id: number; nombre: string; estilo_id: number | null; look_id: number | null
  ocasiones: string[]; temporadas: string[]; notas: string
  favorito: boolean; demo: boolean; created_at: string
  calor: number; frio: number; estetica: number; matriz_id: number | null
}
export type Capa = { key?: string; nombre: string; slot: string; rol?: string }
export type Matriz = {
  id: number; nombre: string; estilo_id: number | null; familia: string
  capas: Capa[]; temperatura: string; calor: number; frio: number; estetica: number
  notas: string; demo: boolean; orden: number; created_at: string
}
export type CP = { conjunto_id: number; prenda_id: number; slot: string; orden: number }
export type Foto = { id: number; entity_type: 'prenda' | 'conjunto' | 'look' | 'matriz'; entity_id: number; path: string; orden: number }
export type Uso = { id: number; prenda_id: number; conjunto_id: number | null; fecha: string; nota: string | null }

export type DBState = {
  categorias: Categoria[]
  estilos: Estilo[]
  prendas: Prenda[]
  looks: Look[]
  conjuntos: Conjunto[]
  matrices: Matriz[]
  conjunto_prendas: CP[]
  fotos: Foto[]
  usos: Uso[]
}

export type View =
  | { kind: 'home' }
  | { kind: 'styles' }
  | { kind: 'pantone'; styleId?: number; conjuntoId?: number }
  | { kind: 'style'; id: number }
  | { kind: 'category'; id: number; styleId?: number }
  | { kind: 'prenda'; id: number }
  | { kind: 'look'; id: number }
  | { kind: 'conjunto'; id: number }
  | { kind: 'gallery'; mode?: 'all' | 'conjuntos' | 'prendas' | 'matrices' }
  | { kind: 'favoritos' }
  | { kind: 'all' }

export const SLOTS: { key: string; label: string; grupo: string }[] = [
  { key: 'inferior', label: 'Pantalón / inferior', grupo: 'inferior' },
  { key: 'superior', label: 'Base: camiseta o camisa', grupo: 'torso' },
  { key: 'interior', label: 'Capa interior: suéter', grupo: 'torso' },
  { key: 'capa', label: 'Capa media: sobre camisa', grupo: 'capas' },
  { key: 'exterior', label: 'Capa exterior: chaqueta o abrigo', grupo: 'capas' },
  { key: 'calzado', label: 'Calzado', grupo: 'calzado' },
  { key: 'accesorios', label: 'Accesorios', grupo: 'accesorios' },
]

export const CAPAS: Capa[] = [
  { key: 'camiseta', nombre: 'Camiseta', slot: 'superior', rol: 'base' },
  { key: 'camiseta-larga', nombre: 'Camiseta larga', slot: 'superior', rol: 'base' },
  { key: 'camisa', nombre: 'Camisa', slot: 'superior', rol: 'base' },
  { key: 'sueter', nombre: 'Suéter', slot: 'interior', rol: 'interior' },
  { key: 'sudadera', nombre: 'Sudadera', slot: 'interior', rol: 'interior' },
  { key: 'sobrecamisa', nombre: 'Sobre camisa', slot: 'capa', rol: 'media' },
  { key: 'chaqueta', nombre: 'Chaqueta', slot: 'exterior', rol: 'exterior' },
  { key: 'chaqueta-gorro', nombre: 'Chaqueta con gorro', slot: 'exterior', rol: 'exterior' },
  { key: 'chaqueta-sin-gorro', nombre: 'Chaqueta sin gorro', slot: 'exterior', rol: 'exterior' },
  { key: 'abrigo', nombre: 'Abrigo', slot: 'exterior', rol: 'exterior' },
  { key: 'pantalon', nombre: 'Pantalón', slot: 'inferior', rol: 'base' },
  { key: 'pantalon-corto', nombre: 'Pantalón corto', slot: 'inferior', rol: 'base' },
  { key: 'calzado', nombre: 'Calzado', slot: 'calzado', rol: 'base' },
  { key: 'gorro', nombre: 'Gorro', slot: 'accesorios', rol: 'accesorio' },
]

export const FAMILIAS_MATRIZ = ['Invierno', 'Entretiempo', 'Verano', 'Formal', 'Kid', 'Casual']


export const GRUPOS: { key: string; label: string; color: string }[] = [
  { key: 'inferior', label: 'Pantalones', color: '#8a9c7c' },
  { key: 'torso', label: 'Torso', color: '#b48a72' },
  { key: 'capas', label: 'Capas', color: '#6f8296' },
  { key: 'calzado', label: 'Calzado', color: '#9b8265' },
  { key: 'accesorios', label: 'Accesorios', color: '#9b7f96' },
]

export const TEMPORADAS = ['Todo el año', 'Primavera', 'Verano', 'Otoño', 'Invierno']
export const OCASIONES = ['Diario', 'Oficina', 'Evento', 'Noche', 'Casa', 'Viaje', 'Deporte']

declare global {
  interface Window { api: any }
}
