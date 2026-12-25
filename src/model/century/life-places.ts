/** What is so in a country whatever happens to it, for lines that are true in one place and false in another. Kept as lists of codes, so that anybody can read them and say that one is wrong. */
const list = (codes: string): ReadonlySet<string> => new Set(codes.trim().split(/\s+/))

/** Snow falls most winters where a good part of the people live. */
export const snow = list('ISL NOR SWE FIN DNK EST LVA LTU POL DEU CZE SVK AUT CHE HUN ROU BGR MDA UKR BLR RUS KAZ KGZ TJK UZB MNG CHN JPN KOR PRK USA CAN GBR BEL LUX SVN BIH SRB MNE MKD XKX GEO ARM TUR IRN AFG')
/** The year has a winter and a summer, and people speak of them. */
export const winter = new Set([...snow, ...list('IRL NLD FRA HRV ALB AZE TKM ESP PRT ITA GRC MLT CYP LBN SYR ISR PSE JOR IRQ KWT SAU ARE QAT BHR EGY LBY TUN DZA MAR PAK IND NPL BTN BGD TWN HKG MEX ZAF LSO SWZ BWA NAM AUS NZL ARG CHL URY PRY')])
/** The seasons stand the other way round: July is winter. */
export const south = list('ZAF LSO SWZ BWA NAM AUS NZL ARG CHL URY PRY')
/** The year turns on the coming of the rains. */
export const rains = list('AGO BEN BFA BDI BWA CAF CIV CMR COD COG COM ETH ERI GAB GHA GIN GMB GNB GNQ KEN LBR MDG MLI MOZ MRT MWI NAM NER NGA RWA SDN SEN SLE SOM SSD SWZ TCD TGO TZA UGA ZMB ZWE IND NPL BTN BGD LKA PAK MMR THA LAO KHM VNM PHL IDN TLS PNG MYS HND NIC GTM SLV CRI PAN')
/** Malaria is caught at home, and by nearly everybody at some time. */
export const malaria = list('AGO BEN BFA BDI CAF CIV CMR COD COG COM GAB GHA GIN GMB GNB GNQ KEN LBR MDG MLI MOZ MWI NER NGA RWA SDN SEN SLE SSD TCD TGO TZA UGA ZMB ZWE PNG SLB')
/** How the great days of a family are kept where nearly everybody keeps them so. A line that names a custom is said there and nowhere else; the others name none. The dead are buried within a day. */
export const soon = list('AFG ARE AZE BGD BHR COM DJI DZA EGY GMB GIN IDN IRN IRQ JOR KWT LBY MAR MDV MLI MRT MYS NER OMN PAK PSE QAT SAU SDN SEN SOM SYR TJK TKM TUN TUR UZB YEM')
/** The house of the dead feeds those who come, and a wedding or a funeral is for hundreds. */
export const guests = list('AGO BEN BFA BDI CAF CIV CMR COD COG GAB GHA GIN GMB GNB GNQ KEN LBR MLI MWI MOZ NER NGA RWA SEN SLE TCD TGO TZA UGA ZMB ZWE')
/** The neighbours cook for the house of the dead. */
export const dishes = list('USA CAN GBR IRL AUS NZL NLD DEU POL ITA ESP PRT GRC HRV SRB BIH MKD ALB ROU BGR HUN SVK CZE UKR MEX COL ARG CHL URY BRA PER')
/** The photograph of the dead has a place in the house, and is given rice or incense. */
export const portrait = list('JPN KOR CHN TWN HKG VNM')
/** Where most of the dead are cremated and few lie in a grave with their family round it. */
export const cremated = list('JPN KOR CHN TWN HKG SGP THA IND NPL LKA KHM LAO MMR BTN')
/** The house is in mourning for twelve or thirteen days. */
export const thirteen = list('IND NPL')
/** A wedding takes several days. */
export const days = list('IND NPL PAK BGD LKA AFG')
/** Two people give each other a ring while the others watch. */
export const rings = list('USA CAN GBR IRL AUS NZL NLD BEL FRA DEU AUT CHE ITA ESP PRT GRC SWE NOR DNK FIN ISL POL CZE SVK HUN ROU BGR HRV SVN SRB UKR RUS BLR LTU LVA EST MEX COL ARG CHL PER BRA URY ECU PHL ZAF')
/** A child is given its name on the eighth day, before the relatives. */
export const eighth = list('GHA NGA SEN GMB GIN MLI CIV BFA NER')
/** Countries where most people can follow the news of the others in the language they speak or learned at school. */
const tongues = [
  'MEX GTM SLV HND NIC CRI PAN COL VEN ECU PER BOL PRY CHL ARG URY ESP CUB DOM GNQ', 'DZA MAR TUN LBY EGY SDN MRT SAU ARE QAT BHR KWT OMN YEM IRQ SYR JOR LBN PSE', 'USA CAN GBR IRL AUS NZL', 'DEU AUT CHE LUX', 'FRA BEL CHE LUX', 'RUS BLR UKR KAZ KGZ', 'IRN AFG TJK', 'SRB HRV BIH MNE',
  'KOR PRK', 'ROU MDA', 'CHN TWN HKG SGP', 'ALB XKX MKD', 'TUR AZE CYP TKM', 'GRC CYP', 'MYS IDN BRN SGP', 'IND PAK NPL BGD', 'KEN TZA UGA', 'RWA BDI', 'ZAF LSO BWA SWZ NAM', 'BRA PRT', 'AGO MOZ GNB', 'SWE NOR DNK FIN', 'CZE SVK POL', 'NLD BEL', 'SOM ETH DJI', 'THA LAO', 'BGR MKD', 'SLV HND',
  'BEN BFA CIV GIN MLI NER SEN TGO CMR TCD CAF GAB COG COD', 'GHA NGA SLE LBR GMB CMR', 'ZMB ZWE MWI ZAF', 'SDN SSD UGA KEN', 'ERI ETH', 'EST FIN', 'LTU LVA', 'ITA CHE', 'HUN SVK ROU SRB',
].map(list)
export const sameTongue = (a: string, b: string): boolean => tongues.some((group) => group.has(a) && group.has(b))
/** Sunday is the day on which offices are shut. */
const weekend = list('AFG ARE BGD BHR BRN DJI DZA EGY IRN IRQ ISR JOR KWT LBY MDV NPL OMN PSE QAT SAU SDN SOM SYR YEM')
export const sunday = ({ iso3 }: { iso3: string }): boolean => !weekend.has(iso3)

/**
 * The countries most readers are likely to come from or to ask about, by their number of people online and of readers of English. Judged.
 * They choose their lines in this order, so that the first of them share the least.
 */
export const visited: string[] = [...list(`USA GBR IND CAN AUS DEU FRA BRA ESP ITA NLD MEX COL POL IRL ZAF NGA KEN JPN KOR CHN IDN PHL PAK BGD TUR EGY ARG CHL SWE CHE BEL PRT GRC UKR RUS ISR MAR ETH MMR
  NZL SGP AUT NOR DNK FIN CZE HUN ROU PER VNM THA MYS LKA GHA SAU IRN VEN TWN HKG UGA TZA DZA TUN IRQ NPL ECU COD`)]
