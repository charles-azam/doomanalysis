// Research sources only. Nothing here goes into a Jev request.
export const sources = {
  gemini: 'https://deepmind.google/blog/gemini-robotics-2-5-accelerates-real-world-physical-intelligence/',
  rt2: 'https://robotics-transformer2.github.io/',
  bmw: 'https://www.bmwgroup.com/en/news/general/2026/humanoid-robot-in-leipzig.html',
  figure: 'https://www.figure.ai/news/production-at-bmw',
  shipments: 'https://omdia.tech.informa.com/blogs/2026/dec/humanoid-robots--sensing-and-dexterity-as-key-enablers-of-commercial-scale',
  tracker: 'https://counterpointresearch.com/en/insights/global-humanoid-robot-shipments-top-16000-units-in-q3-2026-as-service',
  gxo: 'https://investors.agilityrobotics.com/node/6936/pdf#page=1',
  industrial: 'https://www.kkr.com/content/dam/kkr/insights/pdf/2026-mid-year-outlook.pdf#page=68',
  tactile: 'https://people.csail.mit.edu/yuan_wz/GelSight1/ICRA15_2740_FI.pdf#page=1',
  simulation: 'https://arxiv.org/abs/2404.05695',
  training: 'https://www.figure.ai/news/scaling-helix-logistics',
  digit5: 'https://www.agilityrobotics.com/content/agility-unveils-digit-5-humanoid-robot-built-for-cooperatively-safe-work-at-scale',
  operators: 'https://doi.org/10.1093/qje/qjae005',
}

export const bmw = { partsOver: 90_000, hoursAbout: 1_250 }
export const shipments = { year: 2025, units: 15_000 } // Omdia estimate
export const firstNineMonths = 38_000 // Counterpoint lower bound, Jan–Sep 2026
export const vendors = [
  { name: 'AGIBOT', share: 28.8 },
  { name: 'Unitree', share: 26.1 },
  { name: 'UBTECH', share: 19.8 },
  { name: 'Booster Robotics', share: 5.3 },
  { name: 'Galbot', share: 5.0 },
] // Counterpoint, global humanoid shipments in Q3 2026, percentage points

export const reading = [
  {
    name: 'Vision-language-action models',
    wiki: 'Vision-language-action_model', paper: 'RT-2', url: sources.rt2,
    question: 'What does a robot learn from the web, and what still takes a physical demonstration?',
  },
  {
    name: 'Imitation learning',
    wiki: 'Imitation_learning', paper: 'Figure’s sorting trials', url: sources.training,
    question: 'If a human demonstrates a task, how does the robot learn to recover from a mistake it never saw?',
  },
  {
    name: 'Reinforcement learning',
    wiki: 'Reinforcement_learning', paper: 'Humanoid-Gym', url: sources.simulation,
    question: 'What can a robot learn in simulation that still works on a real floor with different friction?',
  },
  {
    name: 'Tactile sensing',
    wiki: 'Tactile_sensor', paper: 'MIT’s GelSight study', url: sources.tactile,
    question: 'How can a hand feel a glass starting to slip before a camera sees it move?',
  },
  {
    name: 'Actuators',
    wiki: 'Actuator', paper: 'Figure’s BMW report', url: sources.figure,
    question: 'Why can a robot lift a part once yet struggle to repeat the motion all day?',
  },
  {
    name: 'Battery life and charging',
    wiki: 'Battery_charger', paper: 'Agility’s Digit 5 announcement', url: sources.digit5,
    question: 'Can a robot with a shorter battery life do more work in a day?',
  },
]

// Illustrations only. Keep the 2025 starting point for comparison in the research notes.
export const shift = { attempts: 1000, minutesPerCall: 5 }
export const scale = { base: shipments, end: 2050, life: 10 }
export const target = 1_000_000_000
