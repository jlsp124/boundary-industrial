import { defineConfig } from 'astro/config'

export default defineConfig({
  site: 'https://jlsp124.github.io',
  base: '/boundary-industrial/',
  trailingSlash: 'always',
  output: 'static',
  vite: { server: { watch: { ignored: ['**/.local/**'] } } },
  devToolbar: { enabled: false },
})
