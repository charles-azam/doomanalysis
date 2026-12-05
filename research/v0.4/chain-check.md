# Check one chain for Doom Analysis (v0.4)

Another agent wrote `src/data/chains/<id>.json` following `research/v0.4/chain-research.md` (read that file first:
it gives the format, the tools and the standard). You are the independent check. The file goes live on
doomanalysis.com without a person reading it first, so what you let through is what readers see. Your job is to
break it, then repair it in place.

1. **What is missing?** Without looking at the file's ranking, write down what a specialist of this field would
   name as the tightest point of the chain, and the three figures they would quote first. Then open the file. If
   the chain misses one of them, search Wikipedia and add it, with its figures. The owner's complaint about the
   previous version was exactly this: it showed what he had mentioned, not what matters most.
2. **Is each figure what it claims?** For every fact, open the cached article around the quote and read the
   context: the same thing, the same unit, the same year, world against world, production against reserves, mine
   against refinery, a stock against a yearly flow. A table row needs its header to be read correctly. Fix or
   remove every figure that is not what its label says. Replace a figure when the same article gives a newer one.
3. **Is each formula right?** Check the units of every measure and every holder share by hand: a share must be a
   part divided by its own whole; a `need` must divide a demand by a supply in the same unit and over the same
   time; an `exposure` must divide people by the world population of that time. Fix or remove.
4. **Is anything assumed?** A `scenario` value may only be a target being tested. Remove any that is a property of
   the world, with every measure that uses it, and add a line under `missing` instead.
5. **Is it plain?** Names and `what` lines: short, concrete, no words of judgement. Fix them.
6. Run `node --experimental-strip-types scripts/check-chain.ts src/data/chains/<id>.json` until `0 problems`, and
   read the ranking. If the weakest node is weak only because of a mistaken figure, you have not finished.

Finish with a report of at most twelve lines: what you added, what you removed or corrected and why, the final
ranking, and what Wikipedia does not give.
