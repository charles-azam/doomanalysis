import { useId, useState } from 'react'
import { countryOf } from './finding.ts'

/** A country by its name, for those that are a few pixels wide on the globe. */
export function Find({ countries, onPick }: { countries: [string, string][]; onPick: (iso3: string) => void }) {
  const [typed, setTyped] = useState(''), id = useId()
  const go = ({ text, enter }: { text: string; enter: boolean }): void => {
    const found = countryOf({ typed: text, countries: countries, enter: enter })
    setTyped(found === null ? text : '')
    if (found !== null) onPick(found)
  }
  return (
    <form className="find" role="search" onSubmit={(event) => { event.preventDefault(); go({ text: typed, enter: true }) }}>
      <input type="text" list={id} value={typed} placeholder="Find a country" aria-label="Find a country" autoComplete="off" enterKeyHint="go" onChange={(event) => go({ text: event.target.value, enter: false })} />
      <datalist id={id}>{countries.map(([iso3, name]) => <option key={iso3} value={name.replace(/^the /, '')} />)}</datalist>
    </form>
  )
}
