# Deep futures (v0.5), 6 December 2026

Charles asked for futures in which every year something happens or nothing does: wars between named countries,
breakthroughs made by named countries and shared, sold or kept, diseases cured, states breaking down, and every
country feeling what happens to the others ("I don't see how Europe stays perfectly blue while the others are
suffering nuclear war"). Three sources only: Wikipedia for every fact, Jev for every chance and every cross effect,
and arithmetic simple enough to redo by hand. A thousand deep futures are enough; each may be expensive.
Everything must be re-run from the pinned revisions with a few commands, and Jev must stay swappable.

## Layers

1. **Skeleton** (unchanged, `src/model/futures.ts`): superintelligence, the seven causes' danger levels and how
   people live in 2100, calibrated to Jev's answers over 100,000 futures. The headline chances stay its own.
2. **Catalogue** (`npm run catalogue`, code only): Wikipedia lists read at pinned revisions.
   - things that can happen: the emerging technologies of "List of emerging technologies"; diseases from "List of
     causes of death by rate" and "Eradication of infectious diseases"; wars between two states from "List of
     territorial disputes" and the lists of ongoing conflicts; a state breaking down, for every country asked;
     the tipping elements of "Tipping points in the climate system"; a country that holds most of a supply stops
     selling it (the chains' holders);
   - what joins countries: land borders, military alliances, leading trade partners, research spending, nuclear
     weapons;
   - each thing's Wikipedia lead, quoted, which is the text the page shows for it.
3. **Jev, once** (`npm run judge -- --set deep`): for each thing, the chance it happens by 2035, 2050 and 2100,
   with and without superintelligence (code turns these into yearly chances); for a technology, which country
   gets there first and whether it is shared, sold or kept; for selected pairs, "the chance of B if A happens
   before 2050, and if it never does" (cross effects); for each country, how a woman of the low or middle class
   lives in 2100 under each world outcome, whether a catastrophe struck it, touched it or spared it, and whether
   it got the century's breakthroughs early or late.
4. **Simulation** (code): the things become yearly chances on top of the skeleton; a cross effect multiplies the
   yearly chance of its target from the year after its trigger, and the chances are scaled until each thing
   happens as often as Jev said (the rule of v0.4). A catastrophe of the skeleton is given a place among the
   things of its cause.
5. **Jev, in every future** (`npm run futures`): for each catastrophe and war, the countries it can reach are
   listed by code (the parties, their neighbours, allies, trade partners, and those who buy what they hold) and
   Jev judges, with the history of that future so far, whether each is struck, touched or spared.
6. **Countries in 2100**: each country takes the grade Jev finds likeliest for it, given the world outcome, what
   struck or touched it and when it got the breakthroughs. No luck per country (Libya does not turn blue by a
   draw); Jev's full odds are on the country's card.

## What the page shows

A chronicle, year by year, of the future dealt to the visitor: each thing with its Wikipedia article, its lead
sentence quoted, its places on the globe, and the chance Jev gave it. A catastrophe's reach is drawn as arcs from
where it starts to every country it struck or touched, with the Wikipedia row that ties them (a border, an
alliance, a trade partner, a supply). Pages list every technology, disease, war and tipping point with how often
it happens across the thousand futures, and each country with what ties it to the others.
