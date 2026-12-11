# General government debt

[Eurostat, gov_10dd_edpt1](https://doi.org/10.2908/GOV_10DD_EDPT1), release 21 October 2026, accessed 11 December 2026. [Statistical definitions](https://ec.europa.eu/eurostat/cache/metadata/en/gov_10dd_esms.htm) · [Eurostat reuse conditions](https://ec.europa.eu/eurostat/help/copyright-notice). Doom Analysis selected and transformed the observations and calculated the conditional paths.

## Scope

The 27 current EU members have 832 annual end-of-year debt ratios for 1995–2025. Denmark starts in 2000. No EU or euro-area aggregate enters the comparison. The table covers the general government sector, including social security funds. Holdings within the sector are consolidated. The WDI central government debt indicator on country pages has a different perimeter and never enters this calculation.

| Field | Eurostat item | Sector | Unit |
| --- | --- | --- | --- |
| Debt / GDP | GD | S13 | PC_GDP |
| Consolidated gross debt | GD | S13 | MIO_NAC |
| Net lending (+) or borrowing (−) | B9 | S13 | MIO_NAC |
| Interest payable | D41PAY | S13 | MIO_NAC |
| Nominal GDP | B1GQ | S1 | MIO_NAC |

Amounts are in millions of national currency. Use within-country ratios for comparisons. The published debt ratio is rounded to one decimal. The largest difference from recomputing it from the separately rounded amounts is under 0.051 percentage point. Bulgaria lacks net lending in 1995–1996 and Poland lacks interest in 1995–1999. These cells remain empty. A Eurostat break flag on any input marks the country-year, here Italy in 2010.

## Accounting exercise

Starting from the published debt fraction d, let r be interest divided by opening debt, g the growth rate of nominal GDP and b the primary surplus divided by current GDP. The latter adds interest expense back to net lending. With zero stock-flow adjustments, next year's debt fraction is d × (1 + r) / (1 + g) − b. Setting it equal to d gives a stabilising primary surplus of d × (r − g) / (1 + g).

France starts at 115.7% in 2025. The calculations use r = 65,721 / 3,306,096.7, g = 2,991,056 / 2,935,236 − 1 and b = (−151,592 + 65,721) / 2,991,056. Repeating these fractions for ten years gives 145.5% in 2035. Replacing r by r + 0.01 throughout gives 158.8%. Rates shown in the interface are rounded after calculation.

The extra percentage point applies immediately to the entire stock. Real refinancing occurs over time. The exercise omits feedback to growth, borrowing costs and fiscal policy, as well as asset transactions, valuation and other stock-flow adjustments. If the next gross debt stock would be negative the path ends. Neither path estimates a probability or identifies a default threshold.

## Reproduce

From the repository root, use a persistent cache directory for the three JSON-stat downloads.

```sh
(cd pipeline && uv run python -m doom_pipeline.debt --cache /tmp/doom-debt)
node --experimental-strip-types --test tests/debt.test.ts
```

The loader reads the ratio, government amounts and GDP slices of the same annual release. It verifies the timestamp and SHA-256 of each sorted, compact JSON document. The live API can revise older observations. A changed response fails closed and needs a new review. To reconstruct this release after a revision, keep the original three cache files. The checked-in `src/data/atlas/debt.json` contains all selected inputs, query links and hashes. The CSV on `/debt/` carries the observed rows. The site recomputes each path from these inputs at build time.
