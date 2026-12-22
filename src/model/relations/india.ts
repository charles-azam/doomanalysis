import { commission, partyNames } from '../../data/atlas/relations/india.ts'

type Ballot = [party: string, votes: number]
export type Constituency = [
  number: number,
  name: string,
  page: number,
  electors: number,
  cast: number,
  valid: number,
  none: number,
  candidates: Ballot[],
]
export type India = Record<string, Constituency[]>

export const reportPage = (page: number) => commission.detailed + '#page=' + page
export const partyName = (party: string) => (Object.hasOwn(partyNames, party) ? partyNames[party] : party)
export const stateName = (state: string) => (state === 'NCT OF Delhi' ? 'Delhi' : state)
export const partyList = [
  ...Object.keys(commission.parties),
  ...Object.keys(partyNames).filter((code) => !Object.hasOwn(commission.parties, code)),
]
export type Seat = {
  state: string
  number: number
  name: string
  winner: string
  second?: string
  margin?: number
  poll?: Constituency
  source: string
}
export function localSeats({ data, state }: { data: India; state: string }): Seat[] {
  if (!Object.hasOwn(data, state)) return []
  const rows = data[state].map((poll): Seat => {
    const [number, name, page, , , , , candidates] = poll
    const [winner, first] = candidates[0]
    const [second, next] = candidates[1]
    return { state, number, name, winner, second, margin: first - next, poll, source: reportPage(page) }
  })
  if (state === 'Gujarat')
    rows.splice(23, 0, { state, number: 24, name: 'Surat', winner: 'BJP', source: commission.surat })
  return rows
}

export function stateReturns({ data, party }: { data: India; party: string }) {
  return Object.entries(data).map(([state, list]) => {
    let ballots = 0,
      base = 0,
      electors = 0,
      entered = 0,
      won = 0,
      support = 0
    const unopposed = state === 'Gujarat' && party === 'BJP'
    for (const [, , , roll, cast, valid, , candidates] of list) {
      ballots += cast
      base += valid
      electors += roll
      const partyBallots = candidates.filter(([key]) => key === party)
      // Independent candidates in one constituency count once here, even if
      // several stood. Party vote share uses all candidates' valid votes.
      if (partyBallots.length) entered++
      if (candidates[0][0] === party) won++
      for (const [, value] of partyBallots) support += value
    }
    const seats = list.length + Number(state === 'Gujarat')
    return {
      state,
      name: stateName(state),
      ballots,
      base,
      electors,
      seats,
      entered: entered + Number(unopposed),
      unopposed,
      source: reportPage(list[0][2]),
      votes: entered ? support : undefined,
      voteShare: entered ? (100 * support) / base : undefined,
      wins: won + Number(unopposed),
      seatShare: entered || unopposed ? (100 * (won + Number(unopposed))) / seats : undefined,
      turnout: (100 * ballots) / electors,
    }
  })
}
export function defaultSeat({ data, state }: { data: India; state: string }) {
  return localSeats({ data, state }).sort((a, b) => (a.margin ?? Infinity) - (b.margin ?? Infinity))[0]
}
export function indiaSelection({ data, query }: { data: India; query: URLSearchParams }) {
  const asked = query.get('indiaParty') ?? ''
  const home = query.get('indiaState') ?? ''
  const party = partyList.includes(asked) ? asked : 'BJP'
  const state = Object.hasOwn(data, home) ? home : 'Maharashtra'
  const number = Number(query.get('indiaSeat'))
  const seat = localSeats({ data, state }).find((r) => r.number === number) ?? defaultSeat({ data, state })
  return { party, state, number: seat.number }
}
