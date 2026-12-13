import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const read = relativePath => fs.readFileSync(path.join(root, relativePath), 'utf8');
const optimizedBackground = path.join(root, 'public/assets/.optimized/images/plain-bg.webp');
const backgroundBytes = fs.statSync(optimizedBackground).size;
const serviceWorker = read('public/sw.js');
const head = read('app/head.tsx');
const backgrounds = read('components/AppBackground.tsx');
const publicRoot = path.join(root, 'public');
const maxBackgroundBytes = 20 * 1024;
const spriteRoot = path.join(publicRoot, 'games/pac-duel/sprites');
const maxSpriteBytes = 640 * 1024;
const maxSpriteTotalBytes = 3.5 * 1024 * 1024;

function collectPngs(dir, files = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) collectPngs(file, files);
    else if (path.extname(entry.name).toLowerCase() === '.png') files.push(file);
  }
  return files;
}

function collectWebps(dir, files = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) collectWebps(file, files);
    else if (path.extname(entry.name).toLowerCase() === '.webp') files.push(file);
  }
  return files;
}

const unconvertedPngs = collectPngs(publicRoot)
  .filter(file => !/^icons\/app-icon-\d+\.png$/i.test(path.relative(publicRoot, file)));
const spriteFiles = collectWebps(spriteRoot);
const oversizedSprites = spriteFiles.filter(file => fs.statSync(file).size > maxSpriteBytes);
const spriteBytes = spriteFiles.reduce((total, file) => total + fs.statSync(file).size, 0);

if (backgroundBytes > maxBackgroundBytes) {
  throw new Error(`Optimized app background is ${backgroundBytes} bytes; maximum is ${maxBackgroundBytes}.`);
}

if (spriteFiles.length === 0 || oversizedSprites.length > 0 || spriteBytes > maxSpriteTotalBytes) {
  const details = oversizedSprites
    .map(file => `${path.relative(publicRoot, file)} (${fs.statSync(file).size} bytes)`)
    .join('\n');
  throw new Error(
    `Pac Duel WebP sprite budget exceeded: ${spriteBytes} / ${maxSpriteTotalBytes} total bytes; `
    + `each sprite must be at most ${maxSpriteBytes} bytes.${details ? `\n${details}` : ''}`,
  );
}

if (unconvertedPngs.length > 0) {
  throw new Error(`PNG assets must be converted to WebP; only PWA app icons may remain PNG:\n${unconvertedPngs.join('\n')}`);
}

if (!/replace\(\/\\\.\(\?:png\|jpe\?g\)\$\/i, '\.webp'\)/.test(serviceWorker)) {
  throw new Error('The service worker must rewrite PNG and JPEG images to their optimized WebP paths.');
}

if (!/if \(!isPublicAsset && !isLegacyPng\) return;/.test(serviceWorker) || /_next\/static/.test(serviceWorker)) {
  throw new Error('The service worker must not cache Next.js chunks, which can become stale across builds.');
}

if (/rel="preload"[^>]*as="image"/.test(head)) {
  throw new Error('Page-specific images must not be preloaded globally on every route.');
}

if (/\/assets\/images\/plain-bg\.png/.test(backgrounds)) {
  throw new Error('App backgrounds must use the optimized WebP instead of the original PNG.');
}

console.log(
  `Performance budgets passed: app background ${backgroundBytes} / ${maxBackgroundBytes} bytes; `
  + `Pac Duel sprites ${spriteBytes} / ${maxSpriteTotalBytes} bytes; PNG assets are WebP (except PWA icons); `
  + 'global image preloads are disabled.',
);
