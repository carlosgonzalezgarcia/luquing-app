import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { DBState, View } from '../lib/types'

const EMPTY: DBState = { categorias: [], estilos: [], prendas: [], looks: [], conjuntos: [], matrices: [], conjunto_prendas: [], fotos: [], usos: [] }

type Ctx = {
  data: DBState
  loading: boolean
  view: View
  history: View[]
  navigate: (v: View) => void
  back: () => void
  refresh: () => Promise<void>
  create: (table: string, obj: any) => Promise<any>
  save: (table: string, obj: any) => Promise<any>
  remove: (table: string, id: number) => Promise<any>
  setCp: (id: number, items: any[]) => Promise<any>
  addFotoFor: (file: File, type: 'prenda' | 'conjunto' | 'look' | 'matriz', id: number) => Promise<void>
  removeFoto: (id: number) => Promise<void>
  addUso: (conjuntoId: number, nota?: string) => Promise<void>
  toast: (msg: string) => void
  message: string | null
  info: any
}

const AppContext = createContext<Ctx>(null as any)

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<DBState>(EMPTY)
  const [loading, setLoading] = useState(true)
  const [view, setView] = useState<View>({ kind: 'home' })
  const [history, setHistory] = useState<View[]>([])
  const [message, setMessage] = useState<string | null>(null)
  const [info, setInfo] = useState<any>(null)
  const timer = useRef<any>(null)

  const toast = useCallback((msg: string) => {
    setMessage(msg)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setMessage(null), 3400)
  }, [])

  const refresh = useCallback(async () => {
    const next = await window.api.all()
    setData(next)
    setLoading(false)
  }, [])

  useEffect(() => {
    refresh().catch((e) => toast('No se pudo cargar el armario: ' + e.message))
    window.api.info().then(setInfo).catch(() => {})
  }, [])

  const navigate = useCallback((v: View) => {
    setView((cur) => { setHistory((h) => [...h.slice(-24), cur]); return v })
    window.scrollTo?.({ top: 0, behavior: 'smooth' })
  }, [])

  const back = useCallback(() => {
    setHistory((h) => {
      if (!h.length) return h
      setView(h[h.length - 1])
      return h.slice(0, -1)
    })
  }, [])

  const withToast = useCallback(async (fn: () => Promise<any>, msg?: string) => {
    try {
      const r = await fn()
      await refresh()
      if (msg) toast(msg)
      return r
    } catch (e: any) {
      toast('Error: ' + (e?.message || 'no se pudo guardar'))
      throw e
    }
  }, [refresh, toast])

  const create = useCallback((table: string, obj: any) => withToast(() => window.api.insert(table, obj)), [withToast])
  const save = useCallback((table: string, obj: any) => withToast(() => window.api.update(table, obj)), [withToast])
  const remove = useCallback((table: string, id: number) => withToast(() => window.api.remove(table, id)), [withToast])
  const setCp = useCallback((id: number, items: any[]) => withToast(() => window.api.setCp(id, items)), [withToast])

  const addFotoFor = useCallback(async (file: File, type: 'prenda' | 'conjunto' | 'look' | 'matriz', id: number) => {
    if (!file.type.startsWith('image/')) { toast('Ese archivo no es una imagen'); return }
    if (file.size > 20 * 1024 * 1024) { toast('Imagen demasiado grande (máx. 20 MB)'); return }
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const r = new FileReader()
      r.onload = () => resolve(String(r.result))
      r.onerror = () => reject(new Error('No se pudo leer la imagen'))
      r.readAsDataURL(file)
    })
    await withToast(async () => {
      const name = await window.api.saveFoto(dataUrl)
      await window.api.addFoto(name, type, id)
    }, 'Foto añadida')
  }, [withToast, toast])

  const removeFoto = useCallback((id: number) => withToast(() => window.api.removeFoto(id), 'Foto eliminada'), [withToast])
  const addUso = useCallback((conjuntoId: number, nota?: string) =>
    withToast(() => window.api.addUso(conjuntoId, new Date().toISOString(), nota || null), 'Guardado: hoy lo has usado'), [withToast])

  return (
    <AppContext.Provider value={{
      data, loading, view, history, navigate, back, refresh, create, save, remove, setCp,
      addFotoFor, removeFoto, addUso, toast, message, info,
    }}>
      {children}
    </AppContext.Provider>
  )
}

export const useApp = () => useContext(AppContext)
