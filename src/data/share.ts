/** The size every network accepts for a large card, in pixels. */
export const pictureSize = { width: 1200, height: 630 }

/**
 * The pictures shown beside a shared link. `npm run pictures` draws the files. Each alt text says what its picture
 * shows.
 */
export const pictures = {
  site: { path: '/share/site.png', alt: 'A hundred squares for 10,000 simulated futures, coloured by how the average person lives in 2100: good or great, fair, hard or harsh, or the end.' },
  century: {
    path: '/share/century.png',
    alt: 'Two globes coloured by the life score of each country, from great to harsh: at the end of 2026, and in 2100 in the middle of all simulated futures.',
  },
  world: {
    path: '/share/world.png',
    alt: 'World map shaded by GDP in 2025, in current US dollars, from the World Bank. The United States and China are darkest.',
  },
  industries: {
    path: '/share/industries.png',
    alt: 'Line drawings of two supply chains: iron ore to coiled steel sheet, and pure silicon to an AI server.',
  },
}
export const pictureOf = ({ path }: { path: string }): { path: string; alt: string } => {
  const [first] = path.split('/').filter((part) => part !== '')
  if (first === 'century' || first === 'countries') return pictures.century
  if (first === 'industries' || first === 'technologies') return pictures.industries
  return first === undefined || first === 'method' || first === '404' ? pictures.site : pictures.world
}
