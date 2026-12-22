import { useLayoutEffect, useRef, type ComponentPropsWithoutRef } from 'react'

// Each country may have hundreds of source links. Keep every link reachable,
// and let a keyboard user cross the list in either direction with one action.
export default function TableScroll({
  label,
  resetOn,
  children,
  ...props
}: ComponentPropsWithoutRef<'div'> & { label: string; resetOn?: string }) {
  const scroller = useRef<HTMLDivElement>(null)
  const first = useRef<HTMLButtonElement>(null)
  const last = useRef<HTMLButtonElement>(null)
  // Keep the focused column heading and its horizontal position on a narrow
  // screen. Replacing the list on sort sent keyboard focus back to the body.
  useLayoutEffect(() => {
    if (resetOn != null && scroller.current) scroller.current.scrollTop = 0
  }, [resetOn])
  return (
    <div role="group" aria-label={label} ref={scroller} {...props}>
      <button
        type="button"
        ref={first}
        className="soc-bypass"
        onClick={() => last.current?.focus({ preventScroll: true })}
      >
        Skip {label}
      </button>
      {children}
      <button
        type="button"
        ref={last}
        className="soc-bypass"
        onClick={() => first.current?.focus({ preventScroll: true })}
      >
        Return to {label}
      </button>
    </div>
  )
}
