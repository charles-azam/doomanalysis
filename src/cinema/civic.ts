import type { Plot } from './story.ts'

export const civic: Plot[] = [
  {
    name: 'The milk run',
    scenes: [
      [
        'COL', 'fracture', 'An empty churn reaches Pasto',
        'After the mountain truce breaks down, dairy families send an empty churn to the talks in Pasto. They have been pouring milk away for weeks. Food deliveries falter across the south.',
        'diet', -3,
      ],
      [
        'COL', 'pact', 'A ceasefire until breakfast',
        'The negotiators agree to quiet mornings on the farm roads. The first lorries down from the hills bring milk to the city and take sacks of flour back up.',
        'diet', 2,
      ],
      [
        'ECU', 'port', 'The morning road crosses a border',
        'Wholesalers in Tulcán open their yards before dawn to join the Colombian convoy. A surge in orders for Ecuadorian rice turns the temporary crossing into a regular market.',
        '1006', 16,
      ],
      [
        'COL', 'money', 'The land claims follow the lorries',
        'Trade lifts farm incomes and the price of pasture. Families coming home with old deeds find new dairies on their plots. Judges freeze sales along the road.',
        'income', 3,
      ],
      [
        'COL', 'harvest', 'A share of every litre',
        'With the next milking season at risk, the dairies offer returning families a choice of land or shares. The milk union buys the disputed herds while the courts settle title.',
        'diet', 2,
      ],
      [
        'COL', 'pact', 'The afternoon bus is back',
        'A permanent settlement opens the roads all day. At the Pasto depot, the first scheduled afternoon coach in a generation backs into a bay once reserved for milk.',
        'income', 5,
      ],
    ],
  },
  {
    name: 'The barrels already sold',
    scenes: [
      [
        'NGA', 'money', 'A creditor at the loading berth',
        'Nigeria pledges future crude cargoes to refinance a wall of debt. As shipments surge out of the delta, the receipts go straight to an account abroad.',
        '2709', 12,
      ],
      [
        'NGA', 'fracture', 'Friday passes without pay',
        'An oil slump leaves too little cash after the automatic deductions. In Port Harcourt, public employees take their payslips to grocers willing to extend credit.',
        'income', -5,
      ],
      [
        'NGA', 'port', 'Fertiliser earns hard currency',
        'The treasury offers scarce foreign exchange to plants that sell abroad. Nitrogen fertiliser leaves the docks on long contracts. Dealers in Kano start breaking open sacks to sell by the bowl.',
        '3102', 21,
      ],
      [
        'NGA', 'harvest', 'The lean season comes early',
        'A poor maize harvest follows the retreat from fertiliser. Mills cut their runs. At a school outside Kaduna, the kitchen moves lunch to the morning so pupils stay for lessons.',
        'diet', -5,
      ],
      [
        'NGA', 'pact', 'The cargo clause goes to a vote',
        'A creditors’ assembly accepts a pause in oil payments for a share of future gas receipts. Fertiliser plants must fill domestic planting orders before booking a ship.',
        '3102', -19,
      ],
      [
        'NGA', 'money', 'The grocer closes the book',
        'A harvest recovery brings back cash customers in Port Harcourt. The shopkeeper writes off the old salary tabs. Her savings went with them, and her daughter takes a job away.',
        'diet', 4,
      ],
    ],
  },
  {
    name: 'The sale of the town hall',
    scenes: [
      [
        'FRA', 'money', 'A new landlord for the republic',
        'Borrowing costs climb through a recession. Paris lets towns sell public buildings and lease them back. In Saint-Étienne, the mayor signs away the wedding room along with the offices.',
        'income', -3,
      ],
      [
        'FRA', 'fracture', 'Rent day falls before payday',
        'The leases rise with prices while tax receipts stall. Towns cancel repair orders across France. A plasterer in the Loire collects his final cheque beneath a leaking ceiling.',
        'income', -2,
      ],
      [
        'BEL', 'money', 'French rents reach Belgian pensions',
        'A freeze on municipal rents hits retirement funds across the border. In Liège, pensioners open letters explaining why a dispute over French town halls has cut their winter supplement.',
        'income', -1,
      ],
      [
        'FRA', 'pact', 'Two sets of keys on the table',
        'With credit returning, Belgian pension trustees offer to surrender the leases for long French bonds. The towns demand repair budgets before they take the keys.',
        'income', 2,
      ],
      [
        'FRA', 'industry', 'Scaffolding returns to the square',
        'A national buyback funded by a property levy clears the rent arrears. Builders reopen apprenticeships as the first round of public work reaches former industrial towns.',
        'income', 3,
      ],
      [
        'FRA', 'money', 'A wedding under a dry roof',
        'Saint-Étienne takes its name off the tenants’ register. The plasterer’s apprentice gets married upstairs. The levy survives the recovery and appears on her first property bill.',
        'income', 1,
      ],
    ],
  },
  {
    name: 'Rice for two addresses',
    scenes: [
      [
        'IND', 'harvest', 'A grain card stays behind',
        'A poor monsoon sends families looking for work. At a Surat mill gate, recruits from Bihar compare the grain cards they left at home so their children could eat.',
        'diet', -4,
      ],
      [
        'IND', 'port', 'The state buys the export crop',
        'India redirects rice from export auctions to city ration shops. Mill workers join the queue at dawn and learn their entire household allowance must be collected in one place.',
        '1006', -18,
      ],
      [
        'IND', 'silicon', 'The missing half of the family',
        'A new fraud detector flags households drawing grain in distant districts. Suspended cards pile up in factory clinics. An appeals clerk in Surat keeps a map of railway tickets as evidence.',
        'diet', -2,
      ],
      [
        'IND', 'pact', 'A railway ticket wins an appeal',
        'A judge accepts the clerk’s map. The food ministry allows families to split their allowance between home and work. Extra grain comes from another cut to rice shipments.',
        '1006', -9,
      ],
      [
        'BGD', 'harvest', 'The price of a ration next door',
        'With Indian rice harder to buy, Bangladeshi importers turn to distant ports. Higher freight bills eat into the subsidy. Bakers in Khulna sell loaves by the slice.',
        'diet', -3,
      ],
      [
        'IND', 'pact', 'Two kitchens draw on one harvest',
        'A run of full granaries lets India restore rice deliveries to its neighbours. The split allowance becomes permanent. In Surat a worker collects her share after her mother has drawn hers in Bihar.',
        '1006', 23,
      ],
    ],
  },
  {
    name: 'The borrowed hands',
    scenes: [
      [
        'CHN', 'silicon', 'A bonus for a year in gloves',
        'Car plants in Guangzhou pay assemblers to wear motion sensors. The workers teach an AI how to fit trim around a crooked seam. Orders pour in for cars finished on the new lines.',
        '8703', 17,
      ],
      [
        'VNM', 'industry', 'The gloves arrive without their owners',
        'A factory near Hải Phòng buys the Guangzhou assembly model. Its first export cars carry a familiar detail, a neat fold that a retired trimmer recognises in a showroom video.',
        '8703', 24,
      ],
      [
        'CHN', 'fracture', 'The trimmers ask for royalties',
        'A slump in factory hiring brings former assemblers back to the gates. They bring their old bonus slips. The small print covers training in one plant, with no mention of overseas copies.',
        'income', -2,
      ],
      [
        'CHN', 'silicon', 'The court orders a clean build',
        'Judges suspend disputed models until exporters can trace each licence. Car plants reopen manual finishing bays. A backlog of unfinished doors spills into a staff car park.',
        '8703', -13,
      ],
      [
        'VNM', 'pact', 'A payslip for a machine shift',
        'Vietnamese buyers agree to pay into a workers’ trust for each licensed shift. Car shipments resume from Hải Phòng. The trust gives original trainers a vote on new uses.',
        '8703', 15,
      ],
      [
        'CHN', 'money', 'The last cheque for the old hands',
        'A new generation of assembly models learns from simulated parts. Car exports rise again. The trust sends its final royalty with an invitation to apply for retraining.',
        '8703', 11,
      ],
    ],
  },
  {
    name: 'The return ticket',
    scenes: [
      [
        'UKR', 'pact', 'A peace timetable at Lviv',
        'An enduring settlement brings a rush of homecomings. The station opens a desk for returning tradespeople. Builders leave the platform with contracts to restore whole streets.',
        'income', 7,
      ],
      [
        'POL', 'care', 'The night rota has holes',
        'Workers returning to Ukraine leave care homes in eastern Poland short of staff. Family members cut paid hours to look after parents. Lublin asks for a train timed to shift changes.',
        'income', -1,
      ],
      [
        'UKR', 'money', 'A bed costs a builder’s wage',
        'The rebuilding boom pushes rents beyond the reach of the crews. In Lviv, an overnight train fills with workers who have a job in the city and a room across the border.',
        'income', 5,
      ],
      [
        'POL', 'pact', 'Two pensions on one ticket',
        'Poland and Ukraine agree to recognise care credentials and pension contributions across the border. A morning service from Przemyśl carries nurses west and plasterers east.',
        'income', 3,
      ],
      [
        'UKR', 'industry', 'The station gets an upstairs',
        'Railway towns lease land above their freight yards for housing. A surge in apartment construction absorbs cement once destined for export. The first leases go to shift workers.',
        '2523', -12,
      ],
      [
        'UKR', 'pact', 'The return desk sells season tickets',
        'The last temporary hostel in Lviv closes as families move into railway flats. The station keeps its extra desk. Its biggest sellers are monthly passes valid on both sides.',
        'income', 4,
      ],
    ],
  },
  {
    name: 'The children of the evening tariff',
    scenes: [
      [
        'ZAF', 'grid', 'The cheap hour moves to noon',
        'A glut of midday solar power sends electricity across southern Africa at bargain prices. At supper time the price soars. In Soweto, children come home to prepaid meters blinking red.',
        '2716', 13,
      ],
      [
        'LSO', 'money', 'An ironing board in the playground',
        'Cheaper daytime power draws sewing work to Maseru. Schools rent out sockets between lessons. Parents arrive with irons and slow cookers while their children sit exams.',
        'income', 4,
      ],
      [
        'ZAF', 'grid', 'The rich buy the sunset',
        'Households with savings buy batteries to resell power at dusk. Dealers divert battery shipments to the domestic market. The cost of the old evening grid falls on the remaining customers.',
        '8507', -16,
      ],
      [
        'BWA', 'industry', 'A second life for the bus fleet',
        'A workshop in Gaborone wins regional orders to rebuild retired bus batteries for neighbourhood power stores. The first units go to a South African distributor supplying schools across the region.',
        '8507', 22,
      ],
      [
        'LSO', 'pact', 'The school sells power after dark',
        'Maseru schools pool their new batteries and sell evening power back to the grid. The proceeds pay cooks to keep kitchens open after the last lesson.',
        'diet', 2,
      ],
      [
        'ZAF', 'grid', 'The first free hour is at supper',
        'A regional agreement reserves the first hour of public battery power for households with prepaid meters. South Africa trims evening exports. The red lights in Soweto go out as the stoves come on.',
        '2716', -8,
      ],
    ],
  },
  {
    name: 'An island with two postcodes',
    scenes: [
      [
        'KIR', 'tide', 'Salt reaches the school garden',
        'On South Tarawa, pupils take their last sweet potatoes home in paper bags. Salty wells and a run of missed food shipments give new force to a petition for collective relocation.',
        'diet', -5,
      ],
      [
        'FJI', 'pact', 'A lease with space for a council',
        'Fiji offers long leases outside Lautoka to whole island communities. A building rush begins. The site plan reserves a meeting house beside the new school.',
        'income', 4,
      ],
      [
        'KIR', 'fracture', 'The movers take the tax base',
        'Shopkeepers follow their customers to Fiji. Receipts collapse on Tarawa. Residents who stayed behind are asked to finance the water service their relatives still need on visits home.',
        'income', -6,
      ],
      [
        'NZL', 'port', 'The mail boat gets a new cargo',
        'A regional fund orders spare batteries from New Zealand for water plants on the islands losing residents. Mail boats collect the heavy cases at a depot in Fiji.',
        '8507', 15,
      ],
      [
        'FJI', 'money', 'An argument over two rates bills',
        'As the building boom fades, families near Lautoka face a local levy and a bill for services back home. Fiji offers to collect both in exchange for seats on the water board.',
        'income', -1,
      ],
      [
        'KIR', 'pact', 'A vote comes back by boat',
        'Overseas households approve a permanent water levy. The first harvest from a newly irrigated school garden goes aboard the mail boat, addressed to the sister school in Fiji.',
        'diet', 3,
      ],
    ],
  },
  {
    name: 'The car with three passports',
    scenes: [
      [
        'MEX', 'industry', 'The customs office moves indoors',
        'A fast lane opens for Mexican cars with electronic records of every part. In Saltillo, customs staff move onto the assembly line. Cars clear the border before they leave the building.',
        '8703', 14,
      ],
      [
        'USA', 'silicon', 'A machine rejects a rebuilt part',
        'An automated origin check refuses components with two serial numbers. American plants lose export clearance for cars fitted with remanufactured gearboxes. Dealers start stripping them out.',
        '8703', -9,
      ],
      [
        'CAN', 'fracture', 'Windsor runs short of empty lots',
        'Canada applies the same rule to incoming parts. Cars waiting for a ruling fill overflow lots around Windsor. A junior hockey league gives up its parking spaces for the season.',
        '8703', -15,
      ],
      [
        'MEX', 'money', 'The salvage yards go quiet',
        'Assembly orders return to suppliers that can certify every component as new. Small rebuilders in Monterrey sell their tools. The export figures recover before the neighbourhood does.',
        '8703', 8,
      ],
      [
        'USA', 'pact', 'A second birth certificate for engines',
        'A continental trade panel recognises rebuilt parts if an inspector signs a new record linked to the old one. Orders flood into the surviving machine shops around Detroit.',
        '8703', 11,
      ],
      [
        'MEX', 'industry', 'The new cars pass the old shops',
        'Saltillo celebrates another year of rising exports. A bus drops inspectors at a single certification centre. The last row of independent rebuilders in Monterrey is now a storage depot.',
        '8703', 6,
      ],
    ],
  },
  {
    name: 'The winter price of water',
    scenes: [
      [
        'KGZ', 'tide', 'A reservoir spends the spring in winter',
        'A cold spell prompts an early release of mountain water to generate power. By planting time the canals around the Ferghana Valley run low. Millers bid up the price of grain.',
        'diet', -3,
      ],
      [
        'UZB', 'fracture', 'A dry canal empties the talks',
        'Farmers near Andijan abandon a summer planting. As crop deliveries shrink, Uzbekistan leaves regional water talks and demands a guaranteed date for the first irrigation flow.',
        'diet', -4,
      ],
      [
        'KAZ', 'harvest', 'A wheat train buys a hearing',
        'Kazakhstan offers grain on credit to bring its neighbours back to the table. Extra wheat trains roll south. The loan falls due after the next full summer harvest.',
        '1001', 18,
      ],
      [
        'UZB', 'grid', 'Gas for a later thaw',
        'Uzbekistan commits winter gas deliveries upstream in exchange for a later release of water. Heating crews in the valley receive the first timetable signed by both sides.',
        '2711', 12,
      ],
      [
        'KGZ', 'storm', 'The snow fails to arrive',
        'A dry winter leaves too little water to honour the timetable even with the extra gas. Power rationing closes workshops in Osh. The agreement goes to an emergency hearing.',
        'income', -4,
      ],
      [
        'UZB', 'pact', 'An orchard gets its turn',
        'The revised pact shares shortages and gives permanent orchards priority over new planting. Outside Andijan, growers pick apricots again. A row of abandoned cotton fields marks the price.',
        'diet', 3,
      ],
    ],
  },
  {
    name: 'The interview in the stairwell',
    scenes: [
      [
        'MAR', 'silicon', 'A factory hires by voice',
        'An export boom puts Tangier car plants in a hurry to recruit. An AI conducts interviews by phone. Applicants begin borrowing the quiet stairwell of a hotel near the port.',
        '8703', 16,
      ],
      [
        'TUN', 'industry', 'A queue forms outside a sound booth',
        'Electronics factories bring the same hiring service to Tunis. As chip orders climb, a recording studio discovers it can earn more renting silence to jobseekers than recording music.',
        '8542', 13,
      ],
      [
        'MAR', 'fracture', 'The same answer gets two scores',
        'Apprentices submit identical interviews with and without street noise. The results force a hiring freeze just as a new export model is due to leave Tangier.',
        '8703', -8,
      ],
      [
        'ESP', 'pact', 'The apprentices take the ferry',
        'Spanish assemblers pick up orders lost in Morocco. Apprentices carry their recordings to a buyers’ meeting in Algeciras and ask for a hiring standard on both shores.',
        '8703', 7,
      ],
      [
        'TUN', 'money', 'An audition on the factory floor',
        'Buyers agree to fund paid practical trials instead of voice screening. A rush of applications fills the training benches in Tunis. Chip shipments dip while supervisors run the trials.',
        '8542', -6,
      ],
      [
        'MAR', 'industry', 'The stairwell falls quiet',
        'Car shipments recover under a new hiring agreement. A recruit who once borrowed the hotel stairs earns her first full wage showing candidates how to read a wiring diagram.',
        '8703', 12,
      ],
    ],
  },
  {
    name: 'The berth for a sick sailor',
    scenes: [
      [
        'PHL', 'care', 'A hospital bill follows the ship',
        'A dispute over who pays for treatment abroad strands crews between contracts. Families in Iloilo sell motorbikes to cover hospital deposits. Recruitment stalls across the shipping industry.',
        'income', -2,
      ],
      [
        'MYS', 'port', 'A clinic opens on the quay',
        'Port Klang offers treatment against a claim on the vessel’s insurance. Orders for Malaysian medicines rise as shipowners stock up for the next stretch at sea.',
        '3004', 9,
      ],
      [
        'IDN', 'fracture', 'A ship changes flags and leaves the bill',
        'Unpaid claims pile up when vessels change registers. Clinics in Surabaya demand cash again. Ships divert to ports with cheaper terms, taking repair orders with them.',
        'income', -1,
      ],
      [
        'PHL', 'pact', 'The crew brings its own insurance',
        'Filipino seafarers pool a slice of each contract in a medical fund that travels with the worker. Recruiters offering the plan fill their berths first. Departures pick up in Manila.',
        'income', 3,
      ],
      [
        'MYS', 'care', 'A pharmacy accepts the crew card',
        'The fund negotiates a common list of medicines with ports around the region. Malaysian suppliers start sending the same labelled packs to dispensaries from Penang to Java.',
        '3004', 14,
      ],
      [
        'IDN', 'pact', 'The ship leaves without its patient',
        'A port agreement guarantees a recovering sailor a flight home. Repair work returns to Surabaya. On the first sailing under the pact, a hospital bed stays occupied after the berth empties.',
        'income', 4,
      ],
    ],
  },
]
