/**
 * The common scale. A level is the share of humanity that dies or lastingly loses decent living conditions:
 * 0 nobody, 1 under 1%, 2 1–10%, 3 10–50%, 4 over 50% with recovery possible, 5 extinction or no recovery
 * within a century.
 */
export type DangerLevel = 0 | 1 | 2 | 3 | 4 | 5

/** What started the chain. Every catastrophe is attributed to exactly one root cause. */
export type RootCause = 'climate' | 'resources' | 'war' | 'civil' | 'disease' | 'ai' | 'natural'

/** How people live in 2100 against today, best first, and doom. */
export type OutcomeKey = 'abundance' | 'better' | 'stagnation' | 'decline' | 'collapse' | 'doom'
