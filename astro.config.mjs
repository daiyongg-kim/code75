import { defineConfig } from 'astro/config'
import react from '@astrojs/react'
import sitemap from '@astrojs/sitemap'

export default defineConfig({
  site: 'https://leetcode.thedailyutils.com',
  trailingSlash: 'always',
  integrations: [react(), sitemap({ filter: (page) => !page.includes('/admin/') })],
})
