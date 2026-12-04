import React, { useState } from 'react'
import { Images, Shirt, Layers3 } from 'lucide-react'
import { useApp } from '../state/store'
import { EmptyState } from '../components/Cards'
import { Photo } from '../components/Photo'
import { Lightbox, LightItem } from '../components/Lightbox'
import { byId, fotosOf, prendasOfConjunto } from '../lib/utils'

export function GalleryView({ mode: initial = 'all' }: { mode?: 'all' | 'conjuntos' | 'prendas' }) {
  const { data, navigate } = useApp()
  const [mode, setMode] = useState(initial)
  const [light, setLight] = useState<number | null>(null)

  const conjuntos = mode === 'prendas' ? [] : data.conjuntos
  const prendas = mode === 'conjuntos' ? [] : data.prendas.filter((p) => fotosOf(data, 'prenda', p.id).length > 0)

  const items: LightItem[] = [
    ...conjuntos.map((c) => {
      const fotos = fotosOf(data, 'conjunto', c.id)
      const label = c.nombre
      const color = byId(data.estilos, c.estilo_id)?.color
      const meta = prendasOfConjunto(data, c.id).map((p) => p.prenda.nombre).join(' · ')
      const onOpen = () => navigate({ kind: 'conjunto', id: c.id })
      return fotos.length
        ? fotos.map((f) => ({ name: f.path, label, color, meta, onOpen }))
        : [{ name: null, label, color, meta, onOpen }]
    }).flat(),
    ...prendas.map((p) => {
      const fotos = fotosOf(data, 'prenda', p.id)
      return fotos.map((f) => ({ name: f.path, label: p.nombre, color: byId(data.estilos, p.estilos[0])?.color, meta: 'Prenda suelta', onOpen: () => navigate({ kind: 'prenda', id: p.id }) }))
    }).flat(),
  ]

  return (
    <div className="view gallery-view">
      <header className="view-header">
        <span className="eyebrow">INSPIRACIÓN VISUAL</span>
        <div className="view-header-row"><h1>Galería</h1></div>
        <p>Desliza con las flechas del teclado ← →. Cada imagen te lleva a su prenda o conjunto.</p>
      </header>
      <div className="tabs gallery-tabs">
        <button className={mode === 'all' ? 'active' : ''} onClick={() => setMode('all')}><Images size={15} /> Todo <span>{items.length}</span></button>
        <button className={mode === 'conjuntos' ? 'active' : ''} onClick={() => setMode('conjuntos')}><Layers3 size={15} /> Conjuntos <span>{conjuntos.length}</span></button>
        <button className={mode === 'prendas' ? 'active' : ''} onClick={() => setMode('prendas')}><Shirt size={15} /> Prendas <span>{prendas.length}</span></button>
      </div>
      {items.length ? <div className="gallery-grid">
        {items.map((it, i) => (
          <button className="gallery-tile" key={i} onClick={() => setLight(i)} title={`Abrir: ${it.label}`}>
            <Photo name={it.name} label={it.label} color={it.color} />
            <span className="gallery-caption"><strong>{it.label}</strong>{it.meta && <small>{it.meta}</small>}</span>
            {it.name && <span className="gallery-real">FOTO</span>}
          </button>
        ))}
      </div> : <EmptyState title="Galería vacía" text="Añade fotos desde la ficha de una prenda o de un conjunto." />}
      {light !== null && <Lightbox items={items} start={light} onClose={() => setLight(null)} />}
    </div>
  )
}
