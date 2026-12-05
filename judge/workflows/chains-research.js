export const meta = {
  name: 'doom-chains-research',
  description: 'Research the nine chains of Doom Analysis v0.4 from Wikipedia, then have an independent agent check and repair each',
  phases: [
    { title: 'Research', detail: 'one agent per chain walks it down and quotes Wikipedia' },
    { title: 'Check', detail: 'an independent agent looks for what is missing and repairs the file' },
  ],
}

const ROOT = args.root

const CHAINS = [
  {
    id: 'compute',
    kind: 'enabler',
    brief:
      "AI compute: the chips and data centres that train and run frontier AI. Top node: AI compute. Walk down at least: AI accelerators (who designs them, with shares), leading-edge chip fabrication (which companies, which countries, with shares by node size), the lithography machines (extreme ultraviolet), memory (DRAM and high-bandwidth memory), advanced packaging, silicon wafers and polysilicon, high-purity quartz, speciality gases and chemicals (neon, photoresist, hydrofluoric acid), gallium and germanium, the data centres themselves (their electricity use today and projected, where they are), electricity supply and grid equipment (transformers, gas turbines), cooling water, capital spending. On the demand side: how fast AI compute, training compute and data-centre electricity grow. Useful scenario targets: none needed, or the world's electricity as the whole. Questions a forecaster will be asked with your facts: (a) Does production of leading-edge chips stop for more than a year before 2050? (b) What share of world electricity do data centres take by 2030 and 2050, and does a shortage of chips or power stop AI progress?",
  },
  {
    id: 'robots',
    kind: 'enabler',
    brief:
      "Humanoid robots at the scale of one per person. Top node: Humanoid robots at scale. Walk down at least: final assembly (who makes humanoids and how many exist; the stock and yearly installations of industrial robots by country; motor-vehicle production by country as the reference for mass manufacturing), actuators (electric motors and their neodymium-iron-boron permanent magnets, hence neodymium and dysprosium, with rare-earth mining and refining shares), precision reducers and screws (harmonic drives, planetary roller screws, who makes them), batteries (cells by country; lithium, cobalt, nickel, graphite with mining and refining shares), on-board computers and chips, sensors (cameras, lidar), structure (aluminium, steel, plastics), electricity to run them (human power in watts as a reference), and the software that controls them. Scenario targets you may use: `robots` = 1000000000 (one billion humanoid robots) and world population as a fact. Use `need` = what a billion robots take ÷ one year of world production wherever Wikipedia gives a quantity per robot, per motor or per kilowatt-hour; where it gives none, say so under `missing`. Questions a forecaster will be asked: (a) Are more than one billion humanoid robots in service before 2050? (b) Before 2100?",
  },
  {
    id: 'energy',
    kind: 'enabler',
    brief:
      "The world's energy supply. Top node: Energy for eight billion people. Walk down by source and by what each source needs: oil (production, reserves, years of reserves, the peak of conventional oil, its share of transport, top producers and reserve holders, OPEC's share, chokepoints such as the Strait of Hormuz and their share of traded oil), natural gas, coal, nuclear fission (uranium production and reserves, enrichment shares), hydropower, wind and solar (who makes polysilicon, wafers, cells, modules and turbines, with shares; growth rates), electricity grids (transmission, transformers, copper and aluminium), storage (batteries, pumped hydro), fusion (where it stands: energy gain reached, ITER dates), energy return on energy invested by source, primary energy per person and the share of fossil fuels in it, and fertiliser made from natural gas (the share of world food that depends on it). Questions a forecaster will be asked: (a) Does world primary energy per person fall more than a quarter below today's before 2100? (b) Does energy become several times more abundant per person before 2100? (c) How bad is the worst energy-and-resources catastrophe before 2100 on the danger scale?",
  },
  {
    id: 'materials',
    kind: 'enabler',
    brief:
      "The mined and grown materials the economy cannot do without. Top node: Materials for the economy. Cover at least: copper, aluminium (bauxite, alumina), iron and steel, cement and sand, lithium, cobalt, nickel, graphite, rare earths, silicon, platinum-group metals, gallium, germanium and indium, helium, phosphate rock, potash, nitrogen fertiliser (ammonia), fresh water, arable land and topsoil. For each: world production, reserves (use `years` = reserves ÷ production), the top miners and the top refiners with shares (mining and refining are different nodes when their holders differ), recycling rate, the trend of ore grades, the time it takes to open a mine. Group them under intermediate nodes (metals for electrification, battery materials, fertilisers, construction materials) so the chain has depth. Questions a forecaster will be asked: (a) Before 2100, does a shortage of a mined material or of fertiliser cut the world's output of food or of industry by a tenth for more than a year? (b) How bad is the worst resource catastrophe before 2100 on the danger scale?",
  },
  {
    id: 'climate',
    kind: 'cause',
    brief:
      "Climate change and the Earth system. Top node: Climate change harms people. Its `needs` are the ways it harms (heat beyond what people can bear, failed harvests, sea-level rise, water stress, extreme weather, displacement, tipping elements such as the Greenland and West Antarctic ice sheets, the Atlantic overturning circulation, permafrost and the Amazon, ocean acidification), which come from warming by 2100 (by scenario, and under current policies), which comes from the CO2 concentration, which comes from emissions (by source and by country: give the emitters as holders with shares), which come from fossil-fuel use. Include the remaining carbon budget against yearly emissions (`years`), climate sensitivity, warming to date. For each way of harm give `exposure` = people affected ÷ world population wherever Wikipedia gives a count of people, and deaths where it gives them. Question a forecaster will be asked: how bad is the worst climate catastrophe between 2026 and 2100 on the danger scale?",
  },
  {
    id: 'war',
    kind: 'cause',
    brief:
      "War, including civil war and state breakdown. Top node: War kills. Its `needs` are the kinds of war: nuclear war between great powers (warheads by country as holders with shares of the world stockpile; deployed warheads; deaths in the exchange scenarios Wikipedia reports; nuclear winter and the famine deaths studies give), regional nuclear war (the India–Pakistan studies), conventional great-power war (history: deaths and share of the world population for the Second and First World Wars, the Mongol conquests, the Taiping Rebellion, the An Lushan Rebellion, with dates, so `exposure` and `frequency` can be computed), biological weapons, civil war and state breakdown (number of armed conflicts, deaths, displaced people as a share of humanity), flashpoints (Taiwan, Korea, Ukraine, India–Pakistan, the Middle East), nuclear close calls since 1945 (`frequency`), military spending by country, and the arms-control treaties in force or expired. Questions a forecaster will be asked: (a) how bad is the worst war between states before 2100 on the danger scale? (b) how bad is the worst civil war or state breakdown before 2100 on the same scale?",
  },
  {
    id: 'pandemics',
    kind: 'cause',
    brief:
      "Pandemics and disease. Top node: Disease kills. Its `needs` are: natural pandemics (history with deaths and share of the world population of the time: the Black Death, the 1918 influenza, COVID-19, HIV/AIDS, the Plague of Justinian, smallpox in the Americas; `exposure` and `frequency` per century), engineered pathogens (gain-of-function research, synthetic biology, the falling cost of DNA synthesis, laboratories of the highest biosafety level by country as holders, recorded laboratory leaks), antimicrobial resistance (deaths now and projected for 2050), what drives spillover from animals (livestock numbers, deforestation, wildlife trade, air passengers a year), and the defences (how long vaccines take to develop, mRNA platforms, surveillance, vaccine manufacturing by country, the WHO pandemic agreement). Question a forecaster will be asked: how bad is the worst pandemic between 2026 and 2100 on the danger scale?",
  },
  {
    id: 'ai',
    kind: 'cause',
    brief:
      "Superintelligence and AI takeover: when AI surpasses people, and whether it then kills. Top node: AI takes control from people. Its `needs`: superintelligence arrives, which comes from capability progress (benchmarks reached and saturated with dates, the length of tasks AI completes alone and its doubling time, growth of training compute, training cost, investment), from the laboratories that build it (companies as holders with `who`, and countries: shares of notable models, of compute, of investment), and from compute (one node, no detail: another chain covers it); then the ways control is lost (misaligned goals: documented deception or power-seeking in evaluations; misuse; autonomy handed over: AI agents, lethal autonomous weapons, robots), and the safeguards (laws such as the EU AI Act, treaties, the share of research spent on safety). Quote the expert figures Wikipedia reports: surveys of researchers on the chance of extinction, forecasts of when AI matches people, statements by named researchers, each as a fact with its date. Use `exposure` only where a source gives a share of humanity. Questions a forecaster will be asked: (a) Does AI outperform the best humans at virtually every cognitive task before 2030, before 2040, before 2100? (b) How bad is the worst harm from AI escaping human control before 2100 on the danger scale?",
  },
  {
    id: 'nature',
    kind: 'cause',
    brief:
      "Natural disasters and the unknown. Top node: Nature kills. Its `needs`: asteroid and comet impacts (how often by size; Chicxulub, Tunguska, Chelyabinsk; the share of large near-Earth objects already found), supervolcanic eruptions (how often for the largest class; Toba; Tambora in 1815 and the year without a summer, with deaths), geomagnetic storms (the Carrington Event, the July 2012 near miss, the chance per decade, what fails), earthquakes and tsunamis (the largest death tolls and their share of humanity), gamma-ray bursts and nearby supernovae, natural climate swings, and the record of mass extinctions as the base rate for the worst case. Give `frequency` per century and `exposure` wherever Wikipedia gives deaths or people affected. Question a forecaster will be asked: how bad is the worst natural disaster between 2026 and 2100 on the danger scale?",
  },
]

const results = await pipeline(
  CHAINS,
  (chain) =>
    agent(
      `You are researching one chain for doomanalysis.com. Work in the repository at ${ROOT} (run every command from that directory).\n\nFirst read ${ROOT}/research/v0.4/chain-research.md in full: it gives the standard, the tools, the file format and the steps. Follow it exactly.\n\nYour chain: id \`${chain.id}\`, kind \`${chain.kind}\`. Write it to ${ROOT}/src/data/chains/${chain.id}.json. Touch no other file in the repository.\n\nBrief: ${chain.brief}\n\nThe brief is a floor, not a fence: if the chain has a tighter point that the brief does not name, it belongs in the file. You are done only when the checker prints 0 problems for your file. Return the short report the instructions ask for.`,
      { label: `research:${chain.id}`, phase: 'Research' },
    ),
  (report, chain) =>
    agent(
      `You are the independent check of one chain file for doomanalysis.com. Work in the repository at ${ROOT} (run every command from that directory).\n\nFirst read ${ROOT}/research/v0.4/chain-check.md in full, and the file it points to. Follow it exactly.\n\nThe chain: id \`${chain.id}\`, kind \`${chain.kind}\`, in ${ROOT}/src/data/chains/${chain.id}.json. Repair that file in place. Touch no other file in the repository.\n\nThe brief its author worked from: ${chain.brief}\n\nIts author's closing report (treat it as a claim to verify, not as fact):\n${report}\n\nYou are done only when the checker prints 0 problems. Return the short report the instructions ask for.`,
      { label: `check:${chain.id}`, phase: 'Check' },
    ).then((check) => ({ id: chain.id, research: report, check: check })),
)

return results
