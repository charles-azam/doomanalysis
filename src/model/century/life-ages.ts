import { days } from './life-days.ts'
import { type Line, type Reader } from './life-lines.ts'
import { amongThem, named, type Cast } from './life-people.ts'
import { mapWays, waysIn, waysOf, type Lands, type Ways } from './life-share.ts'

/**
 * What the reader was doing when the news came: the things that come to most people at about that age, whatever the country is doing. Each kind of thing comes once in a life,
 * and they come in an order that one life can have: a father who has died does not mend a chair ten years later. Only beside news that can carry a smile.
 */
const first: Record<string, readonly Line[]> = {
  school: [
    [5, 7, 'You had started school, and had thought that it was for one day.'], [5, 7, 'It was your first year at school. You came home and told everybody to sit in rows.'], [5, 8, 'You had learned to write your name, and wrote it on the wall, on the table and on your cousin.'],
    [6, 8, 'You could read by then, and read every sign in the street aloud.'], [5, 8, 'You sat by the window at school, and can still say what was outside it.'], [5, 7, 'You asked what it meant, and were told to eat.'],
    [5, 7, 'You cried at the school gate that morning, and at noon you cried because it was over.'], [6, 8, 'You had learned to count to a hundred, and did it for anybody who sat still.'], [5, 8, 'You drew it for your mother, with a sun in the corner, as in all your drawings.'],
    [6, 8, 'You had shoes for school that year which were a size too big, and at the end of it they were a size too small.'], [5, 8, 'You were told that you would understand it later. You wrote down “later”, with one t.'],
  ],
  child: [
    [6, 9, 'You lost a tooth that week, and that was the news in your house.'], [6, 10, 'A dog followed you home that month, and was allowed to stay until the morning. It stayed nine years.'], [7, 11, 'You broke your arm that month, and the whole class wrote on it.', 'able'],
    [6, 10, 'You had a cough that week, and lay in your parents’ bed and listened to them talk about it.'], [7, 11, 'Your grandmother was teaching you to count money, with her own.'], [6, 10, 'You had a stone in your pocket that week, and it was worth more.'],
    [6, 10, 'You had stopped believing in one thing that year, and were careful not to tell your parents.'], [7, 11, 'You had the bed by the wall, and your brother had the one by the window, and it was not fair.'], [6, 10, 'You buried a bird that week, with a speech.'],
    [7, 11, 'You were sent out for bread that evening, alone, for the first time, and ran both ways.'], [6, 10, 'You hid that afternoon, so well that they had stopped looking.'], [7, 11, 'You had a grandfather who could take off his thumb. You had nearly worked it out.'],
  ],
  ten: [
    [9, 13, 'You were given a key that year, on a string round your neck.'], [9, 13, 'You found out that week that your teacher had a first name.'], [9, 12, 'You won a race at school that day, and nobody at home had seen it, so you ran it again.'], [9, 13, 'You had a best friend for ever that year, and after the holidays another one.'],
    [9, 13, 'You knew the price of one thing in one shop window by heart.'], [9, 13, 'You learned to swim that year, by being the last one on the bank.'],
    [9, 13, 'You kept a diary that month. It says what you ate.'], [9, 13, 'You were the smallest in the class that year, and knew where to stand in the photograph.'], [10, 13, 'You could whistle through your fingers by then, and had been asked to stop.'],
    [9, 13, 'You had decided that week what you would be. You are still a little sorry about it.'], [9, 12, 'You asked a question about it at school, and the teacher looked at the clock.'], [10, 13, 'You were taller than your mother since that month, by the width of a finger, and measured it daily.'],
  ],
  fourteen: [
    [13, 17, 'You had failed an examination that week, and were waiting for a good moment to say so.'], [13, 16, 'You were not speaking to anybody at home that week. They had not noticed.'], [14, 17, 'You had been kissed the evening before, and thought that it showed.'], [13, 17, 'You had cut your own hair that night, and everybody was very kind about it.'],
    [14, 17, 'You earned your first money that month, and carried it home in your shoe.'], [13, 17, 'Somebody had written your name on a wall, and you found reasons to walk past it.'], [13, 16, 'Half the voices in your class were breaking, and the choir was let off.', 'able'],
    [14, 17, 'You stayed out until two that night. Your father was sitting in the kitchen, doing nothing.'], [13, 17, 'You knew everything that year, and it was a pity that nobody asked.'], [14, 17, 'You had written a letter that week, four pages, and carried it about until it came apart.'],
    [13, 17, 'You slept until noon that whole summer. Somebody must have told you about it.', 'winter'], [14, 17, 'You learned to dance that month, from a cousin, with the door shut.'], [13, 16, 'You had grown nine centimetres in a year, and knocked things over.'],
  ],
  leaving: [
    [18, 22, 'You left home that week with two bags, and came back on the Friday for a spoon.'], [18, 22, 'You sat an examination that morning. You remember the tree outside the window, and none of the questions.'], [18, 23, 'You shared one room and one key with three others.'], [18, 23, 'You had told your mother that you were eating well.'],
    [18, 23, 'You owned a bed, a pan and a chair, and had lent out the chair.'], [18, 22, 'You were on the bus out that day, with a cake on your knees that somebody had insisted on.'],
    [18, 23, 'You ate standing up that year, out of the pan, and thought it was freedom.'], [18, 23, 'You had an address of your own by then, and wrote to yourself to see if it worked.', 'able'], [18, 22, 'You telephoned home that evening and said that nothing was the matter, and your mother asked what was the matter.'],
    [18, 22, 'Your mother had kept your room as it was. By the end of the year there was a sewing machine in it.', 'able'], [18, 23, 'You had learned three dishes by then. The third was the first one, with an egg.'],
  ],
  wages: [
    [18, 24, 'You had your first wages that week, and bought your mother a scarf.'], [19, 25, 'You worked nights that year, and saw the mornings from the wrong end.'], [20, 26, 'You were given a contract for three months that day, and read it to your mother over the telephone.', 'able'], [19, 26, 'You had been taken on that week, on trial, and were still on trial at the end of the year.', 'able'],
    [19, 25, 'You had a job by then in which everybody had a nickname. You were not told yours.'], [18, 25, 'You were paid that day, and by the twentieth you were eating at your mother’s again.'],
    [19, 26, 'You made a mistake at work that week that cost more than you did. Nobody ever found it.', 'able'], [18, 25, 'You carried boxes that year from one end of a building to the other, and later back.'], [19, 26, 'You had written forty applications that month. One of them answered, to say no.', 'able'],
    [18, 25, 'You had bought a telephone with your own money, and were still paying for the one before.'], [19, 26, 'You were the youngest at work, and were sent for things that did not exist.'],
  ],
  love: [
    [19, 27, 'You were in love that month, and have no memory of the news.'], [20, 28, 'You went to the same bakery every morning that month, and it was not for the bread.', 'able'], [20, 28, 'You had kept the ticket from an evening that week. It is still in the book.', 'able'], [19, 27, 'Somebody had left you that month, and you walked home the long way for the rest of the year.'],
    [20, 28, 'You missed the last bus that night, on purpose, and so did somebody else.'], [19, 27, 'You learned a song that week for one person, who turned out not to like music.'],
    [20, 28, 'You were waiting for a message that week, and nothing else that arrived was of interest.', 'able'], [20, 28, 'You walked somebody home that night, and then they walked you home, and then it was light.'], [20, 28, 'You were taken to meet the parents that Sunday, and praised the wrong dish.'],
    [19, 27, 'You had been told that week that it was not you. You had thought until then that it was not.'], [20, 28, 'Somebody fell asleep on your shoulder on the bus that night, and you went on to the last stop.'],
  ],
  work: [
    [25, 34, 'You had a job with a key to the building, and tried it on a Sunday to see.', 'rich'], [25, 35, 'You got up at half past four for that job, and the whole street knew your step.'], [26, 35, 'Your name was on a door that year, on paper, with tape.', 'rich'], [25, 34, 'You had borrowed money that month to begin something of your own, and did not sleep, and it was going well.'],
    [25, 35, 'You had been told that week that you were hard to replace. They had tried.', 'able'],
    [26, 35, 'You had changed your work that month, and were called by the name of the one before you.'], [25, 35, 'You had a stall of your own by then, and knew by ten in the morning what kind of day it was.', 'poor'], [26, 35, 'You were paid less than the man beside you that year, or more, and only one of you knew it.', 'able'],
    [25, 35, 'You ate your lunch on the same wall every day that year, with the same two people.'], [25, 34, 'You had been away for work for three months, and the dog barked at you.'],
  ],
  classroom: [
    [5, 7, '{Child} started school that morning, and let go of your hand first.'], [5, 8, '{Child} learned to ride a bicycle that week, and you learned to let go of the saddle.', 'able'], [7, 11, 'You helped {child} with sums that evening, and got two of them wrong.'], [8, 13, 'You were sent for by the school that day, about {child}, and recognised the chair.'],
    [6, 11, 'There was a school play that night. {Child} was a tree, and a good one.'], [6, 11, '{Child} asked you to explain it. You explained something else.'],
    [6, 11, '{Child} asked you that evening whether you had been alive in the old days.'], [6, 11, 'You ran beside a school bus that morning with a forgotten lunch, and the whole bus cheered.', 'able'], [9, 13, '{Child} had stopped holding your hand in the street, except when nobody was there.'],
    [6, 11, '{Child} was asked at school what you did all day, and said that you looked for your keys.'], [6, 8, '{Child} lost a first tooth that week, and wanted to know what teeth were paid elsewhere.'], [6, 8, '{Child} read a page aloud to you that night, with a finger under the words, and you did not breathe.'],
    [13, 17, '{Child} shut the door that evening, not loudly, and you stood in front of it for a while.'], [12, 16, '{Child} was as tall as you since that month, and stood close to you to show it.'], [14, 17, '{Child} earned some money that month, and bought you something that you did not need. You have it still.'],
  ],
  house: [
    [31, 46, 'You moved house that month. The cupboard would not go round the stairs, and belongs to your old neighbour now.', 'rich'], [31, 48, 'You were building a second room that year, and slept in it before it had a roof.', 'poor'], [32, 48, 'You painted the kitchen that week, in a colour that had had another name on the tin.', 'able'], [31, 44, 'You signed for a house that day, for twenty-five years, with a pen that did not write.', 'rich'],
    [32, 48, 'You had a new roof that month, and lay awake the first night it rained, and were pleased.', 'poor'],
    [31, 46, 'You had moved in that Friday, and ate off a box, by the light of the refrigerator.', 'rich'], [32, 48, 'You put up a shelf that week. It is still the reason that things roll.', 'able'], [31, 48, 'You had water in the house since that month, and went on getting up to carry it.', 'poor'],
    [32, 48, 'You planted something by the door that week, without knowing what it was. It is above the roof now.'],
  ],
  middle: [
    [38, 52, 'You were asked that month to train the person who would replace you. You did it properly.', 'able'], [38, 52, 'You were put in charge of six people that week, and stopped being told things.', 'able'], [40, 54, 'You lost your work that month, and went on getting up at the same time.'], [38, 53, 'You worked that night, and heard of it from the one who came to take over.'],
    [38, 52, 'You had glasses by then, and found out what your own handwriting was like.', 'able'], [40, 54, 'You were the oldest at work since the Monday, and were asked where things were kept.', 'able'],
    [38, 53, 'You found a white hair that morning, and then you found its friends.'], [38, 53, 'You had been to a class reunion that Saturday, and had recognised the voices.', 'able'], [40, 54, 'You were told that week that you had your father’s walk.'],
    [38, 53, 'You began to run that month, to live longer, and hurt your knee.', 'rich'], [40, 54, 'You met somebody that week whom you had once loved. You talked about roofs.'], [40, 54, 'You had two jobs that year, and one of them believed that it was the only one.'],
  ],
  parents: [
    [42, 49, 'You went to your father’s every week that year, to mend what he had mended.'], [42, 49, 'Your mother had begun to call you by your brother’s name.'], [43, 49, 'You took your mother to the doctor that morning, and carried her bag, and she let you.'], [43, 49, 'Your father was in hospital that week, and asked you every evening who had won.', 'able'],
    [42, 49, 'Your parents had grown small that year. You had not been looking.'],
    [42, 49, 'Your father had sold his bicycle that week. He said that somebody else needed it more.'], [42, 49, 'You explained the telephone to your mother that Sunday, and again the Sunday after.'], [43, 49, 'Your mother had begun to walk with one hand on the wall, as if the house were a ship.'],
    [43, 49, 'Your father told you that month where the papers were. You said that there was no hurry.'], [42, 49, 'You cut your father’s hair that week. He had always cut yours, and just as badly.'],
  ],
  empty: [
    [18, 24, '{Child} left home that month, and you cooked too much for weeks.'], [18, 24, '{Child} moved out that Saturday, with the good pan.'], [18, 26, '{Child} telephoned that evening, which was rare, and wanted to know how long one boils rice.', 'able'], [17, 21, 'You taught {child} to drive that month, and said nothing, which took all your strength.', 'rich'],
    [18, 24, '{Child} had gone to the city that week. You kept the bed made up, and said that it was for guests.'],
    [18, 24, '{Child} had left home that month, and the house was so tidy that you went out.'], [18, 25, 'You carried {child}’s boxes up five floors that Saturday, and were given tea and shown the door, kindly.', 'able'], [18, 24, '{Child} left that week. You found a sock behind the stove half a year later, and kept it.'],
    [18, 24, 'You laid one plate too many that evening, and nobody said anything.'], [20, 29, '{Child} came home that week with somebody, and you were asked to be normal.', 'able'],
  ],
  hospital: [
    [53, 67, 'You were in hospital that week, and the man in the next bed read it out.', 'able'], [53, 68, 'You lay in hospital for nine days that month, and knew the ceiling well.', 'able'], [54, 68, 'The doctor had found something that month. By the end of the year it was gone, and you were very polite to everybody.', 'able'], [53, 68, 'You had been told to walk for an hour a day, and knew every dog by name.', 'rich'],
    [53, 68, 'You were ill that month, and {child} came and gave orders.'],
    [53, 67, 'You had an operation that month. The surgeon was as young as {child}, and drew an arrow on you, to be sure.', 'able'], [53, 68, 'You were asked in hospital that week who should be called. It took you a moment, and you were glad of the answer.', 'able'], [54, 68, 'Your heart had stopped for a minute that month. You were told, and thanked them, and asked about lunch.', 'rich'],
    [53, 68, 'You could not get up that week, and learned the voices of the whole street from your bed.'], [54, 68, 'You had been told that month to give up salt, tobacco and excitement. You gave up salt.', 'able'],
  ],
  grown: [
    [25, 45, '{Child} earned more than you since that month, and paid for the lunch, and you allowed it.', 'able'], [22, 45, '{Child} explained it to you that evening, slowly, as you had once explained things.'],
    [22, 45, '{Child} gave you advice that week, in your own words.'], [22, 45, '{Child} came to mend the door that month, and you held the nails.'],
    [22, 40, '{Child} moved to another country that month. You bought a clock, and set it to the time there.', 'able'], [20, 40, '{Child} drove and you sat beside, that week, and your foot looked for the brake.', 'rich'],
    [24, 45, '{Child} asked you that month how you had done it, and you could not remember having done anything.'], [22, 45, '{Child} had your handwriting. You found a list in the kitchen that week, and did not know which of you had made it.', 'able'],
  ],
  theirWedding: [
    [0, 130, '{Child} got married that month. You were given three minutes, and took nine.'], [0, 130, '{Child} got married that week, and danced like your father.'], [0, 130, '{Child} got married that week. You had sworn not to cry, and it was {sister} who had to be taken outside.'],
    [0, 130, '{Child} got married that month. Your friend from school made the speech that you had been afraid of.'], [0, 130, '{Child} got married that month, and you walked home at four with your shoes in your hand.'], [0, 130, '{Child} got married that week. There was a photograph of your own wedding on a table, and nobody recognised you.', 'able'],
  ],
  newborn: [
    [0, 130, 'Your first grandchild was born that week, and looked like somebody with whom you had quarrelled.'], [0, 130, 'You had been a grandparent since the Tuesday, and had told the whole street.'], [0, 130, 'Your grandchild was put into your arms that day, one hour old, so that the others could eat.'],
    [0, 130, 'Your first grandchild was born that night. You were sent home to sleep, and walked about until it was light.'], [0, 130, 'Your first grandchild was born that month, and {child} rang to ask you how one holds it.'], [0, 130, 'Your first grandchild was born that week. You said that you would not give advice, and gave none until the Thursday.'],
  ],
  grandchild: [
    [1, 2, 'Your grandchild learned to walk that week, from your chair to the door.'], [4, 11, 'Your grandchild asked you that day why your hands were like that. You said that they had been used.'], [1, 9, 'You were left alone with a grandchild that week, and did everything that you had been told not to.'],
    [1, 12, 'Your grandchild had your mother’s eyebrows. You said nothing, and went to look at the photograph.', 'able'], [9, 18, 'Your grandchild was teaching you to use something that month, and sighed as you had once sighed.', 'able'], [4, 10, 'Your grandchild asked you that evening to do the voices again, all of them.'],
    [6, 14, 'You taught a grandchild to play cards that week, and to lose, which took longer.'], [8, 16, 'Your grandchild asked you that evening what you had wanted to be. You had to think.'], [6, 16, 'You told a grandchild that evening what a telephone with a cord was for. The cord was the hard part.', 'able'],
  ],
  pension: [
    [62, 69, 'You drew your first pension that month, and got up at six all the same.', 'rich'], [61, 69, 'You stopped work that month. They gave you a clock.', 'rich'], [61, 69, 'You had handed in your keys that week, and felt for them for a year.', 'rich'], [60, 72, 'You no longer carried by then. You sat, and told the others where to put it.', 'poor'], [60, 72, 'You gave up the field that year, and went on looking at the sky in the morning.', 'poor'],
    [61, 69, 'You retired that Friday. On the Monday you went and looked at the building from across the road.', 'rich'], [61, 69, 'You had stopped work that month, and found that you had married somebody who had plans for the mornings.', 'rich'], [61, 69, 'There was a cake for your last day at work, with your name on it, spelled as on your first.', 'rich'],
    [60, 72, 'You sold the tools that year, all but one hammer.', 'poor'], [60, 72, 'You sat at the front of the shop by then, and the children ran it, and asked you nothing.', 'poor'], [62, 70, 'You had time to read the whole newspaper by then, and found that there was less in it.', 'rich'],
  ],
  seventy: [
    [68, 82, 'You planted a walnut tree that month, and were told how long it takes. You knew how long it takes.', 'winter'], [68, 82, 'You had a stick by then, and used it mostly for pointing.'], [67, 80, 'You went to three funerals that year, and knew by then where to stand.'],
    [68, 82, 'Somebody asked you for the recipe that week, and it turned out that it had never been written down.', 'able'], [70, 84, 'You planted a mango tree that month, for whoever comes.', 'hot'],
    [68, 82, 'You went to a class reunion that month, and there were four of you, and one waiter.', 'rich'], [68, 82, 'You had begun to give things away that year. People took them carefully, as if they were hot.'], [68, 80, 'You walked to the river and back every day that year, and one day in the autumn only to the bridge.', 'winter'],
    [68, 82, 'You were offered a seat on the bus that morning, for the first time, and looked round to see who was meant.', 'able'], 
    [68, 82, 'You had fallen on the stairs that month, and told everybody that it had been the cat.'],
  ],
  eighty: [
    [78, 92, 'You had one eye done that week and then the other, and saw who had been bringing the soup.', 'rich'], [78, 92, 'You gave away the good coat that month, while you could still choose to whom.', 'winter'], [79, 95, 'You had outlived your dentist, and took it as a compliment.', 'rich'], [78, 95, 'A great-grandchild was put on your knees that day, for the photograph. Neither of you had been asked.'],
    [78, 95, 'You told the one about the bridge again that evening, and they let you.'], [78, 95, 'You had your own chair by then, and nobody else dared.'],
    [78, 92, 'You said good night to a photograph by then, and told it the news, and left out the bad part.'], [78, 94, 'You were asked by a schoolchild that week what it had been like. You said that it had been Tuesday, mostly.'], [78, 94, 'You heard only half of what was said by then, and answered the half you liked.'],
    [79, 95, 'You had written down that month who was to have the clock. Two people had already asked.', 'able'], [78, 94, 'You slept in the afternoons by then, and dreamed of people who were all in good health.'], [78, 92, 'You climbed the stairs in two parts, with a chair in between.'],
  ],
  ninety: [
    [88, 130, 'You were asked every morning how you had slept, by people who had not.'], [88, 130, 'Somebody read it to you that evening, and you corrected the reading twice.'], [88, 130, 'You had forgotten the name of the doctor that week, and remembered the name of the horse.'], [89, 130, 'You were the oldest in the street, and were shown to children.'],
    [88, 130, 'For some years you had not told your age. Now you told it to everybody.'],
    [88, 130, 'You had been told that week that you were wonderful, by somebody who shouted it.'], [88, 130, 'A nurse asked you that morning what year it was. You told her, and asked her whether she was sure.', 'able'], [88, 130, 'There were five generations in the room that day, and you were the only one who knew all the names, and you got two of them wrong.'],
    [88, 130, 'You had begun to speak of your mother in the present tense.'], [89, 130, 'You no longer bought calendars by then. You were given them.', 'able'],
  ],
}
const ages: Record<string, readonly Line[]> = Object.fromEntries(Object.entries(first).map(([kind, lines]) => [kind, [...lines, ...(days[kind] ?? [])]]))
/** Whose age the two numbers of a line are: the reader's, or that of the child or the grandchild. What happens in one year alone is told in that year. */
const childs = new Set(['classroom', 'empty', 'grown']), grandchilds = new Set(['grandchild'])
/** The things that can come to a reader now, less those this life has had: by name, with the ways of saying each, those of the reader's country first. */
export function agesOf({ reader, had, lands, cast, year }: { reader: Reader; /** The kinds already told. */ had: Set<string>; lands: Lands; cast: Cast; year: number }): { kind: string; ways: Ways }[] {
  const { child } = cast
  const ageIn = (kind: string): number => {
    if (childs.has(kind)) return child === null ? -1 : year - child.born
    if (grandchilds.has(kind)) return child === null || child.heir === null ? -1 : year - child.heir
    if (kind === 'theirWedding') return child !== null && child.wedding === year ? 0 : -1
    if (kind === 'newborn') return child !== null && child.heir === year ? 0 : -1
    return reader.age
  }
  return Object.entries(ages).flatMap(([kind, lines]) => {
    const age = had.has(kind) ? -1 : ageIn(kind)
    if (age < 0 || !lines.some(([from, to]) => from <= age && to >= age)) return []
    const ways = mapWays({ ways: amongThem({ ways: waysOf({ lines: lines, reader: age === reader.age ? reader : { ...reader, age: age }, lands: lands }), cast: cast, year: year }), by: (text) => named({ text: text, cast: cast }) })
    return waysIn(ways) > 0 ? [{ kind: kind, ways: ways }] : []
  })
}
