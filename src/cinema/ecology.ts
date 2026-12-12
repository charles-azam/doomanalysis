import type { Plot } from './story.ts'

/** Fiction for the cinema only. The last two fields of each scene set a one-year scenario input. */
export const ecology: Plot[] = [
  {
    name: 'The salt line',
    scenes: [
      [
        'VNM', 'tide', 'The rice buyers bring spoons',
        'Buyers in Sóc Trăng taste water at the farm gate before they bid. Salt has reached paddies so far inland that the new shipping contracts leave the harvest month blank.',
        '1006', -19,
      ],
      [
        'THA', 'harvest', 'A rush for dry ground',
        'Thai mills fill the missing Vietnamese orders. A bidding war breaks out over last season’s grain, still dry in the sheds of an inland growers’ union.',
        '1006', 13,
      ],
      [
        'VNM', 'harvest', 'Shrimp take the winter shift',
        'Delta farmers let salt water into their fields after harvest and raise shrimp until the rains. Rice returns to land that had stood idle for years.',
        '1006', 7,
      ],
      [
        'VNM', 'tide', 'The rain comes too late to switch',
        'The shrimp boats leave on time. The fresh water needed for planting never arrives. In Cà Mau, a seed merchant takes back unopened sacks by the truckload.',
        '1006', -31,
      ],
      [
        'PHL', 'port', 'An empty berth in Manila',
        'Another poor delta harvest leaves Manila short of imported rice. Canteens put boiled cassava on the morning menu. Some close before the dockers finish work.',
        'diet', -6,
      ],
      [
        'VNM', 'pact', 'Fresh water gets a timetable',
        'Upstream reservoirs begin releasing water in time for planting. The first train of returning mill workers arrives in Sóc Trăng with a carriage full of bicycles.',
        '1006', 18,
      ],
    ],
  },
  {
    name: 'The last reef census',
    scenes: [
      [
        'FJI', 'storm', 'Divers find a white bay',
        'Warm water settles over the reefs of Vanua Levu. A dive shop refunds a season of bookings and hires out its boats to a team counting surviving corals.',
        'income', -4,
      ],
      [
        'VUT', 'harvest', 'The fishermen go twice as far',
        'A second stretch of hot seas empties fishing grounds off Efate. Fuel bills swallow the value of the catch. Reef fish disappear from school lunches.',
        'diet', -7,
      ],
      [
        'FJI', 'orbit', 'A splash of blue in the survey book',
        'Surveyors find a blue coral growing in a cool channel. The dive shop hires its old guides to run a nursery. Reef tours resume on a waiting list.',
        'income', 3,
      ],
      [
        'WSM', 'tide', 'Nursery boats return empty',
        'A cyclone tears through a chain of coral nurseries near Upolu. Families who paid into the restoration fund lose both their fishing income and their savings.',
        'income', -9,
      ],
      [
        'FJI', 'storm', 'Heat reaches the channel',
        'A summer without a cool tide kills the blue colonies in the wild. With the last dive routes closed, the old guides leave for construction jobs abroad.',
        'income', -8,
      ],
      [
        'FJI', 'harvest', 'The census fits on a postcard',
        'The bay survey ends after a year without a juvenile coral sighting. The former dive shop now issues frozen fish against ration cards. The queue reaches the jetty.',
        'diet', -10,
      ],
    ],
  },
  {
    name: 'Bread on the rails',
    scenes: [
      [
        'AUS', 'storm', 'The wheat belt misses winter',
        'Dust blows across a line of idle grain wagons in Western Australia. With another sowing window gone, exporters buy their way out of contracts across Asia.',
        '1001', -38,
      ],
      [
        'CAN', 'port', 'A wheat train takes the passenger slot',
        'Prairie elevators work through the night to fill the gap left by Australia. Extra trains crowd the mountains. Passengers bound for Vancouver finish the trip by bus.',
        '1001', 17,
      ],
      [
        'CAN', 'storm', 'Fire cuts the western crossing',
        'Wildfires close the rail corridors to the Pacific during harvest. Wheat spills into temporary stores on hockey grounds. Ships waiting offshore turn south.',
        '1001', -34,
      ],
      [
        'EGY', 'harvest', 'The smaller loaf outlives the shortage',
        'After repeated shocks to world wheat prices, Cairo bakeries get a permanent cut in their flour allowance. A family of bakers starts dividing each tray before dawn.',
        'diet', -7,
      ],
      [
        'ARG', 'tide', 'The river refuses a full ship',
        'Low water on the Paraná forces grain ships to sail half laden. An effort to move wheat by road runs out of trucks before the first week is over.',
        '1001', -27,
      ],
      [
        'AUS', 'harvest', 'A bumper crop meets a missing railway',
        'Rain finally brings wheat back to the eastern edge of the belt. The branch lines have been sold for scrap. Farmers feed grain to sheep within sight of the old station.',
        '1001', -11,
      ],
    ],
  },
  {
    name: 'The flood lease',
    scenes: [
      [
        'NLD', 'tide', 'A dairy signs away a dry spring',
        'After floods close factories along the Waal, a dairy farmer offers to rent the river her lower fields. The water board takes out a lease before the next thaw.',
        'income', -2,
      ],
      [
        'DEU', 'pact', 'The Rhine gets a rent book',
        'German towns upstream join the Dutch experiment. Car plants pay for grazing land to flood first. An order for factory equipment goes ahead after years on hold.',
        'income', 3,
      ],
      [
        'NLD', 'harvest', 'Cows move into a parking garage',
        'The first paid flood lasts through calving season. The dairy moves its herd onto a concrete ramp. Milk shortages spread as other farmers run out of dry barns.',
        'diet', -2,
      ],
      [
        'BEL', 'industry', 'A Belgian yard sells barns that float',
        'A boatyard in Ghent delivers its first floating dairy shed to the Waal. Orders from flooded valleys keep a second shift busy through winter.',
        'income', 3,
      ],
      [
        'DEU', 'tide', 'High water passes an open factory',
        'A record crest spreads over rented fields above the Dutch border. Downstream assembly lines keep moving. Employers agree to pay the farmers even in dry years.',
        'income', 4,
      ],
      [
        'NLD', 'pact', 'The tenant buys the farm',
        'The water board buys the lower fields outright. The dairy founder’s daughter wins the grazing contract and moves the herd home by ferry.',
        'income', 2,
      ],
    ],
  },
  {
    name: 'The high orchard',
    scenes: [
      [
        'MAR', 'harvest', 'Peach trees forget to wake up',
        'A succession of warm winters leaves orchards near Meknes short of the chill they need to flower. Pickers find work pulling out trees.',
        'diet', -3,
      ],
      [
        'ESP', 'storm', 'Fruit growers bid for a cold night',
        'Spanish growers follow the Moroccan harvest uphill. The price of a north-facing slope overtakes the price of an irrigated field. Orchard loans go sour across the valleys.',
        'income', -2,
      ],
      [
        'MAR', 'orbit', 'An old peach blooms in the schoolyard',
        'A teacher sends fruit from a tree that flowers every spring to a growers’ fair. Nurseries start selling grafts. Families plant them along irrigation ditches.',
        'diet', 2,
      ],
      [
        'TUN', 'harvest', 'The school peach travels east',
        'Tunisian growers bring the new peach to market before the summer water restrictions. Roadside packing houses reopen and start bidding for drivers.',
        'income', 3,
      ],
      [
        'ESP', 'pact', 'A royalty paid in cuttings',
        'The orchard network agrees to share its best new trees each season. The first Spanish shipment back to Morocco carries plums that flower through a warm winter.',
        'income', 2,
      ],
      [
        'MAR', 'harvest', 'The last tree comes down',
        'A gale topples the schoolyard peach. For the funeral lunch, former pupils bring fruit from its descendants in every growing district. A record harvest fills the village stores.',
        'diet', 3,
      ],
    ],
  },
  {
    name: 'The drowned bell',
    scenes: [
      [
        'ZMB', 'tide', 'A bell tower rises from the lake',
        'A falling reservoir exposes the roof of a flooded mission. Ferry crews hear the iron bell strike in the wind. Power exports fall as the lake retreats.',
        '2716', -23,
      ],
      [
        'ZWE', 'grid', 'The night mills stop',
        'Drought curtails power on both sides of the Zambezi. Milling shifts get shorter until a sack of maize costs more to grind than to buy.',
        'diet', -6,
      ],
      [
        'ZMB', 'industry', 'Copper waits for rain',
        'Smelters lose their last guaranteed power hours. Workers stack unfinished copper in covered yards. Export orders move overseas.',
        '7403', -26,
      ],
      [
        'MOZ', 'harvest', 'A line for flour at the border',
        'The drought moves downriver. Maize fails in the lowlands just as families from the dry uplands arrive looking for food and a place to plant.',
        'diet', -12,
      ],
      [
        'ZMB', 'storm', 'The bell goes quiet',
        'Torrential rain fills the reservoir in a single wet season. As the tower disappears, electricity sales resume. Crews at the old smelters start calling workers home.',
        '2716', 33,
      ],
      [
        'ZWE', 'harvest', 'Grain returns on the morning bus',
        'Village mills reopen on a daytime tariff backed by solar power. Families who once travelled all night for flour send the driver home with a sack from each stop.',
        'diet', 7,
      ],
    ],
  },
  {
    name: 'A city on wheels',
    scenes: [
      [
        'KIR', 'tide', 'The market moves for a tide',
        'A high tide floods the stalls in South Tarawa. Vendors salvage the timber and build carts. The next market opens on a stretch of road above the water.',
        'income', -6,
      ],
      [
        'KIR', 'harvest', 'Salt in the garden pits',
        'Another overtopping leaves taro gardens slick with salt. The carts now sell mostly imported tins. Households start buying food on credit against the next boat.',
        'diet', -8,
      ],
      [
        'FJI', 'pact', 'A town reserves a street',
        'A new settlement on Vanua Levu sets aside a street for arriving market families. Returning workers bring savings and set up a ferry cooperative.',
        'income', 3,
      ],
      [
        'KIR', 'port', 'The carts go into containers',
        'Repeated floods force the wholesale market to close for good. A ship leaves Tarawa carrying the dismantled stalls and most of the families who ran them.',
        'income', -13,
      ],
      [
        'FJI', 'harvest', 'A familiar price in a new place',
        'The market families reopen on the reserved street. Growers from nearby villages supply taro at a fixed price in return for a share of the ferry fares.',
        'diet', 2,
      ],
      [
        'KIR', 'tide', 'An address survives its street',
        'The last stretch of market road washes away. A few traders still take orders at the old address, loading carts onto boats to reach families on the remaining dry ground.',
        'income', -11,
      ],
    ],
  },
  {
    name: 'The cold room',
    scenes: [
      [
        'PER', 'storm', 'The potato vault loses its ice',
        'A mountain cooperative above Cusco opens its cold store to find the spring ice gone. Entire sacks have sprouted before the planting rains.',
        'diet', -5,
      ],
      [
        'BOL', 'harvest', 'A wedding brings the seed home',
        'Relatives arrive from Peru with photographs of missing potato varieties. Guests recognise several still growing near Lake Titicaca. A seed exchange begins over lunch.',
        'diet', 3,
      ],
      [
        'PER', 'orbit', 'A railway carriage becomes a freezer',
        'The cooperative lines a retired carriage with insulation and runs it on midday sun. Seed from the wedding harvest survives the hottest winter on the valley books.',
        'diet', 4,
      ],
      [
        'CHL', 'tide', 'The freezer gets a rival',
        'A miners’ union in northern Chile buys up the valley’s spare solar hours for water pumping. Other users face steep bills. Copper shipments rebound after years of water limits.',
        '7403', 11,
      ],
      [
        'BOL', 'pact', 'The miners order seed cars',
        'A cross-border power agreement reserves a share of daytime generation for food storage. Bolivian workshops win orders to convert an entire siding of worn carriages.',
        'income', 4,
      ],
      [
        'PER', 'harvest', 'A hundred colours on the platform',
        'The first train from Bolivia unloads potatoes for the wedding couple’s anniversary. A public seed library now lends out varieties the cooperative once thought it had lost.',
        'diet', 5,
      ],
    ],
  },
  {
    name: 'Ash Wednesday market',
    scenes: [
      [
        'ISL', 'storm', 'Noon at the airport turns black',
        'A long volcanic eruption grounds flights and sends farm families away from the southern coast. The arrivals hall fills with cots. Tourism bookings evaporate.',
        'income', -16,
      ],
      [
        'ISL', 'harvest', 'The sheep stay indoors',
        'Fresh ash buries the recovering grass. Feed ships arrive late in heavy seas. Farmers sell breeding stock and dairy shelves empty across the island.',
        'diet', -9,
      ],
      [
        'NOR', 'port', 'A ferry line buys a cold store',
        'Norwegian shippers buy a warehouse in Bergen to supply Iceland through the long emergency. A weekly market opens there for families waiting to sail home.',
        'income', 2,
      ],
      [
        'ISL', 'grid', 'An empty hotel ripens tomatoes',
        'A hotel owner puts greenhouse panels over the drained swimming pool. Geothermal water heats a winter crop. Other hotels sign up to supply school kitchens.',
        'diet', 4,
      ],
      [
        'ISL', 'storm', 'The airport opens to a different crowd',
        'After a long lull, regular flights resume. The first full arrivals are crews hired to reopen farms. The hotel owner has to choose between guests and tomatoes.',
        'income', 8,
      ],
      [
        'ISL', 'harvest', 'Breakfast under glass',
        'The hotel keeps the greenhouse and opens a restaurant between the rows. Ferry crews from Bergen bring the old market sign back for the first Wednesday lunch.',
        'income', 5,
      ],
    ],
  },
  {
    name: 'The invisible fleet',
    scenes: [
      [
        'SEN', 'harvest', 'The silver shoals leave town',
        'Small fish vanish from the waters off Saint-Louis during a spell of extreme heat. The women who smoke the catch finish their last batch and sell the firewood.',
        'diet', -6,
      ],
      [
        'MAR', 'tide', 'A new fish market runs all night',
        'Dense shoals arrive near Agadir. Boats can barely unload fast enough. Buyers from the empty smoking yards of Senegal start bidding by phone.',
        'income', 3,
      ],
      [
        'SEN', 'port', 'The smoking yards run on ice',
        'Refrigerated trucks bring the catch south. A union of processors buys a fleet of its own. Fish returns to inland markets for the first time in years.',
        'diet', 4,
      ],
      [
        'PRT', 'storm', 'The shoals outrun the trucks',
        'The fish move north again, this time past the Strait. Portuguese canneries open a night shift. The southern buyers find the price of the longer trip prohibitive.',
        'income', 3,
      ],
      [
        'GMB', 'harvest', 'Fish becomes a Sunday meal',
        'Scarce imports and another failed fishing season leave Banjul kitchens rationing dried fish by the spoonful. The evening market closes before the buses arrive.',
        'diet', -9,
      ],
      [
        'SEN', 'tide', 'The empty trucks find a cargo',
        'The last processor in Saint-Louis sells her refrigerated lorries to a flower exporter. Beside the shuttered smoking yards, children learn to swim from a pier without boats.',
        'income', -5,
      ],
    ],
  },
  {
    name: 'An hour of shade',
    scenes: [
      [
        'PAK', 'storm', 'The harvest starts at midnight',
        'Daytime heat drives wheat crews out of the fields near Multan. Growers rent floodlights from cricket grounds. Much of the grain still stands when the rain comes.',
        '1001', -24,
      ],
      [
        'IND', 'harvest', 'The mills keep two clocks',
        'As the heat spreads east, a Punjab mill posts the night shift in blue and the day shift in red. The red column stays empty through rice season.',
        '1006', -18,
      ],
      [
        'BGD', 'industry', 'A sailmaker wins the factory contract',
        'A Chattogram loft that once stitched fishing sails hangs reflective cloth above factory courtyards. Orders for shaded work floors bring idle garment workers back.',
        'income', 5,
      ],
      [
        'PAK', 'pact', 'Day labour comes with a roof',
        'Farm unions secure a shaded rest station for every hired crew. A run on canvas follows. More workers stay through the rice harvest and mills clear their backlog.',
        '1006', 12,
      ],
      [
        'IND', 'storm', 'The night shift runs out of night',
        'A hot spell holds through dawn for weeks. Even shaded mills close. To keep grain at home the government suspends new overseas rice sales.',
        '1006', -42,
      ],
      [
        'BGD', 'harvest', 'The sails stay up after dark',
        'Another summer of hot nights cuts local yields as imported rice becomes scarce. Factory courtyards double as food depots. Families sleep in line under the old white sails.',
        'diet', -11,
      ],
    ],
  },
  {
    name: 'The rainmakers’ ledger',
    scenes: [
      [
        'BRA', 'tide', 'A port hires a forest accountant',
        'After another dry season strands soybean barges, a grain terminal in Pará hires a team to trace the rain that feeds its river. The first invoices go to landowners upstream.',
        '1201', -21,
      ],
      [
        'BRA', 'pact', 'A tree earns a freight rebate',
        'The port offers cheaper handling to farms that restore woodland beside streams. Growers leave strips of land unplanted. Fewer soybeans reach the docks.',
        '1201', -6,
      ],
      [
        'PRY', 'harvest', 'The price of an empty field',
        'Paraguayan growers take the orders their Brazilian rivals surrendered. Land auctions run late into the evening as exporters race to expand the next soybean crop.',
        '1201', 19,
      ],
      [
        'PRY', 'tide', 'A barge becomes a warehouse',
        'Low water catches the bigger harvest halfway to market. Crews lay tarpaulins over loaded barges and wait for a river deep enough to move them.',
        '1201', -29,
      ],
      [
        'ARG', 'pact', 'The ports sign one contract',
        'River terminals from Rosario northward pool their freight rebates and pay for a rail fallback. The first extra trains carry soybeans out of storage before the dry season.',
        '1201', 14,
      ],
      [
        'BRA', 'port', 'The accountant leaves a column blank',
        'The forest strips have joined up and the port ships a record harvest by rail and river. Asked how much rain the trees brought back, the retiring accountant leaves the answer open.',
        '1201', 16,
      ],
    ],
  },
]
