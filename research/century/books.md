# Task: write the history of one simulated century

The site runs a simulation of the 21st century. Its engine has decided everything that happens in future number N: every war, slump, cure and
election, with causes. You write the book a historian would write about that century in 2100. A reader opens it beside a globe that follows
the year of the paragraph on screen. Every numbered note opens the event behind a sentence, what led to it, and the real, sourced fact of today
it grew from.

The page can already print a book for any future, one paragraph for each event. Yours must do what it cannot: tell a century. It has characters
(institutions, cities, rivers, companies, parties), a question, a middle and an end. A cause in 2031 comes back in 2058. The last page answers
the first.

Sixteen futures were chosen on 22 December 2026 by `choose.ts`, as the most typical of their kinds, with the engine of that day. The engine has been corrected since, and their histories were repaired against the new records. Two of the sixteen, 895 and 1152, then ended in a nuclear war before their stories did: on 24 December both stories moved to futures that carry the same events, 6873 and 9694. Four short histories were added the same day, 366, 379, 585 and 1270, each in a future its writer picked among three to five drawn for it. So the shelf shows what the engine gives, and not how often.

## Your material

`node --experimental-strip-types scripts/century/record.ts N` prints the weightiest events of every decade; add a decade (`2030`) to read one at a time, and `all`
after it to see every event of that decade in one line each. `record.ts N BGD IND` prints everything that happens to those countries, from 2026 to the end. Read every
decade before writing, then the whole century of each country your book follows. Events marked `[known]` were already so in 2026, and stand in every future: mention one at most, as the state of things when the book opens. Each entry has its number in braces, year, what led to it, what it led to, and `material`: a sentence written for that country by
someone who studied its files. For a country at the centre of your book, read `src/data/century/countries/<ISO3>.json` too.
`src/data/century/telling/COL.json` shows the voice.

The total of deaths in the last line of the record counts war, epidemics and disasters together, and everything in the record adds up to it.

## What you write

`src/data/century/books/N.json`, format `Book` in `src/model/century/book.ts`:

- `seed`: N. `author`: "claude". `by`: the invented office that signs the book, a place with a reason to care about this century
  (“Harbour Office, Mombasa”, “The Night Desk of the Lima Water Company”). Never a person's name. The office is the narrator: it says “we”, it has one
  daily task that a reader can picture, and that task runs through the book and ends it.
- `title`: up to seven words, one nobody else would have used. No colon.
- `opening`: 60 to 110 words. Begin with one concrete scene or object from the century, then say what the book is about. It must make a stranger
  read on. The number of people in 2025, and one or two of the four shares the record gives for that year, stand here or in the first chapter, wherever the story
  needs them: how many of every hundred could expect to see seventy (health), felt safe after dark (safety), had more than $20 a day (comfort), had tolerable air
  and heat (surroundings). Twenty histories stand on one shelf. A line of statistics at the end of the opening, in all of them, reads like a stamp.
- `chapters`: one for each decade of the record, `from` and `to` as it prints them (2026–2029, 2030–2039 … 2090–2100). A century that breaks off has fewer, and
  its last chapter ends in the year of the break. Each has a `title`, `inWhich` (one sentence that begins
  “In which …”), `paragraphs` and `elsewhere`.
  - `paragraphs`: 4 to 7, up to 9 in the decade of a catastrophe. The first sets the decade's state with one or two figures from the record and carries no mark. Come to the figures through something seen or done,
    and by a different door in each chapter: eight openings that list the same four figures read like a form. The others tell its events in the order
    of years. 40 to 110 words each, except that one in each chapter may be as short as a sentence. Every one of them holds at least one mark, and its first mark belongs to its main event: the globe and the margin
    take the year and the place from it.
  - `elsewhere`: 2 to 5 small things from the record, one or two sentences each, one mark each.
- `closing`: 3 or 4 paragraphs. How it ended, in a few figures from the record, with one of the four shares of the last year; a last image. It may answer the opening.
  Leave out the paragraph that explains what the century turned on, unless the book needs it: a reader who got here knows.

A book need not be an office looking back. It may be letters, a log kept night by night, a schoolbook with its corrections, an inquiry with questions and answers, telephone
calls, two people who disagree. Then the form is kept from the first line to the last, each paragraph is one piece of it (a letter, an entry, an answer), and it still tells
a stranger the century in the order of years. The narrator of the opening may be the one who puts the papers in order.

Letters, calls, logs and forms are set in lines. In a text of the book, `\n` begins a new line in the same voice, and `\n\t` a line in the other voice, which the page
sets back and in italics: the reply under a letter, the second person on the telephone. A first line that is followed by an empty one (`\n\n`) is the head: the place and the
date, set apart in grey, at most 24 words. Spaces stand on neither side of a break. The check and the replays read the lines as one text.

These fields are for the pages:

- `lead`: two or three sentences of the book, 15 to 65 words that stand together in it, copied without their marks. The first page of the section may open with its first sentence.
- `promise`: what happens to the world in it and who tells it, in one to three plain sentences of 15 to 36 words. It stands under the title and wherever the book is offered. Its figures are
  those of the record. Marks at its end name the events that its counts of the dead and its years come from, and `check-book.ts` says which figure no longer holds and what the record has instead.
- `people`: only in a book with more than four people, `[{ "who": "Frankie", "is": "the auctioneer" }, …]`, in the order they come in, 15 to 65 words in all. It stands under the title. It says who they
  are when the book begins and nothing that the book tells later. `voices`, one sentence, says how the page tells their words apart (`src/components/century/inks.ts` sets the inks).
- `speakers`: only in a book where more than one person answers, who says each reply: `{ "2050-0": ["Sergeant", "Lefteris"] }`, a name for every reply of a passage, under `end` for the whole
  closing and under the number of its event for an ending. The page prints a name where a voice comes in. A book whose replies are signed, or that one person answers, needs none.
- `short`: the names of the passages of a reading in five to seven minutes: 850 to 1650 words with the opening, and a part of the closing. `2030-2` is the third paragraph of the chapter
  that begins in 2030, `2030-e0` its first small thing, `end-1` the second paragraph of the closing. They make sense alone, tell the main event and hold the best page.
- `titled`: the chapters, by their first year, whose titles the short reading keeps. A title stays only where the passages that are kept explain it; elsewhere the
  reading gives the years alone.
- `joins`: words of a passage that the short reading puts otherwise, because they count from a passage it leaves out. Write them without marks. `"end-2": ["the same evening", "New Year’s Eve, 2100"]`.
- `order` of a chapter: the order in which its passages are read, `["0", "e1", "1", …]`. The program sets the small things among the paragraphs by their years. Name the order only
  where that is wrong, as between two letters that answer each other.

A mark is the event's number in braces directly after the full stop of the sentence it stands behind: `The guns stopped in March.{3715}`

## Rules

1. **The record is the truth.** Tell only what it holds. No invented war, treaty, invention, election result or number. You may invent small harmless
   colour that no reader could take for data: your office, its staff without names, its letters and instruments, a stamp, a queue, the weather, what a clerk wrote. No invented
   law, decision, company, death or statement of a real organisation. Figures come from the
   record; round them the way people speak.
2. **Choose.** A decade holds hundreds of events. Pick the 3 to 6 that carry your story, not the loudest eight. Follow at least three threads through
   three chapters or more, and let one place be where the book always returns to.
3. **Causes are the plot.** When the record gives a cause you have told, say so in the sentence, in plain words.
4. **No living person**, by name or by description. No dead person doing something new. **Organisations are the sides of a war, never a people, a faith
   or a region.** Never explain anything by what a people is like. Rich and poor countries get the same eye.
5. **Never funny about victims**, hunger, flight, torture or grief. The humour is dry and falls on offices, plans, machines, forecasts, slogans and
   anniversaries. A page about mass death has none.
   An event that kills more than about ten million takes a passage of its own: two to four plain paragraphs in a row, how it came, what stopped, the year after. No light
   item stands in the paragraphs around it. The chapters after it carry it: at least two later passages come back to it with something that was still missing, empty or kept
   because of it, and the figures of every later decade are read in its light. Tell of the dead before you tell of incomes.
6. **Do not reuse** a sentence of the record's `material` as it stands. Take its facts and places; write your own.
7. **Style.** British spelling: tonne, fertiliser, harbour, grey, programme. Past tense, except in a letter, a log or a call. Plain words, short sentences beside longer ones. Concrete nouns. No dashes, no “not X but Y”, no lists of three for rhythm, no
   aphorism at the end of every paragraph: most paragraphs simply stop, and at most two in a chapter end on a dry line. Nor do they all end on a hush: about one entry in four stops on a
   plain fact, a joke, an interruption or in the middle of something. No “little did they know”, no “ironically”, no “testament to”, no rhetorical
   questions. Do not begin two paragraphs of a chapter with a year. The historian never says “simulation”, “engine” or “future”.
   Vary the shape. A paragraph that goes event, detail, dry reversal is a tic by the third. Let some hold one scene from morning to evening, one a letter or a notice of
   your office, one a year in which nothing came. Do not end a war with “It ended four years later”.
8. A reader who knows nothing must follow: say where a place is and what an organisation is, once, in passing.

## A book with an event taken out

A reader can run the century again without any event you tell. What rests on it is then struck out in your text, dates and totals that moved are corrected, and the
program tells what happens instead, in passages marked as its own. Three things in the file make the difference between a book that breaks and one that answers:

- **`{~12}`**, directly after the full stop of a sentence: it presupposes event 12 without telling it (“There were two stools free in the middle.{~3015}”). It prints
  nothing. When event 12 no longer happens, that sentence is struck. A sentence may carry several, beside ordinary marks. It works in every text of the book, and at the
  end of a `title` or an `inWhich`, which go as a whole. Where only a part of an `inWhich` rests on the event, the mark stands behind the comma that closes that part, or before
  the full stop for the last one: `In which a hat is seen,{~2419} and a card arrives{~2875}.` Then every mark is of its own part, and only that part is struck. A paragraph goes as a whole when its first ordinary mark does, or when little is left of it. Set it wherever
  a later page remembers a catastrophe: an empty chair, a figure read in its light, “for the second time”. A sentence that is half true without the event is better cut in two.
- **`endings`**: `{ "3015": ["…", "…", "…"] }`, a closing of 3 or 4 paragraphs for the century without that event. Write it for the event your book turns on. Its figures
  come from the replay, its marks keep the numbers of your record, and it closes your own threads: the reader has just struck out half of the book and wants to know what your
  office does instead at six in the evening. It also serves when an event of the same year goes that led to this one.
  A reader can take out several events one after the other. From the second on, no `endings` prints, and `breaksOff` hands over to the program.
- **`glimpses`**: `{ "own": ["…"], "3015": ["I kept the ticket … on the hook"] }`, what the first glance at a new last page shows: 25 to 125 words of the ending, from the sentence that gives it its
  sense, and under `own` those of the closing. Each entry is a stretch of one paragraph, copied whole or named by its first and last words with “ … ” between them. Every ending has one.
- **`after`**: `{ "4732": [{ "from": 2050, "title": "…", "inWhich": "…", "opens": "…", "closes": "…" }] }`, your own pages for the decades that exist only without that event. For books
  whose event stops the century: without them the program alone tells everything after it. `opens` takes the place of the program's first paragraph, `closes` stands after its last. Their
  figures come from the replay. They go on with your own threads and need no marks.
- **`breaksOff`**: one sentence in your office's voice, for every other event that takes something out of your closing. It hands the page to the program. No joke: there may be
  dead in the lines above it.

`node --experimental-strip-types scripts/century/without.ts N 12` prints your book as it stands without event 12; add `IND CHN` for what happens to those countries then.
Take out the three heaviest events of your book, read each version from the start, and mark what no longer holds. Book 1256 shows how.

## Check

`node --experimental-strip-types scripts/century/check-book.ts N` reads the file against the record: format, years, marks, lengths, sentences repeated. Work until
it is clean. Then read the whole book aloud in your head from the start and rewrite the three weakest paragraphs.
