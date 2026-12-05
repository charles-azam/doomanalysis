# Research one chain for Doom Analysis (v0.4)

doomanalysis.com estimates the chance of doom, collapse, decline, stagnation, a better life and abundance by 2100.
From v0.4 it has two sources only: **sentences quoted from English Wikipedia**, and a decision model (Jev) that
reads those sentences and answers narrow questions. You produce the first: the **chain** file of one domain.
The site draws the chain as a schema, ranks its nodes, and shows who holds what on a globe.

## The standard

- **Rank, do not pick.** The owner rejected an earlier page that showed copper only because he had mentioned copper:
  "maybe there are things that are way more important on the entire supply chain". Walk the whole chain, from the
  finished thing down to machines, plants, mines and energy, and collect the same kind of figure for every node, so
  that code can rank them. Expect the weakest node to be somewhere you did not first look.
- **Think like a physicist** (the owner reads Jean-Marc Jancovici): orders of magnitude, stocks and flows, physical
  units, who holds what share of the world. Money figures only when no physical figure exists.
- **Every figure is a quote.** One sentence, or one table row, copied word for word from the cached text of a
  Wikipedia article. Never a figure from memory, never from another website. If Wikipedia does not give a figure
  that matters, write one line under the node's `missing` and move on; do not estimate it.
- **Arithmetic is a formula** on quoted figures, evaluated by code. You never type a computed number.
- Prefer the most recent figure, world totals, and shares by country. Record the year the figure is for.
- No prose. Names and `what` lines are short and plain, with no words of judgement ("critical", "crucial", "key").

## Tools

Run these from the root of the repository.

- Find articles: `node --experimental-strip-types scripts/wiki.ts search "copper production by country"`
- Read one: `node --experimental-strip-types scripts/wiki.ts read "Lists of countries by mineral production"`
  It prints the article's exact title, its revision id, its date and the path of a plain-text file. Read that file
  with your file tools (Grep it for numbers, Read the lines around a hit). In the file a table row is one line with
  its cells joined by ` | `, and the table's header row is the line or two above its first data row.
- Check your work: `node --experimental-strip-types scripts/check-chain.ts src/data/chains/<id>.json`
  It verifies every quote word for word at its revision, every formula, every country code and the shape of the
  graph, then prints the nodes from weakest to strongest. You are done only when it prints `0 problems`.

Requests to Wikipedia are queued one at a time across all agents; a call can take a little while. Do not call
Wikipedia any other way, and do not use web search or any other source.

## The file

Write `src/data/chains/<id>.json`:

```json
{
  "id": "materials",
  "kind": "enabler",
  "top": "economy",
  "scenario": [{ "id": "robots", "label": "One billion humanoid robots", "value": 1000000000, "unit": "robots" }],
  "nodes": [
    { "id": "economy", "name": "Materials for the economy", "what": "What industry and farming are made of.",
      "needs": ["copper"], "holders": [], "measures": [], "missing": [] },
    { "id": "copper", "name": "Copper", "what": "The metal of wires, motors and grids.", "needs": [],
      "holderLabel": "world mine production, 2022–24",
      "holders": [{ "place": "CHL", "share": "copper_mine_chile / copper_mine_world", "factId": "copper_mine_chile" }],
      "measures": [{ "kind": "years", "label": "Reserves at today's mine production",
                     "formula": "copper_reserves_world / copper_mine_world" }],
      "missing": ["Copper in one humanoid robot"] }
  ],
  "facts": [
    { "id": "copper_mine_world", "label": "World copper mine production", "value": 23000000, "unit": "t a year",
      "year": 2024, "written": "23,000,000",
      "quote": "World | 70,769,394 | 23,000,000 | 27,000,000 | 20,769,394 | 980,000,000",
      "header": "Total | Mine | Refinery | Smelter",
      "source": { "article": "Lists of countries by mineral production", "revision": 1385439452, "date": "2026-11-13" } }
  ]
}
```

- **`kind`** is given in your brief: `enabler` (a supply chain) or `cause` (the ways something hurts people).
- **`nodes`**: 10 to 18. `top` is the finished thing (enabler) or the harm (cause). `needs` lists the nodes a node
  cannot do without (enabler) or comes from (cause). Go at least three levels down. Every node hangs under the top.
- **`holders`**: who makes or holds the node, largest first, the top three to six. `place` is an ISO 3166-1 alpha-3
  country code (Taiwan is `TWN`). Add `"who": "ASML"` when the holder is a company; `place` is then its home country.
  `share` is a formula for a share of the world between 0 and 1, or a plain number such as `"0.9"` when the quote
  states the share itself, or `null` when Wikipedia names the holder without a share. `factId` is the quote naming
  that holder. **Give holders by country wherever Wikipedia has a table: the site draws them on a globe.**
- **`measures`**: computed figures, each a `formula` on fact ids, scenario ids and plain numbers with `+ - * / ( )`.
  Mind the units: convert inside the formula (`* 1000`, `/ 8760`) and say the result's meaning in `label`.
  - enabler kinds: `need` (demand ÷ supply; 1 means all of today's supply), `years` (a stock ÷ a yearly flow, such
    as reserves ÷ production, or a lead time), `growth` (a yearly rate, 0.07 is 7% a year).
  - cause kinds: `exposure` (a share of humanity killed or hit, between 0 and 1: people ÷ world population at the
    time), `frequency` (events per century), plus `years` and `growth`.
- **`scenario`**: only a target being tested ("one billion robots", "every person"), never a property of the world.
  A property of the world is a fact or it is `missing`.
- **`facts`**: 30 to 50. `quote` is one sentence or one table row, at most 700 characters, exactly as in the cached
  file. `written` is the figure exactly as the quote writes it and must appear in the quote. `value` is that figure
  as a number in `unit` (write 22.8 million tonnes as 22800000 with unit "t", or 22.8 with unit "Mt"). `header` is
  for table rows: the header line, word for word. `source` is the title, revision and date printed by `read`.
  Hang each figure on the node it describes, as a holder or in a measure. Facts that hang on no node are allowed
  when a forecaster would need them (base rates, dates, trends).

## The scales the site uses

Danger scale, by the share of humanity that dies or lastingly loses decent living conditions before 2100:
1 under 1% (COVID-19) · 2 1–10% (World War II, about 3%) · 3 10–50% (the Black Death in Europe) ·
4 over half, recovery possible · 5 doom (extinction, or no recovery within a century).
An `exposure` measure is what lets the site place a node on this scale.

## Steps

1. Before reading anything, write down the chain top-down: what does the top need, and what do those need?
   Then ask what a specialist of this field would name as its tightest point, and make sure it is in.
2. For each node find the articles that hold its figures: the article on the thing, on its industry, the
   "List of countries by … production" tables, the companies that make it, the events that hit it.
3. Record holders, then measures, then the facts a forecaster needs for the questions in your brief.
4. Run the checker until `0 problems`. Read the ranking it prints. If the weakest node surprises you, check its
   figures again (same thing, same unit, same year, world against world). If it still holds, keep it.

Finish with a report of at most ten lines: the nodes from weakest to strongest with their figures, the figures that
mattered and that Wikipedia does not give, and anything you were unsure about.
