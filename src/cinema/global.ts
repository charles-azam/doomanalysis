import type { Plot } from './story.ts'

export const globalPlots: Plot[] = [
  {
    name: 'The shrinking world',
    scenes: [
      [
        'SAU', 'port', 'The empty piers of Ras Tanura',
        'The Gulf producers admit their biggest fields are declining together. They reserve more crude for home. A tanker captain at Ras Tanura gets a sailing order with no cargo.',
        '2709', -38,
      ],
      [
        'USA', 'industry', 'The last boom puts on a hard hat',
        'Crews pour back into the Permian Basin as buyers scour the world for oil. In Midland, a hotel rents the same bed to a day crew and a night crew.',
        '2709', 46,
      ],
      [
        'JPN', 'fracture', 'Tokyo calls its merchant fleet home',
        'The American boom runs dry. Japan guarantees fuel for ships bringing food and energy. At Nagoya, new cars stand door to door on the approach roads to the port.',
        '8703', -61,
      ],
      [
        'BRA', 'harvest', 'A continent runs short of lorries',
        'An emergency fuel pool gives the cities first call on diesel. From a bridge in Mato Grosso, drivers watch the beans go black in open heaps beside an empty road.',
        '1201', -49,
      ],
      [
        'EGY', 'money', 'The canal loses its night shift',
        'Trade retreats into regional blocs. Suez receipts plunge and Egypt suspends foreign debt payments. At Port Said, the chandlers sell the last of their stock to one another.',
        'income', -14,
      ],
      [
        'PHL', 'port', 'The last cheap passage across the Pacific',
        'The final scheduled passenger service to California leaves Manila with a waiting list years long. Families separated by the oil squeeze sell their places to pay for food.',
        'diet', -9,
      ],
    ],
  },
  {
    name: 'The great withdrawal',
    scenes: [
      [
        'GBR', 'money', 'London puts a price on an empty city',
        'A forced auction in Canary Wharf exposes the gulf between office rents and the pensions promised against them. Funds on three continents start selling property before the doors close.',
        'income', -9,
      ],
      [
        'SGP', 'money', 'The world’s savings fit on one street',
        'Capital fleeing the property crash pours into Singapore. Banks along the river rent whole hotels for their new staff. Overnight, a room costs more than a month of cleaning it.',
        'income', 12,
      ],
      [
        'MEX', 'industry', 'A shift ends halfway through a car',
        'Lenders pull credit from dealers across the Americas. In Puebla, the assembly line stops with a wedding photograph still taped inside the frame of a half-built saloon.',
        '8703', -57,
      ],
      [
        'CHN', 'port', 'The world depression reaches the factory gates',
        'Orders vanish from the Pearl River Delta. In Shenzhen, a single train takes the contents of an entire computer factory inland for sale as spare parts.',
        '8471', -48,
      ],
      [
        'CHE', 'fracture', 'The rescue fails by a single vote',
        'In Geneva, creditor governments reject a worldwide exchange of bad debts for public bonds. A run on the banks spreads to the countries sheltering the money.',
        'income', -16,
      ],
      [
        'GBR', 'money', 'The pension arrives in envelopes of food',
        'A generation retires into the depression. London converts its failed pension offices into ration halls. On the trading floor, clerks weigh out oats beneath a dead strip of prices.',
        'diet', -11,
      ],
    ],
  },
  {
    name: 'The missing monsoon',
    scenes: [
      [
        'IND', 'storm', 'The monsoon turns back at the coast',
        'The summer rains stall over the Arabian Sea for a second season. Delhi suspends most rice exports. In the Punjab, brokers rub empty husks between their palms.',
        '1006', -67,
      ],
      [
        'THA', 'tide', 'Salt reaches the inland paddies',
        'The weak rains now stretch across South-East Asia. Growers north of Bangkok abandon a second planting. A mill that supplied half a dozen capitals opens as a grain exchange.',
        '1006', -52,
      ],
      [
        'USA', 'harvest', 'The world bids for the autumn maize',
        'Governments send purchasing missions to Chicago. The winning bids divert so much maize overseas that feed merchants in Iowa begin buying back their own contracts.',
        '1005', 48,
      ],
      [
        'NGA', 'money', 'A month’s pay buys a fortnight of rice',
        'The bidding war drains Nigeria’s import budget. In Lagos, the tins once used to measure a family portion are cut down to half their height.',
        'diet', -15,
      ],
      [
        'PAK', 'fracture', 'The rain comes on the wrong side of harvest',
        'A late deluge washes away grain laid out to dry. Governments break up the international reserve to feed their own cities. The last relief train from Karachi turns inland.',
        '1006', -58,
      ],
      [
        'BGD', 'harvest', 'The lean season gets a place on the calendar',
        'A generation has grown up under the new rains. Dhaka makes the annual school closure for food shortages permanent. Teachers leave a gap in the height chart on the classroom wall.',
        'diet', -12,
      ],
    ],
  },
  {
    name: 'The reply from the dark',
    scenes: [
      [
        'ZAF', 'orbit', 'A pulse follows the Earth around the Sun',
        'An observatory in the Karoo tracks a repeating signal to a dark object beyond Neptune. A worldwide search for its companions sends survey teams pouring into the desert.',
        'income', 3,
      ],
      [
        'AUS', 'orbit', 'The object sends back a drawing',
        'Children in Perth transmit a picture of the southern sky. Hours later the object returns the same stars from a different angle. Australia wins the contract to build a listening city.',
        'income', 5,
      ],
      [
        'KOR', 'silicon', 'The visitor opens a library',
        'The signal blossoms into moving images of an ocean beneath two suns. An international team in Daejeon orders enough memory chips to keep a copy in every national library.',
        '8542', 42,
      ],
      [
        'CHL', 'pact', 'Earth appoints its youngest ambassadors',
        'Nations meeting in Santiago give a rotating assembly of schoolchildren the right to answer. A wave of public spending on science turns abandoned nitrate towns into campuses.',
        'income', 7,
      ],
      [
        'MYS', 'industry', 'A quiet room in every village',
        'Penang factories ship solar listening rooms to the last towns outside the network. A child in a room can turn the distant ocean around and walk beneath its surface.',
        '8471', 39,
      ],
      [
        'ZAF', 'orbit', 'First contact becomes a public holiday',
        'The visitor adds Earth’s school atlas to its library and sets off for another star. The listening cities stay open as free universities. In the Karoo, the first graduates take over the dishes.',
        'income', 8,
      ],
    ],
  },
  {
    name: 'Power too cheap to count',
    scenes: [
      [
        'JPN', 'orbit', 'A wire carries a current through the summer',
        'A team in Sendai unveils a cheap conductor that loses no power at ordinary temperatures. Visitors arrive to see a loop of current still circling months after the supply was removed.',
        'income', 6,
      ],
      [
        'CHN', 'grid', 'The desert lights the coast after dark',
        'A storage ring in Gansu takes the output of an immense solar field through the night. Orders for panels fill the factories along the Yangtze for years.',
        '8541', 52,
      ],
      [
        'MAR', 'tide', 'The Atlantic comes over the mountains',
        'Cheap round-the-clock power brings desalinated water to the dry interior. Outside Marrakesh, families reopen orchards abandoned by their grandparents.',
        'diet', 7,
      ],
      [
        'BRA', 'pact', 'The power dividend crosses the equator',
        'A treaty signed in Belém puts the conductor patents in public hands. Brazil pays every household a share of the electricity sold from public land.',
        'income', 9,
      ],
      [
        'IND', 'grid', 'The last village takes down its meter',
        'A global compact makes a basic supply of electricity free. The last isolated settlement in Ladakh joins by building its own solar ring. The old meter goes to the school.',
        'income', 11,
      ],
      [
        'EGY', 'harvest', 'The second Nile bears fruit',
        'A ribbon of greenhouses fed by fresh water from the Red Sea reaches the outskirts of Cairo. The countries that funded it vote to make the harvest free at public markets.',
        'diet', 9,
      ],
    ],
  },
  {
    name: 'The school of hands',
    scenes: [
      [
        'ITA', 'silicon', 'A machine learns the weight of an egg',
        'In Bologna, a robotic hand learns a new task by watching a person once. Foreign buyers fill a fairground to see it fold a sheet around a sleeping baby doll.',
        'income', 5,
      ],
      [
        'KOR', 'industry', 'The first million pairs of hands',
        'Busan ships a generation of adaptable household machines. They arrive empty of skills. Anyone can teach them and share the lesson with every other owner.',
        '8471', 43,
      ],
      [
        'KEN', 'pact', 'A seamstress wins royalties on a gesture',
        'A Nairobi court awards the teacher of a one-handed stitch a fee each time a factory learns it. A worldwide guild forms to collect payments for work once passed on for free.',
        'income', 8,
      ],
      [
        'MEX', 'care', 'The world gives carers first claim',
        'The guild buys the largest machine producer and sends its first free shipment to family carers. In Oaxaca, a woman who has lifted her father for years goes back to university.',
        'income', 10,
      ],
      [
        'DEU', 'industry', 'The five-day weekend reaches the Rhine',
        'Factory owners accept a share of machine earnings in exchange for cutting working hours across Europe. In Essen the morning train is full of people carrying musical instruments.',
        'income', 9,
      ],
      [
        'IND', 'pact', 'Everyone inherits a pair of hands',
        'A global trust gives each child a lifelong share in the machines. The first dividend reaches a maternity ward in Kochi before the parents have chosen a name.',
        'income', 13,
      ],
    ],
  },
  {
    name: 'The war above the clouds',
    scenes: [
      [
        'IND', 'fracture', 'India and China close the mountain passes',
        'Fighting along the Himalayan frontier breaks into open war. Families leave Leh with their winter quilts still on the line. Both governments suspend trade across the border.',
        'income', -12,
      ],
      [
        'CHN', 'port', 'The world chooses between two order books',
        'Beijing bars exports to countries backing India. At Shanghai, a computer maker watches its biggest foreign customers disappear from the departure board in a single afternoon.',
        '8471', -54,
      ],
      [
        'SGP', 'money', 'The neutral port runs out of credit',
        'Banks on both sides refuse to honour shipping guarantees written in Singapore. The world’s busiest middlemen spend their days finding crews a berth and a meal.',
        'income', -15,
      ],
      [
        'KAZ', 'pact', 'A truce for the cattle becomes a summit',
        'Herders win a brief ceasefire to bring their animals down from the snow. The two governments accept talks in Almaty. Freight begins moving across Central Asia again.',
        'income', 6,
      ],
      [
        'CHN', 'pact', 'Peace without a line on the map',
        'Both countries agree to leave the disputed heights unoccupied and reopen trade. In Chengdu, a factory recalls its old staff to complete an order placed before the war.',
        '8542', 34,
      ],
      [
        'IND', 'fracture', 'The pass opens for a day',
        'Families return to the high valleys under the peace agreement. They can visit the graves and bring down the doors of their houses. The treaty forbids them to stay.',
        'income', 4,
      ],
    ],
  },
  {
    name: 'The republic of the tide',
    scenes: [
      [
        'BGD', 'storm', 'The coast votes to move',
        'Repeated sea floods force a string of districts along the Bay of Bengal to abandon their embankments. The first train out of Khulna carries a courthouse, its records and its judge.',
        'income', -11,
      ],
      [
        'IDN', 'pact', 'A parliament without a fixed address',
        'Displaced coastal councils from five continents meet in Surabaya. They demand a right to migrate together, keeping their schools and elected councils. New port towns take the first arrivals.',
        'income', 4,
      ],
      [
        'AUS', 'industry', 'An inland city arrives by sea',
        'Western Australia opens a railway settlement to entire neighbourhoods from the delta. Its first factories build prefabricated houses for the next ships. Builders abroad order the same designs.',
        'income', 7,
      ],
      [
        'CAN', 'fracture', 'The ballot box travels further than the voter',
        'A dispute over which council can levy tax on a relocated town spreads from Manitoba across the federation. Ottawa suspends new admissions. Half-built estates fall silent.',
        'income', -4,
      ],
      [
        'NLD', 'pact', 'A second citizenship for the displaced',
        'Delegates in The Hague recognise the right to elect a council in exile. Host countries retain the land and the taxes. Dutch builders win orders for another wave of settlements.',
        'income', 5,
      ],
      [
        'BGD', 'tide', 'The judge comes back by boat',
        'Money from the scattered towns pays for new schools above the flood line. On the site of her old courtroom the retired judge reads the names of the missing into a microphone.',
        'income', 6,
      ],
    ],
  },
  {
    name: 'The country under the Pacific',
    scenes: [
      [
        'NZL', 'orbit', 'A camera finds a forest in the dark',
        'A research vessel returns to Wellington with images of branching silver towers growing on the Pacific floor. Rival expeditions book every deep-sea ship in the harbour.',
        'income', 4,
      ],
      [
        'JPN', 'industry', 'The towers yield a fortune in metal',
        'A laboratory in Yokohama identifies an extraordinary deposit of battery minerals beneath the forest. A consortium begins selling future production and funds new battery plants across Japan.',
        '8507', 31,
      ],
      [
        'COD', 'money', 'The seabed rush empties a mining town',
        'Investors abandon land mines for ocean concessions. A copper and cobalt project near Kolwezi closes before the first ocean cargo arrives. The company bus takes its last passengers to the capital.',
        '7403', -35,
      ],
      [
        'CHL', 'orbit', 'The silver forest is alive',
        'Marine scientists in Valparaíso show that the towers grow back after a break. Coastal nations close their ports to the mining fleet. Orders for land copper flood back to Chile.',
        '2603', 26,
      ],
      [
        'KOR', 'fracture', 'An ocean of stranded ships',
        'A treaty protects the forest across international waters. Shipowners refuse to pay for vessels under construction. The cranes above Ulsan stop turning as the yards seek a public rescue.',
        'income', -8,
      ],
      [
        'NZL', 'pact', 'The ocean gets a seat in court',
        'Pacific nations appoint guardians to speak for the forest. Wellington turns the exploration fleet into a permanent observatory. The settlement leaves the miners of Kolwezi off the compensation list.',
        'income', 5,
      ],
    ],
  },
  {
    name: 'The train between continents',
    scenes: [
      [
        'MAR', 'pact', 'Africa and Europe agree to meet halfway',
        'A coalition of governments signs a treaty in Tangier to carry a railway beneath the Strait of Gibraltar. Construction towns spring up on the hills above the ferry terminal.',
        'income', 7,
      ],
      [
        'ESP', 'industry', 'The mountain of chalk grows beside the sea',
        'Excavation on the Spanish shore runs into unstable ground. The contractors walk away. In Tarifa the workers keep the canteen open with money sent by unions overseas.',
        'income', -4,
      ],
      [
        'NGA', 'money', 'The railway changes hands in Lagos',
        'African pension funds buy control of the stalled project. Their price is a through ticket to West Africa. A surge of new contracts revives engineering works along the Nigerian coast.',
        'income', 6,
      ],
      [
        'TUR', 'port', 'A floating city supplies the crossing',
        'A fleet leaves the Sea of Marmara carrying cement for the revived tunnel and its approach lines. Near the strait the crews open a barbershop aboard an anchored freighter.',
        '2523', 41,
      ],
      [
        'FRA', 'port', 'The first night train arrives from Africa',
        'The train rolls into Paris with sea salt still on its windows from the Tangier coast. Freight follows the passengers. French carmakers open a rail export depot outside Lyon.',
        '8703', 24,
      ],
      [
        'GHA', 'money', 'The express goes straight through',
        'A traveller can finally ride from Accra to Paris on one ticket. The pension funds collect a dividend. Along the old sea route, families sell their fishing boats to pay for a seat.',
        'income', 5,
      ],
    ],
  },
]
