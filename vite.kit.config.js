/**
 * The distributable UI kit, for any backend (like bootstrap.css + bootstrap.js).
 *   npm run build:kit  →  dist/kit/
 *     bt24-ui.css        tokens, base, components, library themes + curated utilities
 *     bt24-ui.js         ES module: Alpine + every BT24 component; libraries load on demand
 *     bt24-ui.iife.js    classic script for old pages: the same, plus jQuery, Select2, DataTables and
 *                        Chart.js up front as globals ($, DataTable, Chart)
 *     partials/          the Handlebars templates: components/ and patterns/
 * Two passes, chosen by --mode: es (default) · iife.
 */
import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'
import { resolve } from 'node:path'
import { cpSync } from 'node:fs'

const root = import.meta.dirname

export default defineConfig(({ mode }) => {
  const target = mode === 'iife' ? 'iife' : 'es'
  return {
    // Library mode leaves process.env in place; some libraries check NODE_ENV at runtime.
    define: { 'process.env.NODE_ENV': JSON.stringify('production') },
    publicDir: false,
    plugins: [
      tailwindcss(),
      {
        name: 'copy-kit-files',
        closeBundle() {
          if (target !== 'es') return
          cpSync(resolve(root, 'ui-kit/components'), resolve(root, 'dist/kit/partials/components'), { recursive: true })
          cpSync(resolve(root, 'ui-kit/patterns'), resolve(root, 'dist/kit/partials/patterns'), { recursive: true })
          cpSync(resolve(root, 'src/kit/example.html'), resolve(root, 'dist/kit/example.html'))
          cpSync(resolve(root, 'src/kit/README.md'), resolve(root, 'dist/kit/README.md'))
        },
      },
    ],
    build: {
      outDir: resolve(root, 'dist/kit'),
      emptyOutDir: target === 'es',
      lib: {
        entry: resolve(root, target === 'es' ? 'src/kit/index.js' : 'src/kit/index.iife.js'),
        name: 'BT24UI',
        formats: [target],
        fileName: () => (target === 'es' ? 'bt24-ui.js' : 'bt24-ui.iife.js'),
        cssFileName: 'bt24-ui',
      },
    },
  }
})
