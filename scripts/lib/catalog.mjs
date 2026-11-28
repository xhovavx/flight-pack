import fs from 'node:fs';
import path from 'node:path';

/**
 * Parses src/data/catalog.ts into lightweight item records WITHOUT importing TypeScript.
 * It walks the MEDIA_CATALOG array, splitting on top-level `{ ... }` blocks (brace depth,
 * string-aware), then reads simple fields from each block with regexes. Handles both
 * single- and double-quoted strings and compact one-line items.
 */
export function loadCatalogItems(catalogPath = path.resolve('src/data/catalog.ts')) {
  const source = fs.readFileSync(catalogPath, 'utf8');
  const startMarker = source.indexOf('MEDIA_CATALOG');
  const arrayStart = source.indexOf('[', source.indexOf('=', startMarker));
  if (startMarker < 0 || arrayStart < 0) throw new Error('MEDIA_CATALOG array not found in catalog.ts');

  const blocks = [];
  let depth = 0;
  let blockStart = -1;
  let quote = null;
  let lineComment = false;

  for (let i = arrayStart + 1; i < source.length; i++) {
    const ch = source[i];
    const next = source[i + 1];

    if (lineComment) {
      if (ch === '\n') lineComment = false;
      continue;
    }
    if (quote) {
      if (ch === '\\') i++;
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === '/' && next === '/') {
      lineComment = true;
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') {
      quote = ch;
      continue;
    }
    if (ch === '{') {
      if (depth === 0) blockStart = i;
      depth++;
    } else if (ch === '}') {
      depth--;
      if (depth === 0 && blockStart >= 0) {
        blocks.push(source.slice(blockStart, i + 1));
        blockStart = -1;
      }
    } else if (ch === ']' && depth === 0) {
      break;
    }
  }

  const str = (block, key) => {
    const m = block.match(new RegExp(`(?:^|[\\s,{])${key}:\\s*(?:'((?:[^'\\\\]|\\\\.)*)'|"((?:[^"\\\\]|\\\\.)*)")`));
    return m ? (m[1] ?? m[2]).replace(/\\'/g, "'") : undefined;
  };
  const list = (block, key) => {
    const m = block.match(new RegExp(`(?:^|[\\s,{])${key}:\\s*\\[([^\\]]*)\\]`));
    return m ? [...m[1].matchAll(/'([^']+)'|"([^"]+)"/g)].map((x) => x[1] ?? x[2]) : [];
  };

  return blocks
    .map((block) => ({
      id: str(block, 'id'),
      title: str(block, 'title'),
      show: str(block, 'show'),
      episodeLabel: str(block, 'episodeLabel'),
      kind: str(block, 'kind') ?? 'video',
      ageGroup: str(block, 'ageGroup'),
      phases: list(block, 'phases'),
      destinations: list(block, 'destinations'),
      motif: str(block, 'motif'),
      runtimeMinutes: Number(block.match(/runtimeMinutes:\s*(\d+)/)?.[1] ?? 0),
      artworkUrl: str(block, 'artworkUrl'),
      previewVideoUrl: str(block, 'previewVideoUrl'),
    }))
    .filter((item) => item.id);
}
