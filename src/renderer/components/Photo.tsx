import React, { useEffect, useState } from 'react'
import { hashColor } from '../lib/utils'

const cache = new Map<string, string | null>()

export function usePhoto(name?: string | null): string | null | undefined {
  const [url, setUrl] = useState<string | null | undefined>(name ? cache.get(name) : null)
  useEffect(() => {
    if (!name) { setUrl(null); return }
    if (cache.has(name)) { setUrl(cache.get(name)!); return }
    let alive = true
    window.api.readFoto(name).then((r: string | null) => {
      cache.set(name, r)
      if (alive) setUrl(r)
    }).catch(() => { cache.set(name, null); if (alive) setUrl(null) })
    return () => { alive = false }
  }, [name])
  return url
}

type Props = {
  name?: string | null
  label?: string
  color?: string
  className?: string
  alt?: string
}

/** Foto real si existe; si no, una tarjeta editorial con el color del estilo. */
export function Photo({ name, label = '', color, className = '', alt = '' }: Props) {
  const url = usePhoto(name)
  if (url) return <img src={url} alt={alt || label} className={`photo ${className}`} />
  const tone = color || hashColor(label || 'Luquing')
  return (
    <div className={`photo photo-art ${className}`} style={{ '--art': tone } as React.CSSProperties} aria-label={alt || label}>
      <span className="photo-art-shape" />
      <span className="photo-art-label">{label}</span>
      <span className="photo-art-mark">LUQUING</span>
    </div>
  )
}
