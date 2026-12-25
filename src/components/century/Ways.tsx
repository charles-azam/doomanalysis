import { readingsOf, type Written } from './shelf.ts'

/** A written history for somebody who has still to choose: its title, what happens to the world in it, and its two lengths. */
export function Offer({ entry }: { entry: Written }) {
  const [first] = readingsOf(entry)
  return (
    <>
      <a href={first.href}><b>{entry.title}</b><span className="lead">{entry.promise}</span></a>
      <p className="grey"><Lengths entry={entry} className="act" /></p>
    </>
  )
}
/** Its two readings as links, the one it opens on first: "6 minutes, or in full, 28". */
export function Lengths({ entry, className }: { entry: Written; className?: string }) {
  const [first, second] = readingsOf(entry)
  return <><a className={className} href={first.href}>{first.minutes} minutes{first.short ? '' : ', in full'}</a>, or <a className={className} href={second.href}>{second.short ? `a short reading, ${second.minutes}` : `in full, ${second.minutes}`}</a></>
}
