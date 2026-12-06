/**
 * How a country is judged, today and in 2100: by the life of one woman of the low or middle class there. Half of
 * humanity is women, and most people are not rich, so her life says more about a country than its average income.
 * Five grades, the same for every country and both dates, so that a country is good or bad to live in, not only
 * better or worse than it was.
 */

export const livingOrder = ['great', 'good', 'hard', 'harsh', 'unlivable'] as const
export type LivingKey = (typeof livingOrder)[number]

export const whoIsJudged = 'a woman of the low or middle class: her household earns no more than the median of her country'

export const living: Record<LivingKey, { name: string; color: string; ink: string; text: string }> = {
  great: {
    name: 'Great',
    color: '#2f6fbf',
    ink: '#ffffff',
    text: 'Great: she is safe, healthy and free, with the same rights as a man in law and in practice; she earns her own living, and her old age and her children’s future are secure.',
  },
  good: {
    name: 'Good',
    color: '#8db8ea',
    ink: '#0b0b0b',
    text: 'Good: she is safe and healthy and mostly free, but money is tight, or some of her rights are weaker than a man’s.',
  },
  hard: {
    name: 'Hard',
    color: '#e8c99a',
    ink: '#0b0b0b',
    text: 'Hard: she is poor or often unsafe, or her rights are clearly fewer than a man’s; health care and schooling are unreliable.',
  },
  harsh: {
    name: 'Harsh',
    color: '#d0453f',
    ink: '#ffffff',
    text: 'Harsh: poverty, violence or the law weigh on her every day: child marriage, genital cutting, no say over her work, her husband or her movements, or a real risk of dying in childbirth, are common.',
  },
  unlivable: {
    name: 'Unlivable',
    color: '#4a0d0c',
    ink: '#ffffff',
    text: 'Unlivable: war, famine or the collapse of the state; people die in large numbers, or most who can, flee.',
  },
}
