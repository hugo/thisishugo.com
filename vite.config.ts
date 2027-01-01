import {DevToolsVite} from '@effect/ui-devtools/node'
import tailwindcss from '@tailwindcss/vite'
import {plugin as htmlServer} from 'effect/ui/html/HtmlServerVite'
import {defineConfig} from 'vite'

export default defineConfig({
  server: {allowedHosts: ['.local']},
  plugins: [
    tailwindcss(),
    htmlServer({entry: '/src/server/entry.ts', serverOutDir: 'dist/server'}),
    DevToolsVite.plugin(),
  ],
  optimizeDeps: {include: ['@effect/ui-devtools']},
  build: {target: 'es2025', outDir: 'dist/client'},
})
