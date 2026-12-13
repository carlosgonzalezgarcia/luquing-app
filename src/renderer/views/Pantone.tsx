import React, { useMemo, useState } from 'react'
import { ArrowRight, Palette, Plus, Shirt } from 'lucide-react'
import { useApp } from '../state/store'
import { PANTONE_COLORS, PantoneColor, colorNameForHex, hexForColorName, isDark } from '../lib/pantone'
import { Prenda } from '../lib/types'
import { MatrixGallery } from '../components/Matrices'
import { ConjuntoCard, PrendaCard } from '../components/Cards'
import { Photo } from '../components/Photo'
import { categoriaPath, fotosOf, prendasOfConjunto } from '../lib/utils'

type ColorEntry = PantoneColor & { prendas: Prenda[] }

export function PantoneView({ onUseMatrix, onEditMatrix, onNewMatrix, onNewPrenda }: {
  onUseMatrix: (id: number) => void
  onEditMatrix: (id: number) => void
  onNewMatrix: () => void
  onNewPrenda: () => void
}) {
  const { data, navigate } = useApp()

  const palette = useMemo(() => {
    const map = new Map<string, ColorEntry>()
    PANTONE_COLORS.forEach((c) => map.set(c.hex.toLowerCase(), { ...c, prendas: [] }))
    data.prendas.forEach((p) => {
      const hex = (p.color_hex || hexForColorName(p.color) || '').toLowerCase()
      if (!/^#([0-9a-f]{3}|[0-9a-f]{6})$/.test(hex)) return
      if (!map.has(hex)) map.set(hex, { nombre: colorNameForHex(hex) || p.color || hex, hex, familia: 'neutro', prendas: [] })
      map.get(hex)!.prendas.push(p)
    })
    return Array.from(map.values())
  }, [data.prendas])

  const [selectedHex, setSelectedHex] = useState(() =>
    palette.find((c) => c.prendas.length > 0)?.hex || palette[0]?.hex || '#f7f4ec'
  )
  const selected = palette.find((c) => c.hex.toLowerCase() === selectedHex.toLowerCase()) || palette[0]

  const conjuntosDelColor = useMemo(() => data.conjuntos.filter((c) =>
    prendasOfConjunto(data, c.id).some(({ prenda }) => {
      const hex = (prenda.color_hex || hexForColorName(prenda.color) || '').toLowerCase()
      return selected && hex === selected.hex.toLowerCase()
    })
  ), [data, selected])

  return (
    <div className="view pantone-view">
      <header className="view-header">
        <span className="eyebrow">COLOR Y CAPAS</span>
        <div className="view-header-row">
          <h1>Pantone y matrices</h1>
          <div className="header-actions">
            <button className="btn btn-ghost" onClick={onNewPrenda}><Shirt size={15} /> Nueva prenda</button>
            <button className="btn btn-primary" onClick={onNewMatrix}><Plus size={15} /> Nueva matriz</button>
          </div>
        </div>
        <p>Colores en vertical, de los neutros a los chillones, y recetas de capas para asociar a tus conjuntos. Las estrellas van abajo y se editan con un clic.</p>
      </header>

      <section className="pantone-layout">
        <div className="pantone-column">
          <div className="pantone-column-head">
            <span className="eyebrow"><Palette size={13} /> PANTONE VERTICAL</span>
            <span>{palette.reduce((n, c) => n + c.prendas.length, 0)} prendas</span>
          </div>
          <div className="pantone-list">
            {palette.map((color) => {
              const active = selected?.hex.toLowerCase() === color.hex.toLowerCase()
              const dark = isDark(color.hex)
              return (
                <button
                  key={color.hex}
                  className={`pantone-row ${active ? 'active' : ''}`}
                  onClick={() => setSelectedHex(color.hex)}
                >
                  <span
                    className={`pantone-swatch ${dark ? 'dark' : ''}`}
                    style={{ background: color.hex }}
                    aria-hidden
                  >
                    <span>{color.hex.replace('#', '').toUpperCase()}</span>
                  </span>
                  <span className="pantone-row-copy">
                    <strong>{color.nombre}</strong>
                    <small>{color.familia}</small>
                  </span>
                  <span className="pantone-row-count">{color.prendas.length}</span>
                </button>
              )
            })}
          </div>
        </div>

        <div className="pantone-detail">
          {selected && (
            <>
              <div className={`pantone-hero ${isDark(selected.hex) ? 'on-dark' : ''}`} style={{ background: selected.hex }}>
                <div>
                  <span className="eyebrow">COLOR SELECCIONADO</span>
                  <h2>{selected.nombre}</h2>
                  <code>{selected.hex.toUpperCase()}</code>
                </div>
                <div className="pantone-hero-counts">
                  <span><strong>{selected.prendas.length}</strong> prendas</span>
                  <span><strong>{conjuntosDelColor.length}</strong> conjuntos</span>
                </div>
              </div>

              <div className="pantone-detail-section">
                <div className="section-head">
                  <div><h3>Prendas en este color</h3></div>
                  <button className="text-btn" onClick={() => navigate({ kind: 'all' })}>Ver inventario <ArrowRight size={14} /></button>
                </div>
                {selected.prendas.length ? (
                  <div className="pantone-prenda-list">
                    {selected.prendas.map((p) => (
                      <button key={p.id} className="pantone-prenda" onClick={() => navigate({ kind: 'prenda', id: p.id })}>
                        <Photo name={fotosOf(data, 'prenda', p.id)[0]?.path} label={p.nombre} color={selected.hex} />
                        <span>
                          <strong>{p.nombre}</strong>
                          <small>{categoriaPath(data, p.categoria_id)}</small>
                        </span>
                        <ArrowRight size={14} />
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="pantone-empty">
                    <p>Aún no hay prendas con este color.</p>
                    <button className="btn btn-ghost" onClick={onNewPrenda}>Añadir prenda con este tono</button>
                  </div>
                )}
              </div>

              <div className="pantone-detail-section">
                <div className="section-head">
                  <div><h3>Conjuntos que lo combinan</h3></div>
                  <span className="muted small">La misma prenda aparece desde todos sus conjuntos.</span>
                </div>
                {conjuntosDelColor.length ? (
                  <div className="conjunto-grid">
                    {conjuntosDelColor.map((c) => (
                      <ConjuntoCard key={c.id} conjunto={c} onClick={() => navigate({ kind: 'conjunto', id: c.id })} />
                    ))}
                  </div>
                ) : (
                  <div className="pantone-empty">
                    <p>Este color todavía no está asociado a ningún conjunto.</p>
                    <button className="btn btn-ghost" onClick={() => navigate({ kind: 'all' })}>Buscar prendas para combinarlo</button>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </section>

      <section className="section matrix-section">
        <div className="section-head">
          <div>
            <span className="eyebrow">MENÚ DE ESTILOS</span>
            <h2>Matrices de capas</h2>
          </div>
          <button className="btn btn-primary" onClick={onNewMatrix}><Plus size={15} /> Nueva matriz</button>
        </div>
        <p className="section-desc">Cada tarjeta es una receta: suéter debajo de sobre camisa, chaqueta o abrigo encima, pantalón y calzado. Pulsa «Usar» para crear un conjunto con esa matriz.</p>
        <MatrixGallery onUse={onUseMatrix} onEdit={onEditMatrix} onNew={onNewMatrix} />
      </section>
    </div>
  )
}
