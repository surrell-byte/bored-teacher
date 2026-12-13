const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');

test('Flagmaster avoids an undefined ThemeToggle reference', () => {
  const flagmaster = fs.readFileSync(path.join(root, 'games/flagmaster/Flagmaster.jsx'), 'utf8');
  assert.doesNotMatch(flagmaster, /\bThemeToggle\b/);
});

test('Flagmaster welcome screen compacts for short landscape viewports', () => {
  const flagmaster = fs.readFileSync(path.join(root, 'games/flagmaster/Flagmaster.jsx'), 'utf8');
  const compactLayout = flagmaster.match(/@media \(max-height:480px\) and \(orientation:landscape\) \{([\s\S]*?)\n\}/)?.[1];

  assert.ok(compactLayout, 'short landscape styles should exist');
  assert.match(compactLayout, /\.fm-screen\.fm-welcome-screen \.fm-btn-expedition \{ padding:8px 16px; \}/);
  assert.match(compactLayout, /\.fm-screen\.fm-welcome-screen \.fm-welcome-flags/);
});

test('Flagmaster locked regions keep readable contrast', () => {
  const flagmaster = fs.readFileSync(path.join(root, 'games/flagmaster/Flagmaster.jsx'), 'utf8');

  assert.match(flagmaster, /\.fm-region-btn \{[^}]*color: var\(--theme-body-text\);[^}]*opacity:\.82;/);
  assert.match(flagmaster, /\.fm-region-meta \{[^}]*color: var\(--theme-body-text\);/);
});
