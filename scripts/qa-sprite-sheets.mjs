import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const root = process.cwd();
const assetRoot = path.join(root, 'public/assets/games');
const resultsRoot = path.join(root, 'qa-results/sprite-previews');
const maxFrameBytes = 300 * 1024;
const maxGameBytes = 2 * 1024 * 1024;
const tileWidth = 180;
const tileHeight = 160;
const findings = [];
const reports = [];

async function findManifests(dir, result = []) {
  for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) await findManifests(file, result);
    else if (entry.name === 'sprite-manifest.json') result.push(file);
  }
  return result;
}

async function getAlphaBounds(image, left, width, height) {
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
  if (maxX < 0) return null;
  return { width: maxX - minX + 1, height: maxY - minY + 1 };
}

async function hasAlphaWithinHorizontalPadding(image, left, width, height, padding) {
  const { data, info } = await sharp(image)
    .extract({ left, top: 0, width, height })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  for (let y = 0; y < info.height; y += 1) {
    for (let x = 0; x < padding; x += 1) {
      if (data[(y * info.width + x) * 4 + 3] > 4
        || data[(y * info.width + info.width - 1 - x) * 4 + 3] > 4) return true;
    }
  }
  return false;
}

async function getNarrowEdgeAlphaFragments(image, left, width, height) {
  const { data, info } = await sharp(image)
    .extract({ left, top: 0, width, height })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const columnCounts = Array(width).fill(0);

  for (let y = 0; y < info.height; y += 1) {
    for (let x = 0; x < info.width; x += 1) {
      if (data[(y * info.width + x) * 4 + 3] > 4) columnCounts[x] += 1;
    }
  }

  const maxColumnCount = Math.max(...columnCounts);
  const threshold = Math.max(15, maxColumnCount * 0.07);
  const fragments = [];
  let start = -1;

  for (let x = 0; x <= width; x += 1) {
    const occupied = x < width && columnCounts[x] >= threshold;
    if (occupied && start < 0) start = x;
    if (!occupied && start >= 0) {
      const end = x - 1;
      const runMax = Math.max(...columnCounts.slice(start, x));
      const touchesEdge = start <= 1 || end >= width - 2;
      if (touchesEdge && end - start + 1 >= 3 && end - start + 1 <= 12
        && runMax < maxColumnCount * 0.15) {
        fragments.push({ start, end });
      }
      start = -1;
    }
  }
  return fragments;
}

async function makePreview(gameId, sheetName, actionName, frameIndexes, frames, dir) {
  const width = Math.max(1, frameIndexes.length) * tileWidth;
  const height = tileHeight + 28;
  const composites = [];

  for (let position = 0; position < frameIndexes.length; position += 1) {
    const index = frameIndexes[position];
    const frame = frames[index];
    if (!frame) continue;

    const outputPath = path.join(dir, frame.output);
    const resized = await sharp(outputPath)
      .resize(tileWidth - 20, tileHeight - 24, { fit: 'contain' })
      .png()
      .toBuffer();
    const top = Buffer.from(
      `<svg width="${tileWidth}" height="${height}"><rect width="100%" height="100%" fill="#202738"/>`
      + `<text x="10" y="${height - 7}" fill="#f8fafc" font-size="16" font-family="sans-serif">${actionName} · ${index}</text></svg>`,
    );
    composites.push({ input: top, left: position * tileWidth, top: 0 });
    composites.push({ input: resized, left: position * tileWidth + 10, top: 8 });
  }

  const previewDir = path.join(resultsRoot, gameId);
  await fs.mkdir(previewDir, { recursive: true });
  await sharp({
    create: { width, height, channels: 4, background: '#202738' },
  })
    .composite(composites)
    .png()
    .toFile(path.join(previewDir, `${sheetName}-${actionName}.png`));
}

for (const manifestPath of await findManifests(assetRoot)) {
  const relativeManifest = path.relative(root, manifestPath);
  let manifest;
  try {
    manifest = JSON.parse(await fs.readFile(manifestPath, 'utf8'));
  } catch (error) {
    findings.push(`${relativeManifest}: invalid JSON (${error.message})`);
    continue;
  }

  const dir = path.dirname(manifestPath);
  const gameReport = { gameId: manifest.gameId, manifest: relativeManifest, sheets: {} };
  let gameBytes = 0;

  for (const [sheetName, sheet] of Object.entries(manifest.sheets ?? {})) {
    const sourcePath = path.join(dir, sheet.file);
    let metadata;
    try {
      metadata = await sharp(sourcePath).metadata();
    } catch (error) {
      findings.push(`${manifest.gameId}/${sheetName}: unreadable source ${sheet.file} (${error.message})`);
      continue;
    }

    const expectedSize = sheet.sourceSize ?? manifest.sourceSize ?? {};
    if (metadata.width !== expectedSize.width || metadata.height !== expectedSize.height) {
      findings.push(
        `${manifest.gameId}/${sheetName}: source is ${metadata.width}x${metadata.height}; `
        + `manifest expects ${expectedSize.width}x${expectedSize.height}`,
      );
      continue;
    }

    const frames = sheet.frames ?? [];
    if (frames.length === 0) findings.push(`${manifest.gameId}/${sheetName}: no source frames declared`);
    const grid = sheet.grid;
    if (grid) {
      if (!Number.isInteger(grid.columns) || grid.columns < 1
        || !Number.isInteger(grid.cellWidth) || grid.cellWidth < 1
        || !Number.isInteger(grid.cellHeight) || grid.cellHeight < 1
        || !Number.isInteger(grid.horizontalPadding) || grid.horizontalPadding < 1
        || grid.horizontalPadding * 2 >= grid.cellWidth) {
        findings.push(
          `${manifest.gameId}/${sheetName}: grid columns, cellWidth, cellHeight, and horizontalPadding must be valid positive integers`,
        );
      } else {
        if (metadata.width !== grid.columns * grid.cellWidth) {
          findings.push(
            `${manifest.gameId}/${sheetName}: grid is ${grid.columns}x${grid.cellWidth}px but source width is ${metadata.width}px`,
          );
        }
        if (metadata.height !== grid.cellHeight) {
          findings.push(
            `${manifest.gameId}/${sheetName}: grid cell height is ${grid.cellHeight}px but source height is ${metadata.height}px`,
          );
        }
        if (frames.length !== grid.columns) {
          findings.push(
            `${manifest.gameId}/${sheetName}: grid has ${grid.columns} cells but ${frames.length} frames are declared`,
          );
        }
        for (const [index, frame] of frames.entries()) {
          if (frame.sourceX !== index * grid.cellWidth || frame.sourceWidth !== grid.cellWidth) {
            findings.push(
              `${manifest.gameId}/${sheetName}: frame ${index} must use grid cell `
              + `${index * grid.cellWidth}-${(index + 1) * grid.cellWidth - 1}`,
            );
          }
        }
      }
    }
    let previousEnd = -1;
    const frameReports = [];

    for (const [index, frame] of frames.entries()) {
      const { sourceX, sourceWidth, output } = frame;
      if (!Number.isInteger(sourceX) || !Number.isInteger(sourceWidth)
        || sourceX < 0 || sourceWidth < 1 || sourceX + sourceWidth > metadata.width) {
        findings.push(`${manifest.gameId}/${sheetName}: invalid source rect for frame ${index}`);
        continue;
      }
      if (sourceX < previousEnd) {
        findings.push(`${manifest.gameId}/${sheetName}: frame ${index} overlaps the preceding frame source rect`);
      }
      previousEnd = sourceX + sourceWidth;
      if (typeof output !== 'string' || output.startsWith('/') || output.split(/[\\/]/).includes('..')) {
        findings.push(`${manifest.gameId}/${sheetName}: unsafe output path for frame ${index}`);
        continue;
      }

      const expectedBounds = await getAlphaBounds(sourcePath, sourceX, sourceWidth, metadata.height);
      if (!expectedBounds) {
        findings.push(`${manifest.gameId}/${sheetName}: source frame ${index} is blank`);
        continue;
      }
      if (grid && Number.isInteger(grid.horizontalPadding) && grid.horizontalPadding > 0
        && grid.horizontalPadding * 2 < sourceWidth
        && await hasAlphaWithinHorizontalPadding(
          sourcePath,
          sourceX,
          sourceWidth,
          metadata.height,
          grid.horizontalPadding,
        )) {
        findings.push(
          `${manifest.gameId}/${sheetName}: frame ${index} has visible pixels within its `
          + `${grid.horizontalPadding}px horizontal grid padding`,
        );
      }
      const edgeFragments = await getNarrowEdgeAlphaFragments(
        sourcePath,
        sourceX,
        sourceWidth,
        metadata.height,
      );
      for (const fragment of edgeFragments) {
        findings.push(
          `${manifest.gameId}/${sheetName}: frame ${index} has a small alpha fragment at source edge `
          + `(${fragment.start}-${fragment.end}); review its crop bounds`,
        );
      }

      const outputPath = path.join(dir, output);
      let outputMetadata;
      try {
        outputMetadata = await sharp(outputPath).metadata();
      } catch {
        findings.push(`${manifest.gameId}/${sheetName}: missing generated frame ${output}`);
        continue;
      }
      if (outputMetadata.width !== expectedBounds.width || outputMetadata.height !== expectedBounds.height) {
        findings.push(
          `${manifest.gameId}/${sheetName}: ${output} is ${outputMetadata.width}x${outputMetadata.height}; `
          + `tight alpha crop should be ${expectedBounds.width}x${expectedBounds.height}`,
        );
      }

      const bytes = (await fs.stat(outputPath)).size;
      gameBytes += bytes;
      if (bytes > maxFrameBytes) {
        findings.push(`${manifest.gameId}/${sheetName}: ${output} is ${bytes} bytes; limit is ${maxFrameBytes}`);
      }
      frameReports.push({ index, output, ...expectedBounds, bytes });
    }

    const actions = sheet.actions ?? {};
    for (const [actionName, indexes] of Object.entries(actions)) {
      if (!Array.isArray(indexes) || indexes.length === 0) {
        findings.push(`${manifest.gameId}/${sheetName}: action "${actionName}" has no frames`);
        continue;
      }
      const minimum = sheet.minimumFrames?.[actionName] ?? 1;
      if (indexes.length < minimum) {
        findings.push(`${manifest.gameId}/${sheetName}: action "${actionName}" needs at least ${minimum} frames`);
      }
      for (const index of indexes) {
        if (!Number.isInteger(index) || index < 0 || index >= frames.length) {
          findings.push(`${manifest.gameId}/${sheetName}: action "${actionName}" references invalid frame ${index}`);
        }
      }
      if (indexes.every(index => Number.isInteger(index) && index >= 0 && index < frames.length)) {
        const validIndexes = indexes.filter(index => frameReports.some(frame => frame.index === index));
        if (validIndexes.length) {
          await makePreview(manifest.gameId, sheetName, actionName, validIndexes, frames, dir);
        }
      }
    }
    if (Object.keys(actions).length === 0) {
      findings.push(`${manifest.gameId}/${sheetName}: action-to-frame mapping is missing`);
    }

    gameReport.sheets[sheetName] = { file: sheet.file, actions, frames: frameReports };
  }

  if (!manifest.gameId) findings.push(`${relativeManifest}: gameId is required`);
  if (gameBytes > maxGameBytes) {
    findings.push(`${manifest.gameId}: generated sprites total ${gameBytes} bytes; limit is ${maxGameBytes}`);
  }
  reports.push({ ...gameReport, generatedBytes: gameBytes });
}

if (reports.length === 0) findings.push('No sprite manifests were found under public/assets/games.');

await fs.mkdir(path.dirname(resultsRoot), { recursive: true });
await fs.writeFile(
  path.join(root, 'qa-results/sprite-sheet-audit.json'),
  JSON.stringify({ generatedAt: new Date().toISOString(), findings, reports }, null, 2),
);

if (findings.length) {
  console.error(`Sprite sheet audit: ${findings.length} finding(s)`);
  for (const finding of findings) console.error(`- ${finding}`);
  process.exitCode = 1;
} else {
  console.log(`Sprite sheet audit: ${reports.length} manifest(s) passed`);
  console.log(`Visual contact sheets: ${path.relative(root, resultsRoot)}`);
}
