import { defineConfig } from 'astro/config'
import react from '@astrojs/react'
import tailwindcss from '@tailwindcss/vite'
import { pageHeads } from './src/integrations/page-heads.ts'

const site = 'https://doomanalysis.com'

export default defineConfig({
  site: site,
  integrations: [react(), pageHeads({ site: site })],
  vite: {
    plugins: [tailwindcss()],
    // Copies of the repository, downloads and research files are never part of a page.
    server: { watch: { ignored: ['**/.claude/**', '**/research/**', '**/public/deep/**', '**/src/data/century/countries/**', '**/src/data/century/telling/**'] } },
  },
  output: 'static',
})
