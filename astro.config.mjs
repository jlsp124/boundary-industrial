import { defineConfig } from 'astro/config'

export default defineConfig({
  site: 'https://jlsp124.github.io',
  base: '/boundary-industrial/',
  trailingSlash: 'always',
  output: 'static',
  vite: {
    server: { watch: { ignored: ['**/.local/**', '**/.taste-skill/**'] } },
    build: {
      rolldownOptions: {
        output: {
          // Keep the revision-stable rendering code cacheable independently of the controls.
          codeSplitting: {
            groups: [
              { name: 'geometry', test: /three[\\/]build[\\/]three\.core\.js$/, priority:2 },
              { name: 'renderer', test: /three[\\/]build[\\/]three\.module\.js$/, priority:1 },
            ],
          },
        },
      },
    },
  },
  devToolbar: { enabled: false },
})
