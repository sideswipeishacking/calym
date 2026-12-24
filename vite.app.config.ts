import fs from 'node:fs'
import path from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import { bakedMotions } from './vite.motions.ts'

/**
 * Builds the course for the phone and tablet app: the same screens as the website, as one HTML file with
 * the code, styles and fonts inside, so the app opens it from its own files and works offline.
 * Run it with `npm run build:app`; the result is mobile/assets/web/calym.html.
 */
const OUT = path.resolve(import.meta.dirname, 'mobile/assets/web/calym.html')
/** the account service (public address, same as on the website) */
const CLOUD = process.env.VITE_CONVEX_URL ?? 'https://energized-tern-374.eu-west-1.convex.cloud'

/** keep the Latin fonts only, and drop the old .woff copies every supported phone can do without */
const slimFonts = (css: string) =>
  css
    .replace(/@font-face\s*\{[^}]*\}/g, (f) => (/unicode-range:\s*U\+(\?\?|0*-0*FF|0*100-)/i.test(f) ? f : ''))
    .replace(/,\s*url\((["']?)data:font\/woff;[^)]*\)\s*format\((["']?)woff\2\)/g, '')

const html = (js: string, css: string) => `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="color-scheme" content="dark">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; connect-src ${CLOUD} ${CLOUD.replace(/^http/, 'ws')}; base-uri 'none'; form-action 'none'">
<title>Calym</title>
<style>${css.replace(/<\/style/gi, '<\\/style')}</style>
</head>
<body>
<div id="root"></div>
<script>/*CALYM_BOOT*/</script>
<script>
(function () {
  var post = function (m) { if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(JSON.stringify(m)); };
  addEventListener('error', function (e) { post({ type: 'error', text: String(e.message || e) }); });
  // a phone whose web view is too old for these screens gets a message from the app instead of a broken page
  var ok = window.CSS && CSS.supports('color', 'color-mix(in srgb, red, blue)') && CSS.supports('height', '1dvh');
  if (!ok) post({ type: 'outdated' });
})();
</script>
<script>${js.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--')}</script>
</body>
</html>
`

const oneFile = (): Plugin => ({
  name: 'calym-one-file',
  enforce: 'post',
  generateBundle(_, bundle) {
    const files = Object.values(bundle)
    const js = files.filter((f) => f.type === 'chunk')
    const css = files.filter((f) => f.type === 'asset' && f.fileName.endsWith('.css'))
    if (js.length !== 1 || css.length !== 1) throw new Error(`expected 1 script and 1 stylesheet, got ${js.length} and ${css.length}`)
    const sheet = slimFonts(String(css[0].type === 'asset' ? css[0].source : ''))
    const page = html(js[0].type === 'chunk' ? js[0].code : '', sheet)
    fs.mkdirSync(path.dirname(OUT), { recursive: true })
    fs.writeFileSync(OUT, page)
    this.info(`${path.relative(process.cwd(), OUT)}: ${(page.length / 1e6).toFixed(2)} MB, ${(sheet.match(/@font-face/g) ?? []).length} fonts`)
    for (const f of files) delete bundle[f.fileName]
  },
})

export default defineConfig({
  plugins: [react(), bakedMotions(), oneFile()],
  publicDir: false,
  define: {
    'import.meta.env.VITE_NATIVE': '"1"',
    'import.meta.env.VITE_CONVEX_URL': JSON.stringify(CLOUD),
    // only used to find separate files next to the page, and there are none
    'import.meta.url': '""',
  },
  build: {
    outDir: 'node_modules/.tmp/app',
    emptyOutDir: true,
    assetsInlineLimit: () => true,
    cssCodeSplit: false,
    modulePreload: false,
    reportCompressedSize: false,
    chunkSizeWarningLimit: 8000,
    rolldownOptions: {
      input: 'src/main.tsx',
      output: { format: 'iife', codeSplitting: false },
    },
  },
})
