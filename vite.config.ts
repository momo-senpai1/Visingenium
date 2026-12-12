import fs from 'node:fs';
import path from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';
import { PAGES, renderPage } from './src/content/prerender';

/**
 * Content Security Policy for the production build: scripts only from this site, no inline
 * scripts. Inline styles stay allowed (KaTeX, React Flow and the charts position elements with them);
 * data:/blob: images are needed for the PNG/PDF export. Dev mode is left alone (Vite injects inline scripts).
 */
const CSP = [
  "default-src 'self'",
  "script-src 'self' https://challenges.cloudflare.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "frame-src https://challenges.cloudflare.com",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ');
const csp = (): Plugin => ({
  name: 'csp-meta',
  apply: 'build',
  transformIndexHtml: (html) => html.replace('<meta charset="UTF-8" />', `<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="${CSP}" />`),
});

/**
 * third-party-licenses.txt in the build output: name, version, license and license text of every
 * runtime dependency (from package-lock.json), as their licenses (MIT, Apache-2.0, OFL …) require.
 */
const thirdPartyLicenses = (): Plugin => ({
  name: 'third-party-licenses',
  apply: 'build',
  generateBundle() {
    const lock = JSON.parse(fs.readFileSync('package-lock.json', 'utf8')) as { packages: Record<string, { version?: string; license?: string; dev?: boolean }> };
    const out: string[] = ['Third-party software bundled with Visingenium', '='.repeat(56), ''];
    const entries = Object.entries(lock.packages)
      .filter(([k, v]) => k.startsWith('node_modules/') && !v.dev)
      .map(([k, v]) => ({ name: k.slice(k.lastIndexOf('node_modules/') + 13), dir: k, ...v }))
      .sort((a, b) => a.name.localeCompare(b.name));
    const seen = new Set<string>();
    for (const e of entries) {
      const id = `${e.name}@${e.version}`;
      if (seen.has(id)) continue;
      seen.add(id);
      const file = fs.existsSync(e.dir) ? fs.readdirSync(e.dir).find((f) => /^(licen[cs]e|copying)(\.|$)/i.test(f)) : undefined;
      out.push(`${id} — ${e.license ?? 'see package'}`, '-'.repeat(60));
      out.push(file ? fs.readFileSync(path.join(e.dir, file), 'utf8').trim() : '(no license file shipped with the package)', '', '');
    }
    this.emitFile({ type: 'asset', fileName: 'third-party-licenses.txt', source: out.join('\n') });
  },
});

/**
 * 404.html = index.html: GitHub Pages has no rewrites, so a deep link such as /<repo>/flowsheet
 * is answered with this page and the app shows the right route (Vercel uses vercel.json instead).
 */
const spaFallback = (): Plugin => ({
  name: 'spa-fallback',
  apply: 'build',
  closeBundle() {
    if (fs.existsSync('dist/index.html')) fs.copyFileSync('dist/index.html', 'dist/404.html');
  },
});

/**
 * One HTML file per page (dist/beam/index.html) with its own title, description, text and links.
 * Runs after spaFallback, so 404.html stays the empty app shell.
 */
const prerender = (): Plugin => ({
  name: 'prerender',
  apply: 'build',
  closeBundle() {
    if (!fs.existsSync('dist/index.html')) return;
    const template = fs.readFileSync('dist/index.html', 'utf8');
    for (const route of PAGES) {
      const dir = route === 'home' ? 'dist' : `dist/${route}`;
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(`${dir}/index.html`, renderPage(template, route, base, 'https://www.visingenium.de'));
    }
  },
});

// GitHub Pages serves the site from /<repo>/ — the deploy workflow passes it in VITE_BASE.
const base = process.env.VITE_BASE ? `${process.env.VITE_BASE.replace(/\/$/, '')}/` : '/';

export default defineConfig({
  base,
  // the custom JSX runtime (src/lib/mathjsx) is app code: a root-relative path keeps Vite from pre-bundling it as a dependency
  plugins: [react({ jsxImportSource: '/src/lib/mathjsx' }), csp(), thirdPartyLicenses(), spaFallback(), prerender()],
  resolve: { alias: { '@': path.resolve(__dirname, 'src') } },
  build: {
    // jsPDF (loaded only for the PDF export) is the largest chunk
    chunkSizeWarningLimit: 600,
  },
});
