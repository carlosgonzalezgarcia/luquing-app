import React, { useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import { Photo } from './Photo'

export type LightItem = { name: string | null; label: string; color?: string; meta?: string; onOpen?: () => void }

export function Lightbox({ items, start = 0, onClose }: { items: LightItem[]; start?: number; onClose: () => void }) {
  const [index, setIndex] = useState(start)
  const item = items[index]
  const move = (delta: number) => setIndex((i) => (i + delta + items.length) % items.length)

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight') move(1)
      if (e.key === 'ArrowLeft') move(-1)
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [items.length, onClose])

  if (!item) return null
  return (
    <div className="lightbox" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <button className="lightbox-close" onClick={onClose} aria-label="Cerrar galería"><X size={24} /></button>
      {items.length > 1 && <button className="lightbox-nav prev" onClick={() => move(-1)} aria-label="Anterior"><ChevronLeft size={30} /></button>}
      <div className="lightbox-stage">
        <Photo name={item.name} label={item.label} color={item.color} className="lightbox-photo" />
        <div className="lightbox-caption">
          <div>
            <h2>{item.label}</h2>
            {item.meta && <p>{item.meta}</p>}
          </div>
          <span className="lightbox-counter">{index + 1} / {items.length}</span>
        </div>
        {item.onOpen && <button className="btn btn-light" onClick={() => { onClose(); item.onOpen!() }}>Ver en el árbol →</button>}
      </div>
      {items.length > 1 && <button className="lightbox-nav next" onClick={() => move(1)} aria-label="Siguiente"><ChevronRight size={30} /></button>}
      {items.length > 1 && (
        <div className="lightbox-thumbs">
          {items.map((it, i) => (
            <button key={i} className={i === index ? 'active' : ''} onClick={() => setIndex(i)}>
              <Photo name={it.name} label={it.label} color={it.color} />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
