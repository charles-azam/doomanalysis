import { Fragment } from 'react'
import type { Credit } from '../../data/atlas/society/regional-rights.ts'

export default function CreditLinks({ items }: { items: Credit[] }) {
  return (
    <>
      {items.map(({ label, href }, i) => (
        <Fragment key={label}>
          {i > 0 && ' · '}
          {href ? <a href={href}>{label}</a> : label}
        </Fragment>
      ))}
    </>
  )
}
