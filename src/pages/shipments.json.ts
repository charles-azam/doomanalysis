import { load, trade } from '../atlas/data.ts'
export const GET = () =>
  Response.json({
    source: 'CEPII BACI HS22, Gaulier and Zignago (2010), provisional 2024 extract',
    url: trade.url,
    license: trade.licenseUrl,
    flows: ['exporter', 'importer', 'metric tonnes or null'],
    ...load<Record<string, unknown>>('shipments'),
  })
