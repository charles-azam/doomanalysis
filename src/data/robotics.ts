// Research sources only. Nothing here goes into a Jev request.
export const sources = {
  gemini: 'https://deepmind.google/blog/gemini-robotics-2-5-accelerates-real-world-physical-intelligence/',
  bmw: 'https://www.press.bmwgroup.com/global/article/attachment/T0455864EN/644966#page=4',
  aist: 'https://www.aist.go.jp/aist_e/list/latest_research/2018/20181116/en20181116.html',
  tracker: 'https://counterpointresearch.com/en/insights/global-humanoid-robot-shipments-top-16000-units-in-q3-2026-as-service',
  gxo: 'https://investors.agilityrobotics.com/node/6936/pdf#page=1',
}

export const reviewDate = '20 December 2026'

export const deployments = [
  {
    setting: 'Car manufacturing', gap: 'How often a person had to restart the robot',
    id: 'sheet', maker: 'Figure', model: 'Figure 02', customer: 'BMW', task: 'Load sheet metal',
    result: '90,000+ parts', scope: '2025 · Factory pilot', source: 'bmw', reporter: 'BMW',
    detail: 'BMW reports over 90,000 parts in about 1,250 operating hours. That works out to roughly 72 parts per operating hour. Time between resets remains unknown.',
  },
  {
    setting: 'Warehousing', gap: 'Time and human assistance per delivery',
    id: 'tote', maker: 'Agility Robotics', model: 'Digit', customer: 'GXO', task: 'Transfer bins',
    result: '100,000+ bins', scope: '2026 · Commercial use', source: 'gxo', reporter: 'GXO and Agility',
    detail: 'Digit moved bins onto conveyors at Flowery Branch. The reported 65,000+ operating hours cover multiple programmes. Dividing the site total by those hours would give a misleading rate.',
  },
  {
    setting: 'Parts handling', gap: 'Time spent on retries and operator help',
    id: 'bracket', maker: 'Apptronik', model: 'Apollo 2', customer: 'Mercedes-Benz', task: 'Pack brackets',
    result: '96% success', scope: '2026 · Factory pilot', source: 'gemini', reporter: 'Google DeepMind',
    detail: 'Apollo 2 picked brackets from bins and placed them in sequence. DeepMind reports overall success. It gives no first-pass rate, cycle time or minutes of human help per shift.',
  },
  {
    setting: 'Construction', gap: 'Installation speed on changing job sites',
    id: 'board', maker: 'AIST', model: 'HRP-5P', customer: 'Simulated site', task: 'Install drywall',
    result: '≈11 kg board', scope: '2018 · Prototype', source: 'aist', reporter: 'AIST',
    detail: 'HRP-5P lifted, carried and fastened gypsum board on a mock building site. AIST lists a 1.82 × 0.91 m sheet at about 11 kg. Markers helped it locate the tool. AIST gives no rate for repeated installations on changing sites.',
  },
] as const

export const firstHalf = {
  source: 'https://counterpointresearch.com/en/insights/global-humanoid-robot-shipments-soar-nearly-300-percent-yoy-in-h1-2026',
  period: 'January–June 2026', unitsOver: 22_000,
  // Keep the precision and bounds in the report. Blank means no equivalent figure.
  shares: {
    AGIBOT: { value: 43, qualifier: '>' },
    Unitree: { value: 31, qualifier: '' },
    UBTECH: { value: 4.4, qualifier: '' },
    Galbot: { value: 5, qualifier: '≈' },
  } as Partial<Record<string, { value: number; qualifier: '>' | '' | '≈' }>>,
  demand: [
    { sector: 'Entertainment, research & data', share: 60, qualifier: '>', example: 'AGIBOT X2 rentals for live shows', source: 'firstHalf' },
    { sector: 'Service & guidance', share: 19, qualifier: '≈', example: 'Galbot & Meituan · pharmacies', source: 'firstHalf' },
    { sector: 'Manufacturing', share: 13, qualifier: '', example: 'BMW · 90,000+ parts loaded in a pilot', source: 'bmw' },
    { sector: 'Warehousing & logistics', share: 5, qualifier: '', example: 'GXO · 100,000+ bins moved by Digit', source: 'gxo' },
  ] as const,
}
// Example products illustrate the range. The shipment shares cover each maker's full line.
export const productExamples: Record<string, {
  model: string; spec: string; url: string; customers: string
  heightMm: number; heightSource: string; base: 'Wheels' | 'Legs'
  task: string; capability: string; taskSource: string
}> = {
  AGIBOT: {
    model: 'G2', spec: 'Rated for 5 kg per arm', url: 'https://www.agibot.com/products/G2', customers: 'Chimelong parks · Longcheer factories',
    heightMm: 1795, heightSource: 'https://agibot.com/DOCS/OS/g2-user-manual', base: 'Wheels',
    task: 'Assembly', capability: 'Loaded and assembled parts in a factory pilot', taskSource: 'https://agibot.com/news/newsroom/post-130',
  },
  Unitree: {
    model: 'G1', spec: 'Base G1 · Payload depends on arm position · From $13,500', url: 'https://www.unitree.com/g1/', customers: 'Research labs · entertainment fleets',
    heightMm: 1320, heightSource: 'https://www.unitree.com/g1/', base: 'Legs',
    task: 'Walking', capability: 'Walks on two legs and lifts up to about 2 kg per arm in the base configuration', taskSource: 'https://www.unitree.com/g1/',
  },
  UBTECH: {
    model: 'Walker S2', spec: '15 kg with both arms', url: 'https://www.ubtrobot.com/en/humanoid/products/walker-s2', customers: 'Reception · exhibitions · auto plants',
    heightMm: 1760, heightSource: 'https://docs.ubtrobot.com/walker-s2-edu/docs/user-guide/6/', base: 'Legs',
    task: 'Lifting', capability: 'Lifts 15 kg and swaps its own battery', taskSource: 'https://www.ubtrobot.com/en/humanoid/products/walker-s2',
  },
  'Booster Robotics': {
    model: 'K1', spec: '22 degrees of freedom', url: 'https://docs.booster.tech/docs/product-manual/k1/getting-started/overview/', customers: 'Schools · robot competitions',
    heightMm: 950, heightSource: 'https://docs.booster.tech/docs/product-manual/k1/getting-started/specifications', base: 'Legs',
    task: 'Football', capability: 'Tracks, chases and kicks a football on its own', taskSource: 'https://docs.booster.tech/docs/product-manual/k1/getting-started/overview/',
  },
  Galbot: {
    model: 'G1', spec: '5 kg per wrist · interchangeable grippers', url: 'https://galbot.com/g1/', customers: 'Meituan pharmacies · retail stores',
    heightMm: 1730, heightSource: 'https://galbot.com/g1/', base: 'Wheels',
    task: 'Picking', capability: 'Picks store orders with suction cups or grippers', taskSource: 'https://galbot.com/g1/',
  },
}
export const profiles: Record<string, string> = {
  AGIBOT: 'Counterpoint projects about 1,000 robots at Chimelong parks by year-end. It reports G2 deployments at Longcheer and Joyson in the first half.',
  Unitree: 'Unitree shipped over 7,000 units in the first half. Its G1 remained the leading model in its own lineup in Q3.',
  UBTECH: 'Reception and exhibition robots helped lift UBTECH from fourth to third. Its Walker series serves industrial customers.',
  'Booster Robotics': 'Booster ranked fourth in Q3. Counterpoint attributes repeat orders from institutions to price and programmability.',
  Galbot: 'Meituan pharmacies moved from tests to daily operations. Galbot uses transaction data to improve how its robots handle changing stock.',
  Others: 'All makers outside the top five. Individual shares are undisclosed.',
}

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
    constraint: 'Continuous torque and heat in a small joint', change: 'A compact reducer increases torque at the cost of output speed.',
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
    detail: 'Actuators account for over half the component value of a typical humanoid.' },
  { title: 'Magnet supply', source: 'magnets', label: 'IEA · 2024',
    detail: 'China accounted for 60% of mining and 91% of refining for magnet rare earths, and 94% of neodymium magnet production.' },
] as const
