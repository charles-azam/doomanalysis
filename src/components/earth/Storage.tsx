import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { DeskProps } from '../AtlasDesk.tsx'
import StoredWater from './StoredWater.tsx'
import Reservoirs from './Reservoirs.tsx'
import Aquifers from './Aquifers.tsx'
import { storageRoot } from '../../model/earth/storage.ts'
import '../../styles/storage.css'
function Near({ anchor, children, title }: { anchor: string; children: ReactNode; title: string }) {
  const ref = useRef<HTMLElement>(null)
  const [load, expand] = useState(() => location.hash === '#' + anchor)
  useEffect(() => {
    if (load || !ref.current) return
    const target = ref.current
    const observer = new IntersectionObserver(
      (events) => {
        if (events.some((e) => e.isIntersecting)) expand(true)
      },
      { rootMargin: '220px' },
    )
    observer.observe(target)
    return () => observer.disconnect()
  }, [load])
  return (
    <section id={anchor} ref={ref} className="store-section">
      {load ? (
        children
      ) : (
        <div className="store-loading">
          <h2>{title}</h2>
        </div>
      )}
    </section>
  )
}
export default function Storage(props: DeskProps) {
  return (
    <div className="storage-data">
      <nav className="store-nav store-index" aria-label="Water storage">
        <a href="#basin-storage">Total water</a>
        <a href="#reservoirs">Reservoirs</a>
        <a href="#aquifers">Groundwater</a>
      </nav>
      <StoredWater {...props} />
      <Near anchor="reservoirs" title="Reservoirs">
        <Reservoirs {...props} />
      </Near>
      <Near anchor="aquifers" title="Depth to groundwater">
        <Aquifers {...props} />
      </Near>
      <p className="store-light">
        <a href={storageRoot + 'readme.txt'}>Data guide, attribution and calculations ↗</a>
      </p>
    </div>
  )
}
