import { chromium } from '@playwright/test';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const baseUrl = process.env.QA_BASE_URL || 'http://localhost:3000';
const viewports = [
  { name: 'mobile', width: 390, height: 844 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'desktop-short', width: 1424, height: 768 },
  { name: 'short-landscape', width: 844, height: 390 },
  { name: 'compact-landscape', width: 1006, height: 466 },
];
const activeViewports = process.env.QA_VIEWPORT
  ? viewports.filter((viewport) => viewport.name === process.env.QA_VIEWPORT)
  : viewports;
const gameFilter = process.env.QA_GAME_IDS
  ? new Set(process.env.QA_GAME_IDS.split(',').map((id) => id.trim()).filter(Boolean))
  : null;
const resultsDir = new URL('../qa-results/', import.meta.url);
const screenshotsDir = new URL('../qa-results/gameplay-screenshots/', import.meta.url);

function parseSet(source, name) {
  const contents = source.match(new RegExp(`${name}\\s*=\\s*new Set\\(\\[([\\s\\S]*?)\\]\\)`))?.[1] ?? '';
  return new Set([...contents.matchAll(/'([^']+)'/g)].map((match) => match[1]));
}

function parseCatalogIds(source) {
  const contents = source.match(/GAME_CATALOG[^{}]*=\s*\{([\s\S]*?)\n\};/)?.[1] ?? '';
  return [...contents.matchAll(/^  (\w+):\s*\{/gm)].map((match) => match[1]);
}

async function waitForServer(timeoutMs = 30_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      if ((await fetch(baseUrl)).ok) return;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error(`QA server did not become ready at ${baseUrl}`);
}

async function waitForGameReady(page) {
  await page.waitForFunction(
    () => {
      const state = window;
      const text = document.body.innerText;
      if (/(?:checking game access|loading\b)/i.test(text)) {
        state.__gameplayQaReadySince = 0;
        return false;
      }
      state.__gameplayQaReadySince ||= performance.now();
      return performance.now() - state.__gameplayQaReadySince >= 600;
    },
    null,
    { timeout: 30_000 },
  );
}

async function waitForVisualTransitions(page) {
  await page.evaluate(async () => {
    const transitions = document.getAnimations({ subtree: true }).filter((animation) => {
      const endTime = animation.effect?.getComputedTiming().endTime;
      return animation.playState === 'running' && Number.isFinite(endTime) && endTime <= 1_000;
    });
    await Promise.all(transitions.map((animation) => animation.finished.catch(() => {})));
  });
}

async function clickFirstVisible(locator) {
  const count = await locator.count();
  for (let index = 0; index < count; index += 1) {
    const candidate = locator.nth(index);
    if (await candidate.isVisible() && await candidate.isEnabled()) {
      await candidate.click({ force: true, timeout: 2_000 });
      return true;
    }
  }
  return false;
}

async function clickStartControl(page, control) {
  let clicked = false;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      await control.click({ force: true, timeout: 2_000 });
      clicked = true;
      break;
    } catch (error) {
      if (!(await control.isVisible().catch(() => false))) break;
      if (attempt === 2) throw error;
      await page.waitForTimeout(150 * (attempt + 1));
    }
  }
  if (!clicked) return false;
  await waitForGameReady(page);
  await waitForVisualTransitions(page);
  return true;
}

async function fillRequiredFields(page, id) {
  const inputs = page.locator(
    'input:not([type="hidden"]):not([type="checkbox"]):not([type="radio"]):not([type="submit"]):not([type="button"]):not([disabled]), textarea:not([disabled])',
  );
  for (let index = 0; index < await inputs.count(); index += 1) {
    const input = inputs.nth(index);
    if (!(await input.isVisible())) continue;
    const value = await input.inputValue().catch(() => '');
    if (value) continue;
    const type = await input.getAttribute('type');
    const placeholder = await input.getAttribute('placeholder');
    const name = id === 'flagmaster' ? 'QA Explorer' : 'QA Player';
    await input.fill(type === 'number' ? '12' : placeholder?.toLowerCase().includes('age') ? '12' : name);
  }
  const selects = page.locator('main select:not([disabled])');
  for (let index = 0; index < await selects.count(); index += 1) {
    const select = selects.nth(index);
    if (!(await select.isVisible()) || await select.inputValue()) continue;
    const option = await select.locator('option:not([value=""])').first().getAttribute('value');
    if (option) await select.selectOption(option);
  }
}

async function startGame(page, id) {
  if (id === 'spellcheckersofasgard') {
    await clickStartControl(page, page.getByRole('button', { name: 'Begin your quest' }));
    await page.getByLabel('Your name').fill('QA Hero');
    await clickStartControl(page, page.getByRole('button', { name: 'Continue' }));
    await clickStartControl(page, page.getByRole('button', { name: 'Enter the Bifrost' }));
    await page.locator('canvas.soag-game-canvas').waitFor({ state: 'visible', timeout: 10_000 });
    return;
  }

  const routeStart = page.locator('.route-game-welcome button.game-shell-primary-action');
  if (await routeStart.count() && await routeStart.first().isEnabled()) {
    await clickStartControl(page, routeStart.first());
  }
  await waitForGameReady(page);

  if (id === 'santarun') {
    const game = page.frameLocator('iframe[title="Santa Run gameplay"]');
    const splashButton = game.locator('#splashGo');
    await splashButton.waitFor({ state: 'visible', timeout: 15_000 });
    await page.waitForTimeout(500);
    await splashButton.evaluate((button) => button.click());
    await game.locator('#splashScreen').waitFor({ state: 'hidden', timeout: 3_000 });
    const nameInput = game.locator('#nameInput');
    if (await nameInput.isVisible()) {
      await nameInput.fill('QA Runner');
      await game.locator('#userContinue').click({ force: true });
    }
    await game.locator('#menuScreen').waitFor({ state: 'visible', timeout: 3_000 });
    await game.locator('#normalModeBtn').click({ force: true });
    await game.locator('#menuScreen').waitFor({ state: 'hidden', timeout: 3_000 });
    await game.locator('body.in-game').waitFor({ state: 'attached', timeout: 10_000 });
    return;
  }

  const startPattern = id === 'colourclash2'
    ? /\b(start|play|begin|launch|continue|next|single player|1 player|two players|2 players)\b/i
    : /\b(start|play|begin|launch|continue|single player|1 player|two players|2 players)\b/i;
  const excludedPattern = /\b(pause|sound|mute|menu|exit|restart|fullscreen|record|settings|help|theme|back|close)\b/i;
  if (id === 'flagmaster') {
    const expeditionStart = page.getByRole('button', { name: /Begin Expedition/i });
    if (await clickFirstVisible(expeditionStart)) {
      await fillRequiredFields(page, id);
      await clickFirstVisible(page.getByRole('button', { name: /Issue Passport/i }));
      await page.waitForTimeout(150);
      await clickFirstVisible(page.getByRole('button', { name: /Enter Mission Map/i }));
      await page.waitForTimeout(150);
      await clickFirstVisible(page.locator('.fm-region-btn.fm-region-unlocked'));
      await page.waitForTimeout(150);
      return;
    }
  }
  for (let step = 0; step < 3; step += 1) {
    const startButtons = page.locator('main button:not(.game-shell-header-action):not(.game-shell-mobile-menu-toggle)');
    let clicked = false;
    for (let index = 0; index < await startButtons.count(); index += 1) {
      const button = startButtons.nth(index);
      if (!(await button.isVisible())) continue;
      const label = (await button.innerText().catch(() => '')).trim()
        || await button.getAttribute('aria-label')
        || '';
      if (!startPattern.test(label) || excludedPattern.test(label)) continue;
      await fillRequiredFields(page, id);
      if (!(await button.isEnabled())) continue;
      await clickStartControl(page, button);
      clicked = true;
      break;
    }
    if (!clicked) break;
  }

  if (id === 'whatsmissing') {
    await page.waitForFunction(
      () => Boolean(document.querySelector('.wm-options button:not([disabled])')),
      null,
      { timeout: 10_000 },
    );
  }
}

async function checkSpellcheckersCanvasFit(page) {
  const result = await page.locator('canvas.soag-game-canvas').evaluate((canvas) => {
    const layout = canvas.closest('.soag-canvas-viewport');
    if (!layout) return { error: 'Canvas has no layout container' };
    const stage = canvas.closest('.soag-game-stage');
    if (!stage) return { error: 'Canvas and game controls have no shared game stage' };
    const gameArea = canvas.closest('.soag-page--game');
    if (!gameArea) return { error: 'Canvas has no full-size game area' };
    const isPortrait = matchMedia('(max-width: 760px) and (orientation: portrait)').matches;
    const logicalWidth = isPortrait ? 360 : 640;
    const logicalHeight = isPortrait ? 640 : 360;
    const expectedDpr = Math.min(window.devicePixelRatio || 1, 2);

    const controls = layout.querySelector('.soag-canvas-controls');
    const controlsHeight = isPortrait ? controls?.getBoundingClientRect().height ?? 0 : 0;
    const portraitGap = isPortrait ? Number.parseFloat(getComputedStyle(layout).rowGap) || 0 : 0;
    const availableWidth = Math.max(1, layout.clientWidth);
    const availableHeight = Math.max(1, layout.clientHeight - controlsHeight - portraitGap);
    const scale = Math.min(availableWidth / logicalWidth, availableHeight / logicalHeight);
    const bounds = canvas.getBoundingClientRect();
    const expectedWidth = isPortrait ? logicalWidth * scale : availableWidth;
    const expectedHeight = isPortrait ? logicalHeight * scale : availableHeight;
    const backingResolutionMatchesDpr = Math.abs(canvas.width - Math.round(bounds.width * expectedDpr)) <= 1
      && Math.abs(canvas.height - Math.round(bounds.height * expectedDpr)) <= 1;
    const stageBounds = stage.getBoundingClientRect();
    const gameAreaBounds = gameArea.getBoundingClientRect();
    const stageFillsGameArea = Math.abs(stageBounds.top - gameAreaBounds.top) <= 1
      && Math.abs(stageBounds.left - gameAreaBounds.left) <= 1
      && Math.abs(stageBounds.bottom - gameAreaBounds.bottom) <= 1
      && Math.abs(stageBounds.right - gameAreaBounds.right) <= 1;
    const controlSelectors = ['.soag-game-hint', '.soag-answer-form'];
    const controlsInsideStage = controlSelectors
      .every((selector) => {
        const element = stage.querySelector(selector);
        if (!element) return false;
        const controlBounds = element.getBoundingClientRect();
        return controlBounds.top >= stageBounds.top
          && controlBounds.left >= stageBounds.left
          && controlBounds.bottom <= stageBounds.bottom
          && controlBounds.right <= stageBounds.right;
      });
    const controlsInsideGameArea = controlSelectors
      .every((selector) => {
        const element = stage.querySelector(selector);
        if (!element) return false;
        const controlBounds = element.getBoundingClientRect();
        return controlBounds.top >= gameAreaBounds.top
          && controlBounds.left >= gameAreaBounds.left
          && controlBounds.bottom <= gameAreaBounds.bottom
          && controlBounds.right <= gameAreaBounds.right;
      });
    const hudDividerY = bounds.top + bounds.height * 0.75;
    const controlsInHudZone = ['.soag-game-hint', '.soag-answer-form'].every((selector) => {
      const element = stage.querySelector(selector);
      if (!element) return false;
      const controlBounds = element.getBoundingClientRect();
      return isPortrait
        ? controlBounds.top >= bounds.bottom - 1
        : controlBounds.top >= hudDividerY - 1 && controlBounds.bottom <= bounds.bottom + 1;
    });
    const controlGroupBounds = layout.querySelector('.soag-canvas-controls')?.getBoundingClientRect();
    const controlsCenteredInHud = isPortrait || Boolean(controlGroupBounds
      && Math.abs(
        (controlGroupBounds.top + controlGroupBounds.bottom) / 2
        - (bounds.top + bounds.height * 0.875),
      ) <= 2);
    const answerControls = [...stage.querySelectorAll('.soag-answer-form input, .soag-answer-form button')];
    const answerControlsVisible = answerControls.length === 2 && answerControls.every((control) => {
      const controlBounds = control.getBoundingClientRect();
      const style = getComputedStyle(control);
      return controlBounds.width > 0
        && controlBounds.height > 0
        && style.display !== 'none'
        && style.visibility !== 'hidden';
    });
    const answerControlsInsideViewport = answerControlsVisible && answerControls.every((control) => {
      const controlBounds = control.getBoundingClientRect();
      return controlBounds.top >= 0
        && controlBounds.bottom <= window.innerHeight
        && controlBounds.left >= 0
        && controlBounds.right <= window.innerWidth;
    });

    return {
      actual: { width: bounds.width, height: bounds.height },
      expected: { width: expectedWidth, height: expectedHeight },
      available: { width: availableWidth, height: availableHeight },
      controlsInsideStage,
      controlsInsideGameArea,
      controlsInHudZone,
      controlsCenteredInHud,
      stageFillsGameArea,
      backingResolutionMatchesDpr,
      answerControlsVisible,
      answerControlsInsideViewport,
    };
  });

  if (result.error) return result.error;
  if (!result.backingResolutionMatchesDpr) return 'Canvas backing resolution does not match the high-DPI display scale';
  if (!result.stageFillsGameArea) return 'Game HUD does not fill the available game area';
  if (!result.controlsInsideStage) return 'Spelling instructions and answer controls are not contained inside the game stage';
  if (!result.controlsInsideGameArea) return 'Game HUD controls extend beyond the visible game area';
  if (!result.controlsInHudZone) return 'Spelling controls are not positioned beneath the game HUD divider';
  if (!result.controlsCenteredInHud) return 'Spelling controls are not centered within the lower game HUD';
  if (!result.answerControlsVisible) return 'Spelling text field or submit button is not visible';
  if (!result.answerControlsInsideViewport) return 'Spelling text field or submit button extends beyond the viewport';
  if (result.actual.width > result.available.width + 1 || result.actual.height > result.available.height + 1) {
    return `Canvas exceeds its available area (${Math.round(result.actual.width)}×${Math.round(result.actual.height)} in ${Math.round(result.available.width)}×${Math.round(result.available.height)})`;
  }
  if (Math.abs(result.actual.width - result.expected.width) > 2 || Math.abs(result.actual.height - result.expected.height) > 2) {
    return `Canvas is not maximally fitted (${Math.round(result.actual.width)}×${Math.round(result.actual.height)}; expected ${Math.round(result.expected.width)}×${Math.round(result.expected.height)})`;
  }
  return null;
}

async function checkSpellcheckersNavbar(page) {
  const result = await page.evaluate(() => {
    const shell = document.querySelector('.game-shell--spellcheckersofasgard');
    const sound = shell?.querySelector('.game-shell-sound-action');
    const mainMenu = shell?.querySelector('.game-shell-main-menu-action');
    const menu = shell?.querySelector('.game-shell-mobile-menu-toggle');
    const isVisible = (element) => {
      if (!element) return false;
      const bounds = element.getBoundingClientRect();
      return getComputedStyle(element).display !== 'none'
        && bounds.width > 0
        && bounds.height > 0;
    };
    if (![sound, mainMenu, menu].every(isVisible)) return { visible: false };
    const iconsPresent = Boolean(sound.querySelector('svg') && mainMenu.querySelector('svg'));
    const labelsHidden = [sound, mainMenu].every((button) => {
      const label = button.querySelector('.game-shell-action-label');
      return label && getComputedStyle(label).display === 'none';
    });
    const soundBounds = sound.getBoundingClientRect();
    const mainMenuBounds = mainMenu.getBoundingClientRect();
    const menuBounds = menu.getBoundingClientRect();
    return {
      visible: true,
      iconsPresent,
      labelsHidden,
      adjacentToMenu: soundBounds.right <= mainMenuBounds.left + 1
        && mainMenuBounds.right <= menuBounds.left + 1,
    };
  });

  if (!result.visible) return 'Sound, main-menu, and three-dot navbar buttons are not all visible';
  if (!result.iconsPresent || !result.labelsHidden) return 'Sound and main-menu navbar buttons are not icon-only';
  if (!result.adjacentToMenu) return 'Sound and main-menu buttons are not next to the three-dot menu';
  return null;
}

async function makeGameplayInput(page, id) {
  if (id === 'spellcheckersofasgard') {
    await page.locator('#soag-answer').fill('qa test');
    await page.getByRole('button', { name: 'Submit spelling' }).click();
    return 'answer input + submit button inside game stage';
  }

  if (id === 'santarun') {
    const canvas = page.frameLocator('iframe[title="Santa Run gameplay"]').locator('#game');
    const bounds = await canvas.boundingBox();
    if (!bounds) throw new Error('Santa Run canvas is not visible');
    await canvas.click({ position: { x: bounds.width / 2, y: bounds.height / 2 }, force: true });
    return 'canvas tap to jump';
  }

  if (id === 'familyquest') {
    const levelButton = page.locator('#pageLevels .level-card').first();
    if (await clickFirstVisible(page.locator('#btnGoLevels'))) {
      await waitForVisualTransitions(page);
      await clickFirstVisible(levelButton);
      await waitForVisualTransitions(page);
      const nextQuestion = page.locator('#nextBtn');
      if (await clickFirstVisible(nextQuestion)) return 'Family Tree next question';
    }
  }

  if (id === 'plantvegetablequiz') {
    await clickFirstVisible(page.locator('.plant-quiz-route-level').first());
    await waitForGameReady(page);
    await waitForVisualTransitions(page);
    if (await clickFirstVisible(page.locator('.game-level-card').first())) {
      await waitForGameReady(page);
      await waitForVisualTransitions(page);
      if (await clickFirstVisible(page.locator('.quiz-next').first())) return 'Garden Tour next plant';
    }
  }

  const typedAnswer = page.locator('main input#answerInput:visible').first();
  if (await typedAnswer.count()) {
    await typedAnswer.fill('qa test');
    const submit = page.locator('main button#submitBtn:visible').first();
    if (await submit.count()) {
      await submit.click({ force: true });
      return 'typed answer + submit';
    }
  }

  const input = page.locator(
    'main button:not(.game-shell-header-action):not(.game-shell-mobile-menu-toggle), main [role="button"]:not(.game-shell-header-action)',
  );
  const excludedPattern = /\b(pause|sound|mute|menu|exit|end|restart|reset|new game|fullscreen|record|settings|help|theme|back|close|home|world map)\b/i;
  for (let index = 0; index < await input.count(); index += 1) {
    const control = input.nth(index);
    if (!(await control.isVisible()) || !(await control.isEnabled())) continue;
    const label = (await control.innerText().catch(() => '')).trim();
    if (excludedPattern.test(label)) continue;
    const canInteract = await control.evaluate((element) => getComputedStyle(element).pointerEvents !== 'none');
    if (!canInteract) continue;
    await control.evaluate((element) => element.scrollIntoView({
      block: 'center',
      inline: 'nearest',
      behavior: 'instant',
    }));
    if (await clickStartControl(page, control)) return label || 'clickable game control';
  }

  const canvas = page.locator('main canvas:visible').first();
  if (await canvas.count()) {
    const bounds = await canvas.boundingBox();
    if (bounds) {
      await canvas.click({ position: { x: bounds.width / 2, y: bounds.height / 2 }, force: true });
      await page.keyboard.press('ArrowRight');
      await page.keyboard.press('Space').catch(() => {});
      return 'canvas click + ArrowRight + Space';
    }
  }

  const pointerTargets = page.locator('.game-shell-play-area *');
  const targetIndex = await pointerTargets.evaluateAll((elements) => elements.findIndex((element) => {
      const bounds = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      return style.cursor === 'pointer'
        && bounds.width > 8
        && bounds.height > 8
        && style.visibility !== 'hidden'
        && style.display !== 'none'
        && style.pointerEvents !== 'none'
        && element.checkVisibility({ checkOpacity: true })
        && !element.closest('.game-header-default, .game-shell-header-action, .game-shell-mobile-menu-wrap, .game-shell-mobile-menu, .fm-nav-row');
    }));
  if (targetIndex >= 0) {
    const target = pointerTargets.nth(targetIndex);
    const label = (await target.innerText().catch(() => '')).trim().slice(0, 40);
    await target.evaluate((element) => element.scrollIntoView({
      block: 'center',
      inline: 'nearest',
      behavior: 'instant',
    }));
    if (await clickStartControl(page, target)) return label || 'clickable board target';
  }
  return null;
}

async function main() {
  await mkdir(resultsDir, { recursive: true });
  await mkdir(screenshotsDir, { recursive: true });

  let server = null;
  if (!process.env.QA_BASE_URL) {
    const nextCli = fileURLToPath(new URL('../node_modules/next/dist/bin/next', import.meta.url));
    server = spawn(process.execPath, [nextCli, 'dev', '--hostname', '127.0.0.1', '--port', '3000'], {
      cwd: fileURLToPath(new URL('../', import.meta.url)),
      stdio: 'ignore',
      detached: false,
    });
  }

  try {
    await waitForServer();
    const catalog = await readFile(new URL('../games/catalog.data.ts', import.meta.url), 'utf8');
    const access = await readFile(new URL('../config/game-access.ts', import.meta.url), 'utf8');
    const comingSoon = parseSet(access, 'COMING_SOON_GAME_IDS');
    const teacherPro = parseSet(access, 'TEACHER_PRO_GAME_IDS');
    const creatorOnly = parseSet(access, 'CREATOR_ONLY_GAME_IDS');
    const ids = parseCatalogIds(catalog).filter((id) => !gameFilter || gameFilter.has(id));
    const restricted = ids.filter((id) => comingSoon.has(id) || teacherPro.has(id) || creatorOnly.has(id));
    const playable = ids.filter((id) => !restricted.includes(id));
    const findings = [];
    const checks = [];

    for (const viewport of activeViewports) {
      const browser = await chromium.launch({ headless: true });
      for (const id of playable) {
        const context = await browser.newContext({
          viewport: { width: viewport.width, height: viewport.height },
          deviceScaleFactor: id === 'spellcheckersofasgard' ? 2 : 1,
        });
        await context.addInitScript(() => {
          localStorage.setItem('guestUser', 'true');
          localStorage.removeItem('currentUser');
        });
        const page = await context.newPage();
        const pageErrors = [];
        const consoleErrors = [];
        page.on('pageerror', (error) => pageErrors.push(String(error).slice(0, 300)));
        page.on('console', (message) => {
          if (message.type() === 'error') consoleErrors.push(message.text().slice(0, 300));
        });

        const check = { id, viewport: viewport.name, gameplayInput: null, issues: [] };
        try {
          const response = await page.goto(`${baseUrl}/games/${id}`, {
            waitUntil: 'domcontentloaded',
            timeout: 15_000,
          });
          if (!response || response.status() >= 400) check.issues.push(`HTTP ${response?.status() ?? 'no response'}`);
          await waitForGameReady(page);
          if (id === 'spellcheckersofasgard') {
            const navbarIssue = await checkSpellcheckersNavbar(page);
            if (navbarIssue) check.issues.push(navbarIssue);
          }
          await startGame(page, id);
          if (id === 'spellcheckersofasgard') {
            const canvasIssue = await checkSpellcheckersCanvasFit(page);
            if (canvasIssue) check.issues.push(canvasIssue);
            const navbarIssue = await checkSpellcheckersNavbar(page);
            if (navbarIssue) check.issues.push(navbarIssue);
          }
          check.gameplayInput = await makeGameplayInput(page, id);
          if (!check.gameplayInput) check.issues.push('No interactive gameplay control found after starting the game');
          await waitForGameReady(page);
          await waitForVisualTransitions(page);

          const layout = await page.evaluate(() => ({
            viewportWidth: window.innerWidth,
            documentWidth: document.documentElement.scrollWidth,
            horizontalOverflow: document.documentElement.scrollWidth > window.innerWidth,
          }));
          if (layout.horizontalOverflow) {
            check.issues.push(`Horizontal overflow: ${layout.documentWidth}px > ${layout.viewportWidth}px`);
          }
          if (id === 'nathansspacequiz') {
            const nextQuestion = page.locator('.nsq-feedback button');
            if (await nextQuestion.count()) {
              const bounds = await nextQuestion.evaluate((button) => {
                const { top, bottom } = button.getBoundingClientRect();
                return { top: Math.ceil(top), bottom: Math.ceil(bottom) };
              });
              if (bounds.top < 0 || bounds.bottom > viewport.height) {
                check.issues.push(`Next-question button is clipped: ${bounds.top}-${bounds.bottom}px outside 0-${viewport.height}px viewport`);
              }
            }
          }
          if (id === 'farmgame') {
            const landingCard = page.locator('.farmgamev1-root #landing.active .farm-card');
            if (await landingCard.count()) {
              const display = await landingCard.evaluate((card) => getComputedStyle(card).display);
              if (display === 'flex') check.issues.push('Farm Game name-entry card is incorrectly arranged as a landscape game HUD');
            }
          }
        } catch (error) {
          check.issues.push(String(error).slice(0, 500));
        }

        const screenshotPath = new URL(`${viewport.name}/${id}.png`, screenshotsDir).pathname;
        let screenshotError = null;
        for (let attempt = 0; attempt < 2; attempt += 1) {
          try {
            await page.screenshot({ path: screenshotPath, timeout: 10_000 });
            screenshotError = null;
            break;
          } catch (error) {
            screenshotError = error;
            await page.waitForTimeout(150);
          }
        }
        if (screenshotError) check.issues.push(`Screenshot failed: ${String(screenshotError).slice(0, 300)}`);

        if (id === 'spellcheckersofasgard') {
          try {
            const soundButton = page.locator('.game-shell-sound-action');
            const soundBefore = await soundButton.getAttribute('aria-label');
            await soundButton.click();
            const soundAfter = await soundButton.getAttribute('aria-label');
            if (soundBefore === soundAfter) check.issues.push('Sound button did not toggle its on/off state');
            await soundButton.click();
            await page.locator('.game-shell-main-menu-action').click();
            await page.locator('.soag-page[data-screen="menu"]').waitFor({ state: 'visible', timeout: 5_000 });
          } catch (error) {
            check.issues.push(`Navbar controls did not work: ${String(error).slice(0, 300)}`);
          }
        }

        check.issues.push(...pageErrors, ...consoleErrors);
        if (check.issues.length) findings.push(check);
        checks.push(check);
        await context.close();
      }

      await browser.close();
    }

    const report = {
      generatedAt: new Date().toISOString(),
      baseUrl,
      viewports: activeViewports,
      totalCatalogGames: ids.length,
      playableGames: playable.length,
      restrictedGames: restricted.map((id) => ({
        id,
        access: comingSoon.has(id) ? 'coming-soon' : teacherPro.has(id) ? 'teacher-pro' : 'creator-only',
      })),
      checks,
      findings,
    };
    await writeFile(new URL('gameplay-smoke.json', resultsDir), JSON.stringify(report, null, 2));
    console.log(`Gameplay QA: ${playable.length} guest-playable games × ${activeViewports.length} viewports`);
    console.log(`Restricted games: ${restricted.length} (access-state checks only; see report)`);
    console.log(`Gameplay findings: ${findings.length}`);
    for (const finding of findings) {
      console.log(`- ${finding.viewport}/${finding.id}: ${finding.issues.join(' | ')}`);
    }
    if (findings.length) process.exitCode = 1;
  } finally {
    if (server) server.kill('SIGTERM');
  }
}

await main();
