import { firstOf, readingsOf, type Written } from './shelf.ts'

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
/** How one history begins, for the first screen: its first sentence, its title and how long it takes. */
export function Opening({ entry }: { entry: Written }) {
  const [first] = readingsOf(entry)
  return <a className="opens" href={first.href}><span>{firstOf({ lead: entry.lead })}</span> <small><b>{entry.title}</b>, a history written in 2100. {first.minutes} minutes.</small></a>
}
/** Where to begin, for somebody who does not know: three histories, and the way to the others. */
export function Ways({ ways, count }: { ways: { kind: string; entry: Written }[]; /** How many histories there are. */ count: string }) {
  return (
    <section className="century-ways" aria-labelledby="century-ways">
      <h2 id="century-ways">Or read another century</h2>
      <ul>{ways.map(({ kind, entry }) => <li key={entry.seed}><span className="kind">{kind}</span><Offer entry={entry} /></li>)}</ul>
      <p><a className="act" href="/century/books/">All {count} histories, from the worst century to the best</a></p>
    </section>
  )
}
