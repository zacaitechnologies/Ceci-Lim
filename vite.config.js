import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import { SITE, buildRoutes } from './seo/routes.js';

const ROOT = dirname(fileURLToPath(import.meta.url));

// ---------------------------------------------------------------------------------------
// Local preview sends the same site-wide security headers Vercel will (from vercel.json),
// so the Content-Security-Policy can be tested with `npm run preview`.
// upgrade-insecure-requests is dropped because the local preview is plain http.
// ---------------------------------------------------------------------------------------
const vercel = JSON.parse(readFileSync(resolve(ROOT, 'vercel.json'), 'utf8'));
const siteWide = vercel.headers.find((h) => h.source === '/(.*)');
const headers = Object.fromEntries(
  siteWide.headers
    .filter((h) => h.key !== 'Strict-Transport-Security')
    .map((h) => [h.key, h.value.replace('; upgrade-insecure-requests', '')]),
);

// ---------------------------------------------------------------------------------------
// Search engines: one real HTML file per address.
//
// The site is a single page whose sections switch in place. Search engines list addresses,
// not sections, so the build writes a copy of the page for every address (/properties,
// /properties/<project>, /contact, ...). Each copy has its own title, description, preview
// image and structured data, and starts with the right section showing. Visitors still get
// the same in-place navigation; the page's script reads the address and opens that section.
// ---------------------------------------------------------------------------------------
const attr = (v) => String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const text = (v) => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;');

function readListings(html) {
  const m = html.match(/var LISTING_DATA=(\[[\s\S]*?\n\]);/);
  if (!m) throw new Error('seo: LISTING_DATA not found in index.html');
  return new Function(`return ${m[1]};`)();
}

function replaceOnce(html, pattern, replacement, label) {
  if (!pattern.test(html)) throw new Error(`seo: could not find ${label} in index.html`);
  return html.replace(pattern, replacement);
}

function applyHead(html, route) {
  const url = SITE + (route.path === '/' ? '/' : route.path);
  const jsonld = JSON.stringify({ '@context': 'https://schema.org', '@graph': route.graph }).replace(/</g, '\\u003c');
  const set = (h, re, value, label) => replaceOnce(h, re, (_, a, b) => a + attr(value) + b, label);
  let h = html;
  h = replaceOnce(h, /<title>[\s\S]*?<\/title>/, `<title>${text(route.title)}</title>`, 'title');
  h = set(h, /(<meta name="description" content=")[^"]*(")/, route.description, 'meta description');
  h = set(h, /(<link rel="canonical" href=")[^"]*(")/, url, 'canonical');
  h = set(h, /(<link rel="alternate" hreflang="en-MY" href=")[^"]*(")/, url, 'hreflang en-MY');
  h = set(h, /(<link rel="alternate" hreflang="x-default" href=")[^"]*(")/, url, 'hreflang x-default');
  h = set(h, /(<meta property="og:url" content=")[^"]*(")/, url, 'og:url');
  h = set(h, /(<meta property="og:title" content=")[^"]*(")/, route.title, 'og:title');
  h = set(h, /(<meta property="og:description" content=")[^"]*(")/, route.description, 'og:description');
  h = set(h, /(<meta property="og:image" content=")[^"]*(")/, route.image, 'og:image');
  h = set(h, /(<meta property="og:image:alt" content=")[^"]*(")/, route.imageAlt, 'og:image:alt');
  h = set(h, /(<meta name="twitter:title" content=")[^"]*(")/, route.title, 'twitter:title');
  h = set(h, /(<meta name="twitter:description" content=")[^"]*(")/, route.description, 'twitter:description');
  h = set(h, /(<meta name="twitter:image" content=")[^"]*(")/, route.image, 'twitter:image');
  if (route.page === 'listing') {
    // The stated image size belongs to the home photo, not to project photos.
    h = h.replace(/<meta property="og:image:(width|height)" content="[^"]*"\/>\n?/g, '');
  }
  h = replaceOnce(h, /<script type="application\/ld\+json">[\s\S]*?<\/script>/, `<script type="application/ld+json">${jsonld}</script>`, 'structured data');
  return h;
}

// Show the right section before any script runs, and for a project page fill in its name,
// address and description, so the content is in the HTML itself.
function applyBody(html, route) {
  if (route.page === 'home') return html;
  let h = html;
  h = replaceOnce(h, /<div class="page active" id="p-home">/, '<div class="page" id="p-home">', 'home section');
  h = replaceOnce(h, new RegExp(`<div class="page" id="p-${route.page}">`), `<div class="page active" id="p-${route.page}">`, `${route.page} section`);
  if (route.page === 'listing') {
    const l = route.listing;
    h = replaceOnce(h, /(<img class="lst-hero-img" id="lstHeroImg" src=")[^"]*(" alt=")[^"]*(")/, (_, a, b, c) => a + attr(l.heroImg) + b + attr(route.imageAlt) + c, 'listing hero image');
    h = replaceOnce(h, /(<div class="lst-hero-badge" id="lstBadge">)[\s\S]*?(<\/div>)/, (_, a, b) => a + text(l.badge) + b, 'listing badge');
    h = replaceOnce(h, /(<h1 class="lst-hero-title" id="lstTitle">)[\s\S]*?(<\/h1>)/, (_, a, b) => a + l.name + b, 'listing title');
    h = replaceOnce(h, /(<p class="lst-hero-addr" id="lstAddr">)[\s\S]*?(<\/p>)/, (_, a, b) => a + text(l.address) + b, 'listing address');
    h = replaceOnce(h, /(<div class="lst-desc">)[\s\S]*?(<\/div>)/, (_, a, b) => a + (l.description || []).map((p) => `<p>${p}</p>`).join('') + b, 'listing description');
  }
  return h;
}

// Real links on every in-site navigation element, so the addresses can be discovered by
// following links. The page's click handler still switches sections without a reload.
function linkNavigation(html, routes) {
  const pathOf = Object.fromEntries(routes.filter((r) => r.page !== 'listing').map((r) => [r.page, r.path]));
  return html.replace(/<a\b[^>]*\bdata-page="([a-z]+)"[^>]*>/g, (tag, page) =>
    pathOf[page] ? tag.replace(/href="#"/, `href="${pathOf[page]}"`) : tag,
  );
}

function seoPlugin() {
  let routes = [];
  let outDir = resolve(ROOT, 'dist');
  return {
    name: 'ceci-seo',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir);
    },
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        routes = buildRoutes(readListings(html));
        // Titles and descriptions for the page's own script, which updates the browser tab
        // as visitors move between sections.
        const table = Object.fromEntries(
          routes.map((r) => [r.path, { t: r.title, d: r.description, u: SITE + (r.path === '/' ? '/' : r.path) }]),
        );
        const inject = `<script>window.__SEO=${JSON.stringify(table).replace(/</g, '\\u003c')};</script>`;
        let h = linkNavigation(html, routes);
        h = applyHead(h, routes.find((r) => r.path === '/'));
        return h.replace('</head>', `${inject}\n</head>`);
      },
    },
    closeBundle() {
      let base;
      try {
        base = readFileSync(resolve(outDir, 'index.html'), 'utf8');
      } catch {
        return; // not a build that produced the page
      }
      for (const route of routes) {
        if (route.path === '/') continue;
        const file = resolve(outDir, `.${route.path}`, 'index.html');
        mkdirSync(dirname(file), { recursive: true });
        writeFileSync(file, applyBody(applyHead(base, route), route));
      }
      const today = new Date().toISOString().slice(0, 10);
      const urls = routes
        .map((r) => {
          const loc = SITE + (r.path === '/' ? '/' : r.path);
          const priority = r.path === '/' ? '1.0' : r.page === 'listing' || r.page === 'properties' ? '0.9' : '0.7';
          return `  <url>\n    <loc>${loc}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>${priority}</priority>\n  </url>`;
        })
        .join('\n');
      writeFileSync(
        resolve(outDir, 'sitemap.xml'),
        `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
      );
      console.log(`seo: wrote ${routes.length - 1} page files and sitemap.xml (${routes.length} addresses)`);
    },
  };
}

export default defineConfig({
  plugins: [seoPlugin()],
  preview: { headers },
});
