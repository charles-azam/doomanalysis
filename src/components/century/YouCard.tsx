import { useEffect, useMemo, useRef, useState } from 'react'
import { grades } from '../../model/century/grades.ts'
import type { Life, Mark } from '../../model/century/life.ts'
import type { Century, Setup } from '../../model/century/setup.ts'
import { aloneOf, namesOf, partingsOf, stripesOf, unborn, type Alone, type Stripe } from './youCard.ts'
import { calls, type Shown } from './youTwo.ts'

const width = 1080, height = 1350, margin = 76
const ink = '#111111', quiet = '#6d6d68', hair = '#cfcfc7', paper = '#fbfaf6', mark = '#a8322c'
const face = '"CMU Serif", "Latin Modern Roman", Georgia, serif'
const bold = `500 40px ${face}`

/** A line broken where it would leave its column. */
function wrap({ pen, text, most }: { pen: CanvasRenderingContext2D; text: string; most: number }): string[] {
  const lines: string[] = []
  for (const word of text.split(' ')) {
    const longer = lines.length === 0 ? word : `${lines[lines.length - 1]} ${word}`
    if (lines.length > 0 && pen.measureText(longer).width <= most) lines[lines.length - 1] = longer
    else lines.push(word)
  }
  return lines
}
const pale = 0.16
/** How much of the height a year of war takes. */
const warTall = 0.08
/** The income at the top of a picture. A country that grows rich after a life leaves that life its height: the years that would stand over the top are left out. */
const topOf = (stripes: Stripe[]): number => { const own = Math.max(1, ...stripes.filter(({ mine }) => mine).map(({ income }) => income)); return Math.min(3 * own, Math.max(own, ...stripes.map(({ income }) => income))) }
/** Years of war in black along the axis, and an epidemic or a coup as a black stripe. */
function blacken({ pen, marks, stripes, x, step, floor, tallest, most }: { pen: CanvasRenderingContext2D; marks: Mark[]; stripes: Stripe[]; x: (year: number) => number; step: number; floor: number; tallest: number; most: number }): void {
  pen.fillStyle = ink
  for (const { from, to, kind } of marks) for (const { year, income } of stripes.filter((stripe) => stripe.year >= from && stripe.year <= to)) {
    const tall = kind === 'year' ? Math.max(tallest * warTall, (income / most) * tallest) : tallest * warTall
    pen.fillRect(x(year), floor - tall, kind === 'year' ? step - 2 : step, tall)
  }
}
/** What this is, for somebody who has only the picture. */
function footOf({ pen, foot, seed, missing, last, black }: { /** What is drawn in black. */ black: boolean; pen: CanvasRenderingContext2D; foot: number; seed: number; missing: string; /** The last year of the record. */ last: number }): void {
  const wide = width - 2 * margin, say = ({ text, x, y, size, color = ink, align = 'left' }: { text: string; x: number; y: number; size: number; color?: string; align?: CanvasTextAlign }): void => { pen.font = `500 ${size}px ${face}`; pen.fillStyle = color; pen.textAlign = align; pen.fillText(text, x, y) }
  pen.fillStyle = hair
  pen.fillRect(margin, foot - 22, wide, 2)
  const key = `One stripe a year, as tall as the middle income.${black ? ' Black: war, epidemic, coup.' : ''}`, fits = [25, 24, 23, 22].find((size) => { pen.font = `500 ${size}px ${face}`; return pen.measureText(key).width <= wide }) ?? 20
  say({ text: key, x: margin, y: foot + 20, size: fits, color: quiet })
  say({ text: 'How people live:', x: margin, y: foot + 62, size: 25, color: quiet })
  let left = margin + pen.measureText('How people live:').width + 26
  for (const { name, color } of grades) {
    pen.fillStyle = color
    pen.fillRect(left, foot + 42, 22, 22)
    say({ text: name, x: left + 31, y: foot + 62, size: 25, color: quiet })
    left += 31 + pen.measureText(name).width + 30
  }
  const which = `Future ${seed.toLocaleString('en-US')} of 10,000${missing && `, without ${missing}`}`, site = 'doomanalysis.com/century', room = [25, 23, 21].find((size) => { pen.font = `500 ${size}px ${face}`; return pen.measureText(which).width + pen.measureText(site).width + 30 <= wide })
  // What was taken out comes before the address of the site.
  say({ text: which, x: margin, y: foot + 106, size: room ?? 21, color: quiet })
  if (room !== undefined) say({ text: site, x: width - margin, y: foot + 106, size: room, align: 'right' })
}
function draw({ pen, life, missing, stripes, line }: { pen: CanvasRenderingContext2D; life: Life; missing: string; stripes: Stripe[]; line: Alone | null }): void {
  const say = ({ text, x, y, size, color = ink, align = 'left' }: { text: string; x: number; y: number; size: number; color?: string; align?: CanvasTextAlign }): void => {
    pen.font = `500 ${size}px ${face}`
    pen.fillStyle = color
    pen.textAlign = align
    pen.fillText(text, x, y)
  }
  const wide = width - 2 * margin
  pen.fillStyle = paper
  pen.fillRect(0, 0, width, height)
  pen.textBaseline = 'alphabetic'

  // Whose life it is.
  let size = 104
  const birth = `${unborn(life) ? 'To be born' : 'Born'} in ${life.born}`
  const place = (): string[] => { pen.font = `500 ${size}px ${face}`; return wrap({ pen: pen, text: `in ${life.place}`, most: wide }) }
  while (size > 66 && (place().length > 1 || pen.measureText(birth).width > wide)) size -= 4
  const title = [birth, ...place()], head = 60 + size
  title.forEach((text, k) => say({ text: text, x: margin - 4, y: head + k * size * 1.04, size: size }))

  // The picture: the century of the country, a stripe a year.
  const { marks } = life.course, most = topOf(stripes), step = wide / 76, x = (year: number): number => margin + (year - 2025) * step
  pen.font = `500 25px ${face}`
  const names = stripes.length === 0 ? [] : namesOf({ marks: marks, x: x, step: step, measure: (text) => pen.measureText(text).width, left: margin, right: width - margin, rows: 3 }), rows = Math.max(0, ...names.map(({ row }) => row + 1))
  const top = head + (title.length - 1) * size * 1.04 + 92 + (rows > 0 ? 8 + rows * 34 : 0), foot = height - 158, quote = unborn(life) || line === null ? life.last.close : line.text
  const font = [52, 48, 44, 40, 36].find((candidate) => { pen.font = `500 ${candidate}px ${face}`; return wrap({ pen: pen, text: quote, most: wide }).length * candidate * 1.22 <= 270 }) ?? 34
  pen.font = `500 ${font}px ${face}`
  const words = wrap({ pen: pen, text: quote, most: wide }), told = foot - 56 - words.length * font * 1.22, floor = told - 126
  for (const { year, income, color, mine } of stripes.filter(({ income }) => income <= most)) {
    const tall = Math.max(5, (income / most) * (floor - top))
    pen.globalAlpha = mine ? 1 : pale
    pen.fillStyle = color
    pen.fillRect(x(year), floor - tall, step - 2, tall)
  }
  pen.globalAlpha = 1
  blacken({ pen: pen, marks: marks, stripes: stripes, x: x, step: step, floor: floor, tallest: floor - top, most: most })
  // Each name hangs over its year by a thin line.
  for (const { x: left, row, align, text } of names) {
    const y = top - 50 - (rows - 1 - row) * 34, near = stripes.find(({ year }) => x(year) + step > left), tall = near === undefined ? 0 : Math.max(5, (near.income / most) * (floor - top))
    pen.fillStyle = quiet
    pen.fillRect(left - 0.5, y + 8, 1, Math.max(0, floor - tall - y - 12))
    say({ text: text, x: left + (align === 'left' ? -2 : 2), y: y, size: 25, align: align })
  }
  pen.fillStyle = ink
  pen.fillRect(margin, floor + 5, wide, 2)
  const own = stripes.filter(({ mine }) => mine), dollar = (value: number): string => `$${value < 10 ? value.toFixed(1).replace(/\.0$/, '') : Math.round(value).toLocaleString('en-US')} a day`
  // What half the country lives on at the first and at the last of these ages.
  if (own.length > 0) {
    const [first, last] = [own[0], own[own.length - 1]], y = ({ income, year }: Stripe): number => floor - Math.max(5, (income / most) * (floor - top), marks.some(({ from, to }) => from <= year && to >= year) ? warTall * (floor - top) : 0) - 14
    // A figure stands above every stripe that it covers.
    const under = (from: number, to: number): number => Math.min(...stripes.filter(({ year }) => year >= from && year <= to).map(y))
    /** The line of a name stops at a figure. */
    const figure = ({ text, x: from, y, align }: { text: string; x: number; y: number; align: 'left' | 'right' }): void => { pen.font = `500 28px ${face}`; const long = pen.measureText(text).width; pen.fillStyle = paper; pen.fillRect(align === 'left' ? from : from - long, y - 24, long, 28); say({ text: text, x: from, y: y, size: 28, align: align }) }
    figure({ text: dollar(first.income), x: x(first.year), y: under(first.year, first.year + 11), align: 'left' })
    // Two figures side by side need room between them.
    if (x(last.year) - x(first.year) > 330) figure({ text: dollar(last.income), x: x(last.year) + step - 2, y: under(last.year - 11, last.year), align: 'right' })
  }
  // The ages, and the one of the line.
  const at = line === null || unborn(life) ? null : line.age, ages = unborn(life) ? [] : [life.first.age, ...Array.from({ length: 13 }, (_, k) => k * 10).filter((age) => age > life.first.age + 3 && age < life.last.age - 3), life.last.age]
  for (const age of ages) if (at === null || Math.abs(age - at) > 3) say({ text: String(age), x: x(life.born + age) + step / 2, y: floor + 46, size: 28, color: quiet, align: 'center' })
  if (at !== null && line !== null) {
    pen.beginPath()
    pen.moveTo(x(line.year) + step / 2 - 13, floor + 24)
    pen.lineTo(x(line.year) + step / 2 + 13, floor + 24)
    pen.lineTo(x(line.year) + step / 2, floor + 9)
    pen.fillStyle = ink
    pen.fill()
    say({ text: String(at), x: x(line.year) + step / 2, y: floor + 62, size: 44, align: 'center' })
  }
  words.forEach((text, k) => say({ text: text, x: margin, y: told + font * 0.4 + k * font * 1.22, size: font }))

  footOf({ pen: pen, foot: foot, seed: life.seed, missing: missing, last: stripes.at(-1)?.year ?? 2025, black: marks.length > 0 })
}

/** Two or three lives on one scale of years, one under the other, and the years in which one of them outlives another. */
function drawAll({ pen, lives, missing, stripes, line, over }: { pen: CanvasRenderingContext2D; lives: Shown[]; missing: string; stripes: Stripe[][]; line: string; /** The ending that the last line takes the place of. */ over: string | null }): void {
  const say = ({ text, x, y, size, color = ink, align = 'left' }: { text: string; x: number; y: number; size: number; color?: string; align?: CanvasTextAlign }): void => { pen.font = `500 ${size}px ${face}`; pen.fillStyle = color; pen.textAlign = align; pen.fillText(text, x, y) }
  const wide = width - 2 * margin, step = wide / 76, x = (year: number): number => margin + (year - 2025) * step, foot = height - 158
  pen.fillStyle = paper
  pen.fillRect(0, 0, width, height)
  pen.textBaseline = 'alphabetic'
  const size = lives.length === 2 ? 46 : 40, bar = lives.length === 2 ? 130 : 84, one = lives.length === 2 ? 340 : 246, most = topOf(stripes.flat())
  lives.forEach((shown, k) => {
    const { life } = shown, top = 116 + k * one
    pen.font = `500 ${size}px ${face}`
    const name = wrap({ pen: pen, text: calls(shown), most: wide }).length > 1 ? calls(shown).replace(' born in', '') : calls(shown), fits = [size, 40, 34, 29].find((candidate) => { pen.font = `500 ${candidate}px ${face}`; return pen.measureText(name).width <= wide }) ?? 25
    say({ text: name, x: margin - 2, y: top, size: Math.min(size, fits) })
    const floor = top + 34 + bar
    for (const { year, income, color, mine } of stripes[k].filter(({ income }) => income <= most)) { const tall = Math.max(5, (income / most) * bar); pen.globalAlpha = mine ? 1 : pale; pen.fillStyle = color; pen.fillRect(x(year), floor - tall, step - 2, tall) }
    pen.globalAlpha = 1
    blacken({ pen: pen, marks: life.course.marks, stripes: stripes[k], x: x, step: step, floor: floor, tallest: bar, most: most })
    pen.fillStyle = ink
    pen.fillRect(margin, floor + 5, wide, 2)
    if (unborn(life)) return
    say({ text: String(life.first.age), x: life.first.year > 2027 ? x(life.first.year) + step / 2 : margin, y: floor + 44, size: 30, align: life.first.year > 2027 ? 'center' : 'left' })
    say({ text: String(life.last.age), x: Math.min(x(life.last.year) + step / 2, width - margin - 16), y: floor + 44, size: 30, align: 'center' })
    pen.font = `500 24px ${face}`
    const ends = [x(life.first.year), x(life.last.year)].map((at): [number, number] => [at - 24, at + 40])
    for (const { x: left, align, text } of namesOf({ marks: life.course.marks, x: x, step: step, measure: (said) => pen.measureText(said).width, left: margin, right: width - margin, rows: 1, taken: ends })) say({ text: text, x: left, y: floor + 42, size: 24, color: quiet, align: align })
  })
  for (const year of [2025, 2050, 2075, 2100]) say({ text: String(year), x: year === 2025 ? margin : year === 2100 ? width - margin : x(year) + step / 2, y: 116 + lives.length * one - 30, size: 25, color: quiet, align: year === 2025 ? 'left' : year === 2100 ? 'right' : 'center' })
  const from = 116 + lives.length * one + 26, room = foot - 56 - from
  // Where a life has two endings, the old one stands struck out over the new one.
  const all = [...(over === null ? [] : [{ text: over, struck: true }]), { text: line, struck: false }], rowsOf = (size: number): { text: string; struck: boolean }[] => { pen.font = `500 ${size}px ${face}`; return all.flatMap(({ text, struck }) => wrap({ pen: pen, text: text, most: wide }).map((row) => ({ text: row, struck: struck }))) }
  const font = [46, 42, 38, 34, 30].find((candidate) => (rowsOf(candidate).length + all.length * 0.4) * candidate * 1.24 <= room) ?? 27
  rowsOf(font).forEach(({ text, struck }, k) => {
    const y = from + font + (k + (over !== null && !struck ? 0.4 : 0)) * font * 1.24
    say({ text: text, x: margin, y: y, size: font, color: struck ? quiet : ink })
    if (struck) { pen.fillStyle = mark; pen.fillRect(margin, y - font * 0.3, pen.measureText(text).width, 3) }
  })
  footOf({ pen: pen, foot: foot, seed: lives[0].life.seed, missing: missing, last: stripes[0]?.at(-1)?.year ?? 2025, black: lives.some(({ life }) => life.course.marks.length > 0) })
}

/** Without its own letters the card is drawn in the reader's. */
async function paint({ canvas, lives, missing, stripes, line, over = null }: { over?: string | null; canvas: HTMLCanvasElement; lives: Shown[]; missing: string; stripes: Stripe[][]; line: Alone | null }): Promise<void> {
  await Promise.allSettled([document.fonts.load(bold, 'Born 0123')])
  const pen = canvas.getContext('2d')
  if (!pen) return
  if (lives.length === 1) draw({ pen: pen, life: lives[0].life, missing: missing, stripes: stripes[0] ?? [], line: line }); else drawAll({ pen: pen, lives: lives, missing: missing, stripes: stripes, line: line?.text ?? partingsOf({ lives: lives })[0] ?? '', over: over })
}

type Sent = { lives: Shown[]; /** What the reader took out of this future, in words. */ missing: string; /** Where all of it is found. */ address: string; /** The century behind it, once it has been run. */ run: Century | null; setup: Setup | null; /** The line the reader chose for the card. */ line?: Alone | null; /** The century of each, where they are not the same: one life with an event and without it. */ behind?: { run: Century; setup: Setup }[]; /** The ending that it had with the event. */ over?: string }
const drawnOf = ({ lives, run, setup, behind }: Pick<Sent, 'lives' | 'run' | 'setup' | 'behind'>): Stripe[][] => (run === null || setup === null ? [] : lives.map(({ life }, k) => stripesOf({ life: life, run: behind?.[k].run ?? run, setup: behind?.[k].setup ?? setup })))
/** The two ways to send a life, or several: the card as an image, and the link. Nothing goes anywhere by itself. */
export function Send({ lives, missing, address, run, setup, line, behind, over }: Sent) {
  const [state, setState] = useState<'' | 'copied' | 'shown'>('')
  useEffect(() => setState(''), [address])
  const link = (): string => new URL(address, window.location.href).href
  const save = async (): Promise<void> => {
    const canvas = Object.assign(document.createElement('canvas'), { width: width, height: height })
    await paint({ over: over, canvas: canvas, lives: lives, missing: missing, stripes: drawnOf({ lives: lives, run: run, setup: setup, behind: behind }), line: line ?? (lives.length === 1 ? (aloneOf({ life: lives[0].life })[0] ?? null) : null) })
    canvas.toBlob((image) => {
      if (!image) return
      const from = document.createElement('a')
      from.href = URL.createObjectURL(image)
      from.download = `life-${lives.map(({ life }) => `${life.born}-${life.iso3}`).join('-')}-${lives[0].life.seed}.png`
      from.click()
      window.setTimeout(() => URL.revokeObjectURL(from.href), 1000)
    }, 'image/png')
  }
  const copy = (): void => {
    // Without a clipboard, as on a plain address, the link is shown to be copied by hand.
    if (!('clipboard' in navigator)) { setState('shown'); return }
    void navigator.clipboard.writeText(link()).then(() => setState('copied'), () => setState('shown'))
  }
  return (
    <>
      <button type="button" className="act" onClick={copy} aria-live="polite">{state === 'copied' ? 'Copied' : behind === undefined ? 'Copy the link' : 'Copy the link to both lives'}</button>{' '}
      <button type="button" className="act" disabled={run === null} onClick={() => void save()}>{behind === undefined ? 'Save the image' : 'Save both as an image'}</button>
      {lives.every(({ role, title }) => role === null || role === 'me' || title !== undefined) && (lives.length === 1 || behind !== undefined) && <span className="you-they">Whoever opens it gives their own birth, and reads their life beside this one.</span>}
      {state === 'shown' && <input className="you-link" readOnly value={link()} aria-label={lives.length === 1 ? 'Link to this life' : 'Link to these lives'} onFocus={(event) => event.target.select()} />}
    </>
  )
}

/** One life with an event and without it, sent together: the address opens on both, the old lines struck out over the new ones, and the image holds one under the other. */
export function Both({ versions, missing, address }: { versions: { life: Life; run: Century; setup: Setup }[]; missing: string; address: string }) {
  const [was, now] = [versions[0], versions[versions.length - 1]], { life } = was
  return <Send lives={[{ life: life, role: null, title: `Born in ${life.born} in ${life.place}, to ${was.life.last.age}` }, { life: now.life, role: null, title: `Without ${missing}, to ${now.life.last.age}` }]} missing={missing} address={address} run={now.run} setup={now.setup} behind={[was, now]} line={{ year: 0, age: 0, text: now.life.last.close }} over={was.life.last.close === now.life.last.close ? undefined : was.life.last.close} />
}
/** The page as a picture to keep or to send, drawn in the reader's browser: one life with the century of its country and a line that the reader chooses, or the lives that stand side by side. */
export function YouCard({ lives, missing, address, run, setup }: Sent) {
  const canvas = useRef<HTMLCanvasElement>(null), several = lives.length > 1
  const which = lives.map(({ life, role }) => `${life.born} ${life.iso3} ${role} ${life.telling} ${life.last.year}`).join('|')
  const lines = useMemo(() => (several ? partingsOf({ lives: lives }).map((text): Alone => ({ year: 0, age: 0, text: text })) : aloneOf({ life: lives[0].life })), [which]), [chosen, setChosen] = useState<Alone | null>(null)
  const line = chosen !== null && lines.includes(chosen) ? chosen : (lines[0] ?? null)
  const stripes = useMemo(() => drawnOf({ lives: lives, run: run, setup: setup }), [which, run, setup])
  useEffect(() => { if (canvas.current && stripes.length > 0) void paint({ canvas: canvas.current, lives: lives, missing: missing, stripes: stripes, line: line }) }, [which, missing, stripes, line])
  return (
    <section className={several ? 'you-card several' : 'you-card'} aria-labelledby="you-card">
      <canvas ref={canvas} width={width} height={height} role="img" aria-label={`${lives.map((shown) => (unborn(shown.life) ? `To be born in ${shown.life.born} in ${shown.life.place}` : calls(shown))).join('. ')}. ${line === null ? lives[0].life.last.close : several ? line.text : `At ${line.age}: ${line.text}`} Future No. ${lives[0].life.seed}.`} />
      <div>
        <h2 id="you-card">A picture to send</h2>
        {lines.length > 1 && <>
          <p className="grey">Choose its line.</p>
          <ul>{(several ? lines : [...lines].sort((a, b) => a.year - b.year)).map((entry) => <li key={`${entry.year} ${entry.text}`}><button type="button" aria-pressed={entry === line} onClick={() => setChosen(entry)}>{!several && <b>{entry.age}</b>} <span>{entry.text}</span></button></li>)}</ul>
        </>}
        <p className="you-ways"><Send lives={lives} missing={missing} address={address} run={run} setup={setup} line={line} /></p>
      </div>
    </section>
  )
}
