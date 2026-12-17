import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const root = process.cwd();
const assetRoot = path.join(root, 'public/assets/games');

async function findManifests(dir, result = []) {
  for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) await findManifests(file, result);
    else if (entry.name === 'sprite-manifest.json') result.push(file);
  }
  return result;
}

async function alphaBounds(image, left, width, height) {
  const { data, info } = await sharp(image)
    .extract({ left, top: 0, width, height })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < info.height; y += 1) {
    for (let x = 0; x < info.width; x += 1) {
      if (data[(y * info.width + x) * 4 + 3] > 4) {
        minX = Math.min(minX, x);
        minY = Math.min(minY, y);
        maxX = Math.max(maxX, x);
        maxY = Math.max(maxY, y);
      }
    }
  }

  if (maxX < 0) throw new Error(`Sprite frame at x=${left} has no visible pixels.`);
  return { left: left + minX, top: minY, width: maxX - minX + 1, height: maxY - minY + 1 };
}

for (const manifestPath of await findManifests(assetRoot)) {
  const manifest = JSON.parse(await fs.readFile(manifestPath, 'utf8'));
  const dir = path.dirname(manifestPath);

  for (const [sheetName, sheet] of Object.entries(manifest.sheets ?? {})) {
    const sourcePath = path.join(dir, sheet.file);
    const metadata = await sharp(sourcePath).metadata();
    const sourceSize = sheet.sourceSize ?? manifest.sourceSize;
    const quality = sheet.quality ?? 92;
    if (!Number.isInteger(quality) || quality < 1 || quality > 100) {
      throw new Error(`${manifest.gameId}/${sheetName}: quality must be an integer from 1 to 100.`);
    }
    if (metadata.width !== sourceSize?.width || metadata.height !== sourceSize?.height) {
      throw new Error(
        `${manifest.gameId}/${sheetName}: expected source ${sourceSize?.width}x${sourceSize?.height}, `
        + `got ${metadata.width}x${metadata.height}.`,
      );
    }

    for (const frame of sheet.frames ?? []) {
      if (!Number.isInteger(frame.sourceX) || !Number.isInteger(frame.sourceWidth)
        || frame.sourceX < 0 || frame.sourceWidth < 1
        || frame.sourceX + frame.sourceWidth > metadata.width) {
        throw new Error(`${manifest.gameId}/${sheetName}: invalid source region for ${frame.output}.`);
      }

      const bounds = await alphaBounds(sourcePath, frame.sourceX, frame.sourceWidth, metadata.height);
      const outputPath = path.join(dir, frame.output);
      await fs.mkdir(path.dirname(outputPath), { recursive: true });
      await sharp(sourcePath)
        .extract(bounds)
        .webp({ quality, alphaQuality: 100 })
        .toFile(outputPath);
      console.log(`${manifest.gameId}/${sheetName}: ${frame.output} ${bounds.width}x${bounds.height}`);
    }
  }
}
