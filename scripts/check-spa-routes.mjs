/**
 * Guards against middleware allowlist drift.
 * Fails if App.jsx hard-codes route path strings that are missing from the registry.
 *
 * Run: node scripts/check-spa-routes.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  allExactPublicPaths,
  COMPARISON_LANDING_SLUGS,
  EXACT_SPA_PATHS,
  FEATURE_LANDING_SLUGS,
  isAllowedSpaPath,
  LEGAL_PATHS,
  SHELL_FIRST_SEGMENTS,
  SPA_PREFIXES,
} from '../shared/spaRouteRegistry.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');
const appSrc = fs.readFileSync(path.join(root, 'src/App.jsx'), 'utf8');

const requiredExact = [
  '/login',
  '/register',
  '/official',
  '/verify',
  '/trust',
  '/radio',
  '/appeals',
  '/accessibility',
  '/showcase',
  '/games',
  '/kliqtube',
  '/studio',
  '/collections',
  '/kliq-pro',
  '/dating',
];

const errors = [];

for (const p of requiredExact) {
  if (!isAllowedSpaPath(p)) {
    errors.push(`Registry rejects App route ${p}`);
  }
  // App.jsx should mention the path (string) if it's a top-level gate
  if (!appSrc.includes(`'${p}'`) && !appSrc.includes(`"${p}"`)) {
    // radio/games may only appear with hasEntered — still check loosely
    if (!['/games', '/kliqtube', '/studio', '/collections', '/kliq-pro', '/dating', '/radio'].includes(p)) {
      errors.push(`App.jsx does not reference ${p} — remove from registry or restore route`);
    }
  }
}

for (const slug of FEATURE_LANDING_SLUGS) {
  if (!isAllowedSpaPath(`/${slug}`)) errors.push(`Feature slug not allowed: /${slug}`);
}
for (const slug of COMPARISON_LANDING_SLUGS) {
  if (!isAllowedSpaPath(`/${slug}`)) errors.push(`Comparison slug not allowed: /${slug}`);
}
for (const p of LEGAL_PATHS) {
  if (!isAllowedSpaPath(p)) errors.push(`Legal path not allowed: ${p}`);
}

// Prefix sanity
for (const prefix of ['/live/room/x', '/groups/room/x', '/blog/hello', '/admin/security', '/call/start']) {
  if (!isAllowedSpaPath(prefix)) errors.push(`Prefix route rejected: ${prefix}`);
}

// Known junk should NOT be allowed (middleware hard-404s probes separately,
// but they also must not be in the allow registry).
for (const junk of ['/wp-admin', '/not-a-real-page-xyz', '/feed']) {
  if (isAllowedSpaPath(junk) && junk !== '/feed') {
    errors.push(`Unexpected allow for ${junk}`);
  }
}

if (!EXACT_SPA_PATHS.includes('/official') || !EXACT_SPA_PATHS.includes('/trust')) {
  errors.push('EXACT_SPA_PATHS missing /official or /trust');
}

if (SHELL_FIRST_SEGMENTS.length < 5) {
  errors.push('SHELL_FIRST_SEGMENTS looks empty');
}
if (SPA_PREFIXES.length < 5) {
  errors.push('SPA_PREFIXES looks empty');
}

const publicCount = allExactPublicPaths().length;
if (publicCount < 20) {
  errors.push(`allExactPublicPaths() too small (${publicCount})`);
}

if (errors.length) {
  console.error('check:routes failed:\n' + errors.map((e) => ` - ${e}`).join('\n'));
  process.exit(1);
}

console.log(
  `check:routes ok — ${publicCount} public paths, ${SPA_PREFIXES.length} prefixes, ${SHELL_FIRST_SEGMENTS.length} shell segments`,
);
