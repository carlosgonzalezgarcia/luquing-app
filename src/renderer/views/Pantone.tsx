import React, { useEffect, useMemo, useState } from 'react'
import { ArrowRight, Camera, ChevronDown, Palette, Plus, Shirt, X } from 'lucide-react'
import { useApp } from '../state/store'
import { byId, fotosOf, prendasOfConjunto, styleDescendants } from '../lib/utils'
import { PaletteStack, OutfitComboCard } from '../components/PaletteBoard'
import { paletteFromConjunto, colorOfPrenda } from '../lib/palette'
import { MatrixGallery } from '../components/Matrices'
import { Photo } from '../components/Photo'
import { Conjunto, Matriz } from '../lib/types'

function styleLabel(data: any, id: number | null) {
  if (!id) return 'Todos los estilos'
  const s = byId(data.estilos as { id: number; nombre: string }[], id)
  return s?.nombre || 'Estilo'
}

function matchesMatrix(data: any, conjunto: Conjunto, matriz: Matriz): boolean {
  const items = prendasOfConjunto(data, conjunto.id)
  const hasSlot = (slot: string) => items.some((i: any) => i.slot === slot)
  const hasHat = items.some((i: any) => i.slot === 'accesorios' && /gorro|gorra|sombrero/i.test(i.prenda?.nombre || ''))
  const hasExterior = hasSlot('exterior')

  for (const capa of matriz.capas) {
    const k = capa.key || ''
    if (k === 'gorro') { if (!hasHat) return false; continue }
    if (k === 'chaqueta-gorro') { if (!hasExterior || !hasHat) return false; continue }
    if (k === 'chaqueta-sin-gorro') { if (!hasExterior || hasHat) return false; continue }
    if (k === 'chaqueta' || k === 'abrigo') { if (!hasExterior) return false; continue }
    // generic slot match
    if (!hasSlot(capa.slot)) return false
  }
  // also avoid showing outfits that have extra outer layers when matrix doesn't include them? no, keep loose.
  // but if matrix has no exterior and no gorro, prefer outfits without them? soft: don't exclude.
  if (!matriz.capas.some((c) => c.slot === 'exterior') && hasExterior) {
    // allow, but it's a looser match; keep it
  }
  if (!matriz.capas.some((c) => c.key === 'gorro' || c.key === 'chaqueta-gorro') && hasHat && !matriz.capas.some((c) => c.slot === 'accesorios')) {
    // matrix didn't ask for hat; don't exclude
  }
  return true
}

export function PantoneView({ styleId, initialConjuntoId, onUseMatrix, onEditMatrix, onNewMatrix, onNewPrenda }: {
  styleId?: number
  initialConjuntoId?: number
  onUseMatrix: (id: number) => void
  onEditMatrix: (id: number) => void
  onNewMatrix: () => void
  onNewPrenda: () => void
}) {
  const { data, navigate } = useApp()
  const [pickedStyle, setPickedStyle] = useState<number | 'all'>(styleId || 'all')
  const [slotFilter, setSlotFilter] = useState<string>('Todos')
  const [matrixFilter, setMatrixFilter] = useState<number | null>(null)

  useEffect(() => { if (styleId) setPickedStyle(styleId) }, [styleId])

  const styleIds = pickedStyle === 'all' ? null : styleDescendants(data, pickedStyle)
  const selectedMatrix = matrixFilter ? byId(data.matrices, matrixFilter) : null
  const conjuntos = useMemo(() => {
    let list = [...data.conjuntos]
    if (styleIds) list = list.filter((c) => c.estilo_id != null && styleIds.includes(c.estilo_id))
    list = list.filter((c) => prendasOfConjunto(data, c.id).length > 0)
    if (slotFilter !== 'Todos') {
      list = list.filter((c) => prendasOfConjunto(data, c.id).some((x) => x.slot === slotFilter))
    }
    if (selectedMatrix) {
      list = list.filter((c) => c.matriz_id === selectedMatrix.id || matchesMatrix(data, c, selectedMatrix))
    }
    return list.sort((a, b) => {
      const fa = fotosOf(data, 'conjunto', a.id).length ? 1 : 0
      const fb = fotosOf(data, 'conjunto', b.id).length ? 1 : 0
      return fb - fa || Number(b.favorito) - Number(a.favorito) || b.id - a.id
    })
  }, [data, pickedStyle, slotFilter, matrixFilter])

  const [selectedId, setSelectedId] = useState<number | null>(initialConjuntoId || null)
  useEffect(() => { if (initialConjuntoId) setSelectedId(initialConjuntoId) }, [initialConjuntoId])
  useEffect(() => {
    if (!conjuntos.length) { setSelectedId(null); return }
    if (!selectedId || !conjuntos.some((c) => c.id === selectedId)) setSelectedId(conjuntos[0].id)
  }, [conjuntos, selectedId])

  const selected = conjuntos.find((c) => c.id === selectedId) || conjuntos[0] || null
  const selectedBlocks = selected ? paletteFromConjunto(data, selected) : []
  const selectedFoto = selected ? fotosOf(data, 'conjunto', selected.id)[0] : null
  const selectedPrendas = selected ? prendasOfConjunto(data, selected.id) : []
  const selectedEstilo = selected ? byId(data.estilos, selected.estilo_id) : null

  const slotSummary = useMemo(() => {
    const counts = new Map<string, number>()
    for (const c of data.conjuntos.filter((c) => prendasOfConjunto(data, c.id).length > 0)) {
      for (const { slot } of prendasOfConjunto(data, c.id)) counts.set(slot, (counts.get(slot) || 0) + 1)
    }
    return counts
  }, [data])

  const SLOT_OPTIONS = [
    ['Todos', 'Todas las secciones'],
    ['superior', 'Camiseta / camisa'],
    ['interior', 'Suéter'],
    ['capa', 'Sobre camisa'],
    ['exterior', 'Chaqueta / abrigo'],
    ['inferior', 'Pantalón'],
    ['calzado', 'Zapatos'],
  ] as const

  return (
    <div className="view pantone-view">
      <header className="view-header">
        <span className="eyebrow">ESTILO → MATRIZ → PANTONE → OUTFIT</span>
        <div className="view-header-row">
          <h1>Pantone y matrices</h1>
          <div className="header-actions">
            <button className="btn btn-ghost" onClick={onNewPrenda}><Shirt size={15} /> Nueva prenda</button>
            <button className="btn btn-primary" onClick={() => navigate({ kind: 'gallery', mode: 'conjuntos' })}><Camera size={15} /> Ver fotos</button>
          </div>
        </div>
        <p>Usa las matrices como botones orientativos para refrescar ideas (suéter + sobre camisa + pantalón, con o sin chaqueta/abrigo, con gorro o sin gorro...). Las estrellas van abajo y se pueden editar. Debajo, elige un estilo y mira sus combinaciones reales como pantone vertical con foto del outfit.</p>
      </header>

      <section className="section matrix-section">
        <div className="section-head">
          <div>
            <span className="eyebrow">IDEAS / RECETAS DE CAPAS</span>
            <h2>Matrices</h2>
          </div>
          <button className="btn btn-primary" onClick={onNewMatrix}><Plus size={15} /> Nueva matriz</button>
        </div>
        <p className="section-desc">Cada cuadro es una idea: recuerda qué va encima o debajo (el suéter va debajo de la sobre camisa). Cambiar una capa cambia el calor: por ejemplo suéter + sobre camisa + chaqueta puede ser 5 estrellas de frío, y quitando una baja a 3 o 4. Pulsa una matriz para filtrar outfits que encajen; pulsa “Usar” para crear un conjunto desde esa matriz. Las estrellas se editan con un clic y no clasifican.</p>
        <MatrixGallery onUse={onUseMatrix} onEdit={onEditMatrix} onNew={onNewMatrix} onSelect={(id) => { setMatrixFilter((cur) => cur === id ? null : id); setTimeout(() => document.getElementById('pantone-combos')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50) }} selectedId={matrixFilter} />
        {selectedMatrix && (
          <div className="matrix-active-filter">
            <span>Mostrando outfits que encajan con: <strong>{selectedMatrix.nombre}</strong></span>
            <button className="btn btn-ghost btn-small" onClick={() => setMatrixFilter(null)}><X size={13} /> Quitar filtro</button>
          </div>
        )}
      </section>

      <div className="pantone-controls" id="pantone-combos">
        <label className="pantone-control">
          <span>Estilo</span>
          <div className="select-wrap">
            <select value={pickedStyle} onChange={(e) => setPickedStyle(e.target.value === 'all' ? 'all' : Number(e.target.value))}>
              <option value="all">Todos los estilos</option>
              {data.estilos.filter((e) => !e.padre_id).map((root) => (
                <optgroup key={root.id} label={root.nombre}>
                  <option value={root.id}>{root.nombre} (todo)</option>
                  {data.estilos.filter((e) => e.padre_id === root.id).map((c) => (
                    <option key={c.id} value={c.id}>— {c.nombre}</option>
                  ))}
                </optgroup>
              ))}
            </select>
            <ChevronDown size={14} />
          </div>
        </label>
        <div className="pantone-control">
          <span>Sección</span>
          <div className="chip-row">
            {SLOT_OPTIONS.map(([key, label]) => (
              <button key={key} className={`chip ${slotFilter === key ? 'active' : ''}`} onClick={() => setSlotFilter(key)}>
                {label}{key !== 'Todos' && slotSummary.get(key) ? <small>{slotSummary.get(key)}</small> : null}
              </button>
            ))}
          </div>
        </div>
        <div className="pantone-control pantone-control-count">
          <span>Combinaciones</span>
          <strong>{conjuntos.length}</strong>
        </div>
      </div>

      <section className="outfit-board-layout">
        <div className="outfit-board-list">
          <div className="section-head">
            <div>
              <span className="eyebrow">PANTONES POR COMBINACIÓN</span>
              <h2>{styleLabel(data, pickedStyle === 'all' ? null : pickedStyle)}</h2>
            </div>
          </div>
          {conjuntos.length ? (
            <div className="palette-list">
              {conjuntos.map((c) => {
                const foto = fotosOf(data, 'conjunto', c.id)[0]
                const active = selected?.id === c.id
                const est = byId(data.estilos, c.estilo_id)
                return (
                  <button key={c.id} className={`palette-list-item ${active ? 'active' : ''}`} onClick={() => setSelectedId(c.id)}>
                    <PaletteStack conjunto={c} compact />
                    <span className="palette-list-copy">
                      <strong>{c.nombre}</strong>
                      <small>{est?.nombre || 'Sin estilo'}</small>
                      <small className={foto ? 'has-photo' : 'no-photo'}>{foto ? 'Con foto' : 'Sin foto'}</small>
                    </span>
                  </button>
                )
              })}
            </div>
          ) : (
            <div className="pantone-empty">
              <p>No hay combinaciones con prendas en este filtro.</p>
              <button className="btn btn-ghost" onClick={() => { setSlotFilter('Todos'); setMatrixFilter(null) }}>Quitar filtros</button>
            </div>
          )}
        </div>

        <div className="outfit-board-detail">
          {selected ? (
            <>
              <div className="outfit-detail-grid">
                <div className="outfit-detail-palette">
                  <div className="section-head">
                    <div><span className="eyebrow">PANTONE VERTICAL</span><h2>{selected.nombre}</h2></div>
                  </div>
                  <div className="palette-stack-large-wrap">
                    <PaletteStack conjunto={selected} />
                    <div className="palette-stack-notes">
                      <p>Arriba: <strong>pelo</strong> (negro por defecto) o gorro. Después las capas reales del outfit: camiseta, sobre camisa, chaqueta, pantalón y zapatos.</p>
                    </div>
                  </div>
                  <div className="palette-legend-card">
                    {selectedBlocks.map((b) => (
                      <div key={b.key} className="palette-legend-row">
                        <span className="palette-legend-swatch" style={{ background: b.color }} />
                        <span className="palette-legend-main">
                          <strong>{b.label}</strong>
                          <small>{b.prenda ? b.prenda.nombre : b.colorName}</small>
                        </span>
                        <span className="palette-legend-hex">{b.colorName || b.color}</span>
                        {b.prenda && <button className="mini-link" onClick={() => navigate({ kind: 'prenda', id: b.prenda!.id })}>Ver</button>}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="outfit-detail-photo">
                  <div className="section-head">
                    <div><span className="eyebrow">FOTO DEL OUTFIT</span><h2>{selectedFoto ? 'Tu combinación' : 'Pendiente de foto'}</h2></div>
                  </div>
                  <div className="outfit-photo-frame" onClick={() => navigate({ kind: 'conjunto', id: selected.id })}>
                    {selectedFoto ? (
                      <Photo name={selectedFoto.path} label={selected.nombre} />
                    ) : (
                      <div className="outfit-photo-empty big">
                        <Camera size={30} />
                        <strong>Aún no hay foto</strong>
                        <span>Cuando subas una foto a este conjunto, aparecerá aquí junto al pantone.</span>
                      </div>
                    )}
                  </div>
                  <div className="outfit-detail-meta">
                    <div><span className="eyebrow">ESTILO</span><strong>{selectedEstilo?.nombre || 'Sin estilo'}</strong></div>
                    <div><span className="eyebrow">PRENDAS</span><strong>{selectedPrendas.length}</strong></div>
                    <div><span className="eyebrow">FOTO</span><strong>{selectedFoto ? 'Subida' : 'No'}</strong></div>
                  </div>
                  <div className="outfit-detail-actions">
                    <button className="btn btn-primary" onClick={() => navigate({ kind: 'conjunto', id: selected.id })}>Abrir conjunto <ArrowRight size={15} /></button>
                    <button className="btn btn-ghost" onClick={() => navigate({ kind: 'style', id: selected.estilo_id || 0 })} disabled={!selected.estilo_id}>Ver estilo</button>
                  </div>
                </div>
              </div>

              <div className="section">
                <div className="section-head">
                  <div><span className="eyebrow">PRENDAS DE ESTA COMBINACIÓN</span><h2>Artículos usados</h2></div>
                </div>
                <div className="outfit-prenda-grid">
                  {selectedPrendas.map(({ slot, prenda }) => (
                    <button key={`${slot}-${prenda.id}`} className="outfit-prenda" onClick={() => navigate({ kind: 'prenda', id: prenda.id })}>
                      <span className="outfit-prenda-swatch" style={{ background: colorOfPrenda(prenda) }} />
                      <Photo name={fotosOf(data, 'prenda', prenda.id)[0]?.path} label={prenda.nombre} color={colorOfPrenda(prenda)} />
                      <span className="outfit-prenda-copy">
                        <small>{slot}</small>
                        <strong>{prenda.nombre}</strong>
                        <span>{prenda.color || 'Sin color'}</span>
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div className="pantone-empty"><p>Elige un estilo que tenga conjuntos con prendas.</p></div>
          )}
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <div>
            <span className="eyebrow">TODAS LAS COMBINACIONES</span>
            <h2>Galer?a de pantones</h2>
          </div>
          <span className="muted">Cada tarjeta: pantone vertical + foto del outfit (si existe).</span>
        </div>
        <div className="outfit-combo-grid">
          {conjuntos.map((c) => <OutfitComboCard key={c.id} conjunto={c} onClick={() => navigate({ kind: 'conjunto', id: c.id })} />)}
        </div>
      </section>
    </div>
  )
}
