import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';

// `npm run preview` sends the same site-wide security headers that Vercel will
// (read from vercel.json), so the Content-Security-Policy can be tested locally.
// upgrade-insecure-requests is dropped here because the local preview is plain http.
const vercel = JSON.parse(readFileSync(new URL('./vercel.json', import.meta.url), 'utf8'));
const siteWide = vercel.headers.find((h) => h.source === '/(.*)');
const headers = Object.fromEntries(
  siteWide.headers
    .filter((h) => h.key !== 'Strict-Transport-Security')
    .map((h) => [h.key, h.value.replace('; upgrade-insecure-requests', '')]),
);

export default defineConfig({
  preview: { headers },
});
