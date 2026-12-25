/**
 * Crises since 1949 in which two states with nuclear weapons made their forces ready against each other, and whether UCDP counts a fight between the two in that year. Seven of fifteen passed without one, and none led to a use.
 * The names are those of Bell and Macdonald (2019, https://tnsr.org/2019/02/how-to-think-about-nuclear-crises/) and, for India and Pakistan since 2001, of the Carnegie Endowment (2026, https://carnegieendowment.org/research/2026/01/a-quarter-century-of-nuclear-south-asia-nuclear-india-pakistan-crises).
 */
export const crises: readonly { name: string; year: number; pair: string; fight: boolean }[] = [
  { name: 'Berlin', year: 1958, pair: 'RUS-USA', fight: false }, { name: 'Berlin', year: 1961, pair: 'RUS-USA', fight: false }, { name: 'Cuba', year: 1962, pair: 'RUS-USA', fight: false }, { name: 'Ussuri', year: 1969, pair: 'CHN-RUS', fight: true },
  { name: 'the war of October 1973', year: 1973, pair: 'RUS-USA', fight: false }, { name: 'Kashmir', year: 1990, pair: 'IND-PAK', fight: true }, { name: 'the Taiwan Strait', year: 1996, pair: 'CHN-USA', fight: false }, { name: 'Kargil', year: 1999, pair: 'IND-PAK', fight: true },
  { name: 'the attack on India’s parliament', year: 2002, pair: 'IND-PAK', fight: true }, { name: 'Mumbai', year: 2008, pair: 'IND-PAK', fight: false }, { name: 'Uri', year: 2016, pair: 'IND-PAK', fight: true }, { name: 'Doklam', year: 2017, pair: 'CHN-IND', fight: false },
  { name: 'Balakot', year: 2019, pair: 'IND-PAK', fight: true }, { name: 'Ladakh', year: 2020, pair: 'CHN-IND', fight: true }, { name: 'Pahalgam', year: 2025, pair: 'IND-PAK', fight: true },
]
