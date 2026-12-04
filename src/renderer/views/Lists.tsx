import React, { useState } from 'react'
import { Heart, Pencil, Plus, Search, Shirt } from 'lucide-react'
import { useApp } from '../state/store'
import { ConjuntoCard, EmptyState, LookCard, PrendaCard, StyleCard } from '../components/Cards'
import { conjuntosInStyle, looksInStyle, styleTree } from '../lib/utils'
import { GRUPOS } from '../lib/types'

export function StylesView({ onNew, onEdit }: { onNew: () => void; onEdit: (id: number) => void }) {
  const { data, navigate } = useApp()
  const roots = styleTree(data)
  return (
    <div className="view">
      <header className="view-header">
        <span className="eyebrow">MAPA DE ESTILOS</span>
        <div className="view-header-row"><h1>Todos los estilos</h1>
          <div className="header-actions"><button className="btn btn-ghost" onClick={() => roots[0] && navigate({ kind: 'style', id: roots[0].id })}>Explorar</button>
            <button className="btn btn-primary" onClick={onNew}><Plus size={15} /> Nuevo estilo</button></div>
        </div>
        <p>Cada rama agrupa looks, prendas y conjuntos. Una prenda puede vivir en varias ramas a la vez.</p>
      </header>
      {roots.map((root) => <section className="section" key={root.id}>
        <div className="section-head">
          <div><span className="dot-big" style={{ background: root.color }} /><h2>{root.nombre}</h2></div>
          <button className="text-btn" onClick={() => onEdit(root.id)}><Pencil size={14} /> Editar rama</button>
        </div>
        <p className="muted section-desc">{root.descripcion}</p>
        <div className="style-grid compact">
          {styleTree(data, root.id).map((child) => <StyleCard key={child.id} estilo={child} count={conjuntosInStyle(data, child.id).length}
            onClick={() => navigate({ kind: 'style', id: child.id })} />)}
          <button className="add-tile" onClick={onNew}><Plus size={18} /><span>Nueva variedad</span></button>
        </div>
      </section>)}
    </div>
  )
}

export function AllView({ onNew, onNewCategoria }: { onNew: () => void; onNewCategoria: () => void }) {
  const { data, navigate } = useApp()
  const [q, setQ] = useState('')
  const [group, setGroup] = useState('Todos')
  const [fav, setFav] = useState(false)
  let prendas = data.prendas.filter((p) =>
    (!q || `${p.nombre} ${p.color} ${p.material} ${p.tags.join(' ')}`.toLowerCase().includes(q.toLowerCase())) &&
    (group === 'Todos' || data.categorias.find((c) => c.id === p.categoria_id)?.grupo === group) &&
    (!fav || p.favorito))
  return (
    <div className="view">
      <header className="view-header">
        <span className="eyebrow">INVENTARIO</span>
        <div className="view-header-row"><h1>Todas las prendas</h1>
          <div className="header-actions">
            <button className="btn btn-ghost" onClick={onNewCategoria}><Plus size={15} /> Categoría</button>
            <button className="btn btn-primary" onClick={onNew}><Plus size={15} /> Nueva prenda</button>
          </div>
        </div>
        <p>Catálogo plano por lo que cada prenda <em>es</em>. Su uso por estilos está en cada ficha.</p>
      </header>
      <div className="filter-bar">
        <div className="search-inline"><Search size={16} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar prenda, color, etiqueta…" /></div>
        <select value={group} onChange={(e) => setGroup(e.target.value)}><option>Todos</option>{GRUPOS.map((g) => <option key={g.key} value={g.key}>{g.label}</option>)}</select>
        <button className={`chip ${fav ? 'active' : ''}`} onClick={() => setFav(!fav)}><Heart size={13} /> Favoritas</button>
        <span className="results-count">{prendas.length} resultados</span>
      </div>
      {GRUPOS.map((g) => {
        const items = prendas.filter((p) => data.categorias.find((c) => c.id === p.categoria_id)?.grupo === g.key)
        if (!items.length) return null
        return <section className="section group-section" key={g.key}>
          <div className="section-head"><div><span className="group-dot" style={{ background: g.color }} /><h2>{g.label}</h2></div><span className="muted">{items.length}</span></div>
          <div className="prenda-grid">{items.map((p) => <PrendaCard key={p.id} prenda={p} onClick={() => navigate({ kind: 'prenda', id: p.id })} />)}</div>
        </section>
      })}
      {!prendas.length && <EmptyState title="No hay resultados" text="Ajusta los filtros o añade una prenda nueva." action={<button className="btn btn-primary" onClick={onNew}>Añadir prenda</button>} />}
    </div>
  )
}

export function FavoritosView() {
  const { data, navigate } = useApp()
  const [tab, setTab] = useState<'conjuntos' | 'prendas' | 'looks'>('conjuntos')
  const conjuntos = data.conjuntos.filter((c) => c.favorito)
  const prendas = data.prendas.filter((p) => p.favorito)
  const looks = data.looks.filter((l) => l.favorito)
  return (
    <div className="view">
      <header className="view-header"><span className="eyebrow">LO QUE MÁS TE GUSTA</span>
        <div className="view-header-row"><h1>Favoritos</h1></div>
        <p>Accesos rápidos a tus combinaciones y prendas favoritas.</p>
      </header>
      <div className="tabs">
        <button className={tab === 'conjuntos' ? 'active' : ''} onClick={() => setTab('conjuntos')}>Conjuntos <span>{conjuntos.length}</span></button>
        <button className={tab === 'prendas' ? 'active' : ''} onClick={() => setTab('prendas')}>Prendas <span>{prendas.length}</span></button>
        <button className={tab === 'looks' ? 'active' : ''} onClick={() => setTab('looks')}>Looks <span>{looks.length}</span></button>
      </div>
      {tab === 'conjuntos' && (conjuntos.length ? <div className="conjunto-grid">{conjuntos.map((c) =>
        <ConjuntoCard key={c.id} conjunto={c} onClick={() => navigate({ kind: 'conjunto', id: c.id })} />)}</div>
        : <EmptyState title="Sin favoritos" text="Marca el corazón de un conjunto para guardarlo aquí." />)}
      {tab === 'prendas' && (prendas.length ? <div className="prenda-grid">{prendas.map((p) =>
        <PrendaCard key={p.id} prenda={p} onClick={() => navigate({ kind: 'prenda', id: p.id })} />)}</div>
        : <EmptyState title="Sin favoritas" text="Marca el corazón de una prenda para guardarla aquí." />)}
      {tab === 'looks' && (looks.length ? <div className="look-grid">{looks.map((l) =>
        <LookCard key={l.id} look={l} count={data.conjuntos.filter((c) => c.look_id === l.id).length} onClick={() => navigate({ kind: 'look', id: l.id })} />)}</div>
        : <EmptyState title="Sin looks favoritos" text="Marca un look con estrella para guardarlo aquí." />)}
    </div>
  )
}
