import { defineConfig } from 'astro/config'
import react from '@astrojs/react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  site: 'https://doomanalysis.com',
  integrations: [react()],
  vite: {
    // A build during local preview must not replace the development JSX runtime.
    cacheDir: process.argv.includes('build') ? 'node_modules/.vite-build' : 'node_modules/.vite-dev',
    plugins: [tailwindcss()],
    optimizeDeps: { include: ['d3-geo', 'topojson-client'] },
  },
  output: 'static',
})
