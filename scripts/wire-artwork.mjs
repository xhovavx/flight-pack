// Adds `artworkUrl: '/media/artwork/<id>.jpg'` to src/data/catalog.ts for every item whose jpg
// exists in public/media/artwork and that doesn't already have an artworkUrl.
// ADDITIVE ONLY and idempotent: it never removes or rewrites existing artworkUrl lines.
import fs from 'node:fs';
import path from 'node:path';

const catalogPath = path.resolve('src/data/catalog.ts');
const artworkDir = path.resolve('public/media/artwork');

if (!fs.existsSync(catalogPath)) {
  console.error('catalog.ts not found (run from the repo root)');
  process.exit(1);
}

const files = new Set(
  fs.existsSync(artworkDir)
    ? fs.readdirSync(artworkDir).filter((f) => f.endsWith('.jpg')).map((f) => f.replace(/\.jpg$/, ''))
    : []
);

let source = fs.readFileSync(catalogPath, 'utf8');
let wired = 0;
const already = [];

// Items put `id: 'x',` first. For each id with a jpg, add artworkUrl unless the item block already has one.
source = source.replace(/(\{\s*\n?\s*id:\s*'([^']+)',)/g, (match, head, id, offset) => {
  if (!files.has(id)) return match;
  // Look ahead to the end of this item to see if it already defines artworkUrl.
  const rest = source.slice(offset + match.length);
  const nextItem = rest.search(/\n\s*\{\s*\n?\s*id:\s*'/);
  const body = nextItem >= 0 ? rest.slice(0, nextItem) : rest;
  if (/artworkUrl:/.test(body)) {
    already.push(id);
    return match;
  }
  wired++;
  return `${head}\n    artworkUrl: '/media/artwork/${id}.jpg',`;
});

fs.writeFileSync(catalogPath, source, 'utf8');
console.log(`wired ${wired} new artworkUrl entries (${already.length} already had one)`);
const missingJpg = [...files].filter((id) => !source.includes(`id: '${id}'`));
if (missingJpg.length) console.log(`jpg files with no catalog item: ${missingJpg.join(', ')}`);
