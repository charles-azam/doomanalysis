# The years ahead · 12 December 2026

[Play](https://doomanalysis.com/century/?film=4&year=2031) · [Download the scripts and their provenance](https://doomanalysis.com/century.json) · [Authorship and prompts](prompts.md)

## Reading a film

Subtract one from the film number. Starting at the least significant bit, read these eight choices in order. Each chooses a complete history starting in 2027.

| Bit | Subject | Scope |
|---|---|---|
| 0 | Freight and oil | International |
| 1 | Machine intelligence | International |
| 2 | Harvests | International |
| 3 | Borders and refuge | International |
| 4 | Medicine | Domestic |
| 5 | Work & power | Domestic |
| 6 | Water & settlement | Domestic |
| 7 | Electricity | Domestic |

The [primary brief](brief.md) defines the eight fields in each row. The event ID uses the thread, choice and year. The previous row of that same arc in that thread and choice is its earlier chapter. Each international row also has one response at its destination. After all eight stories of a year, the [world desk](world.md) publishes one more. It joins two specific events already reached. The two choice bits select a version. The next two year fields after the publication year point to those exact events. Other subjects remain unchanged. The globe centres the highlighted route. It may show earlier sources of the world story.

A fresh deal picks a random byte. A shared URL preserves the number, year, topic and optional place. One choice replaces a subject from its first year and changes the front pages that use it. It cannot change other subjects. The two histories per subject produce 256 recombinations with shared scenes. They are editorial alternatives. This is a fixed collection of stories, with no economic solver, probabilities, general causal model or guaranteed consistency across unrelated authors. All films have survivors in 2100. Use the separate [extinction study](../README.md) for that question.

## Reproduction

Run these from the repository root with Node 24, after installing dependencies.

```sh
node --experimental-strip-types research/astra/edition-one/packet.ts | cmp - research/astra/edition-one/packet.json
node --experimental-strip-types research/astra/edition-one/check.ts
npm run check:century
node --experimental-strip-types --test tests/century.test.ts
npm run build
shasum -a 256 dist/century.json
```

The packet uses the frozen atlas vintage and pinned Wikipedia excerpts. The quotation check reads the local revision cache and requests a pinned revision if absent. The other steps work offline. In a newer atlas vintage, use this release’s Git revision for the packet comparison. Preserve the files and old numbered links if adding another edition. The separate issued judgment packet is outside this directory.

Edition one SHA-256 for the complete download is `b6c9667f81778ae76615160f9cece33fc0334ea918d387111ddaea6f72e8b619`. Individual source file hashes are embedded. The text files record each agent’s submitted work, with the disclosed continuity correction. Reproduce the playback from those files. Prompting a model again could change the words.

## Coverage per film

Every film spans 74 years with eight simultaneous topics and 39 continuing arcs. Every year has eight reports, four linked international responses and a world headline. No quiet years. The 217 locations all appear, with 24–26 appearing only once. The figures below count places mentioned in either location field. Country coverage is sparse and uneven, and follows the editorial assignment. No country trajectory is inferred from silence. An arc can end without a resolution.

| Years | Reports | Responses | World headlines | Distinct places, min–max |
|---|---:|---:|---:|---:|
| 2027–2029 | 24 | 12 | 3 | 36 |
| 2030–2039 | 80 | 40 | 10 | 92–96 |
| 2040–2049 | 80 | 40 | 10 | 94–96 |
| 2050–2059 | 80 | 40 | 10 | 91–95 |
| 2060–2069 | 80 | 40 | 10 | 86–89 |
| 2070–2079 | 80 | 40 | 10 | 87–90 |
| 2080–2089 | 80 | 40 | 10 | 86–89 |
| 2090–2099 | 80 | 40 | 10 | 81–88 |
| 2100 | 8 | 4 | 1 | 12 |
