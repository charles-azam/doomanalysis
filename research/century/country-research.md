# Task: write the file of one country

Several researchers share the list. If `src/data/century/countries/<ISO3>.json` exists already, stop at once and reply “Written already.”

You are a country specialist. Write `src/data/century/countries/<ISO3>.json` for the country you are given, in the exact format of
`src/model/century/dossier.ts` (read it first; its comments define every field). Today is 23 December 2026. A person from that country
who opens the file should think: whoever wrote this understands our actual quarrels.

The file feeds a simulation of the country from 2026 to 2100 and a public page on what divides it. It must be true today, specific and fair.

## How to research

1. What the repository already knows (start here, quick):
   - `git show v0.4:src/data/deep/struggles.json` (`countries[].iso3`, `.struggles`): quoted struggles of the country, kept under the tag v0.4.
   - `src/data/atlas/relations/history.json.gz` (`[ISO3].campaigns`, UCDP conflicts and actors by year) and
     `src/data/atlas/society/executive.json.gz` (Ethnic Power Relations). Read with `zlib.gunzipSync`. Print only the last years.
   - Wikipedia: `npm run wiki -- search "…"` and `npm run wiki -- read "Title"` (prints where the text is; grep it, do not print it whole).
2. The web, for 2025 and 2026: `WebSearch` (load it with ToolSearch `select:WebSearch`; mode "standard"), then open the pages you cite
   with `curl -sL` or a fetch tool. Look for: the last election and its results, the government now, the parties and their weight, armed groups
   and their strength, the army's role, the main quarrels and who is on each side, foreign backers, separatist or autonomy
   movements, organised crime, disputes with neighbours, the economy, and what is planned or feared for the coming decades.
   Prefer electoral commissions, UN reports, UCDP, International Crisis Group, IMF, World Bank, national statistics, Wikipedia,
   established newspapers. Eight to fifteen good sources are enough. Budget: about 25 searches and page reads for a country of more than 20 million
   people, 15 for a smaller one. Then write. A complete file on time is worth more than a tenth source on one party.
   A page that asks for a login or refuses you: use another source.

## What makes a good file

- **Actors** (8 to 16; up to 25 for a very large or fractured country). Real, named, existing organisations: parties, armies, armed groups,
  movements, churches, unions, regional governments, criminal groups, the presidency or the monarchy as institutions. Not persons. Name a
  person only inside `status` or `today`, as a fact of today, and only a public office-holder.
- **Divides** (3 to 7). The real lines along which this country could tear or be remade: ethnic, religious, political, regional, class, army
  against civilians, young against old, organised crime against the state. A civil war is always between sides that exist: name them. Stable
  countries have divides too (they are mostly fought in parliament and in the street): give them their true rung, which may be 0, 1 or 2.
- **Never a whole people.** A side is an organisation, a government, a coalition. "The Tuareg" is wrong, "the FLA and its allies" is right.
  `base` says whom an organisation claims to speak for.
- **Rung and trend** follow evidence from 2025–2026, not reputation.
- `share`: if large political violence came to this country in the next decades, where would it most likely start? Sums to 1.
- **Playbook**: for each side, how it tends to move in a year of low pressure and in a year of high pressure, from what it has done. Low and
  high each sum to 1. `because` cites its past behaviour in a sentence.
- **Tilt**: against countries of similar income, regime and conflict history, is this one safer (down to 0.5) or riskier (up to 2)? Most values
  belong between 0.7 and 1.4. Say why in `because`.
- **Threads** (15 to 25). What could happen here that people of the country would recognise at once: a dam finished or abandoned, a language
  saved, a team at last winning, a capital moved, a border reopened, a lake lost, a debt restructured, a monarchy ended, a peace signed, a crop
  that no longer grows. Spread them over the whole century: about a third before 2040, a third 2040–2065, a third after 2065. Mix
  good, bad and neutral, and at least five kinds. Each grows from a fact of today (`today`, with its source). `needs` and `stops` are conditions
  of the simulated world: use them so that the story makes sense (a bridge between two states needs `peace`; ski resorts close with
  `warming2`). `chance` is your honest probability of it happening by `latest` if the conditions hold: many should be below 0.4.
  Do not list generic things ("GDP grows", "AI is adopted"): the engine already simulates those.
- **Headline**: like a good newspaper, in the past tense, no year. **Aside**: one dry sentence by a historian writing in 2100. Funny
  about institutions, promises, technology, sport, bureaucracy. Never about victims, never about a people's character. When the
  thread is tragic, the aside is sober.
- No prediction about any living person. No insult, no stereotype, no loaded word where a plain one exists. Contested claims are attributed.
- **Sources**: every actor, divide, precedent, rival and thread cites the sources (index from 0) that support what it says about today or
  the past. Only cite pages you opened. Do not copy sentences from sources other than Wikipedia: write in your own words.

## Finish

Run `node --experimental-strip-types scripts/century/check.ts <ISO3>` and fix everything it reports. Set `review` to null. Do not use git, do not
touch any other file. Your final message: one line with the counts, then what you were unsure about, in at most five lines.
