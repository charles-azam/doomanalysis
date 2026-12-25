import type { Dossier, Rules } from './dossier.ts'
import type { Cast } from './setup.ts'

const turn = { easing: -1, steady: 0, rising: 1 } as const
/** Fought on Palestinian land, and counted there (scripts/century/panel.py). */
const elsewhere = new Set(['ISR:occupation'])
/** Whether the country's own army faces another state's force and nobody else with arms: fighting there is a war between the two states, not one inside the country. Where an institution of the country stands beside that force, it is a quarrel over who rules. */
function isAway({ id, sides }: { id: string; sides: Member[][] }): boolean {
  const home = sides.filter((side) => side.some(({ kind }) => kind === 'army')).flat(), facing = sides.filter((side) => !side.some(({ kind }) => kind === 'army')).flat(), armed = facing.filter(({ kind }) => ['foreign force', 'armed group', 'criminal group'].includes(kind))
  return elsewhere.has(id) || (home.length > 0 && !home.some(({ kind }) => kind === 'armed group') && armed.length > 0 && armed.every(({ kind }) => kind === 'foreign force') && !facing.some(({ kind }) => kind === 'institution'))
}

type Member = { id: string; kind: string; arms: number }
/** A movement as well armed as the smaller armies counts as an armed group. */
const roleOf = ({ kind, arms }: { kind: string; arms: number }): string => (kind === 'movement' && arms >= 3 ? 'armed group' : kind)
/** How strong the rebels are against the strongest army or foreign force on another side: 2 stronger, 1 its equal, 0 weaker, -1 much weaker, from three levels of arms below, or from two for a band under level 2.
 * Where the quarrel has none, the country's own army stands in. The files give such bands about 500 fighters. Of the 73 groups under 1,000 in the Non-State Actor data, 48 are much weaker, of the 149 over 5,000, 20. */
function strengthOf({ rebel, sides, army }: { rebel: Member | null; sides: Member[][]; army: number }): number {
  const facing = sides.filter((side) => !side.some((member) => member.id === rebel?.id)).flat().filter((member) => member.kind === 'army' || member.kind === 'foreign force').map((member) => member.arms)
  if (rebel === null) return 0
  const { arms } = rebel, gap = arms - (facing.length > 0 ? Math.max(...facing) : army)
  return gap > 0 ? 2 : gap === 0 ? 1 : gap > (arms < 2 ? -2 : -3) ? 0 : -1
}
/** Who would take the country if the rebels won. A side with an armed group and no army comes first, one without an office of the state before one with it.
 * A movement or a party without arms takes over only where the quarrel is about who rules. */
function rebelOf({ sides, kind }: { sides: Member[][]; kind: string }): Member | null {
  const holds = (side: Member[], kind: string): boolean => side.some((member) => member.kind === kind)
  const armed = sides.filter((side) => holds(side, 'armed group') && !holds(side, 'army')).sort((a, b) => Number(holds(a, 'institution')) - Number(holds(b, 'institution')))
  const open = sides.filter((side) => !holds(side, 'army') && !holds(side, 'institution'))
  const fighters = armed[0]?.filter((member) => member.kind === 'armed group').sort((a, b) => b.arms - a.arms)[0]
  if (fighters !== undefined || kind !== 'political') return fighters ?? null
  return open.flat().find((member) => member.kind === 'movement' || member.kind === 'party') ?? null
}

/** The rules of a story that has any. */
const rulesOf = ({ once, after, before, cycle, prize, levels, quits, settles, power }: Rules): Rules => ({
  ...(once ? { once: once } : {}), ...(after ? { after: after } : {}), ...(before ? { before: before } : {}), ...(cycle ? { cycle: cycle } : {}), ...(prize ? { prize: prize } : {}), ...(levels ? { levels: levels } : {}), ...(quits ? { quits: quits } : {}), ...(settles ? { settles: settles } : {}), ...(power ? { power: power } : {}),
})

/** Who stands for the state in a quarrel, with whoever rules. Where nobody does and the quarrel is not about who rules, as between JNIM and the Islamic State in Burkina Faso, the winner takes the land and not the capital. */
const state = ['army', 'institution', 'foreign force', 'regional government']

/** What the engine needs of a country file, without its words. */
export function castOf({ dossier }: { dossier: Dossier }): Cast {
  const { government } = dossier
  const kinds = new Map(dossier.actors.map((actor) => [actor.id, actor.kind])), roles = new Map(dossier.actors.map((actor) => [actor.id, roleOf(actor)]))
  const has = (side: { actors: string[] }, kind: string): boolean => side.actors.some((actor) => roles.get(actor) === kind)
  const arms = new Map(dossier.actors.map((actor) => [actor.id, actor.arms]))
  const armies = dossier.actors.filter((actor) => actor.kind === 'army').sort((a, b) => b.arms - a.arms)
  return {
    iso3: dossier.iso3,
    tilt: { civilWar: dossier.tilt.civilWar, coup: dossier.tilt.coup, autocracy: dossier.tilt.autocracy, growth: dossier.tilt.growth },
    election: government.nextElection !== null && government.everyYears !== null && government.everyYears > 0 ? { next: Math.max(2026, government.nextElection), every: Math.round(government.everyYears) } : null,
    rules: government.rules, above: government.above === true,
    blocs: dossier.blocs.map((bloc) => ({ actor: bloc.actor, share: bloc.share })),
    army: armies[0]?.id ?? null,
    kinds: Object.fromEntries(kinds),
    armed: dossier.actors.filter(({ id, arms }) => arms >= 1 || ['army', 'armed group', 'criminal group', 'foreign force'].includes(roles.get(id) ?? '')).map((actor) => actor.id),
    divides: dossier.divides.map((divide) => {
      const members = divide.sides.map((side) => side.actors.map((actor) => ({ id: actor, kind: roles.get(actor) ?? '', arms: arms.get(actor) ?? 0 })))
      const rebel = rebelOf({ sides: members, kind: divide.kind })
      return {
      id: divide.id, kind: divide.kind, share: divide.share, rung: divide.rung, trend: turn[divide.trend],
      ...(divide.sides.some((side, at) => has(side, 'army') && divide.sides.some((other, k) => k !== at && has(other, 'armed group'))) ? { army: true as const } : {}),
      ...(divide.sides.some((side, at) => has(side, 'foreign force') && divide.sides.some((other, k) => k !== at && has(other, 'armed group'))) && !divide.sides.some((side) => has(side, 'army')) ? { foreign: true as const } : {}),
      ...(isAway({ id: divide.id, sides: members }) ? { away: true as const } : {}),
      ...(divide.local || (divide.kind !== 'political' && !divide.sides.some((side) => side.actors.includes(government.rules ?? '') || state.some((kind) => has(side, kind)))) ? { local: true as const } : {}),
      ...(divide.national ? { national: true as const } : {}),
      // An armed group beside the army, against other soldiers or an office, makes a quarrel inside the forces. The record calls it a coup when they fight.
      arms: divide.sides.some((side, at) => has(side, 'armed group') && (!has(side, 'army') || divide.sides.some((other, k) => k !== at && ['armed group', 'criminal group', 'foreign force'].some((kind) => has(other, kind))))) ? 1 : divide.sides.some((side) => has(side, 'criminal group') || has(side, 'army')) ? 0.12 : 0.03,
      ...(rebel && rebel.arms < 0.5 && roles.get(rebel.id) !== 'armed group' ? { unarmed: true as const } : {}),
      rebel: rebel?.id ?? null, strength: strengthOf({ rebel: rebel, sides: members, army: armies[0]?.arms ?? 3 }),
      sides: divide.sides.map((side, at) => {
        const play = divide.playbook.find((entry) => entry.side === at), friends = divide.backers.flatMap((backer) => (backer.side === at && backer.iso3 !== null ? [backer.iso3] : []))
        return { actors: side.actors, ...(friends.length > 0 ? { friends: friends } : {}), low: play?.low ?? {}, high: play?.high ?? {} }
      }),
    }}),
    // Troops lent to another state's war fight in that war, and in no war of their own.
    rivals: dossier.rivals.map((rival) => ({ iso3: rival.iso3, rung: rival.through ? Math.min(1, rival.rung) : rival.rung, trend: rival.through ? 0 : turn[rival.trend], ...(rival.fighter ? { fighter: rival.fighter } : {}) })),
    threads: dossier.threads.map((thread) => ({ id: thread.id, kind: thread.kind, tone: thread.tone, earliest: thread.earliest, latest: thread.latest, chance: thread.chance, needs: thread.needs, stops: thread.stops, ...rulesOf(thread) })),
  }
}
