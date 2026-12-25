import type { PartId, Source } from './robot-atlas.ts'

// Model tests use different robots, tasks and denominators. Do not pool their percentages.
export const modelHistory = [
  ['2022', 'Google · RT-1', 'One controller, many instructions', '13 robots collected over 130,000 episodes in 17 months. RT-1 followed 97% of familiar instructions and 76% of unseen ones in Google’s tests.', 'rt1'],
  ['2023', 'DeepMind · RT-2', 'Web training reaches the arm', 'The model represents robot actions as tokens alongside language. In a separate set of unseen scenarios, success rose from RT-1’s 32% to 62%.', 'rt2'],
  ['2023', 'Open X-Embodiment', 'Training across machines', 'Data from 22 robot types. Across five labs, RT-1-X averaged a 50% relative improvement over controllers trained independently.', 'rtx'],
  ['Feb 2025', 'Figure · Helix', 'Two control speeds', 'One model interprets scenes and words 7–9 times a second. A second updates upper-body actions 200 times a second so the arm can respond between decisions.', 'helix1'],
  ['Apr 2025', 'Physical Intelligence · π0.5', 'Transfer between homes', 'Training mixed web examples, robot commands and demonstrations from different machines. The team tested tidying rooms in homes outside training.', 'pi05'],
  ['Nov 2025', 'Physical Intelligence · π*0.6', 'Specialists learn from mistakes', 'Task-specific training used autonomous attempts and corrections. One run assembled and labelled 59 boxes. When two blanks stuck together, the robot had to return one.', 'specialist'],
  ['Jan 2026', 'Figure · Helix 02', 'Balance joins manipulation', 'A new 1,000 Hz controller coordinated the body under the 200 Hz policy. Figure showed four minutes of unloading and reloading a dishwasher without resets.', 'kitchen'],
  ['Apr 2026', 'Physical Intelligence · π0.7', 'Specialist skills in one model', 'PI trained one model on experience from its specialists. It reports matching or beating them on laundry, espresso and box folding. All three skills were represented in training.', 'pi07'],
  ['Sep 2026', 'Figure · Helix 2.5', 'Unseen homes and objects', 'One tuned model per chore. Figure held architecture and task data fixed. Pretraining raised complete success from 9% to 56% across tidying, towel folding and bed making.', 'helix25'],
  ['Nov 2026', 'DeepMind · Gemini Robotics 2.5', 'Tracking the job separately', 'One model tracked progress while another moved Apollo 2’s arms. Mercedes bracket packing reached 96%. On a separate test, folding trousers reached only 40%.', 'gemini'],
  ['Nov 2026', 'NVIDIA · GR00T 2', 'Local demonstrations', 'Across 50 tasks new to the target robot, success rose from 40% to 71% with one demonstration per task and 95% with five. NVIDIA reports 30 minutes of tuning on one RTX 5090.', 'gr2'],
  ['Dec 2026', 'Physical Intelligence · π1', 'Longer sequences', 'The model learned actions alongside video, images and text. PI ran over 10,000 evaluation episodes across model versions. The task length at 50% progress rose roughly tenfold over π0.7.', 'pi1'],
] as const satisfies readonly (readonly [string,string,string,string,Source])[]

export const horizon = {
  source: 'pi1',
  series: [['π0.5','8 s'], ['π0.7','39 s'], ['π1','just under 7 min']],
  definition: 'Physical Intelligence fits task progress against the time an expert takes to operate the same robot. These are the task lengths at 50% progress. A robot can reach that mark without finishing the job.',
}

type Change = readonly [string, string, Source]
export const partHistory = {
  vision: [
    ['2005', 'ASIMO timed handoffs using a head camera and wrist forces.', 'tray'],
    ['2025', 'Figure 03 added palm cameras and reports a fourfold reduction in camera latency.', 'figure'],
  ],
  compute: [
    ['1996', 'Honda P2 carried the computer and power supply on board.', 'p2'],
    ['2025', 'Jetson AGX Thor brought 128 GB of memory to an onboard module with a 40–130 W power range.', 'thorSpec'],
  ],
  power: [
    ['2025', 'Figure built a 2.3 kWh pack into the load-bearing torso.', 'pack'],
    ['2026', 'Atlas can exchange its own pack at a station, moving charging time off the robot.', 'atlas'],
  ],
  wrist: [
    ['2005', 'Wrist sensors let ASIMO adjust how hard it pushed a moving cart.', 'tray'],
    ['2025', 'After the BMW pilot, Figure connected each wrist controller directly to the main computer.', 'wrist'],
  ],
  hands: [
    ['2011', 'Honda added palm touch and force sensing in individual fingers.', 'pour'],
    ['2019', 'New tensioners extended mean time between tendon failures 5–10× on OpenAI’s cube hand.', 'handStudy'],
  ],
  frame: [
    ['2004', 'Honda paired lighter, stiffer legs with faster motors for running.', 'run'],
    ['2025', 'Figure replaced many machined parts with cast, moulded or stamped parts for volume production.', 'figure'],
  ],
  motors: [
    ['2004', 'ASIMO needed faster motor response to push off and absorb landing shocks.', 'run'],
    ['2025', 'Figure reports twice the actuator speed on Figure 03. Sustained torque at that speed remains unclear.', 'figure'],
  ],
  gears: [
    ['1955', 'Musser applied for a patent on strain wave gearing. A flexing gear makes large reductions compact.', 'gearHistory'],
    ['Current', 'Harmonic Drive packages a size 3 reducer as a miniature unit. Size alone says little about stiffness.', 'gear'],
  ],
  training: [
    ['2022', 'RT-1 collected over 130,000 episodes on a fleet of 13 robots.', 'rt1'],
    ['2026', 'GR00T 2 reused earlier training to adapt with five local demonstrations per task.', 'gr2'],
  ],
  model: [
    ['2023', 'RT-2 learned to emit actions as tokens alongside language.', 'rt2'],
    ['2026', 'π0.7 combined skills developed by separate specialists in one policy.', 'pi07'],
  ],
  control: [
    ['2004', 'ASIMO adjusted torso posture to counter slipping and spinning during running.', 'run'],
    ['2026', 'Helix 02 added a learned 1 kHz balance and contact controller beneath its movement model.', 'kitchen'],
  ],
  assembly: [
    ['2025', 'Figure redesigned parts and brought critical module assembly in-house.', 'figure'],
    ['2026', 'BotQ demonstrated one completion per hour and reported over 80% first-pass yield at final inspection.', 'botq'],
  ],
} as const satisfies Record<PartId, readonly [Change, Change]>

// Company-wide production milestones and one factory's line metrics have different scopes.
export const factoryReports = {
  agibot: {
    scope: 'AGIBOT · Cumulative robots built across models',
    milestones: [
      { month: 'Jan 2025', robots: 1_000, source: 'agibotHistory' },
      { month: 'Dec 2025', robots: 5_000, source: 'agibot5000' },
      { month: 'Mar 2026', robots: 10_000, source: 'agibotHistory' },
      { month: 'Jun 2026', robots: 15_000, source: 'agibotHistory' },
      { month: 'Sep 2026', robots: 20_000, source: 'agibotHistory' },
    ],
    reading: 'From December 2025 to September 2026, AGIBOT reported another 5,000 robots about every three months.',
  },
  figure: {
    scope: 'Figure 03 · BotQ factory, April 2026',
    source: 'botq',
    results: [
      ['Robots delivered to date', '>350'],
      ['Time between robots on the line', '1 day → 1 hour'],
      ['Workstations', '>150'],
      ['Battery packs passing on the first try', '99.3%'],
      ['Robots passing final inspection on the first try', '>80%'],
    ],
    reading: 'Figure demonstrated one robot per hour. It did not report how long it sustained that pace.',
  },
} as const

export const factoryEvidence = [
  ['Toyota Texas', 'Production began in 2006. Around 4,000 employees and over 20 on-site suppliers support a line completing nearly one vehicle per minute.', 'toyota'],
  ['Figure BotQ', 'In April 2026 Figure reported going from one per day to one per hour in under 120 days. Supplier quality and cycle time were its biggest challenges. More than 150 workstations feed the lines.', 'botq'],
] as const satisfies readonly (readonly [string, string, Source])[]

export const siMechanisms = [
  ['Learning a station', 'Five demonstrations per task raised GR00T 2 success to 95% on its test set.', 'gr2',
    'An SI system could infer the task from a work order, design its own practice cases and ask for demonstrations only where it fails.',
    'Test at a new site. Count setup hours, failed jobs and time spent teaching the robot.'],
  ['Recovering from mistakes', 'A specialist learned to return an extra box blank when two stuck together.', 'specialist',
    'SI could search incident logs for recurring faults, reproduce each fault in simulation and train a recovery action. A separate model checks whether the fix worked.',
    'Replay unseen faults on real machines. Count retries against line speed and log every human reset.'],
  ['Hardware lifetime', 'Figure identified the forearm as its main hardware failure point at BMW.', 'wrist',
    'SI could fit thermal and fatigue models to failures and search cable routes, materials and joint loads together. Accelerated wear tests would reject bad simulations.',
    'Compare failures per operating hour at the same payload. New tooling and endurance tests still take time.'],
  ['Factory output', 'BotQ reports over 80 checks per unit and over 80% final first-pass yield.', 'botq',
    'SI could trace failed tests to supplier lots and redesign fixtures. Expanding output still requires capital, installed lines and qualified suppliers.',
    'Measure sustained good units per line and rework hours. Faster design alone leaves the factory growth rate unchanged.'],
] as const satisfies readonly (readonly [string,string,Source,string,string])[]
