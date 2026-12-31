import { useEffect, useRef, useState } from 'react'
import type { Life } from '../../model/century/life.ts'
import { agesAhead, countedIn, outside, readAt, type Odds, type Range } from '../../model/century/odds.ts'

const dollars = (value: number): string => `$${value < 10 ? value.toFixed(1).replace(/\.0$/, '') : Number(value.toPrecision(2)).toLocaleString('en-US')}`
const rows = [
  { key: 'income', name: 'Income a day', note: 'half the people live on less', write: dollars, log: true, above: 'richer', below: 'poorer' },
  { key: 'life', name: 'Life expectancy', note: 'years, for a newborn', write: (value: number): string => String(Math.round(value)), log: false, above: 'longer lives', below: 'shorter lives' },
  { key: 'well', name: 'How people live', note: 'of 100: health, safety, comfort, air', write: (value: number): string => String(Math.round(value * 100)), log: false, above: 'better', below: 'worse' },
] as const

/** One square for each future in a hundred, by tens. */
function Hundred({ first, then }: { first: number; then: number }) {
  return (
    <svg viewBox="0 0 658 10" aria-hidden="true">
      {Array.from({ length: 100 }, (_, k) => <rect key={k} x={k * 6.5 + Math.floor(k / 10) * 1} y="1" width="5" height="8" className={k < first ? 'done' : k < then ? 'later' : ''} />)}
    </svg>
  )
}

/** All the futures of one country beside the life above: in how many of a hundred each thing has happened by two ages, then the range of three figures along the reader's age. */
export function YouOdds({ life, odds }: { life: Life; odds: Odds }) {
  const frame = useRef<HTMLDivElement>(null)
  const [wide, setWide] = useState(1100)
  useEffect(() => {
    const element = frame.current
    if (!element) return
    const watch = new ResizeObserver(() => setWide(Math.max(280, Math.round(element.clientWidth))))
    watch.observe(element)
    return () => watch.disconnect()
  }, [])
  const small = wide < 700
  const { born } = life
  const from = Math.max(odds.years[0], born)
  const ages = agesAhead({ born: born, years: odds.years })
  const to = Math.min(odds.years[odds.years.length - 1], Math.max(life.last.year, ...ages.map((age) => born + age)))
  const heads = [from === odds.years[0] ? 'Today' : 'At birth', ...ages.map((age) => `At ${age}`)]
  const at = [from, ...ages.map((age) => born + age)]
  // This life's own figures are read at the later of the two ages, or at its end if that comes first.
  const readIn = Math.min(at[at.length - 1], life.last.year), yours = life.course.life.length > 1 ? `Yours at ${readIn - born}` : ''
  const left = small ? 0 : 278, column = small ? 0 : 90
  const right = small ? wide - 2 : wide - column * heads.length - (yours === '' ? 0 : 112) - 28
  const x = (year: number): number => left + ((year - from) / Math.max(1, to - from)) * (right - left)
  const years = [from, ...odds.years.filter((year) => year > from && year < to), to]
  const by = (kind: string, year: number): number => readAt({ years: odds.years, values: odds.ever[kind], year: year })
  const seen = (kind: string): number[] => life.moments.filter((moment) => moment.kind === kind).map((moment) => moment.age)
  const show = countedIn({ odds: odds }).filter(({ kind }) => by(kind, at[at.length - 1]) >= 0.005 || seen(kind).length > 0), holds = show.some(({ kind }) => seen(kind).length > 0)
  const tall = small ? 146 : 96, lift = small ? 42 : 0
  const ranges = small ? 26 : 34
  const height = ranges + rows.length * tall + 46
  const floor = height - 40
  /** On a phone the two ages are read in two columns at the right, and today's figure beside its name. */
  const post = (n: number): number => wide - 2 - (ages.length - 1 - n) * 82
  const round = Array.from({ length: 14 }, (_, k) => k * 10).filter((age) => born + age >= from && born + age <= to && (!small || (to - from) < 45 || age % 20 === 0))
  const hundred = (share: number): string => (share > 0 && share < 0.01 ? '<1' : String(Math.round(share * 100)))
  const place = life.place[0].toUpperCase() + life.place.slice(1), goes = life.course.life.length > 1

  return (
    <section className="you-odds" aria-labelledby="you-odds">
      <h2 id="you-odds">{place} in {odds.futures.toLocaleString('en-US')} futures</h2>
      {ages.length > 0 && show.length > 0 && <>
        <p className="grey">One square is one future in a hundred. <span><i className="done" /> It has happened by the time you are {ages[0]}.</span>{ages.length > 1 && <> <span><i className="later" /> By {ages[1]}.</span></>}</p>
        <table className={holds ? 'holds' : ''}>
          <thead><tr><th scope="col">Of 100 futures</th><td />{ages.map((age) => <th key={age} scope="col">by {age}</th>)}{holds && <th scope="col">in this life</th>}</tr></thead>
          <tbody>{show.map(({ kind, name }) => {
            const shares = ages.map((age) => by(kind, born + age)), [first, then = first] = shares.map((share) => Math.round(share * 100)), mine = seen(kind)
            return (
              <tr key={kind}>
                <th scope="row">{name}{(kind === 'civil war' || kind === 'war with a state') && <small> begun after {odds.years[0]}</small>}</th>
                <td className="you-hundred"><Hundred first={first} then={then} /></td>
                {shares.map((share, k) => <td key={ages[k]}>{hundred(share)}</td>)}
                {holds && <td>{mine.length === 0 ? '' : mine.length > 2 ? `${mine.length} times` : `at ${mine.join(', ')}`}</td>}
              </tr>
            )
          })}</tbody>
        </table>
      </>}
      <p className="grey">Eight futures in ten lie in the grey band{goes && ', and the black line is this one'}.</p>
      <div ref={frame}>
        <svg viewBox={`0 0 ${wide} ${height}`} width="100%" role="img" aria-label={`Futures of ${life.place} by the reader's age`}>
          {!small && heads.map((head, k) => <text key={head} x={right + 28 + column * (k + 1)} y="14" textAnchor="end" className="you-head">{head}</text>)}
          {!small && yours !== '' && <text x={wide} y="14" textAnchor="end">{yours}</text>}
          {small && ages.map((age, n) => <text key={age} x={post(n)} y="14" textAnchor="end" className="you-head">At {age}</text>)}
          {ages.map((age) => <line key={age} x1={x(born + age)} x2={x(born + age)} y1={ranges - 10} y2={floor} className="you-cut" />)}
          {rows.map(({ key, name, note, write, log, above, below }, k) => {
            const range = odds[key]
            const own = life.course[key]
            const scale = (value: number): number => (log ? Math.log(value) : value)
            const all = [...range.filter((_, n) => odds.years[n] <= to + 9).flat(), ...own].map(scale)
            const least = Math.min(...all), most = Math.max(...all)
            const y0 = ranges + k * tall + lift, y1 = y0 + tall - 26 - lift
            // To a hundredth: a server and a browser may differ in the last digit of a logarithm.
            const y = (value: number): number => Math.round(100 * (y1 - ((scale(value) - least) / Math.max(1e-6, most - least)) * (y1 - y0))) / 100
            const read = (year: number, side: 0 | 1 | 2): number => readAt({ years: odds.years, values: range.map((entry: Range) => entry[side]), year: year })
            const cells = at.map((year, n) => (n === 0 && from === odds.years[0] ? write(read(year, 1)) : `${write(read(year, 0))}–${write(read(year, 2)).replace('$', '')}`))
            const start = life.first.year, end = own.length > 1 ? { x: x(life.last.year), y: y(own[own.length - 1]), text: write(own[own.length - 1]) } : null
            const out = own.length > 1 ? outside({ own: own, low: own.map((_, n) => read(start + n, 0)), high: own.map((_, n) => read(start + n, 2)) }) : null
            const spell = out === null ? '' : `${start + out.from - born} to ${start + out.to - born}`, words = out === null ? '' : `at ${spell}, ${out.above ? above : below} than 9 ${small ? '' : 'futures '}in 10`, half = words.length * (small ? 3.1 : 3.3)
            // The words stand clear of the line over their whole width, and of the figure at its end.
            const mid = out === null ? 0 : Math.max(left + half + 2, Math.min(Math.max(x(start + (out.from + out.to) / 2), left + half + (small ? 40 : 4)), (end?.x ?? right) - half - (small ? 44 : 4)))
            const over = own.flatMap((value, n) => (Math.abs(x(start + n) - mid) <= half ? [y(value)] : []))
            // They stand on the side on which the line lies, or on the other where they would run into the figure at the top or into the row below.
            const [higher, lower] = [Math.min(...over) - 7, Math.max(...over) + 16], top = y0 + (small && mid - half < 44 ? 24 : 6), low = y1 + 14
            const wordsAt = out === null || over.length === 0 ? 0 : out.above ? (higher >= top || lower > low ? Math.max(top, higher) : lower) : lower <= low || higher < top ? Math.min(low, lower) : higher
            const back = (scaled: number): string => write(log ? Math.exp(scaled) : scaled)
            const step = (value: number, year: number): string => `${x(year).toFixed(1)},${y(value).toFixed(1)}`
            return (
              <g key={key}>
                <path d={`M${years.map((year) => step(read(year, 2), year)).join(' L')} L${[...years].reverse().map((year) => step(read(year, 0), year)).join(' L')}Z`} className="you-area" />
                <path d={`M${years.map((year) => step(read(year, 1), year)).join(' L')}`} className="you-middle" />
                {own.length > 1 && <path d={`M${own.map((value, n) => step(value, life.first.year + n)).join(' L')}`} className="you-own" />}
                {!small && <><text x={left - 9} y={y0 + 4} textAnchor="end" className="you-note">{back(most)}</text><text x={left - 9} y={y1 + 4} textAnchor="end" className="you-note">{back(least)}</text></>}
                {small && <text x="0" y={y0 + 9} className="you-note">{back(most)}</text>}
                {out !== null && over.length > 0 && <text x={mid} y={wordsAt} textAnchor="middle" className="you-words">{words}</text>}
                {end !== null && <><circle cx={end.x} cy={end.y} r="3" /><text x={small ? end.x : end.x + 8} y={small ? end.y - 8 : end.y + 5} textAnchor={small ? 'end' : 'start'} className="you-end">{end.text}</text></>}
                {!small && yours !== '' && <text x={wide} y={(y0 + y1) / 2 + 5} textAnchor="end" className="you-end">{write(own[readIn - start])}</text>}
                {small ? <><text x="0" y={y0 - 32}>{name}<tspan className="you-soft" dx="6">{cells[0]}</tspan></text>{ages.map((age, n) => <text key={age} x={post(n)} y={y0 - 32} textAnchor="end">{cells[n + 1]}</text>)}</>
                  : <><text x="0" y={(y0 + y1) / 2 - 3}>{name}</text><text x="0" y={(y0 + y1) / 2 + 14} className="you-note">{note}</text>{cells.map((cell, n) => <text key={n} x={right + 28 + column * (n + 1)} y={(y0 + y1) / 2 + 5} textAnchor="end" className={n === 0 ? 'you-soft' : ''}>{cell}</text>)}</>}
              </g>
            )
          })}
          {round.map((age) => (
            <g key={age} className="you-axis">
              <line x1={x(born + age)} x2={x(born + age)} y1={floor} y2={floor + 5} />
              <text x={x(born + age)} y={floor + 20} textAnchor={x(born + age) < left + 8 ? 'start' : x(born + age) > right - 8 && small ? 'end' : 'middle'}>{age}</text>
              <text x={x(born + age)} y={floor + 37} textAnchor={x(born + age) < left + 8 ? 'start' : x(born + age) > right - 8 && small ? 'end' : 'middle'} className="you-soft">{born + age}</text>
            </g>
          ))}
          <line x1={x(from)} x2={x(to)} y1={floor} y2={floor} className="you-base" />
          {!small && <text x="0" y={floor + 20} className="you-soft">Your age</text>}
        </svg>
      </div>
    </section>
  )
}
