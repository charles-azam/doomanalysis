import type { Dossier } from '../../model/century/dossier.ts'

/** Every country file present when the site is built, by name. A new file adds its page, its row and its place on the map. */
const files = import.meta.glob<Dossier>('./countries/*.json', { eager: true, import: 'default' })
export const dossiers: Dossier[] = Object.values(files).sort((a, b) => a.name.localeCompare(b.name))
