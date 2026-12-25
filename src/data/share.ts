import type { sections } from '../model/site-navigation.ts'

/** The size every network accepts for a large card, in pixels. */
export const pictureSize = { width: 1200, height: 630 }

const site = {
  path: '/share/site.png',
  alt: 'Doom Analysis: World, Industries and Futures, beside a globe coloured by how a woman of the low or middle class lives in each country today, from great to unlivable.',
}

/**
 * The picture shown beside a shared link: one per section, and one for the home page and any page outside the
 * sections. `npm run pictures` draws the files. Each alt text says what its picture shows.
 */
export const pictures: Record<(typeof sections)[number]['key'] | 'site', { path: string; alt: string }> = {
  site,
  world: {
    path: '/share/world.png',
    alt: 'World map shaded by GDP in 2025, in current US dollars, from the World Bank. The United States and China are darkest.',
  },
  industries: {
    path: '/share/industries.png',
    alt: 'Line drawings of two supply chains: iron ore to coiled steel sheet, and pure silicon to an AI server.',
  },
  futures: {
    path: '/share/futures.png',
    alt: 'Two globes coloured by how a woman of the low or middle class lives in each country: today, and in 2100 as most often over 500 simulated futures.',
  },
  century: {
    path: '/share/century.png',
    alt: 'Two globes coloured by the life score of each country, from great to harsh: in 2025, and in 2100 in the middle of all simulated futures.',
  },
}
