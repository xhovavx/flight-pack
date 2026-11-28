import fs from 'node:fs/promises';
import path from 'node:path';

// Flags (all optional; with none, behavior is unchanged: process every item and overwrite):
//   --missing            skip ids whose public/media/artwork/<id>.jpg already exists
//   --only=id1,id2       only these catalog ids
//   --route=<route id>   only items for a route (lax-jfk | mia-cdg | sfo-hnd | lhr-cai)
//   --dry-run            list what would be fetched; no network, no TMDB_TOKEN needed
const argv = process.argv.slice(2);
const flag = (name) => argv.find((a) => a === `--${name}` || a.startsWith(`--${name}=`));
const flagValue = (name) => flag(name)?.split('=')[1];
const DRY_RUN = Boolean(flag('dry-run'));
const ONLY_MISSING = Boolean(flag('missing'));
const ONLY_IDS = flagValue('only')?.split(',').map((s) => s.trim()).filter(Boolean);
const ROUTE = flagValue('route');

const PLACES_ONLY = Boolean(flag('places')); // skip TMDB entirely; only fetch local-spot photos

const TOKEN = process.env.TMDB_TOKEN;
if (!TOKEN && !DRY_RUN && !PLACES_ONLY) {
  console.error('Missing TMDB_TOKEN. Run with: TMDB_TOKEN="eyJ..." node scripts/fetch-artwork.mjs');
  process.exit(1);
}

const OUT_DIR = path.resolve('public/media/artwork');
if (!DRY_RUN) await fs.mkdir(OUT_DIR, { recursive: true });

const headers = {
  Authorization: `Bearer ${TOKEN}`,
  Accept: 'application/json',
};

// מיפוי הפריטים לנתוני חיפוש ב-TMDB:
// לסדרות עם עונה ופרק ננסה קודם תמונת פרק (still_path) ואם חסר — תמונת רקע של הסדרה (backdrop_path)
const ITEMS = [
  { id: 'snl-51-16', type: 'tv', query: 'Saturday Night Live', season: 51, episode: 16 },
  { id: 'snl-51-17', type: 'tv', query: 'Saturday Night Live', season: 51, episode: 17 },
  { id: 'snl-51-18', type: 'tv', query: 'Saturday Night Live', season: 51, episode: 18 },

  { id: 'girls-5-6', type: 'tv', query: 'Girls', season: 5, episode: 6 },
  { id: 'girls-5-7', type: 'tv', query: 'Girls', season: 5, episode: 7 },
  { id: 'girls-5-8', type: 'tv', query: 'Girls', season: 5, episode: 8 },
  { id: 'girls-5-3', type: 'tv', query: 'Girls', season: 5, episode: 3 },
  { id: 'girls-5-4', type: 'tv', query: 'Girls', season: 5, episode: 4 },

  { id: 'seinfeld-8-1', type: 'tv', query: 'Seinfeld', season: 8, episode: 1 },
  { id: 'seinfeld-8-2', type: 'tv', query: 'Seinfeld', season: 8, episode: 2 },
  { id: 'seinfeld-8-3', type: 'tv', query: 'Seinfeld', season: 8, episode: 3 },
  { id: 'seinfeld-8-4', type: 'tv', query: 'Seinfeld', season: 8, episode: 4 },

  { id: 'friends-7-10', type: 'tv', query: 'Friends', season: 7, episode: 10 },
  { id: 'friends-6-9', type: 'tv', query: 'Friends', season: 6, episode: 9 },

  { id: 'madmen-4-7', type: 'tv', query: 'Mad Men', season: 4, episode: 7 },
  { id: 'madmen-4-6', type: 'tv', query: 'Mad Men', season: 4, episode: 6 },
  { id: 'madmen-4-12', type: 'tv', query: 'Mad Men', season: 4, episode: 12 },

  { id: '30rock-1-1', type: 'tv', query: '30 Rock', season: 1, episode: 1 },
  { id: 'omitb-1-1', type: 'tv', query: 'Only Murders in the Building', season: 1, episode: 1 },
  { id: 'somebody-feed-phil-nyc', type: 'tv', query: 'Somebody Feed Phil' },
  { id: 'gorilla-story', type: 'movie', query: 'A Gorilla Story' },

  { id: 'chef-2014', type: 'movie', query: 'Chef', year: 2014 },
  { id: 'et-1982', type: 'movie', query: 'E.T. the Extra-Terrestrial', year: 1982 },
  { id: 'leo-2023', type: 'movie', query: 'Leo', year: 2023 },
  { id: 'spider-verse-2018', type: 'movie', query: 'Spider-Man: Into the Spider-Verse', year: 2018 },
  { id: 'paddington-2', type: 'movie', query: 'Paddington 2', year: 2017 },
  { id: 'mary-poppins-1964', type: 'movie', query: 'Mary Poppins', year: 1964 },

  // ---- v1.1 Paris / Miami ----
  { id: 'emily-in-paris-s1', type: 'tv', query: 'Emily in Paris', season: 1, episode: 1 },
  { id: 'ratatouille-2007', type: 'movie', query: 'Ratatouille', year: 2007 },
  { id: 'midnight-in-paris-2011', type: 'movie', query: 'Midnight in Paris', year: 2011 },
  { id: 'amelie-2001', type: 'movie', query: 'Amélie', year: 2001 },
  { id: 'miami-vice', type: 'tv', query: 'Miami Vice', year: 1984 },
  { id: 'dexter-s1', type: 'tv', query: 'Dexter', year: 2006 },
  { id: 'golden-girls', type: 'tv', query: 'The Golden Girls', year: 1985 },
  { id: 'moonlight-2016', type: 'movie', query: 'Moonlight', year: 2016 },

  // ---- v1.7 New York (JFK) ----
  { id: 'ghostbusters-1984', type: 'movie', query: 'Ghostbusters', year: 1984 },
  { id: 'when-harry-met-sally-1989', type: 'movie', query: 'When Harry Met Sally...', year: 1989 },
  { id: 'elf-2003', type: 'movie', query: 'Elf', year: 2003 },
  { id: 'home-alone-2-1992', type: 'movie', query: 'Home Alone 2: Lost in New York', year: 1992 },
  { id: 'enchanted-2007', type: 'movie', query: 'Enchanted', year: 2007 },
  { id: 'sex-and-the-city-s1', type: 'tv', query: 'Sex and the City', year: 1998, season: 1, episode: 1 },

  // ---- v1.7 Paris (CDG) ----
  { id: 'da-vinci-code-2006', type: 'movie', query: 'The Da Vinci Code', year: 2006 },
  { id: 'julie-and-julia-2009', type: 'movie', query: 'Julie & Julia', year: 2009 },
  { id: 'before-sunset-2004', type: 'movie', query: 'Before Sunset', year: 2004 },
  { id: 'lupin-s1', type: 'tv', query: 'Lupin', year: 2021 },
  { id: 'hunchback-notre-dame-1996', type: 'movie', query: 'The Hunchback of Notre Dame', year: 1996 },
  { id: 'aristocats-1970', type: 'movie', query: 'The Aristocats', year: 1970 },
  { id: 'madeline-1998', type: 'movie', query: 'Madeline', year: 1998 },
  { id: 'beauty-and-the-beast-1991', type: 'movie', query: 'Beauty and the Beast', year: 1991 },

  // ---- v1.7 Miami origin (MIA) ----
  { id: 'bad-boys-1995', type: 'movie', query: 'Bad Boys', year: 1995 },
  { id: 'ace-ventura-1994', type: 'movie', query: 'Ace Ventura: Pet Detective', year: 1994 },

  // ---- v1.7 San Francisco origin (SFO) ----
  { id: 'big-hero-6-2014', type: 'movie', query: 'Big Hero 6', year: 2014 },
  { id: 'mrs-doubtfire-1993', type: 'movie', query: 'Mrs. Doubtfire', year: 1993 },
  { id: 'inside-out-2015', type: 'movie', query: 'Inside Out', year: 2015 },
  { id: 'vertigo-1958', type: 'movie', query: 'Vertigo', year: 1958 },
  { id: 'silicon-valley-s1', type: 'tv', query: 'Silicon Valley', year: 2014, season: 1, episode: 1 },

  // ---- v1.7 Tokyo (HND / NRT) ----
  { id: 'lost-in-translation-2003', type: 'movie', query: 'Lost in Translation', year: 2003 },
  { id: 'spirited-away-2001', type: 'movie', query: 'Spirited Away', year: 2001 },
  { id: 'jiro-dreams-of-sushi-2011', type: 'movie', query: 'Jiro Dreams of Sushi', year: 2011 },
  { id: 'godzilla-minus-one-2023', type: 'movie', query: 'Godzilla Minus One', year: 2023 },
  { id: 'shogun-s1', type: 'tv', query: 'Shōgun', year: 2024, season: 1, episode: 1 },
  { id: 'midnight-diner-tokyo-stories', type: 'tv', query: 'Midnight Diner: Tokyo Stories', year: 2016 },
  { id: 'tokyo-drift-2006', type: 'movie', query: 'The Fast and the Furious: Tokyo Drift', year: 2006 },
  { id: 'your-name-2016', type: 'movie', query: 'Your Name.', year: 2016 },
  { id: 'my-neighbor-totoro-1988', type: 'movie', query: 'My Neighbor Totoro', year: 1988 },
  { id: 'kikis-delivery-service-1989', type: 'movie', query: "Kiki's Delivery Service", year: 1989 },
  { id: 'ponyo-2008', type: 'movie', query: 'Ponyo', year: 2008 },

  // ---- v1.7 London origin (LHR) ----
  { id: 'notting-hill-1999', type: 'movie', query: 'Notting Hill', year: 1999 },
  { id: 'love-actually-2003', type: 'movie', query: 'Love Actually', year: 2003 },
  { id: 'fawlty-towers-s1', type: 'tv', query: 'Fawlty Towers', year: 1975 },
  { id: 'sherlock-s1', type: 'tv', query: 'Sherlock', year: 2010, season: 1, episode: 1 },
  { id: 'harry-potter-1-2001', type: 'movie', query: "Harry Potter and the Philosopher's Stone", year: 2001 },
  { id: 'paddington-2014', type: 'movie', query: 'Paddington', year: 2014 },

  // ---- v1.7 Cairo / Egypt (CAI) ----
  { id: 'prince-of-egypt-1998', type: 'movie', query: 'The Prince of Egypt', year: 1998 },
  { id: 'raiders-lost-ark-1981', type: 'movie', query: 'Raiders of the Lost Ark', year: 1981 },
  { id: 'lawrence-of-arabia-1962', type: 'movie', query: 'Lawrence of Arabia', year: 1962 },
  { id: 'death-on-the-nile-2022', type: 'movie', query: 'Death on the Nile', year: 2022 },
  { id: 'the-mummy-1999', type: 'movie', query: 'The Mummy', year: 1999 },
  { id: 'spy-who-loved-me-1977', type: 'movie', query: 'The Spy Who Loved Me', year: 1977 },
  { id: 'moon-knight-s1', type: 'tv', query: 'Moon Knight', year: 2022, season: 1, episode: 1 },
  { id: 'aladdin-1992', type: 'movie', query: 'Aladdin', year: 1992 },
];

// Local spots (id starts with "place-") are NOT in ITEMS on purpose: TMDB has no photos for them.
// They keep the gradient placeholder until a licensed photo is added manually as
// public/media/artwork/<id>.jpg (then run scripts/wire-artwork.mjs). See scripts/media-report.mjs.

// Which catalog ids belong to which route (by the airport tags in the catalog) — used by --route.
const ROUTE_IDS = await (async () => {
  if (!ROUTE) return null;
  const { loadCatalogItems } = await import('./lib/catalog.mjs');
  const { itemsForRoute } = await import('./lib/routes.mjs');
  return new Set(itemsForRoute(loadCatalogItems(), ROUTE).map((i) => i.id));
})();

async function getJson(url) {
  const res = await fetch(url, { headers });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.json();
}

async function resolveImagePath(item) {
  if (item.type === 'movie') {
    const params = new URLSearchParams({ query: item.query });
    if (item.year) params.set('year', String(item.year));
    const data = await getJson(`https://api.themoviedb.org/3/search/movie?${params}`);
    const first = data.results?.[0];
    return first?.backdrop_path || first?.poster_path || null;
  }

  const params = new URLSearchParams({ query: item.query });
  if (item.year) params.set('first_air_date_year', String(item.year));
  const search = await getJson(`https://api.themoviedb.org/3/search/tv?${params}`);
  const show = search.results?.[0];
  if (!show) return null;

  if (item.season && item.episode) {
    try {
      const ep = await getJson(
        `https://api.themoviedb.org/3/tv/${show.id}/season/${item.season}/episode/${item.episode}`
      );
      if (ep?.still_path) return ep.still_path;
    } catch {
      // ניפול ל-backdrop של הסדרה אם לפרק הספציפי אין תמונה
    }
  }

  return show.backdrop_path || show.poster_path || null;
}

async function downloadFile(tmdbPath, outFile) {
  const imgUrl = `https://image.tmdb.org/t/p/w1280${tmdbPath}`;
  const res = await fetch(imgUrl);
  if (!res.ok) throw new Error(`Failed image ${imgUrl}: ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  await fs.writeFile(outFile, buf);
}

const summary = { saved: [], skippedExisting: [], notFound: [], errors: [], filtered: 0, dryRun: [] };

async function fileExists(file) {
  try {
    await fs.access(file);
    return true;
  } catch {
    return false;
  }
}

for (const item of PLACES_ONLY ? [] : ITEMS) {
  if (ONLY_IDS && !ONLY_IDS.includes(item.id)) {
    summary.filtered++;
    continue;
  }
  if (ROUTE_IDS && !ROUTE_IDS.has(item.id)) {
    summary.filtered++;
    continue;
  }

  const outFile = path.join(OUT_DIR, `${item.id}.jpg`);
  if (ONLY_MISSING && (await fileExists(outFile))) {
    summary.skippedExisting.push(item.id);
    continue;
  }
  if (DRY_RUN) {
    summary.dryRun.push(item.id);
    console.log(`[dry-run] would fetch ${item.id} (${item.type}: ${item.query})`);
    continue;
  }

  try {
    const imgPath = await resolveImagePath(item);
    if (!imgPath) {
      console.warn(`No image found: ${item.id} (${item.query})`);
      summary.notFound.push(item.id);
      continue;
    }
    await downloadFile(imgPath, outFile);
    console.log(`Saved ${item.id}.jpg`);
    summary.saved.push(item.id);
  } catch (err) {
    console.error(`Error on ${item.id}:`, err.message);
    summary.errors.push(item.id);
  }
}

console.log('\n=== fetch-artwork summary ===');
if (DRY_RUN) console.log(`would fetch: ${summary.dryRun.length}`);
else console.log(`saved: ${summary.saved.length}`);
console.log(`skipped (already exists, --missing): ${summary.skippedExisting.length}`);
console.log(`not found on TMDB: ${summary.notFound.length}${summary.notFound.length ? ' → ' + summary.notFound.join(', ') : ''}`);
console.log(`errors: ${summary.errors.length}${summary.errors.length ? ' → ' + summary.errors.join(', ') : ''}`);
if (summary.filtered) console.log(`filtered out by --only/--route: ${summary.filtered}`);
// ---------------------------------------------------------------------------------------------
// Local spots (kind: 'place'): photos from Pexels or Unsplash.
//   PEXELS_API_KEY=…        → https://www.pexels.com/api/   (tried first)
//   UNSPLASH_ACCESS_KEY=…   → https://unsplash.com/developers (fallback)
// Never overwrites an existing public/media/artwork/<id>.jpg. Without a key this prints a clear
// message and exits normally. Photographer credits are saved to scripts/place-credits.json
// (both services ask for attribution — show it before any public release).
// Run only this step with: node scripts/fetch-artwork.mjs --places   (no TMDB_TOKEN needed)
// ---------------------------------------------------------------------------------------------
async function fetchPlacePhotos() {
  const { loadCatalogItems } = await import('./lib/catalog.mjs');
  const PEXELS_KEY = process.env.PEXELS_API_KEY;
  const UNSPLASH_KEY = process.env.UNSPLASH_ACCESS_KEY;

  let places = loadCatalogItems().filter((i) => i.kind === 'place');
  if (ONLY_IDS) places = places.filter((p) => ONLY_IDS.includes(p.id));
  if (ROUTE_IDS) places = places.filter((p) => ROUTE_IDS.has(p.id));

  console.log('\n=== place photos (Pexels / Unsplash) ===');
  if (!PEXELS_KEY && !UNSPLASH_KEY) {
    console.log(
      `No place-photo API key set — skipping ${places.length} local spots (this is not an error).\n` +
        '  Set PEXELS_API_KEY (free: https://www.pexels.com/api/) and/or UNSPLASH_ACCESS_KEY\n' +
        '  (free: https://unsplash.com/developers), then run:\n' +
        '    PEXELS_API_KEY=… node scripts/fetch-artwork.mjs --places\n' +
        '  or add photos manually as public/media/artwork/<id>.jpg'
    );
    return;
  }

  const creditsPath = path.resolve('scripts/place-credits.json');
  let credits = {};
  try {
    credits = JSON.parse(await fs.readFile(creditsPath, 'utf8'));
  } catch {
    credits = {};
  }

  const result = { saved: [], skippedExisting: [], notFound: [], errors: [] };

  for (const place of places) {
    const outFile = path.join(OUT_DIR, `${place.id}.jpg`);
    if (await fileExists(outFile)) {
      result.skippedExisting.push(place.id);
      continue;
    }
    // "Local Spot · Paris" → "Paris"; query e.g. "Eiffel Tower Paris"
    const city = (place.show ?? '').split('·')[1]?.trim() ?? '';
    const query = `${place.title.replace(/&/g, 'and')} ${city}`.trim();

    if (DRY_RUN) {
      console.log(`[dry-run] would search photos for ${place.id}: "${query}"`);
      continue;
    }

    try {
      let photo = null;
      if (PEXELS_KEY) {
        const res = await fetch(
          `https://api.pexels.com/v1/search?${new URLSearchParams({ query, per_page: '1', orientation: 'landscape' })}`,
          { headers: { Authorization: PEXELS_KEY } }
        );
        if (!res.ok) throw new Error(`Pexels HTTP ${res.status}`);
        const p = (await res.json()).photos?.[0];
        if (p) {
          photo = {
            source: 'pexels',
            imageUrl: p.src.large2x || p.src.large,
            pageUrl: p.url,
            author: p.photographer,
            authorUrl: p.photographer_url,
          };
        }
      }
      if (!photo && UNSPLASH_KEY) {
        const res = await fetch(
          `https://api.unsplash.com/search/photos?${new URLSearchParams({ query, per_page: '1', orientation: 'landscape' })}`,
          { headers: { Authorization: `Client-ID ${UNSPLASH_KEY}` } }
        );
        if (!res.ok) throw new Error(`Unsplash HTTP ${res.status}`);
        const p = (await res.json()).results?.[0];
        if (p) {
          photo = {
            source: 'unsplash',
            imageUrl: p.urls.regular,
            pageUrl: p.links.html,
            author: p.user?.name,
            authorUrl: p.user?.links?.html,
          };
          // Unsplash API guidelines: ping the download endpoint when a photo is used.
          fetch(p.links.download_location, { headers: { Authorization: `Client-ID ${UNSPLASH_KEY}` } }).catch(() => {});
        }
      }
      if (!photo) {
        console.warn(`No photo found: ${place.id} ("${query}")`);
        result.notFound.push(place.id);
        continue;
      }
      const img = await fetch(photo.imageUrl);
      if (!img.ok) throw new Error(`image HTTP ${img.status}`);
      await fs.writeFile(outFile, Buffer.from(await img.arrayBuffer()));
      credits[place.id] = { source: photo.source, author: photo.author, authorUrl: photo.authorUrl, pageUrl: photo.pageUrl, query };
      console.log(`Saved ${place.id}.jpg (${photo.source}, ${photo.author})`);
      result.saved.push(place.id);
    } catch (err) {
      console.error(`Error on ${place.id}:`, err.message);
      result.errors.push(place.id);
    }
  }

  if (!DRY_RUN && result.saved.length) await fs.writeFile(creditsPath, JSON.stringify(credits, null, 2), 'utf8');
  console.log(`place photos — saved: ${result.saved.length} · skipped (exists): ${result.skippedExisting.length} · not found: ${result.notFound.length}${result.notFound.length ? ' → ' + result.notFound.join(', ') : ''} · errors: ${result.errors.length}`);
  console.log('Review the photos (search picks the top hit) and keep credits in scripts/place-credits.json.');
}

await fetchPlacePhotos();

console.log('manual follow-up: any local spot still without public/media/artwork/<id>.jpg');
console.log('next: node scripts/wire-artwork.mjs   (adds artworkUrl to catalog.ts for new jpgs)');