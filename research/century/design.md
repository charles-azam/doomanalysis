# The century engine

Design, 22 December 2026. The product is a history of the 21st century written in 2100, whose footnotes lead to today's data.
It replaced the forecast made from Wikipedia and Jev, which is under the tag v0.4.

## Idea

Events are not drawn from a list. Each country has actors (parties, armies, movements, armed groups, institutions), and
divides between them. Pressure on a divide rises and falls with the economy, prices, power sharing, neighbours and
climate. Actors bargain, protest, repress, split, find a backer or fight. An event is what the record of that says.

## Who decides what

| Part | Method | Decides |
|---|---|---|
| Rates | Models fitted on country-years since 1950 (UCDP, V-Dem, World Bank, Penn, UN) | How often something happens, and to which kind of country |
| Accounts | Arithmetic: people by age, energy, emissions, grain, money, building time | What is possible |
| Country files | Research by Claude, checked by a second agent, sourced | Who acts, over what, with whose help, and how each side tends to move |
| Judgement | Several separate Claude readings and as many published panels of forecasters, kept with their reasons | Only what history cannot measure: AI, nuclear use, engineered pandemics |

History sets totals; country files share them out. A country file leans a country's own chance by a factor of 0.5 to 2. The heat of its quarrels moves it by 0.6 to 1.8 more, a shock by up to 1.8,
and the world total is put back to the fitted rate.

## Rules of the simulation

- One step a year. 1950–2025 is data. Tests start in 1980, 1985 and every fifth year to 2010 with what was known then. Futures run 2026–2100.
- Every random draw is a hash of (seed, process, place, year). Removing one event leaves every other draw as it was, so two
  runs differ only by consequences. That is what makes "without this event" an honest comparison.
- Country files are written with hindsight, so tests on the past never use them. The test of "who fights" uses the Ethnic
  Power Relations groups as they stood at the start year.
- Living well: the share of a country's people above the same fixed floors in health, safety, material comfort and
  environment. When only the four shares are known, the share above all four lies between 1 minus the sum of the gaps
  and the smallest share. Both ends are kept.
- Doom, collapse and abundance follow [doom.md](https://github.com/charles-azam/doomanalysis/blob/v0.4/research/forecasting/doom.md) and [prosperity.md](https://github.com/charles-azam/doomanalysis/blob/v0.4/research/forecasting/prosperity.md), under the tag v0.4.

## Presentation

1. The book: chapters by decade, told in 2100. Every sentence that states an event carries a footnote to the record
   (what led to it, in this future) and to today's evidence (a page of World, Industries, Planet or Societies, or a source).
2. Your life: a country and a birth year, followed through the same future.
3. The hinges: over 10,000 runs, the moments whose removal changes the century most. Remove one, and two globes part.
4. Guess 2000: a game first, five countries to name on the last day of 2000, then the engine started in 2000 beside what happened.

Voice: a dry historian. Funny about institutions, technology and predictions. Never about victims.
