const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');
const componentPath = path.join(root, 'games/santa-hidden-treasure/SantasHiddenTreasure.jsx');
const stylesPath = path.join(root, 'games/santa-hidden-treasure/santasHiddenTreasure.css');
const gameRoutePath = path.join(root, 'app/games/[game]/page.tsx');
const globalStylesPath = path.join(root, 'app/globals.css');

test('Santa’s Hidden Treasure offers complete Thai and Chinese question translations', () => {
  const component = fs.readFileSync(componentPath, 'utf8');
  const gameRoute = fs.readFileSync(gameRoutePath, 'utf8');
  const translationSource = component.match(/const QUESTION_TRANSLATIONS = \{([\s\S]*?)\n\};/);

  assert.ok(translationSource, 'question translations should be defined');

  const localeBlocks = [
    translationSource[1].match(/  th: \[([\s\S]*?)\n  \],\n  zh:/),
    translationSource[1].match(/  zh: \[([\s\S]*)/),
  ];

  for (const [locale, match] of [['Thai', localeBlocks[0]], ['Chinese', localeBlocks[1]]]) {
    assert.ok(match, `${locale} question translations should be present`);
    const questions = [...match[1].matchAll(/\{ prompt: '[^']*', answers: \[([^\]]*)\] \}/g)];
    assert.equal(questions.length, 28, `${locale} should translate every question`);
    assert.ok(questions.every(([, answers]) => [...answers.matchAll(/'[^']*'/g)].length === 3),
      `${locale} should translate all three choices for every question`);
  }

  assert.match(gameRoute, /<option value="th">ภาษาไทย<\/option>/);
  assert.match(gameRoute, /<option value="zh">简体中文<\/option>/);
});

test('Santa’s Hidden Treasure puts accessible icon-only controls in the GameShell navbar', () => {
  const component = fs.readFileSync(componentPath, 'utf8');
  const gameRoute = fs.readFileSync(gameRoutePath, 'utf8');
  const globalStyles = fs.readFileSync(globalStylesPath, 'utf8');

  assert.doesNotMatch(component, /LanguagePicker|className="sht-header"/);
  assert.match(gameRoute, /className="game-shell-topbar-stats sht-navbar-controls"/);
  assert.match(gameRoute, /className="game-shell-header-action sht-navbar-language"/);
  assert.match(gameRoute, /className="game-shell-header-action sht-navbar-icon-action"/);
  assert.match(gameRoute, /aria-label=\{santaNavbarCopy\.language\}/);
  assert.match(gameRoute, /aria-label=\{santaNavbarCopy\.newGame\}/);
  assert.match(gameRoute, /\{\.\.\.\(isSantaHiddenTreasure \? \{ language: santaLanguage \} : \{\}\)\}/);
  assert.match(gameRoute, /className="game-shell-header-action sht-navbar-icon-action"[\s\S]*?<svg aria-hidden="true"/);
  assert.match(gameRoute, /window\.dispatchEvent\(new Event\('santa-hidden-treasure:new-game'\)\)/);
  assert.match(component, /window\.addEventListener\('santa-hidden-treasure:new-game'/);
  assert.match(globalStyles, /\.game-shell--santashiddentreasure \.sht-navbar-language > select\s*\{[^}]*opacity:\s*0/);
});

test('Santa’s Hidden Treasure numbers every hat and omits duplicate game headings and mode kickers', () => {
  const component = fs.readFileSync(componentPath, 'utf8');

  assert.match(component, /className="sht-hat-number" aria-hidden="true">\{index \+ 1\}<\/span>/);
  assert.equal((component.match(/(?:revealed|chooseHat):.*formatHatNumber\(number\)/g) ?? []).length, 6);
  assert.doesNotMatch(component, /className="sht-header-title"/);
  assert.doesNotMatch(component, /ESL mode · answer · discover|Regular mode · pick · discover/);
});

test('Santa’s Hidden Treasure shows English with the selected question and answer translation', () => {
  const component = fs.readFileSync(componentPath, 'utf8');

  assert.match(component, /<span>\{currentQuestion\.prompt\}<\/span>/);
  assert.match(component, /currentQuestion\.translations\[language\]\?\.prompt/);
  assert.match(component, /<span>\{answer\.en\}<\/span>/);
  assert.match(component, /<span className="sht-secondary-translation" lang=\{language\}>\s*\{getAnswerText\(answer\)\}/);
});

test('Santa’s Hidden Treasure uses 30 hats, the requested prize mix, and a portrait regular-mode 4-by-8 layout', () => {
  const component = fs.readFileSync(componentPath, 'utf8');
  const styles = fs.readFileSync(stylesPath, 'utf8');
  const logic = fs.readFileSync(path.join(root, 'games/santa-hidden-treasure/santaHiddenTreasureLogic.mjs'), 'utf8');

  assert.match(logic, /export const HAT_COUNT = 30;/);
  assert.match(logic, /export const HIDDEN_CANE_COUNT = 12;/);
  assert.match(logic, /export const HIDDEN_BOMB_COUNT = 7;/);
  assert.match(logic, /export const HIDDEN_EMPTY_COUNT = 5;/);
  assert.match(logic, /export const HIDDEN_STEAL_COUNT = 6;/);
  assert.match(logic, /export const WINNING_SCORE = 3;/);
  assert.ok(logic.includes("...Array.from({ length: HIDDEN_CANE_COUNT }, () => 'cane')"));
  assert.ok(logic.includes("...Array.from({ length: HIDDEN_BOMB_COUNT }, () => 'bomb')"));
  assert.ok(logic.includes("...Array.from({ length: HIDDEN_EMPTY_COUNT }, () => 'empty')"));
  assert.ok(logic.includes("...Array.from({ length: HIDDEN_STEAL_COUNT }, () => 'steal')"));
  assert.match(component, /if \(result\.winner !== null\)/);
  assert.match(component, /copy\.foundBomb\(currentTeamName, teams\[activeTeam\]\.score > 0\)/);
  assert.match(component, /copy\.stoleCane\(currentTeamName/);
  assert.match(component, /phase === 'answer-wrong'/);
  assert.match(component, /phase === 'answer-correct'/);
  assert.match(component, /setPhase\('answer-correct'\)/);
  assert.match(component, /selectedAnswer === index \? \(index === currentQuestion\.correct \? ' is-correct' : ' is-wrong'\)/);
  assert.match(component, /getTeamName\(team, index\) !== copy\.team\(index \+ 1\)/);
  assert.match(component, /onClick=\{advanceTurn\}/);
  assert.match(component, /onClick=\{continueToPick\}/);
  assert.match(component, /seenInstructionModes\.includes\(playMode\)/);
  assert.match(component, /className="sht-how-to-play-button"/);
  assert.match(component, /className="sht-how-to-play-backdrop"[\s\S]*?role="dialog" aria-modal="true"/);
  assert.match(component, /className="sht-tab-buttons"[^>]*>[\s\S]*?\{copy\.howToPlay\}/);
  assert.match(styles, /\.sht-how-to-play-backdrop\s*\{/);
  assert.doesNotMatch(component, /hatsChecked|of \{formatNumber\(total/);
  assert.match(styles, /grid-template-columns:\s*repeat\(5,\s*minmax\(0,\s*1fr\)\)/);
  assert.match(styles, /grid-template-rows:\s*repeat\(6,\s*minmax\(0,\s*1fr\)\)/);
  assert.match(styles, /grid-template-rows:\s*repeat\(6,\s*auto\)/);
  assert.match(styles, /\.sht-root\[data-play-mode="regular"\] \.sht-hat-field\s*\{[^}]*grid-template-columns:\s*repeat\(4,\s*minmax\(0,\s*1fr\)\);[^}]*grid-template-rows:\s*repeat\(8,\s*auto\)/);
  assert.match(styles, /\.sht-root\[data-play-mode="regular"\] \.sht-hat-field\s*\{[^}]*width:\s*100%/);
  assert.match(styles, /\.sht-root\[data-play-mode="regular"\] \.sht-hat-button:nth-child\(29\)\s*\{ grid-column: 2; \}/);
  assert.match(styles, /\.sht-root\[data-play-mode="regular"\] \.sht-hat-button:nth-child\(30\)\s*\{ grid-column: 3; \}/);
  assert.match(component, /data-play-mode=\{playMode\}/);
  assert.match(component, /className="sht-snowfall"[\s\S]*?santa-run-snowflake\.webp/);
  assert.match(styles, /@keyframes sht-snowfall-fall/);
});

test('Santa’s Hidden Treasure keeps hat sprites as single, padded silhouettes', async () => {
  const { default: sharp } = await import('sharp');

  for (const number of [1, 2, 3]) {
    const spritePath = path.join(root, `public/assets/games/santa-hidden-treasure/santa-hat-${number}.webp`);
    const { data, info } = await sharp(spritePath).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const { width, height, channels } = info;
    const mask = new Uint8Array(width * height);
    const visited = new Uint8Array(width * height);
    const queue = new Int32Array(width * height);

    for (let index = 0; index < mask.length; index += 1) {
      mask[index] = data[index * channels + 3] > 16 ? 1 : 0;
    }

    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        if (x >= 4 && x < width - 4 && y >= 4 && y < height - 4) continue;
        assert.equal(data[(y * width + x) * channels + 3], 0, `hat ${number} should have transparent edge padding`);
      }
    }

    let componentCount = 0;
    for (let start = 0; start < mask.length; start += 1) {
      if (!mask[start] || visited[start]) continue;
      componentCount += 1;
      let head = 0;
      let tail = 0;
      visited[start] = 1;
      queue[tail++] = start;

      while (head < tail) {
        const pixel = queue[head++];
        const x = pixel % width;
        const y = Math.floor(pixel / width);
        for (let offsetY = -1; offsetY <= 1; offsetY += 1) {
          for (let offsetX = -1; offsetX <= 1; offsetX += 1) {
            if (offsetX === 0 && offsetY === 0) continue;
            const neighborX = x + offsetX;
            const neighborY = y + offsetY;
            if (neighborX < 0 || neighborX >= width || neighborY < 0 || neighborY >= height) continue;
            const neighbor = neighborY * width + neighborX;
            if (!mask[neighbor] || visited[neighbor]) continue;
            visited[neighbor] = 1;
            queue[tail++] = neighbor;
          }
        }
      }
    }

    assert.equal(componentCount, 1, `hat ${number} should not contain detached opaque spill`);
  }
});

test('Santa’s Hidden Treasure starts on responsive splash art and sends Play to game setup', () => {
  const component = fs.readFileSync(componentPath, 'utf8');
  const styles = fs.readFileSync(stylesPath, 'utf8');
  const catalog = fs.readFileSync(path.join(root, 'games/catalog.data.ts'), 'utf8');

  assert.match(component, /const \[screen, setScreen\] = useState\(startAtMenu \? 'welcome' : 'splash'\)/);
  assert.match(component, /<source media="\(\s*orientation:\s*portrait\s*\)" srcSet="\/assets\/games\/santa-hidden-treasure\/splash-portrait\.webp"\s*\/>/);
  assert.match(component, /src="\/assets\/games\/santa-hidden-treasure\/splash-landscape\.webp"/);
  assert.match(component, /aria-label=\{copy\.play\}[\s\S]*?onClick=\{\(\) => setScreen\('welcome'\)\}/);
  assert.match(component, /setScreen\('splash'\)/);
  assert.match(styles, /\.sht-splash-art img \{ object-fit: cover; \}/);
  assert.match(catalog, /santashiddentreasure:\s*\{[\s\S]*?cover:\s*"\/assets\/covers\/santa-hidden-treasure-cover\.webp"/);

  for (const asset of [
    'public/assets/games/santa-hidden-treasure/splash-landscape.webp',
    'public/assets/games/santa-hidden-treasure/splash-portrait.webp',
    'public/assets/covers/santa-hidden-treasure-cover.webp',
    'public/assets/.optimized/covers/santa-hidden-treasure-cover-card.webp',
  ]) {
    assert.ok(fs.existsSync(path.join(root, asset)), `${asset} should exist`);
  }
});
