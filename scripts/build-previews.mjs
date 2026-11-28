import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';

const manifestPath = path.resolve('scripts/previews-manifest.json');
const outDir = path.resolve('public/media/previews');
const tmpDir = path.join(os.tmpdir(), 'flight-pack-previews');

if (!fs.existsSync(manifestPath)) {
  console.error('❌ חסר scripts/previews-manifest.json');
  process.exit(1);
}

fs.mkdirSync(outDir, { recursive: true });
fs.mkdirSync(tmpDir, { recursive: true });

let items = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
const forceAll = process.argv.includes('--force');
const useSections = process.argv.includes('--sections');

// Optional filters: --only=id1,id2 · --route=lax-jfk|mia-cdg|sfo-hnd|lhr-cai
const onlyArg = process.argv.find((a) => a.startsWith('--only='))?.split('=')[1];
const routeArg = process.argv.find((a) => a.startsWith('--route='))?.split('=')[1];
if (onlyArg) {
  const ids = onlyArg.split(',').map((s) => s.trim());
  items = items.filter((i) => ids.includes(i.id));
}
if (routeArg) {
  const { loadCatalogItems } = await import('./lib/catalog.mjs');
  const { itemsForRoute } = await import('./lib/routes.mjs');
  const routeIds = new Set(itemsForRoute(loadCatalogItems(), routeArg).map((i) => i.id));
  items = items.filter((i) => routeIds.has(i.id));
}

const summary = { built: [], skippedExisting: [], noUrl: [], failed: [] };

for (const item of items) {
  const outFile = path.join(outDir, `${item.id}.mp4`);
  const tmpSource = path.join(tmpDir, `${item.id}-source.mp4`);

  if (!item.youtubeUrl) {
    console.log(`⏭️  [${item.id}] אין youtubeUrl — מדלג`);
    summary.noUrl.push(item.id);
    continue;
  }

  if (fs.existsSync(outFile) && !forceAll) {
    console.log(`✅ [${item.id}] כבר קיים (${item.id}.mp4) — מדלג`);
    summary.skippedExisting.push(item.id);
    continue;
  }

  const startSec = Number.isFinite(Number(item.startSec)) ? Math.max(0, Number(item.startSec)) : 15;
  const rawDuration = Number.isFinite(Number(item.durationSec)) ? Number(item.durationSec) : 9;
  const durationSec = Math.min(12, Math.max(7, rawDuration));

  console.log(`🎬 [${item.id}] מוריד וחותך (${durationSec}s מ- ${startSec}s): ${item.youtubeUrl}`);

  try {
    if (fs.existsSync(tmpSource)) {
      fs.unlinkSync(tmpSource);
    }

    // 1. הורדה מקומית דרך yt-dlp (מונע 403 מול ffmpeg)
    execFileSync(
      'yt-dlp',
      [
        '-f',
        'bestvideo[height<=720][ext=mp4]/best[height<=720][ext=mp4]/best[ext=mp4]/best',
        '--merge-output-format',
        'mp4',
        '-o',
        tmpSource,
        '--no-warnings',
        // --sections: download only the needed slice (for very long videos that time out otherwise)
        ...(useSections ? ['--download-sections', `*${startSec}-${startSec + durationSec + 3}`] : []),
        item.youtubeUrl,
      ],
      { stdio: 'pipe', timeout: useSections ? 180000 : 90000 }
    );

    if (!fs.existsSync(tmpSource)) {
      throw new Error('קובץ המקור הזמני לא נוצר');
    }

    // 2. חיתוך מקומי מהיר ושקט ב-ffmpeg
    execFileSync(
      'ffmpeg',
      [
        '-y',
        '-ss',
        String(useSections ? 0 : startSec),
        '-i',
        tmpSource,
        '-t',
        String(durationSec),
        '-vf',
        'scale=1280:720:force_original_aspect_ratio=decrease,pad=1280:720:(ow-iw)/2:(oh-ih)/2',
        '-c:v',
        'libx264',
        '-preset',
        'fast',
        '-crf',
        '24',
        '-an',
        outFile,
      ],
      { stdio: 'pipe', timeout: 60000 }
    );

    console.log(`   💾 נשמר בהצלחה: public/media/previews/${item.id}.mp4`);
    summary.built.push(item.id);
  } catch (err) {
    console.log(`   ❌ נכשל עבור [${item.id}]: ${err.message}`);
    summary.failed.push(item.id);
  } finally {
    if (fs.existsSync(tmpSource)) {
      try {
        fs.unlinkSync(tmpSource);
      } catch {
        // מתעלם משגיאת ניקוי קובץ זמני
      }
    }
  }
}

console.log('\n🏁 סיום עיבוד הקליפים.');
console.log(`built: ${summary.built.length} · skipped (already exist): ${summary.skippedExisting.length} · no URL: ${summary.noUrl.length} · failed: ${summary.failed.length}`);
if (summary.noUrl.length) console.log(`no URL (run find-previews / add manually): ${summary.noUrl.join(', ')}`);
if (summary.failed.length) console.log(`failed (retry with --only=<id> --force): ${summary.failed.join(', ')}`);
console.log('next: node scripts/wire-previews.mjs');