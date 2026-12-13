import React from 'react'
import { Star } from 'lucide-react'
import { useApp } from '../state/store'

export type RatingKey = 'frio' | 'calor' | 'estetica'

export const RATING_META: Record<RatingKey, { label: string; hint: string }> = {
  frio: { label: 'Frío', hint: 'Cómo de bien abriga para el frío' },
  calor: { label: 'Calor', hint: 'Cómo de bien funciona con calor' },
  estetica: { label: 'Estética', hint: 'Lo bien que queda, sin clasificar' },
}

export function ratingKeysFor(temporadas: string[] = []): RatingKey[] {
  const cold = temporadas.includes('Invierno') || temporadas.includes('Otoño')
  const warm = temporadas.includes('Verano') || temporadas.includes('Primavera')
  if (cold && !warm) return ['frio', 'estetica']
  if (warm && !cold) return ['calor', 'estetica']
  return ['frio', 'calor', 'estetica']
}

export function ratingPhrase(key: RatingKey, value: number): string {
  const label = key === 'frio' ? 'el frío' : key === 'calor' ? 'el calor' : 'la estética'
  return `${value} ${value === 1 ? 'estrella' : 'estrellas'} para ${label}`
}

export function Stars({ value, onChange, label, size = 13, showNumber = false }: {
  value: number
  onChange?: (value: number) => void
  label?: string
  size?: number
  showNumber?: boolean
}) {
  const n = Math.max(0, Math.min(5, Number(value) || 0))
  return (
    <span className={`stars ${onChange ? 'stars-editable' : ''}`} onClick={(e) => e.stopPropagation()} title={label}>
      {label && <span className="stars-label">{label}</span>}
      <span className="stars-row">
        {[1, 2, 3, 4, 5].map((i) => onChange ? (
          <button
            type="button"
            key={i}
            className={`star-btn ${i <= n ? 'on' : ''}`}
            onClick={() => onChange(i === n ? 0 : i)}
            aria-label={`${label || 'Valorar'}: ${i} de 5`}
          >
            <Star size={size} fill={i <= n ? 'currentColor' : 'none'} />
          </button>
        ) : (
          <span key={i} className={`star-static ${i <= n ? 'on' : ''}`}>
            <Star size={size} fill={i <= n ? 'currentColor' : 'none'} />
          </span>
        ))}
      </span>
      {showNumber && <span className="stars-number">{n}/5</span>}
    </span>
  )
}

/** Estrellas editables al pie de una tarjeta. Guardan al hacer clic. */
export function RatingStrip({ item, table, keys, size = 12 }: {
  item: any
  table: 'prendas' | 'conjuntos' | 'matrices'
  keys?: RatingKey[]
  size?: number
}) {
  const { save } = useApp()
  const finalKeys = keys || ratingKeysFor(item.temporadas || [])
  return (
    <div className="rating-strip" onClick={(e) => e.stopPropagation()}>
      {finalKeys.map((key) => (
        <Stars
          key={key}
          value={item[key]}
          label={RATING_META[key].label}
          size={size}
          onChange={(value) => save(table, { ...item, [key]: value })}
        />
      ))}
    </div>
  )
}

/** Bloque grande para la ficha de detalle. */
export function RatingEditor({ item, table }: {
  item: any
  table: 'prendas' | 'conjuntos' | 'matrices'
}) {
  const { save } = useApp()
  return (
    <div className="rating-editor">
      {(['frio', 'calor', 'estetica'] as RatingKey[]).map((key) => (
        <div className="rating-editor-row" key={key}>
          <div>
            <strong>{RATING_META[key].label}</strong>
            <small>{RATING_META[key].hint}</small>
          </div>
          <Stars
            value={item[key]}
            label={RATING_META[key].label}
            size={18}
            showNumber
            onChange={(value) => save(table, { ...item, [key]: value })}
          />
        </div>
      ))}
      <p className="rating-note">Las estrellas no clasifican nada: solo describen esta prenda o conjunto por abajo.</p>
    </div>
  )
}
