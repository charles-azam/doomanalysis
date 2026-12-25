# Task: write how the century tells what belongs to no single country

Read `research/century/telling.md` first: the voice and rules 1 to 5 and 8 hold here too. The engine decides, you describe.

1. `src/data/century/telling/general.json`: type `General` in `src/model/century/local.ts`. For each occasion of `generalGaps`, a list of versions to choose
   from: twelve or more for what a reader meets in most futures (`lead …`, `toll`, `ended`, `plague …`, `desks`, `robots`), six for the rest, four at the least.
   A book uses each version once. Futures fall into six wording classes (`wordingOf` in `src/model/century/offices.ts`), and a book takes the versions of its own class first, so an occasion needs six versions
   at least before two books of different classes stop sharing it, and twelve before two of one class do. The site deals six futures in a row in six classes. Read `src/model/century/teller.ts` to see where each occasion stands and how it is joined.
   The gaps in braces are filled by the program: `{place}`, `{a}` and `{b}` arrive as in the middle of a sentence (“the United States”), `{span}` as “the next year”,
   `{dead}` as “352 million”, `{one}` as “one person in twenty-four”, `{worst}` as “India and China”, `{then}` as the year of what is remembered, `{over}` as “who would govern the
   coca country of Catatumbo”. `{over}` may hold a comma, so a version that does not end its sentence on it is passed over for such a war.
   - A history tells about six events (`usual`, `atMost` in `src/model/century/plan.ts`): what the line under the title names, every catastrophe of a hundred million dead, the three deadliest events, the first nuclear weapon,
     up to three things that happened in the country of its office, one good thing, and then the weightiest of the rest. Beside the three deadliest no more than two are famines, two wars between states and two epidemics. Weight is the dead as a share of their people, more next door to the
     office, and less for what is like the events already chosen. The nuclear weapons of one war stand in one passage, which tells the opening of the war once. In the year in which one person in twenty died, and in the three after it, nothing small is told.
     The passage on the event of the title is the longest: its cause (`why-fight.ts` for a war between states, `led`), a scene (`… seen`), how it ended, and what the record says that it led to (`came`, `came too`, `over …`, `still …`).
     The office sees four of the events at most. In its other decades it goes on with its own story.
     The rest stands in a list (`src/model/century/rest.ts`): the ten heaviest lines, each a country and a kind with its years and its dead, and one count of all the others. A disaster is named by where it began, and then by where its dead were.
     An invention or a date stands only in a decade that has nothing else, and each sentence about one belongs to one office (`dealtTo`), so that a reader who goes from office to office meets it once.
     A war between states is told and listed with its reason, one sentence of `why-fight.ts` with the event it rests on. One for which the record holds none stands in the list. `why nobody knows` serves the few that killed a million.
     A government that an army brought is remembered: the next passage on that country within fifteen years says so (`installed` in `src/model/century/teller.ts`).
   - `rivals.<country>.bombs` in a country file are whole accounts of how a few nuclear weapons were used between the two: `from` a peace or a war, `sizes` that it fits (small under 160,000 dead, some under 780,000, many above),
     and `text`, two paragraphs. The first names a place that belongs to the pair and ends on {dead}, without a word after it. The second has one consequence that belongs there and what each government said, and no gaps. The number of the
     future chooses among those that fit, and none comes twice in a book. A pair without one is told from `nuclear …`. A pair that fights in many futures needs eight or ten.
     `calm` stands on one that says that nothing was wrong between the two: it is not told where the weapon came out of a crisis.
   - `plague …`, `made …`, `nuclear …`, `escape …`, `hunger …`, `… hundred`, `… billion` and `end …` make the passages on catastrophes: how it began, the first months, the dead,
     ten years later. No joke stands in any of them, the toll is the last sentence of its paragraph, and none lends a title. Name no place there: the program names the countries that lost most. `end …` tells of a year in which more than half of all people die, and of one in which
     nearly all do. Words such as “nobody was left” need a line in `needs`, which holds them to the second.
   - `… again` knows that it is not the first war over the same thing. `why …` says one cause as a person would; what does not make a human sentence is left to the note.
   - `title …` are chapter titles for a decade in which the office says nothing that lends one: true whatever else the chapter holds. The line under a title names the events that the chapter tells, or is left out.
   - A sentence that claims a length of time, compares, or counts the sides of a war is only true in some centuries. Give it a line in `needs` (`src/model/century/truth.ts`): a pattern found in the
     sentence, and what the record must hold. `tests/century-text.test.ts` tells a thousand centuries and counts their dead, their wars and their years again.
   - `office` in a country file is the teller of a book, chosen by the number of the future (`seats` in `src/model/century/offices.ts`): a place that keeps count of something, or, where the seat has `speaks`, people who talk, act, write, quarrel or give evidence.
     Each of those has a form and a length of its own. `\n` begins a line of the same voice and `\n\t` one of the other. A visitor goes from the one kind to the other, and meets no teller twice before all of them have spoken. It opens the book, comes back in
     every decade, and has the last line. No line of it may claim a length of time: a record can stop in 2030. Behind an event that the history tells it says what was seen of it from there: `far` a war elsewhere, `hungry` a famine elsewhere, `strike` a nuclear weapon, `seized` a country taken with machines,
     `epidemic`, `dark`, `slump`, `desks`, `robots`. What happened at home comes first and has scenes of its own: `uprising`, `coup`, `coups` (the second one), `shut` and `open` (free elections end or begin), `lean` (famine), `ousted` (`{other}` put
     a government in the capital), `taken` (a few people with machines), and `treaty` for the offices whose seat names one in `seats`. In a decade that has such a scene, what other countries went through is told without the office.
     `desks` stands in every book that has a year for it. In the other decades the office goes on with its own story or says what the record did to its country.
     `strike`, `dark`, `epidemic`, `lean`, `hungry` and `after` speak of mass death: their titles are kept out of the book.
     A war at home that no chapter has told is named first: in its own year, or with `since …` in the same paragraph when it began in an earlier chapter. `stake` closes the first page with one thing that is not settled there, and `thread` holds the steps of what became of it, told in their order.
     `stake more` and `thread more` are a second such story, with one opening and five steps. A book follows one of the two. A line may have `when`: `from` and `to` in years, or `since`, the step it follows and the least and most years between them.
     People age. Whoever is ninety in one step is followed by somebody else in the next.
     `richer`, `healthier` and `poorer` say how ordinary life changed there: what a day was worth, what nobody died of any more, who no longer had to. Every history has one of them where the record allows it, without a figure:
     the maps and the margin have those. The first line of `after` begins with `{long}` and is of a place that has emptied: it is kept for a catastrophe that took more than a person in eight.
     The lines of `end good` have a `kind`: the last evening, a last page broken off, an ordinary day, a successor, an entry of the book, or the world seen from there. The two of an office are of different kinds. A line that breaks off (`end broken`, or the kind `midway`) needs no full stop. That image is the last
     thing in the book. The comparison with 2025 stands in the maps under it. A machine that comes to an office is refused in one office of four at most. In the others it stays, and something is lost by it.
     Somebody who comes back in an office keeps name, sex and dates. Where the office is one person’s and passes on, `heir` in `seats` gives the year and `{he}`, `{his}` and `{him}` follow.
     The margin gives the year and the page above gives the town: the program leaves both out where the reader has them (`src/model/century/pare.ts`), so a sentence has to stand without them.
     No number of the world stands on the first page: the panel beside it has them. At least the versions listed in `moments` for each of them, plain when the country is at war. `titles` are names for a book in which that line stands.
   - `subjects.json` holds the line under the title: for each kind of event that can name a century, the ways to say it with its year, and `odds`, which the program ends with “in 7 of 100 futures.” The line names one event, which a chapter tells with its cause, and the odds
     count the futures in which the same comes about: “An epidemic kills 200 million people or more in 7 of 100 futures.” Never a statistic. `src/model/century/subject.ts` weighs what a century holds, the rarer the heavier.
     `scripts/century/marks.ts` counts each claim in two thousand futures and writes `shares.json`. `scripts/century/titles.ts` then gives each of the ten thousand futures a title and a line that no other has, and writes `titles.json`, in about forty minutes.
     A future whose own lines all belong to others gets one of them with a second sentence, which sets the event beside another one that the book tells. A kind for which that happens often needs more lines.
     Run both after the engine has changed, and the second after a title or a line has.
   - The number of a future gives it an office and its sentences, the same for everybody. A reader who has read others is told it by an office they have not met, without the sentences they have had (`src/model/century/deal.ts`). What was passed over is written in the address
     (`telling`, `src/model/century/telling-code.ts`), so that a link gives the same text to all, and what was read is kept in the browser (`src/components/century/told.ts`). Plain facts (`factual` in `teller.ts`) can come back; of the lists that are `scarce` three
     sentences are passed over at most, and the address stays short.
   - `rivals.<country>.more` in a country file holds further versions of the war with that rival, each with its own peace. Two neighbours who fight in many futures need three or four.
     `rivals.<country>.ends` tells how such a war was decided, seen from the file’s own country: `won`, `lost`, `ousts` (its troops brought a government to the other capital), `ousted` (troops brought one to its own) and `taken`.
     The engine moves no border and keeps the loser’s government unless it is ousted, so no text there gives land away. `held` in Taiwan’s file serves the years after Beijing has taken the island.
   - `{output}`, `{growth}` and the `{was}` and `{now}` of a visit are what an economy produces for each person. Households get about half of it and the middle person far less,
     so no sentence with such a figure says that people had, earned or lived on it. The record of a future holds no middle income.
   - `famine` in a country file holds its famines, each with a title: 18 to 60 words from the ground of that country, a river, a road, a market, with the dead in its last sentence.
     `{by}` says when it ended. No two give the dead in the same words. A country without any gets a plain sentence with the place, the dead and the years.
   - `hunger` holds what a famine was like there, in 20 to 60 words each, without its number and without a smile. A long account goes without it, but in the passage of the title.
2. `src/data/century/telling/world.json`: one entry for every id in `src/data/century/world/technology-*.json`, `hazards.json` and `scheduled-*.json`: one or
   two sentences in the past tense, 12 to 50 words, built on the entry's `headline` and `aside`, improved, able to stand alone (they are printed after the year in the margin). For a
   disaster: what happened and to what, exact and sober, no number of dead (the engine adds it).

3. `src/data/century/telling/called-off.json`: for a date in the calendar that may not be kept, one or two sentences on what was to have happened, and that it did not. The program adds the cause.

Run `node --experimental-strip-types scripts/century/check-telling.ts general world called-off` until all are clean, then `node --test tests/century-text.test.ts`, then reread everything as an editor who is paid to cut and rewrite the
weakest tenth. Do not touch any other file, do not use git. Final message: three lines at most.
