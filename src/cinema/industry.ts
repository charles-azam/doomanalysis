import type { Plot } from './story.ts'

export const industry: Plot[] = [
  {
    name: 'The blue key',
    scenes: [
      [
        'KEN', 'industry', 'One key fits every bike in Kisumu',
        'Motorcycle taxi drivers pool their savings to buy a battery depot. The blue key on each rider’s wrist opens any charged pack on the shelf.',
        'income', 4,
      ],
      [
        'UGA', 'port', 'The key crosses Lake Victoria',
        'Fish traders in Jinja fit the same packs to their refrigerated boxes. The boxes travel to market on the backs of the taxis, still humming.',
        'diet', 3,
      ],
      [
        'CHN', 'industry', 'A factory takes orders from the riders',
        'An assembly plant in Shenzhen drops its exclusive dealer. East African depots can now order batteries by the container and print their own blue keys.',
        '8507', 14,
      ],
      [
        'KEN', 'money', 'An empty shelf at rush hour',
        'The depot’s oldest packs begin retiring together. The replacement fund has gone into new branches. Drivers queue overnight to secure the morning fares.',
        'income', -3,
      ],
      [
        'RWA', 'pact', 'Kigali sells a lifetime of rides',
        'Riders vote to put a slice of each fare into a trust that owns the next battery. The trust buys the troubled Kisumu depots.',
        'income', 5,
      ],
      [
        'UGA', 'harvest', 'The oldest packs stay on shore',
        'A cold store opens at Jinja landing with racks of retired taxi batteries. The fish auction moves to daylight. Buyers can finally see what they are bidding on.',
        'diet', 4,
      ],
    ],
  },
  {
    name: 'The line on the dam',
    scenes: [
      [
        'ZMB', 'tide', 'A chalk line above the lake',
        'The reservoir at Kariba sinks below the mark agreed with the copper refiners. At the end of the shift, workers in Kitwe leave their boots on the factory steps.',
        '7403', -31,
      ],
      [
        'ZWE', 'fracture', 'Two readings of the same lake',
        'Harare disputes the power allocation across the dam. Both governments send surveyors. Small mills around the capital begin charging for a place in the grinding queue.',
        'diet', -6,
      ],
      [
        'MOZ', 'grid', 'Maputo quotes an emergency tariff',
        'Mozambique offers power to its inland neighbours at a premium. Aluminium makers turn down the furnaces to free up electricity for sale.',
        '2716', 24,
      ],
      [
        'ZMB', 'industry', 'Copper leaves before refining',
        'Trucks take concentrate south to ports instead of stopping at the refinery. A generation of apprentices finds work checking axle weights at the border.',
        '7403', -28,
      ],
      [
        'ZWE', 'pact', 'A single meter for Kariba',
        'The neighbours agree to publish lake readings and daily power releases together. Millers get a fixed slot before breakfast, even in the dry months.',
        'diet', 4,
      ],
      [
        'ZMB', 'grid', 'The lights return to an empty plant',
        'The lake recovers. At Kitwe, buyers have signed long contracts elsewhere and the old shift has scattered. Only the small casting shop reopens.',
        '7403', 6,
      ],
    ],
  },
  {
    name: 'The price of a lock',
    scenes: [
      [
        'PAN', 'storm', 'The canal auctions its last deep slots',
        'Low water leaves ships waiting off Colón. A gas carrier wins the last auction of the week. The grain ship behind it starts unloading onto lorries.',
        'income', -6,
      ],
      [
        'USA', 'port', 'A train takes the long way west',
        'Grain merchants divert export orders from Gulf barges to trains bound for Washington State. Wheat piles up under tarpaulins outside Tacoma.',
        '1001', -14,
      ],
      [
        'MEX', 'industry', 'Two oceans on a single freight bill',
        'A railway through southern Mexico sells a guaranteed transfer between ships. The station café in Matías Romero hires back its overnight cook.',
        'income', 5,
      ],
      [
        'PAN', 'money', 'Ships book rain insurance',
        'Panama sells passage contracts with refunds tied to the lake gauge. After another dry season, the refunds consume the money reserved for a new water supply.',
        'income', -7,
      ],
      [
        'CRI', 'harvest', 'Refrigerated boxes lose their place',
        'Higher bids from carmakers crowd fruit off the Mexican railway. Wholesalers in Limón buy stranded produce for school kitchens at a steep discount.',
        'diet', 2,
      ],
      [
        'PAN', 'port', 'The rain comes back before the customers',
        'The first fully laden ship in months clears the locks without a queue. Its captain sees rows of idle tugs. The railway has kept its biggest contracts.',
        'income', 1,
      ],
    ],
  },
  {
    name: 'The metal under the street',
    scenes: [
      [
        'DEU', 'grid', 'Hamburg puts its buried copper up for sale',
        'A district heating project uncovers a disused telephone network. The city auctions the old cable by street and pays for a new school roof with the proceeds.',
        '7403', 11,
      ],
      [
        'POL', 'industry', 'A refinery buys the city maps',
        'A plant outside Legnica starts buying rights to metal under whole neighbourhoods. Its purchasing office employs more archivists than geologists.',
        '7403', 19,
      ],
      [
        'CHL', 'money', 'The bid for a new mine comes up short',
        'European buyers cut orders for fresh copper. A proposed pit outside Calama loses its financing. The prefabricated dormitories go back on the trucks.',
        '2603', -17,
      ],
      [
        'PER', 'pact', 'Miners offer a lifetime buyback',
        'A consortium in Arequipa offers to take old conductors back whenever a customer replaces a power line. Utilities place orders on the strength of the refund.',
        '7403', 13,
      ],
      [
        'DEU', 'industry', 'The archive runs out of streets',
        'Hamburg’s last cable auction attracts a record bid. When the street opens, the ducts are bare. A contractor emptied them before the city began keeping digital records.',
        '7403', -22,
      ],
      [
        'CHL', 'grid', 'The pit gets a second hearing',
        'A utility signs a long copper contract in Calama. The town votes to permit a smaller mine after winning a share of the electricity from its solar field.',
        '2603', 16,
      ],
    ],
  },
  {
    name: 'The floating winter',
    scenes: [
      [
        'QAT', 'port', 'A winter fleet sets sail without a destination',
        'Gas carriers leave Ras Laffan with their cargoes still for sale. Dealers can bid for delivery until the captains reach the agreed turning point.',
        '2711', 17,
      ],
      [
        'KOR', 'money', 'Busan buys the fleet in a cold snap',
        'Heating companies outbid European buyers overnight. The ships turn east. A textile mill outside Busan gets its gas allocation back before the morning shift.',
        'income', 3,
      ],
      [
        'NLD', 'grid', 'A glasshouse grows dark in winter',
        'A cluster of growers near Rotterdam loses its gas contract. They empty the greenhouses and move the last tomato vines into a heated packing shed.',
        '2711', -26,
      ],
      [
        'NOR', 'pact', 'Oslo sells the right to stay warm',
        'Several cities buy a guaranteed floor under winter pipeline deliveries. In return they agree to pay through mild seasons, even for gas they leave underground.',
        '2711', 12,
      ],
      [
        'QAT', 'port', 'The ships wait for a cold day',
        'A mild winter on both sides of Eurasia leaves the floating traders without a buyer. The last cargo goes home. New charters are cancelled.',
        '2711', -21,
      ],
      [
        'NLD', 'industry', 'The tomatoes return under the glass',
        'A heat main reaches the empty nurseries from the port. The growers sell their winter gas contracts to a hospital group and start planting again.',
        'income', 3,
      ],
    ],
  },
  {
    name: 'Ore before breakfast',
    scenes: [
      [
        'SWE', 'port', 'An ore train misses the tide',
        'A washed-out stretch of track cuts Kiruna off from the Atlantic. With sidings full, the mine stops loading and the last crew walks home along the rails.',
        '2601', -35,
      ],
      [
        'NOR', 'money', 'A harbour puts its cranes to work on land',
        'In Narvik the idle ore crews start assembling sections of a replacement bridge. The harbour borrows against the fees from trains that have yet to run.',
        'income', -2,
      ],
      [
        'BRA', 'port', 'Steel buyers look across the Atlantic',
        'European mills reserve a season of iron ore cargoes out of Maranhão. A second tug crew moves into the old passenger terminal.',
        '2601', 19,
      ],
      [
        'SWE', 'fracture', 'The railway reopens to a dispute',
        'The first ore train rolls across the new span. Towns along the line refuse extra freight slots until passenger services return.',
        '2601', 8,
      ],
      [
        'NOR', 'pact', 'A seat on every morning train',
        'The railway agrees to reserve the dawn passage for passengers. The first train into Narvik brings nurses, schoolchildren and a relief crew for the docks.',
        'income', 3,
      ],
      [
        'SWE', 'industry', 'An entire mill moves north',
        'A steelmaker opens a plant beside the mine. Less ore leaves Sweden in raw form. The morning passenger train adds a stop at the factory gate.',
        '2601', -18,
      ],
    ],
  },
  {
    name: 'A ferry at every socket',
    scenes: [
      [
        'PHL', 'grid', 'The last ferry leaves its batteries behind',
        'At a small port on Cebu, the evening ferry exchanges its battery trailer for a full one. The trailer on the quay keeps the lights on at the fish market.',
        '8507', 15,
      ],
      [
        'IDN', 'port', 'An island pays its fare in power',
        'A ferry operator in Makassar offers free passage to villages that supply a charged trailer on arrival. The village committees order solar roofs in bulk.',
        '8541', 18,
      ],
      [
        'JPN', 'industry', 'A shipyard shrinks the engine room',
        'A yard near Kobe builds a ferry around a removable power deck. The space it frees below goes to a dormitory for passengers on the overnight crossing.',
        '8507', 12,
      ],
      [
        'PHL', 'storm', 'The boats stay in port for a week',
        'Rough seas interrupt the exchange. Empty trailers pile up on the smaller islands. Fish arrives spoiled at the first market after the storm.',
        'diet', -6,
      ],
      [
        'IDN', 'pact', 'A village strikes a trailer off the timetable',
        'An island council keeps a full battery ashore through the storm season. The ferry company demands cash fares again. Passengers vote to pay.',
        'income', -1,
      ],
      [
        'PHL', 'care', 'The ferry makes its quietest crossing',
        'A mobile clinic takes the passenger deck on the weekly run out of Cebu. The crew leaves a power trailer with each island’s nurses until its next visit.',
        'income', 4,
      ],
    ],
  },
  {
    name: 'The aluminium orchard',
    scenes: [
      [
        'ISL', 'grid', 'A smelter gives up its winter power',
        'A dry autumn leaves reservoirs short. An aluminium plant near Reykjavík closes a production line to release power for homes. Workers are offered a winter tending greenhouses.',
        '7601', -23,
      ],
      [
        'CAN', 'industry', 'Québec gets the orders and the argument',
        'Aluminium buyers turn to the St Lawrence. A new contract gives a smelter first call on cheap power, prompting a walkout by municipal leaders.',
        '7601', 14,
      ],
      [
        'ISL', 'harvest', 'The smelter crew picks its first pears',
        'The temporary growers deliver crates of fruit to Reykjavík. With another dry season ahead, they ask for a permanent lease on the heated glasshouses.',
        'diet', 2,
      ],
      [
        'NOR', 'grid', 'A power auction splits the metal trade',
        'A Norwegian recycler offers to buy electricity only when the wind blows. It wins the contract over a conventional smelter that needs a steady supply.',
        '7601', -9,
      ],
      [
        'CAN', 'pact', 'A town wins a share of the ingots',
        'The Québec plant settles its dispute with the towns. A portion of each sale pays for new insulation in the coldest homes along the river.',
        '7601', 8,
      ],
      [
        'ISL', 'industry', 'The empty hall fills with packing tables',
        'The old line will never restart. The workers buy the building and move in a fruit warehouse. The last ingot holds the door open on delivery days.',
        '7601', -12,
      ],
    ],
  },
  {
    name: 'The concrete harvest',
    scenes: [
      [
        'TUR', 'industry', 'A tower block goes to auction by the floor',
        'An Istanbul developer sells a vacant office tower in numbered sections. Buyers must collect each slab intact. The concrete is worth more with its old steel inside.',
        '2523', -8,
      ],
      [
        'GRC', 'port', 'A school crosses the Aegean in pieces',
        'A Greek island buys the tower’s lower floors for a new school. At the harbour a teacher checks the painted slab numbers against the classroom plan.',
        'income', 2,
      ],
      [
        'EGY', 'industry', 'The kilns lose an export market',
        'Mediterranean buyers cancel orders for cement as a trade in used floors spreads. A kiln near Alexandria closes for the summer and stays cold into winter.',
        '2523', -23,
      ],
      [
        'TUR', 'money', 'An insurer asks for the missing drawings',
        'A dispute over a reused beam ties up construction loans across Istanbul. Buyers discover that the paper records of many older buildings have been discarded.',
        'income', -4,
      ],
      [
        'GRC', 'pact', 'The island opens its school records',
        'Engineers publish the full history of the imported slabs, including the ones they rejected. Underwriters agree to cover projects with a matching public file.',
        'income', 3,
      ],
      [
        'EGY', 'port', 'The cement boats return with a second cargo',
        'Alexandria wins orders for fresh cement for foundations. The same ships bring back reusable floors for new flats around the harbour.',
        '2523', 17,
      ],
    ],
  },
  {
    name: 'The car that pays rent',
    scenes: [
      [
        'IND', 'grid', 'A parking space comes with a pay cheque',
        'A housing cooperative in Pune pays electric car owners to leave their vehicles plugged in at dusk. The lifts run on power from the basement during outages.',
        'income', 3,
      ],
      [
        'KOR', 'industry', 'Seoul sells a car with two odometers',
        'A carmaker adds a second counter for energy sold back to buildings. Apartment owners in foreign cities place orders before the first showroom opens.',
        '8703', 18,
      ],
      [
        'IND', 'money', 'A tenant gets a bill for the lift',
        'The first owners to sell their cars discover the price of heavy battery wear. They demand a higher tariff. Residents who take the stairs organise a rent strike.',
        'income', -2,
      ],
      [
        'VNM', 'industry', 'The garage becomes a battery shop',
        'A manufacturer outside Hải Phòng wins orders for fixed packs that stay in buildings when drivers leave. Its largest customer is a federation of tenants.',
        '8507', 27,
      ],
      [
        'KOR', 'money', 'The second odometer scares off buyers',
        'Used cars with years of lift duty sit on dealer lots. A trade group offers a replacement pack with every sale, draining stocks meant for export.',
        '8507', -16,
      ],
      [
        'IND', 'pact', 'Pune returns the parking spaces to the children',
        'With the lifts now running on a shared battery, the cooperative sells its last communal car. The basement ramp opens as a skating rink on Sundays.',
        'income', 4,
      ],
    ],
  },
  {
    name: 'The coast owns the cable',
    scenes: [
      [
        'MAR', 'grid', 'A fishing town asks for a piece of the wire',
        'Surveyors arrive south of Tangier to plan a new electricity link to Spain. The fishermen offer space for the landing station in exchange for a share of every power sale.',
        '2716', 13,
      ],
      [
        'ESP', 'pact', 'Cádiz signs a treaty with the boats',
        'The port agrees to buy a minimum supply from Morocco. Revenue from the new connection will pay for ice plants and cold storage on both shores.',
        'income', 3,
      ],
      [
        'MAR', 'storm', 'A heatwave calls the power home',
        'Demand for cooling soars inland. The government restricts exports during the afternoon peak and withholds the payments owed to the fishing fleet.',
        '2716', -44,
      ],
      [
        'ESP', 'fracture', 'The port withholds the next instalment',
        'Cádiz freezes its purchase guarantee. Crews unload fish straight into vans for the drive to distant cold stores. Small boats stop putting out to sea.',
        'diet', -3,
      ],
      [
        'PRT', 'grid', 'Lisbon offers a night crossing',
        'Portuguese utilities offer overnight power to Spain to refill the port batteries. The deal leaves the afternoon hours free for Moroccan customers.',
        '2716', 21,
      ],
      [
        'MAR', 'pact', 'The first payment lands in the fish market',
        'A revised agreement pays the boats for the use of their shore even when the cable is idle. The town votes to spend its arrears on a public ice house.',
        '2716', 12,
      ],
    ],
  },
  {
    name: 'The refinery at the end of the road',
    scenes: [
      [
        'AUS', 'industry', 'The last tanker leaves a mining town',
        'An iron mine in the Pilbara moves its heavy haulage fleet onto overhead power. The fuel contractor puts the roadside depot up for sale.',
        '2601', 12,
      ],
      [
        'JPN', 'industry', 'A truck maker takes down the diesel sign',
        'Orders from the mines fill a battery workshop near Nagoya. A long supplier queue forms for the packs that keep trucks moving beyond the end of the wire.',
        '8507', 23,
      ],
      [
        'BRA', 'grid', 'The electric road reaches a river',
        'A mine in Pará completes its overhead lines before the promised substation opens. Half the new fleet waits under canvas while diesel trucks work double shifts.',
        '2601', -14,
      ],
      [
        'AUS', 'storm', 'A cyclone strips the road of power',
        'The Pilbara mine shuts for repairs. The nearest depot with enough spare diesel is days away. The former fuel contractor comes back to organise a convoy.',
        '2601', -19,
      ],
      [
        'BRA', 'industry', 'The spare trucks become the first choice',
        'The substation finally opens. The mine keeps its old diesel fleet under cover and rents it to other operators during repairs. Iron ore trains are full again.',
        '2601', 16,
      ],
      [
        'AUS', 'money', 'A new buyer for the empty depot',
        'A group of mines buys the roadside yard to keep a shared reserve of vehicles. For the first time, the contractor earns a fee for every day the trucks stand still.',
        'income', 2,
      ],
    ],
  },
]
