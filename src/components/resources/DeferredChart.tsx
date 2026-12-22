import type { ReactNode } from 'react'
import { AtlasPart } from '../AtlasPart.tsx'
import { useNearbySection } from '../earth/useNearbySection.ts'

type Pending = { title: string; children: ReactNode }

export function DeferredChart({ active, title, children }: { active: boolean } & Pending) {
  const waiting = (
    <div aria-busy="true" style={{ minHeight: '32rem' }}>
      <h2>{title}</h2>
      <p className="sub" role="status">
        {active ? 'Loading chart…' : ''}
      </p>
    </div>
  )
  if (!active) return waiting
  return (
    <AtlasPart title={title} fallback={waiting}>
      {children}
    </AtlasPart>
  )
}

/** Keep the real section and fragment target mounted even on a cold link. */
export function DeferredChapter({ id, title, children }: Pending & { id: string }) {
  const { active, ref } = useNearbySection({ ids: [id] })
  return (
    <section ref={ref} id={id} className="res-chapter" tabIndex={active ? undefined : 0}>
      <DeferredChart active={active} title={title}>
        {children}
      </DeferredChart>
    </section>
  )
}
