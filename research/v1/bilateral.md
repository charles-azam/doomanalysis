# Bilateral merchandise

[France and Algeria](https://doomanalysis.com/trade/?from=FRA&to=DZA) opens the 2024 provisional observation in both directions. The [CEPII BACI release](https://www.cepii.fr/CEPII/en/bdd_modele/bdd_modele_item.asp?id=37) is HS22 v202601, January 2026, under the [Etalab Open Licence 2.0](https://www.etalab.gouv.fr/wp-content/uploads/2018/11/open-licence.pdf). The release contains reconciled customs values. A partner can be a re-exporter. No quantity, company relationship or domestic production share follows from these amounts.

## Reproduce

Use the atlas refresh instructions in the README. The relevant importer is [trade.py](../../pipeline/doom_pipeline/trade.py). It pins the [HS22 archive](https://www.cepii.fr/DATA_DOWNLOAD/baci/data/BACI_HS22_V202601.zip) by SHA-256, converts thousands of current US dollars into whole dollars free on board, and adds each six-digit value once to the exporter, importer and chapter combination. Each partner file holds two views of the transactions. Read only the first area's file at `/flows/FRA.json` for this example. Adding the corresponding records from Algeria would count them twice.

For each direction, sum the available two-digit chapters for the selected partner. The seller's share divides this value by all the seller's recorded merchandise exports. The buyer's share divides it by all the buyer's recorded merchandise imports. On the example route, France exported US$5,172,582,608 to Algeria and Algeria exported US$6,918,102,957 to France. These totals stay fixed while searching or changing the product level.

Only 38 selected four-digit headings are available here. For example, HS 2709 accounts for US$2,696,937,925 of the US$6,191,162,712 in HS 27 from Algeria to France. Each four-digit value is already in its chapter. The importer keeps neither exhaustive heading coverage nor a general six-digit bilateral value series for this view. The [matched-route history](https://doomanalysis.com/trade-history/) uses tonnes for eight HS22 products. The [longer test](replacement.md) uses a separate HS12 sample. Codes and scopes can change between classifications. No historical series is spliced into this display.

## Coverage audit

Run `node --experimental-strip-types --test tests/bilateral.test.ts` from the root. The test visits every unordered pair and compares both sums with the two published partner ledgers. It also checks that selected headings together fit within each chapter on each route.

| 2024 records | Pairs |
| --- | ---: |
| Both directions | 12,660 |
| One direction only | 3,589 |
| Neither direction | 9,176 |
| All pairs among 226 areas | 25,425 |

A blank means no record in this release. Incomplete reporting is possible. The atlas matches 208 of 217 profiles by code. CHI, FRO, IMN, XKX, LIE, MCO, PRI, MAF and VIR have no separate match. The 18 remaining trade areas, including S19 (“Other Asia, nes”), can be compared without assigning them to national profiles.

## Links and downloads

With only `from` set, the initial partner has the largest sum of recorded exports and imports with that area. Explicit `from` and `to` select the pair. `hs=2709` opens one heading, `level=4` lists selected headings, and `q` filters that level. By default, rows missing in both directions are hidden. Search and `gaps=1` reveal absent records. CSV downloads contain the visible rows at one level in display order, with missing amounts left blank. Import HS codes as text to keep leading zeroes.
