import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

import { loadCatalogItems } from './lib/catalog.mjs';
import { itemsForRoute } from './lib/routes.mjs';

const manifestPath = path.resolve('scripts/previews-manifest.json');

// Flags (optional): --only=id1,id2 · --route=lax-jfk|mia-cdg|sfo-hnd|lhr-cai
const onlyArg = process.argv.find((a) => a.startsWith('--only='))?.split('=')[1];
const routeArg = process.argv.find((a) => a.startsWith('--route='))?.split('=')[1];

// Parses the catalog with a block-aware parser (the old order-dependent regex could merge items).
// Local spots (kind: 'place') are skipped by default; pass --places to also find a travel clip for each.
const INCLUDE_PLACES = process.argv.includes('--places');
let items = loadCatalogItems()
  .filter((i) => (INCLUDE_PLACES || i.kind !== 'place') && i.title && i.show)
  .map((i) => ({ id: i.id, title: i.title, show: i.show, episodeLabel: i.episodeLabel ?? '', kind: i.kind }));
if (onlyArg) {
  const ids = onlyArg.split(',').map((s) => s.trim());
  items = items.filter((i) => ids.includes(i.id));
}
if (routeArg) {
  const routeIds = new Set(itemsForRoute(loadCatalogItems(), routeArg).map((i) => i.id));
  items = items.filter((i) => routeIds.has(i.id));
}

// Series-level catalog entries ("Series · Season 1") have no single episode: the trailer search is a
// best guess, so they are flagged needsReview for a human to confirm.
const isSeriesLevel = (item) => /^Series\b/.test(item.episodeLabel);

function buildSearchQuery(item) {
  if (item.show === 'Saturday Night Live') {
    return `${item.title} SNL monologue sketch`;
  }
  if (item.kind === 'place') {
    // "Local Spot · Paris" → "Paris"
    const city = item.show.split('·')[1]?.trim() ?? '';
    return `${item.title} ${city} travel video 4K`;
  }
  if (isSeriesLevel(item)) {
    return `${item.title} season 1 official trailer`;
  }
  if (
    ['Feature Film', 'Animated Comedy', 'Animated Action', 'Family Comedy', 'Classic Musical', 'Family Classic',
     'Family Animation', 'Family Film', 'Pixar Film', 'Documentary'].includes(item.show)
  ) {
    return `${item.title} official trailer`;
  }
  if (item.show === 'Nature Documentary') {
    return `${item.title} gorilla documentary clip`;
  }
  return `${item.show} ${item.title} clip`;
}

// שומר URL קיים אם כבר נוצר קובץ manifest בעבר
const existingMap = new Map();
if (fs.existsSync(manifestPath)) {
  try {
    const prev = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    for (const entry of prev) {
      if (entry.id && entry.youtubeUrl) {
        existingMap.set(entry.id, entry);
      }
    }
  } catch {
    // מתעלם אם הקובץ הקודם לא תקין
  }
}

const manifest = [];

for (const item of items) {
  const prev = existingMap.get(item.id);
  if (prev?.youtubeUrl && !prev.needsReview) {
    console.log(`⏭️  מדלג על ${item.id} (כבר קיים ב-manifest)`);
    manifest.push(prev);
    continue;
  }

  const query = buildSearchQuery(item);
  console.log(`🔍 מחפש עבור [${item.id}]: "${query}"`);

  let youtubeUrl = prev?.youtubeUrl || '';
  let videoTitle = prev?.videoTitle || '';

  try {
    const raw = execFileSync(
      'yt-dlp',
      [`ytsearch1:${query}`, '--print', '%(webpage_url)s\t%(title)s', '--no-warnings'],
      { encoding: 'utf8', timeout: 25000 }
    ).trim();

    const firstLine = raw.split('\n')[0] || '';
    const [url, title] = firstLine.split('\t');
    if (url?.startsWith('http')) {
      youtubeUrl = url.trim();
      videoTitle = (title || '').trim();
      console.log(`   ✅ נמצא: ${videoTitle} (${youtubeUrl})`);
    } else {
      console.log(`   ⚠️  לא נמצאה תוצאה ברורה`);
    }
  } catch (err) {
    console.log(`   ❌ שגיאה בחיפוש עבור ${item.id}: ${err.message}`);
  }

  manifest.push({
    id: item.id,
    title: item.title,
    show: item.show,
    episodeLabel: item.episodeLabel,
    query,
    videoTitle,
    youtubeUrl,
    startSec: prev?.startSec ?? 15,
    durationSec: prev?.durationSec ?? 9,
    // A human should confirm series-level picks (no specific episode) before building the clip.
    // (Separate from `needsReview`, which means "search again"; delete this key once you've checked the clip.)
    ...((isSeriesLevel(item) || item.kind === 'place') && youtubeUrl ? { reviewRecommended: prev?.reviewRecommended ?? true } : {}),
  });
}

// Merge with entries that were not processed this run (so --only/--route never drops other items).
const processedIds = new Set(manifest.map((m) => m.id));
let previousAll = [];
if (fs.existsSync(manifestPath)) {
  try {
    previousAll = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  } catch {
    previousAll = [];
  }
}
const merged = [...previousAll.filter((m) => !processedIds.has(m.id)), ...manifest];

fs.writeFileSync(manifestPath, JSON.stringify(merged, null, 2), 'utf8');
const needReview = merged.filter((m) => m.needsReview || m.reviewRecommended).map((m) => m.id);
const noUrl = merged.filter((m) => !m.youtubeUrl).map((m) => m.id);
console.log(`\n✨ ה-manifest נשמר ב-${manifestPath} (${merged.length} פריטים, ${manifest.length} עובדו עכשיו).`);
console.log(`needs review (series-level picks): ${needReview.length}${needReview.length ? ' → ' + needReview.join(', ') : ''}`);
console.log(`no URL found: ${noUrl.length}${noUrl.length ? ' → ' + noUrl.join(', ') : ''}`);
console.log(INCLUDE_PLACES ? 'local spots included (--places): review those clips.' : 'local spots (place-*) skipped; use --places to include them.');