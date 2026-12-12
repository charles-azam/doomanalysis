import { networks } from '../atlas/chains-data.ts'
import { trade } from '../atlas/data.ts'

export const GET = () => Response.json({
  source: trade.source + ' · Gaulier and Zignago (2010) · 2024 provisional',
  url: trade.url,
  license: trade.licenseUrl,
  columns: ['exporter', 'importer', 'current US dollars at export prices'],
  ...networks,
})
