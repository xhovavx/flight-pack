import fs from 'node:fs';
import path from 'node:path';

const catalogPath = path.resolve('src/data/catalog.ts');
const previewsDir = path.resolve('public/media/previews');

if (!fs.existsSync(catalogPath)) {
  console.error('❌ לא נמצא src/data/catalog.ts');
  process.exit(1);
}

const existingIds = new Set(
  fs.existsSync(previewsDir)
    ? fs
        .readdirSync(previewsDir)
        .filter((f) => f.endsWith('.mp4'))
        .map((f) => f.replace(/\.mp4$/, ''))
    : []
);

let source = fs.readFileSync(catalogPath, 'utf8');

// מנקה previewVideoUrl קודם אם הורץ כבר פעם
source = source.replace(/\n\s*previewVideoUrl:\s*'[^']*',?/g, '');

let wiredCount = 0;

source = source.replace(/id:\s*'([^']+)',/g, (fullMatch, id) => {
  if (!existingIds.has(id)) {
    return fullMatch;
  }
  wiredCount += 1;
  return `${fullMatch}\n    previewVideoUrl: '/media/previews/${id}.mp4',`;
});

fs.writeFileSync(catalogPath, source, 'utf8');
console.log(`✅ חוברו ${wiredCount} קובצי preview ל-src/data/catalog.ts`);