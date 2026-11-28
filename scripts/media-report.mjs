// Offline media status report — no network, no tokens. Run from the repo root:
//   node scripts/media-report.mjs [--route=lax-jfk|mia-cdg|sfo-hnd|lhr-cai]
// Shows, per route, which catalog items have artwork / preview video and which still render the
// gradient placeholder ("Preview coming soon"), and what needs manual follow-up. Also writes
// scripts/media-report.md.
import fs from 'node:fs';
import path from 'node:path';
import { loadCatalogItems } from './lib/catalog.mjs';
import { ROUTES, itemsForRoute } from './lib/routes.mjs';

const routeArg = process.argv.find((a) => a.startsWith('--route='))?.split('=')[1];
const items = loadCatalogItems();
const artworkDir = path.resolve('public/media/artwork');
const previewsDir = path.resolve('public/media/previews');
const manifestPath = path.resolve('scripts/previews-manifest.json');

const manifest = fs.existsSync(manifestPath) ? JSON.parse(fs.readFileSync(manifestPath, 'utf8')) : [];
const manifestById = new Map(manifest.map((m) => [m.id, m]));

const status = (item) => {
  const hasArt = fs.existsSync(path.join(artworkDir, `${item.id}.jpg`));
  const hasVideo = fs.existsSync(path.join(previewsDir, `${item.id}.mp4`));
  const wiredArt = Boolean(item.artworkUrl);
  const wiredVideo = Boolean(item.previewVideoUrl);
  const isPlace = item.kind === 'place';
  let icon;
  if (isPlace) icon = hasArt ? '🖼 ' : '📍';
  else if (hasArt && hasVideo) icon = '✅';
  else if (hasArt) icon = '🖼 ';
  else if (hasVideo) icon = '🎬';
  else icon = '⬜';
  const notes = [];
  if (hasArt && !wiredArt) notes.push('artwork file exists but not wired (run wire-artwork)');
  if (hasVideo && !wiredVideo) notes.push('preview exists but not wired (run wire-previews)');
  if (!isPlace && !hasVideo) {
    const m = manifestById.get(item.id);
    if (!m) notes.push('no manifest entry (run find-previews)');
    else if (!m.youtubeUrl) notes.push('manifest has no URL');
    else if (m.needsReview || m.reviewRecommended) notes.push('manifest clip should be reviewed');
  }
  if (isPlace && !hasArt) notes.push('manual: add a licensed photo');
  return { icon, hasArt, hasVideo, isPlace, notes };
};

const lines = [];
const out = (s = '') => {
  console.log(s);
  lines.push(s);
};

const legend = '✅ artwork+preview · 🖼  artwork only · 🎬 preview only · ⬜ placeholder only · 📍 local spot needs manual photo';
out('# Flight Pack media report');
out('');
out(legend);
out('');

const routeIds = routeArg ? [routeArg] : Object.keys(ROUTES);
const totals = { all: 0, ready: 0, placeholder: 0, manualPlaces: 0 };
const shown = new Set();

for (const routeId of routeIds) {
  const route = ROUTES[routeId];
  const routeItems = itemsForRoute(items, routeId);
  out(`## ${route.label} — windows ${route.windows.departure}h / ${route.windows['in-flight']}h / ${route.windows.arrival}h`);
  for (const phase of ['departure', 'in-flight', 'arrival']) {
    const inPhase = routeItems.filter((i) => i.phases.includes(phase));
    const minutes = inPhase.reduce((n, i) => n + (i.kind === 'place' ? 30 : i.runtimeMinutes), 0);
    const target = route.windows[phase] * 60;
    out(`- **${phase}** (${inPhase.length} route-tagged items, ~${minutes} min vs ${target} min window${minutes < target ? ' — generator will backfill from general catalog' : ''})`);
    for (const item of inPhase) {
      const s = status(item);
      shown.add(item.id);
      out(`  - ${s.icon} ${item.title} ${item.kind === 'place' ? '[spot]' : ''}${s.notes.length ? ' — ' + s.notes.join('; ') : ''}`);
    }
  }
  out('');
}

for (const item of items) {
  if (routeArg && !shown.has(item.id)) continue;
  totals.all++;
  const s = status(item);
  if (s.hasArt || s.hasVideo) totals.ready++;
  else totals.placeholder++;
  if (s.isPlace && !s.hasArt) totals.manualPlaces++;
}

out('## Totals' + (routeArg ? ` (${routeArg})` : ' (whole catalog)'));
const catalogScope = routeArg ? items.filter((i) => shown.has(i.id)) : items;
out(`- items: ${catalogScope.length}`);
out(`- with any media file: ${totals.ready}`);
out(`- placeholder only (gradient + "Preview coming soon"): ${totals.placeholder}`);
out(`- local spots awaiting a manual licensed photo: ${totals.manualPlaces}`);
out('');
out('Next steps for real media (needs your approval + TMDB_TOKEN; uses network):');
out('1. `TMDB_TOKEN=… node scripts/fetch-artwork.mjs --missing` then `node scripts/wire-artwork.mjs`');
out('2. `node scripts/find-previews.mjs` (review manifest) → `node scripts/build-previews.mjs` → `node scripts/wire-previews.mjs`');
out('3. Add place photos by hand to `public/media/artwork/<id>.jpg`, then `node scripts/wire-artwork.mjs`');

fs.writeFileSync(path.resolve('scripts/media-report.md'), lines.join('\n') + '\n', 'utf8');
console.log('\n(wrote scripts/media-report.md)');
