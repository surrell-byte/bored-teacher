const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = process.cwd();
const read = relativePath => fs.readFileSync(path.join(root, relativePath), 'utf8');

test('Snowball Showdown creates twelve numbered tiles with a balanced mix of surprises', async () => {
  const { createSnowballTiles } = await import('../games/snowball-showdown/game-logic.mjs');
  const tiles = createSnowballTiles(() => 0.5);

  assert.deepEqual(tiles.map(tile => tile.number), Array.from({ length: 12 }, (_, index) => index + 1));
  assert.deepEqual(
    tiles.reduce((counts, tile) => counts.set(tile.outcome, (counts.get(tile.outcome) ?? 0) + 1), new Map()),
    new Map([['hit', 3], ['sneak', 2], ['harmless', 5], ['cocoa', 2]]),
  );
});

test('Snowball Showdown applies hits, sneak attacks, harmless throws, and capped cocoa', async () => {
  const { resolveSnowballOutcome } = await import('../games/snowball-showdown/game-logic.mjs');
  const names = ['Santa', 'Snowman'];

  assert.equal(resolveSnowballOutcome('hit', 0, [5, 5], names).hearts.join(','), '5,4');
  assert.equal(resolveSnowballOutcome('sneak', 0, [5, 5], names).hearts.join(','), '3,5');
  assert.equal(resolveSnowballOutcome('harmless', 0, [5, 5], names).hearts.join(','), '5,5');
  assert.equal(resolveSnowballOutcome('harmless', 0, [5, 5], names).message, 'Harmless snowball! No status change.');
  assert.equal(resolveSnowballOutcome('cocoa', 0, [3, 5], names).hearts.join(','), '4,5');
  assert.equal(resolveSnowballOutcome('cocoa', 0, [5, 5], names).hearts.join(','), '5,5');
  assert.throws(() => resolveSnowballOutcome('unknown', 0, [5, 5], names), /Unknown snowball outcome/);
});

test('Snowball Showdown is registered in the Christmas Collection and opens its How to Play screen before a match', () => {
  const constants = read('constants/index.ts');
  const catalog = read('games/catalog.data.ts');
  const components = read('games/catalog.components.tsx');
  const game = read('games/snowball-showdown/SnowballShowdown.jsx');

  assert.match(constants, /'snowballshowdown'/);
  assert.match(catalog, /snowballshowdown:\s*\{[\s\S]*?name:\s*"Snowball Showdown"[\s\S]*?badge:\s*"2 Players"[\s\S]*?hasComponent:\s*true/);
  assert.match(components, /snowballshowdown:\s*lazyGame\('snowballshowdown'/);
  assert.match(game, /setScreen\("howto"\)/);
  assert.match(game, /How to play/);
});

test('Snowball Showdown uses character, projectile, and impact sprite sheets in the arena', () => {
  const game = read('games/snowball-showdown/SnowballShowdown.jsx');
  const styles = read('games/snowball-showdown/snowball-showdown.css');
  const spriteFiles = [
    'santa-idle.webp',
    'girl-idle.webp',
    'santa-throw.webp',
    'girl-throw.webp',
    'santa-hit.webp',
    'girl-hit.webp',
    'santa-celebrate.webp',
    'girl-celebrate.webp',
    'snowball.webp',
    'impact.webp',
  ];
  const mrsClausSprites = [
    'santa-run-mrs-claus-run-1.webp',
    'santa-run-mrs-claus-duck.webp',
    'santa-run-mrs-claus-jump.webp',
  ];

  for (const filename of spriteFiles) {
    assert.ok(fs.existsSync(path.join(root, 'public/assets/games/snowball-showdown', filename)), `${filename} should exist`);
  }
  for (const filename of mrsClausSprites) {
    assert.ok(fs.existsSync(path.join(root, 'public/assets/games/santa-run', filename)), `${filename} should exist`);
  }
  assert.match(game, /name: "Mrs\. Claus"/);
  assert.match(game, /name: "Snowballer"/);
  assert.match(game, /aria-pressed=\{characterIds\[index\] === character\.id\}/);
  assert.match(game, /className="ss-arena"/);
  assert.ok(game.indexOf('className="ss-tile-board"') < game.indexOf('className="ss-arena"'));
  assert.match(game, /className="ss-arena-still"/);
  assert.match(game, /className="ss-character"/);
  assert.match(game, /ss-projectile-from-/);
  assert.match(styles, /@keyframes ss-projectile-right/);
  assert.match(styles, /@keyframes ss-sprite-frames/);
});
