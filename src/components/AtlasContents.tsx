import { useState, type ReactNode } from 'react'

// Long lists of in-page links should not compete with the chapter navigation.
export function AtlasContents({ label, children }: { label: string; children: ReactNode }) {
  const [open, setOpen] = useState(false)
  return (
    <nav className="atlas-contents" aria-label={label}>
      <button type="button" aria-expanded={open} aria-controls="page-sections" onClick={() => setOpen(!open)}>
        On this page
        <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
          <path d="M3 6l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.6" />
        </svg>
      </button>
      <span>On this page</span>
      <div
        id="page-sections"
        onClick={(event) => {
          if (event.target instanceof Element && event.target.closest('a')) setOpen(false)
        }}
      >
        {children}
      </div>
    </nav>
  )
}
