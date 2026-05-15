#!/usr/bin/env node
/**
 * Regenerate public/sitemap.xml from src/utils/seoCanonical.js + blog slugs.
 * Run: node scripts/generate-sitemap.js  (also runs in prebuild)
 */
import { writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { getIndexableStaticPaths, ORIGIN } from '../src/utils/seoCanonical.js';
import { blogPosts } from '../src/content/seoPages.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');
const lastmod = new Date().toISOString().slice(0, 10);

function priorityFor(path) {
  if (path === '/') return '1.0';
  if (path === '/showcase' || path === '/blog') return '0.9';
  if (path.startsWith('/blog/')) return '0.7';
  if (path.includes('-platform') || path.includes('-alternative')) return '0.75';
  return '0.6';
}

function changefreqFor(path) {
  if (path === '/') return 'daily';
  if (path === '/blog' || path.startsWith('/blog/')) return 'weekly';
  return 'monthly';
}

const paths = [
  ...getIndexableStaticPaths(),
  ...Object.keys(blogPosts).map((slug) => `/blog/${slug}`),
];

const unique = [...new Set(paths)].sort((a, b) => {
  if (a === '/') return -1;
  if (b === '/') return 1;
  return a.localeCompare(b);
});

const urls = unique
  .map(
    (path) => `  <url>
    <loc>${ORIGIN}${path}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>${changefreqFor(path)}</changefreq>
    <priority>${priorityFor(path)}</priority>
  </url>`,
  )
  .join('\n');

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`;

const outPath = join(root, 'public', 'sitemap.xml');
writeFileSync(outPath, xml, 'utf8');
console.log(`✓ Wrote ${unique.length} URLs to public/sitemap.xml`);
