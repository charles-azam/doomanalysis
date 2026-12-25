/** The world today, as one list: every subject of the present day under one of seven headings. A subject has one page or several, and each page belongs to one subject. */
export type Page = { title: string; href: string }
export type Subject = {
  title: string
  /** Its pages, the main one first. The first carries a short title for the line under the menu. */
  pages: [Page, ...Page[]]
  /** Words that find it in the search. */
  terms: string
  /** Pages of another subject that belong here too, such as the wells of oil under gas. */
  also?: Page[]
}
export type Heading = { title: string; subjects: Subject[] }

const industry = (slug: string): string => `/industries/${slug}/`
const compared: Page = { title: 'Oil, gas and coal compared', href: industry('oil-gas-coal') }, wells: Page = { title: 'Reserves and fields', href: '/planet/fuels/' }

export const headings: Heading[] = [
  { title: 'People', subjects: [
    { title: 'Population', pages: [{ title: 'Population', href: '/societies/' }], terms: 'people age births deaths density cities' },
    { title: 'Migration', pages: [{ title: 'Migration', href: '/societies/migration/' }], terms: 'immigrants emigrants refugees countries of birth' },
    { title: 'Religions and languages', pages: [{ title: 'Religions and languages', href: '/societies/communities/' }, { title: 'Lebanon’s communities', href: '/societies/lebanon/' }], terms: 'faith belief communities ethnic groups' },
    { title: 'What divides each country', pages: [{ title: 'What divides each country', href: '/societies/divides/' }], terms: 'divides parties movements militias conflict inside' },
  ] },
  { title: 'Power', subjects: [
    { title: 'Elections and parties', pages: [{ title: 'Elections and parties', href: '/societies/politics/' }], terms: 'politics governments votes parliament institutions' },
    { title: 'Alliances and treaties', pages: [{ title: 'Alliances and treaties', href: '/societies/relations/' }], terms: 'relations diplomacy embassies UN votes defence' },
    { title: 'Conflict', pages: [{ title: 'Conflict', href: '/societies/conflict/' }], terms: 'war violence deaths battles' },
    { title: 'Armies and weapons', pages: [{ title: 'Armies and weapons', href: industry('defense') }], terms: 'defence defense military arms spending' },
  ] },
  { title: 'Trade', subjects: [
    { title: 'Who sells what to whom', pages: [{ title: 'Trade', href: '/economy/' }, { title: 'One economy in full', href: '/economy/profile/' }], terms: 'economy trade exports imports partners goods' },
    { title: 'Who depends on whom', pages: [{ title: 'One country', href: '/economy/dependencies/' }, { title: 'Industry by industry', href: '/industries/' }], terms: 'dependencies suppliers imports reliance' },
    { title: 'Shipping', pages: [{ title: 'Shipping', href: industry('shipping') }], terms: 'maritime cargo ports ships canals' },
    { title: 'Railways', pages: [{ title: 'Railways', href: industry('railways') }], terms: 'train rail' },
    { title: 'Aviation', pages: [{ title: 'Aviation', href: industry('aviation') }], terms: 'air aircraft planes' },
  ] },
  { title: 'Things we make', subjects: [
    { title: 'Chips', pages: [{ title: 'Chips', href: industry('semiconductors') }], terms: 'semiconductors lithography processors' },
    { title: 'Robots', pages: [{ title: 'Robots', href: '/technologies/robotics/' }], terms: 'robotics humanoid' },
    { title: 'Cars', pages: [{ title: 'Cars', href: industry('automotive') }, { title: 'All transport compared', href: industry('transport') }], terms: 'automotive vehicles electric transport' },
    { title: 'Medicine', pages: [{ title: 'Medicine', href: industry('medicine') }], terms: 'pharmaceuticals drugs vaccines hospitals health' },
    { title: 'Housing', pages: [{ title: 'Housing', href: industry('housing') }], terms: 'homes houses rent construction' },
  ] },
  { title: 'Energy', subjects: [
    { title: 'Electricity', pages: [{ title: 'Electricity', href: industry('electricity') }, { title: 'All energy', href: industry('energy') }, { title: 'Costs and potential', href: '/planet/energy/' }], terms: 'power grid energy balance' },
    { title: 'Oil', pages: [{ title: 'Oil', href: industry('oil') }, wells, compared], terms: 'petroleum crude refining' },
    { title: 'Natural gas', pages: [{ title: 'Natural gas', href: industry('natural-gas') }], also: [wells, compared], terms: 'LNG methane' },
    { title: 'Coal', pages: [{ title: 'Coal', href: industry('coal') }], also: [wells, compared], terms: 'coal mining' },
    { title: 'Nuclear', pages: [{ title: 'Nuclear', href: industry('nuclear') }], terms: 'uranium reactors' },
    { title: 'Solar', pages: [{ title: 'Solar', href: industry('solar') }], terms: 'pv panels photovoltaics' },
    { title: 'Wind', pages: [{ title: 'Wind', href: industry('wind') }], terms: 'turbines' },
    { title: 'Batteries', pages: [{ title: 'Batteries', href: industry('batteries') }], terms: 'storage lithium ion' },
  ] },
  { title: 'Materials', subjects: [
    { title: 'Steel', pages: [{ title: 'Steel', href: industry('steel') }, { title: 'Steel and copper compared', href: industry('steel-copper') }], terms: 'iron coke' },
    { title: 'Copper', pages: [{ title: 'Copper', href: industry('copper') }], terms: 'metal' },
    { title: 'Aluminium', pages: [{ title: 'Aluminium', href: industry('aluminium') }], terms: 'aluminum bauxite' },
    { title: 'Cement', pages: [{ title: 'Cement', href: industry('cement') }], terms: 'concrete' },
    { title: 'Critical minerals', pages: [{ title: 'Critical minerals', href: industry('critical-minerals') }, { title: 'Mines and reserves', href: '/planet/minerals/' }], terms: 'rare earths cobalt lithium nickel uranium' },
    { title: 'Fertilizers', pages: [{ title: 'Fertilizers', href: industry('fertilizers') }], terms: 'fertilisers ammonia nitrogen' },
    { title: 'Plastics', pages: [{ title: 'Plastics', href: industry('plastics') }], terms: 'chemical polymers' },
    { title: 'Wood and paper', pages: [{ title: 'Wood and paper', href: industry('forestry') }], terms: 'forestry timber' },
  ] },
  { title: 'Land and climate', subjects: [
    { title: 'Climate and terrain', pages: [{ title: 'Climate', href: '/planet/' }], terms: 'temperature rainfall elevation humidity weather' },
    { title: 'Emissions', pages: [{ title: 'Emissions', href: '/planet/emissions/' }], terms: 'carbon CO2 methane greenhouse' },
    { title: 'Heat, floods and storms', pages: [{ title: 'Heat, floods, storms', href: '/planet/exposure/' }], terms: 'exposure drought fires hazard' },
    { title: 'Farms and food', pages: [{ title: 'Farms and food', href: industry('agriculture') }, { title: 'Where crops grow', href: '/planet/land/' }], terms: 'agriculture wheat crops land' },
    { title: 'Forests', pages: [{ title: 'Forests', href: '/planet/forests/' }], terms: 'trees timber deforestation' },
    { title: 'Fresh water', pages: [{ title: 'Fresh water', href: '/planet/water/' }, { title: 'Reservoirs and wells', href: '/planet/storage/' }, { title: 'Water use', href: industry('water') }], terms: 'freshwater rivers irrigation' },
    { title: 'Oceans', pages: [{ title: 'Oceans', href: '/planet/oceans/' }], terms: 'fish sea marine' },
  ] },
]
export const subjects: Subject[] = headings.flatMap((heading) => heading.subjects)

/** The subject a page belongs to, with its heading. The pages of one country in /societies/divides/ belong with the list. */
export function subjectAt({ path }: { path: string }): { heading: Heading; subject: Subject; page: Page } | undefined {
  const whole = path.endsWith('/') ? path : `${path}/`, home = whole.startsWith('/societies/divides/') ? '/societies/divides/' : whole
  for (const heading of headings) for (const subject of heading.subjects) for (const page of subject.pages) if (page.href === home) return { heading: heading, subject: subject, page: page }
  return undefined
}
/** Where a heading stands on the page of today. */
export const anchorOf = ({ heading }: { heading: Heading }): string => heading.title.toLowerCase().replaceAll(' ', '-')
