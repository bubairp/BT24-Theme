/**
 * One Vite config for the UI kit examples (ui-kit/pages) and every site (sites/<site>/pages).
 *   npm run dev     → http://localhost:5173  (index.html links to everything)
 *   npm run build   → dist/  (dist/ui-kit, dist/sites/hr …) and the kit → dist/kit
 * Every .html under ui-kit/pages and sites/*\/pages is a page automatically.
 */
import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'
import handlebars from 'vite-plugin-handlebars'
import { resolve, relative } from 'node:path'
import { globSync, readdirSync, existsSync } from 'node:fs'
import { helpers, registerPartials } from './src/build/handlebars.js'
import hbsSource from './src/build/hbs-source.js'

const root = import.meta.dirname

/** Partial folders: the UI kit's components, patterns and layouts, the example pages' helpers, and each site's own partials. */
const partialFolders = () => [
  { dir: resolve(root, 'ui-kit/components'), prefix: 'components/' },
  { dir: resolve(root, 'ui-kit/patterns'), prefix: 'patterns/' },
  { dir: resolve(root, 'ui-kit/layouts'), prefix: 'layouts/' },
  { dir: resolve(root, 'ui-kit/_docs/partials') },
  ...(existsSync(resolve(root, 'sites')) ? readdirSync(resolve(root, 'sites')) : [])
    .filter((s) => existsSync(resolve(root, 'sites', s, 'partials')))
    .map((s) => ({ dir: resolve(root, 'sites', s, 'partials'), prefix: `${s}/` })),
]

/** Registers the partials and reloads the page when one changes. */
function partials() {
  registerPartials(partialFolders())
  return {
    name: 'bt24-partials',
    configureServer(server) {
      server.watcher.add(partialFolders().map((f) => f.dir))
      const reload = (file) => {
        if (!file.endsWith('.hbs')) return
        registerPartials(partialFolders())
        server.ws.send({ type: 'full-reload' })
      }
      server.watcher.on('change', reload)
      server.watcher.on('add', reload)
    },
  }
}

const input = Object.fromEntries(
  globSync(['index.html', 'ui-kit/pages/**/*.html', 'sites/*/pages/**/*.html'], { cwd: root }).map((f) => [
    f.replace(/\\/g, '/').replace(/\.html$/, ''),
    resolve(root, f),
  ]),
)

export default defineConfig({
  root,
  base: './',
  publicDir: false,
  plugins: [
    // UI kit examples: keep each example's Handlebars source for the code panels (runs before Handlebars).
    hbsSource(),
    partials(),
    handlebars({
      helpers,
      // Partials see only the parameters passed to them. Without this, a nested partial
      // inherits its parent's (a modal's `name`, a wrapper's `class`) and renders them by mistake.
      compileOptions: { explicitPartialContext: true },
      // Page-level context: {{_file}} is the page's path.
      context: (pagePath) => ({ _file: relative(root, pagePath).replace(/\\/g, '/') }),
    }),
    tailwindcss(),
  ],
  build: {
    outDir: resolve(root, 'dist'),
    emptyOutDir: true,
    manifest: true,
    rollupOptions: { input },
  },
})
