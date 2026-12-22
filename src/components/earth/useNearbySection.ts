import { useCallback, useState } from 'react'

type SectionOptions = { ids: readonly string[]; margin?: number }

/** Observe the existing section so links and its place on the page remain stable. */
export function observeSection({ node, margin, reveal }: { node: HTMLElement; margin: number; reveal: () => void }) {
  const page = node.ownerDocument
  const win = page.defaultView
  if (!win?.IntersectionObserver) {
    reveal()
    return
  }
  let waiting = true
  const observer = new win.IntersectionObserver(
    (entries) => {
      if (entries.some((r) => r.isIntersecting)) open()
    },
    { rootMargin: margin + 'px 0px' },
  )
  const follow = () => {
    const target = page.getElementById(win.location.hash.slice(1))
    if (target && node.contains(target)) open()
  }
  const stop = () => {
    if (!waiting) return
    waiting = false
    observer.disconnect()
    win.removeEventListener('hashchange', follow)
    node.removeEventListener('focusin', open)
    node.removeEventListener('pointerdown', open)
  }
  function open() {
    if (!waiting) return
    stop()
    reveal()
  }
  observer.observe(node)
  win.addEventListener('hashchange', follow)
  node.addEventListener('focusin', open)
  node.addEventListener('pointerdown', open)
  follow()
  return stop
}

/** Pass IDs without # for direct links. Activation lasts for this component's lifetime. */
export function useNearbySection<T extends HTMLElement = HTMLElement>({ ids, margin = 900 }: SectionOptions) {
  const [active, enable] = useState(
    () =>
      typeof window !== 'undefined' && (!window.IntersectionObserver || ids.includes(window.location.hash.slice(1))),
  )
  const ref = useCallback(
    (node: T | null) => {
      if (!node || active) return
      return observeSection({ node, margin, reveal: () => enable(true) })
    },
    [active, margin],
  )
  return { active, ref }
}
