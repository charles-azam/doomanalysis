import { Component, Suspense, type ReactNode } from 'react'
import { useNearbySection } from '../earth/useNearbySection.ts'

type Pending = { title: string; children: ReactNode }

// Keep the rest of the atlas usable if a newly deployed bundle invalidates
// the URL of an unopened chart.
class ChartBoundary extends Component<Pending, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? (
      <>
        <h2>{this.props.title}</h2>
        <p role="alert" className="sub">
          Chart unavailable.{' '}
          <button type="button" className="res-link" onClick={() => location.reload()}>
            Reload this page
          </button>
        </p>
      </>
    ) : (
      this.props.children
    )
  }
}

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
    <ChartBoundary title={title}>
      <Suspense fallback={waiting}>{children}</Suspense>
    </ChartBoundary>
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
