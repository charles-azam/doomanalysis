import type { Fight } from './life-record.ts'
import type { Ways } from './life-share.ts'
import type { Century, Setup } from './setup.ts'
import type { Words } from './words.ts'

/**
 * The fights that were going on when the record begins, by the names people had for them: who, where, and since when. The same facts as in the file of each country, which has the sources.
 * Each sentence was true in 2025. It names organisations and places, and says "civil war" only where people there did.
 */
type Known = { /** The year the oldest part of it began, and where that was. */ since: number; where: string; said: string[]; /** Whether most people in the country lived with it, and not only those of a few districts. */ wide?: true }
const known: Record<string, Known> = {
  AFG: { since: 2021, where: 'the valleys of Panjshir and Badakhshan', said: ['In the mountains of Badakhshan and Panjshir a few armed men were still fighting the Emirate.', 'The long war was over, and there was still shooting in Badakhshan and Panjshir.'] },
  AGO: { since: 1975, where: 'Cabinda', said: ['In Cabinda, where much of the oil is, separatists were still fighting the army, as they had for fifty years.', 'There was still fighting in the forests of Cabinda, and most of the country read little about it.'] },
  BEN: { since: 2021, where: 'the parks of the north', said: ['In the parks of the north the army was fighting jihadists who had come down from Burkina Faso.', 'There was fighting in the far north, around the W and Pendjari parks.'] },
  BFA: { since: 2015, where: 'the villages of the north', wide: true, said: ['It was a year of the war between the army and JNIM, and much of the countryside was under neither.', 'The army and its volunteers were at war with JNIM, and many towns were reached by convoy.', 'There was a war with JNIM in the countryside, and one asked each morning which roads were open.'] },
  CAF: { since: 2004, where: 'the north-east', said: ['There was still fighting in the south-east, around Haut-Mbomou, between a local militia and the army.', 'In the north-east and in Haut-Mbomou armed groups were fighting the army.'] },
  CMR: { since: 2014, where: 'the Far North', said: ['In Bamenda and Buea the army and the separatists were fighting, as they had since 2017, and in the Far North it was Boko Haram.', 'There was fighting in the two English-speaking regions, and around Lake Chad in the Far North.'] },
  COD: { since: 1999, where: 'Ituri and the Kivus', said: ['In the east it was war: the M23, with Rwanda’s army beside it, had taken Goma in January and Bukavu in February.', 'There was war in the Kivus. Goma and Bukavu had been taken by the M23 that winter.', 'The army was at war with the M23 in the Kivus, some fifteen hundred kilometres from the capital.'] },
  COL: { since: 1964, where: 'the hills of Tolima', said: ['In Catatumbo the ELN and dissidents of the FARC were fighting, and tens of thousands of people had left their homes that January.', 'There was fighting in Catatumbo and in Cauca, with the ELN and with those of the FARC who had not signed.', 'The FARC had signed, and the ELN had not. There was fighting in Catatumbo, in Arauca and in Cauca.', 'The army was fighting the ELN along the Venezuelan border, and what was left of the FARC in the south-west.', 'In Cauca dissidents of the FARC were fighting the army, some of it with small drones.', 'There was a peace with the FARC and fighting with the ELN, and in Urabá and the Chocó with the Gaitanist Army.', 'The ELN had been in the hills since 1964, and that year there was fighting with it in Catatumbo and in the Chocó.'] },
  ETH: { since: 2018, where: 'the west of Oromia', said: ['The army was at war with the Fano in Amhara, and still fighting the OLA in parts of Oromia.', 'In Amhara there was a war between the army and the Fano militias, who had been its allies in the last one.', 'The war in Tigray had been over since 2022, and there was another in Amhara.'] },
  HTI: { since: 2020, where: 'Port-au-Prince', wide: true, said: ['It was a kind of war: the gangs of Viv Ansanm held most of Port-au-Prince, and the airport was shut.', 'There was a war in the capital between the police and the gangs, and the gangs held most of it.'] },
  IDN: { since: 1963, where: 'Papua', said: ['In the highlands of Papua the army was fighting the TPNPB, a long way from most of the country.', 'There was fighting in the mountains of Papua, and it was seldom the first item in the news.'] },
  IND: { since: 1989, where: 'Kashmir', said: ['In Manipur the valley and the hills had been divided by fighting since 2023, with soldiers in between.', 'There was still shooting in the hills of Manipur, and now and then in Kashmir.', 'In Manipur people of the valley did not go up into the hills, nor those of the hills down, because of the fighting.', 'In Manipur there was fighting between the valley and the hills, and most of the country had to look for it on the map.', 'In a corner of the north-east, in Manipur, there had been fighting for two years.', 'There was some fighting left in the forests of Chhattisgarh with the Maoists, who were giving up by the hundred.'] },
  IRN: { since: 1946, where: 'the Kurdish hills', said: ['In Sistan and Baluchestan there was fighting between armed groups and the Revolutionary Guards.', 'There was fighting on the edges of the country, in Baluchestan and along the Iraqi border.'] },
  IRQ: { since: 2006, where: 'the Hamrin hills and the west', said: ['The war with the Islamic State was over, and there was still shooting at what was left of it in the Hamrin hills.', 'In the Hamrin hills soldiers were still fighting what remained of the Islamic State.'] },
  KEN: { since: 2011, where: 'the north-east', said: ['In the north-east and around Lamu there was fighting with Al-Shabaab, mostly by bombs on the roads.', 'The army was fighting Al-Shabaab in Mandera, Garissa and Lamu, on the Somali border.'] },
  LBN: { since: 1982, where: 'the south', said: ['There was a truce with Israel in the south, and still fighting from the air: Israel struck at Hezbollah most weeks.', 'In the south there was still shooting, a year after the truce between Israel and Hezbollah.'] },
  MLI: { since: 1962, where: 'the north', wide: true, said: ['The army was at war with JNIM, which had begun to burn the fuel lorries on the roads to Bamako.', 'There was war with JNIM in the centre and with the Tuareg rebels in the north, and in the autumn there was hardly any petrol.'] },
  MMR: { since: 1949, where: 'the Karen hills', wide: true, said: ['It was the fifth year of the civil war, between the army that had taken power and those who had taken up arms against it.', 'There was civil war. The Arakan Army held most of Rakhine, and the army bombed what it did not hold.', 'The army was at war with half a dozen others, and there was an earthquake in the middle of it.'] },
  MOZ: { since: 2017, where: 'Cabo Delgado', said: ['In Cabo Delgado, in the far north, the army and Rwanda’s soldiers were fighting the Islamic State.', 'There was fighting in Cabo Delgado, beside the gas.'] },
  NER: { since: 2015, where: 'Diffa and Tillabéri', said: ['In Tillabéri, on the road to the capital, there was fighting with the Islamic State, and in Diffa with Boko Haram.', 'There was fighting on two sides of the country, in Tillabéri and around Lake Chad.'] },
  NGA: { since: 2009, where: 'Borno', said: ['The army was still at war with ISWAP and Boko Haram around Lake Chad.', 'In Borno the war with ISWAP and Boko Haram had gone on for sixteen years.', 'There was the war in Borno, and there were the armed gangs of Zamfara and Katsina, and most of the country read about both.', 'In the north-east it was the war with Boko Haram and ISWAP, and in the north-west it was bandits.', 'The war was in the north, with ISWAP in Borno and with the gangs in Zamfara.', 'Soldiers were at war with ISWAP on the islands of Lake Chad, and in Lagos people sat in traffic.', 'There were two wars in the news, the old one in Borno and a newer one with the bandits of the north-west.', 'In Borno the war with Boko Haram went on. In Plateau and Benue villages were raided, and nobody said by whom.'] },
  PAK: { since: 1948, where: 'Balochistan', said: ['In the north-west the army was at war with the TTP, and in Balochistan with the separatists.', 'There was war in Waziristan and in Balochistan, and it was in the news every evening in Lahore.', 'It was the worst year for ten years of the war with the TTP along the Afghan border.'] },
  PHL: { since: 1969, where: 'the hills of several islands', said: ['There was still a little fighting with the New People’s Army, in what some called the longest Maoist war in the world.', 'The New People’s Army was still fighting in a few hills, after fifty-six years.'] },
  PSE: { since: 1967, where: 'Gaza and the West Bank', wide: true, said: ['There was the war in Gaza, and in October there was a ceasefire, and not all of the shooting stopped.', 'It was the second year of the war in Gaza, where most of the buildings were damaged or gone.'] },
  RWA: { since: 1994, where: 'the forests across the lake', said: ['There was fighting across the lake, in Congo, and by the count of the United Nations the country’s soldiers were in it.', 'The country was quiet. Its fighting was across the border, in Congo, and was not talked about much.'] },
  SDN: { since: 2003, where: 'Darfur', wide: true, said: ['It was the third year of the civil war between the army and the Rapid Support Forces.', 'The army and the RSF were at war. The army had taken back Khartoum in the spring, and El Fasher was lost in the autumn.', 'There was civil war, and more people had been driven from their homes than anywhere else in the world.'] },
  SOM: { since: 2006, where: 'the south', wide: true, said: ['The government was at war with Al-Shabaab, which held much of the south and taxed some of the rest.', 'There was the war with Al-Shabaab, and in the mountains of Puntland one with the Islamic State.'] },
  SSD: { since: 2013, where: 'Upper Nile and Jonglei', wide: true, said: ['The peace of 2018 was coming apart, and there was fighting in Upper Nile and Jonglei.', 'There was fighting again between the forces of the president and those of his deputy, who was under arrest.'] },
  SYR: { since: 2013, where: 'the east', wide: true, said: ['The civil war had ended the winter before, and there was still fighting, on the coast in March and in Suwayda in July.', 'After fourteen years the old government was gone, and there was still shooting, in Suwayda and on the coast.'] },
  TGO: { since: 2021, where: 'the Savanes', said: ['In the Savanes, in the far north, soldiers were fighting JNIM.', 'There was fighting in the far north, along the border with Burkina Faso.'] },
  THA: { since: 2004, where: 'Pattani, Yala and Narathiwat', said: ['In Pattani, Yala and Narathiwat there was still fighting with the BRN, as there had been since 2004.', 'There was fighting in the deep south, and that year on the border with Cambodia as well.'] },
  TUR: { since: 1984, where: 'the south-east', said: ['The PKK said that year that it was laying down its arms, and there was still a little fighting in the mountains.', 'After forty years the fighting with the PKK was coming to an end. Its men burned some of their rifles that July.'] },
  YEM: { since: 2014, where: 'Sanaa', wide: true, said: ['There was a truce in the civil war, and there were two governments, in Sanaa and in Aden, and still fighting along the line.', 'The Houthis held Sanaa and the others Aden. The truce of 2022 held in the main, with some fighting.'] },
}
export const knownFight = (iso3: string): Known | null => known[iso3] ?? null
/** What is said of them where a life begins in 2025: by their names, and for whoever has read those, by how long they had lasted. */
export function namedAt({ since, where, said, wide }: Known): Ways {
  const what = wide ? 'a war' : 'fighting', years = 2025 - since
  return { mine: said, rest: [
    `There had been ${what} since ${since}, when it began in ${where}.`, `The country had had ${what} in it for ${years} years. It had begun in ${where}.`, `In ${where} there had been shooting since ${since}, and by then not only there.`, `It was year ${years} of the fighting that had begun in ${where}.`,
    ...(years >= 25 ? [`Most people had never known the country without fighting somewhere in it. It went back to ${since}, and to ${where}.`, `The fighting was older than most of the people in the country. The first of it had been in ${where}, in ${since}.`] : [`Those under ${Math.max(2, years)} had never known the country without ${what}. It went back to ${since}, and to ${where}.`]),
    `There was still ${what}. One counted it from ${since}, and from ${where}.`,
  ] }
}

/** A war that this share of a country dies of within a year is one that most people there live with. */
const wideFrom = 0.00015
/** Whether a fight at home reaches most people of the country in a year, by how many it has killed by then. */
export function reachesMost({ century, iso3, fight, year }: { century: Century; iso3: string; fight: Fight | null; year: number }): boolean {
  if (fight?.open === true && known[iso3]?.wide === true) return true
  const n = century.ids.length, i = century.ids.indexOf(iso3), at = (when: number): number => (when - century.from) * n + i, killed = century.series.killed
  return [year - 2, year - 1, year].some((when) => when >= century.from && killed[at(when)] / Math.max(1, century.series.pop[at(when)]) >= wideFrom)
}

/** The fights that are counted together as the fighting of a country in 2025, from its file: said under "why". */
export function countedAs({ iso3, setup, words }: { iso3: string; setup: Setup; words: Words }): string {
  const hot = (setup.casts[iso3]?.divides ?? []).filter((divide) => divide.rung >= 4).map((divide) => words.divides[divide.id]?.title).filter((title) => title !== undefined)
  const mine = known[iso3]
  return hot.length === 0 || mine === undefined ? '' : `Counted together as one here: ${hot.join('; ')}. The oldest of it goes back to ${mine.since}.`
}
