import React, { useState } from 'react'
import { ArrowRight, Layers3, Pencil, Plus, Shirt } from 'lucide-react'
import { useApp } from '../state/store'
import { Matriz } from '../lib/types'
import { byId, fotosOf } from '../lib/utils'
import { Photo } from './Photo'
import { RatingStrip, ratingPhrase } from './Stars'

const TEMP_LABEL: Record<string, string> = {
  frio: 'Frío',
  calor: 'Calor',
  templado: 'Entretiempo',
}

const ROLE_LABEL: Record<string, string> = {
  base: 'base',
  interior: 'interior',
  media: 'capa media',
  exterior: 'exterior',
  accesorio: 'detalle',
}

function keysForMatrix(m: Matriz) {
  if (m.temperatura === 'calor') return ['calor', 'estetica'] as const
  if (m.temperatura === 'frio') return ['frio', 'estetica'] as const
  // templado: muestra frío y/o calor según tenga valor, más estética
  const keys: ('frio' | 'calor' | 'estetica')[] = []
  if ((m.frio || 0) > 0 || (m.calor || 0) === 0) keys.push('frio')
  if ((m.calor || 0) > 0) keys.push('calor')
  if (!keys.length) keys.push('frio')
  keys.push('estetica')
  return keys
}

export function MatrixCard({ matriz, onUse, onEdit, onSelect, selected = false }: {
  matriz: Matriz
  onUse?: (id: number) => void
  onEdit?: (id: number) => void
  onSelect?: (id: number) => void
  selected?: boolean
}) {
  const { data } = useApp()
  const estilo = byId(data.estilos, matriz.estilo_id)
  const relacionadas = data.conjuntos.filter((c) => c.matriz_id === matriz.id)
  const fotoPropia = fotosOf(data, 'matriz', matriz.id)[0]
  const fotoConjunto = relacionadas
    .map((c) => fotosOf(data, 'conjunto', c.id)[0])
    .find(Boolean)
  const foto = fotoPropia || fotoConjunto
  const accent = estilo?.color || '#718d77'
  const primary = matriz.temperatura === 'calor' ? 'calor' : 'frio'
  const value = Number(matriz[primary] || 0)
  const keys = keysForMatrix(matriz)

  return (
    <article
      className={`matrix-card ${selected ? 'selected' : ''} ${onSelect ? 'selectable' : ''}`}
      style={{ '--accent': accent } as React.CSSProperties}
      onClick={() => onSelect?.(matriz.id)}
      role={onSelect ? 'button' : undefined}
      tabIndex={onSelect ? 0 : undefined}
    >
      <div className="matrix-card-media">
        <Photo name={foto?.path} label={matriz.nombre} color={accent} />
        <span className="matrix-temp">{TEMP_LABEL[matriz.temperatura] || matriz.familia}</span>
      </div>
      <div className="matrix-card-body">
        <div className="matrix-card-head">
          <div>
            <span className="eyebrow matrix-family">{matriz.familia}{estilo ? ` · ${estilo.nombre}` : ''}</span>
            <h3>{matriz.nombre}</h3>
          </div>
          {onEdit && <button className="icon-btn" title="Editar matriz" onClick={(e) => { e.stopPropagation(); onEdit(matriz.id) }}><Pencil size={14} /></button>}
        </div>

        <div className="layer-stack" aria-label="Capas de la matriz">
          {matriz.capas.map((capa, i) => (
            <div className={`layer-row layer-${capa.rol || 'base'}`} key={`${capa.key || capa.nombre}-${i}`}>
              <span className="layer-index">{String(i + 1).padStart(2, '0')}</span>
              <span className="layer-name">{capa.nombre}</span>
              <span className="layer-role">{ROLE_LABEL[capa.rol || 'base'] || capa.rol}</span>
            </div>
          ))}
        </div>

        {matriz.notas && <p className="matrix-note-text">{matriz.notas}</p>}

        <div className="matrix-rating-block" onClick={(e) => e.stopPropagation()}>
          <p className="matrix-phrase">{ratingPhrase(primary, value)}</p>
          <RatingStrip item={matriz} table="matrices" keys={[...keys]} size={12} />
        </div>

        <div className="matrix-card-foot">
          <span className="matrix-count"><Shirt size={13} /> {relacionadas.length} {relacionadas.length === 1 ? 'conjunto' : 'conjuntos'}</span>
          {onUse && <button className="btn btn-primary btn-small" onClick={(e) => { e.stopPropagation(); onUse(matriz.id) }}><Plus size={13} /> Usar</button>}
        </div>
      </div>
    </article>
  )
}

export function MatrixGallery({ onUse, onEdit, onNew, onSelect, selectedId, compact = false }: {
  onUse?: (id: number) => void
  onEdit?: (id: number) => void
  onNew?: () => void
  onSelect?: (id: number) => void
  selectedId?: number | null
  compact?: boolean
}) {
  const { data } = useApp()
  const [familia, setFamilia] = useState('Todo')
  const [temperatura, setTemperatura] = useState('Todo')
  const familias = Array.from(new Set(data.matrices.map((m) => m.familia))).filter(Boolean)
  const filtered = data.matrices.filter((m) =>
    (familia === 'Todo' || m.familia === familia) &&
    (temperatura === 'Todo' || m.temperatura === temperatura)
  )

  return (
    <div className={`matrix-gallery ${compact ? 'compact' : ''}`}>
      <div className="filter-bar matrix-filters">
        <button className={`chip ${familia === 'Todo' ? 'active' : ''}`} onClick={() => setFamilia('Todo')}>Todo</button>
        {familias.map((f) => <button key={f} className={`chip ${familia === f ? 'active' : ''}`} onClick={() => setFamilia(f)}>{f}</button>)}
        <span className="filter-sep" />
        {['Todo', 'frio', 'templado', 'calor'].map((t) => (
          <button key={t} className={`chip ${temperatura === t ? 'active' : ''}`} onClick={() => setTemperatura(t)}>
            {t === 'Todo' ? 'Todas las temperaturas' : TEMP_LABEL[t]}
          </button>
        ))}
        <span className="results-count">{filtered.length} matrices</span>
      </div>
      <div className="matrix-grid">
        {filtered.map((m) => <MatrixCard key={m.id} matriz={m} onUse={onUse} onEdit={onEdit} onSelect={onSelect} selected={selectedId === m.id} />)}
        {onNew && <button className="matrix-add" onClick={onNew}><Plus size={22} /><span>Nueva matriz</span><small>Combina capas y asígnala a conjuntos</small></button>}
      </div>
      {!filtered.length && <div className="empty-state"><Layers3 size={26} /><h3>Sin matrices con este filtro</h3><p>Prueba otra familia o temperatura.</p></div>}
      {!!data.matrices.length && !onSelect && (
        <button className="text-btn matrix-foot-link" onClick={() => onUse && onUse(filtered[0]?.id || data.matrices[0].id)}>
          Crear un conjunto desde la primera matriz <ArrowRight size={14} />
        </button>
      )}
    </div>
  )
}
