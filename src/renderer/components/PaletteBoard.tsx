import React from 'react'
import { Camera, ChevronRight, Shirt } from 'lucide-react'
import { useApp } from '../state/store'
import { Conjunto } from '../lib/types'
import { paletteFromConjunto, outfitPhoto } from '../lib/palette'
import { byId, fotosOf, prendasOfConjunto } from '../lib/utils'
import { Photo } from './Photo'

function textColor(hex: string) {
  const h = (hex || '').replace('#', '')
  if (h.length < 6) return '#1f2922'
  const r = parseInt(h.slice(0, 2), 16)
  const g = parseInt(h.slice(2, 4), 16)
  const b = parseInt(h.slice(4, 6), 16)
  return (r * 299 + g * 587 + b * 114) / 1000 < 145 ? '#f7f4ec' : '#1f2922'
}

export function PaletteStack({ conjunto, compact = false, onClick }: { conjunto: Conjunto; compact?: boolean; onClick?: () => void }) {
  const { data } = useApp()
  const blocks = paletteFromConjunto(data, conjunto)
  return (
    <button className={`palette-stack ${compact ? 'compact' : ''}`} onClick={onClick} title={conjunto.nombre}>
      {blocks.map((b) => (
        <span key={b.key} className="palette-block" style={{ background: b.color, color: textColor(b.color) }}>
          <span className="palette-block-label">{b.label}</span>
          {!compact && <span className="palette-block-color">{b.colorName || b.color}</span>}
        </span>
      ))}
      {!blocks.length && <span className="palette-block" style={{ background: '#eceae3' }}><span className="palette-block-label">Sin prendas</span></span>}
    </button>
  )
}

export function OutfitComboCard({ conjunto, onClick }: { conjunto: Conjunto; onClick: () => void }) {
  const { data } = useApp()
  const estilo = byId(data.estilos, conjunto.estilo_id)
  const blocks = paletteFromConjunto(data, conjunto)
  const foto = outfitPhoto(data, conjunto.id)
  const prendas = prendasOfConjunto(data, conjunto.id)

  return (
    <article className="outfit-combo" onClick={onClick}>
      <div className="outfit-combo-palette">
        <PaletteStack conjunto={conjunto} />
      </div>
      <div className="outfit-combo-photo">
        {foto ? <Photo name={foto.path} label={conjunto.nombre} /> : (
          <div className="outfit-photo-empty">
            <Camera size={22} />
            <strong>Sin foto de outfit</strong>
            <span>Sube una foto tuya con esta combinación.</span>
          </div>
        )}
        <span className="outfit-combo-count"><Shirt size={13} /> {prendas.length} prendas</span>
      </div>
      <div className="outfit-combo-body">
        <div className="outfit-combo-top">
          <span className="eyebrow">{estilo?.nombre || 'Sin estilo'}</span>
          <h3>{conjunto.nombre}</h3>
        </div>
        <div className="outfit-combo-legend">
          {blocks.map((b) => (
            <span key={b.key} className="legend-item">
              <i style={{ background: b.color }} />
              <span>{b.label}</span>
              <small>{b.prenda?.nombre || b.colorName}</small>
            </span>
          ))}
        </div>
        <div className="outfit-combo-foot">
          <span className="muted small">{foto ? 'Foto del outfit subida' : 'Pantone listo, falta foto'}</span>
          <span className="text-btn">Ver combinación <ChevronRight size={14} /></span>
        </div>
      </div>
    </article>
  )
}

export function OutfitBoard({ conjuntos, title, subtitle, onOpen }: {
  conjuntos: Conjunto[]
  title: string
  subtitle?: string
  onOpen: (id: number) => void
}) {
  if (!conjuntos.length) return null
  return (
    <section className="section">
      <div className="section-head"><div><span className="eyebrow">COMBINACIONES</span><h2>{title}</h2>{subtitle && <p className="muted">{subtitle}</p>}</div><span className="muted">{conjuntos.length}</span></div>
      <div className="outfit-combo-grid">
        {conjuntos.map((c) => <OutfitComboCard key={c.id} conjunto={c} onClick={() => onOpen(c.id)} />)}
      </div>
    </section>
  )
}
