import { useRef, type ComponentPropsWithoutRef } from 'react'

// Each country may have hundreds of source links. Keep every link reachable,
// and let a keyboard user cross the list in either direction with one action.
export default function TableScroll({
  label,
  children,
  ...props
}: ComponentPropsWithoutRef<'div'> & { label: string }) {
  const first = useRef<HTMLButtonElement>(null)
  const last = useRef<HTMLButtonElement>(null)
  return (
    <div role="group" aria-label={label} {...props}>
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
