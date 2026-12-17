import React, { useState } from 'react'
import { ArrowRight, Heart, Palette, Pencil, Plus, Shirt, Sparkles } from 'lucide-react'
import { useApp } from '../state/store'
import { ConjuntoCard, EmptyState, LookCard, PrendaCard, StyleCard } from '../components/Cards'
import { OutfitBoard } from '../components/PaletteBoard'
import { conjuntosInStyle, looksInStyle, prendasInStyle, styleTree } from '../lib/utils'
import { GRUPOS, OCASIONES, TEMPORADAS } from '../lib/types'

export function StyleView({ id, onEditStyle, onNewLook, onNewConjunto, onSurprise }: {
  id: number; onEditStyle: () => void; onNewLook: () => void; onNewConjunto: () => void; onSurprise: () => void
}) {
  const { data, navigate, save } = useApp()
  const [tab, setTab] = useState<'looks' | 'prendas' | 'conjuntos'>('looks')
  const [temp, setTemp] = useState('Todas')
  const [ocasion, setOcasion] = useState('Todas')
  const [onlyFav, setOnlyFav] = useState(false)
  const estilo = data.estilos.find((e) => e.id === id)
  if (!estilo) return <EmptyState title="Estilo no encontrado" text="Puede que se haya eliminado." />

  const looks = looksInStyle(data, id)
  const conjuntos = conjuntosInStyle(data, id)
  let prendas = prendasInStyle(data, id)
  if (temp !== 'Todas') prendas = prendas.filter((p) => p.temporadas.includes(temp))
  if (ocasion !== 'Todas') prendas = prendas.filter((p) => p.ocasiones.includes(ocasion))
  if (onlyFav) prendas = prendas.filter((p) => p.favorito)
  const children = styleTree(data, id)

  return (
    <div className="view" style={{ '--accent': estilo.color } as React.CSSProperties}>
      <header className="view-header style-header">
        <span className="eyebrow">ESTILO {estilo.padre_id ? '· DERIVADO' : '· RAÍZ'}</span>
        <div className="view-header-row">
          <h1>{estilo.nombre}</h1>
          <div className="header-actions">
            <button className="btn btn-ghost" onClick={onEditStyle}><Pencil size={15} /> Editar</button>
            <button className="btn btn-ghost" onClick={() => navigate({ kind: 'pantone', styleId: id })}><Palette size={15} /> Pantones</button>
            <button className="btn btn-ghost" onClick={onNewLook}><Plus size={15} /> Look</button>
            <button className="btn btn-primary" onClick={onNewConjunto}><Plus size={15} /> Conjunto</button>
          </div>
        </div>
        <p>{estilo.descripcion}</p>
        <div className="style-tags">
          <span>{looks.length} looks</span><span>{conjuntos.length} conjuntos</span><span>{prendasInStyle(data, id).length} prendas</span>
        </div>
      </header>

      <OutfitBoard
        conjuntos={conjuntos}
        title={`Pantones de ${estilo.nombre}`}
        subtitle="Bloques verticales por color: pelo/gorro, capas, pantalón y zapatos. Abre una combinación para ver la foto del outfit."
        onOpen={(cid) => navigate({ kind: 'pantone', styleId: id, conjuntoId: cid })}
      />

      {children.length > 0 && (
        <section className="section">
          <div className="section-head"><div><span className="eyebrow">DENTRO DE ESTE ESTILO</span><h2>Variedades</h2></div></div>
          <div className="style-grid compact">
            {children.map((c) => <StyleCard key={c.id} estilo={c} count={conjuntosInStyle(data, c.id).length} onClick={() => navigate({ kind: 'style', id: c.id })} />)}
          </div>
        </section>
      )}

      <div className="tabs">
        <button className={tab === 'looks' ? 'active' : ''} onClick={() => setTab('looks')}>Looks <span>{looks.length}</span></button>
        <button className={tab === 'prendas' ? 'active' : ''} onClick={() => setTab('prendas')}>Prendas <span>{prendasInStyle(data, id).length}</span></button>
        <button className={tab === 'conjuntos' ? 'active' : ''} onClick={() => setTab('conjuntos')}>Conjuntos <span>{conjuntos.length}</span></button>
        <button className="tabs-action" onClick={onSurprise}><Sparkles size={15} /> Sorpréndeme</button>
      </div>

      {tab === 'looks' && <>
        {looks.length ? <div className="look-grid">
          {looks.map((l) => <LookCard key={l.id} look={l} count={data.conjuntos.filter((c) => c.look_id === l.id).length}
            onClick={() => navigate({ kind: 'look', id: l.id })} />)}
        </div> : <EmptyState title="Aún no hay looks" text="Crea una idea de combinación con sus slots." action={<button className="btn btn-primary" onClick={onNewLook}>Nuevo look</button>} />}
      </>}

      {tab === 'prendas' && <>
        <div className="filter-bar">
          <select value={temp} onChange={(e) => setTemp(e.target.value)}><option>Todas</option>{TEMPORADAS.map((t) => <option key={t}>{t}</option>)}</select>
          <select value={ocasion} onChange={(e) => setOcasion(e.target.value)}><option>Todas</option>{OCASIONES.map((t) => <option key={t}>{t}</option>)}</select>
          <button className={`chip ${onlyFav ? 'active' : ''}`} onClick={() => setOnlyFav(!onlyFav)}><Heart size={13} /> Favoritas</button>
          <span className="results-count">{prendas.length} prendas</span>
        </div>
        {GRUPOS.map((g) => {
          const items = prendas.filter((p) => data.categorias.find((c) => c.id === p.categoria_id)?.grupo === g.key)
          if (!items.length) return null
          return <section className="section group-section" key={g.key}>
            <div className="section-head"><div><span className="group-dot" style={{ background: g.color }} /><h2>{g.label}</h2></div><span className="muted">{items.length}</span></div>
            <div className="prenda-grid">{items.map((p) => <PrendaCard key={p.id} prenda={p} onClick={() => navigate({ kind: 'prenda', id: p.id })} />)}</div>
          </section>
        })}
        {!prendas.length && <EmptyState title="Sin prendas con estos filtros" text="Prueba otra temporada u ocasión." />}
      </>}

      {tab === 'conjuntos' && (conjuntos.length ? <div className="conjunto-grid">
        {conjuntos.map((c) => <ConjuntoCard key={c.id} conjunto={c} onClick={() => navigate({ kind: 'conjunto', id: c.id })} />)}
      </div> : <EmptyState title="Sin conjuntos todavía" text="Guarda tu primera combinación de este estilo." action={<button className="btn btn-primary" onClick={onNewConjunto}>Nuevo conjunto</button>} />)}

      <div className="style-footer">
        <button className="text-btn" onClick={() => navigate({ kind: 'gallery' })}>Ver inspiración en galería <ArrowRight size={15} /></button>
        <button className="text-btn" onClick={() => navigate({ kind: 'all' })}>Explorar todas las prendas <Shirt size={15} /></button>
      </div>
    </div>
  )
}
