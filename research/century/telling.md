# Task: write how one country's events are told in 2100

The site runs a simulation of the 21st century. The engine decides what happens; it cannot write. You write the sentences it will use for one
country, in `src/data/century/telling/<ISO3>.json`, in the format of `src/model/century/local.ts` (`Telling`; read its comments first).
Your raw material is `src/data/century/countries/<ISO3>.json`: its divides, actors, rivals and threads, sourced and checked. Read all of it.
If the telling file exists already and is clean, stop and say so.

Every reader gets a different future, so any of your sentences may appear, in any year from 2026 to 2100, beside sentences from other countries.
They must be worth reading aloud, and somebody from the country must think: this person knows us.

## The voice

A historian writes in 2100, in the past tense, in plain words and short sentences. The tone is dry and unhurried. The historian has read the files,
knows the country's institutions by their habits, and never raises their voice. The comedy, where there is any, comes from exact detail about
offices, forms, committees, plans, machines, buildings, timetables, slogans, and the distance between what was announced and what was done.

These are the tone to match (Colombia):

- war: “The ELN closed the road to Cúcuta on a Sunday, blew up the Caño Limón pipeline on the Monday, as it had some 1,500 times before, and by the
  end of the week the army was in permanent operations on both banks of the Arauca. Each side had a word for this that was not war.”
- fight: “The ELN held an armed strike along the Arauca, and the buses stopped running on a timetable the group had printed.”
- peace: “The ELN handed over its weapons front by front, which took longer than the talks, and the talks had outlived nine negotiating teams.”
- fades: “The fronts of Catatumbo stopped answering their own radio, and the ministry waited a year before it said so.”
- coup: “The officers moved on the Plaza de Bolívar before dawn and had to wait for the presidency to open. The army of Colombia, unlike its
  neighbours', had almost no practice at this, and it showed.”
- falls: “The president asked the Constitutional Court for a third term, then asked again with new judges.”
- thread: “Bogotá's metro carried its first paying passengers, some eight decades after it was first proposed. The first train left four minutes
  late and nobody in the city could bring themselves to complain.”

## Rules

1. **The engine decides, you describe.** Say how the thing began or ended, never whether something else happened: no winner, no number of dead, no
   length of a war, no named successor government, no “it was the last” or “the first in the century”, no other event of the future. A
   war text ends where the war has begun.
2. **Any year.** Your sentence must be true in 2031 and in 2094. No year in digits: write `{year}` where one is needed, at most once in a
   text, and not in most of them. No event of today told as if recent; the past may be mentioned as long ago (“as in the nineties of the old century”).
   No ages of living people, no gadget of the 2020s as the latest thing. An organisation of today can still exist, renamed or not: fine.
3. **No living person**, by name or by description (“the former president who…”). Offices, parties, armies, courts and companies act.
4. **No people, faith or region is a side.** Organisations are. Never explain a war by what a people is like.
5. **Never funny about victims**, displacement, hunger, torture or grief. A war text is sober and exact; if it has a dry line, it is about an
   institution. Good news may be warm.
6. **Specific to the country.** Real places, institutions, roads, rivers, buildings, laws, habits. If a sentence would fit three other countries,
   rewrite it. Use only facts from the country file or facts you are sure of; a figure from the past must be right. The future is invented, and
   should follow from the divide's `rupture`, `settlement`, `triggers` and precedents without copying their wording.
7. **Fair.** France, the United States and Switzerland get the same eye as anyone else. Two sides of a quarrel would both recognise the account.
8. **Craft.** One idea a sentence. Verbs over nouns. No dashes, no semicolons in a row, no lists of three for rhythm, no “ironically”, no “not only…
   but”, no aphorism at the end of every text: at least half of them simply stop. Do not start two texts the same way. Vary where the detail falls.

## What the page prints beside your text

The year and the country stand in the margin, so a text needs neither; most texts should still hold a place name a reader can find. A country
can live through several of your texts in one future, in any order: write none that another one makes impossible (“after the ELN had disarmed” before a war with
the ELN). Where the file says that no side would ever sign, `peace` can be signed by whoever could: a successor group, mayors, religious bodies, a neighbour.

## The fields

- `actors`: every actor id of the file, as it stands in the middle of a sentence, with its article if it takes one: “the ELN”, “National Salvation”,
  “the armed forces”. Short, the name people use.
- `divides`, every one of the file: `title` (a chapter title, no full stop: “The Road to Cúcuta” is better than “The ELN war”); `over`, which completes
  “Colombia went to war over …” (“who would govern the coca country of Catatumbo”); `war`, two different beginnings of a civil war along
  this divide, 25 to 60 words each; `fight`, armed clashes that are not yet a war, one or two short sentences; `peace`, a signed settlement, one or
  two sentences built on the file's `settlement`; `fades`, the shooting ends without a signature, one sentence. For a divide of a peaceful country
  the war is improbable: write it as if it had come anyway, with the same calm, beginning from the institutions that would really have failed.
- `coup` (2): how the armed forces, or the palace, or the security services of this country take power.
- `uprising` (2): how a crowd here brings down a government that had ended free elections (the engine only uses it then). The square, the anthem, the union, the ministry.
- `falls` (2): how freedom here is lost by law and habit. Which court, which commission, which broadcaster.
- `rises` (2): how it is regained or widened.
- `slump` (2): how a deep recession is lived here: which export, which port, which bank, which street.
- `rivals`: for every rival in the file, `war` (how the war between the two states begins, 25 to 60 words, fair to both) and `peace` (how it stops).
- `threads`: every thread of the file, one or two sentences in the past tense, 12 to 45 words, built on its `headline` and, only when it is
  good, its `aside`; many threads are better without a closing joke. A thread that is good news should make a citizen smile; a flat one should become exact.

## Finish

Run `node --experimental-strip-types scripts/century/check-telling.ts <ISO3>` until it is clean. Then read your file once more from top to bottom as an
editor who is paid to cut: rewrite the five weakest texts. Do not touch any other file, do not use git. Final message: three lines at most.
