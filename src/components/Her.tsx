import type { ReactNode } from 'react'

/** "Her" or "she": opens why the site judges a country by her life (the panel `WhyHer.astro` puts on every page). */
export function Her({ children }: { children: ReactNode }) {
  return (
    <button type="button" popoverTarget="why-her" className="why">
      {children}
    </button>
  )
}

/** A text in which every "her" and "she" opens why her. */
export function HerText({ text }: { text: string }) {
  return <>{text.split(/\b([Hh]er|[Ss]he)\b/).map((part, index) => (index % 2 === 1 ? <Her key={index}>{part}</Her> : part))}</>
}
