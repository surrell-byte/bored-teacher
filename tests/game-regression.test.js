const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const root = process.cwd();
const read = relativePath => fs.readFileSync(path.join(root, relativePath), 'utf8');

test('Trophy Climb restart icons match the 20px globe controls', () => {
  const flow = read('games/trophy-climb/TrophyClimbFlow.tsx');
  const gameRoute = read('games/trophy-climb/TrophyClimbGameRoute.tsx');

  assert.match(flow, /\.tc-navbar-actions>button svg\{width:20px;height:20px\}/);
  assert.match(flow, /aria-label="Restart"[\s\S]*?<svg aria-hidden="true" viewBox="0 0 24 24"/);
  assert.match(gameRoute, /aria-label=\{gamePaused \? 'New game' : 'Restart'\}[\s\S]*?<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24"/);
});

test('Trophy Climb displays climber previews over a shared game background and settles stay cards', () => {
  const flow = read('games/trophy-climb/TrophyClimbFlow.tsx');
  const game = read('games/trophy-climb/TrophyClimb.jsx');

  assert.match(flow, /background:#234b4a url\('\/assets\/games\/trophy-climb\/game-background\.webp'\)/);
  assert.doesNotMatch(flow, /\.tcf\.tcf-splash \.tc-navbar\{display:none\}/);
  assert.match(flow, /\.tcf\.tcf-splash \.tc-navbar\{position:absolute/);
  assert.match(flow, /\.tcf-climber-options[\s\S]*?CLIMBERS\.map\(climber[\s\S]*?backgroundImage: `url\('\/assets\/games\/trophy-climb\/\$\{climber\.role\}-climber-sheet\.webp'\)`/);
  assert.match(flow, /\.tcf-climber-option\{[^}]*aspect-ratio:1;/);
  assert.doesNotMatch(flow, /className="tcf-climber-name"/);
  assert.match(game, /Math\.round\(p\.x-13\),Math\.round\(p\.y-25\+bob\),48,64/);
  assert.match(game, /if\(mode==='cards'&&gameBackground\.complete&&gameBackground\.naturalWidth\)return;/);
  assert.match(game, /p\.y=current\.y;\s*p\.vx=0;\s*p\.vy=0;\s*p\.on=true;\s*cardPhase='none'/);
});

test('Trophy Climb splash artwork covers the viewport without a bottom gap', () => {
  const flow = read('games/trophy-climb/TrophyClimbFlow.tsx');

  assert.match(flow, /\.tcf\.tcf-splash\{[^}]*background:#20baf2 url\('\/assets\/games\/trophy-climb\/splash-background\.webp'\) center\/cover no-repeat/);
  assert.match(flow, /\.tcf-splash-card\{[^}]*background:transparent;/);
  assert.match(flow, /@media\(orientation:portrait\)\{\.tcf\.tcf-splash\{background-image:url\('\/assets\/games\/trophy-climb\/splash-background-mobile\.webp'\)/);
});

test('Trophy Climb movement decks vary while retaining a stay and both move directions', async () => {
  const { createMovementDeck } = await import('../games/trophy-climb/trophyClimbLogic.mjs');
  const firstDeck = createMovementDeck(() => 0);
  const secondDeck = createMovementDeck(() => 0.9);

  for (const deck of [firstDeck, secondDeck]) {
    assert.equal(deck.length, 6);
    assert.equal(new Set(deck).size, 6);
    assert.ok(deck.includes(0));
    assert.ok(deck.some(move => move < 0));
    assert.ok(deck.some(move => move > 0));
  }
  assert.notDeepEqual(firstDeck, secondDeck);
});

test('Trophy Climb platforms form a grounded, non-overlapping climb at desktop and mobile widths', async () => {
  const { createPlatformLayout } = await import('../games/trophy-climb/trophyClimbLogic.mjs');

  for (const worldWidth of [320, 400, 960, 1280]) {
    const { horizontalFactor, platforms, trophy } = createPlatformLayout(worldWidth, 580);

    assert.equal(platforms.length, 20);
    assert.ok(platforms[0].y < 580);
    assert.equal(platforms[0].y + 27, 580);
    assert.equal(trophy.x, platforms[19].x + platforms[19].w / 2);

    for (let index = 0; index < platforms.length; index++) {
      const platform = platforms[index];
      assert.ok(platform.x >= 4);
      assert.ok(platform.x + platform.w + 4 <= worldWidth);
      if (index === 0) continue;

      const previous = platforms[index - 1];
      const centerGap = Math.abs((platform.x + platform.w / 2) - (previous.x + previous.w / 2));
      const drawnWidth = platform.w + 8;
      const maximumJumpReach = 4 * horizontalFactor * 42;
      assert.equal(previous.y - platform.y, 26);
      assert.ok(centerGap >= drawnWidth - 1e-8);
      assert.ok(centerGap - (platform.w + 22) / 2 <= maximumJumpReach);
    }
  }
});

test('Games catalog defers modal, game chunks, and offscreen cover images', () => {
  const games = read('app/games/page.tsx');
  const gameCard = read('components/cards/GameCard.tsx');

  assert.match(games, /const ManagePlayersModal = lazy\(\(\) => import\(/);
  assert.doesNotMatch(games, /router\.prefetch|preloadGame/);
  assert.match(gameCard, /onMouseEnter=\{\(\) => preloadGame\(gameId\)\}/);
  assert.match(gameCard, /onFocus=\{\(\) => preloadGame\(gameId\)\}/);
  assert.match(gameCard, /loading="lazy"/);
  assert.match(gameCard, /decoding="async"/);
});

test('Christmas Collection appears above featured games on the Hub and Games pages', () => {
  const constants = read('constants/index.ts');
  const hub = read('app/hub/page.tsx');
  const games = read('app/games/page.tsx');
  const collection = constants.match(/export const CHRISTMAS_COLLECTION_GAME_IDS = \[([\s\S]*?)\] as const;/);

  assert.ok(collection, 'Christmas Collection game IDs should be configured');
  for (const gameId of ['santarun', 'santashiddentreasure', 'grinchgoldengift', 'christmasfeast', 'snowballshowdown']) {
    assert.match(collection[1], new RegExp(`'${gameId}'`), `${gameId} should be in the Christmas Collection`);
  }
  assert.ok(hub.indexOf('The Christmas Collection') < hub.indexOf('Featured Games'));
  assert.ok(games.indexOf('The Christmas Collection') < games.indexOf('Featured Games'));
  assert.match(hub, /CHRISTMAS_COLLECTION_GAME_IDS\.filter/);
  assert.match(games, /CHRISTMAS_COLLECTION_GAME_IDS\.filter/);
});

test('Christmas Feast removes its in-game brand and uses an accessible navbar translation selector', () => {
  const game = read('games/christmas-feast/ChristmasFeastChallenge.jsx');
  const route = read('app/games/[game]/page.tsx');
  const styles = read('games/christmas-feast/christmas-feast.css');

  assert.match(game, /ChristmasFeastChallenge\(\{ onComplete, language = "en" \}\)/);
  assert.doesNotMatch(game, /BORED ACADEMY|className="language-control"/);
  assert.match(route, /const isChristmasFeast = gameId === 'christmasfeast'/);
  assert.match(route, /isChristmasFeast && \([\s\S]*?className="game-shell-header-action christmas-navbar-language"/);
  assert.match(route, /aria-label=\{christmasFeastNavbarCopy\.language\}/);
  assert.match(route, /isChristmasFeast \? \{ language: christmasFeastLanguage \} : \{\}/);
  assert.match(route, /isChristmasFeast && \([\s\S]*?game-shell-mobile-menu-theme[\s\S]*?christmasFeastLanguage/);
  assert.match(styles, /\.game-shell--christmasfeast \.christmas-navbar-language > select/);
});

test('a wrong Monty’s Orchestra spelling guess becomes available when it matches the next letter', async () => {
  const { advanceSpellingAfterCorrectChoice } = await import('../games/montys-orchestra/spelling.mjs');
  const spelling = { position: 0, hadWrongGuess: true, wrong: [1, 2], used: [] };

  const next = advanceSpellingAfterCorrectChoice(spelling, 0, ['o', 'r', 'x'], ['o', 'r']);

  assert.equal(next.position, 1);
  assert.deepEqual(next.used, [0]);
  assert.deepEqual(next.wrong, [2]);
});

test('Monty’s Orchestra practice alternates sprite multiple choice and sentence completion', async () => {
  const { INSTRUMENTS, INSTRUMENT_LESSONS, makeQuestion } = await import('../games/montys-orchestra/questions.mjs');
  const component = read('games/montys-orchestra/MontysOrchestra.jsx');
  const multipleChoice = makeQuestion(0, 'practice');
  const sentenceCompletion = makeQuestion(1, 'practice');

  assert.equal(multipleChoice.type, 'name');
  assert.equal(sentenceCompletion.type, 'complete');
  for (const instrument of INSTRUMENTS) {
    assert.ok(INSTRUMENT_LESSONS[instrument]?.length > 0, `${instrument} should have a learning card`);
  }
  for (const question of [multipleChoice, sentenceCompletion]) {
    assert.ok(INSTRUMENTS.includes(question.instrument));
    assert.equal(question.options.length, 3);
    assert.equal(new Set(question.options).size, 3);
    assert.ok(question.options.includes(question.instrument));
  }
  assert.match(component, /setScreen\('learn'\)/);
  assert.match(component, /INSTRUMENT_LESSONS\[lessonInstrument\]/);
  assert.match(component, /Complete the sentence\.[\s\S]*?INSTRUMENT_ICONS\[question\.instrument\][\s\S]*?sentence-blank/);
});

test('Monty’s Orchestra yes/no answers distinguish correct and incorrect feedback without a silent-mode tab', () => {
  const component = read('games/montys-orchestra/MontysOrchestra.jsx');

  assert.match(component, /\.mo button\.yes,\.mo button\.no\{background:var\(--blue\)\}/);
  assert.match(component, /\.mo button\.correct\{background:var\(--ok\)!important\}/);
  assert.match(component, /\.mo button\.incorrect\{background:var\(--bad\)!important/);
  assert.doesNotMatch(component, /Silent mode:|silent-toggle|toggleSilent/);
});

test('home landing invites visitors to play as guests before registration', () => {
  const home = read('app/page.tsx');
  const background = read('components/AppBackground.tsx');
  const shell = read('components/AppShell.tsx');
  const auth = read('app/auth/page.tsx');

  assert.match(home, /Fun English games and challenges\. Start playing for free\./);
  assert.match(home, /Play a game/);
  assert.match(home, /className="visitor-landing-mobile-content"/);
  assert.match(home, /className="visitor-landing-mobile-footer"/);
  assert.match(home, /localStorage\.setItem\('guestUser', 'true'\)/);
  assert.match(home, /router\.push\('\/games'\)/);
  assert.match(home, /router\.push\('\/hub'\)/);
  assert.match(background, /home:\s*\{ src: '\/assets\/images\/startup-background-desktop\.webp'/);
  assert.match(background, /startup-background-portrait\.webp/);
  assert.match(background, /startup-background-tablet\.webp/);
  assert.match(home, /pendingPlayRef\.current = true/);
  assert.match(home, /disabled=\{isStarting\}/);
  const styles = read('app/globals.css');
  assert.match(styles, /\.visitor-landing-mobile-content\s*\{[^}]*background:\s*#063d2e/);
  assert.match(styles, /\.visitor-landing-mobile h1\s*\{[^}]*\/1\.05[^}]*letter-spacing:\s*-.02em/);
  assert.match(styles, /\.visitor-landing-mobile \.visitor-landing-copy\s*\{[^}]*font-size:\s*1rem;[^}]*line-height:\s*1\.5/);
  assert.match(styles, /\.visitor-landing-mobile-footer\s*\{[^}]*background:\s*#063d2e/);
  assert.match(styles, /\.visitor-landing-mobile-content\s*\{[^}]*padding:\s*14px/);
  assert.match(styles, /\.visitor-landing-mobile-footer\s*\{[^}]*padding:\s*10px 14px max\(12px, env\(safe-area-inset-bottom\)\)/);
  assert.match(styles, /\.visitor-landing-mobile-footer\s*\{[^}]*border-radius:\s*18px/);
  assert.match(styles, /startup-background-portrait\.webp/);
  assert.match(read('app/globals.css'), /startup-background-tablet\.webp/);
  assert.match(read('app/globals.css'), /\.app-background,\s*\.app-background-overlay\s*\{[^}]*z-index:\s*0/);
  assert.match(read('app/globals.css'), /\.app-shell-wrap\s*\{[^}]*position:\s*relative;[^}]*z-index:\s*1/);
  assert.match(read('app/globals.css'), /@media \(min-width: 761px\) and \(max-width: 1100px\) and \(min-aspect-ratio: 5\/4\) and \(max-aspect-ratio: 3\/2\)/);
  assert.doesNotMatch(home, /AUTH_FALLBACK_DELAY_MS|router\.replace\('\/auth'\)/);
  assert.match(shell, /guestSaveProgressPromptShown/);
  assert.match(shell, /Create a free account to save your progress and rewards across devices/);
  assert.match(shell, /\/auth\?tab=register&reason=save-progress/);
  assert.match(auth, /searchParams\.get\('tab'\) === 'register'/);
  assert.match(auth, /Create a free account to save your progress and keep your rewards across devices/);
  assert.match(auth, /localStorage\.removeItem\('guestUser'\)/);
});

test('auth returnTo accepts only safe same-origin paths', () => {
  const source = read('lib/safe-return-to.ts');
  const compiled = require('typescript').transpileModule(source, {
    compilerOptions: { module: require('typescript').ModuleKind.CommonJS },
  }).outputText;
  const moduleContainer = { exports: {} };
  vm.runInNewContext(compiled, {
    module: moduleContainer,
    exports: moduleContainer.exports,
    URL,
  });

  const { getSafeReturnTo } = moduleContainer.exports;
  assert.equal(getSafeReturnTo('/games?topic=space#quiz'), '/games?topic=space#quiz');
  assert.equal(getSafeReturnTo(null), '/hub');
  assert.equal(getSafeReturnTo('https://attacker.example'), '/hub');
  assert.equal(getSafeReturnTo('//attacker.example'), '/hub');
  assert.equal(getSafeReturnTo('/\\attacker.example'), '/hub');
  assert.equal(getSafeReturnTo('/%2e%2e//attacker.example'), '/hub');
});

test('selected games are restricted to creator access', () => {
  const access = read('config/game-access.ts');
  const teacherProIds = access.match(/export const TEACHER_PRO_GAME_IDS = new Set\(\[([\s\S]*?)\]\);/);
  const creatorOnlyIds = access.match(/export const CREATOR_ONLY_GAME_IDS = new Set\(\[([\s\S]*?)\]\);/);
  const route = read('app/games/[game]/page.tsx');
  const hub = read('app/hub/page.tsx');
  const games = read('app/games/page.tsx');
  const navbar = read('components/Navbar.tsx');
  const gameCard = read('components/cards/GameCard.tsx');

  assert.ok(teacherProIds, 'Teacher Pro game IDs should be configured');
  assert.ok(creatorOnlyIds, 'Creator-only game IDs should be configured');
  for (const gameId of ['cannonclash', 'volcanoescape', 'doordash', 'basketballshoot', 'miniracer', 'snowballshowdown']) {
    assert.doesNotMatch(teacherProIds[1], new RegExp(`'${gameId}'`), `${gameId} should not require Teacher Pro`);
    assert.match(creatorOnlyIds[1], new RegExp(`'${gameId}'`), `${gameId} should require creator access`);
  }
  assert.match(route, /CREATOR_ONLY_GAME_IDS\.has\(gameId\) && !isCreator/);
  assert.match(access, /export function isVisibleToUser\(gameId: string, isCreator: boolean\)[\s\S]*return isCreator \|\| !CREATOR_ONLY_GAME_IDS\.has\(gameId\)/);
  assert.match(hub, /isVisibleToUser\(id, isCreator\)/);
  assert.match(games, /isVisibleToUser\(gameId, isCreator\)/);
  assert.match(navbar, /isVisibleToUser\(gameId, creator\)/);
  assert.match(gameCard, /creatorOnly \? 'Creator-only game' : 'Teacher Pro game'/);
  assert.match(games, /TEACHER_PRO_GAME_IDS\.has\(gameId\)/);
  assert.ok(games.indexOf('Free Games') < games.indexOf('Teacher Pro Games'));
  assert.match(games, /games\.sort\(\(a, b\) => \(GAME_NAMES\[a\] \?\? ''\)\.localeCompare\(GAME_NAMES\[b\] \?\? ''\)\)/);
});

test('Santa Run handles mobile swipes as soon as the gesture threshold is crossed', () => {
  const santaRunFrame = read('public/games/santa-run/index.html');

  assert.match(santaRunFrame, /#game\{[^}]*touch-action:none/);
  assert.match(santaRunFrame, /const SWIPE_THRESHOLD = 22;/);
  assert.match(santaRunFrame, /canvas\.addEventListener\('pointermove', \(event\) => \{[\s\S]*?gesture\.actionTriggered = true;[\s\S]*?pressJump\(gesture\.playerIndex\);[\s\S]*?setDuck\(true, gesture\.playerIndex\);/);
  assert.match(santaRunFrame, /if \(gesture\.actionTriggered\) \{[\s\S]*?if \(gesture\.action === 'duck'\) duckFromSwipe\(gesture\.playerIndex\);[\s\S]*?return;/);
});

test('Santa Run enlarges its two-player card duel controls', () => {
  const santaRunFrame = read('public/games/santa-run/index.html');
  const component = read('games/santa-run/SantaRun.tsx');

  assert.match(santaRunFrame, /const width = Math\.min\(560, Math\.max\(0, W - 24\)\)/);
  assert.match(santaRunFrame, /\.card-duel-option\{[^}]*min-height:clamp\(72px,11vh,104px\)/);
  assert.match(santaRunFrame, /\.card-duel-card-back strong\{font-size:clamp\(28px,3vw,36px\)/);
  assert.match(component, /index\.html\?v=13/);
});

test('Grinch Golden Gift highlights ESL answers and allows one retry before reveal', async () => {
  const component = read('games/grinch-golden-gift/GrinchGoldenGift.tsx');
  const styles = read('games/grinch-golden-gift/grinchGoldenGift.css');
  const { resolveESLAnswerAttempt } = await import('../games/grinch-golden-gift/grinchGoldenGiftLogic.mjs');
  const firstWrong = resolveESLAnswerAttempt(2, 0, 0);
  const secondWrong = resolveESLAnswerAttempt(2, 0, firstWrong.wrongAttemptCount);
  const correct = resolveESLAnswerAttempt(0, 0, 0);

  assert.deepEqual(firstWrong, { outcome: 'retry', wrongAttemptCount: 1 });
  assert.deepEqual(secondWrong, { outcome: 'reveal', wrongAttemptCount: 2 });
  assert.deepEqual(correct, { outcome: 'correct', wrongAttemptCount: 0 });
  assert.match(component, /const \[wrongAnswers, setWrongAnswers\] = useState<number\[\]>\(\[\]\)/);
  assert.match(component, /resolveESLAnswerAttempt\(answerIndex, question\.answer, wrongAttemptCount\)/);
  assert.match(component, /questionFeedback === 'retry'/);
  assert.match(component, /questionFeedback === 'reveal'[\s\S]*?question\.options\[question\.answer\][\s\S]*?Choose a stocking/);
  assert.match(component, /\(questionFeedback === 'correct' \|\| questionFeedback === 'reveal'\) && index === question\.answer \? 'is-correct'/);
  assert.equal([...component.matchAll(/translations:\s*\{/g)].length, 10);
  assert.match(component, /English \+ Chinese \(简体中文\)/);
  assert.match(component, /English \+ Thai \(ภาษาไทย\)/);
  assert.match(component, /questionTranslation\.question/);
  assert.match(component, /questionTranslation\.options\[index\]/);
  assert.match(component, /eslCopy\.reveal\(questionTranslation\.options\[question\.answer\]\)/);
  assert.match(styles, /\.ggg-question-options button\.is-correct\s*\{[^}]*background:\s*#e7f9ef/);
  assert.match(styles, /\.ggg-question-options button\.is-wrong\s*\{[^}]*background:\s*#fff0f0/);
});

test('work-in-progress games are marked coming soon and excluded from public listings', () => {
  const access = read('config/game-access.ts');
  const games = read('app/games/page.tsx');
  const dashboard = read('app/hub/page.tsx');
  const wipIds = access.match(/export const COMING_SOON_GAME_IDS = new Set\(\[([\s\S]*?)\]\);/);

  assert.ok(wipIds, 'work-in-progress game IDs should be configured');
  assert.doesNotMatch(wipIds[1], /'turbodash'/);
  const teacherProIds = access.match(/export const TEACHER_PRO_GAME_IDS = new Set\(\[([\s\S]*?)\]\);/);
  assert.ok(teacherProIds, 'Teacher Pro game IDs should be configured');
  for (const gameId of ['airpuck', 'tidaldash', 'emojicategories', 'languagetower', 'angryverbs', 'wordquest']) {
    assert.match(wipIds[1], new RegExp(`'${gameId}'`), `${gameId} should be in the work-in-progress list`);
  }
  assert.doesNotMatch(wipIds[1], /'pizzafractions2'/);
  assert.match(teacherProIds[1], /'pizzafractions2'/);
  assert.match(games, /comingSoon=\{COMING_SOON_GAME_IDS\.has\(gameId\)\}/);
  assert.match(dashboard, /comingSoon=\{COMING_SOON_GAME_IDS\.has\(id\)\}/);
});

test('Tornado uses the supplied two-player tile game and is free to play', () => {
  const access = read('config/game-access.ts');
  const teacherProIds = access.match(/export const TEACHER_PRO_GAME_IDS = new Set\(\[([\s\S]*?)\]\);/);
  const catalog = read('games/catalog.data.ts');
  const component = read('games/tornado/Tornado.jsx');

  assert.ok(teacherProIds, 'Teacher Pro game IDs should be configured');
  assert.doesNotMatch(teacherProIds[1], /'tornado'/);
  assert.match(catalog, /tornado:\s*\{[\s\S]*?desc: "Flip tiles for points[\s\S]*?tag: \{ label: "Strategy"/);
  assert.match(component, /const POINT_VALUES = \[200, 800, 1000, 400, 300, 600, 100, 700\]/);
  assert.match(component, /for \(let i = 0; i < 2; i\+\+\) d\.push\(\{ type: 'tornado' \}\)/);
  assert.match(component, /if \(newRevealed\.every\(Boolean\)\)/);
  assert.match(component, /className="tornado-app"/);
});

test('Lakers Showtime Racer is public and keeps its board and controls inside one game viewport', () => {
  const access = read('config/game-access.ts');
  const catalog = read('games/catalog.data.ts');
  const component = read('games/lakers-showtime-racer/LakersShowtimeRacer.jsx');
  const comingSoonIds = access.match(/export const COMING_SOON_GAME_IDS = new Set\(\[([\s\S]*?)\]\);/);
  const teacherProIds = access.match(/export const TEACHER_PRO_GAME_IDS = new Set\(\[([\s\S]*?)\]\);/);
  const creatorOnlyIds = access.match(/export const CREATOR_ONLY_GAME_IDS = new Set\(\[([\s\S]*?)\]\);/);

  assert.ok(comingSoonIds && teacherProIds && creatorOnlyIds);
  for (const ids of [comingSoonIds[1], teacherProIds[1], creatorOnlyIds[1]]) {
    assert.doesNotMatch(ids, /'lakersracer'/);
  }
  assert.match(catalog, /lakersracer:\s*\{[\s\S]*?name:\s*"Lakers Showtime Racer"/);
  assert.match(component, /height:\s*100%;\s*min-height:\s*0/);
  assert.match(component, /grid-template-columns:\s*minmax\(0,\s*1\.45fr\)\s+minmax\(250px,\s*0\.8fr\)/);
  assert.match(component, /\.lsr-viewport\s*\{[^}]*grid-column:\s*1;[^}]*grid-row:\s*1\s*\/\s*4/);
  assert.match(component, /\.lsr-players\s*\{[^}]*grid-column:\s*2;[^}]*grid-row:\s*1/);
  assert.match(component, /@media \(max-width: 780px\)\s*\{[\s\S]*?grid-template-columns:\s*minmax\(0,\s*1fr\)/);
});

test('Animal Class Quest text uses strong contrast over its illustrated backgrounds', () => {
  const component = read('games/animal-class-quest/AnimalClassQuest.jsx');

  assert.match(component, /color:"#fff",textShadow:"0 2px 8px rgba\(0,0,0,0\.9\)/);
  assert.match(component, /background:"rgba\(4,26,38,0\.82\)"/);
  assert.match(component, /border:"1px solid rgba\(255,255,255,0\.4\)"/);
});

test('Know It All offers Chinese and Thai help through the shared game navbar', () => {
  const component = read('games/know-it-all/KnowItAll.jsx');
  const route = read('app/games/[game]/page.tsx');
  const shell = read('engine/layout/GameShell.tsx');
  const chineseTranslations = component.split('const QUESTION_TRANSLATIONS = [')[1].split('\n];')[0];
  const thaiTranslations = component.split('const THAI_QUESTION_TRANSLATIONS = [')[1].split('\n];')[0];

  assert.equal((chineseTranslations.match(/\{ question:/g) || []).length, 25);
  assert.equal((thaiTranslations.match(/\{ question:/g) || []).length, 25);
  assert.match(component, /useGameTranslation\(\)/);
  assert.match(component, /helpLanguage === "th" \? THAI_QUESTION_TRANSLATIONS : QUESTION_TRANSLATIONS/);
  assert.match(component, /lang=\{translationLang\}/);
  assert.match(shell, /Choose game help language/);
  assert.match(shell, /<GameTranslationProvider value=\{\{ language: helpLanguage, setLanguage: changeHelpLanguage \}\}>/);
  assert.match(shell, /localStorage\.getItem\('gameHelpLanguage'\)/);
  assert.match(shell, /localStorage\.setItem\('gameHelpLanguage', language\)/);
  assert.match(shell, /<option value="zh-CN">\{shellOption\('Chinese 🇨🇳'\)\}<\/option>/);
  assert.match(shell, /<option value="th">\{shellOption\('Thai 🇹🇭'\)\}<\/option>/);
  assert.doesNotMatch(route, /knowItAllHelpLanguage|knowItAllHelpControl|Choose Know It All help language/);
});

test('The shared help selector translates game-shell controls and Know It All setup guidance', () => {
  const component = read('games/know-it-all/KnowItAll.jsx');
  const context = read('engine/layout/GameTranslationContext.tsx');
  const shell = read('engine/layout/GameShell.tsx');

  assert.match(context, /export function GameHelpText/);
  assert.match(context, /25 Amazing Facts/);
  assert.match(context, /1 point per correct answer/);
  assert.match(shell, /shellLabel\(paused \? 'Resume' : 'Pause'\)/);
  assert.match(shell, /shellLabel\(isFullscreen \? 'Exit full screen' : 'Full screen'\)/);
  assert.match(component, /<GameHelpText english="Who’s taking the challenge\?" \/>/);
  assert.match(component, /<GameHelpText english="How to Play 25 Amazing Facts" as="span" \/>/);
  assert.match(component, /<GameHelpText english="Continue to main menu →" \/>/);
  assert.match(component, /<GameHelpText english="Check answer" \/>/);
  assert.match(component, /<GameHelpText english=\{current === total - 1 \? "See my results →" : "Next question →"\} \/>/);
  assert.match(component, /\.kq-root\[data-screen="how-to"\] \.start-details \{\s*gap: 10px;\s*margin-top: 16px;/);
  assert.match(component, /\.kq-root\[data-screen="how-to"\] \.hero > \.btn-primary \{\s*width: min\(100%, 720px\);\s*min-height: 60px;\s*margin-top: 10px;/);
  assert.match(component, /@media \(max-width: 380px\)[\s\S]*?\.kq-root\[data-screen="how-to"\] \.hero > \.btn-primary \{\s*min-height: 52px;/);
  assert.match(component, /\.kq-root\[data-screen="how-to"\] \.app \{\s*min-height: calc\(100vh - 72px\);\s*align-content: center;/);
  assert.match(component, /\.kq-root\[data-screen="start"\] \.app \{\s*min-height: calc\(100vh - 72px\);\s*align-content: center;/);
  assert.match(component, /\.kq-root\[data-screen="quiz"\] \{\s*background-image: url\("\/assets\/games\/know-it-all\/know-it-all-game-bg\.webp"\);\s*background-attachment: fixed;/);
  assert.match(component, /const activeVisual = answered \? visual\.answer : visual\.question/);
});

test('Know It All splits questions from context art and switches to the answer image after checking', () => {
  const component = read('games/know-it-all/KnowItAll.jsx');
  const questions = component.split('const QUESTIONS = [')[1].split('\n];')[0];
  const visuals = component.split('const QUESTION_VISUALS = [')[1].split('\n];')[0];
  const imageSources = [...visuals.matchAll(/src: "([^"]+)"/g)].map(([, src]) => src);

  assert.equal((questions.match(/\{ category:/g) || []).length, 25);
  assert.equal((visuals.match(/\bquestion: \{/g) || []).length, 25);
  assert.equal((visuals.match(/\banswer: \{/g) || []).length, 25);
  assert.equal(imageSources.length, 50);
  imageSources.forEach(src => assert.ok(fs.existsSync(path.join(root, 'public', src.slice(1))), src));
  assert.match(component, /const visual = QUESTION_VISUALS\[current\]/);
  assert.match(component, /const activeVisual = answered \? visual\.answer : visual\.question/);
  assert.match(component, /aria-label=\{answered \? "Answer context image" : "Question context image"\}/);
  assert.match(component, /src=\{activeVisual\.src\}/);
  assert.match(component, /alt=\{activeVisual\.alt\}/);
  assert.match(component, /\.question-layout\s*\{[^}]*grid-template-columns:\s*minmax\(0,\s*1\.1fr\)\s+minmax\(280px,\s*0\.9fr\)/);
  assert.match(component, /\.question-content/);
  assert.match(component, /\.question-layout > \.question-visual \{ grid-column: 2; grid-row: 1; \}/);
  assert.match(component, /@media \(max-width: 760px\) and \(orientation: portrait\)[\s\S]*?\.question-content \{\s*display: contents;/);
  assert.match(component, /function createOptionOrders\(\)/);
  assert.match(component, /setOptionOrders\(createOptionOrders\(\)\)/);
  assert.match(component, /const selectedOption = selected === null \? null : optionOrders\[current\]\[selected\]/);
  assert.match(component, /const originalIndex = optionOrders\[current\]\[index\]/);
  assert.doesNotMatch(component, /<header className="topline">/);
  assert.match(visuals, /nile-question\.webp/);
  assert.match(visuals, /nile-answer\.webp/);
});

test('player badge, playtime tracking, and Emoji Spelling HUD use persistent profile data', () => {
  const constants = read('constants/index.ts');
  const provider = read('providers/GameProvider.tsx');
  const firebase = read('lib/firebase.ts');
  const appShell = read('components/AppShell.tsx');
  const trophy = read('app/trophy/page.tsx');
  const trophyStyles = read('app/trophy/trophy.css');
  const emojiGame = read('games/emoji-spelling-game/EmojiSpellingMaster.jsx');
  const styles = read('app/globals.css');
  const rules = read('firestore.rules');
  const profile = read('app/profile/page.tsx');
  const coverStyle = read('lib/use-cover-art-style.ts');

  assert.match(constants, /DEFAULT_PLAYER_AVATAR = '\/assets\/images\/avatars\/robot-avatar\.webp'/);
  assert.ok(fs.existsSync(path.join(root, 'public/assets/images/avatars/robot-avatar.webp')));
  assert.match(provider, /savedAvatar === '\/assets\/images\/avatars\/astro-explorer-avatar\.svg' && !ownedItems\.includes\('avatar-astronaut'\)/);
  assert.match(provider, /totalPlaySeconds: number/);
  assert.match(provider, /joinedAt: string/);
  assert.match(provider, /Math\.max\(local\.totalPlaySeconds \|\| 0, remote\.totalPlaySeconds \|\| 0\)/);
  assert.match(provider, /addUserPlayTime\(uid, wholeSeconds\)/);
  assert.match(firebase, /totalPlaySeconds: increment\(seconds\)/);
  assert.match(appShell, /pathname\.startsWith\('\/games\/'\)/);
  assert.match(appShell, /document\.visibilityState === 'visible'/);
  assert.match(appShell, /visibilitychange/);
  assert.match(trophy, /level <= 5\) return \{ name: 'Bronze'/);
  assert.match(trophy, /level <= 10\) return \{ name: 'Silver'/);
  assert.match(trophy, /level <= 15\) return \{ name: 'Gold'/);
  assert.match(trophy, /level <= 20\) return \{ name: 'Platinum'/);
  assert.match(trophy, /name: 'Diamond'/);
  assert.match(trophy, /Joined/);
  assert.match(trophy, /Game time/);
  assert.match(trophy, /Change avatar/);
  assert.match(trophyStyles, /\.trophy-player-badge--silver/);
  assert.match(trophyStyles, /\.trophy-player-badge--gold/);
  assert.match(trophyStyles, /\.trophy-player-badge--diamond/);
  assert.match(emojiGame, /PlayerAvatar value=\{player\.avatar\}/);
  assert.match(emojiGame, /\{playerName\}/);
  assert.doesNotMatch(emojiGame, /level\.toUpperCase\(\)/);
  assert.match(profile, /DEFAULT_PLAYER_AVATAR/);
  assert.match(rules, /'totalPlaySeconds'/);
  assert.match(styles, /emoji-spelling-welcome-bg\.webp'\) center \/ cover no-repeat/);
  assert.match(coverStyle, /Math\.max\(width, height \* aspectRatio\)/);
  assert.match(coverStyle, /ResizeObserver/);
  assert.match(emojiGame, /useCoverArtStyle\(menuStageRef, 1672 \/ 941, 941 \/ 1672/);
  assert.match(styles, /\.emoji-spelling-welcome-art \{[^}]*width: max\(100%, calc\(\(100svh - 61px\) \* 1\.777\)\)/);
  assert.match(styles, /\.esm-menu-controls \{[^}]*width: 100%; height: 100%/);
  assert.match(styles, /emoji-spelling-welcome-art \{ width: max\(100%, calc\(\(100svh - 61px\) \* 0\.563\)\)/);
  assert.match(styles, /emoji-spelling-welcome-bg-phone\.webp/);
});

test('Know It All uses stage backgrounds and portrait-specific artwork', () => {
  const component = read('games/know-it-all/KnowItAll.jsx');
  const route = read('app/games/[game]/page.tsx');
  const catalog = read('games/catalog.data.ts');
  const styles = read('app/globals.css');
  const gameEntry = catalog.split('knowitall: {')[1].split('\n  },')[0];
  const referencedAssets = [
    ...component.matchAll(/url\(["'](\/assets\/games\/know-it-all\/[^"')]+)["']\)/g),
    ...styles.matchAll(/url\(["'](\/assets\/games\/know-it-all\/[^"')]+)["']\)/g),
  ].map(([, src]) => src);

  assert.match(gameEntry, /cover: "\/assets\/covers\/know-it-all-cover\.webp"/);
  assert.ok(fs.existsSync(path.join(root, 'public/assets/covers/know-it-all-cover.webp')));
  assert.match(component, /data-screen=\{screen\}/);
  assert.match(component, /data-screen="player-info"\][^{]*\{[^}]*know-it-all-user-input-bg\.webp/);
  assert.match(component, /data-screen="start"\][^{]*\{[^}]*know-it-all-main-menu-bg\.webp/);
  assert.match(component, /data-screen="quiz"\][^{]*\{[^}]*know-it-all-game-bg\.webp/);
  assert.match(component, /data-screen="result"\][^{]*\{[^}]*know-it-all-victory-bg\.webp/);
  assert.match(component, /@media \(max-width: 760px\) and \(orientation: portrait\)/);
  assert.match(component, /\.question-layout > \.question-visual \{\s*grid-column: 2;\s*grid-row: 1;/);
  assert.match(component, /\.question-content \{\s*display: contents;/);
  assert.match(component, /\.question-intro \{\s*grid-row: 1;/);
  assert.match(component, /\.question-answers \{\s*grid-row: 3;/);
  assert.match(route, /know-it-all-route-welcome/);
  assert.match(route, /className="know-it-all-welcome-start"/);
  assert.match(route, /aria-label="Start Know It All"/);
  assert.match(styles, /know-it-all-route-welcome \{[^}]*background: url\('\/assets\/games\/know-it-all\/know-it-all-welcome-bg\.webp'\)/);
  assert.match(styles, /know-it-all-welcome-phone-bg\.webp/);
  referencedAssets.forEach(src => assert.ok(fs.existsSync(path.join(root, 'public', src.slice(1))), src));
});

test('Know It All presents player setup, menu, quiz, and results on its game page', () => {
  const component = read('games/know-it-all/KnowItAll.jsx');
  const route = read('app/games/[game]/page.tsx');

  assert.match(component, /const \[screen, setScreen\] = useState\("player-info"\)/);
  assert.match(component, /id="know-it-all-player-name"/);
  assert.match(component, /if \(playerName\.trim\(\)\) setScreen\("how-to"\)/);
  assert.match(component, /screen === "how-to"/);
  assert.match(component, /setScreen\("start"\)/);
  assert.match(component, /screen === "start"/);
  assert.match(component, /\{screen === "how-to" && \(\s*<section className="hero">/);
  assert.match(component, /\.kq-root\[data-screen="how-to"\] \{\s*background-image: url\("\/assets\/games\/know-it-all\/know-it-all-main-menu-bg\.webp"\)/);
  assert.match(component, /\.kq-root\[data-screen="player-info"\] \.app \{\s*min-height: calc\(100vh - 72px\);\s*align-content: center;/);
  assert.match(component, /screen === "quiz"/);
  assert.match(component, /screen === "result"/);
  assert.match(route, /const profileName = auth\?\.currentUser/);
  assert.match(route, /profileName=\{profileName\}/);
});

test('Quiz backgrounds stay fixed while answer feedback changes game content', () => {
  const sportsStyles = read('games/emoji-sports-quiz/EmojiSportsQuiz.css');
  const generalKnowledgeStyles = read('games/general-knowledge-quiz/general-knowledge-quiz.css');
  const sportsQuiz = read('games/emoji-sports-quiz/EmojiSportsQuiz.jsx');
  const generalKnowledgeQuiz = read('games/general-knowledge-quiz/GeneralKnowledgeQuiz.jsx');

  for (const mode of ['modes', 'emoji', 'spell', 'sentence']) {
    assert.match(sportsStyles, new RegExp(`\\.emoji-sports-page-${mode} \\{[^}]*background-attachment: fixed;`));
  }
  assert.match(generalKnowledgeStyles, /\.gk-quiz\.is-play\{[^}]*background-attachment:fixed/);
  assert.match(sportsQuiz, /setAnswered\(true\)/);
  assert.match(generalKnowledgeQuiz, /setLocked\(true\)/);
});

test('Know It All is featured on the hub and games catalogue', () => {
  const constants = read('constants/index.ts');
  const hub = read('app/hub/page.tsx');
  const games = read('app/games/page.tsx');

  assert.match(constants, /'knowitall',/);
  assert.match(hub, /FEATURED_GAME_IDS\.filter/);
  assert.match(games, /FEATURED_GAME_IDS\.filter/);
});

test('Colour Tunes uses its new stage backgrounds and cover without a Colour Clash menu title', () => {
  const component = read('games/colour-clash/ColourClash.jsx');
  const catalog = read('games/catalog.data.ts');
  const gameRoute = read('app/games/[game]/page.tsx');
  const styles = read('app/globals.css');
  const rootDir = path.join(root, 'public');
  const menu = component.split('if (screen === "menu")')[1].split('if (phase === "gameover")')[0];

  assert.match(catalog.split('colourclash: {')[1].split('\n  },')[0], /cover: "\/assets\/covers\/colour-tunes-cover\.webp"/);
  assert.ok(fs.existsSync(path.join(rootDir, 'assets/covers/colour-tunes-cover.webp')));
  assert.ok(fs.existsSync(path.join(rootDir, 'assets/games/colour-clash/colour-tunes-general-bg.webp')));
  assert.ok(fs.existsSync(path.join(rootDir, 'assets/games/colour-clash/colour-tunes-welcome-bg.webp')));
  assert.match(component, /colour-tunes-general-bg\.webp/);
  assert.doesNotMatch(menu, /COLOUR CLASH/);
  assert.match(gameRoute, /isColourClash \? \([\s\S]*?colour-tunes-route-welcome/);
  assert.match(styles, /game-shell--colourclash \.route-game-welcome\.colour-tunes-route-welcome \{[^}]*background: url\('\/assets\/games\/colour-clash\/colour-tunes-welcome-bg\.webp'\)/);
});

test('Toast notifications use opaque game-accent surfaces for readable contrast', () => {
  const appShell = read('components/AppShell.tsx');
  const styles = read('app/globals.css');

  assert.match(appShell, /GAME_BAR_COLOR\[gameId\]/);
  assert.match(appShell, /'--game-toast-accent'/);
  assert.match(styles, /\.toast \{[\s\S]*?background: #182438;/);
  assert.match(styles, /\.achievement-toast \{[\s\S]*?background: #182438;/);
  assert.match(styles, /\.achievement-toast--game \{[\s\S]*?background: color-mix\(in srgb, var\(--game-toast-accent, #475569\) 28%, #111827\)/);
  assert.match(styles, /\.game-route-wrap \.toast \{[\s\S]*?color: #fff;/);
});

test('Reading Rescue provides Chinese and Thai story translations but not in Find the Letter', () => {
  const component = read('games/finn-the-fox/ReadingRescue.jsx');
  const translations = read('games/finn-the-fox/readingRescueTranslations.js');
  const chinese = translations.split("'zh-CN': {")[1].split('  },\n  th: {')[0];
  const thai = translations.split('  th: {')[1].split('\n  },\n};')[0];

  assert.equal((chinese.match(/\{ title: '/g) || []).length, 33);
  assert.equal((thai.match(/\{ title: '/g) || []).length, 33);
  assert.match(component, /paginateStoryPages\(sourcePages, level\)/);
  assert.match(component, /paginateStoryPages\(story\.pages, level\)/);
  assert.match(component, /if \(phase === 'story'\)[\s\S]*ff-translation-controls/);
  assert.match(component, /READING_RESCUE_TRANSLATIONS\[storyLanguage\]\[level\]\[currentPage\.translationIndex\]/);
  assert.match(component, /className="ff-story-translation" lang=\{storyLanguage\}/);
  assert.match(component, /if \(phase === 'letter-game'\)[\s\S]*<FindTheLetter/);
});

test('Hub and games pages advertise the four newest catalog additions dynamically', () => {
  const catalog = read('games/catalog.data.ts');
  const hub = read('app/hub/page.tsx');
  const games = read('app/games/page.tsx');

  assert.match(catalog, /GAME_KEYS\.filter\(\(id\) => available\.has\(id\)\)\.slice\(-4\)\.reverse\(\)/);
  const catalogIds = [...catalog.matchAll(/^  (\w+):\s*\{/gm)].map((match) => match[1]);
  const newestCatalogIds = catalogIds.slice(-4);
  assert.ok(newestCatalogIds.includes('santashiddentreasure'));
  assert.ok(newestCatalogIds.includes('grinchgoldengift'));
  assert.match(hub, /getLatestGameKeys\(visibleGameIds\)/);
  assert.match(games, /getLatestGameKeys\(availableGameIds\)/);
});

test('Grinch Golden Gift uses its full-screen artwork and a compact setup dialog', () => {
  const component = read('games/grinch-golden-gift/GrinchGoldenGift.tsx');
  const styles = read('games/grinch-golden-gift/grinchGoldenGift.css');

  assert.doesNotMatch(component, /WHOVILLE WINTER GAME/);
  assert.doesNotMatch(component, /className="ggg-grinch"|elf-red-shocked\.webp/);
  assert.doesNotMatch(component, /ggg-player-avatar|elf-red-cane\.webp|elf-cane\.webp/);
  assert.doesNotMatch(styles, /\.ggg-player-avatar/);
  assert.match(styles, /\.ggg-root\s*\{[^}]*background:[^}]*grinch-fireplace-room\.webp/);
  assert.match(styles, /\.ggg-root\s*\{[^}]*height:\s*100%;[^}]*min-height:\s*100%/);
  assert.match(styles, /@media \(max-width: 700px\) and \(orientation: portrait\)\s*\{[\s\S]*?\.ggg-root\s*\{\s*background-image:\s*url\('\/assets\/games\/grinch-golden-gift\/grinch-fireplace-room-portrait\.webp\?v=2'\)/);
  assert.match(styles, /@media \(max-width: 700px\) and \(orientation: landscape\)\s*\{\s*\.ggg-root\s*\{\s*background-image:\s*url\('\/assets\/games\/grinch-golden-gift\/grinch-fireplace-room\.webp\?v=2'\)/);
  assert.match(styles, /\.ggg-modal-actions button,[^}]*\.ggg-modal-start\s*\{[^}]*display:\s*inline-flex;[^}]*min-height:\s*46px;[^}]*align-items:\s*center;[^}]*justify-content:\s*center;[^}]*padding:\s*10px 20px/);
  assert.ok(fs.existsSync(path.join(root, 'public/assets/games/grinch-golden-gift/grinch-fireplace-room.webp')));
  assert.ok(fs.existsSync(path.join(root, 'public/assets/games/grinch-golden-gift/grinch-fireplace-room-portrait.webp')));
  assert.doesNotMatch(styles, /\.ggg-scene\s*\{[^}]*grinch-fireplace-room/);
  assert.match(styles, /\.ggg-scene\s*\{[^}]*border:\s*0;[^}]*border-radius:\s*0;/);
  assert.match(styles, /\.ggg-scene\s*\{[^}]*--ggg-grid-columns:\s*5;[^}]*grid-template-columns:\s*repeat\(var\(--ggg-grid-columns\), var\(--ggg-stocking-size\)\)/);
  assert.match(styles, /\.ggg-stockings\s*\{[^}]*grid-column:\s*1 \/ -1;[^}]*grid-template-columns:\s*repeat\(var\(--ggg-grid-columns\), var\(--ggg-stocking-size\)\)[^}]*grid-auto-rows:\s*var\(--ggg-stocking-size\)/);
  assert.match(styles, /\.ggg-footer\s*\{[^}]*grid-column:\s*1 \/ -1;[^}]*width:\s*100%/);
  assert.match(styles, /\.ggg-feedback\s*\{[^}]*grid-column:\s*1 \/ -1;[^}]*width:\s*100%/);
  assert.match(styles, /\.ggg-footer-actions\s*\{[^}]*width:\s*100%;[^}]*justify-content:\s*center/);
  assert.match(component, /<section className="ggg-scene"[\s\S]*<div className="ggg-feedback" role="status">\{message\}<\/div>[\s\S]*<div className="ggg-stockings">[\s\S]*<footer className="ggg-footer">/);
  assert.match(styles, /\.ggg-feedback:empty\s*\{\s*visibility:\s*hidden;\s*opacity:\s*0;/);
  assert.match(styles, /@media \(max-width: 700px\) and \(orientation: portrait\)[\s\S]*?\.ggg-scoreboard \{ margin-top: auto; \}[\s\S]*?\.ggg-scene \{ --ggg-grid-columns: 4; flex: 0 0 auto; min-height: 0; margin-bottom: auto; \}/);
  assert.doesNotMatch(component, /ggg-snow|ggg-subtitle|STOCKING WALL|20 stockings left|Pick a stocking\. There are 2 Grinch traps hiding|gold-sparkles\.webp/);
  assert.doesNotMatch(styles, /\.ggg-snow|\.ggg-subtitle|\.ggg-board-meta|\.ggg-rules/);
  assert.match(component, /setSetupStep\(seenInstructions\.includes\(mode\) \? 'players' : 'how-to-play'\)/);
  assert.match(component, /className="ggg-help"/);
  assert.match(component, />How to play<\/button>/);
  assert.match(component, /Candy cane: \+1/);
  assert.match(component, /Grinch trap: −2/);
  assert.match(component, /Empty stocking: no change/);
  assert.match(component, /const TARGET_CANES = 4/);
  assert.match(component, /current\.canes >= TARGET_CANES/);
  assert.match(component, /found all \$\{TARGET_CANES\} candy canes/);
  assert.match(component, /Collect \{TARGET_CANES\} candy canes/);
  assert.match(component, /<small>\/ \{TARGET_CANES\}<\/small>/);
  assert.match(component, /winner !== null && \([\s\S]*?className="ggg-modal-card ggg-victory-card"[\s\S]*?\{players\[winner\]\.name\} wins![\s\S]*?Play again/);
  assert.match(component, /chooseMode\('regular'\)/);
  assert.match(component, /chooseMode\('esl'\)/);
  assert.match(component, /Answer a Christmas question before each stocking pick/);
  assert.match(component, /questionOpen && setupStep === null && gameMode === 'esl'/);
  assert.match(component, /questionUnlocked \|\| questionOpen/);
  assert.match(component, /const ESL_RESULT_PAUSE_MS = 2500/);
  assert.match(component, /if \(gameMode === 'esl'\) \{[\s\S]*?setNextQuestionPending\(true\)/);
  assert.match(component, /setTimeout\(\(\) => \{\s*setQuestionOpen\(true\);[\s\S]*?ESL_RESULT_PAUSE_MS/);
  assert.match(component, /ggg-name-fields/);
  assert.match(styles, /\.ggg-scene\s*\{[^}]*--ggg-stocking-size:\s*clamp\(72px, 6\.2vw, 88px\)/);
  assert.match(styles, /@media \(max-width: 700px\)[\s\S]*?\.ggg-scene \{ --ggg-stocking-size: min\(80px, 20vw\)/);
  assert.match(styles, /@media \(min-width: 701px\) and \(max-width: 1024px\)\s*\{\s*\.ggg-scene \{ --ggg-stocking-size: 88px; --ggg-grid-gap: 10px; \}/);
  assert.match(styles, /@media \(min-width: 701px\) and \(max-width: 1024px\)[\s\S]*?\.ggg-feedback \{ min-height: 52px;/);
  assert.match(styles, /@media \(min-width: 1025px\)[\s\S]*?\.ggg-scene \{ --ggg-stocking-size: clamp\(116px, 8\.5vw, 126px\); --ggg-grid-gap: 6px; row-gap: 4px; \}/);
  assert.match(styles, /@media \(min-width: 1025px\)[\s\S]*?\.ggg-help, \.ggg-reset \{ min-height: 56px; padding: 12px 24px; font-size: 1\.15rem; \}/);
  assert.match(styles, /\.ggg-stocking\s*\{[^}]*width:\s*100%;[^}]*height:\s*100%;[^}]*aspect-ratio:\s*1;[^}]*border-radius:\s*20px/);
  assert.match(styles, /\.ggg-scene\s*\{[^}]*min-height:\s*520px/);
});

test('Christmas Feast integrates all 30 food sprites into its gallery and questions', () => {
  const component = read('games/christmas-feast/ChristmasFeastChallenge.jsx');
  const assetDir = path.join(root, 'public/assets/games/christmas-feast');
  const spriteFiles = fs.readdirSync(assetDir).filter(file => file.endsWith('.webp'));

  assert.equal(spriteFiles.length, 30);
  assert.match(component, /FOOD_SPRITE_CATEGORIES/);
  assert.match(component, /FOOD_SPRITE_BY_ID\[item\.id\]\.src/);
  assert.match(component, /questionSprite && <Image className="question-food-art"/);
  for (const id of ['roast-turkey', 'stuffed-turkey', 'brussels-sprouts', 'braai-grill', 'mince-pies', 'tamales', 'jollof-rice', 'sorrel-drink', 'maheu']) {
    assert.ok(spriteFiles.includes(`${id}.webp`), `Missing food sprite ${id}`);
  }
});

test('Christmas Feast opens directly to its mode menu and keeps the new cover artwork', () => {
  const component = read('games/christmas-feast/ChristmasFeastChallenge.jsx');
  const catalog = read('games/catalog.data.ts');
  const styles = read('games/christmas-feast/christmas-feast.css');

  assert.match(catalog, /christmasfeast:\s*\{[\s\S]*?cover:\s*"\/assets\/covers\/christmas-feast-cover\.webp"/);
  assert.match(component, /\{!gameStarted \? \([\s\S]*?<main className="christmas-intro">/);
  assert.doesNotMatch(component, /splashSeen|christmas-splash-(?:screen|art|play)|splash-(?:landscape|portrait)/);
  assert.match(component, /className="christmas-festive-float float-gift"/);
  assert.match(component, /className="christmas-festive-float float-bell"/);
  assert.match(styles, /\.snow-eight\s*\{/);
  assert.match(styles, /@keyframes festiveFloat/);
  for (const asset of [
    'public/assets/covers/christmas-feast-cover.webp',
    'public/assets/.optimized/covers/christmas-feast-cover-card.webp',
  ]) {
    assert.ok(fs.existsSync(path.join(root, asset)), `${asset} should exist`);
  }
});

test('Christmas Feast enlarges food art and keeps its translation control icon-sized', () => {
  const styles = read('games/christmas-feast/christmas-feast.css');

  assert.match(styles, /\.intro-food img\s*\{[^}]*width:\s*clamp\(78px,8vw,96px\);[^}]*height:\s*clamp\(78px,8vw,96px\)/);
  assert.match(styles, /\.question-food-art\s*\{[^}]*height:\s*clamp\(170px, 20vh, 210px\)/);
  assert.match(styles, /\.intro-food img\s*\{[^}]*width:\s*clamp\(48px, 16vw, 68px\)/);
  assert.match(styles, /\.question-food-art\s*\{[^}]*height:\s*clamp\(150px, 18vh, 180px\)/);
  assert.match(styles, /\.game-shell\.game-shell--christmasfeast \.game-header-actions \.game-shell-topbar-stats > \.game-shell-header-action\.christmas-navbar-language\s*\{[^}]*flex:\s*0 0 44px;[^}]*width:\s*44px;[^}]*min-width:\s*44px/);
  assert.match(styles, /\.answer-option\s*\{[^}]*min-height:\s*88px/);
  assert.match(styles, /\.answer-option\s*\{[^}]*min-height:\s*76px/);
  assert.match(styles, /grid-template-areas:\s*"header header" "content art"/);
  assert.match(styles, /\.learning-card\s*\{[^}]*max-width:\s*880px/);
});

test('Christmas Feast uses matching mode buttons and sends desktop quiz art beside the question', () => {
  const component = read('games/christmas-feast/ChristmasFeastChallenge.jsx');
  const styles = read('games/christmas-feast/christmas-feast.css');

  assert.equal((component.match(/className="christmas-primary-btn" onClick=\{\(\) => requestMode\("(?:learn|vocabulary|general)"\)\}/g) || []).length, 3);
  assert.match(component, /const HOW_TO_PLAY_COPY =/);
  assert.match(component, /const requestMode = \(mode\) =>/);
  assert.match(component, /if \(seenInstructionModes\.includes\(mode\)\)/);
  assert.match(component, /className="christmas-how-to-play-backdrop"/);
  assert.match(component, /role="dialog" aria-modal="true" aria-labelledby="christmas-how-to-play-title"/);
  assert.match(styles, /\.christmas-how-to-play-backdrop\s*\{/);
  assert.match(component, /<div className="question-content">/);
  assert.match(component, /questionSprite && <Image className="question-food-art"/);
  assert.match(component, /<section className="question-card">[\s\S]*?<div className="question-card-header">[\s\S]*?<div className="question-category">[\s\S]*?<div className="quiz-topline">/);
  assert.match(styles, /\.question-card\s*\{[^}]*min-height:\s*clamp\(480px, 68svh, 720px\)/);
  assert.match(styles, /grid-template-areas:\s*"header header" "content art"/);
  assert.match(styles, /@media \(min-width: 700px\) and \(max-width: 999px\) and \(orientation: landscape\)/);
  assert.match(styles, /@media \(max-width: 900px\)\s*\{\s*\.christmas-game \{[^}]*overflow-y: auto;/);
  assert.match(styles, /@media \(min-width: 700px\) and \(max-width: 900px\) and \(max-height: 600px\) and \(orientation: landscape\)/);
});

test('the Christmas Collection games open their own menus from the GameShell main-menu action', () => {
  const route = read('app/games/[game]/page.tsx');
  const santaRun = read('games/santa-run/SantaRun.tsx');
  const santaRunFrame = read('public/games/santa-run/index.html');
  const santaTreasure = read('games/santa-hidden-treasure/SantasHiddenTreasure.jsx');

  assert.match(route, /gameId === 'santarun'[\s\S]*?santa-run:main-menu/);
  assert.match(route, /gameId === 'santashiddentreasure'[\s\S]*?santaHiddenTreasureStartAtMenu/);
  assert.match(route, /gameId === 'grinchgoldengift' \|\| gameId === 'christmasfeast'[\s\S]*?setShowRouteWelcome\(false\)[\s\S]*?setGameSession/);
  assert.match(route, /GAME_WITH_WELCOME|GAMES_WITH_WELCOME/);
  assert.match(santaRun, /window\.addEventListener\('santa-run:main-menu'/);
  assert.match(santaRunFrame, /event\.data\.type === 'santa-run:main-menu'\) quitToMenu\(\)/);
  assert.match(santaTreasure, /startAtMenu \? 'welcome' : 'splash'/);
  assert.match(santaTreasure, /santa-hidden-treasure:main-menu/);
});

test('Christmas Feast balances correct-answer positions across all four choices', async () => {
  const { createAnswerOrders } = await import('../games/christmas-feast/answer-orders.mjs');
  const answerOrders = createAnswerOrders(Array(15).fill(0), () => 0.37);
  const correctPositions = answerOrders.map((order) => order.indexOf(0));
  const positionCounts = [0, 0, 0, 0];

  for (const [questionIndex, order] of answerOrders.entries()) {
    assert.deepEqual([...order].sort(), [0, 1, 2, 3]);
    positionCounts[correctPositions[questionIndex]] += 1;
    if (questionIndex > 0) assert.notEqual(correctPositions[questionIndex], correctPositions[questionIndex - 1]);
  }

  assert.deepEqual(positionCounts, [4, 4, 4, 3]);
});

test('Christmas Feast pairs translated answer choices with their English text', () => {
  const component = read('games/christmas-feast/ChristmasFeastChallenge.jsx');
  const styles = read('games/christmas-feast/christmas-feast.css');

  assert.match(component, /const getOptions = \(q\) => language === "th" \? q\.thOptions : language === "zh" \? q\.zhOptions : q\.options/);
  assert.match(component, /language !== "en" && <span className="answer-option-english">\{question\.options\[optionIndex\]\}<\/span>/);
  assert.match(styles, /\.answer-option-copy\s*\{/);
  assert.match(styles, /\.answer-option-english\s*\{/);
});

test('Christmas Feast provides bilingual learning cards and a separate vocabulary quiz', async () => {
  const { createVocabularyQuestions, FOOD_ITEMS } = await import('../games/christmas-feast/vocabulary.mjs');
  const component = read('games/christmas-feast/ChristmasFeastChallenge.jsx');
  const items = FOOD_ITEMS;
  const vocabularyQuestions = createVocabularyQuestions(() => 0.37);

  assert.equal(items.length, 30);
  assert.ok(items.every((item) => item.label && item.th && item.zh));
  assert.equal(new Set(vocabularyQuestions.map((question) => question.spriteId)).size, 15);
  for (const question of vocabularyQuestions) {
    assert.equal(question.options.length, 4);
    assert.equal(question.thOptions.length, 4);
    assert.equal(question.zhOptions.length, 4);
    assert.ok(question.question && question.th && question.zh);
    assert.equal(question.options[question.answer], items.find((item) => item.id === question.spriteId).label);
  }
  assert.match(component, /onClick=\{\(\) => requestMode\("learn"\)\}/);
  assert.match(component, /onClick=\{\(\) => requestMode\("vocabulary"\)\}/);
  assert.match(component, /onClick=\{\(\) => requestMode\("general"\)\}/);
  assert.match(component, /gameMode === "learn"/);
});

test('game menu ellipsis is centered inside its square navbar control', () => {
  const styles = read('app/globals.css');

  assert.match(styles, /\.game-shell \.game-header-actions \.game-shell-mobile-menu-toggle\s*\{[^}]*justify-content:\s*center;[^}]*align-items:\s*center;[^}]*padding:\s*0;/);
  assert.match(styles, /\.game-shell \.game-header-actions \.game-shell-mobile-menu-toggle > span\s*\{[^}]*line-height:\s*1;/);
});

test('mobile game headers prioritize long titles without showing account counters', () => {
  const header = read('engine/layout/GameHeader.tsx');
  const shell = read('engine/layout/GameShell.tsx');
  const gamePage = read('app/games/[game]/page.tsx');
  const appShell = read('components/AppShell.tsx');
  const toast = read('features/achievements/components/AchievementToast.tsx');
  const styles = read('app/globals.css');

  assert.match(header, /<span className="game-header-name">\{title\}<\/span>/);
  assert.doesNotMatch(header, /AvatarDisplay|playerAvatar/);
  assert.doesNotMatch(shell, /playerAvatar=\{playerAvatar\}/);
  assert.match(styles, /\.game-shell \.game-header-name\s*\{[^}]*min-width:\s*0;[^}]*text-overflow:\s*ellipsis;[^}]*white-space:\s*nowrap;/);
  assert.doesNotMatch(shell, /topBarStats|game-shell-mobile-menu-stats/);
  assert.doesNotMatch(gamePage, /label: 'Best'|label: 'Coins'/);
  assert.match(gamePage, /coins: state\.coins \+ Math\.round\(acc \/ 10\)/);
  assert.match(gamePage, /description: `\+\$\{Math\.round\(acc \/ 2\)\} XP  •  \+\$\{Math\.round\(acc \/ 10\)\} coins  •  \$\{scr\} points`/);
  assert.match(appShell, /eyebrow="GAME RESULTS"/);
  assert.match(toast, /eyebrow = 'Achievement Unlocked!'/);
});

test("welcome screens and Nathan's Space Quiz fit short landscape viewports", () => {
  const styles = read('app/globals.css');
  const quizStyles = read('games/nathans-space-quiz/nathans-space-quiz.css');

  assert.match(styles, /@media \(max-height: 480px\) and \(orientation: landscape\)\s*\{[\s\S]*?\.route-game-welcome-card \{ padding: 20px 24px; \}/);
  assert.match(quizStyles, /@media \(max-height: 480px\) and \(orientation: landscape\)\s*\{[\s\S]*?\.nsq-intro-card \{[\s\S]*?height: calc\(100% - 24px\);[\s\S]*?\.nsq-start \{ min-height: 46px; margin-top: 12px; \}/);
  assert.match(quizStyles, /@media \(max-height: 480px\) and \(orientation: landscape\)\s*\{[\s\S]*?\.nsq-question-card \{[\s\S]*?height: clamp\(160px, 46vh, 200px\);[\s\S]*?min-height: 0;/);
  assert.match(quizStyles, /@media \(max-height: 600px\) and \(orientation: landscape\)\s*\{[\s\S]*?\.nsq-question-card \{ min-height: 0; \}[\s\S]*?\.nsq-feedback \{ min-height: 56px;/);
  assert.match(quizStyles, /\.nsq-question-image \{ min-height: clamp\(90px, 13svh, 118px\); max-height: clamp\(90px, 13svh, 118px\); \}/);
});

test('Quick Fire setup and game controls compact for short landscape screens', () => {
  const styles = read('games/quick-fire/quick-fire.css');

  assert.match(styles, /@media \(max-height: 600px\) and \(orientation: landscape\) \{[\s\S]*?\.qf-root \{[\s\S]*?place-items: start center;[\s\S]*?\.qf-player-panel > \.qf-primary-button \{ min-height: 42px;/);
  assert.match(styles, /\.qf-theme-button \{ min-height: 40px;/);
  assert.match(styles, /\.qf-rule-card \{ min-height: 62px; \}/);
  assert.match(styles, /\.qf-game-panel \{[\s\S]*?grid-template-columns: minmax\(0, 0\.8fr\) minmax\(0, 1\.2fr\);/);
  assert.match(styles, /\.qf-question-card h2 \{ font-size: 1rem; line-height: 1\.15; \}/);
  assert.match(styles, /\.qf-option-button \{ min-height: 38px;/);
});

test('Farm Game keeps welcome screens stacked and name-entry text readable on small viewports', () => {
  const farm = read('games/farm-game/FarmGame.jsx');

  assert.match(farm, /\.farmgamev1-root \{[\s\S]*?min-height: 100%;[\s\S]*?color: #3f3020;/);
  assert.match(farm, /\.farmgamev1-root p \{ color: #4b2f14; \}/);
  assert.match(farm, /\.farmgamev1-root input \{ background: #fff; color: #2c2b26; \}/);
  assert.match(farm, /\.farmgamev1-root input::placeholder \{ color: #6b6253; opacity: 1; \}/);
  assert.match(farm, /@media \(orientation: landscape\) and \(max-height: 500px\) \{[\s\S]*?\.farmgamev1-root #gameScreen \.farm-card \{ display: flex; flex-direction: row;/);
});

test('Harare Run uses separately cropped action sprites and Santa Run style animation timing', () => {
  const catalog = read('games/catalog.data.ts');
  const components = read('games/catalog.components.tsx');
  const game = read('games/harare-run/HarareRun.jsx');
  const gameRoute = read('app/games/[game]/page.tsx');
  const appShell = read('components/AppShell.tsx');
  const styles = read('app/globals.css');
  const manifest = JSON.parse(read('public/assets/games/harare-run/sprite-manifest.json'));
  const scenerySheets = [
    'harareObstacles',
    'harareBuildings',
    'harareTrees',
    'harareTreeSprites',
    'harareClouds',
    'harareBirds',
  ];

  assert.match(catalog, /hararerun:\s*\{[\s\S]*?name:\s*"Harare Run"[\s\S]*?hasComponent:\s*true/);
  assert.match(components, /hararerun:\s*lazyGame\('hararerun'/);
  assert.match(game, /document\.fonts\.load\(fontSpec, 'HARARE RUN'\)/);
  assert.match(game, /drawingContext\.font = '400 ' \+ titleSize \+ 'px ' \+ titleFontFamily/);
  const bootIndex = game.indexOf('/* ==================== BOOT ==================== */');
  const fontLoadIndex = game.indexOf('loadTitleFont().then', bootIndex);
  const firstFrameIndex = game.indexOf('frame = requestAnimationFrame(loop);', bootIndex);
  assert.ok(fontLoadIndex >= 0 && fontLoadIndex < firstFrameIndex, 'wait for Bebas Neue before the first canvas render');
  assert.match(game, /Math\.floor\(animationTime \* 12\) % sprites\.runnerRun\.length/);
  assert.match(game, /holeFall: Array\.from\(\{ length: 6 \}/);
  assert.match(game, /Math\.floor\(\(holeFall\.elapsed \/ HOLE_FALL_DURATION\) \* 5\)/);
  assert.match(game, /drawSpriteGround\(sprites\.holeFall\[5\]/);
  assert.match(game, /const obstacleChance = 0\.12 \+ difficulty \* 0\.72/);
  assert.match(game, /const treeSpacing = S \* 1\.55/);
  assert.match(game, /PH = S \* 0\.15/);
  assert.match(game, /case 'hole':\s+w = S\*0\.14;\s+h = S\*0\.24; break/);
  assert.match(game, /case 'cone':\s+w = S\*0\.16;\s+h = S\*0\.16; break/);
  assert.match(game, /case 'crate':\s+w = S\*0\.16;\s+h = S\*0\.16; break/);
  assert.match(game, /case 'ring':\s+w = S\*0\.24;\s+h = S\*0\.16; break/);
  assert.match(game, /const h = S \* 0\.195;/);
  assert.match(gameRoute, /updatedRecord\.completions === 1[\s\S]*?RUN_GAME_REWARD_MILESTONES\.includes\(updatedRecord\.completions\)/);
  assert.match(gameRoute, /const RUN_GAME_REWARD_MILESTONES = \[5, 10, 25, 50, 100\]/);
  assert.deepEqual(manifest.sheets.holeFall.actions.fall, [0, 1, 2, 3, 4]);
  assert.deepEqual(manifest.sheets.holeFall.actions.hole, [5]);
  assert.match(game, /drawSpriteFit\(sprites\.runnerRun\[frame\]/);
  assert.match(game, /drawSpriteFit\(sprites\.runnerJump/);
  assert.match(game, /drawSpriteGround\(sprites\.runnerSlide/);
  assert.match(game, /drawSpriteFit\(sprites\.runnerFall/);
  assert.match(game, /drawSpriteGround\(sprites\.policeStop/);
  assert.match(game, /drawSpriteGround\(sprites\.kombiMove\[frame\]/);
  assert.match(game, /const onCompleteRef = useRef\(onComplete\)/);
  assert.match(game, /onCompleteRef\.current\?\.\(/);
  assert.match(game, /\}, \[\]\);/);
  assert.match(game, /default:\s+w = S\*0\.13; h = S\*0\.24; break; \/\/ police/);
  assert.match(game, /const kombiHeight = PH \* 1\.55/);
  assert.match(game, /drawSpriteGround\(sprites\.policeStop, x \+ w \* 0\.5, gy, w, h\)/);
  assert.match(game, /drawSpriteGround\(sprites\.kombiMove\[frame\], x \+ w \* 0\.5, gy, w, h\)/);
  assert.match(game, /player\.vy = Math\.max\(player\.vy, 1\.4 \* S\)/);
  assert.doesNotMatch(game, /player\.vy \*= 0\.55/);
  assert.match(game, /const CHECKPOINT_INTERVAL_METERS = 100/);
  assert.match(game, /harareRunBestCheckpoint/);
  assert.match(game, /CHECKPOINT ' \+ checkpointDistance \+ 'm · BEST ' \+ bestCheckpointDistance \+ 'm'/);
  assert.match(game, /SWIPE ↑ TO JUMP  ·  SWIPE ↓ TO SLIDE/);
  assert.match(game, /window\.addEventListener\('pointerup', finishSwipe/);
  assert.match(game, /navigator\.maxTouchPoints > 0/);
  assert.match(game, /obstacleProps: Array\.from\(\{ length: 6 \}/);
  assert.match(game, /const types = difficulty < 0\.25[\s\S]*?\['hole', 'cone', 'crate'\]/);
  assert.match(game, /drawSpriteGround\(sprites\.obstacleProps\[spriteIndex\]/);
  assert.match(game, /const frame = reducedMotion \? 2 : Math\.floor\(animationTime \* 9\) % sprites\.birds\.length/);
  assert.match(game, /const buildingIndex = Math\.floor\(hash\(idx \* 3\.9 \+ 1\.7\) \* sprites\.buildings\.length\)/);
  assert.match(game, /const titleY = compact \? Math\.max\(190, H \* 0\.25\) : H \* 0\.36/);
  assert.match(game, /const promptY = Math\.min\([\s\S]*?py \+ phh \+ Math\.max\(20, H \* 0\.05\)/);
  assert.doesNotMatch(game, /id="btn(?:Jump|Slide)"|className="tbtn"/);
  assert.match(appShell, /achievement-toast--harare/);
  assert.match(styles, /\.achievement-toast--harare\.achievement-toast--game\s*\{[^}]*top:\s*max\(64px/);
  assert.doesNotMatch(game, /drawSheetFrame|frame \* 362/);
  for (const sheetName of scenerySheets) {
    const sheet = manifest.sheets[sheetName];
    assert.equal(
      sheet.frames.length,
      sheetName === 'harareTrees' ? 1 : 6,
      `${sheetName} should declare the source sprite bounds`,
    );
    assert.deepEqual(sheet.sourceSize, { width: 2172, height: 724 });
    assert.ok(
      fs.existsSync(path.join(root, 'public/assets/games/harare-run', sheet.file)),
      `Missing Harare Run sheet: ${sheet.file}`,
    );
  }
  assert.deepEqual(manifest.sheets.runnerRunning.actions.run, [0, 1, 2, 3, 4, 5]);
  assert.equal(manifest.sheets.runnerRunning.minimumFrames.run, 4);
  assert.deepEqual(manifest.sheets.runnerActions.actions.jump, [2]);
  assert.deepEqual(manifest.sheets.runnerActions.actions.slide, [4]);
  assert.deepEqual(manifest.sheets.runnerActions.actions.fall, [5]);
  for (const sheet of Object.values(manifest.sheets)) {
    assert.ok(fs.existsSync(path.join(root, 'public/assets/games/harare-run', sheet.file)), `Missing Harare Run sheet: ${sheet.file}`);
    for (const frame of sheet.frames) {
      assert.ok(fs.existsSync(path.join(root, 'public/assets/games/harare-run', frame.output)), `Missing cropped sprite: ${frame.output}`);
    }
  }
});

test('Santa Run is registered and reports validated iframe completions', async () => {
  const catalog = read('games/catalog.data.ts');
  const components = read('games/catalog.components.tsx');
  const route = read('app/games/[game]/page.tsx');
  const component = read('games/santa-run/SantaRun.tsx');
  const game = read('public/games/santa-run/index.html');
  const runner = read('scripts/qa-gameplay-runner.mjs');
  const nextConfig = read('next.config.js');

  assert.match(catalog, /santarun:\s*\{[\s\S]*?name:\s*"Santa Run"[\s\S]*?hasComponent:\s*true/);
  assert.match(components, /santarun:\s*lazyGame\('santarun',\s*\(\) => import\('@\/games\/santa-run\/SantaRun'\)\)/);
  assert.match(route, /'santarun'/);
  assert.match(component, /event\.origin !== window\.location\.origin/);
  assert.match(component, /event\.source !== frameRef\.current\?\.contentWindow/);
  assert.match(component, /src="\/games\/santa-run\/index\.html\?v=13"/);
  assert.match(component, /window\.addEventListener\('esl-game-session', handleGameSession\)/);
  assert.match(component, /detail\.event === 'paused' \? 'santa-run:pause' : 'santa-run:resume'/);
  assert.match(route, /santarun:\s*\['\/assets\/games\/santa-run\/santa-run-splash-desktop\.webp\?v=9',\s*'\/assets\/games\/santa-run\/santa-run-splash-phone\.webp\?v=9'\]/);
  assert.match(route, /gameId === 'santarun'[\s\S]*?window\.matchMedia\('\(max-width: 700px\) and \(orientation: portrait\)'\)\.matches/);
  assert.match(game, /if\(window\.top===window\.self\)window\.location\.replace\('\/games\/santarun'\)/);
  assert.match(game, /<source media="\(max-width: 700px\) and \(orientation: portrait\)" srcset="\/assets\/games\/santa-run\/santa-run-splash-phone\.webp\?v=9">/);
  assert.match(game, /<img src="\/assets\/games\/santa-run\/santa-run-splash-desktop\.webp\?v=9"/);
  assert.match(game, /\.splash-art img\{object-fit:cover;object-position:center\}/);
  assert.match(game, /QUIZ_INTERVAL = 500, ESL_POINTS = 200/);
  assert.match(game, /nextQuizMeter \+= QUIZ_INTERVAL/);
  assert.match(game, /bonus \+= ESL_POINTS/);
  assert.match(game, /runMode === 'esl' \? QUIZ_INTERVAL : Infinity/);
  assert.match(game, /data-avatar="santa" aria-label="Santa" aria-pressed="false"/);
  assert.match(game, /data-avatar="mrs-claus" aria-label="Mrs\. Claus" aria-pressed="false"/);
  assert.match(game, /data-avatar="tanya" aria-label="Tanya" aria-pressed="false"/);
  assert.match(game, /data-avatar="reindeer" aria-label="Reindeer" aria-pressed="false"/);
  assert.match(game, /data-avatar="snowman" aria-label="Snowman" aria-pressed="false"/);
  assert.match(game, /id="normalModeBtn"/);
  assert.match(game, /id="eslModeBtn"/);
  assert.match(game, /id="duelModeBtn"/);
  assert.match(game, /id="cardDuelModeBtn"/);
  assert.doesNotMatch(game, /gameNavbar|muteBtn|homeBtn|pauseBtn/);
  assert.match(game, /window\.addEventListener\('message'/);
  assert.match(game, /event\.source !== window\.parent/);
  assert.match(game, /event\.data\.type === 'santa-run:pause'/);
  assert.match(game, /id="cardDuelControls"/);
  assert.match(game, /id="howToPlayBtn"/);
  assert.match(game, /id="howToPlayScreen"/);
  assert.match(game, /const seenHowToModes = new Set\(\)/);
  assert.match(game, /if \(seenHowToModes\.has\(mode\)\)/);
  assert.match(game, /function showHowToPlay\(mode = null\)/);
  for (const mode of ['normal', 'esl', 'duel', 'cardDuel']) {
    assert.match(game, new RegExp(`data-mode="${mode}"`));
  }
  assert.match(game, /Endless running\. See how far you can go\./);
  assert.match(game, /Answer Christmas questions at checkpoints\./);
  assert.match(game, /id="duelName1"/);
  assert.match(game, /id="duelName2"/);
  assert.match(game, /id="duelAvatarRow1"/);
  assert.match(game, /id="duelAvatarRow2"/);
  assert.match(game, /const DUEL_GOAL = 1200/);
  assert.match(game, /const DUEL_STAGE_DISTANCE = 4000/);
  assert.match(game, /Run together and dodge obstacles to reach the finish\./);
  assert.doesNotMatch(game, /id="(?:btn(?:Duck|Jump)|duelP[12](?:Duck|Jump))"/);
  assert.match(game, /SWIPE ↑ JUMP · SWIPE ↓ DUCK/);
  assert.match(game, /const SWIPE_THRESHOLD = 22/);
  assert.match(game, /canvas\.addEventListener\('pointermove'/);
  assert.match(game, /canvas\.addEventListener\('pointerup'/);
  assert.match(game, /if \(deltaY < 0\) pressJump\(gesture\.playerIndex\)/);
  assert.match(game, /else duckFromSwipe\(gesture\.playerIndex\)/);
  assert.match(game, /lives: 3/);
  assert.match(game, /function startDuelRace\(/);
  assert.match(game, /function updateDuel\(dt\)/);
  assert.match(game, /function drawDuelRun\(t\)/);
  assert.match(game, /if \(k === 'KeyW'\) pressJump\(0\)/);
  assert.match(game, /if \(k === 'KeyS'\) setDuck\(true, 0\)/);
  assert.match(game, /if \(k === 'ArrowUp'\) pressJump\(1\)/);
  assert.match(game, /if \(k === 'ArrowDown'\) setDuck\(true, 1\)/);
  assert.match(game, /const CARD_DUEL_GOAL = 18/);
  assert.match(game, /const CARD_DUEL_CARDS = \[5, -2, 0\]/);
  assert.match(game, /data-card-index="0" aria-label="Card 1, face down"/);
  assert.match(game, /data-card-index="1" aria-label="Card 2, face down"/);
  assert.match(game, /data-card-index="2" aria-label="Card 3, face down"/);
  assert.doesNotMatch(game, /<small>CHOOSE<\/small>/);
  assert.match(game, /function shuffleCardDuelDeck\(\)/);
  assert.match(game, /cardDuelDeck = shuffleCardDuelDeck\(\)/);
  assert.match(game, /function renderCardDuelCards\(\)/);
  assert.match(game, /cardDuelRevealedIndex = cardIndex/);
  assert.match(game, /cardDuelRevealTimer = CARD_DUEL_REVEAL_DURATION/);
  assert.match(game, /function updateCardDuelProgress\(\)/);
  assert.match(game, /cardDuelP1Fill/);
  assert.match(game, /cardDuelP2Fill/);
  assert.match(game, /function updateCardDuel\(dt\)/);
  assert.match(game, /function chooseCardDuelCard\(cardIndex\)/);
  assert.match(game, /function resolveCardDuelCard\(stepChange\)/);
  assert.match(game, /if \(runMode !== 'cardDuel'\) drawDuelHud\(player, index\)/);
  assert.match(game, /player\.steps = Math\.max\(0, player\.steps \+ stepChange\)/);
  assert.match(game, /if \(player\.steps >= CARD_DUEL_GOAL\)/);
  assert.match(game, /cardDuelTurn = 1 - cardDuelTurn/);
  assert.match(game, /player\.cardEffect = stepChange > 0 \? 'boost' : stepChange < 0 \? 'slip' : 'frozen'/);
  assert.match(game, /function drawCardDuelFinishArch\(\)/);
  assert.match(game, /victory: \{ color: '#ffcf4a' \}/);
  assert.doesNotMatch(game, /effect\.emoji|duelWinnerCrown|duel-winner-crown/);
  assert.match(game, /ctx\.shadowBlur = 30;[\s\S]*?ctx\.fillStyle = effect\.color;[\s\S]*?ctx\.fill\(\)/);
  assert.doesNotMatch(game, /ctx\.strokeStyle = effect\.color/);
  assert.match(game, /lastObstaclePatternKey: null/);
  assert.match(game, /pool\.filter\(candidate => patternKey\(candidate\) !== player\.lastObstaclePatternKey\)/);
  assert.match(game, /const CARD_DUEL_JUMP_V = -720/);
  assert.match(game, /const CARD_DUEL_GRAVITY = 1800/);
  assert.match(game, /const CARD_DUEL_VICTORY_DURATION = 4/);
  assert.match(game, /cardDuelVictoryTimer = CARD_DUEL_VICTORY_DURATION/);
  assert.match(game, /const CARD_DUEL_WORLD_SCALE = 0\.85/);
  assert.match(game, /function drawCardDuelRunner\(/);
  assert.match(game, /function drawCardDuelObstacle\(/);
  assert.match(game, /ctx\.scale\(CARD_DUEL_WORLD_SCALE, CARD_DUEL_WORLD_SCALE\)/);
  assert.match(game, /cardDuelWinningPlayer = player\.steps \+ stepChange >= CARD_DUEL_GOAL \? cardDuelTurn : null/);
  assert.match(game, /cardDuelVictoryStartX = startX;\s*player\.runner\.x = cardDuelVictoryStartX;\s*cardDuelVictoryTargetX = Math\.max\(cardDuelVictoryStartX, lane\.width - 58 - SANTA_W \/ 2\)/);
  assert.match(game, /player\.obstacles = \[\]/);
  assert.match(game, /if \(cardDuelWinningPlayer === index\) \{\s*player\.obstacles = \[\];\s*player\.nextSpawnDist = Infinity/);
  assert.match(game, /cardDuelVictoryTimer = Math\.max\(0, cardDuelVictoryTimer - dt\)/);
  assert.match(game, /winner\.runner\.x = cardDuelVictoryStartX[\s\S]*?progress \* progress/);
  assert.match(game, /if \(runMode === 'cardDuel'\) return Math\.max\(96, laneHeight - 12\)/);
  assert.match(game, /const jumpObstacle = approaching\.find\(obstacle => obstacle\.type !== 'fly' && !obstacle\.autoJumped\)/);
  assert.match(game, /const approachX = runner\.x \+ SANTA_W \+ gameSpeed \* 0\.1/);
  assert.match(game, /jumpObstacle\.autoJumped = true/);
  assert.match(game, /runner\.vy = CARD_DUEL_JUMP_V/);
  assert.match(game, /id="duelWinnerTrophy" src="\/assets\/games\/santa-run\/santa-run-trophy\.webp"/);
  assert.match(game, /classList\.toggle\('card-duel-victory', runMode === 'cardDuel'\)/);
  assert.match(game, /if \(runMode === 'cardDuel'\) drawCardDuelObstacle\(obstacle, t\)/);
  assert.match(game, /drawSpriteFit\(sprites\.moon, mx, my, 72, 72\)/);
  assert.match(game, /drawSpriteFit\(sprites\.clouds/);
  assert.doesNotMatch(game, /snowGround|santa-run-snow-ground/);
  assert.match(game, /ctx\.ellipse\(px, groundY, 34, 6/);
  assert.match(nextConfig, /source: '\/games\/:path\*'[\s\S]*?source: '\/games\/santa-run\/index\.html'[\s\S]*?no-store, no-cache, must-revalidate, proxy-revalidate/);
  assert.match(game, /drawSpriteFit\(sprites\.snowflake/);
  assert.match(game, /drawSpriteGround\(sprites\.finishArch/);
  assert.match(game, /runner\.ducking = runner\.onGround && approaching\.some\(obstacle => obstacle\.type === 'fly'\)/);
  assert.match(game, /distance = runMode === 'esl' \? Math\.min\(RUN_LENGTH \* 10, distance \+ gameSpeed \* dt\) : distance \+ gameSpeed \* dt/);
  assert.match(game, /if \(runMode === 'esl' && gameState === 'playing' && distance \/ 10 >= nextQuizMeter\)/);
  assert.match(game, /Santa puts the presents ___ the tree\./);
  const christmasQuestions = game.match(/const ESL_QUESTIONS = \[([\s\S]*?)\n  \];/)?.[1] || '';
  assert.equal([...christmasQuestions.matchAll(/\{ q:/g)].length, 20);
  assert.match(game, /function openDuelSetup\(/);
  assert.match(game, /function finishDuelRace\(/);
  assert.match(game, /run: Array\.from\(\{ length: 6 \}/);
  assert.match(game, /mrsClausRun: Array\.from\(\{ length: 6 \}/);
  assert.match(game, /tanyaRun: Array\.from\(\{ length: 6 \}/);
  assert.match(game, /tanyaJump: loadSprite\('santa-run-tanya-jump'\)/);
  assert.match(game, /tanyaDuck: loadSprite\('santa-run-tanya-duck'\)/);
  assert.match(game, /reindeerRun: Array\.from\(\{ length: 6 \}/);
  assert.match(game, /reindeerJump: loadSprite\('santa-run-reindeer-jump'\)/);
  assert.match(game, /reindeerDuck: loadSprite\('santa-run-reindeer-duck'\)/);
  assert.match(game, /snowmanRun: Array\.from\(\{ length: 6 \}/);
  assert.match(game, /snowmanJump: loadSprite\('santa-run-snowman-jump'\)/);
  assert.match(game, /snowmanDuck: loadSprite\('santa-run-snowman-duck'\)/);
  assert.match(game, /avatar === 'reindeer' \|\| avatar === '🦌'/);
  assert.match(game, /avatar === 'snowman' \|\| avatar === '⛄'/);
  assert.match(game, /reindeer: \{ run: sprites\.reindeerRun, jump: sprites\.reindeerJump, duck: sprites\.reindeerDuck \}/);
  assert.match(game, /snowman: \{ run: sprites\.snowmanRun, jump: sprites\.snowmanJump, duck: sprites\.snowmanDuck \}/);
  assert.match(game, /const animation = runnerAnimations\[avatar\]/);
  assert.match(game, /const runningFrames = animation \? animation\.run : sprites\.run/);
  assert.match(game, /x\.setAttribute\('aria-pressed', String\(selected\)\)/);
  assert.match(game, /runnerPortraits\[profile\.avatar\]/);
  assert.match(game, /drawSpriteGround\(o\.green \? sprites\.giftGreen : sprites\.giftRed/);
  assert.match(game, /drawSpriteGround\(sprites\.snowman/);
  assert.match(game, /drawSpriteGround\(sprites\.candyCane/);
  assert.match(game, /drawSpriteFit\(sprites\.wingedGift/);
  assert.match(game, /drawSpriteFit\(sprites\.coin/);
  assert.match(game, /it\.kind === 'shield' \? sprites\.shield : it\.kind === 'magnet' \? sprites\.magnet : sprites\.doubleScore/);
  for (const asset of [
    ...Array.from({ length: 6 }, (_, index) => `santa-run-player-run-${index + 1}.webp`),
    ...Array.from({ length: 6 }, (_, index) => `santa-run-mrs-claus-run-${index + 1}.webp`),
    ...Array.from({ length: 6 }, (_, index) => `santa-run-tanya-run-${index + 1}.webp`),
    ...Array.from({ length: 6 }, (_, index) => `santa-run-reindeer-run-${index + 1}.webp`),
    ...Array.from({ length: 6 }, (_, index) => `santa-run-snowman-run-${index + 1}.webp`),
    'santa-run-mrs-claus-jump.webp',
    'santa-run-mrs-claus-duck.webp',
    'santa-run-tanya-jump.webp',
    'santa-run-tanya-duck.webp',
    'santa-run-reindeer-jump.webp',
    'santa-run-reindeer-duck.webp',
    'santa-run-snowman-jump.webp',
    'santa-run-snowman-duck.webp',
    'santa-run-player-jump.webp',
    'santa-run-player-duck.webp',
    'santa-run-gift-red.webp',
    'santa-run-gift-green.webp',
    'santa-run-snowman.webp',
    'santa-run-candy-cane.webp',
    'santa-run-gift-winged.webp',
    'santa-run-coin.webp',
    'santa-run-power-shield.webp',
    'santa-run-power-magnet.webp',
    'santa-run-power-double-score.webp',
    'santa-run-snowflake.webp',
    'santa-run-moon.webp',
    'santa-run-finish-arch.webp',
    'santa-run-trophy.webp',
    'santa-run-clouds.webp',
  ]) {
    assert.ok(fs.existsSync(path.join(root, 'public/assets/games/santa-run', asset)), `Missing Santa Run sprite: ${asset}`);
  }
  const { default: sharp } = await import('sharp');
  const portraitArt = await sharp(path.join(root, 'public/assets/games/santa-run/santa-run-splash-phone.webp')).metadata();
  const landscapeArt = await sharp(path.join(root, 'public/assets/games/santa-run/santa-run-splash-desktop.webp')).metadata();
  assert.ok(Math.abs(portraitArt.width / portraitArt.height - 9 / 16) < 0.005);
  assert.ok(Math.abs(landscapeArt.width / landscapeArt.height - 16 / 9) < 0.005);
  assert.doesNotMatch(game, /#splashScreen\{[^}]*radial-gradient/);
  assert.match(game, /type: 'santa-run:complete', score/);
  assert.match(route, /const milestoneRewardGame = gameId === 'hararerun' \|\| gameId === 'santarun'/);
  assert.match(route, /RUN_GAME_REWARD_MILESTONES = \[5, 10, 25, 50, 100\]/);
  assert.match(route, /updatedRecord\.completions === 1[\s\S]*?RUN_GAME_REWARD_MILESTONES\.includes/);
  assert.match(runner, /if \(id === 'santarun'\)/);
  assert.match(runner, /#normalModeBtn/);
  assert.match(runner, /const bounds = await canvas\.boundingBox\(\)/);
});

test('Build the Tower welcome button aligns with the artwork and its stack fits the game viewport', () => {
  const component = read('games/build-tower/BuildTower.jsx');

  assert.match(component, /\.build-tower-welcome-start \{ position:absolute; left:28\.8%; top:59\.5%; width:46%; height:25\.5%;/);
  assert.match(component, /className="build-tower-game build-tower-player-info"/);
  assert.match(component, /className="build-tower-game build-tower-play-screen"/);
  assert.match(component, /@media\(max-width:700px\)\{[\s\S]*?\.build-tower-welcome \{\s*background-image:url\('\/assets\/games\/build-the-tower\/build-the-tower-welcome-phone-bg\.webp'\)!important;/);
  assert.match(component, /\.build-tower-player-info \{\s*background-image:url\('\/assets\/games\/build-the-tower\/build-the-tower-floating-islands-phone-bg\.webp'\)!important;/);
  assert.match(component, /\.build-tower-play-screen \{\s*background-image:url\('\/assets\/games\/build-the-tower\/build-the-tower-game-phone-bg\.webp'\)!important;/);
  assert.match(component, /\.build-tower-welcome-start \{\s*left:13%;\s*top:55%;\s*width:75%;\s*height:18%;/);
  assert.match(component, /\.build-tower-layout \{[\s\S]*?flex: 1;[\s\S]*?min-height: 0;[\s\S]*?flex-wrap: nowrap;/);
  assert.match(component, /width: clamp\(88px, min\(var\(--block-width\), 190px, 28vw\), 190px\);/);
  assert.match(component, /\.build-tower-block \{[\s\S]*?height: min\(var\(--block-height\), 8vh\);[\s\S]*?max-height: 64px;/);
  for (const asset of ['build-the-tower-welcome-phone-bg.webp', 'build-the-tower-floating-islands-phone-bg.webp', 'build-the-tower-game-phone-bg.webp']) {
    assert.ok(fs.existsSync(path.join(root, 'public/assets/games/build-the-tower', asset)), `${asset} should exist`);
  }
});

test('account name is the default Player 1 name for games with name setup', () => {
  const consumers = [
    ['games/alphabet-hunt/AlphabetHunt.jsx', /useState\(profileName \|\| ''\)/],
    ['games/bowling-battle/BowlingBattle.jsx', /useState\(\[profileName, ""\]\)/],
    ['games/build-tower/BuildTower.jsx', /useState\(profileName \|\| ''\)/],
    ['games/colour-clash-2/ColourClash2.jsx', /n1: profileName/],
    ['games/connect-4/Connect4.jsx', /useState\(profileName \|\| "Crimson"\)/],
    ['games/farm-game/FarmGame.jsx', /nameInput\.value = profileName/],
    ['games/find-my-food/FindMyFood.jsx', /name: profileName \|\| "Player 1"/],
    ['games/find-the-word/FindTheWord.jsx', /name: profileName/],
    ['games/finn-the-fox/ReadingRescue.jsx', /useState\(profileName \|\| ''\)/],
    ['games/flagmaster/Flagmaster.jsx', /useState\(profileName\)/],
    ['games/general-knowledge-quiz/GeneralKnowledgeQuiz.jsx', /useState\(profileName \|\| ""\)/],
    ['games/grammar-hoop-slam/GrammarHoopSlam.jsx', /useState\(profileName\)/],
    ['games/lakers-showtime-racer/LakersShowtimeRacer.jsx', /profileName \|\| "Player 1"/],
    ['games/math-racing/MathRacing.jsx', /useState\(profileName \|\| ''\)/],
    ['games/money-blocks/MoneyBlocks.jsx', /1: profileName/],
    ['games/parachute-drop/ParachuteDrop.jsx', /name: profileName \|\| 'Leo'/],
    ['games/shuttlecock-smash/ShuttlecockSmash.jsx', /useState\(profileName\)/],
    ['games/tile-battle/TileBattle.jsx', /profileName \|\| "Player 1"/],
    ['games/tictacroll/TicTacRoll.tsx', /name: profileName \|\| "Player"/],
    ['games/turbo-dash/TurboDash.jsx', /src="\/assets\/games\/turbo-dash\/turbo-dash\.html"/],
    ['games/unicorn-run/UnicornRun.jsx', /useState\(profileName\)/],
    ['games/victory-vet/VictoryVet.jsx', /useState\(profileName \|\| ""\)/],
    ['games/volcano-racer/VolcanoRacer.jsx', /useState\(\[profileName, ''\]\)/],
    ['games/w-grand-prix/WGrandPrix.jsx', /profileName \|\| 'Driver 1'/],
    ['games/word-fusion/WordFusion.jsx', /containerRef\.current\?\.querySelector\('#playerNameInput'\)[\s\S]*nameInput\.value = profileName/],
  ];

  consumers.forEach(([file, pattern]) => assert.match(read(file), pattern, file));
});

test('Look and Say validates question data and has a visible empty-state guard', () => {
  const component = read('games/look-and-say/LookAndSay.jsx');
  const styles = read('games/look-and-say/LookAndSay.css');

  assert.match(component, /const items = rawItems\.filter\(isValidItem\)/);
  assert.match(component, /if \(!item \|\| selected !== null \|\| !item\.choices\.includes\(choice\)\)/);
  assert.match(component, /Questions unavailable/);
  assert.match(styles, /\.look-and-say-game \.finish .*display: flex/);
});

test('portrait game controls remain usable and Find My Food splash has an aligned start control', () => {
  const lookAndSay = read('games/look-and-say/LookAndSay.css');
  const findMyFood = read('games/find-my-food/FindMyFood.jsx');
  const miniRacer = read('games/mini-racer/MiniRacer.jsx');
  const route = read('app/games/[game]/page.tsx');
  const mobileShell = read('app/globals.css');

  assert.match(lookAndSay, /\.start-hotspot[\s\S]*background: #075985;[\s\S]*color: #fff/);
  assert.match(findMyFood, /className="ff-food-start-hitbox"[^>]*onClick=\{\(\) => setScreen\("player-info"\)\}/);
  assert.match(findMyFood, /ff-food-start-hitbox \{ left:24%; top:86%; width:52%; height:12%; \}/);
  assert.match(route, /const \[findMyFoodTheme, setFindMyFoodTheme\] = useState\('forest'\)/);
  assert.match(miniRacer, /aria-label="Steer left"[\s\S]*onPointerDown/);
  assert.match(miniRacer, /aria-label="Accelerate"[\s\S]*onPointerDown/);
  assert.match(mobileShell, /game-shell-topbar-stats > label\.game-shell-header-action[\s\S]*width: 116px/);
});

test('Alphabet Hunt merges incomplete future themes with a complete fallback', () => {
  const component = read('games/alphabet-hunt/AlphabetHunt.jsx');

  assert.match(component, /const DEFAULT_THEME =/);
  assert.match(component, /const resolveTheme = \(themeId\) => \(\{ \.\.\.DEFAULT_THEME, \.\.\.\(THEMES\[themeId\] \|\| \{\}\) \}\)/);
  assert.match(component, /const theme = resolveTheme\(themeId\)/);
});

test('Alphabet Hunt main-menu action returns to its in-game mode menu', () => {
  const route = read('app/games/[game]/page.tsx');
  const component = read('games/alphabet-hunt/AlphabetHunt.jsx');

  assert.match(route, /gameId === 'alphabethunt'\) \{\s*setShowRouteWelcome\(false\);\s*window\.dispatchEvent\(new Event\('alphabet-hunt:main-menu'\)\)/);
  assert.match(component, /window\.addEventListener\('alphabet-hunt:main-menu', returnToMainMenu\)/);
  assert.match(component, /return \(\) => window\.removeEventListener\('alphabet-hunt:main-menu', returnToMainMenu\)/);
});

test('Alphabet Hunt renders player avatars at the same size as event emojis on tiles', () => {
  const component = read('games/alphabet-hunt/AlphabetHunt.jsx');

  assert.match(component, /const tileAvatar = tile\.content === 'p1' \? av1 : tile\.content === 'p2' \? av2 : null/);
  assert.match(component, /isLetterMode \? tileAvatar : <span className="ah-event-emoji">\{tileAvatar\}<\/span>/);
});

test('Alphabet Hunt offers emoji and reverse letter modes before player setup', () => {
  const component = read('games/alphabet-hunt/AlphabetHunt.jsx');

  assert.match(component, /const \[gameMode, setGameMode\] = useState\('emoji'\)/);
  assert.match(component, /selectMode\('emoji'\)/);
  assert.match(component, /selectMode\('letter'\)/);
  assert.match(component, /const targetOptions = isLetterMode \? LETTERS : AVATARS/);
  assert.match(component, /const tileLabels = isLetterMode \? AVATARS : QWERTY_KEYS/);
  assert.match(component, /letter: label/);
  assert.match(component, /{targetOptions\.map\(/);
});

test('Alphabet Hunt explains both modes and uses the requested portrait keyboard rows', () => {
  const component = read('games/alphabet-hunt/AlphabetHunt.jsx');
  const styles = read('games/alphabet-hunt/alphabetHunt.css');

  assert.match(component, /const PORTRAIT_KEY_ROWS = \['QWERTY', 'UIOPA', 'SDFGH', 'JKLZX', 'CVBNM'\]/);
  assert.match(component, /<h2><GameHelpText english="Emoji mode" \/><\/h2>/);
  assert.match(component, /<h2><GameHelpText english="Letter mode" \/><\/h2>/);
  assert.match(component, /className="ah-event-emoji"/);
  assert.match(styles, /\.ah-game-screen \.ah-grid \{\s*grid-template-columns: repeat\(6, minmax\(0, 1fr\)\)/);
  assert.match(styles, /\.ah-game-screen \.ah-grid \.ah-tile:nth-child\(7\)[\s\S]*?grid-column: 2;/);
});

test('Alphabet Hunt announces the actual winning player on the win screen', () => {
  const component = read('games/alphabet-hunt/AlphabetHunt.jsx');

  assert.match(component, /const \[winningPlayer, setWinningPlayer\] = useState\(null\)/);
  assert.match(component, /setWinningPlayer\(winner\)/);
  assert.match(component, /const winnerNumber = winningPlayer \?\? current/);
  assert.match(component, /const avatar = winnerNumber === 1 \? av1 : av2/);
});

test('Alphabet Hunt adds two avatar tiles per player and grants reveal credits per 1,000 net points', () => {
  const component = read('games/alphabet-hunt/AlphabetHunt.jsx');

  assert.match(component, /const AVATARS_TO_WIN = 7/);
  assert.match(component, /const EVENT_TILE_COUNT = 12/);
  assert.match(component, /const POINTS_PER_BONUS_REVEAL = 1000/);
  assert.match(component, /reachedMilestone - bonusMilestones\[player\]/);
  assert.match(component, /if \(usesBonusReveal\) setBonusReveals/);
  assert.equal((component.match(/Array\(AVATARS_TO_WIN\)/g) || []).length, 2);
  assert.match(component, /Found all seven/);
  assert.match(component, /Bonus reveals \{bonusReveals\[1\]\}/);
  assert.match(component, /Bonus reveals \{bonusReveals\[2\]\}/);
});

test('Connect 4 status cards flank a brighter board with readable cell coordinates', () => {
  const component = read('games/connect-4/Connect4.jsx');

  assert.match(component, /display: grid; align-items: center; justify-content: stretch;[\s\S]*grid-template-columns: minmax\(0, 1fr\) auto minmax\(0, 1fr\)/);
  assert.match(component, /linear-gradient\(145deg, #24558A 0%, #16385F 38%, #102744 100%\)/);
  assert.match(component, /border: 1px solid rgba\(101,207,255,0\.75\)/);
  assert.match(component, /linear-gradient\(145deg, #355D83 0%, #1C3B5D 45%, #10243D 100%\)/);
  assert.match(component, /#FF365F/);
  assert.match(component, /#FFC247/);
  assert.match(component, /\.c4-board-frame\.turn-p1, \.c4-board-frame\.turn-p2/);
  assert.match(component, /\.c4-cell\.win \{ animation: c4WinBurst 0\.45s ease-out forwards, c4WinPulse 0\.45s 0\.45s ease-in-out 1; \}/);
  assert.match(component, /font-size: clamp\(0\.95rem, 1\.35vw, 1\.2rem\); font-weight: 900; color: #fff/);
  assert.match(component, /text-shadow: 0 1px 3px rgba\(0,0,0,0\.98\)/);
  assert.match(component, /padding: screen === "game" \? 0 : "0\.8rem"/);
  assert.match(component, /@media \(max-width:600px\) and \(orientation:portrait\)/);
  assert.match(component, /\.c4-board-frame \{ --cell: min\(10\.5vw, 52px\); \}/);
  assert.match(component, /connect-4-welcome-phone-bg\.webp/);
  assert.match(component, /connect-4-general-phone-bg\.webp/);
  assert.match(component, /left:18%; top:33%; width:64%; height:14%;/);
  assert.match(component, /\.c4-cell\.p1 \{[^}]*radial-gradient\([^}]*var\(--p1-a\)/);
  assert.match(component, /\.c4-cell\.p2 \{[^}]*radial-gradient\([^}]*var\(--p2-a\)/);
  assert.doesNotMatch(component, /var\(--badge-a(?:,[^)]*)?\)(?:55|33|66|cc|1a)/);
  assert.match(component, /color-mix\(in srgb, var\(--badge-a\) 55%, transparent\)/);
  assert.match(component, /\.c4-side-panel\.active \.c4-side-avatar \{ animation: c4Glow/);
  assert.doesNotMatch(component, /\.c4-side-panel\.active \.c4-side-avatar \{ animation: c4Float/);
});

test('Connect 4 lets players choose the first turn before each round', () => {
  const component = read('games/connect-4/Connect4.jsx');

  assert.match(component, /const \[firstPlayer, setFirstPlayer\] = useState\(1\)/);
  assert.match(component, /setCurrent\(firstPlayer\);[\s\S]*?\}, \[firstPlayer\]\)/);
  assert.equal((component.match(/<FirstTurnChoice/g) || []).length, 2);
  assert.match(component, /aria-pressed=\{firstPlayer === number\}/);
  assert.match(component, /p2Name=\{mode === "ai" \? "AI" : p2Name \|\| "Player 2"\}/);
  assert.match(component, /\.c4-first-turn-option\.active \{/);
});

test('Number Clouds menu label and game navbar controls stay grouped', () => {
  const component = read('games/number-clouds/NumberClouds.jsx');
  const styles = read('app/globals.css');

  assert.match(component, /<h1>Main Menu<\/h1>/);
  assert.match(styles, /\.game-shell\.game-shell--numberclouds \.game-header-default \{[\s\S]*?justify-content: flex-start/);
  assert.match(styles, /@media \(max-width: 639px\) \{\s+\.game-shell\.game-shell--numberclouds \.game-header-default \{ gap: 8px; \}/);
  assert.match(styles, /\.game-shell\.game-shell--numberclouds \.game-header-actions \.game-shell-topbar-stats \{\s+flex: 0 0 auto;\s+width: auto;/);
});

test('new game backgrounds follow screen state and reserve phone art for portrait phones', () => {
  const colourClash = read('games/colour-clash-2/ColourClash2.jsx');
  const zooGame = read('games/zoo-game/ZooGame.jsx');
  const zooStyles = read('games/zoo-game/styles/zooGame.css');
  const gameRoute = read('app/games/[game]/page.tsx');
  const airPuck = read('AirPuck.jsx');
  const ticTacRoll = read('games/tictacroll/TicTacRoll.tsx');
  const countAdd = read('games/count-and-add/CountAndAdd.jsx');

  assert.match(colourClash, /data-screen="welcome"[\s\S]*colour-clash-2-welcome-bg\.webp/);
  assert.match(colourClash, /data-screen="setup"[\s\S]*colour-clash-2-user-input-bg\.webp/);
  assert.match(colourClash, /data-screen="how"[\s\S]*colour-clash-2-main-menu-bg\.webp/);
  assert.match(colourClash, /data-screen="game"[\s\S]*colour-clash-2-game-screen-bg\.webp/);
  assert.match(zooGame, /const \[showWelcome, setShowWelcome\] = useState\(true\)/);
  assert.match(zooGame, /aria-label="Start Zoo Game"/);
  assert.doesNotMatch(zooGame, /<h1>Zoo Game<\/h1>/);
  assert.match(zooStyles, /@media \(max-width: 600px\) and \(orientation: portrait\)[\s\S]*zoo-game-welcome-phone-bg\.webp[\s\S]*top: 40%;[\s\S]*height: 14%/);
  assert.match(zooStyles, /\.zoogame-root \.game-wrapper \{[\s\S]*zoo-game-game-bg\.webp/);
  assert.match(zooStyles, /\.zoogame-root \.option-btn:disabled \{\s*opacity: 1;/);
  assert.match(airPuck, /@media \(max-width:700px\) and \(orientation:portrait\)\{[\s\S]*?air-puck-welcome-bg-phone\.webp/);
  assert.match(ticTacRoll, /width: "100%",\s+height: "100%",\s+minHeight: "100%"/);
  assert.match(ticTacRoll, /top: isPortraitPhone \? "53\.5%" : "66\.2%"/);
  assert.match(ticTacRoll, /top: isPortraitPhone \? "62\.8%" : "82\.5%"/);
  assert.match(countAdd, /count-and-add-welcome-phone-bg\.webp/);
  assert.match(countAdd, /count-and-add-main-menu-phone-bg\.webp/);
  assert.match(countAdd, /count-and-add-game-bg-phone\.webp/);
  for (const asset of [
    'public/games/air-puck/air-puck-welcome-bg-phone.webp',
    'public/assets/games/count-and-add/count-and-add-welcome-phone-bg.webp',
    'public/assets/games/count-and-add/count-and-add-main-menu-phone-bg.webp',
    'public/assets/games/count-and-add/count-and-add-game-bg-phone.webp',
  ]) {
    assert.ok(fs.existsSync(path.join(root, asset)), `${asset} exists`);
  }
  assert.match(gameRoute, /'colourclash2', 'zoogame'/);
});

test('Zoo answer retries do not reveal the correct choice before the final attempt', async () => {
  const { markAnswerOptions } = await import('../games/zoo-game/utils/answerOptions.mjs');
  const options = [
    { name: 'elephant' },
    { name: 'lion' },
    { name: 'tiger' },
  ];
  const retryOptions = markAnswerOptions(options, 'lion', 'elephant', false);
  const finalOptions = markAnswerOptions(options, 'tiger', 'elephant', true);
  const hook = read('games/zoo-game/hooks/useZooGame.js');

  assert.equal(retryOptions.find(option => option.name === 'lion').status, 'wrong');
  assert.equal(retryOptions.find(option => option.name === 'elephant').status, undefined);
  assert.equal(retryOptions.find(option => option.name === 'elephant').disabled, undefined);
  assert.equal(finalOptions.find(option => option.name === 'elephant').status, 'correct');
  assert.equal(finalOptions.find(option => option.name === 'elephant').disabled, true);
  assert.match(hook, /Correct! It's \$\{article\(currentAnimal\.name\)\} \$\{capitalize\(currentAnimal\.name\)\}!/);
  assert.match(hook, /article\(nextAnimal\.name\)/);
  assert.doesNotMatch(hook, /It's a \$\{capitalize\(currentAnimal\.name\)\}/);
});

test('Emoji Spelling uses its stage artwork with portrait-specific phone backgrounds', () => {
  const component = read('games/emoji-spelling-game/EmojiSpellingMaster.jsx');
  const gameRoute = read('app/games/[game]/page.tsx');
  const styles = read('app/globals.css');
  const assetPaths = [
    'emoji-spelling-welcome-bg.webp',
    'emoji-spelling-welcome-bg-phone.webp',
    'emoji-spelling-main-menu-bg.webp',
    'emoji-spelling-main-menu-phone-bg.webp',
    'emoji-spelling-general-bg.webp',
    'emoji-spelling-general-bg-phone.webp',
  ];

  for (const asset of assetPaths) {
    const publicPath = `/assets/games/emoji-spelling-game/${asset}`;
    assert.ok(fs.existsSync(path.join(root, 'public', publicPath.slice(1))), `${asset} exists`);
    assert.ok(gameRoute.includes(publicPath), `${asset} is preloaded`);
  }

  assert.doesNotMatch(gameRoute.split('const GAMES_WITH_WELCOME = new Set([')[1].split(']);')[0], /'emojispelling'/);
  assert.match(gameRoute, /emoji-spelling-route-welcome[\s\S]*?aria-label="Start Emoji Spelling"/);
  assert.match(component, /className="esm-screen esm-screen--menu" data-screen="menu"/);
  assert.match(component, /className="esm-screen esm-screen--player-info" data-screen="player-info"/);
  assert.match(component, /className="esm-screen esm-screen--game" data-screen="game"/);
  assert.match(component, /className="esm-screen esm-screen--over" data-screen="over"/);
  assert.match(component, /setState\(\{ name, avatar: avatarInput \}\)/);
  assert.match(component, /PLAYER_AVATARS\.map\(avatar =>/);
  assert.match(component, /window\.addEventListener\("emoji-spelling:main-menu", showMainMenu\)/);
  assert.match(gameRoute, /emojiSpellingStartAtMenu/);
  assert.match(component, /aria-pressed=\{menuLevel === lvl\}/);
  assert.match(component, /className=\{`esm-card\$\{feedback === "correct" \? " is-correct" : feedback === "wrong" \? " is-wrong" : ""\}`\}/);
  assert.match(component, /function getMissingChoices\(word, index\) \{[\s\S]*?shuffle\(\[answer, \.\.\.distractors\]\)/);
  assert.match(component, /setMissingChoices\(getMissingChoices\(qs\[0\]\.word, missingIndex\)\)/);
  assert.match(component, /setMissingChoices\(getMissingChoices\(questions\[nextIdx\]\.word, missingIndex\)\)/);
  assert.match(component, /className="esm-answer-grid esm-answer-grid--missing"/);
  assert.match(component, /className="esm-answer-grid esm-answer-grid--letters"/);
  assert.doesNotMatch(component, /shuffle\(\[current\.word\[missing\.index\]/);
  assert.match(styles, /\.game-shell--emojispelling \.route-game-welcome\.emoji-spelling-route-welcome[^}]*emoji-spelling-welcome-bg\.webp/);
  assert.match(styles, /\.esm-screen--menu \{[^}]*emoji-spelling-main-menu-bg\.webp/);
  assert.match(styles, /\.esm-screen--game, \.esm-screen--over, \.esm-screen--player-info \{[^}]*emoji-spelling-general-bg\.webp/);
  assert.match(styles, /\.esm-screen--game, \.esm-screen--over, \.esm-screen--player-info \{[^}]*emoji-spelling-general-bg-phone\.webp/);
  assert.match(styles, /\.esm-player-setup \{[^}]*background: rgb\(20 24 110 \/ 88%\)/);
  assert.match(styles, /\.esm-card\.is-correct \{[^}]*border-color: #22c55e;[^}]*box-shadow: 0 0 24px rgba\(34, 197, 94, 0\.16\);/);
  assert.match(styles, /\.esm-card\.is-wrong \{[^}]*border-color: #ef4444;[^}]*box-shadow: 0 0 24px rgba\(239, 68, 68, 0\.16\);/);
  assert.match(styles, /\.esm-card \{[^}]*background: rgb\(20 24 110 \/ 88%\)/);
  assert.match(styles, /\.esm-answer-grid \{[^}]*display: grid/);
  assert.match(styles, /\.esm-answer-grid button \{ aspect-ratio: 1; \}/);
  assert.match(styles, /\.esm-answer-grid--missing \{ grid-template-columns: repeat\(5, minmax\(0, 58px\)\); \}/);
  assert.match(styles, /\.esm-answer-grid--letters \{ grid-template-columns: repeat\(4, minmax\(0, 60px\)\); \}/);
  assert.match(styles, /\.esm-answer-grid button:active:not\(:disabled\)[^}]*transform: translateY\(2px\)/);
  assert.match(styles, /@media \(max-width: 420px\)[\s\S]*?\.esm-answer-grid--missing \{ grid-template-columns: repeat\(5, minmax\(0, 1fr\)\); \}/);
  assert.match(styles, /@media \(max-width: 760px\) and \(orientation: portrait\)[\s\S]*emoji-spelling-welcome-bg-phone\.webp[\s\S]*emoji-spelling-main-menu-phone-bg\.webp[\s\S]*emoji-spelling-general-bg-phone\.webp/);
});

test('game background preloading releases its image and avoids eagerly decoding every stage', () => {
  const gameRoute = read('app/games/[game]/page.tsx');

  assert.match(gameRoute, /const isPortraitPhone = gameId === 'santarun'[\s\S]*?const src = assets\[gameId\]\?\.\[isPortraitPhone \? 1 : 0\];[\s\S]*?const image = new Image\(\);[\s\S]*?image\.src = src;[\s\S]*?image\.decode\(\)\.catch/);
  assert.match(gameRoute, /return \(\) => \{\s+image\.onload = null;\s+image\.onerror = null;\s+image\.removeAttribute\('src'\);/);
  assert.doesNotMatch(gameRoute, /queue\.slice\(1\)|requestIdleCallback/);
});

test('What Am I closes its audio context and clears delayed callbacks on unmount', () => {
  const game = read('games/what-am-i/WhatAmI.jsx');

  assert.match(game, /container\.innerHTML = WhatAmI_HTML;\s+const script = document\.createElement\('script'\)/);
  assert.match(game, /function scheduleTimeout\(callback, delay\)/);
  assert.match(game, /root\.__whatAmICleanup = \(\) => \{[\s\S]*?timeouts\.forEach\(timer => window\.clearTimeout\(timer\)\);[\s\S]*?audioCtx\.close\(\)\.catch/);
  assert.match(game, /container\.__whatAmICleanup\?\.\(\);\s+delete container\.__whatAmICleanup;/);
  assert.doesNotMatch(game, /setTimeout\(\(\)=>/);
});

test('Farm Game stops transient audio, timers, and confetti on unmount', () => {
  const game = read('games/farm-game/FarmGame.jsx');

  assert.match(game, /container\.innerHTML = FarmGameV1_HTML;[\s\S]*?container\.appendChild\(script\)/);
  assert.match(game, /function scheduleTimeout\(callback, delay\)[\s\S]*?pendingTimeouts\.add\(timer\)/);
  assert.match(game, /root\.__farmGameCleanup = \(\) => \{[\s\S]*?pendingTimeouts\.forEach\(timer => window\.clearTimeout\(timer\)\);[\s\S]*?stopCurrentAudio\(\);[\s\S]*?stopConfetti\(\);[\s\S]*?canvas\.width = 0; canvas\.height = 0;/);
  assert.match(game, /function stopCurrentAudio\(\)[\s\S]*?currentAudio\.removeAttribute\("src"\);[\s\S]*?currentAudio\.load\(\)/);
  assert.match(game, /container\.__farmGameCleanup\?\.\(\);\s+delete container\.__farmGameCleanup;/);
  assert.equal([...game.matchAll(/(?<![\w.])setTimeout\(/g)].length, 0);
});

test('Pac Duel releases sprite requests and its canvas backing store on unmount', () => {
  const game = read('games/pac-duel/PacDuel.jsx');

  assert.match(game, /destroy\(\) \{\s*cancelAnimationFrame\(raf\);[\s\S]*?Object\.values\(sheets\)\.forEach\(image => \{[\s\S]*?image\.removeAttribute\("src"\);[\s\S]*?g\.clearRect\(0, 0, cv\.width, cv\.height\);[\s\S]*?cv\.width = 0;\s+cv\.height = 0;/);
  assert.match(game, /return \(\) => eng\.destroy\(\);/);
});

test('Dragon Slingshot cancels both animation loops and releases game state on unmount', () => {
  const game = read('games/dragon-slingshot/DragonSlingshot.jsx');

  assert.match(game, /const updateFrameRef = useRef\(null\), drawFrameRef = useRef\(null\)/);
  assert.match(game, /updateFrameRef\.current = requestAnimationFrame\(update\)/);
  assert.match(game, /drawFrameRef\.current = requestAnimationFrame\(draw\)/);
  assert.match(game, /if \(updateFrameRef\.current !== null\) cancelAnimationFrame\(updateFrameRef\.current\);[\s\S]*?if \(drawFrameRef\.current !== null\) cancelAnimationFrame\(drawFrameRef\.current\);[\s\S]*?gameRef\.current = null;[\s\S]*?canvas\.width = 0;[\s\S]*?canvas\.height = 0;/);
  assert.match(game, /onCompleteRef\.current\?\.\(game\.score, 100\)/);
  assert.doesNotMatch(game, /frameRef/);
});

test('Colour Clash uses the approved palette and responsive high-visibility instructions', () => {
  const colourClash = read('games/colour-clash-2/ColourClash2.jsx');
  const allowedColours = [
    '#FF0000', '#FF7F00', '#FFFF00', '#00C853', '#00FFFF', '#0000FF',
    '#8000FF', '#FF00FF', '#FF69B4', '#8B4513', '#FFFFFF', '#000000',
  ];
  const usedHexColours = [...new Set(colourClash.match(/#[0-9A-Fa-f]{6}/g))];

  assert.deepEqual(usedHexColours.sort(), allowedColours.slice().sort());
  assert.match(colourClash, /const COLOR_OPTIONS = \[[\s\S]*?"#FF69B4", "Hot Pink"[\s\S]*?"#8B4513", "Brown"[\s\S]*?"#FFFFFF", "White"[\s\S]*?"#000000", "Black"/);
  assert.match(colourClash, /\.cc \.how-content\{[^}]*grid-template-columns:minmax\(0,1\.35fr\) minmax\(240px,\.85fr\)/);
  assert.match(colourClash, /\.cc \.how-text\{[^}]*font-size:clamp\(1\.15rem,1\.8vw,1\.5rem\)/);
  assert.match(colourClash, /\.cc \.power-legend\{display:flex;flex-direction:column/);
  assert.match(colourClash, /\.cc\[data-screen="how"\] \.btn-primary\{[^}]*width:auto/);
  assert.match(colourClash, /\.cc\[data-screen="setup"\] \.btn-primary\{width:min\(664px,100%\)/);
  assert.match(colourClash, /\.cc\[data-screen="winner"\] \.btn\{width:min\(208px,100%\);justify-content:center\}/);
  assert.match(colourClash, /THEME_OPTIONS\.map\(\(\[id, name, swatch\]\) => <option[^>]*>\{swatch\} \{name\}<\/option>\)/);
  assert.match(colourClash, /\{COLOR_SWATCHES\[v\]\} \{l\}/);
  assert.match(colourClash, /\.cc \.tile\{[^}]*background:#000000/);
  assert.match(colourClash, /\.cc \.tile::before\{display:none\}/);
  assert.match(colourClash, /\.cc \.scoreboard\{[^}]*background:#000000/);
  assert.match(colourClash, /\.cc \.turn\{[^}]*background:#000000/);
  assert.match(colourClash, /\.cc \.how-screen h2\{[^}]*background:#000000/);
  assert.match(colourClash, /className="screen how-screen"/);
  const playerTileCounts = [...colourClash.matchAll(/for \(let i = 0; i < (\d+); i\+\+\) t\.push\(c[12]\);/g)].map((match) => Number(match[1]));
  const neutralTileCount = Number(colourClash.match(/for \(let i = 0; i < (\d+); i\+\+\) t\.push\(pool\[/)?.[1]);
  const powerTypes = colourClash.match(/const POWER_TYPES = \[([^\]]+)\]/)?.[1].split(',').length;
  assert.deepEqual(playerTileCounts, [6, 6]);
  assert.equal(playerTileCounts.reduce((total, count) => total + count, 0) + neutralTileCount + powerTypes, 30);
  assert.match(colourClash, /if \(me\.score >= 5\)/);
  assert.match(colourClash, /if \(opp\.score >= 5\)/);
  assert.match(colourClash, /Six of each player’s colour are hidden/);
});

test('Sentence Builder removes the hero banner and keeps sentence rows within the viewport', () => {
  const sentenceBuilder = read('games/sentence-builder/SentenceBuilder.jsx');

  assert.doesNotMatch(sentenceBuilder, /<h1>Sentence Builder Pro<\/h1>/);
  assert.doesNotMatch(sentenceBuilder, /Master the Language/);
  assert.match(sentenceBuilder, /@scope \(\.sentencebuilder-root\)/);
  assert.doesNotMatch(sentenceBuilder, /(?:^|\n)\s*body(?:\s*::before)?\s*\{/);
  assert.match(sentenceBuilder, /width: min\(100%, 900px\);[\s\S]*max-height: calc\(100dvh - 80px\);[\s\S]*overflow-y: auto;/);
  assert.match(sentenceBuilder, /grid-template-columns: 22px auto minmax\(64px, 1fr\) auto minmax\(64px, 1fr\) auto minmax\(64px, 1fr\) auto/);
  assert.match(sentenceBuilder, /class="challenge-phrase">jumped out of a/);
  assert.match(sentenceBuilder, /class="challenge-phrase">and ate a/);
});

test('Sports Quiz start target follows the full-width artwork placeholder', () => {
  const styles = read('games/emoji-sports-quiz/EmojiSportsQuiz.css');

  assert.match(styles, /\.sports-welcome-start \{ position:absolute; inset-inline:0; bottom:0; width:100%; height:9%/);
  assert.match(styles, /\.sports-welcome-start \{ width:100%; height:9%; \}/);
});

test('Money Blocks keeps account cards in its shell viewport and centers responsive flip content', () => {
  const component = read('games/money-blocks/MoneyBlocks.jsx');
  const styles = read('games/money-blocks/MoneyBlocks.css');
  const original = read('money-blocks-final.html');

  assert.doesNotMatch(component, /className="theme-picker"/);
  assert.match(component, /className="reveal-preview"/);
  assert.match(styles, /@import url\("https:\/\/fonts\.googleapis\.com\/css2\?family=Fraunces/);
  assert.match(styles, /font-family: "Inter", sans-serif/);
  assert.match(styles, /\.money-blocks \.setup-name-input \{[\s\S]*font: 500 1\.08rem/);
  assert.match(styles, /\.money-blocks \.avatar-btn \{[\s\S]*font-size: 1\.8rem/);
  assert.match(styles, /\.game \{[\s\S]*height: 100%;[\s\S]*max-height: 100%/);
  assert.match(component, /className="money-blocks-game-topbar"/);
  assert.match(styles, /\.money-blocks-game-topbar \{\s*display: flex;/);
  assert.match(styles, /\.money-blocks \.brand \{\s*display: block;/);
  assert.match(styles, /@media \(max-width: 900px\) \{[\s\S]*\.money-blocks \{\s*height: auto;\s*min-height: 100%;\s*overflow: visible;[\s\S]*\.money-blocks \.game \{\s*height: auto;\s*min-height: 100%;\s*max-height: none;[\s\S]*\.layout \{\s*flex: 0 0 auto;/);
  assert.match(styles, /\.reveal-face\.back \{[\s\S]*align-items: center;[\s\S]*text-align: center/);
  assert.match(styles, /\.reveal-symbol \{ flex: 0 0 auto; max-width: 100%; font-size: 2\.15em/);
  assert.match(styles, /\.reveal-preview \{ width: 100%; max-height: 5em; overflow: hidden;[\s\S]*text-align: center/);
  assert.match(styles, /\.reveal-overlay\.centered \{[\s\S]*width: clamp\(240px, 36vmin, 400px\);[\s\S]*font-size: clamp\(24px, 3vmin, 38px\)/);
  assert.match(styles, /@media \(max-width: 600px\) \{[\s\S]*\.reveal-overlay\.centered \{[\s\S]*width: min\(84vw, 360px\);[\s\S]*height: min\(46vh, 380px\)/);
  assert.match(component, /data-screen=\{screen\}/);
  assert.match(component, /data-screen="victory"/);
  assert.match(component, /className="welcome-start-hitbox"[^>]*aria-label="Start Money Blocks"/);
  assert.ok(component.indexOf('className="side-panels"') < component.indexOf('className="side-buttons"'));
  assert.match(styles, /\.money-blocks\[data-screen="welcome"\] \{\s*background-image: url\("\/assets\/images\/money-blocks-splash-bg\.webp"\);/);
  assert.match(styles, /\.money-blocks\[data-screen="setup"\] \{\s*background-image: url\("\/assets\/images\/money-blocks-player%20selection-bg\.webp"\);/);
  assert.match(styles, /\.money-blocks\[data-screen="victory"\] \{\s*background-image: url\("\/assets\/images\/money-blocks-victory-bg\.webp"\);/);
  assert.match(styles, /\.money-blocks\[data-screen="setup"\] \.screen-overlay \{\s*background: transparent;\s*backdrop-filter: none;/);
  assert.match(styles, /\.money-blocks\[data-screen="setup"\] \.setup-start \{\s*position: absolute;\s*left: 28\.5%;\s*bottom: 4\.2%;\s*width: 42\.5%;\s*height: 10%;/);
  assert.match(styles, /@media \(max-width: 600px\) \{[\s\S]*\.screen-overlay \{\s*top: 61px;/);
  assert.match(styles, /\.money-blocks\[data-screen="setup"\] \.setup-start \{\s*position: static;\s*width: 100%;\s*height: 54px;/);
  assert.ok(component.indexOf('className="setup-box"') < component.indexOf('className="setup-start"'));
  assert.match(styles, /\.money-blocks\[data-screen="victory"\] \.winner-overlay \{\s*background: transparent;\s*backdrop-filter: none;/);
  for (const asset of ['money-blocks-splash-bg.webp', 'money-blocks-player selection-bg.webp', 'money-blocks-victory-bg.webp']) {
    assert.ok(fs.existsSync(path.join(root, 'public/assets/images', asset)), `${asset} should exist`);
  }
  assert.match(styles, /\.tile-letter \{[\s\S]*font-size: clamp\(14px, 2vw, 24px\)/);
  assert.match(styles, /\.avatar \{[\s\S]*font-size: 1\.5rem/);
  assert.match(original, /font-family:'Fraunces', serif/);
  assert.match(original, /font-family:'Inter', sans-serif/);
});

test('Fry the Egg hides navbar counters and keeps portrait cooking visuals visible', () => {
  const component = read('games/fry-the-egg/FryTheEgg.jsx');
  const gamePage = read('app/games/[game]/page.tsx');

  assert.match(component, /camera\.fov=portrait\?72:42/);
  assert.match(component, /PLAYER1_X=-\(portrait\?1\.65:4\.35\)/);
  assert.match(component, /eggFlips\[player\]=\{elapsed:0,duration:\.55\}/);
  assert.match(component, /function styleEggForProgress\(player,amount\)/);
  assert.match(component, /font-size:12px;border-radius:10px/);
  assert.doesNotMatch(gamePage, /stats=\{/);
  assert.doesNotMatch(gamePage, /fryTheEggHud\.scores\[/);
});

test('Migrated games use direct React components without the legacy adapter', () => {
  const catalog = read('games/catalog.components.tsx');
  const data = read('games/whats-missing/whatsMissingData.js');

  assert.doesNotMatch(catalog, /games\/legacy\/LegacyGamePort/);
  assert.match(data, /WHATS_MISSING_CATEGORIES/);
  for (const componentPath of [
    'games/super-wings/SuperWings.jsx',
    'games/treasure-chest/TreasureChest.jsx',
    'games/unicorn-wings/UnicornWings.jsx',
    'games/higher-or-lower/HigherOrLower.jsx',
    'games/picture-race/PictureRace.jsx',
    'games/red-or-black/RedOrBlack.jsx',
  ]) {
    assert.match(read(componentPath), /RoundChallenge/);
  }
});

test('PowerPoint Slide adds a castle-door quiz game with a question screen and back button', () => {
  const catalog = read('games/catalog.components.tsx');
  const component = read('games/powerpoint-slide/PowerPointSlide.jsx');

  assert.match(catalog, /powerpointslide/);
  assert.match(component, /QUESTION/);
  assert.match(component, /BACK/);
  assert.match(component, /castle|door|wizard/i);
});

test('Tile Lanes is registered as a Teacher Pro game', () => {
  const catalog = read('games/catalog.data.ts');
  const access = read('config/game-access.ts');
  const component = read('games/catalog.components.tsx');

  assert.match(catalog, /tilelanes/);
  assert.match(access, /tilelanes/);
  assert.match(component, /tilelanes/);
});

test('Snowball Showdown is restricted to the creator while in development', () => {
  const access = read('config/game-access.ts');
  const teacherProIds = access.match(/export const TEACHER_PRO_GAME_IDS = new Set\(\[([\s\S]*?)\]\);/);
  const creatorOnlyIds = access.match(/export const CREATOR_ONLY_GAME_IDS = new Set\(\[([\s\S]*?)\]\);/);
  const catalog = read('games/catalog.data.ts');

  assert.ok(teacherProIds, 'Teacher Pro game IDs should be configured');
  assert.ok(creatorOnlyIds, 'Creator-only game IDs should be configured');
  assert.doesNotMatch(teacherProIds[1], /'snowballshowdown'/);
  assert.match(creatorOnlyIds[1], /'snowballshowdown'/);
  assert.match(catalog, /snowballshowdown:\s*\{/);
});

test('Tile Battle uses in-browser synthesized sound instead of missing MP3 files', () => {
  const component = read('games/tile-battle/TileBattle.jsx');

  assert.doesNotMatch(component, /\/assets\/sounds\/tile-battle\/\$\{?file\}?|new Audio\(/);
  assert.match(component, /window\.AudioContext \|\| window\.webkitAudioContext/);
  assert.match(component, /createOscillator\(\)/);
  assert.match(component, /Audio is an optional enhancement/);
});

test('Colour Tunes start target, menu controls, and sequence counter stay usable', () => {
  const styles = read('app/globals.css');
  const component = read('games/colour-clash/ColourClash.jsx');

  assert.match(styles, /\.colour-tunes-welcome-start \{[^}]*top: 42%;[^}]*left: 50%;[^}]*width: min\(24vw, 280px\)/);
  assert.match(styles, /@media \(max-width: 760px\)\s*\{\s*\.colour-tunes-welcome-start \{ width: min\(62vw, 280px\); \}/);
  assert.match(component, /fontSize:"5rem"/);
  assert.match(component, /padding:"24px 30px"/);
  assert.match(component, /padding:"24px 68px"/);
  assert.match(component, /getSequenceProgress\(sequence, playerSeq, phase\)/);
  assert.match(component, /Sequence \{sequenceProgress\}\/\{sequenceLength\}/);
});

test('Colour Tunes sequence counter tracks only the correct prefix', async () => {
  const { getSequenceProgress } = await import('../games/colour-clash/sequence-progress.mjs');
  const sequence = ['red', 'blue', 'green'];

  assert.equal(getSequenceProgress(sequence, [], 'input'), 0);
  assert.equal(getSequenceProgress(sequence, ['red'], 'input'), 1);
  assert.equal(getSequenceProgress(sequence, ['red', 'wrong'], 'input'), 1);
  assert.equal(getSequenceProgress(sequence, sequence, 'correct'), 3);
  assert.equal(getSequenceProgress(sequence, [...sequence, 'extra'], 'input'), 3);
  assert.equal(getSequenceProgress(sequence, ['red'], 'showing'), 0);
});

test('Language Tower scales its portrait board for taller screens', () => {
  const component = read('games/language-tower/LanguageTower.jsx');

  assert.match(component, /\.lt-board \{[^}]*height:min\(100%,calc\(100vw \* 1\.5556\),900px\)[^}]*aspect-ratio:450 \/ 700/);
});

test('Duel of the Void starts with Player 1 and alternates each completed turn', () => {
  const component = read('games/duel-of-the-void/DuelOfTheVoid.jsx');

  assert.match(component, /CardGame\.first = 0;/);
  assert.match(component, /CardGame\.turn = CardGame\.first;/);
  assert.match(component, /CardGame\.turn = 1 - CardGame\.turn;/);
  assert.match(component, /CardGame\.first = loser;/);
});

test('Duel of the Void asteroid card damages its chooser for 20 HP', () => {
  const component = read('games/duel-of-the-void/DuelOfTheVoid.jsx');

  assert.match(component, /id: 'asteroid', icon: '☄️', name: 'ASTEROID HIT', desc: 'Asteroids hit you for 20 damage'/);
  assert.match(component, /cards: \{[^}]*asteroid:/);
  assert.match(component, /else if \(card\.kind === 'asteroid'\) \{\s*self\.hp = Math\.max\(0, self\.hp - card\.damage\);\s*text = `\$\{self\.name\} is hit by asteroids! −\$\{card\.damage\} HP`/);
  assert.match(component, /kind: 'asteroid', damage: 20/);
});

test('Hub avatar is enlarged and public reviews require an attributed profile', () => {
  const hub = read('app/hub/page.tsx');
  const firebase = read('lib/firebase.ts');
  const reviewPanel = read('components/reviews/ReviewPanel.tsx');

  assert.match(hub, /<ProfileAvatar value=\{state\.avatar\} size=\{56\} className="hub-welcome-avatar" \/>/);
  assert.match(firebase, /export function hasPublicReviewIdentity/);
  assert.match(firebase, /review\.userId\?\.trim\(\)/);
  assert.match(firebase, /letterCount >= 2/);
  assert.match(firebase, /!\\?\['explorer', 'guest', 'creator'\]\.includes\(normalizedName\)/);
  assert.match(firebase, /\.filter\(item => Number\(item\.rating\) >= 4 && hasPublicReviewIdentity\(item\)\)/);
  assert.match(reviewPanel, /hasPublicReviewIdentity\(reviewer\)/);
  assert.match(reviewPanel, /No verified reviews yet\./);
  assert.match(reviewPanel, /<ProfileAvatar value=\{review\.avatar \?\? ''\} size=\{34\} alt="" className="hub-review-avatar" \/>/);
  assert.match(reviewPanel, /<strong>\{review\.userName\}<\/strong>/);
});

test('Hub restores the four original fallback reviews when there are no eligible public reviews', () => {
  const firebase = read('lib/firebase.ts');
  const fallbackReviews = firebase.slice(firebase.indexOf('const FALLBACK_REVIEWS:'), firebase.indexOf('export function hasPublicReviewIdentity'));
  const reviewLoader = firebase.slice(firebase.indexOf('export async function loadReviews()'), firebase.indexOf('export async function loadNotificationsForCreator()'));

  assert.match(fallbackReviews, /userName: 'Mina'.*comment: 'The new learning path feels calm, joyful, and classroom friendly\.'/);
  assert.match(fallbackReviews, /userName: 'Kai'.*comment: 'Loved the game choices and the helpful classroom flow\.'/);
  assert.match(fallbackReviews, /userName: 'Ari'.*comment: 'The activities are bright, easy to understand, and fun to revisit\.'/);
  assert.match(fallbackReviews, /userName: 'Sam'.*comment: 'A thoughtful learning space with games children actually want to play\.'/);
  assert.match(reviewLoader, /if \(!db\) return FALLBACK_REVIEWS/);
  assert.match(reviewLoader, /FALLBACK_REVIEWS\.filter\(fallback => !items\.some\(item => item\.comment === fallback\.comment\)\)/);
  assert.match(reviewLoader, /\.slice\(0, 4\)/);
  assert.match(reviewLoader, /\.filter\(item => Number\(item\.rating\) >= 4 && hasPublicReviewIdentity\(item\)\)/);
});

test('Hub reviews require creator approval before public display', () => {
  const firebase = read('lib/firebase.ts');
  const reviewPanel = read('components/reviews/ReviewPanel.tsx');
  const approvalPage = read('app/admin/reviews/page.tsx');
  const creatorPage = read('app/admin/page.tsx');
  const rules = read('firestore.rules');
  const submitter = firebase.slice(firebase.indexOf('export async function submitReview('), firebase.indexOf('export async function loadReviews()'));
  const reviewLoader = firebase.slice(firebase.indexOf('export async function loadReviews()'), firebase.indexOf('function reviewCreatedAt('));
  const reviewRules = rules.slice(rules.indexOf('match /reviews/{reviewId}'), rules.indexOf('match /notifications/{notificationId}'));

  assert.match(submitter, /approvalStatus: 'pending'/);
  assert.match(submitter, /approvedBy: null/);
  assert.match(submitter, /approvedAt: null/);
  assert.match(reviewLoader, /where\('approvalStatus', '==', 'approved'\)/);
  assert.match(reviewPanel, /It will appear on the hub after creator approval/);
  assert.match(reviewPanel, /Reviews are published after approval by the creator account/);
  assert.match(approvalPage, /loadPendingReviewsForCreator/);
  assert.match(approvalPage, /setReviewApproval\(review\.id, approvalStatus\)/);
  assert.match(approvalPage, /'approved'/);
  assert.match(approvalPage, /'rejected'/);
  assert.match(creatorPage, /href: '\/admin\/reviews'.*Review approvals/);
  assert.match(reviewRules, /allow read: if isCreator\(\) \|\| resource\.data\.approvalStatus == 'approved'/);
  assert.match(reviewRules, /request\.resource\.data\.approvalStatus == 'pending'/);
  assert.match(reviewRules, /allow update: if isCreator\(\)/);
  assert.match(reviewRules, /request\.resource\.data\.approvalStatus in \['approved', 'rejected'\]/);
});

test('Service worker never caches Next.js chunks and clears stale runtime caches in development', () => {
  const serviceWorker = read('public/sw.js');
  const registration = read('components/ServiceWorkerRegistration.tsx');

  assert.match(serviceWorker, /const CACHE_NAME = 'bored-teacher-runtime-v7'/);
  assert.match(serviceWorker, /if \(!isPublicAsset && !isLegacyPng\) return/);
  assert.match(serviceWorker, /const isLegacyPng = request\.destination === 'image'/);
  assert.match(serviceWorker, /fetch\(preferredRequest\)/);
  assert.doesNotMatch(serviceWorker, /_next\/static/);
  assert.match(registration, /process\.env\.NODE_ENV !== 'production'/);
  assert.match(registration, /registration\.unregister\(\)/);
  assert.match(registration, /name\.startsWith\('bored-teacher-runtime-'\)/);
  assert.match(registration, /updateViaCache: 'none'/);
});

test('service worker keeps WebP game art and the default avatar on their real asset paths', async () => {
  const handlers = {};
  const requestedUrls = [];
  class WorkerRequest {
    constructor(input, options = {}) {
      this.url = String(input);
      this.method = options.method ?? 'GET';
      this.destination = 'image';
      this.headers = options.headers;
    }
  }
  const cache = { match: async () => undefined, put: async () => undefined };

  vm.runInNewContext(read('public/sw.js'), {
    URL,
    Request: WorkerRequest,
    self: {
      location: { origin: 'https://test.local' },
      addEventListener: (type, handler) => { handlers[type] = handler; },
    },
    caches: { open: async () => cache },
    fetch: async request => {
      requestedUrls.push(request.url);
      return { ok: true, clone() { return this; } };
    },
  });

  const webpPaths = [
    '/assets/games/know-it-all/know-it-all-welcome-bg.webp',
    '/assets/games/colour-clash-2/colour-clash-2-welcome-bg.webp',
    '/assets/images/avatars/robot-avatar.webp',
  ];

  for (const pathname of webpPaths) {
    const request = {
      method: 'GET',
      url: `https://test.local${pathname}`,
      destination: 'image',
      headers: {},
    };
    let response;
    handlers.fetch({ request, respondWith: value => { response = value; } });
    await response;
  }

  assert.deepEqual(requestedUrls, webpPaths.map(pathname => `https://test.local${pathname}`));
  assert.ok(webpPaths.every(pathname => fs.existsSync(path.join(root, 'public', pathname.slice(1)))));
});

test('Profile editing opens the dedicated page and centers the avatar glyph', () => {
  const navbar = read('components/Navbar.tsx');
  const profileAvatar = read('components/profile/ProfileAvatar.tsx');
  const avatarDisplay = read('engine/ui/AvatarDisplay.tsx');
  const profilePage = read('app/profile/page.tsx');

  assert.match(navbar, /<Link\s+className="dropdown-item"\s+role="menuitem"\s+href="\/profile"/);
  assert.match(navbar, /<Link href="\/profile" className="mobile-nav-item"/);
  assert.doesNotMatch(navbar, /ProfileModal|setShowProfile\(|showProfile &&/);
  assert.match(profileAvatar, /@\/engine\/ui\/AvatarDisplay/);
  assert.match(avatarDisplay, /display: 'inline-grid', placeItems: 'center'/);
  assert.match(profilePage, /className="profile-preview-avatar"/);
  assert.match(profilePage, /profile-avatar-option\$\{/);
});

test('Word Quest is registered and reports its completed three-round score', () => {
  const component = read('games/word-quest/WordQuest.jsx');
  const catalog = read('games/catalog.data.ts');
  const registry = read('games/catalog.components.tsx');

  assert.match(catalog, /wordquest:\s*\{[\s\S]*?name: "Word Quest"[\s\S]*?hasComponent: true,[\s\S]*?isNew: true/);
  assert.match(registry, /wordquest: lazyGame\('wordquest', \(\) => import\('@\/games\/word-quest\/WordQuest\.jsx'\)\)/);
  assert.match(component, /const MULTIPLE_CHOICE = \[/);
  assert.match(component, /const UNSCRAMBLE = \[/);
  assert.match(component, /const STORY = \{/);
  assert.match(component, /onComplete\?\.\(total, Math\.round\(\(total \/ 15\) \* 100\)\)/);
  assert.match(component, /if \(!completedRef\.current\)/);
  assert.match(component, /Play again/);
});

test('Quick Fire is registered with topic selection, streak scoring, and a timed round', () => {
  const component = read('games/quick-fire/QuickFire.jsx');
  const questions = JSON.parse(read('games/quick-fire/questions.json'));
  const styles = read('games/quick-fire/quick-fire.css');
  const catalog = read('games/catalog.data.ts');
  const registry = read('games/catalog.components.tsx');
  const themes = read('games/tictacroll/themes.ts');

  assert.match(catalog, /quickfirequiz:\s*\{[\s\S]*?name: "Quick Fire"[\s\S]*?hasComponent: true/);
  assert.match(registry, /quickfirequiz: lazyGame\('quickfirequiz', \(\) => import\('@\/games\/quick-fire\/QuickFire\.jsx'\)\)/);
  assert.match(component, /const ROUND_SECONDS = 30/);
  assert.match(component, /const POINTS_PER_CORRECT = 10/);
  assert.match(component, /import QUESTIONS from "\.\/questions\.json"/);
  assert.equal(Object.keys(questions).length, 5);
  assert.equal(Object.values(questions).reduce((total, topicQuestions) => total + topicQuestions.length, 0), 200);
  for (const topicQuestions of Object.values(questions)) {
    for (const question of topicQuestions) {
      assert.equal(question.options.length, 4);
      assert.ok(question.options.includes(question.answer));
    }
  }
  assert.match(component, /const STREAK_BONUS_INTERVAL = 3/);
  assert.match(component, /const STREAK_BONUS_POINTS = 5/);
  assert.match(component, /const TOPICS = \["Mixed", "General Knowledge", "Science", "Nature", "English", "Sports"\]/);
  assert.match(component, /aria-pressed=\{topic === item\}/);
  assert.match(component, /className="qf-timer-card"/);
  assert.match(component, /className="qf-panel qf-results-panel"/);
  assert.match(component, /onComplete\?\.\(score, accuracy\)/);
  assert.match(component, /if \(completedRef\.current\) return/);
  assert.doesNotMatch(component, /FAST THINKING\. BIG LEARNING|30-SECOND QUIZ/);
  assert.match(component, /useState\("players"\)/);
  assert.match(component, /Player 1 name/);
  assert.match(component, /Player 2 name/);
  assert.match(component, /createDistinctQuestionDecks\(questions\)/);
  assert.match(component, /setPhase\("handoff"\)/);
  assert.match(component, /setPhase\("tiebreak"\)/);
  assert.match(component, /Math\.floor\(Math\.random\(\) \* 6\) \+ 1/);
  assert.match(component, /const THEME_OPTIONS = \["kalahari", "dice", "night"\]/);
  assert.match(themes, /id: "night", name: "Desert Night"/);
  assert.doesNotMatch(styles, /\.qf-footer/);
  assert.match(styles, /\.qf-theme-grid/);
});

test('Quick Fire battle question decks never share prompts between players', async () => {
  const deckModule = await import('../games/quick-fire/question-decks.js');
  const { createDistinctQuestionDecks } = deckModule.default;
  const questions = Array.from({ length: 10 }, (_, index) => ({ question: `Question ${index}` }));
  const [playerOne, playerTwo] = createDistinctQuestionDecks(questions, () => 0.25);
  const playerOneQuestions = new Set(playerOne.map((question) => question.question));
  const playerTwoQuestions = new Set(playerTwo.map((question) => question.question));

  assert.equal(playerOne.length, 5);
  assert.equal(playerTwo.length, 5);
  assert.equal([...playerOneQuestions].filter((question) => playerTwoQuestions.has(question)).length, 0);
  assert.equal(new Set([...playerOneQuestions, ...playerTwoQuestions]).size, questions.length);
});

test('Da Rules links its cover and offers visible Chinese, Thai, and Spanish translation', () => {
  const page = read('app/games/da-rules/page.tsx');
  const gamesPage = read('app/games/page.tsx');
  const styles = read('app/globals.css');

  assert.match(page, /id="da-rules-language"/);
  assert.match(page, /<option value="th">Thai<\/option>/);
  assert.match(page, /<option value="zh-CN">Chinese<\/option>/);
  assert.match(page, /<option value="es">Spanish<\/option>/);
  assert.match(page, /Translate page/);
  assert.match(page, /https:\/\/translate\.google\.com\/translate/);
  assert.match(page, /hostname === 'localhost'[\s\S]*?Google Translate can't access a localhost page/);
  assert.match(page, /role="status"/);
  assert.match(page, /searchParams\.set\('u', window\.location\.href\)/);
  assert.match(gamesPage, /href="\/games\/da-rules"/);
  assert.ok(styles.includes("background-image: url('/assets/covers/da-rules-cover.webp')"));
  assert.match(styles, /\.games-rulebook-visual \{[\s\S]*?aspect-ratio: 4 \/ 3;[\s\S]*?background-size: cover;/);
  assert.ok(fs.existsSync(path.join(root, 'public/assets/covers/da-rules-cover.webp')));
});

test('Tic Tac Roll uses a pip die beside turn status and resolves roll-mode actions', () => {
  const component = read('games/tictacroll/TicTacRoll.tsx');
  const statusStart = component.indexOf('{/* Status Card */}');
  const boardStart = component.indexOf('{/* MAIN BOARD AREA */}', statusStart);
  const statusMarkup = component.slice(statusStart, boardStart);

  assert.match(component, /function Die\(\{ value, rolling, theme \}/);
  assert.match(component, /role="img" aria-label=\{`Die showing \$\{value\}`\}/);
  assert.match(component, /gridTemplateColumns: "repeat\(3, 1fr\)"/);
  assert.match(component, /@keyframes diceTumble/);
  assert.match(component, /const result = Math\.floor\(Math\.random\(\) \* 6\) \+ 1/);
  assert.match(component, /setTimeout\(\(\) => settleRoll\(result\), 900\)/);
  assert.match(component, /if \(gameMode === "roll" && canConvert\) \{[\s\S]*?if \(board\[idx\] !== \(currentPlayer === "X" \? "O" : "X"\)\) return;[\s\S]*?if \(board\[idx\] !== null\) return;/);
  assert.match(component, /case 2:[\s\S]*?setPhase\("play"\);[\s\S]*?Place your mark; opponent skips next turn/);
  assert.match(component, /No opponent tile to convert; place your mark/);
  assert.match(component, /disabled=\{!gameActive \|\| phase === "roll" \|\| \(isAiGame && currentPlayer !== playerSymbol\) \|\| \(gameMode === "esl" && !eslUnlocked\) \|\| \(canConvert \? !cell\.convertible : cell\.val !== null\)\}/);
  assert.match(component, /setPhase\("roll"\);[\s\S]*?setStatus\(\{ main: `\$\{getName\(player\)\} earned another turn!`, hint: "Roll again" \}\)/);
  assert.match(statusMarkup, /<Die value=\{rollVal\} rolling=\{rolling\} theme=\{theme\} \/>/);
  assert.match(statusMarkup, /↻ Play Again/);
  assert.doesNotMatch(component.slice(boardStart), /Play Again/);
  assert.match(component, /animation: rolling \? "diceTumble 0\.32s ease-in-out infinite"/);
  assert.match(component, /endGame\("win", wl, player\)/);
  assert.match(component, /function endGame\(result: "win" \| "draw", wl: number\[\] \| null, winner: "X" \| "O" \| null = null\)/);
  assert.match(component, /const winningPlayer = winner \|\| currentPlayer/);
});

test('Tic Tac Roll routes single-player Classic to AI setup and gates ESL moves', () => {
  const component = read('games/tictacroll/TicTacRoll.tsx');
  const menuStart = component.indexOf('{screen === "menu"');
  const difficultyStart = component.indexOf('{/* DIFFICULTY SCREEN */}', menuStart);
  const menu = component.slice(menuStart, difficultyStart);

  assert.match(component, /useState<"classic" \| "roll" \| "esl">\("classic"\)/);
  assert.match(menu, /if \(playerCount === 1\) setScreen\("difficulty"\); else launchGame\("classic"\)/);
  assert.match(menu, /ESL Mode/);
  assert.doesNotMatch(menu, /vs AI/);
  assert.doesNotMatch(component, /gameMode === "ai"|launchGame\("ai"/);
  assert.match(component, /backgroundImage: `url\(\$\{inputBackground\}\)`/);
  assert.match(component, /zIndex: 1,[\s\S]*backgroundColor: `\$\{theme\.surface\}ee`/);
  assert.match(component, /if \(gameMode === "esl" && !eslUnlocked\) return/);
  assert.match(component, /setStatus\(\{ main: `\$\{getName\(winningPlayer\)\} wins!`, hint: "Congratulations!" \}\)/);
  assert.match(component, /English grammar question/);
  assert.equal((component.match(/prompt: "/g) || []).length, 10);
});

test('Tic Tac Roll defaults the next round to the loser and lets players choose either starter', async () => {
  const component = read('games/tictacroll/TicTacRoll.tsx');
  const { getNextRoundStarter } = await import('../games/tictacroll/roundLogic.mjs');

  assert.equal(getNextRoundStarter('X', 'X'), 'O');
  assert.equal(getNextRoundStarter('O', 'X'), 'X');
  assert.equal(getNextRoundStarter(null, 'X'), 'O');
  assert.equal(getNextRoundStarter(null, 'O'), 'X');
  assert.match(component, /setNextRoundStarter\(getNextRoundStarter\(nextRoundWinner, roundStarter\)\)/);
  assert.match(component, /aria-label="Choose who starts the next round"/);
  assert.match(component, /aria-pressed=\{nextRoundStarter === symbol\}/);
  assert.match(component, /resetGame\(gameMode, nextRoundStarter\)/);
  assert.match(component, /The loser starts by default\./);
});

test('game QA runners and release scripts are wired', () => {
  const packageJson = JSON.parse(read('package.json'));
  const smokeRunner = read('scripts/qa-game-runner.mjs');
  const featuredRunner = read('scripts/qa-featured-runner.mjs');
  const assetRunner = read('scripts/qa-assets.mjs');

  assert.match(packageJson.scripts['qa:games'], /qa-game-runner\.mjs/);
  assert.match(packageJson.scripts['qa:featured'], /qa-featured-runner\.mjs/);
  assert.match(packageJson.scripts['qa:assets'], /qa-assets\.mjs/);
  assert.match(packageJson.scripts['qa:release'], /check-games.*qa:assets.*test/);
  assert.match(packageJson.devDependencies['@playwright/test'], /1\./);
  assert.match(smokeRunner, /390[\s\S]*844/);
  assert.match(smokeRunner, /768[\s\S]*1024/);
  assert.match(smokeRunner, /1440[\s\S]*900/);
  assert.match(featuredRunner, /flagmaster-/);
  assert.match(featuredRunner, /fm-map-frame/);
  assert.match(assetRunner, /missing direct asset references|Asset audit/);
});

test('Flagmaster world route uses valid SVG coordinates', () => {
  const component = read('games/flagmaster/Flagmaster.jsx');

  assert.match(component, /<svg viewBox="0 0 100 100" preserveAspectRatio="none"/);
  assert.match(component, /NODE_POSITIONS\.map\(pos => `\$\{pos\.x\},\$\{pos\.y\}`\)/);
  assert.doesNotMatch(component, /\$\{pos\.x\}%,\$\{pos\.y\}%/);
  assert.match(component, /\.fm-screen\.fm-map-screen \{ height:100%; \}/);
  assert.match(component, /\.fm-screen\.fm-map-screen \.fm-card \{ width:100%; height:100%; min-height:100%; \}/);
  assert.match(component, /\.fm-screen\.fm-map-screen \.fm-map-frame \{ flex:1 1 auto; min-height:340px; \}/);
  assert.match(component, /\.fm-screen\.fm-map-screen \.fm-map-frame \{ height:clamp\(300px, calc\(100dvh - 600px\), 380px\); flex:none;/);
});

test('Burger Run maps logical coordinates to responsive artwork and keeps collisions in world space', async () => {
  const { createRunnerViewport, runnerBoxesOverlap, worldToScreen } = await import('../games/burger-run/runner-coordinate.mjs');
  const desktopArt = { width: 1672, height: 940, laneYs: [560], laneBounds: [[0, 940]] };
  const desktop = createRunnerViewport({ width: 1280, height: 668, dpr: 1, art: desktopArt });
  const desktopHiDpi = createRunnerViewport({ width: 1280, height: 668, dpr: 2, art: desktopArt });
  const desktopGround = worldToScreen(0, desktop.laneGrounds[0], desktop);
  const desktopBackgroundScale = Math.max(1280 / desktopArt.width, 668 / desktopArt.height);

  assert.ok(Math.abs(desktopGround.y - ((668 - desktopArt.height * desktopBackgroundScale) / 2 + 560 * desktopBackgroundScale)) < 0.001);
  assert.equal(worldToScreen(180, 90, desktopHiDpi).x, worldToScreen(180, 90, desktop).x);
  assert.equal(worldToScreen(180, 90, desktopHiDpi).y, worldToScreen(180, 90, desktop).y);

  const mobileArt = { width: 940, height: 1672, laneYs: [1078], laneBounds: [[0, 1672]] };
  const mobile = createRunnerViewport({ width: 390, height: 800, dpr: 3, art: mobileArt });
  const mobileGround = worldToScreen(0, mobile.laneGrounds[0], mobile);
  const mobileBackgroundScale = Math.max(390 / mobileArt.width, 800 / mobileArt.height);
  assert.ok(Math.abs(mobileGround.y - ((800 - mobileArt.height * mobileBackgroundScale) / 2 + 1078 * mobileBackgroundScale)) < 0.001);
  assert.ok(mobile.viewLeft > 0);
  assert.ok(mobile.viewRight < 720);
  assert.equal((worldToScreen(120, 90, mobile).x - worldToScreen(100, 90, mobile).x) / mobile.scale, 20);
  assert.throws(() => createRunnerViewport({ width: 0, height: 800, art: mobileArt }), RangeError);

  const race = createRunnerViewport({
    width: 1280,
    height: 668,
    art: { width: 1672, height: 941, laneYs: [452, 900], laneBounds: [[0, 478], [478, 941]] },
  });
  const raceWide = createRunnerViewport({
    width: 1365,
    height: 711,
    art: { width: 1672, height: 941, laneYs: [452, 900], laneBounds: [[0, 478], [478, 941]] },
    fit: 'fill',
  });
  assert.equal(race.laneGrounds.length, 2);
  assert.ok(race.laneGrounds[1] > race.laneGrounds[0]);
  assert.deepEqual(race.laneBounds, [[0, 478 * 720 / 1672], [478 * 720 / 1672, 941 * 720 / 1672]]);
  assert.equal(raceWide.viewTop, 0);
  assert.equal(raceWide.viewBottom, raceWide.worldHeight);
  assert.equal(raceWide.offsetY, 0);
  assert.equal(raceWide.offsetX, 0);
  assert.equal(worldToScreen(0, 0, raceWide).x, 0);
  assert.equal(worldToScreen(720, raceWide.worldHeight, raceWide).x, raceWide.width);
  assert.equal(worldToScreen(0, raceWide.worldHeight, raceWide).y, raceWide.height);
  assert.notEqual(raceWide.scaleX, raceWide.scaleY);

  const player = { x: 48, y: 131, w: 46, h: 44 };
  const obstacle = { x: 68, y: 175, w: 24, h: 30 };
  assert.equal(runnerBoxesOverlap(player, obstacle), true);
  assert.equal(runnerBoxesOverlap({ ...player, x: 20 }, obstacle), false);
});

test('Burger Run Card Duel awards a one-round double-points bonus after three safe picks', async () => {
  const { finishDuelBonusRound, resolveDuelPick } = await import('../games/burger-run/duel-round.mjs');
  const player = { pts: 0, safeRounds: 0, bonusActive: false, bonusAnimating: false };
  const boost = { id: 'boost', pts: 100 };
  const turbo = { id: 'turbo', pts: 200 };
  const freeze = { id: 'freeze', pts: -100 };

  resolveDuelPick(player, boost);
  resolveDuelPick(player, boost);
  assert.equal(player.safeRounds, 2);
  assert.equal(player.bonusActive, false);
  resolveDuelPick(player, boost);
  assert.equal(player.pts, 300);
  assert.equal(player.safeRounds, 0);
  assert.equal(player.bonusActive, true);

  const { bonusApplied } = resolveDuelPick(player, turbo);
  assert.equal(bonusApplied, true);
  assert.equal(player.pts, 700);
  assert.equal(player.bonusActive, false);
  assert.equal(player.bonusAnimating, true);
  assert.equal(player.safeRounds, 0);
  finishDuelBonusRound(player);
  assert.equal(player.bonusAnimating, false);

  resolveDuelPick(player, boost);
  resolveDuelPick(player, boost);
  resolveDuelPick(player, boost);
  assert.equal(player.bonusActive, true);
  resolveDuelPick(player, freeze);
  assert.equal(player.pts, 900);
  assert.equal(player.safeRounds, 0);
  assert.equal(player.bonusActive, false);
  assert.equal(player.bonusAnimating, false);
});

test('Emoji Category Sort has category rounds and all requested game screens', async () => {
  const { createEmojiCategoryRound, createEmojiWordQuestions, EMOJI_CATEGORIES, EMOJI_SORT_DIFFICULTIES } = await import('../games/emoji-category-sort/emoji-category-data.mjs');
  const component = read('games/emoji-category-sort/EmojiCategorySort.jsx');
  const catalog = read('games/catalog.data.ts');
  const componentCatalog = read('games/catalog.components.tsx');
  const route = read('app/games/[game]/page.tsx');
  const expectedSizes = { easy: 3, medium: 5, hard: 7 };

  for (const [difficulty, size] of Object.entries(expectedSizes)) {
    assert.equal(EMOJI_SORT_DIFFICULTIES[difficulty].items, size);
    const round = createEmojiCategoryRound(difficulty, () => 0.37);
    assert.equal(round.length, size);
    assert.equal(new Set(round.map((item) => item.id)).size, size);
    assert.ok(round.every((item) => EMOJI_CATEGORIES.some((category) => category.id === item.categoryId && category.items.some((entry) => entry.id === item.id))));
  }

  assert.throws(() => createEmojiCategoryRound('expert'), RangeError);
  assert.throws(() => createEmojiWordQuestions('expert'), RangeError);
  for (const category of EMOJI_CATEGORIES) {
    const questions = createEmojiWordQuestions(category.id, () => 0.37);
    assert.ok(category.items.length > 7, `${category.label} has an expanded word pool`);
    assert.equal(questions.length, category.items.length);
    assert.ok(questions.every((question) => (
      question.categoryId === category.id
      && question.choices.length === 4
      && new Set(question.choices.map((choice) => choice.id)).size === 4
      && question.choices.some((choice) => choice.id === question.id)
    )));
  }
  assert.ok(EMOJI_CATEGORIES.flatMap((category) => category.items).some((item) => item.word === 'Apple' && item.emoji === '🍎'));
  assert.ok(EMOJI_CATEGORIES.flatMap((category) => category.items).some((item) => item.word === 'Train' && item.emoji === '🚆'));
  assert.match(catalog, /emojicategories:\s*\{\s*name: "Emoji Category Sort"[\s\S]*?hasComponent: true/);
  assert.match(componentCatalog, /emojicategories: lazyGame\('emojicategories', \(\) => import\('@\/games\/emoji-category-sort\/EmojiCategorySort\.jsx'\)\)/);
  assert.match(route, /'emojicategories'/);
  assert.match(component, /setScreen\("setup"\)/);
  assert.match(component, /setScreen\("menu"\)/);
  assert.match(component, /setScreen\("game"\)/);
  assert.match(component, /setScreen\("victory"\)/);
  assert.match(component, /setScreen\("how-to"\)/);
  assert.match(component, /onDragStart=/);
  assert.match(component, /onDrop=/);
  assert.match(component, /onClick=\{\(\) => sortSelectedItem\(category\.id\)\}/);
  assert.match(component, /createEmojiWordQuestions\(level\)/);
  assert.match(component, /className="ecs-word-choice ecs-jigsaw-piece"/);
  assert.match(component, /\.ecs-jigsaw-piece\{clip-path:/);
  assert.match(component, /onComplete\?\.\(nextScore, Math\.round\(\(round\.length \/ nextAttempts\) \* 100\)\)/);
});

test('Burger Run is registered with the catalog and reports game completion', () => {
  const component = read('games/burger-run/BurgerRun.jsx');
  const sprite = read('games/burger-run/burger-sprite.ts');
  const fullscreenShell = read('engine/layout/GameShell.tsx');
  const manifest = read('app/manifest.ts');
  const rootLayout = read('app/layout.tsx');
  const catalog = read('games/catalog.data.ts');
  const registry = read('games/catalog.components.tsx');
  const route = read('app/games/[game]/page.tsx');

  assert.match(catalog, /burgerrun:\s*\{[\s\S]*?name: "Burger Run"[\s\S]*?hasComponent: true,[\s\S]*?isNew: true/);
  assert.match(catalog, /burgerrun:\s*\{[\s\S]*?cover: "\/assets\/covers\/burger-run-cover\.webp"/);
  for (const asset of [
    'burger-run-welcome-phone-bg.webp',
    'burger-run-game-bg-p1.webp',
    'burger-run-game-2p-bg.webp',
    'burger-run-game-phone-bg.webp',
    'burger-run-game-bg-phone.webp',
  ]) {
    assert.ok(fs.existsSync(path.join(root, 'public/assets/games/burger-run', asset)), `${asset} is published`);
    assert.ok(route.includes(`/assets/games/burger-run/${asset}`), `${asset} is preloaded`);
  }
  assert.match(registry, /burgerrun: lazyGame\('burgerrun', \(\) => import\('@\/games\/burger-run\/BurgerRun\.jsx'\)\)/);
  assert.match(component, /export default function BurgerRun\(\{ onComplete, startAtMenu = false \}\)/);
  assert.match(component, /drawBurger\(context, 16, 62/);
  assert.match(component, /aria-label="Start Burger Run"[\s\S]*?className="burger-run-start-hitbox"[\s\S]*?onClick=\{go\}/);
  assert.match(component, /className="burger-run-splash-art"/);
  assert.match(component, /burger-run-start-hitbox\{position:absolute;z-index:1;left:50%;top:58\.5%;width:21%;height:11\.6%/);
  assert.match(component, /burger-run-splash-art \.burger-run-start-hitbox\{left:50\.8%;top:54\.5%;width:37\.2%;height:6\.9%\}/);
  assert.match(component, /width:max\(100%,calc\(\(100dvh - 61px\)\*\.5628\)\)/);
  assert.match(component, /burger-run-welcome-phone-bg\.webp/);
  assert.match(component, /burger-run-game-phone-bg\.webp/);
  assert.match(component, /burger-run-game-2p-bg\.webp/);
  assert.match(component, /const RUN_BACKGROUNDS = \{[\s\S]*?classic: \{\s*desktop: "burger-run-game-bg-p1\.webp",\s*mobile: "burger-run-game-phone-bg\.webp",\s*\},[\s\S]*?card: \{\s*desktop: "burger-run-game-bg-p1\.webp",\s*mobile: "burger-run-game-phone-bg\.webp",\s*\},[\s\S]*?race: \{\s*desktop: "burger-run-game-2p-bg\.webp",\s*mobile: "burger-run-game-bg-phone\.webp",\s*\},[\s\S]*?duel: \{\s*desktop: "burger-run-game-2p-bg\.webp",\s*mobile: "burger-run-game-bg-phone\.webp",/);
  assert.match(component, /data-burger-run-mode=\{mode\}/);
  assert.match(component, /const isTwoPlayerRun = mode === "race" \|\| mode === "duel"/);
  assert.match(component, /burger-run-play-screen-two-player/);
  assert.match(component, /burger-run-play-screen-single/);
  assert.doesNotMatch(component, /Dodge the cacti\. Outrun the birds\. Reach the finish\./);
  assert.doesNotMatch(component, /PRESS START/);
  assert.doesNotMatch(component, /<h1 className="text-5xl font-bold" style=\{\{ letterSpacing: "\.12em" \}\}>BURGER RUN<\/h1>/);
  assert.match(component, /scr === "splash"[\s\S]*?burger-run-welcome-bg\.webp/);
  assert.match(component, /scr === "win"[\s\S]*?burger-run-victory-bg\.webp/);
  assert.match(component, /burger-run-general-bg\.webp/);
  assert.match(component, /isPlaying \? ` burger-run-play-screen \$\{isTwoPlayerRun \? "burger-run-play-screen-two-player" : "burger-run-play-screen-single"\}` : ""/);
  assert.match(component, /"--burger-run-mobile-background": `url\("\/assets\/games\/burger-run\/\$\{gameplayBackground\.mobile\}"\)`/);
  assert.match(component, /burger-run-play-screen\{background-image:var\(--burger-run-mobile-background\)!important/);
  assert.match(component, /backgroundSize: isPlaying && isTwoPlayerRun \? "100% 100%" : "cover"/);
  assert.match(component, /DUEL_PORTRAIT_ART = \{ width: 941, height: 1671, laneYs: \[697, 1460\] \}/);
  assert.match(component, /DUEL_LANDSCAPE_ART = \{ width: 1672, height: 941, laneYs: \[452, 901\] \}/);
  assert.match(component, /classic: \{\s*desktop: \{ width: 1672, height: 940, laneYs: \[560\]/);
  assert.match(component, /race: \{\s*desktop: \{ width: 1672, height: 941, laneYs: \[452, 900\]/);
  assert.match(component, /fit: race && !portraitQuery\.matches \? "fill" : "cover"/);
  assert.match(component, /ctx\.setTransform\(viewport\.scaleX \* viewport\.dpr, 0, 0, viewport\.scaleY \* viewport\.dpr/);
  assert.match(component, /runnerBoxesOverlap\(b, o\)/);
  assert.match(component, /const controlsTop = viewport\.offsetY \+ viewport\.laneGrounds\[0\] \* viewport\.scaleY - 20/);
  assert.match(component, /const worldY = \(e\.clientY - rect\.top - viewport\.offsetY\) \/ viewport\.scaleY/);
  assert.match(component, /className="absolute z-10 flex w-full flex-col items-center gap-3"/);
  assert.doesNotMatch(component, /maxHeight: "calc\(100dvh - 230px\)"/);
  assert.match(component, /const scaleX = mobilePortrait\.current \? fitScale : rect\.width \/ art\.width/);
  assert.match(component, /const scaleY = mobilePortrait\.current \? fitScale : rect\.height \/ art\.height/);
  assert.match(component, /ctx\.setTransform\(art\.scaleX \* art\.dpr, 0, 0, art\.scaleY \* art\.dpr/);
  assert.match(component, /art\.scaleX \* art\.dpr, 0, 0, art\.scaleY \* art\.dpr/);
  assert.match(component, /canvas\.width = width;\s*canvas\.height = height/);
  assert.match(component, /portraitQuery\.addEventListener\("change", updatePortraitLayout\)/);
  assert.match(component, /resizeObserver\.observe\(canvas\.parentElement\)/);
  assert.match(component, /window\.addEventListener\("resize", invalidateCanvasSize\)/);
  assert.match(component, /if \(resizeCanvas\) resizeCanvas\(\)/);
  assert.match(component, /\.burger-run-duel-track\{position:absolute;inset:0;width:100%;height:100%;display:block/);
  assert.match(component, /\.burger-run-duel-controls\{position:absolute;top:46%;left:50%/);
  assert.match(component, /@media\(min-width:761px\)\{\.burger-run-duel-controls\{top:52%;height:48%\}\}/);
  assert.match(component, /\.burger-run-duel-controls\{top:46%;width:94%;height:52%/);
  assert.match(component, /\.burger-run-duel-cards button\{aspect-ratio:3\/4!important/);
  assert.match(component, /backgroundSize: isPlaying && isTwoPlayerRun \? "100% 100%" : "cover", backgroundPosition: "center"/);
  assert.match(component, /ctx\.clearRect\(0, 0, canvas\.width, canvas\.height\)/);
  assert.match(component, /ctx\.clearRect\(0, 0, art\.width, art\.height\)/);
  assert.match(component, /ctx\.scale\(1\.5, 1\.5\)/);
  assert.match(component, /ctx\.scale\(1\.45, 1\.45\)/);
  assert.match(component, /const drawCloud = \(x, y, size\) =>/);
  assert.match(component, /ctx\.strokeStyle = "#315f86"/);
  assert.match(component, /drawCloud\(art\.visibleLeft/);
  assert.match(component, /ctx\.fillRect\(finish\.left, finish\.top, 8, trackY - finish\.top\)/);
  assert.match(component, /ctx\.fillStyle = "#7cbd55"/);
  assert.doesNotMatch(component, /if \(i\) \{ ctx\.fillStyle = "rgba\(255,255,255,\.65\)"/);
  assert.doesNotMatch(component, /<Sub>18-step race · auto-jump hazards · cards control progress<\/Sub>/);
  assert.doesNotMatch(component, /<BurgerPic bun=\{p\.bun\} size=\{34\} \/> \{p\.name\}, pick a card!/);
  assert.doesNotMatch(component, /🍔/);
  assert.doesNotMatch(component, /\bburger\(/);
  const victory = component.slice(component.indexOf('function Win('), component.indexOf('/* ================= RUNNER'));
  assert.doesNotMatch(victory, /🏆/);
  assert.match(victory, /burger-run-victory-panel/);
  assert.match(component, /\.burger-run-victory-content\{position:absolute;inset:0;z-index:2;display:flex;align-items:flex-start/);
  assert.match(component, /\.burger-run-victory-content\{[^}]*padding:max\(18px,4vh\) 16px 0/);
  assert.match(component, /drawBurger\(ctx, L\.x - 20, L\.y/);
  assert.match(component, /className=\{`w-full\$\{race \? " burger-run-race-track" : ""\}`\}/);
  assert.match(component, /function PlayerStatusPanels\(\{ players \}\)/);
  assert.match(component, /className="burger-run-player-status-panels" aria-label="Player status"/);
  assert.match(component, /<BurgerPic bun=\{player\.bun\} size=\{58\} \/>/);
  assert.match(component, /className="burger-run-player-status-progress" role="progressbar"/);
  assert.match(component, /className=\{`burger-run-player-status-label\$\{player\.active \? " is-active" : ""\}\$\{player\.bonusActive \? " is-bonus" : ""\}`\}/);
  assert.match(component, /player\.bonusActive \? "2× BONUS!" : player\.active && player\.status === "Choose a card" \? "YOUR TURN · CHOOSE A CARD" : player\.status/);
  assert.match(component, /\.burger-run-player-status-label\.is-active\{background:#ffd166/);
  assert.match(component, /\.burger-run-control-buttons\{display:none!important\}/);
  assert.match(component, /resolveDuelPick\(p, x\)/);
  assert.match(component, /finishDuelBonusRound\(p\)/);
  assert.match(component, /player\.bonusActive \|\| player\.bonusAnimating/);
  assert.match(component, /className=\{`burger-run-player-status\$\{player\.active \? " is-active" : ""\}\$\{player\.bonusActive \? " is-bonus" : ""\}`\}/);
  assert.match(component, /@keyframes burger-run-bonus-flash/);
  assert.match(component, /\.burger-run-player-status\.is-bonus\{animation:burger-run-bonus-flash/);
  assert.match(component, /const flightHeight = bonusFlight \? 62 \+ Math\.sin\(s\.t \* 8\) \* 14 : 0/);
  assert.match(component, /onStatus\(g\.L\.map/);
  assert.match(component, /onStatus\(s\.pl\.map/);
  assert.match(component, /if \(race\) return;/);
  assert.doesNotMatch(component, /const hudY = trackY \+ \(i === 1 \? 54 : -74\)/);
  assert.match(component, /\.burger-run-player-status\{display:flex;align-items:center;gap:12px;min-height:68px/);
  assert.match(component, /\.burger-run-player-status-panels\{position:absolute;z-index:5;top:8px/);
  assert.match(component, /WebkitLineClamp: 2/);
  assert.match(component, /WebkitLineClamp: 3/);
  assert.doesNotMatch(component, /maxHeight: "calc\(100dvh - 230px\)"/);
  assert.match(component, /className="burger-run-race-controls" aria-label="Keyboard controls"/);
  assert.match(component, /<kbd>W<\/kbd> Jump/);
  assert.match(component, /<kbd>S<\/kbd> Duck/);
  assert.match(component, /<kbd>↑<\/kbd> Jump/);
  assert.match(component, /<kbd>↓<\/kbd> Duck/);
  assert.match(component, /drawBurger\(ctx, x, y/);
  assert.match(component, /const GOAL = 18/);
  assert.match(component, /pl: \[mkP\(P, 0\.45\), mkP\(P2\)\]/);
  assert.doesNotMatch(component, /p\.pos = Math\.min\(GOAL, p\.pos \+ [^)]+dt\)/);
  assert.match(component, /p\.pos = Math\.min\(GOAL, Math\.max\(0, p\.pos \+ x\.mv\)\)/);
  assert.match(component, /Move forward 5 steps", mv: 5/);
  assert.match(component, /Move forward 3 steps", mv: 3/);
  assert.match(component, /CLASSIC_RUN_DURATION_MS = 5 \* 60 \* 1000/);
  assert.match(component, /full five minutes/);
  assert.match(component, /English question \{questionIndex \+ 1\} of 10/);
  assert.match(component, /const ESL_RUN_LIVES = 10/);
  assert.match(component, /LIVES = race \? 3 : esl \? ESL_RUN_LIVES : 1/);
  assert.match(component, /g\.L\[0\]\.lives = ESL_RUN_LIVES/);
  assert.match(component, /g\.L\[0\]\.flightRemaining = ESL_FLIGHT_DURATION_MS/);
  assert.match(component, /ctx\.strokeStyle = color;[\s\S]*ctx\.shadowBlur = 12/);
  assert.equal((component.match(/prompt: "/g) || []).length, 10);
  assert.match(component, /Move back 2 steps", mv: -2/);
  assert.match(component, /Stay frozen and skip your next turn", mv: 0/);
  assert.match(component, /function advanceDuelTurn\(state, currentTurn\)/);
  assert.match(component, /while \(state\.pl\[nextTurn\]\.skip\)/);
  assert.match(component, /state\.pl\[nextTurn\]\.skip = false;\s*state\.pl\[nextTurn\]\.frozen = false/);
  assert.match(component, /s\.turn = advanceDuelTurn\(s, T\)/);
  assert.match(component, /const types = \["cactus", "dinosaur", "pterodactyl"\]/);
  assert.match(component, /hazard\.type === "pterodactyl"\) p\.duckUntil/);
  assert.match(component, /hazard\.x > runnerX \+ 170/);
  assert.match(component, /const passDuration = \(hazard\.x \+ 72 - runnerX\) \/ 190 \+ 0\.08/);
  assert.match(component, /p\.jumpUntil = s\.t \+ passDuration \+ 0\.25/);
  assert.match(component, /const GOAL = 18;/);
  assert.match(component, /const y = frozen \? trackY - 4 : trackY - 42/);
  assert.match(component, /const y = p\.frozen \? trackY - 55/);
  assert.match(component, /Math\.sin\(\(\(s\.t - p\.jumpFrom\) \/ \(p\.jumpUntil - p\.jumpFrom\)\) \* Math\.PI\) \* 72/);
  assert.match(component, /fillRect\(x - 8, y - 52, 64, 58\)/);
  assert.match(component, /const dashX = x - \(\(s\.t \* 100\) % 100\)/);
  assert.match(component, /const finish = \{ left: finishX - 14, right: finishX \+ 82, top: trackY - 96 \}/);
  assert.match(component, /const winning = s\.winning\?\.player === i/);
  assert.match(component, /const finishRun = winning \? Math\.min\(84, \(s\.t - s\.winning\.at\) \* 150\) : 0/);
  assert.match(component, /ctx\.shadowBlur = winning \? 28 : 12/);
  assert.match(component, /const gateColor = winning \? \(flash \? "#fff27a" : "#ff8a3d"\) : FG/);
  assert.match(component, /s\.t - s\.winning\.at >= 1\.6/);
  const cardDuel = component.slice(component.indexOf("function CardDuel"), component.indexOf("/* ================= APP"));
  assert.doesNotMatch(cardDuel, /<Btn sm onClick=\{onExit\}>☰ Menu<\/Btn>/);
  assert.match(component, /ctx\.fillRect\(finish\.left, finish\.top, 8, trackY - finish\.top\)/);
  assert.match(component, /ctx\.fillRect\(finish\.right, finish\.top, 8, trackY - finish\.top\)/);
  assert.match(component, /for \(let r = 0; r < 6; r\+\+\) for \(let c = 0; c < 8; c\+\+\)/);
  assert.match(component, /ctx\.fillStyle = winning[\s\S]*?\(\(r \+ c\) % 2 === 0 \? \(flash \? "#fff27a" : "#ff8a3d"\)/);
  assert.match(component, /: \(\(r \+ c\) % 2 === 0 \? "#fff3d6" : "#162438"\)/);
  assert.doesNotMatch(component, /18-step race · auto-jump hazards · cards control progress/);
  assert.doesNotMatch(cardDuel, /pick a card!/);
  assert.match(cardDuel, /<section className="burger-run-duel-controls">\s*<div className="burger-run-duel-cards">/);
  assert.match(component, /className="burger-run-duel-controls"/);
  assert.match(component, /className="burger-run-duel-cards"/);
  assert.match(component, /<Card key=\{i\} suit=\{SUITS\[i\]\} compact/);
  assert.match(component, /SUIT_LABELS = \{ "♠": "Spades", "♥": "Hearts", "♦": "Diamonds", "♣": "Clubs" \}/);
  assert.match(component, /<small style=\{\{ fontSize: "clamp\(10px,2\.5vw,14px\)", fontWeight: 800, letterSpacing: "\.08em", textTransform: "uppercase" \}\}>\{SUIT_LABELS\[suit\]\}<\/small>/);
  assert.match(component, /@media\(max-width:760px\) and \(orientation:portrait\)\{\.burger-run-duel-controls\{top:46%/);
  assert.match(component, /maxWidth: isPlaying \? "none"/);
  assert.match(component, /startAtMenu \? "menu" : "splash"/);
  assert.match(component, /scr === "howto"/);
  assert.match(component, /How to Play Burger Run/);
  assert.match(component, /className="burger-run-info-grid"/);
  assert.match(component, /className="burger-run-player-setup"/);
  assert.match(component, /grid-template-columns:repeat\(2,minmax\(0,1fr\)\);gap:24px;width:100%/);
  assert.match(component, /@media\(max-width:640px\)\{\.burger-run-info[\s\S]*?\.burger-run-info-grid\{grid-template-columns:1fr/);
  assert.match(component, /className="burger-run-menu-grid"/);
  assert.match(component, /className="burger-run-menu-mode"/);
  assert.match(component, /maxWidth: isPlaying \? "none" : scr === "menu" \? "68rem"/);
  assert.match(component, /If both players are due to skip, each frozen turn is skipped before play resumes/);
  assert.match(component, /Race side by side to 1,200 points with three lives each/);
  for (const mode of ["Classic Run", "Solo Card Mode", "2P Card Duel", "2P Race"]) {
    assert.match(component, new RegExp(`>${mode}<`));
  }
  assert.match(route, /gameId === 'burgerrun'[\s\S]*?setBurgerRunStartAtMenu\(true\)[\s\S]*?setGameSession/);
  assert.match(route, /gameId === 'burgerrun' \? \{ startAtMenu: burgerRunStartAtMenu \}/);
  for (const color of ['Black', 'Red', 'Blue', 'Yellow', 'Green', 'Purple', 'Pink', 'Orange']) {
    assert.match(component, new RegExp(`name: "${color}"`));
  }
  assert.match(sprite, /pixel\(bun, 2, -40, 38, 8\)/);
  assert.match(component, /reportCompletion\(100, 100\)/);
  assert.match(component, /completionRef\.current\?\.\(sc\(l\), Math\.round\(\(sc\(l\) \/ GOAL\) \* 100\)\)/);
  assert.match(route, /<BurgerSprite bun="#e8a24a" size=\{48\} \/>/);
  assert.match(route, /'miniracer', 'burgerrun'/);
  assert.match(fullscreenShell, /webkitRequestFullscreen/);
  assert.match(fullscreenShell, /navigationUI: 'hide'/);
  assert.match(fullscreenShell, /cannot hide its controls/);
  assert.match(manifest, /display: 'fullscreen'/);
  assert.match(manifest, /app-icon-512\.png/);
  assert.match(rootLayout, /viewportFit: 'cover'/);
  assert.match(rootLayout, /appleWebApp:\s*\{\s*capable: true/);
});

test('earned avatars unlock from game completions and are available in profile and games', () => {
  const avatars = read('features/shop/catalog.ts');
  const route = read('app/games/[game]/page.tsx');
  const provider = read('providers/GameProvider.tsx');
  const profile = read('app/profile/page.tsx');
  const shop = read('app/shop/page.tsx');
  const findMyFood = read('games/find-my-food/FindMyFood.jsx');
  const header = read('engine/layout/GameHeader.tsx');

  assert.match(avatars, /id: 'avatar-mjolnir'[\s\S]*?gameId: 'spellcheckersofasgard', completions: 1/);
  assert.match(avatars, /id: 'avatar-bunny'[\s\S]*?gameId: 'findmyfood', completions: 5/);
  assert.match(route, /updatedRecord\.completions < avatar\.unlock\.completions/);
  assert.match(route, /unlockedAvatars: \[\.\.\.unlockedAvatars\]/);
  assert.match(provider, /games\[avatar\.unlock\.gameId\]\?\.completions/);
  assert.match(profile, /state\.unlockedAvatars\.includes\(item\.id\)/);
  assert.match(shop, /Progress: \$\{Math\.min\(completions, item\.unlock\.completions\)\}/);
  assert.match(findMyFood, /avatar: profileAvatar \|\| "🐶"/);
  assert.match(findMyFood, /<AvatarDisplay value=\{p1\.avatar\}/);
  assert.match(route, /profileAvatar: state\.avatar/);
  assert.doesNotMatch(header, /AvatarDisplay|playerAvatar/);
  for (const asset of ['mjolnir-avatar.webp', 'bunny-avatar.webp', 'robot-avatar.webp']) {
    assert.ok(fs.existsSync(path.join(root, 'public/assets/images/avatars', asset)), `${asset} is published`);
  }
});

test('Spellcheckers of Asgard has a spelling level for each of the nine realms', async () => {
  const component = read('games/spellcheckers-of-asgard/SpellcheckersOfAsgard.jsx');
  const styles = read('games/spellcheckers-of-asgard/SpellcheckersOfAsgard.css');
  const globalStyles = read('app/globals.css');
  const shell = read('engine/layout/GameShell.tsx');
  const route = read('app/games/[game]/page.tsx');
  const catalog = read('games/catalog.data.ts');
  const { fitCanvasToBounds } = await import('../games/spellcheckers-of-asgard/canvasSizing.mjs');
  const { toNorseRunes } = await import('../games/spellcheckers-of-asgard/runeNames.mjs');
  const levelsMatch = component.match(/const LEVELS = (\[[\s\S]*?\n\]);\n\nconst RUNES/);

  assert.ok(levelsMatch, 'realm level data is present');
  const levels = vm.runInNewContext(levelsMatch[1]);
  assert.deepEqual(Array.from(levels, level => level.name), [
    'ASGARD', 'MIDGARD', 'JOTUNHEIM', 'VANAHEIM', 'ALFHEIM',
    'SVARTALFHEIM', 'NIFLHEIM', 'MUSPELHEIM', 'HELHEIM',
  ]);
  assert.ok(levels.every(level => level.words.length >= 10));
  for (const [width, height, availableWidth, availableHeight] of [
    [640, 360, 1400, 700],
    [360, 640, 382, 700],
    [360, 640, 320, 500],
    [640, 360, 836, 240],
  ]) {
    const fit = fitCanvasToBounds(width, height, availableWidth, availableHeight);
    assert.ok(fit.width <= availableWidth && fit.height <= availableHeight);
    assert.ok(Math.abs(fit.width / fit.height - width / height) < 0.0001);
    assert.ok(
      Math.abs(fit.width - availableWidth) < 0.0001
      || Math.abs(fit.height - availableHeight) < 0.0001,
      'canvas uses the maximum available space while preserving its aspect ratio',
    );
  }
  assert.throws(() => fitCanvasToBounds(640, 360, 0, 240), RangeError);
  assert.equal(toNorseRunes('HEIMDALL'), 'ᚺᛖᛁᛗᛞᚨᛚᛚ');
  assert.equal(toNorseRunes('g 7!'), 'ᚷ 7!');
  assert.match(component, /"LEVEL " \+ \(S\.level \+ 1\) \+ " \/ " \+ LEVELS\.length/);
  assert.match(component, /LEVELS\.length \* GOAL/);
  assert.match(component, /<article><strong>\{LEVELS\.length\}<\/strong><span>Norse realms<\/span><\/article>/);
  assert.match(component, /All \{LEVELS\.length\} realms are cleared/);
  assert.match(component, /const PORTRAIT_W = 360, PORTRAIT_H = 640/);
  assert.match(component, /const drawPortraitScene = \(t\) =>/);
  assert.match(component, /portraitRef\.current = isPortrait/);
  assert.match(component, /drawCharacterName\("HEIMDALL"/);
  assert.match(component, /drawCharacterName\(playerNameRef\.current \|\| "WARRIOR"/);
  assert.match(component, /runeNames:\s*false/);
  assert.match(component, /S\.runeNames = !S\.runeNames/);
  assert.match(component, /drawProgressPips\(t, 8, 18, 24, 10\)/);
  assert.match(component, /drawProgressPips\(t, 22, 9, 16, 3\)/);
  assert.match(component, /drawSpellingPrompt\(108, 300\)/);
  assert.match(component, /drawSpellingPrompt\(108, 260\)/);
  assert.match(component, /const boxH = hasSub \? 56 : 36/);
  assert.match(component, /const boxY = 46/);
  assert.match(component, /ctx\.textBaseline = "middle"/);
  assert.match(component, /boxY \+ \(hasSub \? 22 : 18\)/);
  assert.match(component, /boxY \+ 42/);
  assert.match(component, /ctx\.fillText\("LEVEL " \+ \(S\.level \+ 1\) \+ " \/ " \+ LEVELS\.length, 14, 12\)/);
  assert.match(component, /ctx\.fillText\("STREAK " \+ S\.streak \+ " \/ " \+ GOAL, W - 14, 12\)/);
  assert.match(component, /drawProgressPips\(t, 8, 18, 24, 10\);[\s\S]*drawSpellingPrompt\(108, 260\);[\s\S]*drawNotification\(\);/);
  assert.match(component, /const drawNotification = \(\) =>/);
  assert.match(component, /asgard-background-sprites\.webp/);
  assert.match(component, /asgard-gate-effects\.webp/);
  assert.match(component, /asgard-bridge-effects\.webp/);
  assert.match(component, /asgard-player-actions\.webp/);
  assert.match(component, /asgard-heimdall-actions\.webp/);
  assert.match(component, /const drawSheetFrame = \(key, frames, index, x, y, width, height\) =>/);
  assert.match(component, /const sourceX = frameX \+ index \* 362/);
  assert.match(component, /const drawBackgroundSprite = \(\) =>/);
  assert.match(component, /drawSheetFrame\(\s*"heimdall",\s*heimdallFrames,\s*heimdallFrame/);
  assert.match(component, /drawSheetFrame\(\s*"players",\s*playerFrames,\s*playerFrame/);
  assert.match(component, /drawSheetFrame\("gates", gateFrames, portalFrame/);
  assert.match(component, /drawSheetFrame\("bridge", bridgeFrames, 3/);
  assert.match(component, /drawSheetFrame\("bridge", bridgeFrames, sparkleFrame/);
  assert.match(component, /S\.playerAlpha > 0\.55 \? 3 : 4/);
  assert.match(component, /if \(loadedSprites\.backgrounds && spriteSheets\.backgrounds\.complete && spriteSheets\.backgrounds\.naturalWidth\)/);
  for (const asset of [
    'asgard-background-sprites.webp',
    'asgard-gate-effects.webp',
    'asgard-bridge-effects.webp',
    'asgard-player-actions.webp',
    'asgard-heimdall-actions.webp',
  ]) {
    assert.ok(fs.existsSync(path.join(root, 'public/assets/games/spellcheckers-of-asgard', asset)));
  }
  assert.match(component, /import \{ isSoundEnabled \} from "@\/lib\/sound\/beep"/);
  assert.match(component, /if \(!isSoundEnabled\(\)\) return null/);
  assert.match(component, /Math\.min\(window\.devicePixelRatio \|\| 1, 2\)/);
  assert.match(component, /canvas\.width !== backingWidth \|\| canvas\.height !== backingHeight/);
  assert.equal((component.match(/ctx\.setTransform\(\s*dprRef\.current \* renderScaleRef\.current\.x/g) || []).length, 2);
  assert.match(component, /Math\.round\(size\.width \* dpr\)/);
  assert.match(component, /Math\.round\(size\.height \* dpr\)/);
  assert.match(component, /fitCanvasToBounds\(logicalWidth, logicalHeight, maxW, maxH\)/);
  assert.match(component, /: \{ width: maxW, height: maxH \}/);
  assert.match(component, /canvas\?\.closest\("\.soag-canvas-viewport"\)/);
  assert.match(component, /portraitControlsHeight/);
  assert.match(component, /new ResizeObserver\(scheduleResize\)/);
  assert.match(component, /observer\?\.observe\(frame\)/);
  assert.match(component, /window\.visualViewport\?\.addEventListener\("resize", scheduleResize\)/);
  assert.match(component, /frame\.clientWidth/);
  assert.match(component, /frame\.clientHeight/);
  assert.match(component, /className="soag-game-stage"/);
  assert.match(component, /className="soag-canvas-frame"/);
  assert.match(component, /className="soag-canvas-frame">[\s\S]*?className="soag-game-canvas"[\s\S]*?className="soag-game-hint"[\s\S]*?className="soag-answer-form"/);
  assert.match(component, /className="soag-canvas-viewport"[\s\S]*?className="soag-game-hint"[\s\S]*?className="soag-answer-form"/);
  assert.match(component, /className="soag-canvas-board"[\s\S]*?className="soag-game-canvas"[\s\S]*?className="soag-canvas-controls"[\s\S]*?className="soag-game-hint"/);
  assert.doesNotMatch(component, /className="soag-game-toolbar"|Warrior <strong>\{playerName\}<\/strong>/);
  assert.match(read('scripts/qa-gameplay-runner.mjs'), /Canvas is not maximally fitted/);
  assert.match(read('scripts/qa-gameplay-runner.mjs'), /controlsInsideStage/);
  assert.match(read('scripts/qa-gameplay-runner.mjs'), /controlsInsideGameArea/);
  assert.match(read('scripts/qa-gameplay-runner.mjs'), /controlsInHudZone/);
  assert.match(read('scripts/qa-gameplay-runner.mjs'), /controlsCenteredInHud/);
  assert.match(read('scripts/qa-gameplay-runner.mjs'), /const expectedWidth = isPortrait \? logicalWidth \* scale : availableWidth/);
  assert.match(read('scripts/qa-gameplay-runner.mjs'), /const expectedHeight = isPortrait \? logicalHeight \* scale : availableHeight/);
  assert.match(read('scripts/qa-gameplay-runner.mjs'), /answerControlsVisible/);
  assert.match(read('scripts/qa-gameplay-runner.mjs'), /answerControlsInsideViewport/);
  assert.match(read('scripts/qa-gameplay-runner.mjs'), /name: 'desktop-short', width: 1424, height: 768/);
  assert.match(read('scripts/qa-gameplay-runner.mjs'), /checkSpellcheckersNavbar/);
  assert.match(read('scripts/qa-gameplay-runner.mjs'), /stageFillsGameArea/);
  assert.match(read('scripts/qa-gameplay-runner.mjs'), /backingResolutionMatchesDpr/);
  assert.match(shell, /game-shell-sound-action/);
  assert.match(shell, /game-shell-main-menu-action/);
  assert.match(shell, /function SoundIcon/);
  assert.doesNotMatch(shell, /🔊|🔇/);
  assert.match(read('scripts/qa-gameplay-runner.mjs'), /iconsPresent/);
  assert.match(read('scripts/qa-gameplay-runner.mjs'), /labelsHidden/);
  assert.match(globalStyles, /game-shell--spellcheckersofasgard[\s\S]*game-shell-sound-action[\s\S]*game-shell-main-menu-action/);
  assert.match(globalStyles, /\.game-shell--spellcheckersofasgard[\s\S]*\.game-shell-action-label\s*\{\s*display:\s*none\s*!important/);
  assert.match(styles, /\.soag-page--player-info,\s*\.soag-page--menu\s*\{[^}]*asgard-menu-bg\.webp/);
  assert.match(styles, /\.soag-page--game\s*\{[^}]*height:\s*100%;[^}]*padding:\s*0;[^}]*overflow:\s*hidden/);
  assert.match(styles, /\.soag-game-stage\s*\{[^}]*width:\s*100%;/);
  assert.match(styles, /\.soag-game-stage\s*\{[^}]*padding:\s*0;/);
  assert.match(styles, /\.soag-canvas-frame\s*\{[^}]*padding:\s*0;/);
  assert.match(styles, /\.soag-game-stage\s*\{[^}]*border:\s*0;[^}]*border-radius:\s*0;[^}]*box-shadow:\s*none/);
  assert.match(styles, /\.soag-canvas-frame\s*\{[^}]*border:\s*0;[^}]*border-radius:\s*0;/);
  assert.match(styles, /\.soag-game-canvas\s*\{[^}]*box-shadow:\s*none/);
  assert.match(styles, /\.soag-canvas-controls\s*\{[^}]*position:\s*absolute;[^}]*bottom:\s*12\.5%;[^}]*transform:\s*translate\(-50%,\s*50%\)/);
  assert.match(styles, /@media \(max-width: 760px\) and \(orientation: portrait\)[\s\S]*?\.soag-canvas-controls\s*\{[^}]*position:\s*static/);
  assert.match(styles, /\.soag-answer-form\s*\{[^}]*display:\s*grid;[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\)\s+auto/);
  assert.match(styles, /\.soag-answer-form input\s*\{[^}]*min-height:\s*62px;[^}]*font-size:\s*1\.05rem/);
  assert.match(styles, /\.soag-answer-form button\s*\{[^}]*min-width:\s*190px;[^}]*white-space:\s*nowrap/);
  assert.doesNotMatch(styles, /width:\s*min\(100%,\s*1360px\)/);
  assert.match(catalog, /spellcheckersofasgard:\s*\{[\s\S]*?cover:\s*"\/assets\/covers\/spellcheckers-of-asgard-cover\.webp"/);
  assert.ok(fs.existsSync(path.join(root, 'public/assets/.optimized/covers/spellcheckers-of-asgard-cover-card.webp')));
  assert.ok(fs.existsSync(path.join(root, 'public/assets/games/spellcheckers-of-asgard/asgard-menu-bg.webp')));
  assert.doesNotMatch(component, /Exit to menu/);
  assert.match(component, /spellcheckersofasgard:main-menu/);
  assert.match(route, /gameId === 'spellcheckersofasgard'[\s\S]*spellcheckersofasgard:main-menu/);
});

test('Spellcheckers splash enlarges its content and smoothly alternates the title into runes', () => {
  const component = read('games/spellcheckers-of-asgard/SpellcheckersOfAsgard.jsx');
  const styles = read('games/spellcheckers-of-asgard/SpellcheckersOfAsgard.css');

  assert.match(component, /firstLine: toNorseRunes\("Spellcheckers"\)/);
  assert.match(component, /secondLine: toNorseRunes\("of Asgard"\)/);
  assert.match(component, /setInterval\(\(\) => setShowNorseTitle\(current => !current\), 4200\)/);
  assert.match(component, /clearInterval\(interval\)/);
  assert.match(component, /aria-label="Spellcheckers of Asgard"/);
  assert.match(component, /NORSE_SPLASH_TITLE\.firstLine/);
  assert.match(component, /NORSE_SPLASH_TITLE\.secondLine/);
  assert.match(styles, /\.soag-screen--splash \.soag-rune-mark\s*\{[^}]*width:\s*92px;[^}]*height:\s*92px/);
  assert.match(styles, /\.soag-screen--splash \.soag-splash-title\s*\{[^}]*font-size:\s*clamp\(2\.5rem,\s*6\.8vw,\s*5\.25rem\)/);
  assert.match(styles, /\.soag-screen--splash \.soag-primary-button\s*\{[^}]*min-height:\s*60px/);
  assert.match(styles, /\.soag-splash-title-state\s*\{[^}]*opacity:\s*0;[^}]*transition:\s*opacity \.7s ease,\s*transform \.7s ease/);
  assert.match(styles, /@media \(prefers-reduced-motion: reduce\)/);
});

test('Reading Rescue keeps full background artwork and portrait game content within the screen', () => {
  const readingRescue = read('games/finn-the-fox/ReadingRescue.jsx');
  const globalStyles = read('app/globals.css');
  const riddleBombs = read('games/riddle-bombs/RiddleBombs.jsx');
  const findLetterStyles = read('games/shared/find-the-letter.css');
  const route = read('app/games/[game]/page.tsx');

  assert.match(readingRescue, /\.finn-fox--welcome \{[\s\S]*?background: url\('\/assets\/games\/finn-the-fox\/reading-rescue-welcome-bg\.webp'\) center \/ cover no-repeat/);
  assert.doesNotMatch(readingRescue, /ff-welcome-copy|ff-welcome-art/);
  assert.match(readingRescue, /\.finn-fox--welcome::before \{ display: none; \}/);
  assert.match(readingRescue, /\.finn-fox--welcome main\.ff-welcome-screen:not\(\.game-container\) \{[\s\S]*?background-image: none;[\s\S]*?backdrop-filter: none;/);
  assert.doesNotMatch(globalStyles, /\.game-route-wrap \.game-shell--emojisportsquiz[^{]*\{[^}]*width:/);
  assert.match(riddleBombs, /@media\(max-width:639px\) and \(orientation:portrait\)\{[\s\S]*?\.rb-game-grid\{height:auto;min-height:calc\(100dvh - 130px\);grid-template-columns:minmax\(0,1fr\)/);
  assert.match(riddleBombs, /\.rb-answers\{grid-template-columns:1fr;gap:7px\}\s*\.rb-answers button\{min-height:44px;padding:9px 11px/);
  assert.match(findLetterStyles, /@media \(max-width: 680px\) and \(orientation: portrait\) \{[\s\S]*?justify-content: center;[\s\S]*?\.find-letter-layout \{[\s\S]*?grid-template-columns: minmax\(0, 1fr\)/);
  assert.doesNotMatch(route, /stats=\{/);
  assert.match(route, /Find the Letter lives remaining/);
});

test('Reading Rescue offers the supplied Christmas rescue mini-game with an exit back to its menu', () => {
  const readingRescue = read('games/finn-the-fox/ReadingRescue.jsx');
  const miniGame = read('games/finn-the-fox/SantasChristmasRescue.jsx');

  assert.match(readingRescue, /Santa’s Christmas Rescue/);
  assert.match(readingRescue, /<SantasChristmasRescue onExit=\{\(\) => setPhase\('menu'\)\} \/>/);
  assert.match(miniGame, /height:100%;min-height:0/);
  assert.match(miniGame, /className="src-exit" onClick=\{onExit\}/);
});

test('Reading Rescue lists the supplied Santa story PDF separately from the arcade mini-game', () => {
  const readingRescue = read('games/finn-the-fox/ReadingRescue.jsx');
  const storyPdf = path.join(root, 'public/assets/games/finn-the-fox/santas-rescue-how-the-grinch-stole-tanya.pdf');

  assert.match(readingRescue, /Santa’s Rescue: How the Grinch Stole Tanya/);
  assert.match(readingRescue, /className="ff-level ff-pdf-story-card" onClick=\{\(\) => setPhase\('santa-story-pdf'\)\}/);
  assert.match(readingRescue, /title="Santa’s Rescue: How the Grinch Stole Tanya storybook PDF"/);
  assert.match(readingRescue, /Open PDF in a new tab/);
  assert.match(readingRescue, /className="ff-minigames"/);
  assert.match(readingRescue, /className="ff-minigame" onClick=\{\(\) => setPhase\('christmas-rescue'\)\}/);
  assert.match(readingRescue, /<SantasChristmasRescue onExit=\{\(\) => setPhase\('menu'\)\} \/>/);
  assert.doesNotMatch(readingRescue, /Lost Festival Lantern|winter-lantern-story|WinterLanternStory/);
  assert.ok(fs.statSync(storyPdf).size > 0);
});

test('Block Fight card mode shows numbered card backs below the moon and moves the navbar menu right', () => {
  const component = read('games/block-fight/BlockFight.jsx');
  const styles = read('app/globals.css');

  assert.match(component, /const W = 800, GROUND = 360/);
  assert.match(component, /<div className="bf-face bf-back"><span className="bf-q">\{i \+ 1\}<\/span><\/div>/);
  assert.doesNotMatch(component, /\.bf-num/);
  assert.match(component, /\.bf-root-adventure \.bf-canvas \{ width: 100%; height: 100%; max-width: none;/);
  assert.match(component, /\.bf-root-adventure \.bf-tip \{ width: max-content; max-width: calc\(100% - 24px\); white-space: normal;/);
  assert.match(component, /\.bf-cm-side \{\s*position: absolute; top: 25%/);
  assert.match(styles, /\.game-shell--blockfight \.game-header-actions \{ width: 100%; justify-content: flex-end; \}/);
  assert.match(styles, /@media \(orientation: landscape\) and \(max-width: 1023px\) \{\s+\.game-shell--blockfight \.game-header-default \{ flex-wrap: wrap; \}\s+\.game-shell--blockfight \.game-header-title \{ flex: 0 0 100%; width: 100%; \}\s+\.game-shell--blockfight \.game-header-actions \{ width: 100%; justify-content: flex-end; \}/);
});

test('128-Bit Trophy is a purchasable avatar with optimized artwork', () => {
  const catalog = read('features/shop/catalog.ts');
  const shop = read('app/shop/page.tsx');

  assert.match(catalog, /id:'avatar-128-bit-trophy', type:'avatar', name:'128-Bit Trophy'[\s\S]*?cost:128[\s\S]*?value:'\/assets\/images\/avatars\/128-bit-trophy-avatar\.webp'/);
  assert.match(shop, /const AVATAR_ITEMS = SHOP_ITEMS\.filter\(item => item\.type === 'avatar'\)/);
  assert.match(shop, /ownedItems: \[\.\.\.state\.ownedItems, item\.id\]/);
  assert.ok(fs.existsSync(path.join(root, 'public/assets/images/avatars/128-bit-trophy-avatar.webp')));
});

test('account and support communications use the requested sender and protected server flows', () => {
  const sender = read('lib/email-sender.ts');
  const authRoute = read('app/api/auth/route.ts');
  const supportRoute = read('app/api/support/feedback/route.ts');
  const deleteRoute = read('app/api/account/delete/route.ts');
  const rules = read('firestore.rules');

  assert.match(sender, /const COMMUNICATION_EMAIL = 'boredteacherapp@gmail\.com'/);
  assert.match(authRoute, /generatePasswordResetLink/);
  assert.match(authRoute, /sendPasswordResetEmail\(email, resetUrl\)/);
  assert.match(supportRoute, /verifyIdToken/);
  assert.match(supportRoute, /sendSupportQuestionEmail/);
  assert.match(supportRoute, /sendSupportReceiptEmail/);
  assert.match(deleteRoute, /RECENT_AUTH_WINDOW_SECONDS = 5 \* 60/);
  assert.match(deleteRoute, /services\.auth\.deleteUser\(user\.uid\)/);
  assert.match(deleteRoute, /removeLeagueMemberships/);
  assert.match(rules, /match \/supportEmailRateLimits\/\{userId\}[\s\S]*?allow read, write: if false/);
});

test('phone welcome backgrounds stay paired with clickable start controls and their correct mappings', () => {
  const audits = [
    {
      name: 'Trophy Climb',
      asset: '/assets/games/trophy-climb/splash-background-mobile.webp',
      files: ['games/trophy-climb/TrophyClimbFlow.tsx'],
      button: /className="tcf-splash-start" type="button" aria-label="Start Trophy Climb" onClick=/,
      desktop: /\.tcf\.tcf-splash\{[^}]*background:#20baf2 url\('\/assets\/games\/trophy-climb\/splash-background\.webp'\) center\/cover no-repeat\}/,
      portrait: /@media\(orientation:portrait\)\{\.tcf\.tcf-splash\{background-image:url\('\/assets\/games\/trophy-climb\/splash-background-mobile\.webp'\)\}\.tcf-splash-card\{width:100vw;height:100dvh\}\.tcf-splash-start\{top:81\.4%;width:max\(50%,28\.15dvh\);height:9\.5%\}\}/,
    },
    {
      name: 'Build the Tower',
      asset: '/assets/games/build-the-tower/build-the-tower-welcome-phone-bg.webp',
      files: ['games/build-tower/BuildTower.jsx'],
      button: /className="build-tower-welcome-start"[^>]*onClick=\{\(\) => setScreen\('player-info'\)\}/,
      portrait: /\.build-tower-welcome-start \{\s*left:13%;\s*top:55%;\s*width:75%;\s*height:18%;/,
    },
    {
      name: 'Fry the Egg',
      asset: '/assets/games/fry-the-egg/splash-mobile.webp',
      files: ['games/fry-the-egg/FryTheEgg.jsx'],
      button: /id="toSetupBtn" className="splash-start" aria-label="Start Fry the Egg"/,
      desktop: /splash-desktop\.webp'\);background-size:cover;background-position:center bottom/,
      portrait: /splash-start\{top:81%;left:18%;width:64%;height:14%\}/,
    },
    {
      name: 'Riddle Bombs',
      asset: '/assets/games/riddle-bombs/riddle-bombs-welcome-phone-bg.webp',
      files: ['games/riddle-bombs/RiddleBombs.jsx'],
      button: /className="rb-welcome-start"[\s\S]*?onClick=\{\(\) => setScreen\('menu'\)\}/,
      desktop: /left:59%; top:62%; width:29%; height:20%;/,
      portrait: /rb-welcome-start\{left:8%;top:62%;width:88%;height:18%\}/,
    },
    {
      name: 'Weather Wizard',
      asset: '/assets/games/weather-wizard/weather-wizards-welcome-phone-bg.webp',
      files: ['games/weather-wizard/WeatherWizard.jsx'],
      button: /className="ww-welcome-start"[^>]*onClick=/,
      desktop: /left:39%;top:78%;width:22%;height:13%/,
      portrait: /ww-welcome-only \.ww-welcome-start\{left:28%;top:64%;width:44%;height:14%\}/,
    },
    {
      name: 'Find My Food',
      asset: '/assets/games/find-my-food/find-my-food-welcome-phone-bg.webp',
      files: ['games/find-my-food/FindMyFood.jsx'],
      button: /className="ff-food-start-hitbox"[^>]*onClick=\{\(\) => setScreen\("player-info"\)\}/,
      desktop: /left:68%; top:61%; width:28%; height:23%/,
      portrait: /ff-food-start-hitbox \{ left:24%; top:86%; width:52%; height:12%; \}/,
    },
    {
      name: 'Duel of the Void',
      asset: '/assets/games/duel-of-the-void/duel-of-the-void-welcome-bg-phone.webp',
      files: ['games/duel-of-the-void/DuelOfTheVoid.jsx'],
      button: /on\(\$\('btn-start'\), 'click', goInfo\)[\s\S]*?id="btn-start"/,
      desktop: /#btn-start \{\s*position: absolute; top: 75%; left: 50%; width: 34%; height: 14%;/,
      portrait: /#btn-start \{ width: 66%; height: 12%; \}/,
    },
    {
      name: 'Zoo Game',
      asset: '/assets/games/zoo-game/zoo-game-welcome-phone-bg.webp',
      files: ['games/zoo-game/ZooGame.jsx', 'games/zoo-game/styles/zooGame.css'],
      button: /className="zoo-welcome-start"[^>]*onClick=/,
      desktop: /left:\s*38%;\s*top:\s*50%;\s*width:\s*24%;\s*height:\s*20%;/,
      portrait: /left:\s*17%;\s*top:\s*40%;\s*width:\s*66%;\s*height:\s*14%;/,
    },
    {
      name: 'Soccer Shootout',
      asset: '/assets/games/soccer-shootout/splash-phone.webp',
      files: ['app/globals.css', 'app/games/[game]/page.tsx'],
      button: /className="soccer-shootout-welcome-start"[\s\S]*?onClick=\{\(\) => setShowRouteWelcome\(false\)\}/,
      desktop: /\.soccer-shootout-welcome-start \{\s*position: absolute; top: 73%; left: 12%; width: 40%; height: 19%;/,
      portrait: /\.soccer-shootout-welcome-start \{ top: 84%; left: 7%; width: 86%; height: 13%; \}/,
    },
    {
      name: 'Know It All',
      asset: '/assets/games/know-it-all/know-it-all-welcome-phone-bg.webp',
      files: ['app/globals.css', 'app/games/[game]/page.tsx'],
      button: /className="know-it-all-welcome-start"[\s\S]*?onClick=\{\(\) => setShowRouteWelcome\(false\)\}/,
      desktop: /\.know-it-all-welcome-start \{\s*position: absolute; top: 76%; left: 36%; width: 28%; height: 18%;/,
      portrait: /\.know-it-all-welcome-start \{ top: 77%; left: 20%; width: 60%; height: 16%; \}/,
    },
    {
      name: 'Emoji Spelling',
      asset: '/assets/games/emoji-spelling-game/emoji-spelling-welcome-bg-phone.webp',
      files: ['app/globals.css', 'app/games/[game]/page.tsx'],
      button: /className="emoji-spelling-welcome-start"[\s\S]*?onClick=\{\(\) => setShowRouteWelcome\(false\)\}/,
      desktop: /\.emoji-spelling-welcome-start \{ position: absolute; top: 63%; left: 38%; width: 24%; height: 16%;/,
      portrait: /\.emoji-spelling-welcome-start \{ top: 52%; left: 28%; width: 44%; height: 14%; \}/,
    },
    {
      name: 'Tic Tac Roll',
      asset: '/assets/games/tictacroll/tic-tac-roll-welcome-phone-bg.webp',
      files: ['games/tictacroll/TicTacRoll.tsx'],
      button: /aria-label="Play Now"[\s\S]*?setScreen\("setup"\)[\s\S]*?left: isPortraitPhone \? "23\.5%" : "37\.2%"/,
      desktop: /top: isPortraitPhone \? "53\.5%" : "66\.2%"[\s\S]*?width: isPortraitPhone \? "53%" : "25\.8%"/,
      portrait: /top: isPortraitPhone \? "53\.5%" : "66\.2%"[\s\S]*?height: isPortraitPhone \? "9%" : "13\.5%"/,
    },
    {
      name: 'Count and Add',
      asset: '/assets/games/count-and-add/count-and-add-welcome-phone-bg.webp',
      files: ['games/count-and-add/CountAndAdd.jsx'],
      button: /className="count-add-game__welcome-start"[^>]*onClick=/,
      desktop: /left:59%;top:62%;width:29%;height:20%/,
      portrait: /count-add-game--welcome \.count-add-game__welcome-start \{ left:14%; top:79%; width:72%; height:17%; \}/,
    },
    {
      name: 'Look and Say',
      asset: '/assets/games/look-and-say/look-and-say-welcome-phone-bg.webp',
      files: ['games/look-and-say/LookAndSay.jsx', 'games/look-and-say/LookAndSay.css'],
      button: /className="start-hotspot"[\s\S]*?onClick=\{startGame\}/,
      desktop: /\.look-and-say-game \.start-hotspot \{\s*position: absolute;\s*z-index: 5;\s*left: 50%;\s*bottom: clamp\(16px, 4vh, 40px\);/,
      portrait: /\.look-and-say-game \.start-hotspot \{ width: min\(72%, 280px\); \}/,
    },
    {
      name: 'Burger Run',
      asset: '/assets/games/burger-run/burger-run-welcome-phone-bg.webp',
      files: ['games/burger-run/BurgerRun.jsx'],
      button: /className="burger-run-start-hitbox"[^>]*onClick=/,
      desktop: /burger-run-start-hitbox\{position:absolute;z-index:1;left:50%;top:58\.5%;width:21%;height:11\.6%;/,
      portrait: /burger-run-start-hitbox\{left:50\.8%;top:54\.5%;width:37\.2%;height:6\.9%\}/,
    },
    {
      name: 'Colour Clash 2',
      asset: '/assets/games/colour-clash-2/colour-clash-2-welcome-phone-bg.webp',
      files: ['games/colour-clash-2/ColourClash2.jsx'],
      button: /className="welcome-start-hitbox"[^>]*onClick=/,
      desktop: /left:37%;top:78%;width:26%;height:16%/,
      portrait: /\.cc\[data-screen="welcome"\] \.welcome-start-hitbox\{left:20%;top:87%;width:60%;height:12%\}/,
    },
    {
      name: 'Connect 4',
      asset: '/assets/games/connect-4/connect-4-welcome-phone-bg.webp',
      files: ['games/connect-4/Connect4.jsx'],
      button: /className="c4-welcome-start"[^>]*onClick=/,
      desktop: /\.c4-welcome-start \{ position:absolute; left:61%; top:59%; z-index:2; width:29%; height:18%;/,
      portrait: /\.c4-root\[data-screen="welcome"\] \.c4-welcome-start \{ left:18%; top:33%; width:64%; height:14%; \}/,
    },
    {
      name: 'Snowy Slopes',
      asset: '/assets/games/snowy-slopes/snowy-slopes-welcome-phone-bg.webp',
      files: ['games/snowy-slopes/SnowySlopes.jsx', 'games/snowy-slopes/SnowySlopes.css'],
      button: /className="ss-btn-primary" onClick=\{goToModeScreen\}/,
    },
    {
      name: 'Sports Quiz',
      asset: '/assets/games/sports-quiz/sports-quiz-welcome-phone-bg.webp',
      files: ['games/emoji-sports-quiz/EmojiSportsQuiz.jsx', 'games/emoji-sports-quiz/EmojiSportsQuiz.css'],
      button: /className="sports-welcome-start" onClick=\{\(\) => setScreen\("modes"\)\}/,
    },
    {
      name: 'Phonics Adventure',
      asset: '/assets/games/phonics-adventure/phonics-adventure-welcome-phone-bg.webp',
      files: ['games/phonics-adventure/PhonicAdventure.jsx'],
      button: /className="primary-button" onClick=\{\(\) => setScreen\("menu"\)\}/,
    },
  ];

  const collectGameSources = directory => fs.readdirSync(path.join(root, directory), { withFileTypes: true })
    .flatMap(entry => {
      const relativePath = path.join(directory, entry.name);
      if (entry.isDirectory()) return collectGameSources(relativePath);
      return /\.(?:jsx|tsx|css)$/i.test(entry.name) ? [relativePath] : [];
    });
  const sourceFiles = [...collectGameSources('games'), 'app/globals.css'];
  const phoneWelcomeAssetPattern = /(['"`])([^'"`]*\/assets\/games\/[^'"`]*(?:welcome|splash)[^'"`]*(?:phone|mobile)[^'"`]*\.webp)\1/gi;
  const referencedPhoneWelcomeAssets = new Set(
    sourceFiles.flatMap(file => [...read(file).matchAll(phoneWelcomeAssetPattern)].map(([, , asset]) => asset)),
  );
  assert.deepEqual(
    [...referencedPhoneWelcomeAssets].sort(),
    audits.map(item => item.asset).sort(),
    'every in-use phone welcome background should have an audited start control',
  );

  for (const audit of audits) {
    const source = audit.files.map(read).join('\n');
    assert.ok(fs.existsSync(path.join(root, 'public', audit.asset.slice(1))), `${audit.name} background exists`);
    assert.ok(source.includes(audit.asset.slice(audit.asset.lastIndexOf('/') + 1)), `${audit.name} uses its phone background`);
    assert.match(source, audit.button, `${audit.name} welcome screen has a clickable start control`);
    if (audit.desktop) assert.match(source, audit.desktop, `${audit.name} desktop start mapping`);
    if (audit.portrait) assert.match(source, audit.portrait, `${audit.name} portrait start mapping`);
  }
});

test('Fry the Egg ESL prompts have emoji clues, missing-word answers, and normalized spelling checks', async () => {
  const { ESL_SENTENCES, normalizeEslAnswer } = await import('../games/fry-the-egg/esl-sentences.mjs');
  assert.ok(ESL_SENTENCES.length >= 10);
  for (const { before, after, answer, clue, clueLabel } of ESL_SENTENCES) {
    assert.ok(before.trim());
    assert.ok(after.trim());
    assert.match(answer, /^[A-Za-z]+$/);
    assert.ok(!`${before} ${after}`.toLowerCase().includes(answer.toLowerCase()));
    assert.match(clue, /\p{Extended_Pictographic}/u);
    assert.ok(clueLabel.trim());
  }
  assert.equal(normalizeEslAnswer('  TUESDAY!  '), 'tuesday');
  assert.equal(normalizeEslAnswer('Apple'), normalizeEslAnswer(' apple '));
});
