# Independent audit of physical balances, trade and country features

11 December 2026. A second reader inspected the source files in the release caches, recomputed selected rows without the production aggregation code and checked the delivered JSON. This checks transcription and interpretation. It cannot certify the underlying measurements.

## Trade

The BACI archive hash matched the [trade register](../sources-trade.md). A separate read of the 2024 HS22 CSV retained the reporting codes and leading zeros, used decimal arithmetic to convert thousand-dollar records to dollars and agreed with the atlas for the following checks.

| Reporting area and scope | Computation | Result |
|---|---|---|
| Egypt, HS 1001 imports | Russia USD 3,057,344,485 ÷ all suppliers USD 5,203,513,316 | 58.8% |
| France, HS 1001 exports | Sum all destinations | USD 4,209,790,718 |
| Bangladesh, HS 61 and 62 exports | USD 50,858,813,392 ÷ USD 58,762,121,141 merchandise | 86.6% |
| Nigeria, HS 2709 exports | USD 40,621,660,766 ÷ USD 63,699,820,016 merchandise | 63.8% |

For each of 226 reporting areas, partners and chapters reconcile on both sides. All 53,026 product-by-direction summaries, including the selected four-digit subsets, agree with their bilateral detail and identify a maximum-value partner. Global imports and exports separately sum to USD 22,944,492,970,774. These are reconciled views of one set of flows.

The area lists differ. Nine WDI economies lack separate BACI panels in this build. Eighteen BACI areas lie outside the WDI directory. Do not equate an omitted panel with zero trade. Retain the reporting label for code S19, Other Asia, nes. A customs area may differ from the territory used in WDI. Never add dollars to tonnes or infer physical exposure from reported partner shares.

## Physical balances and local features

- Egypt, FAO 2024 wheat and products, thousand tonnes. Production 9,437 plus imports 13,430 less exports 1,749 less inventory growth 2,547 equals domestic supply 18,571. Net imports 11,681 divided by 18,571 gives 62.9%. FAO flags the four inputs as imputed and supply as estimated. This covers wheat products and differs in scope and units from HS 1001.
- France, Ember 2025. Generation 574.372 TWh plus net imports −93.8 TWh equals demand 480.572 TWh. Nuclear 392.048 TWh equals 68.3% of generation. France, FAO 2024 nitrogen. Estimated imports 1,897,959 t less estimated exports 246,219 t equals 1,651,740 t net. The denominator is reported agricultural use of 1,887,009 t. Other uses and stocks preclude interpreting that ratio as a fraction of farms dependent on imports.
- France had negative WDI net lending in each reported year from 2015 through 2024. The local feature counts exactly ten consecutive years in the fiscal series. Its measure is a flow relative to GDP. It is separate from the debt stock.
- Egypt and Nigeria. EIA production, consumption and dry gas flows matched the raw BCM and TJ rows. EIA petroleum output is in thousands of barrels per day. Nigeria’s 2025 total liquids row is 1,675.0895 in that unit.
- Across the files, 9,416 complete food identities were within the tolerance for independently rounded thousand-tonne components. Of these, 3,029 had nonzero residuals and 21 differed by two thousand tonnes. A further 205 electricity identities agreed within 0.002 TWh.
- 903 same-year, same-indicator freshwater readings matched the independent bulk WDI export within one part per million. Eight sector breakdowns carry published shares that fail to sum to 100% within 0.1 points. The existing flags are necessary. North Macedonia's three 2022 shares sum to just 21.9%. Do not scale these to 100% or treat them as complete.
- The initial 13,262 net shares all agreed with their stored numerators. One preparation issue emerged when recomputing from original imports and exports. Rounding net gas imports to six decimals before division produced 100.0081% for Haiti despite imports and consumption both equalling 0.0026617836 billion m³ and exports being zero. The importer owner corrected this. A second check confirmed that Haiti’s displayed share is now 100%.
- Physical coverage exceeds the WDI directory by 13 areas, including Taiwan. Country comparisons restricted to the WDI directory should not be described as exhaustive. For aggregate totals use each provider's published world figures.
