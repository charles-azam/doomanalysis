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

// Examples across several designs. A technology cited here need not be a supplier to any listed robot.
export const references = {
  ...sources,
  isaac: 'https://developer.nvidia.com/isaac/lab',
  groot: 'https://developer.nvidia.com/blog/develop-humanoid-robot-policies-end-to-end-with-nvidia-isaac-gr00t/',
  thor: 'https://nvidianews.nvidia.com/news/nvidia-advances-isaac-platform-for-general-purpose-robotics-with-new-reference-humanoid-frameworks-simulation-pipelines-and-data',
  helix: 'https://www.figure.ai/news/scaling-helix-logistics',
  figure: 'https://www.figure.ai/news/introducing-figure-03',
  wrist: 'https://www.figure.ai/news/production-at-bmw',
  unitree: 'https://www.unitree.com/g1/',
  frame: 'https://www.unitree.com/robocup/',
  control: 'https://github.com/unitreerobotics/unitree_sdk2/blob/main/example/h1/README.md',
  motor: 'https://www.maxongroup.com/assets/public/caas/v1/media/117970/data/6a87359a188b8031b2d2b05a56540918/knowledge-support-support-antriebswissen-kurz-erklaert-ec-motor-frameless-download.pdf#page=1',
  gear: 'https://www.harmonicdrive.net/products/gear-units/miniature-gear-units/csf-2up',
  atlas: 'https://bostondynamics.com/products/atlas/',
  magnets: 'https://www.iea.org/commentaries/with-new-export-controls-on-critical-minerals-supply-concentration-risks-become-reality',
  energy: 'https://www.iea.org/files/3179f7f8-01f6-4dd6-bffa-c9f7b73f1dc9/KeyQuestionsonEnergyandAI.pdf#page=92',
  employment: 'https://www.ilo.org/sites/default/files/2026-01/9789220430569_WOW-Trends_2026.pdf',
} as const

export type Reference = keyof typeof references
export const components = [
  {
    part: 'Training', input: 'Demonstrations, GPUs',
    examples: [['NVIDIA Isaac Lab', 'isaac'], ['Figure Helix', 'helix']],
    constraint: 'Too few examples', change: 'Practise in parallel simulations, then test on real objects.',
  },
  {
    part: 'Action models', input: 'Images, instructions',
    examples: [['NVIDIA GR00T', 'groot'], ['DeepMind Gemini Robotics', 'gemini']],
    constraint: 'Losing track of steps', change: 'Track progress separately from hand and arm motion.',
  },
  {
    part: 'Onboard computing', input: 'Processor, memory',
    examples: [['NVIDIA Jetson Thor', 'thor'], ['Agile ONE SN', 'thor']],
    constraint: 'Control latency', change: 'Run the model locally. Measure delay from image to motion.',
  },
  {
    part: 'Vision & touch', input: 'Depth cameras, tactile sensors',
    examples: [['Unitree G1', 'unitree'], ['Figure 03', 'figure']],
    constraint: 'Hidden objects, slipping grips', change: 'Add palm cameras and measure force at the fingertips.',
  },
  {
    part: 'Joint drives', input: 'Copper windings, NdFeB magnets',
    examples: [['maxon motors', 'motor'], ['Harmonic Drive gears', 'gear']],
    constraint: 'Precision in a small joint', change: 'Pair a frameless motor with a compact strain wave gear.',
  },
  {
    part: 'Wrist electronics', input: 'Boards, cables',
    examples: [['Figure 02 at BMW', 'wrist']],
    constraint: 'Forearm failures', change: 'Figure 03 removes the distribution board and moving cables.',
  },
  {
    part: 'Power', input: 'Lithium cells, chargers',
    examples: [['Unitree G1 · ≈2 h', 'unitree'], ['Boston Dynamics Atlas · 4 h', 'atlas']],
    constraint: 'Charging breaks', change: 'Atlas swaps its own pack. The station still needs charged spares.',
  },
  {
    part: 'Structure', input: 'Aluminium alloy, tooling',
    examples: [['Unitree G1-Comp', 'frame'], ['Figure 03', 'figure']],
    constraint: 'Machining time', change: 'Figure moved to casting and stamping. Tooling costs come first.',
  },
] as const satisfies readonly {
  part: string; input: string; examples: readonly (readonly [string, Reference])[]; constraint: string; change: string
}[]

export const evidence = [
  { title: 'Training data', source: 'helix', label: 'Figure · Helix',
    detail: '10 → 60 hours of demonstrations. Package handling fell from 6.84 to 4.31 seconds. Barcode orientation improved from 88.2% to 94.4%.' },
  { title: 'Actuator cost', source: 'energy', label: 'IEA · citing the FT',
    detail: 'Actuators account for over half the component value of a typical humanoid. Cheaper computing leaves that cost in place.' },
  { title: 'Magnet supply', source: 'magnets', label: 'IEA · 2024',
    detail: 'China accounted for 60% of mining and 91% of refining for magnet rare earths, and 94% of neodymium magnet production.' },
] as const
