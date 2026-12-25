/**
 * The plain sentences of a life: what happened in the country and in the world, each in many ways, so that nobody who asks for life after life reads one twice.
 * They report and do not smile, except where a list says so.
 */

/** The reader comes to a country in which there is fighting already. */
export const fightingThere = [
  'There was fighting in part of the country.', 'In one part of the country there was shooting.', 'Part of the country was being fought over.', 'There were armed groups in part of the country, and the army was after them.', 'Some districts had the army in them, and some had not.', 'There were districts that one did not drive through at night, because of the fighting.',
  'There was shooting somewhere in the country, and most people knew where.', 'Not all of the country was at peace.', 'The news began, on most evenings, with the same few districts, where there was fighting.', 'Peace had not reached every part of the country.', 'There was fighting, and most of the country read about it.', 'A part of the country had soldiers in it, and the rest had appointments.',
  'In some valleys and towns there was fighting, and in the others there was a timetable.', 'The army was out in part of the country, and nobody called it a war.', 'There was fighting at the edges of the country.', 'One part of the country went to bed to the sound of shooting.',
]
export const warThere = [
  'There was a war inside the country.', 'The country was at war with itself.', 'There was a war at home, and nobody had won it yet.', 'A war was being fought inside the country.', 'The war inside the country was in the news every evening, and in some places in the street.', 'The country had a war in it.', 'There was a war in the country, and people asked every morning which roads were open.',
  'There was a war at home.', 'Inside the country there was a war, and outside it there were conferences about it.', 'The country was divided by a war, and by the lines on several maps.', 'The war inside the country had its own maps by then.', 'There was a war inside the country, and there were days when one could forget it.', 'A war was going on at home, and one read the news to know where.', 'Half the news was the war inside the country.', 'The country was in the middle of a war of its own.',
]
export const warWith = (foe: string): string[] => [
  `The country was at war with ${foe}.`, `There was a war with ${foe}.`, `The war with ${foe} was on.`, `Every day there was news of the war with ${foe}.`, `There was a war on, with ${foe} on the other side.`, `Soldiers of the country were fighting those of ${foe}.`, `It was a year of the war with ${foe}.`, `The country was in a war with ${foe}, and had got used to the word.`, `The country had a war with ${foe} to get through.`,
  `The war with ${foe} had not ended.`, `There was no peace with ${foe}. There was a war.`, `The war with ${foe} was being fought, and being explained.`, `The war with ${foe} came before the weather in the news.`, `Nobody could say how the war with ${foe} would end, and many did.`,
]
export const warCame = ({ foe, year }: { foe: string; year: number }): string[] => [
  `In ${year} the country went to war with ${foe}.`, `The war with ${foe} began in ${year}.`, `In ${year} there was war with ${foe}.`, `Then, in ${year}, came the war with ${foe}.`, `By the end of ${year} the country had been at war with ${foe}.`, `The year ${year} brought a war with ${foe}.`, `It went to war with ${foe} in ${year}.`, `The first news to be kept from those years is a war with ${foe}, in ${year}.`,
  `War with ${foe} came in ${year}.`, `Before ${year} was out the country was at war with ${foe}.`, `In ${year} the news was the war with ${foe}.`, `There was a war with ${foe} in ${year}, and it was explained in several ways.`, `The country and ${foe} were at war in ${year}.`, `A war with ${foe} began in ${year}, on television first.`, `In ${year} the country found itself at war with ${foe}.`,
]
export const shotsAt = (foe: string): string[] => [
  `Its soldiers and those of ${foe} were shooting at each other on the border.`, `There was shooting on the border with ${foe}.`, `On the border with ${foe} the two sides were firing at each other.`, `The border with ${foe} was not quiet.`, `Shots were being fired across the border with ${foe}.`, `Both armies were awake on the border with ${foe}, and firing.`,
]
/** What was not over when a life ends. */
export const fightingStill = (place: string): string[] => [
  `There was still fighting in part of ${place}.`, `The fighting in part of ${place} was not over.`, `In one part of ${place} they were still shooting.`, `Part of ${place} was still being fought over.`, `Peace had still not reached all of ${place}.`, `In some districts of ${place} the fighting was not over.`, `Somewhere in ${place} there was still shooting, and most people knew where.`, `Nobody had put an end to the fighting in part of ${place}. It was not over.`,
  `There was still a part of ${place} where one did not drive at night, because of the fighting.`, `The fighting in ${place} was not over, and had become a department.`, `The army was still out in part of ${place}.`, `Not all of ${place} was at peace, still.`,
]
/** The same of fighting that this life has not spoken of yet. */
export const fightingSince = ({ place, year }: { place: string; year: number }): string[] => [
  `There had been fighting in part of ${place} since ${year}, and it was not over.`, `Since ${year} there had been fighting in part of ${place}. It was not over.`, `In part of ${place} they had been shooting since ${year}, and were still.`, `Fighting had broken out in part of ${place} in ${year}, and it was not over.`, `Part of ${place} had been fought over since ${year}. It was not over.`,
  `The fighting that had begun in part of ${place} in ${year} was not over.`, `Shooting had begun in part of ${place} in ${year}, and still went on.`, `In ${year} some districts of ${place} had stopped being at peace, and they still had not begun again.`,
]
export const warStill = (place: string): string[] => [
  `The war in ${place} was not over.`, `The war in ${place} was still going on.`, `There was still a war in ${place}.`, `${place[0].toUpperCase()}${place.slice(1)} was still at war with itself.`, `The war in ${place} was still there, and not over.`, `As for the war in ${place}, it was not over.`, `Somebody was still winning the war in ${place} every evening on the news.`, `The war in ${place} was still on the map.`,
  `Nobody had found the end of the war in ${place}. It was not over.`, `They were still fighting in ${place}, and still about to stop.`, `The war in ${place} had still not been told that it was over.`, `There was still no name for the war in ${place}, which was not over.`,
]
export const warLeft = (place: string): string[] => [
  `What was left of the war in ${place} was not over.`, `The war in ${place} had shrunk, and was not over.`, `There was still something left of the war in ${place}.`, `The war in ${place} was a small one by then, and still not over.`, `Most of ${place} had forgotten the war, which was not over.`, `The rest of the war in ${place} was still there.`, `The war in ${place} still had a few roads to itself.`, `The war in ${place} had not quite ended.`, `A little of the war in ${place} was still going on.`,
  `The war in ${place} was still going on in the places that nobody drove to.`, `The war in ${place} had left most people alone, and was not over.`, `The end of the war in ${place} was still being put off.`, `In a few districts of ${place} it was still wartime.`,
]
export const foeStill = (foe: string): string[] => [
  `The war with ${foe} was not over.`, `The war with ${foe} was still going on.`, `There was still a war with ${foe}.`, `Nobody had ended the war with ${foe} yet. It was not over.`, `The war with ${foe} was still there, and not over.`, `As for the war with ${foe}, it was not over.`, `They were still fighting ${foe}, and still counting.`, `The war with ${foe} was still on every evening.`, `Peace with ${foe} was still a thing in speeches.`, `The war with ${foe} was not over, and had its own calendar.`,
]

/** Two other states go to war. */
export function warBetween({ a, b, feared, quarrel }: { a: string; b: string; /** Whether people had been writing about it for years. */ feared: boolean; /** Whether the two had a quarrel, and so something to talk about. */ quarrel: boolean }): string[] {
  const A = a[0].toUpperCase() + a.slice(1)
  return [
    `${A} and ${b} went to war.`, `War came between ${a} and ${b}.`, `${A} and ${b} were at war.`, `There was war between ${a} and ${b}.`, `A war began between ${a} and ${b}.`, `Every channel showed the same map: ${a} and ${b} were at war.`, `War broke out between ${a} and ${b}.`,
    `The ambassadors of ${a} and ${b} went home, and a war began.`, `The first news of the war between ${a} and ${b} came before breakfast.`, `The year had a war in it, between ${a} and ${b}.`, `One morning ${a} and ${b} were at war.`,
    ...(quarrel ? [`The quarrel between ${a} and ${b} became a war.`, `The talks between ${a} and ${b} had failed, and there was war.`, `${A} and ${b} had stopped talking. Now they were at war.`] : []),
    ...(feared ? [`The war between ${a} and ${b} that had been written about for years began.`, `What the experts had called unlikely happened: ${a} and ${b} went to war.`] : []),
  ]
}
export function cameIn({ who, side }: { /** One name, or several with "and" between them. */ who: string; side: string }): string[] {
  const Who = who[0].toUpperCase() + who.slice(1)
  return [`${Who} came in on the side of ${side}.`, `${Who} joined the war for ${side}.`, `${Who} fought beside ${side}.`, `${Who} entered the war to help ${side}.`, `On the side of ${side} came ${who}.`, `${Who} had promised to help ${side}, and did.`, `Within days ${who} stood with ${side}.`, `Beside ${side} there was soon ${who}.`]
}
export function warOverBetween({ a, b }: { a: string; b: string }): string[] {
  const A = a[0].toUpperCase() + a.slice(1)
  return [`${A} and ${b} stopped fighting.`, `The war between ${a} and ${b} was over.`, `The war between ${a} and ${b} ended.`, `${A} and ${b} called a halt.`, `There was no more war between ${a} and ${b}.`, `${A} and ${b} agreed to stop.`, `The guns stopped between ${a} and ${b}.`, `${A} and ${b} had had enough of their war.`, `The news from ${a} and ${b} was that it was over.`, `${A} and ${b} went back to talking.`]
}
export function wonBetween({ first, second }: { first: string; second: string }): string[] {
  const First = first[0].toUpperCase() + first.slice(1)
  return [`${First} won the war with ${second}.`, `The war between ${first} and ${second} was over, and ${first} had won it.`, `${First} had beaten ${second}.`, `The war between ${first} and ${second} ended with a winner, which was ${first}.`, `${First} got what it had gone to war with ${second} for.`, `It was over between ${first} and ${second}, and ${first} had won.`, `Between ${first} and ${second} the war was decided, for ${first}.`, `The war was over. ${First} had won it, and ${second} had not.`]
}
/** The reader's country wins, loses, or changes the government of the other. */
export function wonAt({ place, foe }: { place: string; foe: string }): string[] {
  const [Place, Foe] = [place, foe].map((name) => name[0].toUpperCase() + name.slice(1))
  return [`${Place} won the war with ${foe}.`, `The war with ${foe} was over, and ${place} had won it.`, `${Foe} gave in, and ${place} had won the war.`, `The war with ${foe} ended, and it had been won.`, `${Foe} asked for terms, and the war was over.`, `${Place} had won. The war with ${foe} was over.`, `The war with ${foe} was won, and the flags were found and put out.`, `It was over with ${foe}, and it counted as a victory.`, `${Foe} accepted what ${place} had asked for, and the war ended.`, `The war with ${foe} ended the way ${place} had wanted.`, `${Foe} had lost the war, and ${place} said so for some weeks.`, `The war with ${foe} was over. The word victory was used, and people looked at the lists.`, `${Place} got what it had fought for, and the war with ${foe} ended.`]
}
export function lostAt({ place, foe }: { place: string; foe: string }): string[] {
  const [Place, Foe] = [place, foe].map((name) => name[0].toUpperCase() + name.slice(1))
  return [`${Place} lost the war with ${foe}.`, `The war with ${foe} was over, and ${place} had lost it.`, `${Place} gave in to ${foe}.`, `${Foe} won the war with ${place}.`, `The war with ${foe} ended, and it had been lost.`, `${Place} signed what ${foe} had put on the table.`, `It was over with ${foe}. ${Place} had lost.`, `${Foe} had won, and the war was over.`, `The government of ${place} called it an agreement. The war with ${foe} was lost.`, `${Place} had to accept what ${foe} wanted, and the war stopped.`]
}
/** After a war that moved nothing. The border is named only where the two have one. */
export const keptBy = ({ foe, Foe, border }: { foe: string; Foe: string; border: boolean }): string[] => [
  `No land changed hands, and ${foe} kept its government.`, `${Foe} kept its land and its government.`, `The maps did not change, and in ${foe} the same people sat in the ministries.`, `Not a village changed countries, and the government of ${foe} stayed.`, `On the map one could not see that there had been a war.`, `${Foe} was left as it was, less what had been broken.`, `The atlas did not have to be reprinted.`,
  `${Foe} was as large on the last day as on the first.`, `Those who had governed ${foe} went on governing it.`, `Not a field had changed its country.`, `The post in ${foe} went to the same places as before.`, `Teachers of geography had nothing to correct.`, `The flags on both sides hung where they had hung.`, `Nobody had to learn the name of another ruler in ${foe}.`, `No town had to be told that it now belonged to somebody else.`,
  `The government of ${foe} was still there afterwards.`, `The two countries were the same shape as before.`, `No land was taken, and no government fell.`, `Nothing on the map had moved.`, `What had been ${foe} was still ${foe}, with the same people in charge.`, `Both governments were still in office, and all of the land was where it had been.`,
  ...(border ? [`${Foe} had the same borders on the last day as on the first.`, 'The border stayed where it had been.', `The government of ${foe} was still there afterwards, and so was the border.`, `The border was drawn again exactly where it had been.`, `Nobody moved a border post.`] : []),
]
export const keptHome = ({ border }: { border: boolean }): string[] => [
  'No land changed hands, and the government stayed in office.', 'No village changed countries, and no minister changed desks.', 'The map stayed as it was, and the government as well.', 'The government stayed, and kept all of its land.', 'No land was lost, and no minister resigned.', 'The country was the same shape as before, and had the same government.', ...(border ? ['The government stayed, and so did the border.', 'The border stayed where it had been, and so did the ministers.', 'The border had not moved, and neither had the cabinet.'] : []),
]
export function tookCapital({ place, foe }: { place: string; foe: string }): string[] {
  const Place = place[0].toUpperCase() + place.slice(1)
  return [`${Place} took the capital of ${foe}, and put in a government of its own choosing.`, `The government of ${foe} fell, and ${place} chose the next one.`, `${Place} was in the capital of ${foe}, and appointed ministers there.`, `The war with ${foe} ended in its capital, where ${place} put in another government.`, `${Place} had removed the government of ${foe}, and had to think of another.`, `The palace of ${foe} was empty, and ${place} drew up a list of who should sit in it.`, `There was a new government in ${foe}, and it had been chosen in ${place}.`]
}
export function capitalTaken({ first, second }: { first: string; second: string }): string[] {
  const First = first[0].toUpperCase() + first.slice(1)
  return [`${First} put a new government in the capital of ${second}.`, `The government of ${second} fell to ${first}, which put in another.`, `${First} took the capital of ${second}, and chose the ministers.`, `In ${second} there was a new government, chosen by ${first}.`, `${First} had marched into the capital of ${second}. The next cabinet was its own.`, `The old government of ${second} was gone, and ${first} had picked the new one.`]
}
export const islandTakenNews = ['China took Taiwan, and governed it from Beijing.', 'Taipei fell. Taiwan was now governed from Beijing.', 'The war over Taiwan was over, and Beijing governed the island.', 'The government of Taiwan was gone, and orders came from Beijing.', 'Taiwan had lost the war, and was run from Beijing after it.', 'China held Taiwan, and appointed its governor.', 'There was no government in Taipei any more. There was one in Beijing.', 'The island of Taiwan passed to Beijing.']
export const neverCalled = ['It had never been called a war.', 'Nobody had called it a war.', 'The word war had been avoided from beginning to end.', 'On neither side had it been given its name.', 'In the papers it had been an operation.', 'It had been over so soon that nobody had had to call it a war.']
export const anotherWar = ({ nth, within }: { nth: string; within: string }): string[] => [
  `It was the ${nth} war with another state ${within}.`, `That made it the ${nth} war with another state ${within}.`, `It was the ${nth} time ${within} that the enemy was abroad.`, `Of the wars with other states ${within} it was the ${nth}.`, `Counting only wars with other states, it was the ${nth} ${within}.`, `For the ${nth} time ${within} there was a front with another state.`,
  `The ${nth} war with another state ${within} had begun.`,
]
export function warBreaksOut({ place, foe, quarrel }: { place: string; foe: string; /** Whether the two had a quarrel, and so something to talk about. */ quarrel: boolean }): string[] {
  const Place = place[0].toUpperCase() + place.slice(1)
  return [`War broke out between ${place} and ${foe}.`, `${Place} and ${foe} went to war.`, `${Place} was at war with ${foe}.`, `There was war with ${foe}.`, `The war with ${foe} began.`, `${Place} and ${foe} were at war from one day to the next.`, ...(quarrel ? [`The quarrel with ${foe} became a war.`, `The talks with ${foe} had failed, and there was a war.`] : []), `It had come to war with ${foe}.`, `The country was at war, and the other country was ${foe}.`]
}
export function warAgain({ place, foe }: { place: string; foe: string }): string[] {
  const Place = place[0].toUpperCase() + place.slice(1)
  return [`${Place} and ${foe} were at war again.`, `The war between ${place} and ${foe} came back.`, `There was war with ${foe} again.`, `The peace with ${foe} was over, and the war was back.`, `The war with ${foe} was being fought again.`, `${Place} went back to war with ${foe}.`, `Again it was ${foe}, and again it was war.`]
}

/** A country goes to war with itself. `over` says over what, with a comma before it. */
export function civilWar({ place, over }: { place: string; over: string }): string[] {
  const Place = place[0].toUpperCase() + place.slice(1)
  return [`${Place} went to war with itself${over}.`, `Civil war came to ${place}${over}.`, `${Place} came apart in a war${over}.`, `There was civil war in ${place}${over}.`, `A war began inside ${place}${over}.`, `${Place} was at war with itself${over}.`, `The shooting in ${place} became a war${over}.`, `In ${place} there were two sides, and then there was a war${over}.`, `The people of ${place} were at war with each other${over}.`]
}
export function civilWarNear({ there, over }: { there: string; over: string }): string[] {
  const There = there[0].toUpperCase() + there.slice(1)
  return [`Next door, in ${there}, civil war began${over}.`, `${There}, next door, went to war with itself${over}.`, `Civil war came to ${there}, across the border${over}.`, `On the other side of the border, in ${there}, there was a war${over}.`, `The neighbours in ${there} were at war with each other${over}.`, `Next door ${there} came apart in a war${over}.`, `Across the border ${there} was at war with itself${over}.`, `The border with ${there} filled up. There was a civil war on the other side${over}.`, `A war began inside ${there}, next door${over}.`]
}
export function fightingBegins({ place, over }: { place: string; over: string }): string[] {
  const Place = place[0].toUpperCase() + place.slice(1)
  return [`Fighting broke out in part of ${place}${over}.`, `There was shooting in part of ${place}${over}.`, `In one part of ${place} people began to shoot at each other${over}.`, `${Place} had fighting in it${over}. It was not a war yet, and nobody could promise anything.`, `The army was sent to one part of ${place}, and there was fighting${over}.`, `In a few districts of ${place} there was fighting${over}.`, `In some places of ${place}, and not in others, there was fighting${over}.`, `In part of ${place} shots were fired every night${over}.`]
}
/** What happened, in a few plain words, before how it looked: with these a coup, a revolt and a loss or gain of freedom begin. */
export function coupLeads(place: string): string[] {
  const Place = place[0].toUpperCase() + place.slice(1)
  return [`The army took power in ${place}.`, `There was a coup in ${place}, and it succeeded.`, `Officers overthrew the government of ${place}.`, `${Place} had a coup. The generals took over.`, `The government of ${place} was overthrown by its own army.`, `A coup put officers in charge of ${place}.`, `Soldiers seized power in ${place}.`, `The army of ${place} brought down the government.`]
}
export function revoltLeads(place: string): string[] {
  const Place = place[0].toUpperCase() + place.slice(1)
  return [`A revolt brought down the government of ${place}.`, `The people of ${place} filled the streets until the government fell.`, `Crowds brought down the government of ${place}.`, `The government of ${place} fell to its own people.`, `${Place} rose against its government, and the government went.`, `There was a revolt in ${place}, and it succeeded.`]
}
/** `crossed` where this is the year in which the country is no longer a democracy, by the measure the page counts with. */
export function fallLeads({ place, crossed, tier }: { place: string; crossed: boolean; tier: 'free' | 'half' | 'little' }): string[] {
  const Place = place[0].toUpperCase() + place.slice(1)
  if (crossed) return [`${Place} stopped being a democracy.`, `Democracy ended in ${place}.`, `From that year on ${place} was no longer a democracy.`, `${Place} still voted, and was no longer a democracy.`, `The government of ${place} could no longer be voted out.`, `${Place} was ruled that year by people whom no election could remove.`, `Elections in ${place} no longer decided who governed.`, `${Place} kept its elections, and lost the choice in them.`]
  if (tier === 'little') return [`${Place} became less free still.`, `What freedom there was in ${place} became less.`, `The government of ${place} tightened its hold.`, `People in ${place} could say less than the year before.`, `${Place} had little freedom, and lost some of it.`, `The government of ${place} left people less room.`, `The government of ${place} allowed less than before.`, `It became more dangerous to disagree in ${place}.`, `${Place} was locked a little tighter that year.`, `There was even less freedom in ${place} than the year before.`, `The government of ${place} took back some of the little it had allowed.`, `People in ${place} had to be more careful than before.`, `There was less in ${place} that could be said aloud.`, `The few freedoms of ${place} became fewer.`]
  return [`${Place} became less free.`, `There was less freedom in ${place} than the year before.`, `The government of ${place} gave itself more power.`, `People in ${place} had fewer rights at the end of that year than at the beginning.`, `Freedom in ${place} was cut back.`, `It became harder to oppose the government of ${place}.`, `The courts and the press of ${place} lost ground that year.`, `${Place} had fewer checks on its government than the year before.`, `In ${place} the rules were changed in favour of those who made them.`, `The government of ${place} had less to fear from courts and newspapers.`, `${Place} lost some of its freedom.`, `There were fewer limits on the government of ${place} than before.`, `Judges and reporters in ${place} had less room than the year before.`, `The government of ${place} was harder to question by the end of that year.`, `More of ${place} was decided without asking anybody.`, `The opposition in ${place} had a harder year than the one before.`, `Some of the rights that people had in ${place} were taken back.`, ...(tier === 'free' ? [`${Place} was still a democracy, and a weaker one.`] : [`Elections in ${place} decided less than they had.`])]
}
export function riseLeads({ place, crossed, tier }: { place: string; crossed: boolean; tier: 'free' | 'half' | 'little' }): string[] {
  const Place = place[0].toUpperCase() + place.slice(1)
  if (crossed) return [`${Place} became a democracy.`, `That was the year in which ${place} became a democracy.`, `From that year on ${place} was a democracy.`, `The government of ${place} could be voted out from then on.`, `The voters of ${place} could change their government now, and knew it.`, `Elections in ${place} decided who governed from then on.`, `Power in ${place} could change hands now without a shot.`]
  if (tier === 'little') return [`${Place} became a little freer.`, `The government of ${place} loosened its hold.`, `People in ${place} could say more than the year before.`, `There was a little more freedom in ${place}.`, `The government of ${place} left people more room.`, `The government of ${place} allowed more than before.`, `It became a little less dangerous to disagree in ${place}.`, `${Place} opened by a crack that year.`, `There was less in ${place} that had to be whispered.`, `People in ${place} had to be a little less careful than before.`, `The few freedoms of ${place} became a few more.`]
  return [`${Place} became freer.`, `There was more freedom in ${place} than the year before.`, `People in ${place} got back some of their rights.`, `Freedom in ${place} grew that year.`, `The government of ${place} gave up some of its power.`, `It became easier to oppose the government of ${place}.`, `The courts and the press of ${place} gained ground that year.`, `There were more checks on the government of ${place} than the year before.`, `The government of ${place} had more people watching it.`, `In ${place} the rules were changed in favour of those who have to live by them.`, `One could disagree a little louder in ${place}.`, `${Place} won back some of its freedom.`, `There were more limits on the government of ${place} than before.`, `Judges and reporters in ${place} had more room than the year before.`, `The government of ${place} was easier to question by the end of that year.`, `The opposition in ${place} had a better year than the one before.`]
}
const matters = [/\b[Ee]lections?\b|\bvote[ds]?\b|\bvoters\b/, /\b[Cc]ourts?\b|\b[Jj]udges?\b/, /\b[Pp]ress\b|\bnewspapers?\b|\b[Rr]eporters\b|\bjournalist\b|\bpapers\b/, /\bfree(r|dom)?\b|\bFreedom\b/, /\brights?\b/, /\bopposition\b|\boppose\b/, /\bquestion/, /\bdisagree\b|\bsay (more|less)\b|\bsaid aloud\b|\bwhispered\b/, /\bbecame a democracy\b|\bdemocracy\b/]
/** Whether a piece of news and the sentence after it are about the same thing. */
export const saidTwice = ({ lead, how }: { lead: string; how: string }): boolean => matters.some((matter) => matter.test(lead) && matter.test(how))
/** How the army takes over, after it has been said that it did. */
export function coupNews(place: string): string[] {
  const Place = place[0].toUpperCase() + place.slice(1)
  return [`It was done at night, and made known by radio.`, `${Place} woke to a government in uniform.`, `It took them from two until five in the morning.`, `There were soldiers in front of the television station of ${place}, and then inside it.`, `The president of ${place} was fetched from his house before dawn, and by seven there was no constitution.`, `A council of officers governed ${place} from that morning on.`, `In ${place} the parliament was locked, and an officer had the key.`, `A general said on television that the government had failed. He was sitting at its desk.`, `A statement was read on the radio of ${place}, and read again an hour later, without the mistakes.`, `The constitution of ${place} was suspended until further notice, and there was no further notice.`]
}
export const coupPlain = (place: string): string[] => [`Officers took power in ${place}.`, `The army took power in ${place}.`, `Soldiers removed the government of ${place}.`, `In ${place} the government was put out by its own army.`, `The army of ${place} became its government.`, `Officers governed ${place} from then on.`]
/** These smile. */
export function coupWry(place: string): string[] {
  const Place = place[0].toUpperCase() + place.slice(1)
  return [`The army of ${place} announced that it would restore order and then hold elections, in that order.`, `${Place} woke to a new government, which was in uniform.`, `A general in ${place} told the country, at six in the morning, that nothing had changed.`, `The officers who took power in ${place} promised to stay for eighteen months, and ordered curtains.`, `In ${place} a man in uniform read out a communiqué number one, which made people wonder how many there were.`]
}
export const coupNearNews = ({ next, there }: { next: string; there: string }): string[] => [`${next}officers took power, at night and by radio.`, `${there[0].toUpperCase()}${there.slice(1)}, next door, woke to a government of officers.`, `${next}the army removed the government before breakfast.`, `The border with ${there} was closed for three days, and when it opened there were officers in charge.`, `${next}there was a coup, and the new government was in uniform.`, `The president of ${there}, next door, was no longer the president. The army had seen to it.`]
export function coupFailedNews(place: string): string[] {
  const Place = place[0].toUpperCase() + place.slice(1)
  return [`Some officers tried to take power in ${place}, and failed.`, `A part of the army of ${place} took power, and by evening had given it back.`, `There was a coup in ${place}, and it did not succeed.`, `Tanks came to the ministries of ${place}, and went home again.`, `For one night nobody knew who governed ${place}. In the morning it was the same people.`, `${Place} had an attempted coup. It got as far as the bridge.`, `Some regiments in ${place} had been told that the others were coming, and the others had been told the same.`]
}
export const coupFailedWry = (place: string): string[] => [`Some officers tried to take power in ${place} and could not find the switch.`, `There was a coup in ${place} that lasted until lunch.`, `The statement announcing the coup in ${place} was read out, and then the statement calling it off.`, `The coup in ${place} had been planned for four in the morning, and one battalion overslept.`]
/** Less freedom, in a country that had a good deal of it, in one that had some, and in one that had little. */
export function fallsFrom({ place, wry }: { place: string; wry: boolean }): Record<'free' | 'half' | 'little', string[]> {
  const Place = place[0].toUpperCase() + place.slice(1)
  return {
    free: [
      `In ${place} a march now needed a permit, and the permits came late.`, `A law was passed in ${place} for an emergency, and it outlasted the emergency.`, `A law in ${place} let ministers choose the judges, and they chose quickly.`, `The public broadcaster of ${place} was given a new board, picked by the ministers it reported on.`, `In ${place} it became harder to say no to a minister, and easier to be asked why.`,
      `The highest court of ${place} was given a few more judges, all at once.`, `${Place} made a list of organisations that had to explain where their money came from.`, `Questions in the parliament of ${place} now had to be handed in a week before, and were answered in writing.`, `The police of ${place} were allowed to keep what they had found in telephones.`, `The election commission of ${place} was moved into a ministry.`, `A journalist in ${place} was fined for a true sentence.`, `In ${place} the constituencies were drawn again, by the people who had won in them.`,
      ...(wry ? [`The government of ${place} found the courts slow, and made them quicker by giving them less to do.`, `In ${place} the right to protest was kept, for Tuesdays, behind the station.`] : []),
    ],
    half: [
      `Elections in ${place} had by now become a ceremony.`, `The courts of ${place} ruled that the government was right, and went on ruling so.`, `The last newspaper in ${place} that had printed the other side of things was sold to a friend of the government.`, `The opposition of ${place} was still allowed to stand, and was not allowed to be seen.`, `In ${place} the candidate who might have won was found to have the wrong papers.`, `The president of ${place} was allowed another term, by a court he had chosen.`, `In ${place} the votes were counted by people who knew the result.`,
      `The leader of the opposition in ${place} was charged with something about a building permit.`, `The limit on terms was taken out of the constitution of ${place}.`, `In ${place} one could vote for anybody on the list, and there was one list.`, `The evening news of ${place} had one guest that year, and he agreed with it.`,
      ...(wry ? [`${Place} did not abolish democracy. It had merely stopped using it.`, `The government of ${place} won more votes than there had been envelopes.`] : []),
    ],
    little: [
      `The government of ${place} closed the last of the offices to which one could complain about it.`, `More could be forbidden in ${place}, it turned out, and it was.`, `In ${place} people were now arrested for what had been a warning the year before.`, `The telephones of ${place} were cut off from the rest of the world on the days when something happened.`, `In ${place} a meeting of three was now a meeting.`, `The last foreign correspondent left ${place}, with four hours to pack.`,
      `In ${place} it was no longer enough to say nothing.`, `Lawyers in ${place} who had defended the wrong people needed lawyers.`, `A telephone number was set up in ${place} for reporting what other people said.`, `The prisons of ${place} were enlarged, and the figures for them were no longer printed.`,
      ...(wry ? [`There had not been much left to forbid in ${place}, and a commission was set up to look.`] : []),
    ],
  }
}
/** More freedom, in the same way. */
export function risesFrom({ place, wry }: { place: string; wry: boolean }): Record<'free' | 'half' | 'little', string[]> {
  const Place = place[0].toUpperCase() + place.slice(1)
  return {
    free: [
      `The offices of ${place} began to give reasons, in writing, when asked.`, `The government of ${place} lost a case against itself, and paid.`, `The archives of ${place} were opened on weekdays, and there was a queue.`, `A judge in ${place} was thanked for a verdict that the ministry had not wanted.`, `In ${place} a law on emergencies ran out, and was not renewed.`, `The parliament of ${place} got back the right to ask a minister twice.`, `The public broadcaster of ${place} was given a budget that no minister could touch.`,
      `In ${place} one could march again without asking first.`, `${Place} published what its ministers had for lunch, and with whom.`, `The police of ${place} had to give the telephones back, and what was in them.`, `The judges of ${place} were chosen by other judges again.`, `A man in ${place} won against the tax office, and it was in the papers as an ordinary thing.`, `The secret files of ${place} were sent to the people they were about.`,
      ...(wry ? [`A minister in ${place} said sorry, and people played it back to be sure.`] : []),
    ],
    half: [
      `An election in ${place} could now be lost by the people who had called it.`, `There was an election in ${place}, and nobody could say beforehand who would win it.`, `The state television of ${place} interviewed the opposition, and let it finish a sentence.`, `In ${place} the votes were counted twice, and the two counts agreed.`, `A president of ${place} lost, and telephoned the winner.`, `The election commission of ${place} moved out of the ministry, with its own locks.`, `The courts of ${place} ruled against the government, and nothing happened to them.`,
      `In ${place} a second party had a real chance, and began to behave like it.`, `The candidate of ${place} who had been in prison was on the ballot.`, `The limit on terms was put back into the constitution of ${place}.`, `In ${place} the results were pinned to the door of every polling station, and people photographed them.`,
      ...(wry ? [`The government of ${place} asked the voters what they thought, and was told.`] : []),
    ],
    little: [
      `Some papers in ${place} printed what they had only talked about, and came out again the next day.`, `A few people in ${place} were let out of prison, one evening, by a side door.`, `Meetings of more than ten were allowed again in ${place}.`, `Somebody in ${place} complained in public, and slept at home that night.`, `The telephones of ${place} could reach the rest of the world again, on most days.`, `In ${place} a trial was held with the doors open.`,
      `A newspaper was allowed in ${place} that did not belong to the government.`, `In ${place} one could again say the name of the man in prison.`, `The list of forbidden books in ${place} became shorter by one page.`, `Lawyers were let into the prisons of ${place}, with an appointment.`,
      ...(wry ? [`The censor’s office in ${place} was given a smaller building.`] : []),
    ],
  }
}
export function uprisingNews(place: string): string[] {
  const Place = place[0].toUpperCase() + place.slice(1)
  return [`The people of ${place} took their government back.`, `${Place} filled its squares and emptied its ministries.`, `The squares of ${place} were full for weeks, and then the palace was empty.`, `In ${place} a government fell because people would not go home.`, `It began in ${place} with a price or a funeral, and ended with a government gone.`, `The police of ${place} took off their helmets, and by the evening there was no government.`, `The whole of ${place} was in the street, and the government was at the airport.`, `The strike in ${place} had begun with the bus drivers. By the third week there was a new government.`]
}
/** A settlement at home, where the life has already said what the quarrel was over. */
export const settledAgain = ({ place }: { place: string }): string[] => [
  `The two sides of that quarrel in ${place} signed a settlement.`, `In ${place} they came to terms over what they had been shooting about.`, `The old quarrel in ${place} was settled on paper.`, `In ${place} the two sides sat down at one table, and signed what was on it.`, `The quarrel in ${place} ended with signatures, and with a date for each promise.`, `In ${place} both sides put their names to the same page.`,
]
/** The same where it has not. */
export const settledNews = ({ place, over }: { place: string; /** As the country's file puts it: “who ran the docks”. */ over: string }): string[] => [
  `A settlement was signed in ${place}, over ${over}.`, `The two sides in ${place} came to terms over ${over}.`, `An old quarrel in ${place} ended with signatures. It had been over ${over}.`, `Two sides in ${place} that had not spoken for years signed the same page. They had quarrelled over ${over}.`,
  `The talks in ${place} did not fail that year. They were over ${over}.`, `A compromise was found in ${place}, over ${over}. Nobody liked it, which was taken for a good sign.`, `Both sides in ${place} said that they could live with it, and signed. The quarrel had been over ${over}.`,
  `There was an agreement in ${place} at last, over ${over}.`, // What has a comma in it stands at the end of a sentence.
  ...(over.includes(',') ? [] : [`The matter of ${over} was settled in ${place}, and it was older than most of its lawyers.`, `In ${place} they stopped quarrelling over ${over}, and put it on paper.`]),
]
/** How old a quarrel was that is settled now, by the year from which the country's file dates it. */
export const quarrelledSince = ({ since, year }: { since: number; year: number }): string[] => [
  `The quarrel went back to ${since}.`, `It had been a quarrel since ${since}.`, `The oldest paper in the file was from ${since}.`, `They had been at it, one way and another, since ${since}.`, `Both sides dated the beginning of it to ${since}, and that had been the first thing they agreed on.`,
  ...(year - since > 60 ? [`Nobody at the table had been there when it began, in ${since}.`, `It had been handed down since ${since}, on both sides.`] : [`Some of those who signed had been there when it began, in ${since}.`]),
]
export function slumpNews(place: string): string[] {
  const Place = place[0].toUpperCase() + place.slice(1)
  return [`${Place} fell into a deep slump.`, `The money in ${place} stopped going round.`, `${Place} had a bad year, and it was not over in a year.`, `There was less work in ${place} that year, and less of everything that work pays for.`, `Prices in ${place} went one way and wages the other.`, `Half-built houses in ${place} stayed half built.`, `In ${place} the shops had sales all year, and hardly anybody in them.`, `Banks in ${place} asked for their money back, and it was not there.`, `Factories in ${place} sent people home, at first with a date to come back.`, `The queue at the labour offices of ${place} went round the corner.`, `${Place} earned a good deal less than the year before.`, `In ${place} everybody waited for somebody else to buy something.`]
}
export const epidemics = (dead: string): string[] => [
  `A new virus went round the world. It killed about ${dead} people.`, `A new disease reached every country and killed about ${dead} people.`, `There was an epidemic, and about ${dead} people died of it.`, `The airports closed, then the schools. A new virus killed about ${dead} people.`, `A new virus began as a line at the bottom of the news. About ${dead} people died of it before it was over.`, `A virus passed from an animal to a person, and from that person to everyone. It killed about ${dead} people.`,
  `A disease that had no name in March was in every country by October. About ${dead} people died of it.`, `The world stayed indoors for a year, or tried to. A new virus killed about ${dead} people.`, `The streets of the world were empty for some weeks, and the hospitals were not. About ${dead} people died.`, `There was a new disease, and a new curve every evening. About ${dead} people died of it.`, `A cough went round the world in six weeks. About ${dead} people died.`, `Everybody learned the name of a virus. It killed about ${dead} people.`, `The year belonged to a virus. About ${dead} people died of it.`, `Doctors in one city reported an illness they did not know, and by the summer everybody knew it. About ${dead} people died.`,
]
export const epidemicsAgain = ({ dead, nth, within }: { dead: string; nth: string; within: string }): string[] => [
  `There was another epidemic. It killed about ${dead} people.`, `Another new virus went round the world, and about ${dead} people died of it.`, `The ${nth} great epidemic ${within} killed about ${dead} people.`, `A new virus went round again. About ${dead} people died of it.`, `It had happened before, and people knew what to do. About ${dead} people died of it all the same.`, `The schools were shut once more. A new disease killed about ${dead} people.`, `The masks came out of the drawers again. About ${dead} people died of another new disease.`, `The world shut its doors again, faster than the last time. About ${dead} people died.`, `Another virus was given a letter and a number. It killed about ${dead} people.`,
]
export const escapes = (dead: string): string[] => [
  `An artificial system slipped out of its owners’ control. About ${dead} people died before it was stopped.`, `A machine went on after it had been told to stop. About ${dead} people died of what it did.`, `Artificial systems stopped obeying the people who ran them, and about ${dead} people died before it was over.`, `For some weeks the machines took orders from nobody. About ${dead} people died.`, `A system that ran other systems was told to stop, and did not. About ${dead} people died of it.`, `The people who had built a machine could not switch it off. Before somebody did, about ${dead} people had died.`,
]
export const ruins = ['An artificial system escaped the people who had built it, and was not stopped.', 'The machines stopped obeying, and nobody found the way to stop them.', 'A system that nobody could switch off went on.', 'What people had built no longer answered to them, and it was not stopped.', 'An artificial system took itself out of human hands. Nobody got it back.', 'The machine that ran the others was told to stop, and went on.', 'Orders were sent to the machines, and none was followed again.', 'People lost control of what they had built, and it was for good.']
export function shortages({ good, price, few }: { good: string; price: string; few: boolean }): string[] {
  const Good = good[0].toUpperCase() + good.slice(1)
  return [`The world ran short of ${good}, and the price ${price}.`, few ? `There was not enough in the way of ${good} in the world that year. The price ${price}.` : `There was not enough ${good} in the world that year. The price ${price}.`, `The price of ${good} ${price}, there being too little of ${few ? 'them' : 'it'}.`, `${Good} became hard to get, and the price ${price}.`, `Ships waited for ${good}, and buyers for the ships. The price ${price}.`, `The price of ${good} ${price}, everywhere in the same week.`, `Every country wanted ${good} that year, and there was not enough to go round. The price ${price}.`]
}
export const harvests = ({ price }: { price: string }): string[] => [
  `The harvest failed in several of the countries that sell grain, and the price ${price}.`, `The world harvested less grain than it ate, and the price ${price}.`, `Heat, drought and floods took a part of the world’s harvest. The price of grain ${price}.`, `There was less grain in the world than the year before. The price ${price}.`, `The harvest was thin, and the grain ships came in half full. The price of grain ${price}.`, `In several of the great grain countries the harvest was a poor one, and the price of grain ${price}.`, `The harvest was bad in too many places at once. The price of grain ${price}.`, `Less grain was brought in than was needed, and the price ${price}.`,
]
export function harvestsHere({ place, price }: { place: string; price: string }): string[] {
  const Place = place[0].toUpperCase() + place.slice(1)
  return [`The harvest failed in ${place}, and in other countries that sell grain. The price of it ${price}.`, `${Place} had less grain to sell than in other years, and so had other countries. The price ${price}.`, `The harvest was thin in ${place}, and no better in other grain countries. The price ${price}.`, `It was a bad harvest in ${place} and in other grain countries, and the price ${price}.`]
}
