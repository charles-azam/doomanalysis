import { reading, sources, vendors } from '../robotics.ts'

export const root = '/technologies/robotics/'
export const companyUrl = (id: string) => root + 'companies/' + id + '/'
export const topicUrl = (id: string) => root + 'topics/' + id + '/'
export const dataUrl = root + 'data/'
export const timelineUrl = root + 'timeline/'
export const reviewDate = '16 December 2026'

export const references = {
  ...sources,
  atlas: 'https://bostondynamics.com/wp-content/uploads/2026/01/atlas-spec-sheet.pdf#page=2',
  apollo: 'https://apptronik.com/news-collection/apptronik-demonstrates-humanoid-robot-apollo-at-imts',
  figure03: 'https://www.figure.ai/figure',
  digit: 'https://investors.agilityrobotics.com/static-files/c3a4fa2a-84e6-4161-aa38-a69449b42139#page=71',
  unitree: 'https://www.unitree.com/g1/',
  agibot: 'https://www.agibot.com/products/A2',
  ubtech: 'https://owebsite-cdn.ubtrobot.com/resources/file/2026/04/21/797179114676293.pdf#page=8',
  tesla: 'https://ir.tesla.com/_flysystem/s3/sec/000162828026066738/tsla-20261021-gen.pdf#page=9',
  hyundai: 'https://www.hyundaimotorgroup.com/en/news/hyundai-motor-group-announces-ai-robotics-strategy--to-lead-human-centered-robotics-era-at-ces-2026',
  rt2test: 'https://deepmind.google/blog/rt-2-new-model-translates-vision-and-language-into-action/',
  density: 'https://ifr.org/downloads/press_docs/DE-2026-NOV-12-IFR_Pressemeldung_Roboterdichte.pdf#page=2',
  installations: 'https://ifr.org/img/worldrobotics/Executive_Summary_WR_2026_-_Industrial_Robots.pdf#page=4',
}
type Source = keyof typeof references

// Keep named models separate even if their makers report results under a common brand.
export const machines = [
  { id: 'a2', maker: 'agibot', name: 'A2', height: '169 cm', mass: '69 kg', load: '—', runtime: '2 h', price: '—', source: 'agibot', note: 'The A2 supports battery swaps. The listed runtime gives no load profile.' },
  { id: 'g1', maker: 'unitree', name: 'G1', height: '132 cm', mass: '≈35 kg', load: '≈2 kg per arm', runtime: '≈2 h', price: '$13,500', source: 'unitree', note: 'Base G1, including battery. Starting price excludes tax and shipping. The EDU variant has a different arm rating.' },
  { id: 'walker', maker: 'ubtech', name: 'Walker S2', height: '—', mass: '—', load: '—', runtime: '—', price: '—', source: 'ubtech', note: 'UBTECH describes autonomous battery changes. Continuous operation also requires charged spares and reliable swaps.' },
  { id: 'digit', maker: 'agility', name: 'Digit 4', height: '—', mass: '—', load: '≈15.9 kg carry', runtime: '4 h', price: '—', source: 'digit', note: 'Digit 4 can return to charge. Count charging time when estimating work per shift.' },
  { id: 'digit5', maker: 'agility', name: 'Digit 5', height: '181 cm', mass: '129 kg', load: '22.7 kg repeat lift', runtime: '90 min', price: '—', source: 'digit5', note: 'Announced specifications. Agility expects a nine-minute charge. Check actual time away from tasks at customer sites.' },
  { id: 'figure02', maker: 'figure', name: 'Figure 02', height: '—', mass: '—', load: '—', runtime: '—', price: '—', source: 'figure', note: 'BMW’s pilot used this generation. The length of a scheduled shift does not establish battery endurance.' },
  { id: 'figure03', maker: 'figure', name: 'Figure 03', height: '≈173 cm', mass: '61 kg', load: '20 kg payload', runtime: '5 h', price: '—', source: 'figure03', note: 'Figure lists a payload and runtime separately. Duration at full load remains open.' },
  { id: 'apollo', maker: 'apptronik', name: 'Apollo', height: '172 cm', mass: '≈72.6 kg', load: '≈24.9 kg lift', runtime: '4 h', price: '—', source: 'apollo', note: 'The rating applies to one battery pack on Apollo. Mercedes tested a later model.' },
  { id: 'apollo2', maker: 'apptronik', name: 'Apollo 2', height: '—', mass: '—', load: '—', runtime: '—', price: '—', source: 'gemini', note: 'Google gives a task success rate for the Mercedes pilot. The article leaves the hardware ratings open.' },
  { id: 'atlas', maker: 'boston', name: 'Atlas', height: '190 cm', mass: '90 kg', load: '30 kg sustained', runtime: '4 h / 2 h heavy', price: '—', source: 'atlas', note: 'The spec sheet distinguishes 50 kg briefly, 30 kg sustained and 20 kg one-handed. Heavy lifting halves rated runtime.' },
  { id: 'optimus', maker: 'tesla', name: 'Optimus', height: '—', mass: '—', load: '—', runtime: '—', price: '—', source: 'tesla', note: 'Tesla reports the start of manufacturing in Fremont. Its capacity table gives no annual unit figure.' },
] as const
export type Machine = typeof machines[number]

export const topics = [
  {
    id: 'vision-language-action', subject: reading[0],
    answer: 'Web training helps the model recognise objects and interpret instructions. Robot demonstrations connect those ideas to movements the machine can actually make.',
    mechanism: 'Imagine asking a robot to pick up the item you would use to drive in a nail. Recognising a hammer narrows the choice. The controller still needs a reachable grip, a direction and a way to close the fingers. RT-2 encoded movements as tokens and trained on robot demonstrations alongside images and text.',
    result: 'In Google’s unfamiliar scenarios, RT-1 succeeded 32% of the time and RT-2 reached 62%. The comparison covers the whole model change. It cannot isolate how much came from language alone.',
    evidence: 'rt2test', attribution: 'Google DeepMind · RT-2 evaluation',
    limit: 'A model can recognise the right tool while lacking the motion needed to use it. A useful next test holds the arm, camera and task fixed and changes only the training data.',
    test: 'Count demonstrations needed to reach the same success rate at an unfamiliar workstation. Fewer demonstrations would reduce setup costs at each new site.',
    related: ['imitation', 'touch'], system: '/compute/', systemName: 'Computing hardware',
  },
  {
    id: 'imitation', subject: reading[1],
    answer: 'A demonstration shows the robot what to do in the states the operator visited. To learn recovery it also needs examples of awkward states, or a way to practise from them.',
    mechanism: 'A person shows how to turn packages until a barcode faces the scanner. The model learns to predict the next movement from camera images. If its grip slips, the next image may look unlike any successful demonstration. A useful training set includes corrections from those positions.',
    result: 'Figure compared roughly 10 and 60 hours of demonstrations with model architecture held fixed. Average time per package fell from 6.84 to 4.31 seconds. Barcode success rose from 88.2% to 94.4%.',
    evidence: 'training', attribution: 'Figure · Helix package handling',
    limit: 'An unreadable barcode may require a second pass. These measurements do not say how often a person took over, or whether the same gains transfer to a different warehouse.',
    test: 'Give two sites the same training budget. Count accepted packages per paid hour, including the time spent recording corrective demonstrations.',
    related: ['reinforcement', 'vision-language-action'], system: '/ai/', systemName: 'Artificial intelligence',
  },
  {
    id: 'reinforcement', subject: reading[2],
    answer: 'A robot can learn to balance by trying movements in simulation and receiving a score. A real robot then reveals which assumptions about contact and motion were wrong.',
    mechanism: 'A simulated walker tries a step, gets feedback on movement and balance, then adjusts its policy. Changing friction and delays during practice can prevent dependence on a single ideal floor. A second simulator offers a check before hardware trials.',
    result: 'The Humanoid-Gym authors trained walking policies in simulation and ran them on RobotEra’s XBot-S and XBot-L without additional training on those machines.',
    evidence: 'simulation', attribution: 'Humanoid-Gym · research preprint',
    limit: 'Walking on two robot designs establishes a narrow kind of transfer. Carrying an uneven load, turning on a wet floor and safely recovering from a stumble need their own tests.',
    test: 'Run the same route with unfamiliar loads and surfaces. Measure trips completed without a fall or human reset, and the hours of real practice needed.',
    related: ['actuators', 'imitation'], system: '/compute/', systemName: 'Simulation and compute',
  },
  {
    id: 'touch', subject: reading[3],
    answer: 'A glass can start slipping at the edge of a fingertip while its centre still holds. A tactile sensor can see that local change before the whole object slides.',
    mechanism: 'In GelSight, a camera looks inside a soft fingertip. A pattern of markers moves as the surface deforms. If some regions slide while others remain stuck, the controller has a reason to adjust its grip.',
    result: 'MIT researchers demonstrated detection of early slip using deformation at the contact surface. They also measured how the forces changed as objects pressed and slid against the sensor.',
    evidence: 'tactile', attribution: 'Yuan and colleagues · GelSight study',
    limit: 'Detecting slip is one step. The controller must react in time, apply enough force and avoid crushing a fragile object. A sensor that wears out often can erase the savings.',
    test: 'Compare the same hand with and without tactile feedback. Track damaged objects, drops and sensor replacements for an identical mix of goods.',
    related: ['actuators', 'vision-language-action'], system: '/robots/#fact-sony_sensor_share', systemName: 'Image sensor suppliers',
  },
  {
    id: 'actuators', subject: reading[4],
    answer: 'An actuator turns energy into movement. A short lift tests peak force. Repeated work also tests cooling, cables, gears and motor electronics.',
    mechanism: 'The shoulder must produce more torque when the hand holds the same load farther away. Repeating the movement heats the motor. The machine may have to slow down or rest even when a single lift looks easy.',
    result: 'Figure identified the forearm as the main hardware failure point at BMW. For Figure 03 it changed the wrist electronics and removed a distribution board and moving cables.',
    evidence: 'figure', attribution: 'Figure · BMW deployment report',
    limit: 'A design change gives a reason to expect improvement. The report gives no matched failure rates for both machines under the same load.',
    test: 'Compare accepted lifts between repairs and minutes out of service per repair. For large fleets, also check whether motor and magnet suppliers can increase output.',
    related: ['touch', 'reinforcement'], system: '/robots/#fact-magnets_china', systemName: 'Permanent magnet supply',
  },
  {
    id: 'charging', subject: reading[5],
    answer: 'Yes, if shorter charging stops more than offset the shorter runs. Compare minutes working with the full time needed to run, return to the dock, wait, charge and resume.',
    mechanism: 'Divide run time by run time plus charge time. For a machine that runs 90 minutes and charges for 9, the ideal share of time available is 90 ÷ 99, or about 91%. A robot that runs twice as long as it charges can be available for at most 2 ÷ 3, or 67%, under the same assumptions.',
    result: 'Agility reports a 2-to-1 run-to-charge ratio for Digit 4 and announced 10-to-1 for Digit 5. Over many cycles that would raise the theoretical working time from 16 to about 21.8 hours per day. The newer machine’s figures are design specifications.',
    evidence: 'digit5', attribution: 'Agility Robotics · September 2026 announcement',
    limit: 'This calculation assumes continuous demand, immediate docking and no downtime except charging. A queue of robots sharing one charger or a heavier load can consume that advantage.',
    test: 'At the same warehouse, count accepted moves per robot per day. Record time spent walking to the charger, waiting and returning to the job separately.',
    related: ['actuators','reinforcement'], system: '/robots/#fact-li_ion_china_share', systemName: 'Battery cell production',
  },
] as const
type TopicId = typeof topics[number]['id']

export const companies = [
  { id: 'agibot', name: 'AGIBOT', role: 'Service and industrial robots', detail: 'Counterpoint identifies visitor guidance and service deployments as important outlets. The A2 specification also describes a replaceable battery.', question: 'How much of the fleet performs industrial work at customer sites?', source: 'tracker', topics: ['reinforcement','actuators','charging'] },
  { id: 'unitree', name: 'Unitree', role: 'Research platforms', detail: 'Counterpoint identifies the G1 family as the main contributor to shipments. Research and entertainment buyers can use a robot without running a production shift.', question: 'How many research purchases turn into repeat orders for operational work?', source: 'tracker', topics: ['reinforcement','imitation'] },
  { id: 'ubtech', name: 'UBTECH', role: 'Service and industrial robots', detail: 'Counterpoint links the quarter’s growth to public-facing robots. The Walker S2 is a separate industrial product with automatic battery exchange.', question: 'What fraction of scheduled working time remains after charging, swaps and maintenance?', source: 'tracker', topics: ['actuators','reinforcement','charging'] },
  { id: 'booster', name: 'Booster Robotics', role: 'Education and competitions', detail: 'Counterpoint describes demand from developers, educational buyers and robot competitions. These buyers value the ability to program the machine themselves.', question: 'Which skills developed in competitions transfer to paid work?', source: 'tracker', topics: ['reinforcement','imitation'] },
  { id: 'galbot', name: 'Galbot', role: 'Retail and pharmacy', detail: 'Counterpoint describes pharmacy and automated retail deployments in China. Frequent changes in the products on the shelves make this a useful test of generalisation.', question: 'How many orders can the system fill without help when the product mix changes?', source: 'tracker', topics: ['vision-language-action','touch'] },
  { id: 'agility', name: 'Agility Robotics', role: 'Warehouse handling', detail: 'GXO pays for a service that includes the robot and fleet software. In Georgia the machine moves containers from existing automation onto conveyors.', question: 'Can the next warehouse start operating with fewer engineering hours?', source: 'gxo', topics: ['reinforcement','actuators','charging'] },
  { id: 'figure', name: 'Figure', role: 'Manipulation and assembly', detail: 'The BMW pilot tested sheet-metal loading. A separate Helix experiment measured package sorting as training data increased. Each answers a different question about labour savings.', question: 'Did the wrist changes reduce downtime at the same cycle speed?', source: 'figure', topics: ['imitation','actuators','touch'] },
  { id: 'apptronik', name: 'Apptronik', role: 'Factory handling', detail: 'At Mercedes-Benz the Apollo 2 hardware used Google’s models for task tracking and arm control. A result for the combined system cannot isolate the contribution of either company.', question: 'Can the skill move to a new line without additional demonstrations?', source: 'gemini', topics: ['vision-language-action','imitation'] },
  { id: 'boston', name: 'Boston Dynamics', role: 'Industrial manipulation', detail: 'Hyundai plans to start Atlas on parts sequencing before moving to assembly. The latter introduces tighter tolerances for contact and placement.', question: 'How often can Atlas repeat the same lift before a battery change or repair?', source: 'hyundai', topics: ['actuators','touch','charging'] },
  { id: 'tesla', name: 'Tesla', role: 'Humanoid manufacturing', detail: 'Tesla’s third-quarter report describes early Optimus production in California and construction in Texas. It does not report installed annual capacity for either line.', question: 'How many finished robots are accepted for work outside the manufacturing line?', source: 'tesla', topics: ['actuators','imitation'] },
  { id: 'deepmind', name: 'Google DeepMind', role: 'Robot control models', detail: 'Google separates tracking a multistep job from predicting movements. The Mercedes-Benz pilot paired those functions on Apptronik hardware.', question: 'Can the same model control another robot at the same success rate?', source: 'gemini', topics: ['vision-language-action','reinforcement'] },
] as const satisfies readonly { id: string; name: string; role: string; detail: string; question: string; source: Source; topics: readonly TopicId[] }[]
export type Company = typeof companies[number]
export const company = (id: string) => companies.find((entry) => entry.id === id)!
export const topic = (id: string) => topics.find((entry) => entry.id === id)!
export const shareOf = (name: string) => vendors.find((vendor) => vendor.name === name)?.share

export const deployments = [
  { id: 'gxo', customer: 'GXO', maker: 'agility', model: 'Digit', task: 'Move containers to conveyors', result: 'Over 100,000 containers', scope: 'Commercial · Flowery Branch', unknown: 'Hours per machine', source: 'gxo' },
  { id: 'bmw', customer: 'BMW', maker: 'figure', model: 'Figure 02', task: 'Load sheet metal', result: 'Over 90,000 parts in about 1,250 hours', scope: 'Pilot · Spartanburg', unknown: 'Actual resets per shift', source: 'bmw' },
  { id: 'mercedes', customer: 'Mercedes-Benz', maker: 'apptronik', model: 'Apollo 2', task: 'Pick and pack brackets', result: '96% task success', scope: 'Pilot · Google DeepMind', unknown: 'Time spent on retries', source: 'gemini' },
] as const satisfies readonly { id:string; customer:string; maker:Company['id']; model:string; task:string; result:string; scope:string; unknown:string; source:Source }[]

// IFR World Robotics 2026, 2025 industrial robot stock per 10,000 manufacturing employees.
export const countries = [
  ['South Korea', 1066], ['Singapore', 873], ['Germany', 469], ['Japan', 452], ['Sweden', 392],
  ['Denmark', 352], ['United States', 323], ['Switzerland', 307], ['France', 197], ['China', 193],
] as const

export const milestones = [
  { id: 'q3', date: '3 Dec 2026', kind: 'Market estimate', title: 'Services drive the increase in shipments', detail: 'Counterpoint estimates over 16,000 units shipped in Q3. Most of the additional volume came from service and guidance tasks. Counting every shipment as a factory worker would overstate labour substitution.', source: 'tracker', link: dataUrl + '#companies', label: 'Shipment leaders' },
  { id: 'apollo', date: '10 Nov 2026', kind: 'Pilot result', title: 'Apollo 2 packs parts at Mercedes-Benz', detail: 'Google reports 96% task success. Separate models tracked the job and controlled the arms. The missing measure is human help per accepted part.', source: 'gemini', link: topicUrl('vision-language-action'), label: 'How the model works' },
  { id: 'gxo', date: '26 Oct 2026', kind: 'Customer report', title: 'GXO reports over 100,000 containers moved', detail: 'The Georgia deployment led to an agreement covering two more warehouses. The agreement gives us a test of repeatability when those sites open.', source: 'gxo', link: companyUrl('agility'), label: 'Agility Robotics' },
  { id: 'optimus', date: 'Oct 2026', kind: 'Company filing', title: 'Tesla reports initial production in Fremont', detail: 'The California line entered production. Tesla still lists the Texas line under construction. No annual Optimus capacity is given for either line.', source: 'tesla', link: companyUrl('tesla'), label: 'Tesla' },
  { id: 'digit5', date: '15 Sep 2026', kind: 'Product announcement', title: 'Agility sets out a faster charging cycle', detail: 'Agility expects Digit 5 to run for 90 minutes and charge in nine. The ratio improves even though the time on a single charge falls.', source: 'digit5', link: topicUrl('charging'), label: 'Compare the charging cycles' },
  { id: 'bmw', date: '19 Nov 2025', kind: 'Pilot result', title: 'Figure identifies a weak point in the forearm', detail: 'After its work at BMW, Figure simplified the wrist electronics in the next generation. The next comparison needs time between failures on the same job.', source: 'figure', link: topicUrl('actuators'), label: 'Actuator reliability' },
  { id: 'sorting', date: '7 Jun 2025', kind: 'Training trial', title: 'More demonstrations improve parcel handling', detail: 'Figure reports a decrease from 6.84 to 4.31 seconds per package as demonstration time rose from 10 to 60 hours.', source: 'training', link: topicUrl('imitation'), label: 'Imitation learning' },
] as const

export const commitments = [
  { id: 'warehouses', date: 'Early 2027', maker: 'agility', claim: 'GXO expects Digit 4 to start work in Statesville and Lebanon.', resolve: 'A customer report confirms routine handling at both locations.', source: 'gxo' },
  { id: 'access', date: 'First half of 2027', maker: 'agility', claim: 'Agility expects early customers to receive Digit 5.', resolve: 'A named customer confirms receipt of the new model.', source: 'digit5' },
  { id: 'launch', date: 'End of 2027', maker: 'agility', claim: 'Agility expects general availability of Digit 5.', resolve: 'Orders are open beyond the early access programme with confirmed delivery terms.', source: 'digit5' },
  { id: 'sorting', date: '2028', maker: 'boston', claim: 'Hyundai plans to use Atlas for parts sequencing.', resolve: 'A plant reports Atlas sorting parts in normal production.', source: 'hyundai' },
  { id: 'assembly', date: '2030', maker: 'boston', claim: 'Hyundai plans to extend Atlas to component assembly.', resolve: 'A plant reports completed assemblies and the share that pass inspection.', source: 'hyundai' },
] as const

export const constraints = [
  { name: 'Training at a new site', question: 'How many demonstrations does a new job take?', metric: 'Operator hours to reach the same success rate', topic: 'imitation' },
  { name: 'Recognising new objects', question: 'Can the robot use an unfamiliar part?', metric: 'Success on held-out objects', topic: 'vision-language-action' },
  { name: 'Keeping balance', question: 'Will a simulated walk transfer to a loaded robot?', metric: 'Routes completed without help', topic: 'reinforcement' },
  { name: 'Grip and recovery', question: 'Can it fix a bad grasp before dropping an object?', metric: 'Drops and damaged items per batch', topic: 'touch' },
  { name: 'Charging and queues', question: 'How much of a day can a robot actually work?', metric: 'Accepted moves per robot per day', topic: 'charging' },
  { name: 'Wear and heat', question: 'Can the wrist repeat the lift for a full shift?', metric: 'Accepted lifts between repairs', topic: 'actuators' },
] as const
