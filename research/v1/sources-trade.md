# Merchandise trade, 2024

[CEPII BACI](https://www.cepii.fr/CEPII/en/bdd_modele/bdd_modele_item.asp?id=37), HS 2022 revision, version 202601. The [release notes](https://www.cepii.fr/DATA_DOWNLOAD/baci/doc/release_notes_202601.pdf) are dated 22 January 2026. Retrieved on 11 December 2026 under the [Etalab Open Licence 2.0](https://www.etalab.gouv.fr/wp-content/uploads/2018/11/open-licence.pdf). Credit CEPII BACI, include the release and year, and describe this as an aggregation. The original authors are Guillaume Gaulier and Soledad Zignago (CEPII Working Paper 2010-23).

## Interpretation

* **Statistical estimates.** CEPII reconciles reports from the two sides of each flow using UN Comtrade. It estimates and removes import freight and insurance costs and assigns weights based on the reliability of the reporting economies. The resulting merchandise flows on both sides use a free-on-board basis in current US dollars. [CEPII's methods and limitations](https://www.cepii.fr/DATA_DOWNLOAD/baci/doc/baci_webpage.html) explain why the latest year, 2024 in this release, may change substantially as missing reports arrive.
* **Coverage.** A row identifies the exporter, importer, product and year. Services, transfers, investment, domestic production and inventories are outside the dataset. The file has no separate re-export flag. We cannot isolate re-exports, identify the ultimate producer or trace a consignment through intermediaries. A shipment that crosses multiple borders can contribute to multiple flows. This is a measure of recorded trade value. Avoid interpreting it as domestic value added, physical supply or an import requirement.
* **Gaps.** A missing pair or product means no positive row in this snapshot. No zero is imputed. The codebook contains historical entities and unused codes. In 2024, 12 country codes and products 710820, 711890 and 999999 have no rows. The atlas publishes 226 active trading areas, including territories, and 96 active two-digit chapters. The area S19 retains BACI's name “Other Asia, nes”. The publisher describes this as a possible proxy for Taiwan, with exceptions. We do not map it to Taiwan. Trade coverage and the territory of a national statistics series may differ.
* **Units.** Use money for like-for-like addition across products. Quantities in tonnes are not converted to electricity, calories or any other physical units. A change in the dollar value of trade can reflect prices, volumes or exchange rates.
* **Concentration.** A supplier's share is its value of exports to this market in a given product divided by all recorded imports of that product into the market in the same year. A customer's share reverses the direction. Concentration alone cannot establish substitutability or predict a shortage. The leading partner is the highest value with a code-order tiebreaker.

## Reproduction

Run from the repository root with Python 3.13 and uv. The first run downloads the [HS22 archive](https://www.cepii.fr/DATA_DOWNLOAD/baci/data/BACI_HS22_V202601.zip). Subsequent runs reuse the cached archive. Choose a persistent cache directory to keep the raw data.

```sh
cd pipeline
uv run python -m doom_pipeline.trade --cache /private/tmp/doom-trade
uv run pytest -q tests/test_trade.py
```

The pinned SHA-256 is `376f9b4cda53710a580f347b9bae69c5fb16911d0ae19b50896c109bd5dfb1f7`. A changed archive fails verification. A fresh release requires an explicit review of its codebooks, units, dates and tests.

1. Read `BACI_HS22_Y2024_V202601.csv` and the matching country and product dictionaries. Repair double UTF-8 encoding of the four accented names in the supplied country file. Use only country codes that occur in flows to avoid obsolete names for duplicate ISO codes.
2. Keep six-digit product codes as strings, including leading zeroes. Multiply value in thousands of USD by 1,000. The release resolves to whole dollars with occasional floating-point residue. Reject any discrepancy greater than 0.0001 USD and sum integers. Reject unexpected years, unknown codes, domestic rows and non-positive amounts.
3. Aggregate by exporter, importer and the first two product digits. The 11,250,411 records produce 869,911 bilateral chapter flows. Sum each export once to get the world total of USD 22,944,492,970,774. The importer view counts the same flows and reconciles exactly.
4. Aggregate the same rows separately for 38 four-digit headings selected to explore food, energy, fertilisers, health, materials and technology. These examples are an editorial selection. They do not define a universal basket of necessities. The 135,818 flows total USD 7,125,908,366,841 and sit **inside** the chapter figures. Never add the panels together. Display labels abbreviate the [UN HS 2022 hierarchy](https://comtradeapi.un.org/files/v1/app/reference/H6.json). Use the codes to recover full scope, for example 1001 includes wheat and meslin.
5. The generated index `src/data/atlas/trade.json` holds complete chapter totals and a separate `essentials` panel for those headings. In each panel, country-side `total` and `partners` cover only that panel. Product tuples give the code, total value, leading partner and leading partner's value. Each `trade/<area>.json` holds partner lists keyed by product code and direction. Filter by code length before aggregation.

## Verification

The [bilateral explorer audit](bilateral.md) reconciles every pair with both partner ledgers, including reporting areas without atlas profiles, one-way records and missing flows.

The end-to-end fixture covers conversion, duplicates across product subheadings, direction, ties and overlapping levels. The release test checks both ends of all flows, partner and product totals, leaders, global totals, and that selected headings never exceed the parent chapter for any individual pair. Independent decimal sums on the original six-digit file reproduce the global total, France's USD 745,646,808,838 of imports, and Egypt's USD 5,203,513,316 of wheat and meslin imports, of which USD 3,057,344,485 came from Russia. These checks test the transformation of this release. They cannot establish completeness of the underlying declarations.
