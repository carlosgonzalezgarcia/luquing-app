export type Categoria = {
  id: number; nombre: string; grupo: string; padre_id: number | null; icono?: string; orden: number
}
export type Estilo = {
  id: number; nombre: string; descripcion: string; color: string; padre_id: number | null; orden: number
}
export type Prenda = {
  id: number; nombre: string; categoria_id: number | null; color: string; material: string
  formalidad: number; estilos: number[]; temporadas: string[]; ocasiones: string[]
  tags: string[]; favorito: boolean; notas: string; demo: boolean
  uso_count: number; last_worn: string | null; created_at: string
}
export type Look = {
  id: number; estilo_id: number; nombre: string; descripcion: string
  slots: string[]; favorito: boolean; demo: boolean
}
export type Conjunto = {
  id: number; nombre: string; estilo_id: number | null; look_id: number | null
  ocasiones: string[]; temporadas: string[]; notas: string
  favorito: boolean; demo: boolean; created_at: string
}
export type CP = { conjunto_id: number; prenda_id: number; slot: string; orden: number }
export type Foto = { id: number; entity_type: 'prenda' | 'conjunto' | 'look'; entity_id: number; path: string; orden: number }
export type Uso = { id: number; prenda_id: number; conjunto_id: number | null; fecha: string; nota: string | null }

export type DBState = {
  categorias: Categoria[]
  estilos: Estilo[]
  prendas: Prenda[]
  looks: Look[]
  conjuntos: Conjunto[]
  conjunto_prendas: CP[]
  fotos: Foto[]
  usos: Uso[]
}

export type View =
  | { kind: 'home' }
  | { kind: 'styles' }
  | { kind: 'style'; id: number }
  | { kind: 'category'; id: number; styleId?: number }
  | { kind: 'prenda'; id: number }
  | { kind: 'look'; id: number }
  | { kind: 'conjunto'; id: number }
  | { kind: 'gallery'; mode?: 'all' | 'conjuntos' | 'prendas' }
  | { kind: 'favoritos' }
  | { kind: 'all' }

export const SLOTS: { key: string; label: string; grupo: string }[] = [
  { key: 'inferior', label: 'Inferior', grupo: 'inferior' },
  { key: 'superior', label: 'Superior', grupo: 'torso' },
  { key: 'capa', label: 'Capa', grupo: 'capas' },
  { key: 'calzado', label: 'Calzado', grupo: 'calzado' },
  { key: 'accesorios', label: 'Accesorios', grupo: 'accesorios' },
]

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
