// node --experimental-strip-types scripts/atlas-company-profile.ts [--refresh]
// The publisher's Chinese edition publishes the full Global 500 in HTML plus one
// table per industry. Join by global rank and check each publisher company ID.
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { activities, ranking, industries, type Company } from '../src/model/company-profile.ts'

const cache = process.env.ATLAS_CACHE ?? join(tmpdir(), 'doom-atlas')
mkdirSync(cache, { recursive: true })
function table({ file, url }: { file: string; url: string }) {
  const path = join(cache, file + '.html')
  if (!existsSync(path) || process.argv.includes('--refresh')) {
    const body = execFileSync('curl', ['-fsSL', '--retry', '3', '--max-time', '60', url], { encoding: 'utf8' })
    if (!body.includes('<tbody>')) throw Error('Missing company table at ' + url)
    writeFileSync(path, body)
  }
  return readFileSync(path, 'utf8').split('<tbody>')[1].split('</tbody>')[0]
}

const iso: Record<string, string> = {
  美国: 'USA',
  中国: 'CHN',
  日本: 'JPN',
  德国: 'DEU',
  法国: 'FRA',
  英国: 'GBR',
  加拿大: 'CAN',
  韩国: 'KOR',
  瑞士: 'CHE',
  印度: 'IND',
  荷兰: 'NLD',
  西班牙: 'ESP',
  俄罗斯: 'RUS',
  巴西: 'BRA',
  意大利: 'ITA',
  澳大利亚: 'AUS',
  墨西哥: 'MEX',
  新加坡: 'SGP',
  爱尔兰: 'IRL',
  丹麦: 'DNK',
  印度尼西亚: 'IDN',
  沙特阿拉伯: 'SAU',
  挪威: 'NOR',
  泰国: 'THA',
  捷克: 'CZE',
  波兰: 'POL',
  土耳其: 'TUR',
  马来西亚: 'MYS',
  卢森堡: 'LUX',
  比利时: 'BEL',
  瑞典: 'SWE',
  葡萄牙: 'PRT',
  卡塔尔: 'QAT',
  奥地利: 'AUT',
  阿拉伯联合酋长国: 'ARE',
}
// Fortune's 2026 editorial breakdown (content_475300.htm) counts 116 firms
// in mainland China and Hong Kong, and six headquartered in Taiwan.
const taiwan = new Set([
  'HON HAI PRECISION INDUSTRY',
  'TAIWAN SEMICONDUCTOR MANUFACTURING',
  'WISTRON',
  'QUANTA COMPUTER',
  'WT MICROELECTRONICS',
  'PEGATRON',
])

const names =
  "U.S. D.R. C&D S.F. InBev L'Oréal BHP HCA SNCF ANZ INGKA MAPFRE SK Hynix NVIDIA CATL ING KLM UPS ORLEN REWE AEON ITG CVS JPMorgan BMW BP BNP CITIC HSBC AT&T BYD AXA NTT UFJ SAIC RTX SK JBS PTT BPCE UBS EP FAW ING BASF VTB XMXYG COSCO LG TD SYNNEX TJX ITG PDD HBIS ACS HDFC HP TIAA HD POSCO GE GP ZF GSK SAP KB CBRE KDDI DZ AIA CRRC US CDP QNB WT CRH DSV BAE ASML CK SLB ABB CHS CFE ICICI KLM OMV PNC DHL COFCO IBM MS&AD BNY ANZ X5 REWE E.ON JD.com UnitedHealth McKesson TotalEnergies StoneX PowerChina PepsiCo FedEx MetLife ConocoPhillips ArcelorMittal AbbVie AstraZeneca SoftBank UniCredit NatWest PayPal of de and do".split(
    ' ',
  )
const casing = new Map(names.map((name) => [name.toUpperCase(), name]))
function formatName({ source }: { source: string }) {
  const label = source
    .split('（')
    .at(-1)!
    .split('</a>')[0]
    .trim()
    .replace(/[)）]$/, '')
    .replaceAll('&amp;', '&')
  return label.replace(/[\p{Lu}0-9.&']+/gu, (token) => casing.get(token) ?? token[0] + token.slice(1).toLowerCase())
}
function millions({ raw }: { raw: string }) {
  if (!/^-?[\d,]+(\.\d+)?$/.test(raw)) throw Error('Invalid dollar amount ' + raw)
  return Number(raw.replaceAll(',', ''))
}

const index = table({ file: 'firm-global-industries', url: industries })
const sectors = new Map<number, { id: number; industry: number }>()
for (const [, page, num] of index.matchAll(/href="(content_(\d+).htm)"/g)) {
  const industry = Number(num)
  if (!activities[industry]) throw Error('Unknown activity ' + page)
  const rows = table({ file: 'industry-' + num, url: new URL(page, industries).href })
  for (const [, r, company] of rows.matchAll(/<td class="f500c1">(\d+)<\/td>.*?global500\/(\d+)\/2026/g)) {
    const rank = Number(r)
    if (sectors.has(rank)) throw Error('Repeated rank ' + r)
    sectors.set(rank, { id: Number(company), industry })
  }
}
const firms: Record<string, Company[]> = {}
const all = table({ file: 'firm-global-2026', url: ranking })
let count = 0
for (const [, row] of all.matchAll(/<tr>(.*?)<\/tr>/gs)) {
  const [r, source, income, net, country] = Array.from(row.matchAll(/<td>(.*?)<\/td>/gs), (m) => m[1])
  const rank = Number(r)
  const name = formatName({ source })
  const sector = sectors.get(rank)
  if (rank !== ++count || !sector || !source.includes('/global500/' + sector.id + '/2026') || !name || !iso[country])
    throw Error('Unmatched company ' + r + ' ' + name)
  const code = iso[country] === 'CHN' && taiwan.has(name.toUpperCase()) ? 'TWN' : iso[country]
  const group = (firms[code] ??= [])
  group.push([rank, name, sector.industry, millions({ raw: income }), net === '-' ? null : millions({ raw: net })])
}
if (count !== 500 || sectors.size !== 500 || firms.TWN.length !== 6 || firms.CHN.length !== 116)
  throw Error('Incomplete Fortune Global 500')
writeFileSync('src/data/atlas/company-profile.json', JSON.stringify(firms) + '\n')
console.log(count, 'companies across', Object.keys(firms).length, 'economies')
