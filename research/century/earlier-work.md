# Earlier work

What existed before the century engine, so that the project claims nothing it should not. Written on 23 December 2026.
Every link was opened on that day. Where a publisher refused an automated reader, the link goes to the Crossref record or another public copy.
Work that could not be opened is listed at the end and is not described from memory.

## What the project must not claim

- **Drawing civil wars country by country and year by year to 2100.** Hegre and others did it in 2016, with rates fitted on 1960–2013 and 9,000 runs for each scenario.
- **Joining people, economy, energy, climate, government and internal war for almost every country.** International Futures does it for 186 countries.
- **Running such a model through the past to test it.** International Futures ran freely from 1960 to 2010 and compared its internal wars with the record.
- **The inputs of the conflict rate.** Past conflict, neighbours, growth, young adults, infant deaths and a middle level of democracy are in the International Futures equation and in the Political Instability Task Force's work.
- **Keeping every other random draw in place when one event is removed.** Two papers from disease modelling, of 2024 and 2026, describe it. The second one keys each draw to its event by a hash, as this engine does.
- **A history of this century told from its end.** Wells did it in 1933. Wagar, Hon, and Oreskes and Conway did it later.
- **A generated world whose history can be read.** Dwarf Fortress does it.

## Models of the world

| Work | What it does | How it differs |
|---|---|---|
| [International Futures](https://korbel.du.edu/wp-content/uploads/2026/06/BHughes2015_InternationalFutures_Futures_0-1.pdf), Pardee Institute | One model of population, economy, education, health, energy, farming, infrastructure, environment and government for 186 countries, [year by year to 2100](https://pardeewiki.du.edu//index.php?title=Introduction_to_IFs). It gives each country [a probability of internal war](https://pardeewiki.du.edu//index.php?title=Governance), and measures threat between states. | The closest work. The pages we read describe war as a level or a probability. We saw no passage where a dated war is drawn and then told. |
| [World3](https://en.wikipedia.org/wiki/World3) | The model behind The Limits to Growth (1972): people, industry, food, resources and pollution, for the world as a whole. | No countries, no politics, no chance. |
| World3 checked and refitted: [Herrington, 2020](https://api.crossref.org/works/10.1111/jiec.13084), [Nebel and others, 2023](https://api.crossref.org/works/10.1111/jiec.13442) | The first compares four of its scenarios with later data. The second refits it to the data and still finds overshoot and decline. | Both test one world curve against another. Neither scores countries. |
| [Earth4All](https://earth4all.life/the-science/) | A successor of World3, built to compare policies on poverty, inequality, women's rights, food and energy. | It asks which policies work. This project asks what could happen. |
| [Shared Socioeconomic Pathways](https://en.wikipedia.org/wiki/Shared_Socioeconomic_Pathways) | Five storylines to 2100, with population, cities and income for each country. Climate research uses them as common inputs. | Five smooth paths with no probabilities, and no wars or coups as events. |
| [GCAM](https://jgcri.github.io/gcam-doc/overview.html) and [MESSAGEix](https://docs.messageix.org/en/latest/) | Assessment models of energy, land, water, economy and climate. GCAM's current release has 32 energy regions, more than 300 land regions and 233 river basins. | Far more detail on energy and land than this engine. No politics. |
| [Rennert and others, 2022](https://www.nature.com/articles/s41586-022-05224-9), with [open code](https://github.com/rffscghg/MimiRFFSPs.jl) | 10,000 draws of population and income for 184 countries, with world emissions, to 2300. It uses statistics and expert surveys to price a tonne of carbon dioxide. | The same idea of many drawn futures by country. It draws quantities. It does not draw events. |
| [Sandia's security model, 2010](https://www.osti.gov/biblio/1088093) | A prototype for 229 countries and territories and 30 sectors, from 1960 to 2060, with trade, migration and the spread of conflict. | Its authors say it was not fully tested when the project ended. |
| [Sentient World Simulation](https://www.theregister.com/offbeat/2007/06/23/sentient-world-war-games-on-the-grandest-scale/1264804) | A plan reported in 2007: a copy of the world for the US Department of Defense, fed with current news, to try out operations on. | Made for planners, about the present. We found no published score. |
| [EUROMOD](https://www.iser.essex.ac.uk/research/projects/euromod-extension-to-indirect-taxation) | Works out what a change in taxes or benefits does to households in European countries. The page opened describes its extension to sales taxes. | It answers a narrow question on real households. It has no future years and no events. |

## Forecasts and models of conflict

| Work | What it does | How it differs |
|---|---|---|
| [Hegre and others, 2013](https://www.prio.org/publications/5152) | Fits moves between peace, minor and major conflict on 1970–2009, then simulates every country to 2050 on given projections of population and education. | The direct ancestor of the conflict part of this engine. There, war does not act back on the economy or the population. |
| [Hegre and others, 2016](https://iopscience.iop.org/article/10.1088/1748-9326/11/5/054002) | The same method to 2100 along the five Shared Socioeconomic Pathways. Each year's draw changes the next year's risk. | Conflict only, on fixed paths of income and schooling. No coups, no wars between states, no named sides. |
| [Hegre, Nygård and Landsverk, 2021](https://www.prio.org/publications/12592) | Scores the forecasts made in 2011 on the years 2010–2018. | A test on years that had not happened yet. This project has none. |
| [ViEWS](https://viewsforecasting.org/) | Publishes a new forecast of armed conflict every month, up to 36 months ahead. | Short range and public, so it is scored all the time. It says nothing about 2060. |
| [Political Instability Task Force](https://en.wikipedia.org/wiki/Political_Instability_Task_Force); its [model of 2010](https://api.crossref.org/works/10.1111/j.1540-5907.2009.00426.x) | Finds the countries at risk of civil war or a fall of democracy two years ahead, with few inputs and over 80% correct. | A warning list. It does not simulate what follows. |
| [Epstein's civil violence model](https://www.brookings.edu/articles/modeling-civil-violence-an-agent-based-computational-approach/); its [NetLogo version](https://ccl.northwestern.edu/netlogo/models/Rebellion) | People with grievances and police move on a grid. Revolts come in bursts. | It explains a mechanism in an invented place. It is not fitted to countries. |
| [StateSim](https://opus.lib.uts.edu.au/bitstream/10453/147712/2/CMOT%20StateSim%2020%20Years%20v01.pdf) | Twenty years of models of one country at a time, where factions, leaders and institutions are software agents. Users rerun them with other choices. | Richer actors than here, for one country and a short time. |
| [WarAgent, 2023](https://arxiv.org/abs/2311.17227) | Language models play the states of the two World Wars and of ancient China. The authors change the event that starts the war and run it again. | The model may already know how the war ended, a problem the paper tests for. In this engine no language model takes part in a run. Claude wrote the country files and the judgements before the runs. |
| [Escalation risks, 2024](https://arxiv.org/abs/2401.03408) and [Strategic actors, 2026](https://arxiv.org/abs/2603.02128) | The first finds that language models escalate in war games, sometimes to nuclear weapons. The second compares six models with people in four crises. | Both study how the models behave. They do not forecast. |
| [Project Sid, 2024](https://arxiv.org/abs/2411.00114) | Up to about 1,000 language-model agents build a small society inside Minecraft. | An invented society, with no country and no data. |

## Taking one event out

| Work | What it does | How it differs |
|---|---|---|
| [Klein and others, 2024](https://arxiv.org/abs/2409.02086) | Gives each decision in a disease model its own stream of random numbers, so that two runs differ only by the change under study. | The same principle, on epidemics. |
| [Buffalo, Pearson and Klein, 2026](https://arxiv.org/abs/2603.11084) | Shows that a shared starting seed is not enough, and ties each draw to its event with a hash. | The same device as `src/model/century/draws.ts`. Cite it. |
| [FLARE, 2026](https://arxiv.org/abs/2611.31499) | Replays any moment of a simulated forest fire with another action and the same chance events. | The same replay, on fires, to train software. |

## Scenarios written by people

| Work | What it does | How it differs |
|---|---|---|
| [Global Trends 2040](https://archive.dni.gov/index.php/gt2040-home), US National Intelligence Council | Studies the main trends, then writes five scenarios for 2040. A new edition came every four years from 1997. | Written by analysts, with no probabilities on the scenarios and no way to rerun them. |
| [Shell scenarios](https://en.wikipedia.org/wiki/Scenario_planning) | Contrasting stories that a company uses to test its plans. Shell's own page opened without its text, so the link goes to the method. | A tool for discussion. It is not scored. |
| [Institute for the Future](https://www.iftf.org/about-iftf/what-we-do/) | Workshops, maps, games and custom forecasts for organisations. | Made with and for a client. |
| [AI 2027](https://ai-2027.com/) | A dated story of the next years of AI, with notes, supporting forecasts and two endings. | A story with notes and numbers behind it already exists. This one covers a few years and one subject, and its authors chose what happens. |
| [Future Timeline](https://www.futuretimeline.net/) | A website of predictions, decade by decade through this century and beyond, with references. | One hand-written future. Nothing follows from what came before. |

## Histories of the future, in books and on screen

| Work | What it does | How it differs |
|---|---|---|
| [H. G. Wells, The Shape of Things to Come](https://en.wikipedia.org/wiki/The_Shape_of_Things_to_Come), 1933 | A history book that runs to 2106. | One author, one future. |
| [Olaf Stapledon, Last and First Men](https://en.wikipedia.org/wiki/Last_and_First_Men), 1930 | Two billion years and eighteen human species, told by the last one. | A scale no simulation here attempts. |
| [John Brunner, Stand on Zanzibar](https://en.wikipedia.org/wiki/Stand_on_Zanzibar), 1968 | A crowded 2010, seen through many lives. | A novel about people. This project has countries and organisations. |
| [John Hackett, The Third World War](https://en.wikipedia.org/wiki/The_Third_World_War:_August_1985), 1978 | A war of 1985, told afterwards as history by a general. | The closest in voice. It covers one war. |
| [W. Warren Wagar, A Short History of the Future](https://press.uchicago.edu/ucp/books/book/chicago/S/bo3642836.html) | A historian of the far future tells the 1990s to the start of the 23rd century. | The closest in form. Fiction informed by scholarship, with one outcome. |
| [Max Brooks, World War Z](https://en.wikipedia.org/wiki/World_War_Z), 2006 | Survivors around the world are interviewed after a catastrophe. | Voices of witnesses. The century book has only a historian. |
| [Oreskes and Conway, The Collapse of Western Civilization](https://cup.columbia.edu/book/the-collapse-of-western-civilization/9780231169547/), 2014, from [an essay of 2013](https://api.crossref.org/works/10.1162/DAED_a_00184) | A historian writing in 2393 explains why the West ignored its climate science. | An argument by two historians of science. The future serves the argument. |
| [Adrian Hon, A History of the Future in 100 Objects](https://longnow.org/talks/02014-hon/) | A historian in 2084 tells the century through its objects. | A hundred separate inventions. No common account links them. |
| [Earth 2100](https://en.wikipedia.org/wiki/Earth_2100), ABC, 2009 | A television film that follows one woman's life through a worst case to 2100. | One life in one scripted future. "Your life" here takes the reader's country and birth year. |

## Tools, games and generated histories

| Work | What it does | How it differs |
|---|---|---|
| [Our World in Data explorers](https://ourworldindata.org/explorers) | Charts of the past, and some projections, for each country. | Data without a simulation. This project reads several series from it. |
| [En-ROADS](https://www.climateinteractive.org/en-roads/) | Move a climate or energy policy and see warming change at once. In 24 languages, used by over 1.6 million people. | The user sets policies for the world. It has no countries at war and no story. |
| [World3 in the browser](https://insightmaker.com/insight/2pCL5ePy8wWgr4SN8BQ4DD/The-World3-Model-A-Detailed-World-Forecaster) | The 1972 model with sliders. | Curves only. |
| [Dwarf Fortress, Legends](https://dwarffortresswiki.org/index.php/Legends) | Generates a world with its wars, peoples and persons, and lets the player read all of it. | The closest generated history. Its world is invented and has nothing to be checked against. |
| [Caves of Qud](https://freeholdgames.com/papers/Generation_of_mythic_biographies_in_Cavesofqud.pdf) | Generates the lives of ancient rulers. It makes the events first and finds reasons for them afterwards. | The opposite order. Here a cause must be in the record before its effect. |
| [Felt, a story sifter](https://mkremins.github.io/publications/Felt_SimpleStorySifter.pdf) | Searches the long record of a simulated world for the few events worth telling. | The same problem as choosing what enters the book. |
| Paradox games: [Crusader Kings III](https://en.wikipedia.org/wiki/Crusader_Kings_III), [Victoria 3](https://en.wikipedia.org/wiki/Victoria_3) | Real countries of the past, run by the player and the computer. Victoria 3 covers over 100 countries from 1836 to 1936, with interest groups. | Tuned to be good to play. They do not claim the odds are right. |
| [Geo-Political Simulator](https://en.wikipedia.org/wiki/Geo-Political_Simulator), 2008, and its sequels | The player governs a real country of today. | The player decides what one country does. Here nobody plays. |
| [Fate of the World](https://en.wikipedia.org/wiki/Fate_of_the_World), 2011 | Climate policy for twelve regions, five years a turn, with a climate model by an Oxford physicist. | Regions and policies, no countries. |
| [AI Dungeon](https://en.wikipedia.org/wiki/AI_Dungeon) | A language model invents the story as the player types. | No model of the world behind the text. In the century book the record comes first and the words must match it. |
| [The Longest Journey](https://en.wikipedia.org/wiki/The_Longest_Journey) | An adventure game with a written story. | It generates no history, so it is not a precedent. |

## What seems to be new here

Seven web searches gave results. They are listed below. They were in English and too few to prove that something does not exist. Within them:

- We found no earlier work that tells one run of a simulation of real countries as a history of this century, with footnotes that lead both to the causes inside the run and to today's sources.
- We found no earlier work that lets a reader take one event out of a simulated century of real countries and read the same century without it. The method is known, and researchers rerun crises with other starts.
- We found no earlier work that, in a single run for all countries, draws civil wars, coups and wars between states and also keeps the accounts of people, energy, carbon and money. International Futures comes closest. Ask its authors before saying this in public.

Everything else that looks new was not searched for. This includes the 3,000 real organisations in the country files, a reader's own life through the same future, and the test on 1980, 1990 and 2000 against simple forecasts. The project should not call them new.

### Searches that gave results

1. International Futures Pardee forecasting system 186 countries model long-term open source conflict replicates history
2. simulation model of all countries to 2100 combining civil war onset, interstate war, coups, economy, demography, climate, stochastic events individual countries
3. future history of the 21st century written from 2100 generated from simulation, footnotes, interactive website counterfactual remove an event
4. Hegre "Predicting Armed Conflict" 2010–2050 and long-range conflict forecasts to 2100 validation out-of-sample simulation
5. computer simulation generates "future history" book of the world countries wars prose narrative procedurally generated 21st century real countries
6. counterfactual replay remove single event simulation same random draws world model countries wars long-run "common random numbers" political science
7. LLM agents simulate all nations geopolitics future decades world simulation countries paper

### Searches still to run

The search tool reached its limit and refused these subjects: tests of joined world models on the past, telling stories from simulated records, the GLOBUS model, a reader's life by birth year and country, and generated history books with sources.
Run them before any public claim of novelty.

## What others do better

- **Testing on the real future.** Hegre and others made their forecasts in 2011, and they were later scored on 2010–2018. ViEWS is scored every month. Our tests restart in the past, and the engine was changed after its first scores were seen ([replay.md](replay.md)).
- **Early warning.** For the next three years, use ViEWS. It works by the month and its team does nothing else.
- **Depth of the accounts.** International Futures holds more than 3,000 data series and models schooling, infrastructure, public budgets and fifteen causes of death or groups of them. This engine has a few equations for each country.
- **Energy, land and water.** GCAM and MESSAGEix balance supply and demand by region and fuel. Here energy is a budget and a pace of change.
- **Income and population over a long time.** Rennert and others combine statistics with expert surveys, and extend the method of the United Nations for population. In the replay of 23 December 2026, this engine started in 1980 did worse on income than the guess that nothing changes.
- **Democracy.** In the same replays, from 1980, 1990 and 2000, "nothing changes" had the smaller typical miss for the democracy score.
- **Bargaining inside a crisis.** StateSim and WarAgent have actors that answer each other. Here most of what happens is drawn from rates.
- **Policy questions.** En-ROADS and the assessment models show what a carbon price does. This project cannot say what a policy would change.
- **Peer review.** The models above are published, and other teams have used or criticised them. This one has been read only by its own judges.
- **Characters.** Brunner, Brooks and Dwarf Fortress follow persons. The book here names no future person, by rule.
- **Something to do.** Games give the player decisions. Here a reader can only take out an event or change the future.

## Not opened

These belong in the list, but their pages could not be read. Nothing above rests on them.

- PREVIEW, the early warning tool of the German foreign ministry. The tool asks for a login and the ministry's page refuses automated readers. The project has no description of it yet.
- The IIASA page and database of the Shared Socioeconomic Pathways. The site refuses automated readers.
- The main EUROMOD site. It was out of service.
- James Ryan's thesis, Curating Simulated Storyworlds, which the Felt paper builds on.
- GLOBUS, a world model of the 1980s by Stuart Bremer and others. No page was found at the addresses tried. It may be an important precedent.
