import { Component, Suspense, type ReactNode } from 'react'

type Part = { title: string; children: ReactNode; fallback?: ReactNode; anchor?: string }

export function AtlasLoading({ title }: { title: string }) {
  return (
    <p className="sub" role="status">
      Loading {title}…{' '}
      <a
        className="desk-reopen"
        href=""
        onClick={(event) => {
          event.preventDefault()
          location.reload()
        }}
      >
        Reload this page
      </a>
    </p>
  )
}

// An open tab can outlive the version of a chart that it first linked to.
// Reload only on request, preserving the country, filters and section in the URL.
export class AtlasPart extends Component<Part, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    const { children, title, fallback, anchor } = this.props
    if (this.state.failed) {
      return (
        <p id={anchor} role="alert" className="sub">
          {title} could not be displayed.{' '}
          <button type="button" className="desk-reload" onClick={() => location.reload()}>
            Reload this page
          </button>
        </p>
      )
    }
    return <Suspense fallback={fallback ?? <AtlasLoading title={title} />}>{children}</Suspense>
  }
}
