import React, { useMemo, useState } from 'react'
import { ChevronDown, ChevronRight, FolderOpen, Grid2X2, Heart, Home, Images, Plus, Search, Shirt, Shuffle, Download, Upload, Trash2, Layers3, Palette } from 'lucide-react'
import { useApp } from '../state/store'
import { conjuntosInStyle, styleTree } from '../lib/utils'
import { Estilo, View } from '../lib/types'

function Node({ estilo, depth, activeId, onPick }: { estilo: Estilo; depth: number; activeId: number | null; onPick: (id: number) => void }) {
  const { data } = useApp()
  const [open, setOpen] = useState(true)
  const children = styleTree(data, estilo.id)
  const active = activeId === estilo.id
  return (
    <div className="tree-node">
      <div className={`tree-row ${active ? 'active' : ''}`} style={{ paddingLeft: 8 + depth * 13 }} onClick={() => onPick(estilo.id)}>
        {children.length ? <button className="tree-toggle" onClick={(e) => { e.stopPropagation(); setOpen(!open) }}>
          {open ? <ChevronDown size={13} /> : <ChevronRight size={13} />}</button> : <span className="tree-toggle placeholder" />}
        <span className="tree-dot" style={{ background: estilo.color }} />
        <span className="tree-label">{estilo.nombre}</span>
        <span className="tree-count">{conjuntosInStyle(data, estilo.id).length}</span>
      </div>
      {open && children.map((c) => <Node key={c.id} estilo={c} depth={depth + 1} activeId={activeId} onPick={onPick} />)}
    </div>
  )
}

export function Sidebar({ onSurprise, onClearDemo }: { onSurprise: () => void; onClearDemo: () => void }) {
  const { data, view, navigate, toast, info } = useApp()
  const [q, setQ] = useState('')
  const [showData, setShowData] = useState(false)

  const results = useMemo(() => {
    if (!q.trim()) return []
    const s = q.toLowerCase()
    return [
      ...data.prendas.filter((p) => p.nombre.toLowerCase().includes(s)).slice(0, 4).map((p) => ({ label: p.nombre, kind: 'Prenda' as const, view: { kind: 'prenda' as const, id: p.id } })),
      ...data.conjuntos.filter((c) => c.nombre.toLowerCase().includes(s)).slice(0, 4).map((c) => ({ label: c.nombre, kind: 'Conjunto' as const, view: { kind: 'conjunto' as const, id: c.id } })),
      ...data.looks.filter((l) => l.nombre.toLowerCase().includes(s)).slice(0, 3).map((l) => ({ label: l.nombre, kind: 'Look' as const, view: { kind: 'look' as const, id: l.id } })),
      ...data.estilos.filter((e) => e.nombre.toLowerCase().includes(s)).slice(0, 3).map((e) => ({ label: e.nombre, kind: 'Estilo' as const, view: { kind: 'style' as const, id: e.id } })),
    ].slice(0, 10)
  }, [q, data])

  const activeStyle = view.kind === 'style' ? view.id : view.kind === 'look' ? data.looks.find((l) => l.id === view.id)?.estilo_id || null : null
  const item = (icon: React.ReactNode, label: string, v: View, key: string) => (
    <button key={key} className={`nav-item ${view.kind === v.kind ? 'active' : ''}`} onClick={() => navigate(v)}>{icon}<span>{label}</span></button>
  )

  return (
    <aside className="sidebar">
      <div className="brand" onClick={() => navigate({ kind: 'home' })}>
        <span className="brand-mark">L</span>
        <span className="brand-text"><strong>luquing</strong><small>tu armario, tus estilos</small></span>
      </div>

      <div className="sidebar-search">
        <Search size={16} />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar…" />
        {!!results.length && <div className="search-results">
          {results.map((r, i) => <button key={i} onClick={() => { navigate(r.view as View); setQ('') }}>
            <span className="search-kind">{r.kind}</span><strong>{r.label}</strong>
          </button>)}
        </div>}
      </div>

      <nav className="sidebar-nav">
        {item(<Home size={17} />, 'Inicio', { kind: 'home' }, 'home')}
        {item(<Layers3 size={17} />, 'Mapa de estilos', { kind: 'styles' }, 'styles')}
        {item(<Palette size={17} />, 'Pantone y matrices', { kind: 'pantone' }, 'pantone')}
        {item(<Shirt size={17} />, 'Todas las prendas', { kind: 'all' }, 'all')}
        {item(<Heart size={17} />, 'Favoritos', { kind: 'favoritos' }, 'fav')}
        {item(<Images size={17} />, 'Galería', { kind: 'gallery' }, 'gal')}
        <button className="nav-item surprise-nav" onClick={onSurprise}><Shuffle size={17} /><span>Sorpréndeme</span></button>
      </nav>

      <div className="sidebar-tree-head"><span>ESTILOS</span><button title="Nuevo estilo" onClick={() => navigate({ kind: 'styles' })}><Plus size={14} /></button></div>
      <div className="sidebar-tree">
        {styleTree(data).map((s) => <Node key={s.id} estilo={s} depth={0} activeId={activeStyle} onPick={(id) => navigate({ kind: 'style', id })} />)}
      </div>

      <div className="sidebar-footer">
        <button className="footer-toggle" onClick={() => setShowData(!showData)}><FolderOpen size={15} /> Mis datos <ChevronDown size={14} className={showData ? 'rot' : ''} /></button>
        {showData && <div className="footer-actions">
          <button onClick={async () => toast(await window.api.exportData() ? 'Copia exportada' : 'Exportación cancelada')}><Download size={14} /> Exportar copia</button>
          <button onClick={async () => { if (await window.api.importData()) { toast('Datos importados'); } }}><Upload size={14} /> Importar copia</button>
          <button onClick={() => window.api.openData()}><FolderOpen size={14} /> Abrir carpeta de datos</button>
          <button onClick={onClearDemo}><Trash2 size={14} /> Borrar datos de ejemplo</button>
          {info?.dbFile && <small className="data-path">{info.dbFile}</small>}
        </div>}
        <div className="footer-meta"><Grid2X2 size={13} /> {data.prendas.length} prendas · {data.conjuntos.length} conjuntos</div>
      </div>
    </aside>
  )
}
