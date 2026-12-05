import type { Domain, Fact, RobotFigures, RobotInputs } from '../../model/domain.ts'

/**
 * Robots: what a given number of humanoid robots would take from the rest of the economy.
 * Data only: sentences quoted word for word from Wikipedia at a pinned revision (CC BY-SA 4.0), and three
 * figures Wikipedia does not give, restated from the maker or the trade body. Nothing here is generated.
 * `npm run facts` re-reads the articles and reports every quoted sentence that has changed.
 */
const facts: Fact[] = [
  {
    id: 'robots_in_operation',
    label: 'Industrial robots in operation',
    value: 4_663_698,
    unit: 'robots',
    written: '4,663,698',
    text: 'In the year 2024, an estimated 4,663,698 industrial robots were in operation worldwide according to the International Federation of Robotics (IFR).',
    source: { kind: 'wikipedia', article: 'Industrial robot', revision: 1388217466, date: '2026-11-27' },
  },
  {
    id: 'world_population',
    label: 'World population',
    value: 8.3e9,
    unit: 'people',
    written: '8.3 billion',
    text: 'As of 2026, the world population is approximately 8.3 billion.',
    source: { kind: 'wikipedia', article: 'World population', revision: 1382312430, date: '2026-10-27' },
  },
  {
    id: 'tesla_line',
    label: "Tesla's planned output",
    value: 10e6,
    unit: 'robots a year',
    written: '10 million robots',
    text: 'Tesla said "First-generation production lines for Optimus are being installed" in Fremont "in anticipation of volume production", designed for 1 million robots a year, and a second-generation production line in Gigafactory Texas is being designed to deliver a long-term annual production of 10 million robots starting in 2027.',
    source: { kind: 'wikipedia', article: 'Optimus (robot)', revision: 1385935089, date: '2026-11-16' },
  },
  {
    id: 'vehicles_built',
    label: 'Motor vehicles built in 2025',
    value: 96.4e6,
    unit: 'vehicles a year',
    written: '96.4 million',
    text: 'The world built 96.4 million motor vehicles in 2025, up from 92.7 million in 2024.',
    source: { kind: 'other', name: 'OICA, press release', url: 'https://oica.net/auto-industry-growth-shifted-east-in-2025-amid-global-repositioning/', date: '2026-04-23' },
  },
  {
    id: 'robot_mass',
    label: 'Mass of a humanoid robot',
    value: 57,
    unit: 'kg',
    written: '57 kg',
    text: 'Optimus is planned to measure 5 ft 8 in (173 cm) tall and weigh 125 lb (57 kg).',
    source: { kind: 'wikipedia', article: 'Optimus (robot)', revision: 1385935089, date: '2026-11-16' },
  },
  {
    id: 'copper_car',
    label: 'Copper in a battery car',
    value: 91,
    unit: 'kg',
    written: '91 kg',
    text: 'By 2014, the copper and copper alloy content of internal combustion engine vehicles decreased to 16.8 kg, but increased again to 24.5 kg by 2023. At the same time, a battery electric vehicle already contains around 91 kg of copper and copper alloys.',
    source: { kind: 'wikipedia', article: 'Copper', revision: 1388231606, date: '2026-11-27' },
  },
  {
    id: 'copper_mined',
    label: 'Copper produced in 2024',
    value: 22.8,
    unit: 'Mt',
    written: '22.8',
    text: 'In 2024, global copper production was estimated at 22.8–22.9 million metric tons.',
    source: { kind: 'wikipedia', article: 'Copper', revision: 1388231606, date: '2026-11-27' },
  },
  {
    id: 'labourer_power',
    label: 'Power of a manual labourer',
    value: 75,
    unit: 'W',
    written: '75 watts',
    text: 'Over an 8-hour work shift, an average, healthy, well-fed and motivated manual laborer may sustain a mechanical power output of around 75 watts.',
    source: { kind: 'wikipedia', article: 'Human power', revision: 1388014813, date: '2026-11-26' },
  },
  {
    id: 'battery_day',
    label: 'Battery of a humanoid robot',
    value: 2.3,
    unit: 'kWh',
    written: '2.3 kWh',
    text: 'Tesla says the 2.3 kWh battery of its Optimus robot lasts about a day of work.',
    source: { kind: 'other', name: 'Electrek, reporting Tesla AI Day', url: 'https://electrek.co/2022/09/30/tesla-optimus-humanoid-robot/', date: '2022-09-30' },
  },
  {
    id: 'world_electricity',
    label: 'World electricity use in 2022',
    value: 24_398,
    unit: 'TWh',
    written: '24,398',
    text: 'The global electricity consumption in 2022 was 24,398 terawatt-hours (TWh), almost exactly three times the amount of consumption in 1981 (8,132 TWh).',
    source: { kind: 'wikipedia', article: 'Electric energy consumption', revision: 1386401310, date: '2026-11-18' },
  },
  {
    id: 'onboard_computer',
    label: 'Computer of a humanoid robot',
    value: 130,
    unit: 'W',
    written: '130 W',
    text: 'Jetson Thor modules, which Nvidia sells for humanoid robots, run at 40 to 130 W.',
    source: { kind: 'other', name: 'Nvidia, Jetson Thor product page', url: 'https://www.nvidia.com/en-us/autonomous-machines/embedded-systems/jetson-thor/', date: '2026-12-05' },
  },
  {
    id: 'data_centres',
    label: 'Electricity used by data centres in 2024',
    value: 415,
    unit: 'TWh',
    written: '415 terawatt hours',
    text: 'The International Energy Agency (IEA) estimated that electricity consumption from these data centers amounted to around 415 terawatt hours (TWh), about 1.5% of global electricity consumption in 2024, with a growth rate of 12% per year over the previous five years.',
    source: { kind: 'wikipedia', article: 'Data center', revision: 1389712323, date: '2026-12-05' },
  },
]

const valueOf = ({ id }: { id: string }): number => {
  const fact = facts.find((f) => f.id === id)
  if (fact === undefined) throw new Error(`robots has no fact ${id}`)
  return fact.value
}

/** A labourer's mechanical work over a shift, in kWh: 75 W × 8 h. The least a robot doing that work can use. */
const shiftKwh = (valueOf({ id: 'labourer_power' }) * 8) / 1000

export const robots: Domain = {
  id: 'robots',
  name: 'Robots',
  facts: facts,
  inputs: [
    {
      id: 'robots',
      label: 'Robots in service',
      unit: '',
      min: 1e6,
      max: 1e10,
      step: 0.01,
      log: true,
      initial: 1e9,
      basis: 'Yours to set',
      factIds: ['robots_in_operation', 'world_population'],
      marks: [
        { value: valueOf({ id: 'robots_in_operation' }), label: 'In operation today' },
        { value: 1e9, label: 'One billion' },
        { value: valueOf({ id: 'world_population' }), label: 'One per person' },
      ],
    },
    {
      id: 'byYear',
      label: 'Reached by',
      unit: '',
      min: 2030,
      max: 2100,
      step: 5,
      log: false,
      initial: 2050,
      basis: 'Yours to set',
      factIds: [],
      marks: [],
    },
    {
      id: 'copperKg',
      label: 'Copper per robot',
      unit: 'kg',
      min: 1,
      max: valueOf({ id: 'robot_mass' }),
      step: 1,
      log: false,
      initial: 6,
      basis: 'Assumed: a tenth of its mass. No source gives it',
      factIds: ['robot_mass', 'copper_car'],
      marks: [{ value: valueOf({ id: 'robot_mass' }), label: 'Its whole mass' }],
    },
    {
      id: 'kwhPerDay',
      label: 'Electricity per robot per day',
      unit: 'kWh',
      min: shiftKwh,
      max: 12,
      step: 0.1,
      log: false,
      initial: valueOf({ id: 'battery_day' }),
      basis: 'One battery charge a day',
      factIds: ['battery_day', 'labourer_power'],
      marks: [
        { value: shiftKwh, label: "A labourer's work: 75 W × 8 h" },
        { value: valueOf({ id: 'battery_day' }), label: 'One battery charge' },
      ],
    },
    {
      id: 'computeWatts',
      label: 'Computing power per robot',
      unit: 'W',
      min: 40,
      max: 1000,
      step: 10,
      log: false,
      initial: valueOf({ id: 'onboard_computer' }),
      basis: 'The onboard computer at full load',
      factIds: ['onboard_computer'],
      marks: [{ value: valueOf({ id: 'onboard_computer' }), label: 'Onboard computer' }],
    },
  ],
  questions: [
    {
      id: 'ten_million_a_year',
      statement: 'More than 10 million humanoid robots are built in one calendar year before 2035.',
      factIds: ['tesla_line', 'robots_in_operation', 'vehicles_built'],
      answers: [],
    },
    {
      id: 'billion_by_2050',
      statement: 'More than 1 billion humanoid robots are in service at the end of 2050.',
      factIds: ['robots_in_operation', 'vehicles_built', 'copper_mined', 'world_electricity'],
      answers: [],
    },
    {
      id: 'one_per_person_by_2100',
      statement: 'There are more humanoid robots in service than people at the end of 2100.',
      factIds: ['world_population', 'world_electricity', 'copper_mined'],
      answers: [],
    },
  ],
}

export const robotFigures: RobotFigures = {
  vehiclesBuilt: valueOf({ id: 'vehicles_built' }),
  copperMinedMt: valueOf({ id: 'copper_mined' }),
  electricityTwh: valueOf({ id: 'world_electricity' }),
  dataCentreTwh: valueOf({ id: 'data_centres' }),
}

export const robotDefaults: RobotInputs = {
  robots: 1e9,
  byYear: 2050,
  copperKg: 6,
  kwhPerDay: valueOf({ id: 'battery_day' }),
  computeWatts: valueOf({ id: 'onboard_computer' }),
}
