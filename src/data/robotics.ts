// Research sources only. Nothing here goes into a Jev request.
export const sources = {
  gemini: 'https://deepmind.google/blog/gemini-robotics-2-5-accelerates-real-world-physical-intelligence/',
  rt2: 'https://deepmind.google/blog/rt-2-new-model-translates-vision-and-language-into-action/',
  bmw: 'https://www.bmwgroup.com/en/news/general/2026/humanoid-robot-in-leipzig.html',
  figure: 'https://www.figure.ai/news/production-at-bmw',
  unitree: 'https://www.unitree.com/g1',
  shipments: 'https://omdia.tech.informa.com/blogs/2026/dec/humanoid-robots--sensing-and-dexterity-as-key-enablers-of-commercial-scale',
  installations: 'https://ifr.org/img/worldrobotics/Executive_Summary_WR_2026_-_Industrial_Robots.pdf#page=4',
  density: 'https://ifr.org/downloads/press_docs/DE-2026-NOV-12-IFR_Pressemeldung_Roboterdichte.pdf#page=2',
  operators: 'https://doi.org/10.1093/qje/qjae005',
}

// Google DeepMind, 10 November 2026. Examples with both scores in the chart descriptions.
export const skills = [
  { task: 'Pack pastries with tongs', before: 5, after: 100 },
  { task: 'Close a toolbox', before: 0, after: 93 },
  { task: 'Take a mug off a hook', before: 29, after: 75 },
  { task: 'Untie a ribbon', before: 0, after: 70 },
  { task: 'Hang a cardigan', before: 0, after: 62 },
  { task: 'Sweep into a dustpan', before: 0, after: 52 },
  { task: 'Pack a rice cooker', before: 0, after: 40 },
  { task: 'Fold trousers', before: 0, after: 40 },
]

export const bmw = { partsOver: 90_000, hoursAbout: 1_250 }
export const g1 = { startingPrice: 13_500, batteryHoursAbout: 2 }
export const shipments = { year: 2025, units: 15_000 } // Omdia estimate
export const industrial = { china: 354_226, world: 603_307 } // IFR, 2025 installations

// IFR, 2025, selected countries. Industrial robots per 10,000 manufacturing employees.
export const density = [
  { country: 'South Korea', count: 1066 },
  { country: 'Singapore', count: 873 },
  { country: 'Germany', count: 469 },
  { country: 'Japan', count: 452 },
  { country: 'Sweden', count: 392 },
  { country: 'Denmark', count: 352 },
  { country: 'United States', count: 323 },
  { country: 'Switzerland', count: 307 },
  { country: 'France', count: 197 },
  { country: 'China', count: 193 },
]

// Assumptions for the worked examples, independent of the factory pilots.
export const shift = { attempts: 1000, minutesPerCall: 5 }
export const scale = { base: shipments, end: 2050, life: 10 }
export const target = 1_000_000_000
