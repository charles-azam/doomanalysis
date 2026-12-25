# Fitted rates, scored on years they never saw

Written by `scripts/century/fit.py`. One year ahead. AUC: 0.5 is a coin, 1 is perfect. Log loss: lower is better.

| Rate | Fitted up to | Scored on | Happened | Expected | AUC logistic | AUC trees | Log loss logistic | Log loss trees | Log loss, one rate for all |
|---|---|---|---|---|---|---|---|---|---|
| an internal conflict starts (25 battle deaths) | 1980 | 1980–2000 | 91 | 77.9 | 0.778 | 0.754 | 0.1373 | 0.1438 | 0.1553 |
| an internal conflict starts (25 battle deaths) | 1990 | 1990–2010 | 90 | 92.5 | 0.84 | 0.84 | 0.1164 | 0.1279 | 0.1419 |
| an internal conflict starts (25 battle deaths) | 2000 | 2000–2025 | 94 | 95.6 | 0.897 | 0.893 | 0.0892 | 0.0906 | 0.1211 |
| of those that start, it is a war at once (1,000) | 1980 | 1980–2000 | 9 | 16.2 | 0.5 | 0.5 | 0.3471 | 0.3502 | 0.3789 |
| of those that start, it is a war at once (1,000) | 1990 | 1990–2010 | 10 | 7.6 | 0.5 | 0.5 | 0.3531 | 0.3607 | 0.3645 |
| of those that start, it is a war at once (1,000) | 2000 | 2000–2025 | 6 | 8.4 | 0.5 | 0.5 | 0.2416 | 0.2599 | 0.2816 |
| a conflict becomes a war | 1980 | 1980–2000 | 53 | 40.3 | 0.654 | 0.519 | 0.3769 | 0.4114 | 0.4136 |
| a conflict becomes a war | 1990 | 1990–2010 | 42 | 76.9 | 0.738 | 0.607 | 0.3406 | 0.3671 | 0.3388 |
| a conflict becomes a war | 2000 | 2000–2025 | 42 | 71.8 | 0.771 | 0.668 | 0.2618 | 0.2871 | 0.2835 |
| a conflict falls quiet | 1980 | 1980–2000 | 85 | 43.4 | 0.749 | 0.689 | 0.5007 | 0.5025 | 0.5189 |
| a conflict falls quiet | 1990 | 1990–2010 | 94 | 53.1 | 0.754 | 0.613 | 0.521 | 0.5749 | 0.5593 |
| a conflict falls quiet | 2000 | 2000–2025 | 84 | 90.3 | 0.794 | 0.743 | 0.3648 | 0.4087 | 0.4466 |
| a war cools to a conflict | 1980 | 1980–2000 | 52 | 27.6 | 0.584 | 0.512 | 0.6052 | 0.6351 | 0.6109 |
| a war cools to a conflict | 1990 | 1990–2010 | 51 | 45.3 | 0.671 | 0.516 | 0.5845 | 0.6378 | 0.6812 |
| a war cools to a conflict | 2000 | 2000–2025 | 42 | 46.3 | 0.734 | 0.728 | 0.5047 | 0.504 | 0.5712 |
| a war stops at once | 1980 | 1980–2000 | 9 | 23.3 | 0.725 | 0.666 | 0.2005 | 0.2124 | 0.251 |
| a war stops at once | 1990 | 1990–2010 | 11 | 6.6 | 0.692 | 0.554 | 0.2418 | 0.2641 | 0.2509 |
| a war stops at once | 2000 | 2000–2025 | 6 | 6.0 | 0.878 | 0.79 | 0.1242 | 0.1508 | 0.1768 |
| a further conflict begins in a country that already fights | 1980 | 1980–2000 | 38 | 26.1 | 0.713 | 0.686 | 0.2497 | 0.2835 | 0.2677 |
| a further conflict begins in a country that already fights | 1990 | 1990–2010 | 33 | 27.9 | 0.671 | 0.666 | 0.2484 | 0.258 | 0.2631 |
| a further conflict begins in a country that already fights | 2000 | 2000–2025 | 66 | 66.6 | 0.539 | 0.528 | 0.3537 | 0.3867 | 0.3595 |
| one of several conflicts in a country falls quiet | 1980 | 1980–2000 | 40 | 20.9 | 0.558 | 0.5 | 0.738 | 0.7269 | 0.7269 |
| one of several conflicts in a country falls quiet | 1990 | 1990–2010 | 39 | 21.7 | 0.673 | 0.569 | 0.7297 | 0.7616 | 0.7522 |
| one of several conflicts in a country falls quiet | 2000 | 2000–2025 | 54 | 90.3 | 0.646 | 0.427 | 0.6152 | 0.6957 | 0.5783 |
| a coup is tried | 1980 | 1980–2000 | 117 | 123.8 | 0.798 | 0.757 | 0.1365 | 0.1454 | 0.168 |
| a coup is tried | 1990 | 1990–2010 | 76 | 81.8 | 0.84 | 0.828 | 0.0894 | 0.0923 | 0.1244 |
| a coup is tried | 2000 | 2000–2025 | 57 | 63.4 | 0.847 | 0.854 | 0.0589 | 0.0603 | 0.093 |
| a coup that is tried succeeds | 1980 | 1980–2000 | 49 | 68.8 | 0.631 | 0.523 | 0.7354 | 0.8408 | 0.736 |
| a coup that is tried succeeds | 1990 | 1990–2010 | 34 | 41.5 | 0.557 | 0.593 | 0.7057 | 0.6974 | 0.7082 |
| a coup that is tried succeeds | 2000 | 2000–2025 | 33 | 29.6 | 0.418 | 0.514 | 0.6911 | 0.765 | 0.6855 |
| a famine begins (100,000 deaths) | 1980 | 1980–2000 | 7 | 7.7 | 0.964 | | 0.0101 | | 0.0138 |
| a famine begins (100,000 deaths) | 1990 | 1990–2010 | 5 | 6.6 | 0.950 | | 0.0077 | | 0.0105 |
| a famine begins (100,000 deaths) | 2000 | 2000–2023 | 9 | 5.1 | 0.969 | | 0.0110 | | 0.0153 |

## The slope of the rate of new conflicts

Fitted up to each start and scored on the five years after it, so that every year counts once. The sum of the log loss: lower is better. The slope that would have suited those years best is known only afterwards.

| Fitted up to | Happened | Plain | One lasting slope | A slope that follows time | Its value | Would have suited best |
|---|---|---|---|---|---|---|
| 1980 | 15 | 65.7 | 66.3 | 66.0 | 1.04 | 0.73 |
| 1985 | 23 | 93.1 | 93.7 | 93.2 | 1.01 | 0.72 |
| 1990 | 27 | 95.2 | 95.2 | 95.4 | 0.88 | 1.00 |
| 1995 | 26 | 90.6 | 90.4 | 90.6 | 0.99 | 1.10 |
| 2000 | 20 | 76.9 | 76.9 | 76.9 | 1.06 | 1.08 |
| 2005 | 17 | 60.3 | 59.9 | 59.8 | 1.06 | 1.42 |
| 2010 | 22 | 78.4 | 78.3 | 78.3 | 1.12 | 1.10 |
| 2015 | 23 | 63.3 | 62.6 | 61.3 | 1.14 | 1.77 |
| 2020 | 12 | 40.3 | 40.0 | 38.9 | 1.24 | 1.45 |
| All | | 663.7 | 663.4 | 660.3 | | |

## A country’s own way

Fitted up to each start and scored on every year after it. The sum of the log loss: lower is better. A country’s own way is its cases against those the rule expected of it before the start, both with 2 more. Only the coups use it.

| Rate | | 1980 | 1985 | 1990 | 1995 | 2000 | 2005 | 2010 |
|---|---|---|---|---|---|---|---|---|
| an internal conflict starts (25 battle deaths) | the rule | 680.4 | 619.2 | 517.9 | 419.7 | 322.8 | 243.3 | 180.8 |
| | with the country’s own way | 685.6 | 625.9 | 521.2 | 414.6 | 322.8 | 243.7 | 180.4 |
| a conflict becomes a war | the rule | 287.2 | 253.2 | 222.9 | 169.7 | 137.4 | 108.8 | 78.4 |
| | with the country’s own way | 288.2 | 255.4 | 226.5 | 170.9 | 139.5 | 109.3 | 78.4 |
| a conflict falls quiet | the rule | 416.8 | 376.4 | 334.8 | 242.2 | 191.5 | 160.9 | 125.9 |
| | with the country’s own way | 414.6 | 377.5 | 337.1 | 246.0 | 196.3 | 165.6 | 130.3 |
| a coup is tried | the rule | 694.4 | 581.2 | 462.4 | 349.6 | 258.3 | 210.5 | 160.1 |
| | with the country’s own way | 686.3 | 578.1 | 458.4 | 347.8 | 253.9 | 206.7 | 157.7 |

## Conflicts that become wars, by country

The years from 2006 on, for countries with eight years or more in which a small conflict was going on. The rule fitted up to 2005 never saw these years; today’s has seen them all.

| Country | Years of small conflict | Became a war | Expected by the rule of 2005 | By today’s | Chance of none by today’s |
|---|---|---|---|---|---|
| IND | 19 | 0 | 3.5 | 2.3 | 8% |
| UGA | 13 | 0 | 1.6 | 1.3 | 25% |
| RUS | 18 | 0 | 1.9 | 1.2 | 26% |
| COL | 19 | 0 | 1.7 | 1.1 | 33% |
| TUR | 18 | 1 | 3.3 | 2.1 | 10% |
| CMR | 10 | 0 | 1.2 | 0.9 | 39% |
| IRQ | 10 | 1 | 2.6 | 1.8 | 13% |
| BDI | 11 | 0 | 1.0 | 0.8 | 43% |
| NER | 12 | 0 | 1.1 | 0.8 | 46% |
| CAF | 16 | 0 | 1.0 | 0.7 | 47% |
| RWA | 9 | 0 | 0.9 | 0.7 | 47% |
| EGY | 9 | 0 | 1.0 | 0.7 | 48% |
| PHL | 19 | 1 | 2.8 | 1.7 | 17% |
| MOZ | 10 | 0 | 0.9 | 0.7 | 50% |
| DZA | 15 | 0 | 1.1 | 0.7 | 51% |
| SSD | 10 | 1 | 1.9 | 1.5 | 18% |
| THA | 20 | 0 | 0.7 | 0.4 | 64% |
| IRN | 15 | 0 | 0.5 | 0.4 | 68% |
| KEN | 10 | 0 | 0.3 | 0.2 | 80% |
| AGO | 8 | 0 | 0.2 | 0.2 | 86% |
| IDN | 8 | 0 | 0.2 | 0.1 | 87% |
| TCD | 13 | 1 | 1.4 | 1.1 | 29% |
| COD | 15 | 3 | 3.8 | 2.9 | 4% |
| MMR | 17 | 1 | 1.5 | 0.9 | 40% |
| MLI | 15 | 2 | 2.1 | 1.6 | 16% |
| ETH | 13 | 1 | 0.6 | 0.4 | 67% |
| PAK | 10 | 2 | 2.0 | 1.4 | 22% |
| SDN | 11 | 4 | 2.2 | 1.7 | 14% |
| All countries, those with fewer years too | 442 | 33 | 51.1 | 36.9 | |

## What development brings to one country

The slope of new conflicts on the logarithm of income, with population and one level for every five years. Standard errors allow for years of one country that go together.

| Income taken as | Slope | Standard error |
|---|---|---|
| it is | -0.68 | 0.09 |
| the country’s mean over all years | -0.75 | 0.10 |
| the distance from that mean | -0.26 | 0.15 |

How likely each share of the difference between rich and poor countries is to come to one country that develops, with all inputs of the rate. Every share is as likely before the record speaks.

| Rate | Fitted up to | 0.0 | 0.1 | 0.2 | 0.3 | 0.4 | 0.5 | 0.6 | 0.7 | 0.8 | 0.9 | 1.0 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| an internal conflict starts (25 battle deaths) | 1980 | 13% | 12% | 11% | 10% | 10% | 9% | 8% | 8% | 7% | 6% | 6% |
| an internal conflict starts (25 battle deaths) | 1990 | 13% | 13% | 12% | 11% | 10% | 9% | 8% | 7% | 6% | 5% | 4% |
| an internal conflict starts (25 battle deaths) | 2000 | 9% | 10% | 10% | 10% | 10% | 10% | 10% | 9% | 8% | 7% | 7% |
| an internal conflict starts (25 battle deaths) | 2025 | 5% | 7% | 8% | 9% | 10% | 11% | 11% | 11% | 10% | 9% | 8% |
| a conflict becomes a war | 1980 | 9% | 9% | 9% | 9% | 9% | 9% | 9% | 9% | 9% | 9% | 9% |
| a conflict becomes a war | 1990 | 12% | 11% | 11% | 10% | 10% | 9% | 9% | 8% | 8% | 7% | 7% |
| a conflict becomes a war | 2000 | 10% | 10% | 9% | 9% | 9% | 9% | 9% | 9% | 9% | 9% | 9% |
| a conflict becomes a war | 2025 | 11% | 11% | 10% | 10% | 9% | 9% | 9% | 8% | 8% | 8% | 7% |
| a coup is tried | 1980 | 8% | 9% | 10% | 10% | 10% | 10% | 10% | 9% | 9% | 8% | 7% |
| a coup is tried | 1990 | 6% | 7% | 9% | 10% | 11% | 11% | 11% | 10% | 9% | 8% | 7% |
| a coup is tried | 2000 | 6% | 8% | 10% | 12% | 13% | 13% | 12% | 10% | 7% | 5% | 4% |
| a coup is tried | 2025 | 1% | 2% | 5% | 10% | 15% | 18% | 18% | 14% | 9% | 5% | 2% |
