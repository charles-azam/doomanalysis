import test from 'node:test'
import assert from 'node:assert/strict'
import { leadOf, readAlliances, readBorders, readDeathCauses, readDisputes, readEradications, readTechnologies, readTippingElements, readTradePartners } from '../src/model/catalogue.ts'
import { countryCode } from '../src/data/places.ts'

const source = { article: 'Mock', revision: 1, date: '2026-12-01' }
const iso3Of = (name: string): string | null => countryCode({ name: name })

test('catalogue readers: every row of the lists, quoted word for word', () => {
  // The opening of an article: the defining paragraph, not the caption or the hatnote before it.
  const article = ['For the film, see Fusion (film).', 'A tokamak in 2019, seen from above, with its magnets exposed to the camera.', 'Fusion power is a proposed form of power generation that would generate electricity by using heat from nuclear fusion reactions. A second sentence follows here.', '== History =='].join('\n')
  assert.equal(leadOf({ text: article, title: 'Fusion power', length: 60 }), 'Fusion power is a proposed form of power generation that would generate electricity by using heat from nuclear fusion reactions.')

  const technologies = readTechnologies({
    text: ['== Energy ==', 'Emerging technology | Status | Potential applications | Related articles', 'Fusion power | Research | Electricity | Tokamak', '== Medicine ==', 'Emerging technology | Status | Potential applications | Related articles', 'Gene therapy | Trials | Cures | Genetics', 'A sentence after the table.'].join('\n'),
    source: source,
  })
  assert.deepEqual(technologies.map((technology) => [technology.name, technology.field]), [['Fusion power', 'Energy'], ['Gene therapy', 'Medicine']])
  assert.equal(technologies[1].quote.text, 'Gene therapy | Trials | Cures | Genetics')

  // Causes of death: a group whose parts add up to it gives way to them, unless they all repeat its name; injuries are left out.
  const deaths = readDeathCauses({
    text: [
      'Category | Cause | Percent | Percent',
      'Communicable | Enteric infections | 3 | 3',
      'Communicable | Respiratory infections and tuberculosis | 3 | 3',
      'Communicable | Neglected tropical diseases and malaria | 1 | 1',
      'Cause | Rate | % total | % change 2007–2017',
      'All causes | 737.7 | 100 | 1',
      'I. Communicable diseases | 61.0 | 8 | -2',
      'Enteric infections | 30.0 | 4 | -2',
      'Diarrheal diseases | 20.0 | 3 | -2',
      'Typhoid fever | 10.0 | 1 | -3',
      'Respiratory infections and tuberculosis | 23.0 | 3 | -2',
      'Tuberculosis | 15.0 | 2 | -2',
      'Drug-susceptible tuberculosis | 12.0 | 2 | -2',
      'Multidrug-resistant tuberculosis | 3.0 | 0.4 | -1',
      'Lower respiratory infections | 8.0 | 1 | -1',
      'Neglected tropical diseases and malaria | 8.0 | 1 | -3',
      'Malaria | 8.0 | 1 | -3',
      '(Malaria in children) | 6.0 | 1 | -3',
      'III. Injuries | 60.0 | 8 | 2',
      'Road injuries | 60.0 | 8 | 2',
    ].join('\n'),
    source: source,
    skip: /^III\. /,
  })
  assert.deepEqual(
    deaths.causes.map((cause) => cause.name),
    ['Diarrheal diseases', 'Typhoid fever', 'Tuberculosis', 'Lower respiratory infections', 'Malaria'],
  )

  const eradications = readEradications({
    text: ['== Global eradication underway ==', '=== Polio ===', 'Polio is targeted by the Global Polio Eradication Initiative, which has cut cases by more than 99 percent since 1988.', '=== Others ===', 'Some other diseases are listed here without any detail about them at all.', '== Eradicated diseases ==', '=== Smallpox ===', 'Smallpox was declared eradicated in 1980 after a long campaign of vaccination worldwide.'].join('\n'),
    source: source,
  })
  assert.deepEqual(eradications.map((entry) => entry.name), ['Polio'])

  const disputes = readDisputes({
    text: ['Territory | Claimants | Notes', 'Kashmir | India Pakistan China | Divided', 'Hans Island | Canada | Settled in 2022', '=== Ongoing disputes involving other states with limited international recognition ===', 'Territory | Claimants | Notes', 'Kosovo | Serbia Kosovo | Disputed'].join('\n'),
    source: source,
    iso3Of: iso3Of,
  })
  assert.deepEqual(disputes.map((dispute) => dispute.claimants), [['IND', 'PAK', 'CHN']])

  const header = 'Country | Total | Neighbours'
  const borders = readBorders({ text: [header, 'France, Metropolitan | 2,751 km | Belgium: 556 km (345 mi) Spain (incl. Andorra): 623 km', 'France | 3,956 km | Brazil: 730 km'].join('\n'), source: source, header: header, iso3Of: iso3Of })
  assert.deepEqual(borders, [{ iso3: 'FRA', neighbours: [{ iso3: 'BEL', km: 556 }, { iso3: 'ESP', km: 623 }], quote: { source: source, text: 'France, Metropolitan | 2,751 km | Belgium: 556 km (345 mi) Spain (incl. Andorra): 623 km', header: header } }])

  const trade = readTradePartners({ text: ['Country | Leading export market | Leading import source', 'Norway | European Union | China', 'Chad | China'].join('\n'), source: source, iso3Of: iso3Of, union: ['DEU', 'FRA'] })
  assert.deepEqual(trade.map((entry) => [entry.iso3, entry.exportTo, entry.importFrom]), [['NOR', ['DEU', 'FRA'], ['CHN']], ['TCD', ['CHN'], ['CHN']]])

  // Members as the list writes them, flags dropped: a bracketed span that ends marks a member who left.
  const alliances = readAlliances({
    text: ['Years | Name | Members', '1949 | NATO | List Albania (since 2009) Canada Greece (1974–1980) France', '1955–1991 | Warsaw Pact | Soviet Union Poland', '1992 | CSTO | List Azerbaijan (1993-1999) Armenia Belarus (1993) Russia Uzbekistan (1992-1999; 2006–2012)'].join('\n'),
    source: source,
    iso3Of: iso3Of,
  })
  assert.deepEqual(alliances.map((alliance) => [alliance.name, alliance.members]), [['NATO', ['ALB', 'CAN', 'FRA']], ['CSTO', ['ARM', 'BLR', 'RUS']]])

  const tipping = readTippingElements({
    text: ['Proposed climate tipping element (and tipping point) | Threshold ( °C) | Timescale (years) | Maximum Impact ( °C)', 'Estimated | Minimum | Maximum | Estimated | Minimum | Maximum | Global | Regional', 'Greenland Ice Sheet (collapse) | 1.5 | 0.8 | 3.0 | 10,000 | 1,000 | 15,000 | 0.13 | 0.5–3.0'].join('\n'),
    source: source,
  })
  assert.deepEqual(tipping.map((element) => [element.name, element.threshold, element.low, element.high]), [['Greenland Ice Sheet (collapse)', 1.5, 0.8, 3]])
})
