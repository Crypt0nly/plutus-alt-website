import { defineConfig } from 'vite';
import { resolve } from 'node:path';
import { existsSync } from 'node:fs';
import { fillPartials } from './scripts/lib/partials.mjs';
import { contentRoutes, renderContentPage, enrichPage, canonicalPath, htmlPath } from './scripts/lib/discovery.mjs';

// <!-- @include partials/… --> → the shared part (scripts/lib/partials.mjs)
function partials() {
  return {
    name: 'ocur-partials',
    transformIndexHtml: { order: 'pre', handler: (html) => fillPartials(html) },
    handleHotUpdate({ file, server }) {
      if (file.includes('/partials/')) server.ws.send({ type: 'full-reload' });
    },
  };
}

function discoveryPages() {
  return {
    name: 'ocur-discovery-pages',
    transformIndexHtml: { order: 'post', handler: enrichPage },
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url, 'http://localhost');
        const pathname = canonicalPath(url.pathname);
        // /pricing → pricing/index.html, the way Vercel resolves it
        if (pathname !== '/' && !/\.\w+$/.test(pathname) && existsSync(resolve(__dirname, htmlPath(pathname)))) {
          req.url = `/${htmlPath(pathname)}${url.search}`;
          return next();
        }
        const page = contentRoutes.find((route) => route.path === pathname);
        if (!page) return next();
        try {
          const html = await server.transformIndexHtml(req.url, renderContentPage(page));
          res.setHeader('Content-Type', 'text/html; charset=utf-8');
          res.end(html);
        } catch (error) { next(error); }
      });
    },
    // Vercel resolves /product to product/index.html. Vite's SPA fallback
    // otherwise serves the homepage at that address in a local preview.
    configurePreviewServer(server) {
      server.middlewares.use((req, _res, next) => {
        const url = new URL(req.url, 'http://localhost');
        const file = htmlPath(canonicalPath(url.pathname));
        if (existsSync(resolve(server.config.build.outDir, file))) req.url = '/' + file + url.search;
        next();
      });
    },
  };
}

// OCUR — static site, served from the domain root (ocur.ai). Base must be
// absolute: the prerendered /de/ page and the /be-ai/ game both live in
// subdirectories and relative asset paths would break there.
//
// Entry points:
//   index.html          → the home page (ocur.ai/)
//   product/, pricing/, faq/, contact/ → the other marketing pages,
//                          each prerendered in German under /de/ as well
//   be-ai/index.html    → the reverse Turing test game (ocur.ai/be-ai)
//   privacy/, terms/    → the legal pages (ocur.ai/privacy, ocur.ai/terms)
//   de/privacy/, de/terms/ → their German twins, plus de/impressum/ (§5 DDG)
//   data/, de/data/     → "Where your data goes": which service receives what
//
// The legal pages are hand-written HTML rather than prerendered from the
// dictionary: they're long-form prose that changes on its own schedule, and
// /privacy has to answer with a real policy at exactly that URL — it's the
// privacy policy URL registered on Google's OAuth consent screen.
//
// The game's interactive parts are powered by the app backend (plutus-cloud).
// HTTP (gallery/leaderboard/duel) is proxied: in production a Vercel rewrite
// sends /be-ai/api/* → the backend api.ocur.ai (see vercel.json); in dev the
// server.proxy below stands in for it so `npm run dev` talks to a backend
// without CORS.
//
// The realtime WebSocket is NOT proxied (Vercel rewrites don't carry WS
// upgrades) — the client connects straight to wss://api.ocur.ai by default
// (the backend host, not the app.ocur.ai frontend). Point dev at a local
// backend with
//   VITE_BE_AI_WS=ws://localhost:8000/api/be-ai/ws VITE_BE_AI_BACKEND=http://localhost:8000 npm run dev
const BE_AI_BACKEND = process.env.VITE_BE_AI_BACKEND || 'https://api.ocur.ai';

export default defineConfig({
  base: '/',
  plugins: [partials(), discoveryPages()],
  build: {
    target: 'es2020',
    sourcemap: false,
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        product: resolve(__dirname, 'product/index.html'),
        pricing: resolve(__dirname, 'pricing/index.html'),
        contact: resolve(__dirname, 'contact/index.html'),
        faq: resolve(__dirname, 'faq/index.html'),
        beai: resolve(__dirname, 'be-ai/index.html'),
        privacy: resolve(__dirname, 'privacy/index.html'),
        terms: resolve(__dirname, 'terms/index.html'),
        privacyDe: resolve(__dirname, 'de/privacy/index.html'),
        termsDe: resolve(__dirname, 'de/terms/index.html'),
        impressumDe: resolve(__dirname, 'de/impressum/index.html'),
        data: resolve(__dirname, 'data/index.html'),
        dataDe: resolve(__dirname, 'de/data/index.html'),
        // Prism: a glass design built from scratch, as a preview on pages of
        // its own (docs/glass-designs.md). Not indexed, not in the sitemap.
        prism: resolve(__dirname, 'prism/index.html'),
        prismProduct: resolve(__dirname, 'prism/product/index.html'),
        prismPricing: resolve(__dirname, 'prism/pricing/index.html'),
        prismFaq: resolve(__dirname, 'prism/faq/index.html'),
        prismContact: resolve(__dirname, 'prism/contact/index.html'),
        // Flute: the second glass design, on pages of its own in the same way.
        flute: resolve(__dirname, 'flute/index.html'),
        fluteProduct: resolve(__dirname, 'flute/product/index.html'),
        flutePricing: resolve(__dirname, 'flute/pricing/index.html'),
        fluteFaq: resolve(__dirname, 'flute/faq/index.html'),
        fluteContact: resolve(__dirname, 'flute/contact/index.html'),
      },
    },
  },
  server: {
    host: true,
    allowedHosts: ['terminal.local'],
    port: 5173,
    proxy: {
      '/leads/api': {
        target: BE_AI_BACKEND,
        changeOrigin: true,
        secure: true,
        rewrite: (path) => path.replace(/^\/leads\/api/, '/api/leads'),
      },
      // mirror the production rewrite: /be-ai/api/round → {backend}/api/be-ai/round
      '/be-ai/api': {
        target: BE_AI_BACKEND,
        changeOrigin: true,
        secure: true,
        rewrite: (path) => path.replace(/^\/be-ai\/api/, '/api/be-ai'),
      },
    },
  },
});
