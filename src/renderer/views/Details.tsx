import React, { useState } from 'react'
import { ArrowRight, CalendarDays, CalendarPlus, Heart, ImagePlus, Info, Layers3, Palette, Pencil, Plus, Trash2, TriangleAlert } from 'lucide-react'
import { useApp } from '../state/store'
import { ConjuntoCard, EmptyState, PrendaCard } from '../components/Cards'
import { Photo } from '../components/Photo'
import { Lightbox, LightItem } from '../components/Lightbox'
import { Confirm } from '../components/Modal'
import { byId, categoriaPath, conjuntosOfPrenda, cpOf, fotosOf, formalidadLabel, formalidadSpread, gaps, prendasOfConjunto, shortDate } from '../lib/utils'
import { SLOTS } from '../lib/types'
import { RatingEditor } from '../components/Stars'
import { hexForColorName } from '../lib/pantone'
import { PaletteStack } from '../components/PaletteBoard'

function SectionTitle({ children, sub }: { children: React.ReactNode; sub?: string }) {
  return <div className="detail-section-title"><h3>{children}</h3>{sub && <span>{sub}</span>}</div>
}

export function PrendaView({ id, onEdit }: { id: number; onEdit: () => void }) {
  const { data, navigate, save, remove, addFotoFor, removeFoto } = useApp()
  const [light, setLight] = useState<number | null>(null)
  const [confirm, setConfirm] = useState(false)
  const p = byId(data.prendas, id)
  if (!p) return <EmptyState title="Prenda no encontrada" text="Puede que se haya eliminado." />
  const fotos = fotosOf(data, 'prenda', id)
  const conjuntos = conjuntosOfPrenda(data, id)
  const estilos = p.estilos.map((sid) => byId(data.estilos, sid)).filter(Boolean) as any[]
  const swatch = p.color_hex || hexForColorName(p.color)
  const items: LightItem[] = (fotos.length ? fotos : [{ path: null }]).map((f: any) => ({ name: f.path || null, label: p.nombre }))

  return (
    <div className="view detail-view">
      <header className="view-header">
        <span className="eyebrow">{categoriaPath(data, p.categoria_id).toUpperCase()}</span>
        <div className="view-header-row"><h1>{p.nombre}</h1>
          <div className="header-actions">
            <button className={`btn btn-ghost ${p.favorito ? 'fav-active' : ''}`} onClick={() => save('prendas', { ...p, favorito: !p.favorito })}><Heart size={15} fill={p.favorito ? 'currentColor' : 'none'} /> {p.favorito ? 'Favorita' : 'Favorito'}</button>
            <button className="btn btn-ghost" onClick={onEdit}><Pencil size={15} /> Editar</button>
            <button className="btn btn-ghost danger" onClick={() => setConfirm(true)}><Trash2 size={15} /> Eliminar</button>
          </div>
        </div>
      </header>

      <div className="detail-columns">
        <div className="detail-main">
          <div className="detail-photo" onClick={() => setLight(0)}>
            <Photo name={fotos[0]?.path} label={p.nombre} color={estilos[0]?.color} />
            <span className="photo-hint">{fotos.length ? `${fotos.length} ${fotos.length === 1 ? 'foto' : 'fotos'} · clic para ampliar` : 'Sin foto: añade una'}</span>
          </div>
          <label className="upload-inline"><ImagePlus size={16} /> Añadir fotos
            <input type="file" accept="image/*" multiple hidden onChange={(e) => { Array.from(e.target.files || []).forEach((f) => addFotoFor(f, 'prenda', id)); e.target.value = '' }} />
          </label>
          {fotos.length > 1 && <div className="thumb-row">
            {fotos.map((f) => <div key={f.id} className="thumb"><Photo name={f.path} label="Foto" /><button onClick={() => removeFoto(f.id)} title="Eliminar"><Trash2 size={13} /></button></div>)}
          </div>}

          <section className="detail-section">
            <SectionTitle sub={`${conjuntos.length} ${conjuntos.length === 1 ? 'conjunto' : 'conjuntos'} compartidos`}>Conjuntos donde aparece</SectionTitle>
            <p className="muted small">La misma combinación se ve desde esta prenda, desde la chaqueta y desde los zapatos.</p>
            {conjuntos.length ? <div className="conjunto-grid">{conjuntos.map((c) =>
              <ConjuntoCard key={c.id} conjunto={c} onClick={() => navigate({ kind: 'conjunto', id: c.id })} />)}</div>
              : <EmptyState title="Sin conjuntos" text="Esta prenda aún no se ha usado en ninguna combinación." />}
          </section>
        </div>

        <aside className="detail-side">
          <div className="info-card">
            <SectionTitle>Ficha</SectionTitle>
            <dl className="data-list">
              <div><dt>Categoría</dt><dd>{categoriaPath(data, p.categoria_id)}</dd></div>
              <div><dt>Color</dt><dd>{swatch && <span className="inline-swatch" style={{ background: swatch }} />}{p.color || '—'}</dd></div>
              <div><dt>Material</dt><dd>{p.material || '—'}</dd></div>
              <div><dt>Formalidad</dt><dd><span className="formal-bar"><i style={{ width: `${p.formalidad * 20}%` }} /></span> {formalidadLabel(p.formalidad)}</dd></div>
              <div><dt>Usos</dt><dd>{p.uso_count}</dd></div>
              <div><dt>Último uso</dt><dd>{shortDate(p.last_worn)}</dd></div>
            </dl>
          </div>
          <div className="info-card">
            <SectionTitle>Valoración</SectionTitle>
            <RatingEditor item={p} table="prendas" />
          </div>
          <div className="info-card">
            <SectionTitle>Estilos</SectionTitle>
            <div className="tag-list">{estilos.length ? estilos.map((s) =>
              <button key={s.id} className="tag-link" style={{ '--dot': s.color } as React.CSSProperties} onClick={() => navigate({ kind: 'style', id: s.id })}>{s.nombre}</button>)
              : <span className="muted">Sin estilos asignados</span>}</div>
          </div>
          <div className="info-card">
            <SectionTitle>Cuándo</SectionTitle>
            <dl className="data-list">
              <div><dt>Temporadas</dt><dd>{p.temporadas.join(', ') || '—'}</dd></div>
              <div><dt>Ocasiones</dt><dd>{p.ocasiones.join(', ') || '—'}</dd></div>
              {!!p.tags.length && <div><dt>Etiquetas</dt><dd>{p.tags.join(', ')}</dd></div>}
            </dl>
          </div>
          {p.notas && <div className="info-card"><SectionTitle>Notas</SectionTitle><p className="note-text">{p.notas}</p></div>}
          {fotos.length === 0 && <div className="tip-card"><Info size={17} /><span>Añade una foto para que esta prenda aparezca en la galería con imagen.</span></div>}
        </aside>
      </div>
      {light !== null && <Lightbox items={items} start={light} onClose={() => setLight(null)} />}
      {confirm && <Confirm title="Eliminar prenda" message={`¿Eliminar "${p.nombre}"? Se quitará de todos los conjuntos. No se puede deshacer.`}
        onCancel={() => setConfirm(false)} onConfirm={async () => { await remove('prendas', id); setConfirm(false); navigate({ kind: 'all' }) }} />}
    </div>
  )
}

export function LookView({ id, onEdit, onNewConjunto }: { id: number; onEdit: () => void; onNewConjunto: (lookId: number) => void }) {
  const { data, navigate, remove } = useApp()
  const [confirm, setConfirm] = useState(false)
  const look = byId(data.looks, id)
  if (!look) return <EmptyState title="Look no encontrado" text="Puede que se haya eliminado." />
  const estilo = byId(data.estilos, look.estilo_id)
  const conjuntos = data.conjuntos.filter((c) => c.look_id === id).sort((a, b) => Number(b.favorito) - Number(a.favorito))
  const assigned: { slot: string; prendaId: number }[] = []
  look.slots.forEach((slot) => {
    for (const c of conjuntos) {
      const cp = cpOf(data, c.id).find((r) => r.slot === slot)
      if (cp) { assigned.push({ slot, prendaId: cp.prenda_id }); break }
    }
  })
  const missing = gaps(data, look)[0]?.missing || []

  return (
    <div className="view" style={{ '--accent': estilo?.color } as React.CSSProperties}>
      <header className="view-header">
        <span className="eyebrow">LOOK · {estilo?.nombre?.toUpperCase()}</span>
        <div className="view-header-row"><h1>{look.nombre}</h1>
          <div className="header-actions">
            <button className="btn btn-ghost" onClick={onEdit}><Pencil size={15} /> Editar</button>
            <button className="btn btn-ghost danger" onClick={() => setConfirm(true)}><Trash2 size={15} /></button>
          </div>
        </div>
        <p>{look.descripcion}</p>
        <div className="style-tags"><span>{conjuntos.length} conjuntos</span><span>{look.slots.length} slots</span></div>
      </header>

      <section className="section">
        <div className="section-head"><div><span className="eyebrow">LA RECETA</span><h2>Huecos de este look</h2></div>
          <button className="btn btn-primary" onClick={() => onNewConjunto(id)}><Plus size={15} /> Materializar look</button></div>
        <div className="slot-grid">
          {look.slots.map((slot) => {
            const a = assigned.find((x) => x.slot === slot)
            const p = a ? byId(data.prendas, a.prendaId) : undefined
            const def = SLOTS.find((s) => s.key === slot)
            return <button key={slot} className={`slot-card ${p ? '' : 'empty'}`} onClick={() => p && navigate({ kind: 'prenda', id: p.id })}>
              <Photo name={p ? fotosOf(data, 'prenda', p.id)[0]?.path : null} label={p?.nombre || def?.label || slot} color={estilo?.color} />
              <span className="slot-card-label">{def?.label || slot}</span>
              <strong>{p?.nombre || 'Sin asignar'}</strong>
              {p && <small>{categoriaPath(data, p.categoria_id)}</small>}
            </button>
          })}
        </div>
        {!!missing.length && <p className="warning-note"><TriangleAlert size={15} /> Faltan prendas para: {missing.join(', ')}.</p>}
      </section>

      <section className="section">
        <div className="section-head"><div><span className="eyebrow">TUS VERSIONES</span><h2>Conjuntos de este look</h2></div></div>
        {conjuntos.length ? <div className="conjunto-grid">{conjuntos.map((c) =>
          <ConjuntoCard key={c.id} conjunto={c} onClick={() => navigate({ kind: 'conjunto', id: c.id })} />)}</div>
          : <EmptyState title="Aún sin conjuntos" text="Guarda una combinación real siguiendo esta receta." action={<button className="btn btn-primary" onClick={() => onNewConjunto(id)}>Crear conjunto</button>} />}
      </section>

      <button className="text-btn" onClick={() => navigate({ kind: 'style', id: look.estilo_id })}><ArrowRight size={15} /> Volver al estilo {estilo?.nombre}</button>
      {confirm && <Confirm title="Eliminar look" message={`¿Eliminar el look "${look.nombre}"? Sus conjuntos se conservarán sin look asignado.`}
        onCancel={() => setConfirm(false)} onConfirm={async () => { await remove('looks', id); setConfirm(false); navigate({ kind: 'style', id: look.estilo_id }) }} />}
    </div>
  )
}

export function ConjuntoView({ id, onEdit }: { id: number; onEdit: () => void }) {
  const { data, navigate, save, remove, addFotoFor, removeFoto, addUso } = useApp()
  const [light, setLight] = useState<number | null>(null)
  const [confirm, setConfirm] = useState(false)
  const c = byId(data.conjuntos, id)
  if (!c) return <EmptyState title="Conjunto no encontrado" text="Puede que se haya eliminado." />
  const estilo = byId(data.estilos, c.estilo_id)
  const look = byId(data.looks, c.look_id)
  const matriz = byId(data.matrices, c.matriz_id)
  const fotos = fotosOf(data, 'conjunto', id)
  const prendas = prendasOfConjunto(data, id)
  const items: LightItem[] = (fotos.length ? fotos : [{ path: null }]).map((f: any) => ({
    name: f.path || null, label: c.nombre, color: estilo?.color,
    meta: prendas.map((p) => p.prenda.nombre).join(' · '),
    onOpen: () => navigate({ kind: 'conjunto', id }),
  }))
  const spread = formalidadSpread(data, id)

  return (
    <div className="view detail-view" style={{ '--accent': estilo?.color } as React.CSSProperties}>
      <header className="view-header">
        <span className="eyebrow">CONJUNTO · {estilo?.nombre?.toUpperCase()}</span>
        <div className="view-header-row"><h1>{c.nombre}</h1>
          <div className="header-actions">
            <button className="btn btn-ghost" onClick={() => addUso(id)}><CalendarPlus size={15} /> Hoy lo usé</button>
            <button className={`btn btn-ghost ${c.favorito ? 'fav-active' : ''}`} onClick={() => save('conjuntos', { ...c, favorito: !c.favorito })}><Heart size={15} fill={c.favorito ? 'currentColor' : 'none'} /> Favorito</button>
            <button className="btn btn-ghost" onClick={onEdit}><Pencil size={15} /> Editar</button>
            <button className="btn btn-ghost danger" onClick={() => setConfirm(true)}><Trash2 size={15} /></button>
          </div>
        </div>
        <p>{c.notas || 'Combinación guardada en tu armario.'}</p>
        <div className="style-tags">
          {look && <button onClick={() => navigate({ kind: 'look', id: look.id })}><Layers3 size={14} /> {look.nombre}</button>}
          {matriz && <button onClick={() => navigate({ kind: 'pantone' })}><Layers3 size={14} /> {matriz.nombre}</button>}
          <button onClick={() => navigate({ kind: 'pantone', styleId: c.estilo_id || undefined, conjuntoId: c.id })}><Palette size={14} /> Ver pantone</button>
          <span>{c.ocasiones.join(', ') || 'Diario'}</span><span>{c.temporadas.join(', ')}</span>
        </div>
      </header>

      <div className="detail-columns">
        <div className="detail-main">
          <div className="detail-photo" onClick={() => setLight(0)}>
            <Photo name={fotos[0]?.path} label={c.nombre} color={estilo?.color} />
            <span className="photo-hint">{fotos.length ? `${fotos.length} ${fotos.length === 1 ? 'foto' : 'fotos'} · flechas para navegar` : 'Sin foto: añade una'}</span>
          </div>
          <label className="upload-inline"><ImagePlus size={16} /> Añadir fotos
            <input type="file" accept="image/*" multiple hidden onChange={(e) => { Array.from(e.target.files || []).forEach((f) => addFotoFor(f, 'conjunto', id)); e.target.value = '' }} />
          </label>
          {fotos.length > 1 && <div className="thumb-row">{fotos.map((f) => <div key={f.id} className="thumb">
            <Photo name={f.path} label="Foto" /><button onClick={() => removeFoto(f.id)}><Trash2 size={13} /></button></div>)}</div>}

          <section className="detail-section">
            <SectionTitle sub="Color real de cada prenda, en vertical">Pantone del outfit</SectionTitle>
            <div className="conjunto-pantone">
              <div className="conjunto-pantone-stack">
                <PaletteStack conjunto={c} />
              </div>
              <div className="conjunto-pantone-copy">
                <p className="muted">Arriba aparece el pelo (negro por defecto) o el gorro si forma parte del outfit. Debajo van las capas: camiseta/suéter/sobre camisa/chaqueta, pantalón y zapatos.</p>
                <button className="text-btn" onClick={() => navigate({ kind: 'pantone', styleId: c.estilo_id || undefined, conjuntoId: c.id })}><Palette size={14} /> Abrir en Pantone</button>
              </div>
            </div>
          </section>

          <section className="detail-section">
            <SectionTitle sub={`${prendas.length} prendas`}>Qué lleva</SectionTitle>
            <div className="conjunto-parts">
              {prendas.map(({ slot, prenda }) => (
                <button key={`${slot}-${prenda.id}`} className="conjunto-part" onClick={() => navigate({ kind: 'prenda', id: prenda.id })}>
                  <Photo name={fotosOf(data, 'prenda', prenda.id)[0]?.path} label={prenda.nombre} color={estilo?.color} />
                  <span><small>{SLOTS.find((s) => s.key === slot)?.label || slot}</small><strong>{prenda.nombre}</strong></span>
                  <ArrowRight size={16} />
                </button>
              ))}
            </div>
          </section>
        </div>
        <aside className="detail-side">
          <div className="info-card">
            <SectionTitle>Lectura rápida</SectionTitle>
            <dl className="data-list">
              <div><dt>Estilo</dt><dd>{estilo?.nombre || '—'}</dd></div>
              <div><dt>Look</dt><dd>{look?.nombre || 'Libre'}</dd></div>
              <div><dt>Matriz</dt><dd>{matriz?.nombre || 'Sin matriz'}</dd></div>
              <div><dt>Formalidad</dt><dd>{spread ? `${spread.min}–${spread.max}` : '—'}</dd></div>
            </dl>
            {spread && spread.max - spread.min >= 3
              ? <p className="warning-note"><TriangleAlert size={15} /> Hay un salto grande de formalidad. Puede funcionar, pero revisalo.</p>
              : <p className="ok-note"><CalendarDays size={14} /> Combinación coherente en formalidad.</p>}
          </div>
          <div className="info-card">
            <SectionTitle>Valoración</SectionTitle>
            <RatingEditor item={c} table="conjuntos" />
          </div>
          {!fotos.length && <div className="tip-card"><ImagePlus size={17} /><span>Añade una foto del conjunto para inspirarte en la galería.</span></div>}
        </aside>
      </div>
      {light !== null && <Lightbox items={items} start={light} onClose={() => setLight(null)} />}
      {confirm && <Confirm title="Eliminar conjunto" message={`¿Eliminar "${c.nombre}"? El resto de conjuntos y prendas no se tocarán.`}
        onCancel={() => setConfirm(false)} onConfirm={async () => { await remove('conjuntos', id); setConfirm(false); navigate({ kind: 'home' }) }} />}
    </div>
  )
}
