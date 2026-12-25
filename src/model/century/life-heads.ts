/**
 * The countries whose government is led by a president, as of December 2026: where a sentence can speak of the president's terms, of a limit on them, or of a president who lost an election.
 * Left out are the countries governed by a prime minister, whether or not they have a president as well, by a crown, by a party or by a council of officers.
 */
export const presidents: ReadonlySet<string> = new Set([
  'USA', 'MEX', 'GTM', 'HND', 'SLV', 'NIC', 'CRI', 'PAN', 'COL', 'VEN', 'ECU', 'PER', 'BOL', 'PRY', 'URY', 'ARG', 'CHL', 'BRA', 'DOM', 'GUY', 'SUR',
  'AGO', 'BEN', 'BDI', 'BWA', 'CMR', 'CAF', 'TCD', 'COM', 'COG', 'COD', 'CIV', 'DJI', 'EGY', 'GNQ', 'GAB', 'GMB', 'GHA', 'GIN', 'GNB', 'KEN', 'LBR', 'MDG', 'MWI', 'MRT', 'MOZ', 'NAM', 'NGA', 'RWA', 'SEN', 'SLE', 'ZAF', 'SSD', 'TZA', 'TUN', 'UGA', 'ZMB', 'ZWE', 'DZA',
  'FRA', 'RUS', 'BLR', 'UKR', 'ROU', 'CYP', 'TUR', 'AZE', 'KAZ', 'UZB', 'KGZ', 'TJK', 'TKM', 'IDN', 'PHL', 'KOR', 'TWN', 'LKA', 'MDV', 'SYR',
])
const ofPresidents = /\bpresident\b|\banother term\b|\blimit on terms\b/
/** The sentences that can be said of a country, given who leads its government. */
export const governed = ({ texts, iso3 }: { texts: string[]; iso3: string }): string[] => (presidents.has(iso3) ? texts : texts.filter((text) => !ofPresidents.test(text)))
