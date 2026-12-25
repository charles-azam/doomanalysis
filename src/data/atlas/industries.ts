// Separate editorial research. No entry here is used for forecasting.
type Sector = {
  slug: string
  name: string
  measures: [title: string, code: string, period?: string][]
  focus: string
  note: string
  source?: string
  firms: [stage: string, firm: string, detail: string, source: string][]
}
export const sectors: Sector[] = [
  {
    slug: 'agriculture',
    name: 'Farms and food',
    measures: [
      ['Cereal harvest', 'AG.PRD.CREL.MT'],
      ['Arable land', 'AG.LND.ARBL.HA'],
      ['Cereal yield', 'AG.YLD.CREL.KG'],
      ['Potash · K₂O', 'materials-potash', '2024'],
    ],
    focus: 'Land and yield',
    note: 'Cereal output equals harvested cereal area × yield. Arable land also includes fields under other crops and fallow land. A very high yield on a small irrigated area can coexist with a small harvest.',
    source: 'https://files-faostat.fao.org/production/QCL/QCL_methodology_e.pdf#page=1',
    firms: [
      [
        'Fertilizer',
        'Nutrien',
        'Mines potash and separates the potassium salts used in fertilizer.',
        'https://www.nutrien.com/about/our-business/potash',
      ],
      [
        'Planting',
        'John Deere',
        'Precision planters place seeds quickly during the short window when soil moisture permits planting.',
        'https://www.deere.com/en-us/products-solutions/planters',
      ],
      [
        'Processing',
        'ADM',
        'Stores and transports crops, crushes oilseeds and processes grains.',
        'https://www.adm.com/globalassets/sustainability/sustainability-reports/pdfs/adm-sustainable-financing-framework_vf.pdf#page=3',
      ],
    ],
  },
  {
    slug: 'electricity',
    name: 'Electricity',
    measures: [
      ['Generation', 'compute-electricity', '2025'],
      ['Wind capacity', 'energy-wind', '2025'],
      ['Use per person', 'EG.USE.ELEC.KH.PC'],
    ],
    focus: 'Capacity and generation',
    note: 'One gigawatt running continuously for 8,760 hours produces 8.76 TWh. At a hypothetical 40% capacity factor it produces 3.50 TWh. Neither annual figure tells you how much power is available on a windless evening.',
    firms: [
      [
        'Wind',
        'Vestas',
        'The V236 offshore turbine is rated at 15 MW.',
        'https://www.vestas.com/en/energy-solutions/offshore-wind-turbines/V236-15MW',
      ],
      [
        'Nuclear',
        'EDF',
        'EDF SA generated 373 TWh of nuclear power in mainland France in 2025.',
        'https://www.edf.fr/sites/groupe/files/2026-04/2026-04-02-urd-edf-2025-en.pdf#page=23',
      ],
      [
        'Grid',
        'GE Vernova',
        'Power transformers connect generators and transmission networks operating at different voltages.',
        'https://www.gevernova.com/electrification/sites/default/files/2025-06/POWER%20TRANSFORMERS%20AND%20REACTORS-Brochure-EN-33273-Hybrid-202502-R002.pdf#page=3',
      ],
    ],
  },
  {
    slug: 'oil-gas-coal',
    name: 'Oil, gas and coal compared',
    measures: [
      ['Crude oil', 'energy-oil', 'Jan 2026'],
      ['Marketed gas', 'energy-gas', '2025'],
      ['Coal', 'energy-coal', '2024'],
    ],
    focus: 'Moving gas overseas',
    note: 'Liquefaction reduces gas volume roughly 600-fold. A seller with gas wells still needs a pipeline to a liquefaction plant, tankers and a receiving terminal to reach an overseas buyer.',
    source: 'https://www.cheniere.com/about/lng-101',
    firms: [
      [
        'Extraction',
        'Aramco',
        'Develops oil and gas deposits and feeds crude into refineries.',
        'https://www.aramco.com/en/investors/annual-report/business-model',
      ],
      [
        'Refining',
        'Aramco',
        'Refineries turn crude into transport fuels, lubricants and other products.',
        'https://www.aramco.com/en/what-we-do/energy-products/refined-products',
      ],
      [
        'LNG',
        'Cheniere',
        'Removes impurities before cooling gas for shipment by sea.',
        'https://www.cheniere.com/about/lng-101',
      ],
    ],
  },
  {
    slug: 'aluminium',
    name: 'Aluminium',
    measures: [
      ['Bauxite', 'materials-bauxite', '2024'],
      ['Alumina', 'materials-alumina', '2024'],
      ['Primary aluminium', 'energy-aluminium', '2024'],
    ],
    focus: 'From ore to metal',
    note: 'At Pinjarra, Alcoa illustrates the mass balance with 8 tonnes of bauxite → 2 tonnes of alumina → 1 tonne of aluminium. Ore grade changes the first ratio. The three columns count different materials.',
    source: 'https://aacom.apps.alcoa.com/australia/en/pdf/eip_pinjarra.pdf#page=12',
    firms: [
      [
        'Mining',
        'Rio Tinto',
        'Extracts bauxite, the ore used to produce alumina.',
        'https://www.riotinto.com/en/products/Aluminium',
      ],
      [
        'Refining',
        'Alcoa',
        'Pinjarra in Western Australia refines the ore into alumina.',
        'https://aacom.apps.alcoa.com/australia/en/pdf/eip_pinjarra.pdf#page=12',
      ],
      [
        'Smelting',
        'Rio Tinto',
        'Smelters use electricity to separate aluminium from oxygen in alumina.',
        'https://www.riotinto.com/news/stories/how-aluminium-is-made-and-why-it-matters',
      ],
    ],
  },
  {
    slug: 'steel-copper',
    name: 'Steel and copper compared',
    measures: [
      ['Usable iron ore', 'materials-iron_ore', '2024'],
      ['Crude steel', 'materials-steel', '2025'],
      ['Mined copper', 'energy-copper', '2024'],
      ['Refined copper', 'materials-copper_refining', '2024'],
    ],
    focus: 'Where the metal changes hands',
    note: 'Chile leads copper mining. China leads refining. Subtracting mine output from refined output would miss scrap, inventories and trade in intermediate products.',
    firms: [
      ['Iron ore', 'BHP', 'Supplies iron ore to steelmakers.', 'https://www.bhp.com/what-we-do/products'],
      [
        'Steel',
        'ArcelorMittal',
        'The Gijón plant switched from blast-furnace hot metal to an electric arc furnace while the rolling mills kept running.',
        'https://corporate.arcelormittal.com/media/news/non-regulatory-news/arcelormittal-commissions-new-electric-arc-furnace-in-gijon',
      ],
      [
        'Copper',
        'BHP',
        'Supplies copper used in wiring and electrical equipment.',
        'https://www.bhp.com/what-we-do/products',
      ],
    ],
  },
  {
    slug: 'batteries',
    name: 'Batteries',
    measures: [
      ['Lithium mining', 'materials-lithium_mine', '2024'],
      ['Nickel mining', 'materials-nickel', '2024'],
      ['Copper mining', 'energy-copper', '2024'],
    ],
    focus: 'Cathode chemistry',
    note: 'A lithium iron phosphate cathode uses no nickel. A nickel-rich cathode does. The rankings cover each metal’s entire mine output across all uses. Only a fraction reaches battery factories.',
    source: 'https://www.catl.com/en/uploads/1/file/public/202607/20260726183038_o3bw63s1aa.pdf#page=13',
    firms: [
      [
        'Refining',
        'Albemarle',
        'Converts brine or hard rock into battery-grade lithium carbonate or hydroxide.',
        'https://www.albemarle.com/cl/en/what-we-offer/reliable-supply/lithium-resources-processing',
      ],
      [
        'Cells',
        'Panasonic Energy',
        'Manufactures cylindrical lithium-ion cells.',
        'https://energy.panasonic.com/na/business/products/lithium-ion',
      ],
      [
        'Systems',
        'CATL',
        'Offers electric vehicle and storage systems with different cathode chemistries.',
        'https://www.catl.com/en/uploads/1/file/public/202607/20260726183038_o3bw63s1aa.pdf#page=13',
      ],
    ],
  },
  {
    slug: 'semiconductors',
    name: 'Chips',
    measures: [
      ['Top ten foundries', 'compute-foundries', 'Q4 2023'],
      ['DRAM', 'compute-dram', 'Q1 2026'],
      ['High-bandwidth memory', 'compute-hbm', 'Q1 2026'],
    ],
    focus: 'Memory bandwidth',
    note: 'Stacking DRAM dies and connecting them vertically gives a processor more paths to memory. High-bandwidth memory is part of the wider DRAM market, so the two revenue shares cannot be added.',
    source: 'https://product.skhynix.com/products/dram/hbm.go',
    firms: [
      [
        'Lithography',
        'ASML',
        'EUV systems print circuit patterns using light with a wavelength of 13.5 nm.',
        'https://www.asml.com/en/products/euv-lithography-systems',
      ],
      [
        'Fabrication',
        'TSMC',
        'Manufactures chips from designs supplied by customers.',
        'https://www.tsmc.com/english/aboutTSMC/dc_infographics_foundry',
      ],
      [
        'Memory',
        'SK hynix',
        'Connects stacked memory dies through silicon vias.',
        'https://product.skhynix.com/products/dram/hbm.go',
      ],
    ],
  },
  {
    slug: 'transport',
    name: 'All transport compared',
    measures: [
      ['Motor vehicles', 'robots-factories', '2025'],
      ['Port traffic', 'IS.SHP.GOOD.TU', '2024'],
      ['Air passengers', 'IS.AIR.PSGR'],
    ],
    focus: 'What crosses a border',
    note: 'Port traffic counts container handling in twenty-foot equivalents (TEU), including transfers between ships. Air traffic counts passengers carried by nationally registered airlines. Neither measures the value of goods traded.',
    source: 'https://data.worldbank.org/indicator/IS.SHP.GOOD.TU',
    firms: [
      [
        'Assembly',
        'Toyota',
        'Just-in-time production coordinates parts deliveries with assembly.',
        'https://www.toyota-global.com/company/history_of_toyota/75years/data/automotive_business/production/system/change.html',
      ],
      [
        'Shipping',
        'Maersk',
        'Runs ocean container services between ports.',
        'https://www.maersk.com/transportation-services/ocean-transport',
      ],
      [
        'Aircraft',
        'Airbus',
        'Delivered 793 commercial aircraft in 2025.',
        'https://www.airbus.com/sites/g/files/jlcbta136/files/2026-03/aero-notes-68_march-2026-2_1.pdf#page=4',
      ],
    ],
  },
  {
    slug: 'forestry',
    name: 'Wood and paper',
    measures: [
      ['Forest area', 'AG.LND.FRST.K2'],
      ['Forest cover', 'AG.LND.FRST.ZS'],
      ['Net area change', 'forest-change'],
    ],
    focus: 'Forest stock and harvest',
    note: 'Net area change subtracts forest area in 2015 from the latest common year. Regrowth in one region can offset clearance in another. Area alone tells us little about timber available to mills.',
    source: 'https://data.worldbank.org/indicator/AG.LND.FRST.K2',
    firms: [
      [
        'Fibre',
        'Suzano',
        'Makes pulp from eucalyptus for paper and other products.',
        'https://www.suzano.com.br/en/products-and-brands/raw-material/pulp',
      ],
      [
        'Pulp',
        'Stora Enso',
        'Beihai mill in China has annual pulp capacity of 240,000 tonnes.',
        'https://www.storaenso.com/en/newsroom/news/2026/6/beihai-mill-10-years',
      ],
      [
        'Packaging',
        'Stora Enso',
        'The same mill can make 600,000 tonnes of food-grade packaging board a year.',
        'https://www.storaenso.com/en/newsroom/news/2026/6/beihai-mill-10-years',
      ],
    ],
  },
  {
    slug: 'water',
    name: 'Water use',
    measures: [
      ['Withdrawals', 'materials-water', '2020'],
      ['Water stress', 'ER.H2O.FWST.ZS'],
      ['Safe drinking water', 'SH.H2O.SMDW.ZS'],
    ],
    focus: 'Why stress can exceed 100%',
    note: 'The denominator is renewable freshwater available after environmental needs. Withdrawals can exceed this amount when users draw down stored groundwater. Drinking water access measures the share of people served.',
    source: 'https://data.worldbank.org/indicator/ER.H2O.FWST.ZS',
    firms: [
      [
        'Irrigation',
        'Netafim',
        'Buried drip lines deliver water near plant roots. Root intrusion can block outlets.',
        'https://www.netafim.com/globalassets/local/uae/irrigating-the-future-pdfs/drip-irrigation---understanding-the-basics.pdf#page=88',
      ],
      [
        'Desalination',
        'Veolia',
        'Reverse osmosis at Fujairah 2 in the UAE produces 136,500 m³ per day.',
        'https://www.near-middle-east.veolia.com/our-services/our-vision/our-references/fujairah-2-reverse-osmosis-desalination-plant-united-arab',
      ],
      [
        'Reuse',
        'Veolia',
        'Treats wastewater for reuse in irrigation and industry.',
        'https://www.veolia.com/en/water/collection-treatment-wastewater-reuse',
      ],
    ],
  },
]
