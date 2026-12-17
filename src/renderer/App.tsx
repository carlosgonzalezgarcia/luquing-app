import React, { useState } from 'react'
import { ArrowLeft, ChevronRight, Plus, Sparkles, Shirt, Layers3, WandSparkles } from 'lucide-react'
import { AppProvider, useApp } from './state/store'
import { Sidebar } from './components/Sidebar'
import { Confirm } from './components/Modal'
import { PrendaCard } from './components/Cards'
import { CategoriaForm, ConjuntoForm, EstiloForm, LookForm, MatrizForm, PrendaForm, SurpriseModal } from './components/forms'
import { Home } from './views/Home'
import { StyleView } from './views/StyleView'
import { AllView, FavoritosView, StylesView } from './views/Lists'
import { ConjuntoView, LookView, PrendaView } from './views/Details'
import { GalleryView } from './views/Gallery'
import { PantoneView } from './views/Pantone'
import { byId, categoriaPath } from './lib/utils'
import { View } from './lib/types'

type Dialog = { kind: 'prenda' | 'look' | 'estilo' | 'categoria' | 'conjunto' | 'surprise' | 'matriz'; id?: number; lookId?: number; styleId?: number; matrizId?: number } | null

function breadcrumb(view: View, names: Record<string, string>): string[] {
  switch (view.kind) {
    case 'home': return ['Inicio']
    case 'styles': return ['Estilos', 'Mapa de estilos']
    case 'pantone': return ['Pantone y combinaciones', view.styleId ? (names[`style-${view.styleId}`] || 'Estilo') : 'Todos los estilos']
    case 'style': return ['Estilos', names[`style-${view.id}`] || 'Estilo']
    case 'category': return ['Estilos', names[`cat-${view.id}`] || 'Categoría']
    case 'prenda': return ['Prendas', names[`prenda-${view.id}`] || 'Prenda']
    case 'look': return ['Estilos', names[`look-${view.id}`] || 'Look']
    case 'conjunto': return ['Conjuntos', names[`conjunto-${view.id}`] || 'Conjunto']
    case 'gallery': return ['Galería']
    case 'favoritos': return ['Favoritos']
    case 'all': return ['Prendas', 'Todas']
  }
}

function Shell() {
  const { data, loading, view, history, back, navigate, refresh, message, toast } = useApp()
  const [dialog, setDialog] = useState<Dialog>(null)
  const [clearDemo, setClearDemo] = useState(false)

  if (loading) return <div className="loading-screen"><span className="brand-mark">L</span><p>Preparando tu armario…</p></div>

  const names: Record<string, string> = {}
  data.estilos.forEach((e) => { names[`style-${e.id}`] = e.nombre })
  data.categorias.forEach((c) => { names[`cat-${c.id}`] = c.nombre })
  data.prendas.forEach((p) => { names[`prenda-${p.id}`] = p.nombre })
  data.looks.forEach((l) => { names[`look-${l.id}`] = l.nombre })
  data.conjuntos.forEach((c) => { names[`conjunto-${c.id}`] = c.nombre })

  const crumbs = breadcrumb(view, names)
  const openSurprise = () => setDialog({ kind: 'surprise', styleId: view.kind === 'style' ? view.id : undefined })

  const renderView = () => {
    switch (view.kind) {
      case 'home': return <Home onSurprise={openSurprise} onNew={() => setDialog({ kind: 'prenda' })} />
      case 'styles': return <StylesView onNew={() => setDialog({ kind: 'estilo' })} onEdit={(id) => setDialog({ kind: 'estilo', id })} />
      case 'pantone': return <PantoneView
        styleId={view.styleId}
        initialConjuntoId={view.conjuntoId}
        onUseMatrix={(id) => setDialog({ kind: 'conjunto', matrizId: id })}
        onEditMatrix={(id) => setDialog({ kind: 'matriz', id })}
        onNewMatrix={() => setDialog({ kind: 'matriz' })}
        onNewPrenda={() => setDialog({ kind: 'prenda' })} />
      case 'style': return <StyleView id={view.id}
        onEditStyle={() => setDialog({ kind: 'estilo', id: view.id })}
        onNewLook={() => setDialog({ kind: 'look', styleId: view.id })}
        onNewConjunto={() => setDialog({ kind: 'conjunto', styleId: view.id })}
        onSurprise={openSurprise} />
      case 'category': return <CategoryProxy id={view.id} styleId={view.styleId} onNew={() => setDialog({ kind: 'prenda' })} />
      case 'prenda': return <PrendaView id={view.id} onEdit={() => setDialog({ kind: 'prenda', id: view.id })} />
      case 'look': return <LookView id={view.id} onEdit={() => setDialog({ kind: 'look', id: view.id })}
        onNewConjunto={(lookId) => setDialog({ kind: 'conjunto', lookId })} />
      case 'conjunto': return <ConjuntoView id={view.id} onEdit={() => setDialog({ kind: 'conjunto', id: view.id })} />
      case 'gallery': return <GalleryView mode={view.mode}
        onUseMatrix={(id) => setDialog({ kind: 'conjunto', matrizId: id })}
        onEditMatrix={(id) => setDialog({ kind: 'matriz', id })}
        onNewMatrix={() => setDialog({ kind: 'matriz' })} />
      case 'favoritos': return <FavoritosView />
      case 'all': return <AllView onNew={() => setDialog({ kind: 'prenda' })} onNewCategoria={() => setDialog({ kind: 'categoria' })} />
    }
  }

  return (
    <div className="app-shell">
      <Sidebar onSurprise={openSurprise} onClearDemo={() => setClearDemo(true)} />
      <main className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button className="icon-btn back-btn" onClick={back} disabled={!history.length} title="Atrás"><ArrowLeft size={18} /></button>
            <div className="crumbs">{crumbs.map((c, i) => <React.Fragment key={i}>
              {i > 0 && <ChevronRight size={14} className="crumb-sep" />}
              <span className={i === crumbs.length - 1 ? 'current' : ''}>{c}</span>
            </React.Fragment>)}</div>
          </div>
          <div className="topbar-actions">
            <button className="top-action" onClick={() => setDialog({ kind: 'prenda' })}><Shirt size={16} /> Prenda</button>
            <button className="top-action" onClick={() => setDialog({ kind: 'look' })}><Layers3 size={16} /> Look</button>
            <button className="top-action primary" onClick={() => setDialog({ kind: 'conjunto' })}><Plus size={16} /> Conjunto</button>
            <button className="top-action sparkle" onClick={openSurprise}><WandSparkles size={16} /> Sorpréndeme</button>
          </div>
        </header>
        <div className="scroll-area"><div key={JSON.stringify(view)} className="view-mount">{renderView()}</div></div>
      </main>

      {dialog?.kind === 'prenda' && <PrendaForm prenda={dialog.id ? byId(data.prendas, dialog.id) : undefined} onClose={() => setDialog(null)} />}
      {dialog?.kind === 'look' && <LookForm look={dialog.id ? byId(data.looks, dialog.id) : undefined} onClose={() => setDialog(null)} />}
      {dialog?.kind === 'estilo' && <EstiloForm estilo={dialog.id ? byId(data.estilos, dialog.id) : undefined} onClose={() => setDialog(null)} />}
      {dialog?.kind === 'categoria' && <CategoriaForm categoria={dialog.id ? byId(data.categorias, dialog.id) : undefined} onClose={() => setDialog(null)} />}
      {dialog?.kind === 'matriz' && <MatrizForm matriz={dialog.id ? byId(data.matrices, dialog.id) : undefined} onClose={() => setDialog(null)} />}
      {dialog?.kind === 'conjunto' && <ConjuntoForm conjunto={dialog.id ? byId(data.conjuntos, dialog.id) : undefined}
        lookId={dialog.lookId} styleId={dialog.styleId} matrizId={dialog.matrizId} onClose={() => setDialog(null)} />}
      {dialog?.kind === 'surprise' && <SurpriseModal initialStyle={view.kind === 'style' ? view.id : undefined} onClose={() => setDialog(null)} />}
      {clearDemo && <Confirm title="Borrar ejemplos" message="Eliminará las prendas, looks y conjuntos de ejemplo. Tus estilos y categorías se conservan."
        onCancel={() => setClearDemo(false)} onConfirm={async () => { await window.api.clearDemo(); await refresh(); setClearDemo(false); toast('Ejemplos eliminados') }} />}
      {message && <div className="toast"><Sparkles size={15} /> {message}</div>}
    </div>
  )
}

/** Vista de categoría: muestra las prendas de esa categoría, opcionalmente dentro de un estilo. */
function CategoryProxy({ id, styleId, onNew }: { id: number; styleId?: number; onNew: () => void }) {
  const { data, navigate } = useApp()
  const cat = byId(data.categorias, id)
  const prendas = data.prendas.filter((p) => p.categoria_id === id && (!styleId || p.estilos.some((s) => s === styleId || data.estilos.find((e) => e.id === s)?.padre_id === styleId)))
  return (
    <div className="view">
      <header className="view-header"><span className="eyebrow">CATEGORÍA</span>
        <div className="view-header-row"><h1>{cat?.nombre || 'Categoría'}</h1>
          <div className="header-actions"><button className="btn btn-primary" onClick={onNew}><Plus size={15} /> Prenda</button></div>
        </div>
        <p>{categoriaPath(data, id)} · {prendas.length} prendas</p>
      </header>
      {prendas.length ? <div className="prenda-grid">{prendas.map((p) =>
        <PrendaCard key={p.id} prenda={p} onClick={() => navigate({ kind: 'prenda', id: p.id })} />)}</div>
        : <p className="muted">No hay prendas aquí todavía.</p>}
    </div>
  )
}

export default function App() {
  return <AppProvider><Shell /></AppProvider>
}
