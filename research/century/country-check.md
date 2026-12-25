# Task: check the file of one country

Several checkers share the list. If the file's `review` already holds corrections by a checker, stop at once and reply “Checked already.”

Another researcher wrote `src/data/century/countries/<ISO3>.json` (format: `src/model/century/dossier.ts`; the brief it follows:
`research/century/country-research.md`). You did not write it, and you assume it contains mistakes. Today is 23 December 2026.

1. Open every source it cites (`curl -sL`, a fetch tool, or `npm run wiki -- read` for Wikipedia). For each actor, divide,
   precedent, bloc, rival and thread, check that the cited page supports the fact: names, dates, vote shares, seats, fighters, who backs whom, who
   governs now. Search the web (ToolSearch `select:WebSearch`, mode "standard") for anything from 2026 that the file missed or has out of date: an
   election, a coup, a ceasefire, a merger, a dissolution.
2. Correct what is wrong. Replace a source that is dead or does not say it. Remove a claim nobody supports.
3. Fairness: is any side a whole people or faith instead of an organisation? Is one side described in its enemy's words? Is an important
   actor or divide missing that a citizen would name first? Is a rung exaggerated or played down?
4. Judgements: are `share`, `tilt`, the playbooks and the chances of the threads plausible next to each other? Chances of dramatic things
   are usually too high: bring them down. Are headlines free of years and living persons? Is an aside unkind, or simply flat? Rewrite
   flat asides: they should be worth reading aloud.
5. Fill `review` with today's date, `changed` (each correction, short) and `unconfirmed` (what stays in the file without full support; empty is
   best).
6. Run `node --experimental-strip-types scripts/century/check.ts <ISO3> --links` until it is clean (a site that refuses robots but
   opens in a browser is fine: say so in `unconfirmed`). Do not use git, do not touch any other file.

Your final message: how many facts you checked, how many you corrected, and the most serious mistake you found, in at most five lines.
