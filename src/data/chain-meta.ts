import type { ChainId } from '../model/chain.ts'
import type { OutcomeKey } from '../model/types.ts'

/** The nine domains: their names, their colour on every chart, and the one grey line under their title. */
export const chainOrder: ChainId[] = ['compute', 'robots', 'energy', 'materials', 'climate', 'war', 'pandemics', 'ai', 'nature']

export const chainMeta: Record<ChainId, { name: string; color: string; line: string; schema: string }> = {
  compute: { name: 'Compute', color: '#2a78d6', line: 'What frontier AI is made with, and who makes it', schema: 'What AI compute needs' },
  robots: { name: 'Robots', color: '#0e9aa7', line: 'What a billion humanoid robots would take', schema: 'What a billion robots need' },
  energy: { name: 'Energy', color: '#eda100', line: 'Where the energy of eight billion people comes from', schema: 'What the energy supply rests on' },
  materials: { name: 'Materials', color: '#a8763e', line: 'What the economy is made of, and how long it lasts', schema: 'What the economy is made of' },
  climate: { name: 'Climate', color: '#e34948', line: 'How a warmer planet hurts people', schema: 'How climate change harms people' },
  war: { name: 'War', color: '#eb6834', line: 'How wars kill, and who holds the weapons', schema: 'How war kills' },
  pandemics: { name: 'Pandemics', color: '#1baf7a', line: 'How disease kills, and what stands in its way', schema: 'How disease kills' },
  ai: { name: 'AI', color: '#6250d6', line: 'When AI surpasses people, and how control is lost', schema: 'How AI takes control' },
  nature: { name: 'Nature', color: '#8a8985', line: 'What the Earth and the sky can do', schema: 'How nature kills' },
}

export const outcomeOrder: OutcomeKey[] = ['abundance', 'better', 'stagnation', 'decline', 'collapse', 'doom']
export const outcomeText: Record<OutcomeKey, { name: string; text: string }> = {
  abundance: { name: 'Abundance', text: 'Nine people in ten live at five times the rich-world average of 2025, or better.' },
  better: { name: 'Better', text: 'Most people are more than a quarter richer than in 2025.' },
  stagnation: { name: 'Stagnation', text: 'Most people live about as in 2025.' },
  decline: { name: 'Decline', text: 'Most people are a quarter to a half poorer than in 2025.' },
  collapse: { name: 'Collapse', text: 'Most people are more than twice as poor as in 2025, or half of humanity was hit.' },
  doom: { name: 'Doom', text: 'Extinction, or no recovery within a century.' },
}

/** The danger scale in a few words, level 0 to 5. */
export const levelText = ['nothing', 'under 1% of humanity', '1% to 10% of humanity', '10% to 50% of humanity', 'more than half of humanity', 'no recovery']
export const levelExample = ['', 'COVID-19', 'the Second World War', 'the Black Death in Europe', 'recovery possible', 'extinction, or no recovery within a century']
