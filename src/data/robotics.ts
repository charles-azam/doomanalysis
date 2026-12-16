// Research sources only. Nothing here goes into a Jev request.
export const sources = {
  gemini: 'https://deepmind.google/blog/gemini-robotics-2-5-accelerates-real-world-physical-intelligence/',
  bmw: 'https://www.bmwgroup.com/en/news/general/2026/humanoid-robot-in-leipzig.html',
  tracker: 'https://counterpointresearch.com/en/insights/global-humanoid-robot-shipments-top-16000-units-in-q3-2026-as-service',
  gxo: 'https://investors.agilityrobotics.com/node/6936/pdf#page=1',
}

export const reviewDate = '16 December 2026'

export const deployments = [
  {
    maker: 'Agility Robotics', model: 'Digit', customer: 'GXO', task: 'Move bins to conveyors',
    result: '100,000+ bins', scope: 'Commercial use', source: 'gxo', reporter: 'GXO and Agility',
  },
  {
    maker: 'Figure', model: 'Figure 02', customer: 'BMW', task: 'Load sheet metal',
    result: '90,000+ parts', scope: 'Trial · ≈1,250 hours', source: 'bmw', reporter: 'BMW',
  },
  {
    maker: 'Apptronik', model: 'Apollo 2', customer: 'Mercedes-Benz', task: 'Pick and pack brackets',
    result: '96% success', scope: 'Trial · DeepMind', source: 'gemini', reporter: 'Google DeepMind',
  },
] as const

// Counterpoint, global humanoid shipments in Q3 2026. Shares are percentage points.
export const quarterOver = 16_000
export const firstNineMonths = 38_000 // lower bound, Jan–Sep 2026
export const vendors = [
  { name: 'AGIBOT', share: 28.8, use: 'Visitor guidance' },
  { name: 'Unitree', share: 26.1, use: 'Research, entertainment' },
  { name: 'UBTECH', share: 19.8, use: 'Reception, exhibitions' },
  { name: 'Booster Robotics', share: 5.3, use: 'Education, competitions' },
  { name: 'Galbot', share: 5.0, use: 'Retail, pharmacies' },
]
export const market = [...vendors, {
  name: 'Others', share: 100 - vendors.reduce((total, vendor) => total + vendor.share, 0), use: '—',
}]

export const target = 1_000_000_000
