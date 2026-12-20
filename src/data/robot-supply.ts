import { productExamples } from './robotics.ts'
import { atlasSources } from './robot-atlas.ts'
import type { PartId } from './robot-atlas.ts'

// Research only. A path is an engineering dependency across representative designs.
// Only the individual evidence rows describe relationships between specific firms.
export const supplySources = {
  ...atlasSources,
  walker: productExamples.UBTECH.url,
  mobis: 'https://bostondynamics.com/news/hyundai-mobis-forms-strategic-collaboration-framework-with-boston-dynamics/',
  gearPlants: 'https://www.nabtesco.com/cms/wp-content/uploads/Results_Briefing_Material_for_FY2026_Q3e.pdf#page=10',
  schaeffler: 'https://www.schaeffler.com/en/investor-relations/events-publications/ir-releases/ir_releases_detail.jsp?id=88159744',
  mp: 'https://www.mpmaterials.com/independence/',
  lynas: 'https://lynasrareearths.com/about-us/',
  shin: 'https://www.shinetsu.co.jp/en/sustainability/esg_environment/management/site03/',
  diversity: 'https://www.iea.org/files/88d2b060-4c5b-46cc-8727-c60576cb937d/RareearthelementsPathwaystosecureanddiversifiedsupplychains.pdf#page=46',
  zeiss: 'https://www.zeiss.com/corporate/en/about-zeiss/present/newsroom/press-releases/2022/kretschmann.html',
  fabs: 'https://www.tsmc.com/english/aboutTSMC/TSMC_Fabs',
  veldhoven: 'https://www.asml.com/en/careers/working-at-asml/netherlands/manufacturing',
  asml: 'https://ourbrand.asml.com/m/71076aaad607de4d/original/asml-2025-annual-report-us-gaap.pdf#page=17',
  icheon: 'https://news.skhynix.com/en/semiconductor-101-sk-hynix-on-where-chips-are-made-and-used/',
  xela: 'https://xelarobotics.com/press-release/xela-robotics-unlocks-enhanced-automation-for-humanoid-and-industrial-robots/',
  tokyo: 'https://xelarobotics.com/company-profile/',
  rls: 'https://www.renishaw.com/resourcecentre/download/case-study-pal-robotics-integrates-encoder-technology-into-biped-humanoid-to-achieve-balance--100333?userLanguage=en#page=2',
  faulhaber: 'https://www.faulhaber.com/en/motion/human-robot-collaboration/',
  infineon: 'https://www.infineon.com/partners/partner-news/2026/infineon-and-bonsystems',
  schunk: 'https://schunk.com/de/de/greiftechnik/spezialgreifer/svh/c/PGR_3161',
  realSense: 'https://www.realsenseai.com/press-release/at-automate-2026-realsense-unveils-the-d585-pro-and-perception-studio/',
  nagasaki: 'https://www.sony-semicon.com/en/news/2021/2021042001.html',
  gelSight: 'https://www.gelsight.com/gelsight-air-force-sbir-robotic-tactile-sensors/',
  pal: 'https://pal-robotics.com/blog/frequently-asked-questions/',
  shanghai: 'https://english.shanghai.gov.cn/en-Latest-WhatsNew/20240820/1b16be9d8e5f40aa84618e28a8f908c4.html',
  sanJose: 'https://www.figure.ai/careers',
  salem: 'https://www.agilityrobotics.com/content/agility-unveils-digit-5-humanoid-robot-built-for-cooperatively-safe-work-at-scale',
  catl: 'https://www.catl.com/en/news/6881.html',
  lg: 'https://news.lgensol.com/company-news/supplementary-stories/4778/',
  nvidia: 'https://www.nvidia.com/en-us/contact/',
  sachseln: 'https://www.maxongroup.com/en-gb/market-solutions/mobility-solutions/automotive',
  alcoa: 'https://www.alcoa.com/sustainability/environment/pdf/Alcoa-Baie-Comeau-ISO-45001.pdf#page=1',
  digitSim: 'https://www.agilityrobotics.com/content/agility-robotics-expands-relationship-with-nvidia',
  london: 'https://shadowrobot.com/contact-us-2/',
  dram: 'https://www.trendforce.com/presscenter/news/20261201-13333.html',
  rare: 'https://www.iea.org/reports/rare-earth-elements/executive-summary',
  agile: 'https://www.agile-robots.com/en/about-us/',
} as const

type Source = keyof typeof supplySources
type Evidence = readonly [stage: string, fact: string, source: Source]
type Branch = {
  id: string; label: string; part: PartId; main: string
  signal: string; basis?: string; scope: string; source: Source
  path: readonly string[]
  evidence: readonly Evidence[]
  implication: string
  domain?: 'materials' | 'energy' | 'compute'
}
type Group = { name: string; branches: readonly Branch[] }

export const boundary = 'Follow a branch while the next stage changes cost, achievable performance, the volume factories can build or the ability to replace a supplier. Stop at shared inputs such as grid electricity and transport fuel unless a specific limit is documented. Component value, market share and production capacity measure different things. No common importance score.'
export const mapScope = 'Illustrative industrial dependencies across different machines. An arrow shows a process or design dependency. Only named examples establish a link between companies. Location records distinguish production, development, corporate offices and national output. A headquarters gives no evidence of local production or IP ownership.'

export const supplyGroups = [
  { name: 'Motion', branches: [
    { id: 'drives', label: 'Actuators', part: 'motors', main: 'Hyundai Mobis · FAULHABER',
      signal: '>50% of parts value', scope: 'Typical humanoid · IEA citing the Financial Times', source: 'energy',
      path: ['Magnets', 'Motor', 'Actuator', 'Joint'],
      evidence: [
        ['In use', 'FAULHABER drives move the neck and forearms of IIT’s ergoCub.', 'faulhaber'],
        ['Announced', 'Hyundai Mobis agreed to supply actuators for Boston Dynamics’ Atlas.', 'mobis'],
        ['Alternative', 'maxon offers frameless motors for integration into a joint.', 'motor'],
      ],
      implication: 'An actuator includes more than its motor. Count the drive assembly once when comparing costs. Continuous torque under heat is the constraint.' },
    { id: 'magnets', label: 'Magnets', part: 'motors', main: 'Lynas · MP Materials · Shin-Etsu',
      signal: 'China 94%', basis: 'Sintered magnets', scope: 'World sintered permanent magnet production · 2024 · IEA', source: 'rare',
      path: ['Ore', 'Separation', 'Magnet', 'Motor'],
      evidence: [
        ['Mining', 'China mined 60% of magnet rare earths in 2024 and refined 91%.', 'rare'],
        ['Refining', 'Lynas separates oxides in Malaysia. MP Materials also operates a major refinery outside China.', 'diversity'],
        ['Magnets', 'Shin-Etsu, TDK, Daido and Proterial are Japanese magnet or alloy producers.', 'diversity'],
      ],
      implication: 'A new mine still needs separation and magnet production. The greatest geographic concentration comes at the last of these three stages.', domain: 'materials' },
    { id: 'reducers', label: 'Reducers', part: 'gears', main: 'Harmonic Drive · Nabtesco',
      signal: 'Nabtesco ≈60%', basis: 'Mid / large industrial', scope: 'Precision reducers for medium and large industrial robots · Nabtesco estimate, 2026', source: 'gears',
      path: ['Precision machining', 'Reduction gear', 'Joint'],
      evidence: [
        ['Capacity', 'Nabtesco lists 1.15 million units per year across Tsu, Hamamatsu and Changzhou.', 'gearPlants'],
        ['Small joints', 'Harmonic Drive offers miniature strain wave gears for tight spaces.', 'mini'],
        ['Partnership', 'Schaeffler and Humanoid announced work on strain wave actuators for the upper body.', 'schaeffler'],
      ],
      implication: 'An industrial reducer may be too heavy for a wrist. Comparable capacity for humanoid joints remains unknown.' },
    { id: 'feedback', label: 'Joint control', part: 'control', main: 'RLS · Infineon · Bonsystems',
      signal: 'Position & speed', scope: 'Unitree H1 joint control example', source: 'control',
      path: ['Encoder', 'Controller', 'Motor current', 'Torque'],
      evidence: [
        ['In use', 'PAL Robotics chose magnetic encoders from RLS for its REEM-C humanoid.', 'rls'],
        ['Development', 'Bonsystems and Infineon pair compact actuators with motor control and power electronics.', 'infineon'],
        ['Integration', 'Unitree’s control example corrects commanded torque for joint position and speed errors.', 'control'],
      ],
      implication: 'Position measured at the motor can miss how far a loaded transmission twists. Test the joint at its output.' },
  ] },
  { name: 'Handling', branches: [
    { id: 'hands', label: 'Hands', part: 'hands', main: 'Shadow Robot · SCHUNK',
      signal: '5 motors per finger', scope: 'Shadow DEX-EE · four joints per finger', source: 'dex',
      path: ['Small motors', 'Tendons', 'Finger joints'],
      evidence: [
        ['Tendons', 'Shadow Robot updates tendon force control 10,000 times per second per motor on DEX-EE.', 'dex'],
        ['Alternative', 'SCHUNK’s SVH hand uses nine drives and puts control electronics in the wrist.', 'schunk'],
        ['Wrist', 'Figure removed moving cables and a distribution board after forearm failures in the BMW pilot.', 'wrist'],
      ],
      implication: 'Moving the motors out of the fingers saves space. Friction and stretch make tendon force harder to reproduce after a change of direction.' },
    { id: 'touch', label: 'Touch', part: 'hands', main: 'XELA Robotics · GelSight',
      signal: 'Fingertip sensors', scope: 'Figure 03 fingertip sensing', source: 'figure',
      path: ['Contact sensors', 'Slip estimate', 'Grip control'],
      evidence: [
        ['In use', 'Figure 03 combines fingertip sensors with palm cameras.', 'figure'],
        ['Demonstration', 'XELA Robotics integrated uSkin sensors into robot hands and grippers.', 'xela'],
        ['Research', 'GelSight is developing compact fingertip sensors for grasping.', 'gelSight'],
      ],
      implication: 'A camera can lose sight of a contact point. A useful test is how often a slipping object is recovered without crushing it.' },
    { id: 'vision', label: 'Vision', part: 'vision', main: 'Sony · RealSense · Figure',
      signal: 'Sony 53%', basis: 'Sensor revenue', scope: 'World image sensor revenue excluding fingerprint sensors · 2024 · Sony estimate', source: 'sensors',
      path: ['Image sensor', 'Camera', 'Object pose'],
      evidence: [
        ['Production', 'Sony makes image sensors at its Nagasaki facility.', 'nagasaki'],
        ['Product', 'RealSense markets the D585 depth camera for humanoids and other robots.', 'realSense'],
        ['Integration', 'Figure 03 puts a camera in each palm to see objects during a grasp.', 'figure'],
      ],
      implication: 'The sensor market covers many industries. Neither Figure’s sensor supplier nor its share of camera costs follows from Sony’s revenue.' },
  ] },
  { name: 'Intelligence', branches: [
    { id: 'training', label: 'Training', part: 'training', main: 'NVIDIA · Agility · NEURA',
      signal: '10 → 60 h of demos', basis: 'Figure parcels', scope: 'Figure’s parcel handling experiment · 6.84 → 4.31 seconds per parcel', source: 'helix',
      path: ['Demonstrations', 'Simulation', 'Trained policy'],
      evidence: [
        ['In use', 'Agility Robotics uses NVIDIA Isaac Sim and Isaac Lab to develop Digit skills.', 'digitSim'],
        ['Simulation', 'NEURA Robotics trains in simulation. Hugging Face and Pollen Robotics use Isaac tools on Microduck.', 'thor'],
        ['Factories', 'ABB Robotics and KUKA use Omniverse libraries to simulate industrial systems.', 'thor'],
      ],
      implication: 'More simulated practice is valuable only if errors also fall on the physical machine. Compare retries on unseen objects.', domain: 'compute' },
    { id: 'models', label: 'Action models', part: 'model', main: 'DeepMind · Figure · PI',
      signal: '56% success', basis: 'Figure home trials', scope: 'Helix 2.5 · three chores in 30 unfamiliar homes · Figure trial', source: 'helix25',
      path: ['Images & instructions', 'Action model', 'Joint targets'],
      evidence: [
        ['Factory trial', 'Google DeepMind reports a bracket packing trial with Apptronik’s Apollo 2 at Mercedes-Benz.', 'gemini'],
        ['Specialists', 'Physical Intelligence combined experience from different specialists in π0.7.', 'pi07'],
        ['Deployment', 'Sereact uses NVIDIA GR00T to train its Cortex software for Universal Robots arms.', 'thor'],
      ],
      implication: 'After a missed grasp, a robot must notice the error and retry. A result from one task cannot predict success across other sites.' },
    { id: 'processors', label: 'Onboard AI', part: 'compute', main: 'NVIDIA · Agile Robots',
      signal: '40–130 W', basis: 'Jetson AGX Thor', scope: 'Jetson AGX Thor module power range · NVIDIA', source: 'thorSpec',
      path: ['Logic & memory', 'AI module', 'Motor commands'],
      evidence: [
        ['Reference', 'Agile Robots announced the Agile ONE SN with Jetson Thor and GR00T. Availability was planned for early 2027.', 'thor'],
        ['Development', 'Hexagon Robotics uses Thor for AEON perception. Bear Robotics uses it on KR1.', 'thor'],
        ['Safety', 'FORT Robotics, Agility and KION are integrating NVIDIA Halos. SICK is evaluating it.', 'thor'],
      ],
      implication: 'A faster model can add battery load and heat. Measure time from camera input to motion after the system warms up.', domain: 'compute' },
    { id: 'chips', label: 'Chipmaking', part: 'compute', main: 'TSMC · ASML · ZEISS',
      signal: 'TSMC 74%', basis: 'Foundry revenue', scope: 'Global chip foundry revenue · Q3 2026 · TrendForce', source: 'foundry',
      path: ['EUV optics', 'Lithography', 'Advanced logic'],
      evidence: [
        ['Optics', 'ZEISS makes optics in Oberkochen for its lithography partner ASML.', 'zeiss'],
        ['Equipment', 'ASML reports it is the only manufacturer of EUV lithography systems.', 'asml'],
        ['Memory', 'Separate DRAM market, Q3 2026 revenue shares · Samsung 37.8%, SK hynix 28.7%, Micron 20.6%.', 'dram'],
      ],
      implication: 'This route matters for advanced chips. Many motor controllers use older processes. Foundry revenue does not identify a robot’s fab.', domain: 'compute' },
  ] },
  { name: 'Production', branches: [
    { id: 'cells', label: 'Cells', part: 'power', main: 'CATL · LG Energy Solution',
      signal: 'China >80%', basis: 'Li-ion capacity', scope: 'Global lithium-ion cell manufacturing capacity · end 2025 · IEA', source: 'cells',
      path: ['Cell materials', 'Cells', 'Pack', 'Torso'],
      evidence: [
        ['In use', 'CATL powers the Galbot S1, which also works on CATL’s battery production lines.', 'catl'],
        ['Supply', 'LG Energy Solution reports supplying cylindrical cells to more than six robotics companies.', 'lg'],
        ['Integration', 'Figure built a 2.3 kWh pack into the torso of Figure 03.', 'pack'],
      ],
      implication: 'A factory may have capacity but lack cells that deliver the required peak current safely. Buyers must qualify the exact cell and pack.', domain: 'energy' },
    { id: 'charging', label: 'Charging', part: 'power', main: 'Boston Dynamics · UBTECH',
      signal: '4 h rated runtime', basis: 'Atlas', scope: 'Atlas · Boston Dynamics product specification', source: 'atlas',
      path: ['Power supply', 'Charging station', 'Spare pack'],
      evidence: [
        ['Atlas', 'Boston Dynamics specifies autonomous pack swaps for Atlas.', 'atlas'],
        ['Walker S2', 'UBTECH also advertises autonomous battery exchange.', 'walker'],
        ['Figure 03', 'Figure specifies wireless charging through the feet.', 'figure'],
      ],
      implication: 'Swapping shifts downtime to spare batteries and charging stations. The packs needed per robot depend on duty cycle and charge time.', domain: 'energy' },
    { id: 'frames', label: 'Structure', part: 'frame', main: 'Alcoa · Unitree · Figure',
      signal: 'China 61%', basis: 'Primary aluminium', scope: 'Primary aluminium smelter output · 2025 · USGS estimate, 45 of 74 Mt', source: 'aluminium',
      path: ['Smelting', 'Alloy', 'Casting', 'Frame'],
      evidence: [
        ['Input', 'Alcoa produces primary aluminium from alumina at Baie-Comeau in Québec.', 'alcoa'],
        ['Application', 'Unitree specifies aluminium alloy for its competition G1.', 'frame'],
        ['Process', 'Figure shifted from machining towards casting, stamping and moulding.', 'figure'],
      ],
      implication: 'Smelter output says little about precision casting capacity. A change to the frame can require new tooling.', domain: 'materials' },
    { id: 'factory', label: 'Assembly', part: 'assembly', main: 'Agility · Figure · AGIBOT',
      signal: '>80 checks per unit', basis: 'Figure BotQ', scope: 'BotQ factory · Figure report', source: 'botq',
      path: ['Parts', 'Assembly', 'Functional tests', 'Delivery'],
      evidence: [
        ['Design target', 'Agility rates RoboFab at up to 10,000 Digit robots per year at full capacity.', 'salem'],
        ['Demonstration', 'Figure reported an output pace of one robot per hour in April 2026.', 'botq'],
        ['Shipments', 'AGIBOT, Unitree and UBTECH together accounted for 74.7% of worldwide Q3 2026 humanoid shipments.', 'tracker'],
      ],
      implication: 'A demonstrated hourly pace and a plant’s rated annual capacity answer different questions. Neither establishes sustained shipments.' },
  ] },
] as const satisfies readonly Group[]

export type BranchId = typeof supplyGroups[number]['branches'][number]['id']
export const supplyBranches = supplyGroups.flatMap<Branch>(group => group.branches)

export type SupplyPlace = {
  iso: string; name: string
  records: readonly (readonly [type: 'Plant' | 'Mine' | 'HQ' | 'Research' | 'Output' | 'Capacity' | 'Office', activity: string, source: Source, branches: readonly BranchId[]])[]
}

export const supplyPlaces: readonly SupplyPlace[] = [
  { iso: '036', name: 'Australia', records: [
    ['Mine', 'Lynas · Mt Weld rare earths', 'lynas', ['magnets']],
  ] },
  { iso: '124', name: 'Canada', records: [
    ['Plant', 'Alcoa · Baie-Comeau aluminium smelter', 'alcoa', ['frames']],
  ] },
  { iso: '156', name: 'China', records: [
    ['Output', '60% of mining and 91% of refining for magnet rare earths, 94% of sintered magnets · 2024', 'rare', ['magnets']],
    ['Plant', 'Nabtesco · Changzhou precision reducers', 'gearPlants', ['reducers']],
    ['Plant', 'AGIBOT · Shanghai humanoid factory', 'shanghai', ['factory']],
    ['Output', '61% of primary aluminium · 2025', 'aluminium', ['frames']],
    ['Capacity', 'Over 80% of world lithium-ion manufacturing capacity · 2025', 'cells', ['cells']],
  ] },
  { iso: '276', name: 'Germany', records: [
    ['Plant', 'ZEISS · Oberkochen EUV optics', 'zeiss', ['chips']],
    ['HQ', 'Agile Robots · Munich', 'agile', ['processors']],
  ] },
  { iso: '380', name: 'Italy', records: [
    ['Research', 'IIT and INAIL · ergoCub development in Genoa and Rome', 'faulhaber', ['drives']],
  ] },
  { iso: '392', name: 'Japan', records: [
    ['Plant', 'Nabtesco · Tsu and Hamamatsu precision reducers', 'gearPlants', ['reducers']],
    ['Plant', 'Shin-Etsu · Takefu rare earth magnets', 'shin', ['magnets']],
    ['Plant', 'Sony · Nagasaki image sensors', 'nagasaki', ['vision']],
    ['Office', 'XELA Robotics · Tokyo', 'tokyo', ['touch']],
  ] },
  { iso: '458', name: 'Malaysia', records: [
    ['Plant', 'Lynas · separation of rare earth oxides', 'lynas', ['magnets']],
  ] },
  { iso: '528', name: 'Netherlands', records: [
    ['Plant', 'ASML · Veldhoven EUV machine assembly', 'veldhoven', ['chips']],
  ] },
  { iso: '410', name: 'South Korea', records: [
    ['Plant', 'SK hynix · Icheon DRAM fabrication', 'icheon', ['chips']],
  ] },
  { iso: '724', name: 'Spain', records: [
    ['Office', 'PAL Robotics · Barcelona', 'pal', ['feedback']],
    ['Office', 'Shadow Robot · Madrid', 'london', ['hands']],
  ] },
  { iso: '756', name: 'Switzerland', records: [
    ['HQ', 'maxon · Sachseln', 'sachseln', ['drives']],
  ] },
  { iso: '158', name: 'Taiwan', records: [
    ['Plant', 'TSMC · Hsinchu and Tainan wafer fabrication', 'fabs', ['chips']],
  ] },
  { iso: '826', name: 'UK', records: [
    ['HQ', 'Shadow Robot · London', 'london', ['hands']],
  ] },
  { iso: '840', name: 'US', records: [
    ['Plant', 'MP Materials · Fort Worth magnet production', 'mp', ['magnets']],
    ['Plant', 'Agility Robotics · Salem, Oregon, Digit assembly', 'salem', ['factory']],
    ['Research', 'Agility Robotics · Fremont hardware and AI development', 'salem', ['training']],
    ['HQ', 'Figure · San Jose', 'sanJose', ['charging', 'models', 'touch']],
    ['Office', 'NVIDIA · Santa Clara', 'nvidia', ['processors', 'training']],
  ] },
] as const satisfies readonly SupplyPlace[]
