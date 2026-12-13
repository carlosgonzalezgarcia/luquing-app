import React from 'react'
import { ArrowUpRight, Heart, Layers3, Shirt, Sparkles } from 'lucide-react'
import { useApp } from '../state/store'
import { byId, fotosOf, formalidadLabel, prendasOfConjunto, shortDate } from '../lib/utils'
import { Conjunto, Estilo, Look, Prenda } from '../lib/types'
import { Photo } from './Photo'
import { RatingStrip } from './Stars'
import { hexForColorName } from '../lib/pantone'

export function StyleCard({ estilo, onClick, count }: { estilo: Estilo; onClick: () => void; count: number }) {
  return (
    <button className="style-card" onClick={onClick} style={{ '--accent': estilo.color || '#718d77' } as React.CSSProperties}>
      <span className="style-card-bar" />
      <span className="style-card-body">
        <span className="style-card-name">{estilo.nombre}</span>
        <span className="style-card-meta">{count} {count === 1 ? 'conjunto' : 'conjuntos'}</span>
      </span>
      <ArrowUpRight size={17} className="style-card-arrow" />
    </button>
  )
}

export function LookCard({ look, onClick, count }: { look: Look; onClick: () => void; count: number }) {
  const { data } = useApp()
  const estilo = byId(data.estilos, look.estilo_id)
  return (
    <button className="look-card" onClick={onClick} style={{ '--accent': estilo?.color || '#718d77' } as React.CSSProperties}>
      <div className="look-card-top">
        <span className="look-card-icon"><Layers3 size={18} /></span>
        {look.favorito && <Heart size={14} className="heart-on" fill="currentColor" />}
      </div>
      <h3>{look.nombre}</h3>
      <p>{look.descripcion || 'Una idea para combinar.'}</p>
      <div className="slot-pills">
        {look.slots.map((s) => <span key={s} className="slot-pill">{s}</span>)}
      </div>
      <span className="look-card-foot">{count} {count === 1 ? 'conjunto' : 'conjuntos'} <ArrowUpRight size={14} /></span>
    </button>
  )
}

export function ConjuntoCard({ conjunto, onClick, showPhoto = true }: { conjunto: Conjunto; onClick: () => void; showPhoto?: boolean }) {
  const { data, save } = useApp()
  const estilo = byId(data.estilos, conjunto.estilo_id)
  const foto = fotosOf(data, 'conjunto', conjunto.id)[0]
  const prendas = prendasOfConjunto(data, conjunto.id)
  return (
    <article className="conjunto-card" onClick={onClick}>
      <div className="conjunto-card-media">
        {showPhoto && <Photo name={foto?.path} label={conjunto.nombre} color={estilo?.color} />}
        <button className={`fav-btn ${conjunto.favorito ? 'is-fav' : ''}`} title="Favorito"
          onClick={(e) => { e.stopPropagation(); save('conjuntos', { ...conjunto, favorito: !conjunto.favorito }) }}>
          <Heart size={16} fill={conjunto.favorito ? 'currentColor' : 'none'} />
        </button>
        <span className="count-tag"><Shirt size={13} /> {prendas.length}</span>
      </div>
      <div className="conjunto-card-info">
        <h3>{conjunto.nombre}</h3>
        <div className="card-meta">
          {estilo && <span className="dot-tag" style={{ '--dot': estilo.color } as React.CSSProperties}>{estilo.nombre}</span>}
          {conjunto.ocasiones[0] && <span>{conjunto.ocasiones[0]}</span>}
        </div>
        <RatingStrip item={conjunto} table="conjuntos" />
      </div>
    </article>
  )
}

export function PrendaCard({ prenda, onClick, compact = false }: { prenda: Prenda; onClick: () => void; compact?: boolean }) {
  const { data, save } = useApp()
  const foto = fotosOf(data, 'prenda', prenda.id)[0]
  const cat = byId(data.categorias, prenda.categoria_id)
  const swatch = prenda.color_hex || hexForColorName(prenda.color)
  return (
    <article className={`prenda-card ${compact ? 'compact' : ''}`} onClick={onClick}>
      <div className="prenda-card-media">
        <Photo name={foto?.path} label={prenda.nombre} color={swatch || (cat?.grupo === 'calzado' ? '#9b8265' : undefined)} />
        <button className={`fav-btn ${prenda.favorito ? 'is-fav' : ''}`} title="Favorito"
          onClick={(e) => { e.stopPropagation(); save('prendas', { ...prenda, favorito: !prenda.favorito }) }}>
          <Heart size={16} fill={prenda.favorito ? 'currentColor' : 'none'} />
        </button>
        {swatch && <span className="color-tag" style={{ '--swatch': swatch } as React.CSSProperties} title={prenda.color} />}
      </div>
      <div className="prenda-card-info">
        <h3>{prenda.nombre}</h3>
        <p>{cat?.nombre || 'Sin categoría'} · {prenda.color || 'Sin color'}</p>
        {!compact && <div className="card-meta"><span>{formalidadLabel(prenda.formalidad)}</span><span>{shortDate(prenda.last_worn)}</span></div>}
        <RatingStrip item={prenda} table="prendas" />
      </div>
    </article>
  )
}

export function EmptyState({ title, text, action }: { title: string; text: string; action?: React.ReactNode }) {
  return (
    <div className="empty-state">
      <Sparkles size={26} />
      <h3>{title}</h3>
      <p>{text}</p>
      {action}
    </div>
  )
}
