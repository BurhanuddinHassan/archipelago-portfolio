import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
// @ts-expect-error plain .mjs build helper, no type declarations
import { renderHead, renderStaticSite } from './tools/static-site.mjs'

// Writes a plain-HTML copy of the portfolio and the link-preview / search tags into index.html,
// so crawlers, AI tools and link previews that don't run JavaScript still see the content.
// See tools/static-site.mjs.
const staticSite = (): Plugin => ({
  name: 'static-site',
  transformIndexHtml(html) {
    const root = process.cwd()
    return html
      .replace('<!-- static-head -->', renderHead(root))
      .replace('<div id="root"></div>', `<div id="root">${renderStaticSite(root)}</div>`)
  },
})

export default defineConfig({
  plugins: [react(), staticSite()],
})
