import { defineConfig } from 'astro/config'

export default defineConfig({
  site: 'https://jlsp124.github.io',
  base: '/boundary-industrial/',
  trailingSlash: 'always',
  output: 'static',
  devToolbar: { enabled: false },
})
