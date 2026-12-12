import type { Plot } from './story.ts'

export const living: Plot[] = [
  {
    name: 'The smell of rain',
    scenes: [
      [
        'CHE', 'care', 'The waiting room smells of oranges',
        'A new medicine from Basel restores a lost sense of smell in some patients. Clinics abroad place their first orders. Visitors to the waiting room bring fruit instead of flowers.',
        '3004', 6,
      ],
      [
        'ITA', 'care', 'A perfumer gets her nose back',
        'Licensed production begins near Milan. A retired perfumer becomes the face of the launch after recognising her old workshop by the smell of the wooden stairs.',
        '3004', 5,
      ],
      [
        'CHE', 'orbit', 'Strangers remember the same kitchen',
        'Orders stall as patients describe a childhood memory that comes with the treatment. Across several languages the details match, down to a yellow cloth drying above a stove.',
        '3004', -4,
      ],
      [
        'AUT', 'silicon', 'The yellow cloth turns up in Vienna',
        'A film archivist finds the kitchen in an old advertisement dubbed for half the world. The discovery lifts a cloud over the drug. Austrian factories join the rush to supply it.',
        '3004', 8,
      ],
      [
        'ITA', 'care', 'The stairs lose their scent again',
        'The effect wears off in the earliest patients. Pharmacies order repeat courses. The perfumer declines hers and takes a train through Tuscany with a box of empty bottles.',
        '3004', 4,
      ],
      [
        'ITA', 'industry', 'A perfume that ends in rain',
        'As longer-lasting medicines leave Italian factories, the perfumer releases her final work. Former pupils blended it from the notes she tucked inside each bottle on that train.',
        '3004', 7,
      ],
    ],
  },
  {
    name: 'The empty fever ward',
    scenes: [
      [
        'KEN', 'care', 'A teacher keeps two registers',
        'A hard malaria season turns a school wing in Kisumu into a ward. A teacher keeps a second register for pupils she visits there. Medicine shipments abroad fall as local shelves empty.',
        '3004', -12,
      ],
      [
        'UGA', 'orbit', 'Protection through the rains',
        'A long-acting malaria medicine reaches clinics around Lake Victoria. A factory outside Kampala ships the first regional orders in time for the wet season.',
        '3004', 22,
      ],
      [
        'KEN', 'harvest', 'The harvest comes in on time',
        'With fewer adults missing weeks of work, maize reaches the stores ahead of the rain. The teacher in Kisumu takes the hospital register out of her bag for the first time.',
        'diet', 3,
      ],
      [
        'UGA', 'tide', 'A blank patch in the good news',
        'A survey boat finds crowded clinics on islands the delivery vans never reached. Uganda holds back overseas orders to fill the medicine lockers on passenger ferries.',
        '3004', -8,
      ],
      [
        'KEN', 'care', 'The last ferry brings its own nurse',
        'An expansion of Kenyan production puts medicine aboard the overnight boats on both sides of the lake. Nurses travelling with the crews can now reach fishing families between landings.',
        '3004', 17,
      ],
      [
        'KEN', 'pact', 'The beds give way to desks',
        'A recovery in farm output pays for new schools across the lake region. The hospital gives back its borrowed wing. One of the names in the second register now heads the nursing college there.',
        'income', 5,
      ],
    ],
  },
  {
    name: 'The smallest class in Korea',
    scenes: [
      [
        'KOR', 'care', 'The village school enrols a grandmother',
        'As the workforce shrinks, a primary school in Gangwon faces closure for lack of pupils. The head admits adults who missed school. A grandmother and her grandson share the front bench.',
        'income', -1,
      ],
      [
        'KOR', 'silicon', 'Large type for small desks',
        'The mixed classes spread to coastal towns. A Busan computer maker exports a desk that projects the same story in large print for one reader and pictures for another.',
        '8471', 7,
      ],
      [
        'KOR', 'industry', 'The homework goes into production',
        'Asked to redesign a car for ageing drivers, pupils build a seat that swings out to meet the passenger. A factory takes their wooden model to an overseas motor show.',
        '8703', 8,
      ],
      [
        'KOR', 'money', 'The factory hires the parents',
        'Export orders bring young families back to Gangwon. A second infant class opens. The oldest pupils find their desks stacked outside the boiler room to make space.',
        'income', 3,
      ],
      [
        'KOR', 'care', 'Grandmother cuts class',
        'An export slump closes the late shift and swells the ranks of family carers. The grandmother now looks after her husband. Her classmates start taking the lessons to her kitchen.',
        '8703', -9,
      ],
      [
        'KOR', 'industry', 'The school gets a front door on wheels',
        'As the car line reopens, the grandson comes back as a designer. His first vehicle is a travelling classroom. A seat swings down at the gate of his grandparents’ house.',
        '8703', 6,
      ],
    ],
  },
  {
    name: 'The aunt who never died',
    scenes: [
      [
        'FIN', 'silicon', 'An old voice answers the telephone',
        'A family in Turku makes a talking replica of a favourite aunt from her radio appearances. Calls flood in after a broadcast. Finnish voice computers start shipping across the Baltic.',
        '8471', 14,
      ],
      [
        'EST', 'care', 'Sunday calls from an empty flat',
        'Tallinn care homes try the Finnish machines during a staffing squeeze. Residents can call a familiar voice at any hour. Some families quietly drop their Sunday visits.',
        'income', -2,
      ],
      [
        'SWE', 'silicon', 'The aunt acquires a second family',
        'Swedish servers begin hosting thousands of replicas. A caller in Malmö hears the Turku aunt describe a wedding in Stockholm. Her nieces had never heard of a marriage.',
        '8471', 9,
      ],
      [
        'FIN', 'fracture', 'A reunion at the wrong church',
        'Two families arrive at a seaside chapel with incompatible stories from the same machine. A software fault has mixed their recordings. Buyers return entire shipments of Finnish consoles.',
        '8471', -18,
      ],
      [
        'EST', 'industry', 'An afternoon repairing the dead',
        'A growing audio restoration trade brings work to old Tallinn studios. Relatives sit together listening for borrowed memories. The technicians save the outtakes, where most of the laughter is.',
        'income', 3,
      ],
      [
        'FIN', 'care', 'A short call on Sunday',
        'The last talking consoles leave the export catalogue. The Turku family keeps a telephone that plays a single genuine recording of the aunt asking someone to come round for coffee.',
        '8471', -6,
      ],
    ],
  },
  {
    name: 'The moon of a distant moon',
    scenes: [
      [
        'ARG', 'orbit', 'A schoolgirl finds a second shadow',
        'A pupil in Córdoba spots a small dip after a distant planet crosses its star. Schools overseas order the same Argentine computers that let her search years of telescope images.',
        '8471', 19,
      ],
      [
        'CHL', 'orbit', 'A telescope waits for the wrong night',
        'The predicted shadow fails to appear. During a mining slump, idle survey crews in northern Chile lend their computers to the search. An engineer finds the dip a night earlier.',
        'income', -2,
      ],
      [
        'BRA', 'silicon', 'The early shadow keeps moving',
        'A São Paulo team tracks a wobble in the timing. A rush of orders for Brazilian computing equipment follows its startling suggestion that a moon could have a satellite of its own.',
        '8471', 13,
      ],
      [
        'URY', 'orbit', 'A football ground goes dark',
        'A tourism boom brings amateur astronomers to Uruguay for the next transit. In Salto the floodlights go out at half-time. A telescope behind the goal catches the tiny extra shadow.',
        'income', 4,
      ],
      [
        'ARG', 'orbit', 'A ring can do it too',
        'The former schoolgirl, now an astronomer, releases a rival explanation. A tilted ring fits the observations. Schools pool their computers to test her idea, reviving the Córdoba production line.',
        '8471', 11,
      ],
      [
        'CHL', 'orbit', 'The third shadow splits in two',
        'A new mountain observatory resolves a pair of narrow rings with a gap between them. Visitors fill the desert lodges. The astronomer from Córdoba spends opening night at her old school.',
        'income', 3,
      ],
    ],
  },
  {
    name: 'The floor that dances back',
    scenes: [
      [
        'CRI', 'orbit', 'A dancer feels the city breathe',
        'A San José dance company turns ground vibrations into moving patches of light. Its stage picks up passing buses from blocks away. Orders arrive for the Costa Rican chips under the floor.',
        '8542', 8,
      ],
      [
        'GTM', 'industry', 'A theatre lights up an empty bridge',
        'A public works boom brings the stage sensors to Guatemala. During a rehearsal in the capital, dancers watch an empty bridge pulse in the same place every evening.',
        'income', 4,
      ],
      [
        'GTM', 'storm', 'The pulse survives a blackout',
        'A long power failure stops the buses and brings factories to a standstill. The bridge keeps pulsing on the theatre’s battery display. An old street plan shows a buried stream below.',
        'income', -3,
      ],
      [
        'CRI', 'tide', 'An atlas of vanished rivers',
        'A survey in San José traces forgotten streams by the tremor of water in old culverts. Cities abroad order the sensor chips to locate streets likely to flood.',
        '8542', 12,
      ],
      [
        'SLV', 'harvest', 'The water comes up for air',
        'San Salvador opens buried channels and gives storm water room to spread through public gardens. When the heavy rain comes, produce trucks keep moving and the wholesale market stays dry.',
        'diet', 2,
      ],
      [
        'GTM', 'tide', 'A river takes the stage',
        'A wave of river restorations brings the dancers back to Guatemala City. They perform on the old bridge at dusk. Halfway through, the lights go off and the audience can hear the water.',
        'income', 3,
      ],
    ],
  },
  {
    name: 'The brass band in the laboratory',
    scenes: [
      [
        'ISL', 'orbit', 'A meter in Iceland reads zero',
        'A Reykjavík laboratory reports a wire carrying current without measurable resistance at room temperature. Buyers snap up Icelandic aluminium for the promised generation of power cables.',
        '7601', 9,
      ],
      [
        'NOR', 'grid', 'The fjord gets a dress rehearsal',
        'Norway sends more power abroad as engineers prepare a seabed demonstration. On the quayside in Bergen a brass band practises for the day the new cable goes live.',
        '2716', 8,
      ],
      [
        'SWE', 'orbit', 'A warm afternoon spoils the party',
        'A Swedish laboratory repeats the test during a heatwave. The wire behaves like ordinary metal. Orders for computers built around the promised low-loss connections evaporate.',
        '8471', -7,
      ],
      [
        'ISL', 'industry', 'A trace of heat gives the game away',
        'A young technician finds a stray voltage cancelling the reading as heat races along the wire. The laboratory withdraws its claim. Aluminium orders collapse.',
        '7601', -13,
      ],
      [
        'FIN', 'industry', 'An excellent way to lose heat',
        'A Finnish team puts the discarded material behind computer processors. The first machines cooled without spinning fans ship to recording studios, where engineers can finally hear the room.',
        '8471', 12,
      ],
      [
        'ISL', 'grid', 'A quiet room in Reykjavík',
        'Export orders return for aluminium cooling plates. The technician opens a listening room beside the old laboratory. Its inaugural recording is the Bergen brass band playing at a rehearsal.',
        '7601', 7,
      ],
    ],
  },
  {
    name: 'The fingerprints under the sea',
    scenes: [
      [
        'PRT', 'orbit', 'The camera sees inside a thumbprint',
        'An underwater camera developed in Porto brings out shallow impressions on ancient pottery. Orders for its light sensors follow the first images of the ridges on a potter’s thumb.',
        '8541', 11,
      ],
      [
        'GRC', 'tide', 'One hand turns up on two wrecks',
        'A surge in diving holidays finances a survey off Crete. Jars from wrecks far apart carry what looks like the same thumbprint. A museum projects the whorls across its courtyard.',
        'income', 3,
      ],
      [
        'HRV', 'orbit', 'A third wreck upsets the dates',
        'A harbour expansion near Split uncovers more jars carrying the print. The new cargo predates the others by centuries. The travelling exhibition closes halfway through its run.',
        'income', 4,
      ],
      [
        'PRT', 'silicon', 'The camera goes on trial',
        'Overseas labs send back their sensors, suspecting an error in the enhancement software. In Porto an apprentice spots the same flattened ridge on a plaster cast made long before digital photography.',
        '8541', -12,
      ],
      [
        'GRC', 'industry', 'A ceramic stamp fits the mark',
        'Builders restoring a hillside kiln find a fired clay stamp bearing the print in relief. A family of potters tries it on wet clay. The exhibition reopens to a rush of visitors.',
        'income', 2,
      ],
      [
        'HRV', 'orbit', 'The oldest signature has company',
        'A new museum in Split draws visitors inland from the beaches. Its final case holds a row of stamps, each with a smaller fingerprint tucked beside the original.',
        'income', 3,
      ],
    ],
  },
  {
    name: 'A cinema for the back row',
    scenes: [
      [
        'SEN', 'grid', 'A blackout gives the crowd a speaking part',
        'Power cuts leave a Dakar cinema running on a battery projector with no sound. The audience supplies the dialogue. A teenager in the back row gives the heroine a different ending.',
        'income', -2,
      ],
      [
        'GHA', 'industry', 'The silent film goes on tour',
        'A boom in live entertainment brings the Dakar film to Accra. Actors hide among the audience and build the plot from shouted suggestions. Nobody can agree which night to record.',
        'income', 4,
      ],
      [
        'CIV', 'silicon', 'A new ending every evening',
        'Studios in Abidjan learn to redraw the last reel while the audience watches. A rush of visitors fills the hotels around the studios. Families come back to see who survives the storm.',
        'income', 5,
      ],
      [
        'SEN', 'fracture', 'The heroine always marries the same man',
        'During a squeeze on arts funding, cinemas replace the actors with a system that listens for applause. The loudest section wins every night. The teenager, now a playwright, walks out.',
        'income', -1,
      ],
      [
        'GHA', 'care', 'The front row signs a different story',
        'A new wave of theatre building gives the playwright a room in Accra. She works with deaf actors on a version in which the projector follows their hands. The heroine boards a ship.',
        'income', 3,
      ],
      [
        'SEN', 'pact', 'Dakar sees the ending in daylight',
        'A travelling arts festival brings visitors to the old cinema. Its roof has gone in a storm. In the afternoon light the actors perform the whole film in sign, with the screen rolled up.',
        'income', 4,
      ],
    ],
  },
  {
    name: 'The extra morning',
    scenes: [
      [
        'JOR', 'care', 'A medicine gives the night shift a morning',
        'A new sleep medicine from Amman leaves shift workers feeling rested after a short night. Foreign orders climb as early users describe having time to take their children to school.',
        '3004', 15,
      ],
      [
        'EGY', 'industry', 'Cairo finds room for another shift',
        'Factories that once shut between midnight and dawn start hiring again. Cafés put breakfast back on the night menu. A watch repairer opens a second workshop with his daughter.',
        'income', 5,
      ],
      [
        'SAU', 'care', 'The birthdays go missing',
        'Pharmacies in Jeddah collect accounts of gaps in recent memory. Regular users bring in photographs of parties they cannot recall. Distributors halt shipments of the locally made version.',
        '3004', -9,
      ],
      [
        'JOR', 'orbit', 'A long study ends the short night',
        'A follow-up in Amman finds that early tests missed a lasting decline in recall. The manufacturer withdraws the medicine. Crates of returned packs fill a rented wedding hall.',
        '3004', -17,
      ],
      [
        'EGY', 'money', 'The city sleeps through a recession',
        'The extra shift disappears as quickly as it came. In Cairo the watch repairer closes his second shop. His daughter brings him a drawer of finished watches with no names attached.',
        'income', -5,
      ],
      [
        'EGY', 'care', 'A watch comes home',
        'As daytime trade recovers, the pair put the unclaimed watches in the window. A customer recognises a scratched case and brings in a photograph of the repairer at her wedding.',
        'income', 3,
      ],
    ],
  },
  {
    name: 'The school that went upstream',
    scenes: [
      [
        'KHM', 'storm', 'The bell rings over open water',
        'A flood ruins rice stores around Tonlé Sap. A teacher ties the school bell to a fishing boat and makes a circuit of stranded houses, collecting pupils and what food they have left.',
        'diet', -5,
      ],
      [
        'THA', 'harvest', 'Rice travels with the lessons',
        'Thai rice shipments rise as neighbouring districts restock. The teacher takes delivery of a floating kitchen. Children mark each stop on a classroom map with the day’s water depth.',
        '1006', 12,
      ],
      [
        'KHM', 'orbit', 'The river runs backwards too late',
        'The rice harvest falters again. Comparing years of notebooks, the class finds that a familiar seasonal reversal in the river has begun to arrive too late for the old planting calendar.',
        '1006', -13,
      ],
      [
        'LAO', 'tide', 'The notebooks reach the mountains',
        'Former pupils travel upstream to compare their maps with power station logs. A trial change to reservoir releases cuts electricity exports during the planting season.',
        '2716', -7,
      ],
      [
        'KHM', 'harvest', 'A harvest under the classroom floor',
        'Better rains and a stronger flood pulse bring fish back beneath the floating school. Families put enough by for the dry months. The kitchen cooks its first meal of local rice in years.',
        'diet', 4,
      ],
      [
        'KHM', 'care', 'The teacher hands over the bell',
        'As rice exports recover, the school can afford a building on shore. The retiring teacher passes the bell to her first pupil. He takes it back to the boat for the summer surveys.',
        '1006', 15,
      ],
    ],
  },
  {
    name: 'The long way home for supper',
    scenes: [
      [
        'GBR', 'orbit', 'A kitchen table goes into lunar orbit',
        'A crew leaving for a long stay above the Moon carries a folding table built in Bristol. A wave of space orders keeps British computer factories busy fitting out both ends of a family video link.',
        '8471', 8,
      ],
      [
        'NLD', 'silicon', 'A machine finishes the astronaut’s sentences',
        'Dutch engineers build a video system that guesses the next few seconds of conversation to hide the delay. Orders spread from space crews to families divided by long sea voyages.',
        '8471', 12,
      ],
      [
        'DEU', 'fracture', 'A daughter hears two different answers',
        'A girl in Bremen asks her father in orbit whether he will be home for her birthday. The screen says yes. The original recording arrives later. German suppliers suspend exports of the consoles.',
        '8471', -7,
      ],
      [
        'IRL', 'industry', 'A theatre director puts the silence back',
        'A Cork director devises a supper in which each speaker waits for a little lamp to fade. Irish manufacturers ship dining consoles with a bare light in place of the prediction chip.',
        '8471', 9,
      ],
      [
        'GBR', 'orbit', 'The table travels on to Mars',
        'A Mars expedition orders a slower version from Bristol. Whole courses pass between question and answer. Families learn to make short films of things they used to mention in passing.',
        '8471', 11,
      ],
      [
        'DEU', 'care', 'The birthday dinner arrives in pieces',
        'A revival in home cinema brings the expedition films to German theatres. The girl from Bremen, now in orbit around Mars, sends her father a film of herself baking his birthday cake.',
        'income', 2,
      ],
    ],
  },
]
