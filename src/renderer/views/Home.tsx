import React from 'react'
import { ArrowRight, Sparkles, Shirt, Layers3, CalendarDays, AlertCircle, WandSparkles, Palette } from 'lucide-react'
import { useApp } from '../state/store'
import { ConjuntoCard, EmptyState, PrendaCard, StyleCard } from '../components/Cards'
import { conjuntosInStyle, gaps, olvidadas, styleTree } from '../lib/utils'
import { Photo } from '../components/Photo'
import { PANTONE_COLORS } from '../lib/pantone'

export function Home({ onSurprise, onNew }: { onSurprise: () => void; onNew: () => void }) {
  const { data, navigate } = useApp()
  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Buenos días' : hour < 20 ? 'Buenas tardes' : 'Buenas noches'
  const roots = styleTree(data)
  const olvidadasList = olvidadas(data).slice(0, 4)
  const huecos = gaps(data).slice(0, 4)
  const recientes = [...data.conjuntos].sort((a, b) => b.id - a.id).slice(0, 4)

  return (
    <div className="view home-view">
      <section className="hero">
        <div className="hero-copy">
          <span className="eyebrow">TU ARMARIO, TUS ESTILOS</span>
          <h1>{greeting}.<br /><em>¿Hoy qué quieres?</em></h1>
          <p>Empieza por un estilo. Dentro están tus prendas, tus looks y las combinaciones que ya funcionan.</p>
          <div className="hero-actions">
            <button className="btn btn-primary btn-lg" onClick={onSurprise}><WandSparkles size={18} /> Sorpréndeme</button>
            <button className="btn btn-ghost btn-lg" onClick={onNew}><Shirt size={18} /> Añadir prenda</button>
          </div>
        </div>
        <div className="hero-art">
          <div className="hero-art-card main"><Photo label="Tu estilo" color="#718d77" /></div>
          <div className="hero-art-card small one"><Photo label="Casual" color="#87a48e" /></div>
          <div className="hero-art-card small two"><Photo label="Formal" color="#41536c" /></div>
          <span className="hero-spark"><Sparkles size={18} /></span>
        </div>
      </section>

      <div className="stat-row">
        <div className="stat"><span className="stat-icon"><Shirt size={19} /></span><strong>{data.prendas.length}</strong><span>Prendas</span></div>
        <div className="stat"><span className="stat-icon"><Layers3 size={19} /></span><strong>{data.conjuntos.length}</strong><span>Conjuntos</span></div>
        <div className="stat"><span className="stat-icon"><Sparkles size={19} /></span><strong>{data.looks.length}</strong><span>Looks</span></div>
        <div className="stat"><span className="stat-icon"><CalendarDays size={19} /></span><strong>{olvidadas(data).length}</strong><span>Sin usar en 45 días</span></div>
      </div>

      <section className="section color-lab">
        <div className="color-lab-strip color-lab-stack" aria-hidden>
          {['#171717', '#2f4a6b', '#c8ae8a', '#59633a', '#f7f4ec'].map((c, i) => (
            <span key={i} className="color-lab-chip" style={{ background: c }} />
          ))}
        </div>
        <div className="color-lab-copy">
          <span className="eyebrow"><Palette size={13} /> PANTONE DE COMBINACIONES</span>
          <h2>Primero estilo, luego colores</h2>
          <p>Elige un estilo y verás sus combinaciones como bloques verticales de color: pelo/gorro arriba, capas en medio, pantalón y zapatos abajo. Cada bloque usa el color real de la prenda. Si hay foto del outfit, se muestra junto al pantone.</p>
          <button className="btn btn-primary" onClick={() => navigate({ kind: 'pantone' })}>Abrir pantones <ArrowRight size={15} /></button>
        </div>
      </section>

      <section className="section">
        <div className="section-head"><div><span className="eyebrow">PASO 1</span><h2>Elige tu estilo</h2></div>
          <button className="text-btn" onClick={() => navigate({ kind: 'styles' })}>Ver todos <ArrowRight size={15} /></button></div>
        <div className="style-grid">
          {roots.map((s) => <StyleCard key={s.id} estilo={s} count={conjuntosInStyle(data, s.id).length}
            onClick={() => navigate({ kind: 'style', id: s.id })} />)}
        </div>
      </section>

      <div className="home-columns">
        <section className="section">
          <div className="section-head"><div><span className="eyebrow">PARA NO OLVIDARLAS</span><h2>Prendas olvidadas</h2></div></div>
          {olvidadasList.length ? <div className="mini-grid">
            {olvidadasList.map((p) => <PrendaCard key={p.id} prenda={p} compact onClick={() => navigate({ kind: 'prenda', id: p.id })} />)}
          </div> : <EmptyState title="Todo se usa" text="Ninguna prenda lleva 45 días sin verse." />}
        </section>
        <section className="section">
          <div className="section-head"><div><span className="eyebrow">ARMARIO CON HUECOS</span><h2>Looks incompletos</h2></div></div>
          <div className="gap-list">
            {huecos.map(({ look, missing }) => (
              <button key={look.id} onClick={() => navigate({ kind: 'look', id: look.id })}>
                <AlertCircle size={16} />
                <span><strong>{look.nombre}</strong><small>Falta: {missing.join(', ')}</small></span>
                <ArrowRight size={15} />
              </button>
            ))}
            {!huecos.length && <EmptyState title="Sin huecos" text="Todos tus looks tienen combinaciones para cada slot." />}
          </div>
        </section>
      </div>

      <section className="section">
        <div className="section-head"><div><span className="eyebrow">INSPIRACIÓN</span><h2>Últimas combinaciones</h2></div>
          <button className="text-btn" onClick={() => navigate({ kind: 'gallery' })}>Abrir galería <ArrowRight size={15} /></button></div>
        <div className="conjunto-grid">
          {recientes.map((c) => <ConjuntoCard key={c.id} conjunto={c} onClick={() => navigate({ kind: 'conjunto', id: c.id })} />)}
        </div>
      </section>
    </div>
  )
}
