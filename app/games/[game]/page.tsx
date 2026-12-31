'use client';

import { lazy, Suspense, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { useGame } from '@/lib/gameState';
import { auth, isCreatorUser, loadUserState, onAuthStateChanged, saveStudentScore } from '@/lib/firebase';
import { syncCurrentPlayerToLeaderboard } from '@/features/leaderboard/api';
import { GAME_NAMES, GAME_ICONS } from '@/constants/index';
import { UNLOCKABLE_AVATARS } from '@/features/shop/catalog';
import { GAME_CATALOG } from '@/games/catalog.data';
import { GAME_COMPONENTS } from '@/games/catalog.components';
import { GameShell } from '@/engine';
import { TIC_TAC_ROLL_THEMES, type TicTacRollTheme } from '@/games/tictacroll/themes';
import { canAccessGame, COMING_SOON_GAME_IDS, CREATOR_ONLY_GAME_IDS, TEACHER_PRO_GAME_IDS } from '@/config/game-access';

const BurgerSprite = lazy(() => import('@/games/burger-run/BurgerSprite').then(module => ({ default: module.default })));
const Connect4HeaderActions = lazy(() => import('@/components/ui/controls/Connect4HeaderActions').then(module => ({ default: module.default })));

// ── Types ─────────────────────────────────────────────────────
type SantaHiddenTreasureLanguage = 'en' | 'th' | 'zh';
type ChristmasFeastLanguage = 'en' | 'th' | 'zh';

const SANTA_HIDDEN_TREASURE_NAV_COPY: Record<SantaHiddenTreasureLanguage, { language: string; newGame: string }> = {
  en: { language: 'Choose game language', newGame: 'New game' },
  th: { language: 'เลือกภาษาเกม', newGame: 'เกมใหม่' },
  zh: { language: '选择游戏语言', newGame: '新游戏' },
};

const CHRISTMAS_FEAST_NAV_COPY: Record<ChristmasFeastLanguage, { language: string }> = {
  en: { language: 'Choose translation language' },
  th: { language: 'เลือกภาษาคำแปล' },
  zh: { language: '选择翻译语言' },
};

interface GameResult {
  score: number;
  accuracy: number;
  gameId: string;
}

interface ColourClashHud {
  round: number;
  score: number;
  lives: number;
  totalLives: number;
  phase: 'showing' | 'input' | 'correct' | 'wrong' | 'idle' | 'gameover';
  sequenceLength: number;
  sequenceProgress: number;
}

interface AirPuckHud {
  mode: 'normal' | 'card';
  name: string;
  playerScore: number;
  aiScore: number;
  difficulty: 'easy' | 'medium' | 'hard';
  turn: string;
}

interface BlockFightHud {
  round: number;
  wins: [number, number];
}

interface LanguageTowerHud {
  round: number;
  rounds: number;
  playerOne: { name: string; score: number };
  playerTwo: { name: string; score: number };
  turn: string;
  againstAI: boolean;
}

interface TracingTrialsHud {
  screen: 'player' | 'menu' | 'game';
  character: string;
  mode: 'letters' | 'numbers' | 'mixed';
  totalStars: number;
  done: number;
  total: number;
  upper: boolean;
  sound: boolean;
  showGuide: boolean;
  canSwitchCase: boolean;
}

interface FryTheEggHud {
  screen: string;
  round: number;
  scores: [number, number];
  playerNames: [string, string];
  muted: boolean;
}

function getCatalogShellTheme(gameId: string) {
  const accent = GAME_CATALOG[gameId]?.barColor ?? '#64748b';
  return {
    nav: `color-mix(in srgb, ${accent} 42%, #101827)`,
    navRaised: `color-mix(in srgb, ${accent} 68%, #1d2a40)`,
    navText: '#f8fafc',
    navMuted: `color-mix(in srgb, ${accent} 30%, #cbd5e1)`,
    background: '#0b1628',
  };
}

const GAMES_WITH_WELCOME = new Set([
  'hararerun',
  'airpuck', 'animalAdventureRace', 'blockfight', 'christmasfeast', 'connect4', 'farmgame', 'findmyfood', 'flagmaster', 'emojimatch', 'emojicategories',
  'finnthefox', 'oceanquest', 'parachutedrop', 'weatherwizard',
  'phonicsadventure', 'riddlebombs', 'tictacroll', 'tornado', 'wordfusion', 'weatherwizard', 'victoryvet',
  'turbodash',
  'lookandsay',
  'snowyslopes',
  'numberclouds',
  'countadd',
  'moneyblocks',
  'emojisportsquiz',
  'nathansspacequiz',
  'generalknowledgequiz',
  'alphabethunt', 'buildtower', 'whatsmissing', 'angryverbs', 'miniracer', 'burgerrun',
  'colourclash2', 'zoogame',
  'tracingtrials',
  'frytheegg',
  'hiddentreasure',
  'santarun',
  'santashiddentreasure',
  'grinchgoldengift',
  'volcanoescape',
  'languagetower',
  'duelofthevoid',
  'spellcheckersofasgard',
]);
const RUN_GAME_REWARD_MILESTONES = [5, 10, 25, 50, 100];

// ── Page ──────────────────────────────────────────────────────
export default function GamePage() {
  const params  = useParams();
  const gameId  = (params?.game as string) ?? '';
  const isSantaHiddenTreasure = gameId === 'santashiddentreasure';
  const isChristmasFeast = gameId === 'christmasfeast';
  const { state, setState, updateGameStats, addXP } = useGame();

  const [santaLanguage, setSantaLanguage] = useState<SantaHiddenTreasureLanguage>('en');
  const [christmasFeastLanguage, setChristmasFeastLanguage] = useState<ChristmasFeastLanguage>('en');
  const [santaRunStartAtMenu, setSantaRunStartAtMenu] = useState(false);
  const [santaHiddenTreasureStartAtMenu, setSantaHiddenTreasureStartAtMenu] = useState(false);
  const [result, setResult]   = useState<GameResult | null>(null);
  const [gameSession, setGameSession] = useState(0);
  const [burgerRunStartAtMenu, setBurgerRunStartAtMenu] = useState(false);
  const [emojiSpellingStartAtMenu, setEmojiSpellingStartAtMenu] = useState(false);
  const [airPuckHud, setAirPuckHud] = useState<AirPuckHud | null>(null);
  const [blockFightHud, setBlockFightHud] = useState<BlockFightHud | null>(null);
  const [languageTowerHud, setLanguageTowerHud] = useState<LanguageTowerHud | null>(null);
  const [tracingTrialsHud, setTracingTrialsHud] = useState<TracingTrialsHud | null>(null);
  const [fryTheEggHud, setFryTheEggHud] = useState<FryTheEggHud | null>(null);
  // Connect 4 hands its in-match HUD (player badges + reset/home) up here so
  // it can render inside the GameShell navbar instead of the play area.
  const [c4Hud, setC4Hud] = useState<any>(null);
  const [readingRescueHud, setReadingRescueHud] = useState<any>(null);
  const [riddleBombsHud, setRiddleBombsHud] = useState<any>(null);
  const [ticTheme, setTicTheme] = useState<TicTacRollTheme>(TIC_TAC_ROLL_THEMES[0]);
  const [flagDarkMode, setFlagDarkMode] = useState(false);
  const [zooTheme, setZooTheme] = useState('savanna');
   const isAlphabetHunt = gameId === 'alphabethunt';
   const [alphabetTheme, setAlphabetTheme] = useState('classroom');
  const [wordFusionTheme, setWordFusionTheme] = useState('ocean');
  const [showRouteWelcome, setShowRouteWelcome] = useState(!GAMES_WITH_WELCOME.has(gameId));
  const [clientReady, setClientReady] = useState(false);
  const [accessReady, setAccessReady] = useState(false);
  const [canPlay, setCanPlay] = useState(false);
  const [routeError, setRouteError] = useState<string | null>(null);
  const [isCreator, setIsCreator] = useState(false);
  const [hasTeacherPro, setHasTeacherPro] = useState(false);
  const [countAddHud, setCountAddHud] = useState<any>(null);
  const [emojiSportsHud, setEmojiSportsHud] = useState<any>(null);
  const [weatherWizardHud, setWeatherWizardHud] = useState<any>(null);
  const [numberCloudsHud, setNumberCloudsHud] = useState<any>(null);
  const [snowySlopesHud, setSnowySlopesHud] = useState<any>(null);
  const [animalClassHud, setAnimalClassHud] = useState<any>(null);
  const [whatsMissingHud, setWhatsMissingHud] = useState<any>(null);
  const [whatsMissingTheme, setWhatsMissingTheme] = useState('green');
  const [moneyBlocksTheme, setMoneyBlocksTheme] = useState('black');
  const [findMyFoodTheme, setFindMyFoodTheme] = useState('forest');
  const [mathRacingHud, setMathRacingHud] = useState<any>(null);
  const [colourClashHud, setColourClashHud] = useState<ColourClashHud | null>(null);
  const [sentenceBuilderHud, setSentenceBuilderHud] = useState<{ level: number; score: number }>({ level: 1, score: 0 });
  const santaNavbarCopy = SANTA_HIDDEN_TREASURE_NAV_COPY[santaLanguage];
  const christmasFeastNavbarCopy = CHRISTMAS_FEAST_NAV_COPY[christmasFeastLanguage];

  useEffect(() => {
    const assets: Record<string, string[]> = {
      alphabethunt: ['/assets/games/alphabet-hunt/alphabet-hunt-general-phone-bg.webp'],
      emojispelling: [
        '/assets/games/emoji-spelling-game/emoji-spelling-welcome-bg.webp',
        '/assets/games/emoji-spelling-game/emoji-spelling-welcome-bg-phone.webp',
        '/assets/games/emoji-spelling-game/emoji-spelling-main-menu-bg.webp',
        '/assets/games/emoji-spelling-game/emoji-spelling-main-menu-phone-bg.webp',
        '/assets/games/emoji-spelling-game/emoji-spelling-general-bg.webp',
        '/assets/games/emoji-spelling-game/emoji-spelling-general-bg-phone.webp',
      ],
      burgerrun: [
        '/assets/games/burger-run/burger-run-welcome-bg.webp',
        '/assets/games/burger-run/burger-run-welcome-phone-bg.webp',
        '/assets/games/burger-run/burger-run-victory-bg.webp',
        '/assets/games/burger-run/burger-run-general-bg.webp',
        '/assets/games/burger-run/burger-run-game-bg-p1.webp',
        '/assets/games/burger-run/burger-run-game-2p-bg.webp',
        '/assets/games/burger-run/burger-run-game-phone-bg.webp',
        '/assets/games/burger-run/burger-run-game-bg-phone.webp',
      ],
      buildtower: ['/assets/games/build-the-tower/build-the-tower-welcome-screen.webp', '/assets/games/build-the-tower/build-the-tower-floating-islands-bg.webp', '/assets/games/build-the-tower/build-the-tower-jungle-bg.webp', '/assets/games/build-the-tower/build-the-tower-game-bg.webp'],
      connect4: ['/assets/games/connect-4/connect-4-welcome.webp', '/assets/games/connect-4/connect-4-welcome-phone-bg.webp', '/assets/games/connect-4/connect-4-general-phone-bg.webp', '/assets/games/connect-4/connect-4-main-menu.webp', '/assets/games/connect-4/connect-4-user-input.webp', '/assets/games/connect-4/connect-4-game-screen.webp'],
      soccershootout: [
        '/assets/games/soccer-shootout/splash-desktop.webp',
        '/assets/games/soccer-shootout/splash-phone.webp',
        '/assets/games/soccer-shootout/overhead-background.webp',
        '/assets/games/soccer-shootout/stadium-background-phone.webp',
      ],
      colourclash: ['/assets/games/colour-clash/colour-tunes-welcome-bg.webp', '/assets/games/colour-clash/colour-tunes-general-bg.webp'],
      colourclash2: ['/assets/games/colour-clash-2/colour-clash-2-welcome-bg.webp', '/assets/games/colour-clash-2/colour-clash-2-welcome-phone-bg.webp', '/assets/games/colour-clash-2/colour-clash-2-general-phone-bg.webp', '/assets/games/colour-clash-2/colour-clash-2-main-menu-bg.webp', '/assets/games/colour-clash-2/colour-clash-2-user-input-bg.webp', '/assets/games/colour-clash-2/colour-clash-2-game-screen-bg.webp'],
      emojisportsquiz: ['/assets/games/sports-quiz/sports-quiz-welcome-bg.webp', '/assets/games/sports-quiz/sports-quiz-welcome-phone-bg.webp', '/assets/games/sports-quiz/vocab-game-bg.webp', '/assets/games/sports-quiz/spelling-game-bg.webp', '/assets/games/sports-quiz/sentence-game-bg.webp'],
      familyquest: ['/assets/games/family-quest/family-quest-general-phone-bg.webp'],
      findmyfood: ['/assets/games/find-my-food/find-my-food-welcome-phone-bg.webp', '/assets/games/find-my-food/find-my-food-general-phone-bg.webp'],
      numberclouds: ['/assets/games/number-clouds/number-clouds-welcome-bg.webp', '/assets/games/number-clouds/number-clouds-welcome-phone-bg.webp', '/assets/games/number-clouds/number-clouds-general-bg.webp', '/assets/games/number-clouds/number-clouds-general-phone-bg.webp'],
      phonicsadventure: ['/assets/games/phonics-adventure/phonics-adventure-welcome-phone-bg.webp', '/assets/games/phonics-adventure/phonics-adventure-general-phone-bg.webp'],
      phonicsworld: ['/assets/games/phonics-world/phonics-world-welcome-bg.webp'],
      tictacroll: ['/assets/games/tictacroll/tic-tac-roll-welcome-page-bg.webp', '/assets/games/tictacroll/tic-tac-roll-user-input-screen-bg.webp', '/assets/games/tictacroll/tic-tac-roll-welcome-bg.webp', '/assets/games/tictacroll/tic-tac-roll-general-phone-bg.webp', '/assets/games/tictacroll/tic-tac-roll-welcome-phone-bg.webp'],
      weatherwizard: ['/assets/games/weather-wizard/weather-wizards-welcome-bg.webp', '/assets/games/weather-wizard/weather-wizards-welcome-phone-bg.webp', '/assets/games/weather-wizard/weather-wizards-general-phone-bg.webp', '/assets/games/weather-wizard/weather-wizards-classroom-bg.webp', '/assets/games/weather-wizard/weather-wizards-summer-bg.webp', '/assets/games/weather-wizard/weather-wizards-spring-bg.webp', '/assets/games/weather-wizard/weather-wizards-astronomy-tower-bg.webp', '/assets/games/weather-wizard/weather-wizards-autumn-bg.webp', '/assets/games/weather-wizard/weather-wizards-winter-bg.webp', '/assets/games/weather-wizard/weather-wizards-courtyard-bg.webp'],
      zoogame: ['/assets/games/zoo-game/zoo-game-welcome-bg.webp', '/assets/games/zoo-game/zoo-game-welcome-phone-bg.webp', '/assets/games/zoo-game/zoo-game-menu-bg.webp', '/assets/games/zoo-game/zoo-game-game-bg.webp', '/assets/games/zoo-game/zoo-game-user-input-bg.webp'],
      snowyslopes: ['/assets/games/snowy-slopes/snowy-slopes-welcome-bg.webp', '/assets/games/snowy-slopes/snowy-slopes-welcome-phone-bg.webp', '/assets/games/snowy-slopes/snowy-slopes-game-screen-bg.webp', '/assets/games/snowy-slopes/snowy-slopes-game-screen-phone-bg.webp'],
      santarun: ['/assets/games/santa-run/santa-run-splash-desktop.webp?v=9', '/assets/games/santa-run/santa-run-splash-phone.webp?v=9'],
      grinchgoldengift: ['/assets/covers/grinch-golden-gift-cover.webp'],
    };
    const isPortraitPhone = gameId === 'santarun'
      && window.matchMedia('(max-width: 700px) and (orientation: portrait)').matches;
    const src = assets[gameId]?.[isPortraitPhone ? 1 : 0];
    if (!src) return undefined;
    const image = new Image();
    image.decoding = 'async';
    image.src = src;
    image.decode().catch(() => {});
    return () => {
      image.onload = null;
      image.onerror = null;
      image.removeAttribute('src');
    };
  }, [gameId]);

  useEffect(() => {
    setShowRouteWelcome(!GAMES_WITH_WELCOME.has(gameId));
    setSantaRunStartAtMenu(false);
    setSantaHiddenTreasureStartAtMenu(false);
    setRouteError(null);
  }, [gameId]);

  useEffect(() => {
    setClientReady(true);
  }, []);

  useEffect(() => {
    const handleChunkError = () => {
      setRouteError('The game bundle was stale. Clearing the cached build and reloading…');
      if (typeof window !== 'undefined') {
        window.sessionStorage.setItem('stale-game-bundle', 'true');
      }
    };

    window.addEventListener('error', handleChunkError);
    return () => window.removeEventListener('error', handleChunkError);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const staleFlag = window.sessionStorage.getItem('stale-game-bundle');
    if (staleFlag === 'true') {
      window.sessionStorage.removeItem('stale-game-bundle');
      setTimeout(() => {
        window.location.reload();
      }, 250);
    }
  }, []);

  useEffect(() => onAuthStateChanged(user => {
    const creator = isCreatorUser(user);
    setIsCreator(creator);
    if (!user) {
      setHasTeacherPro(false);
      setCanPlay(false);
      setAccessReady(true);
      return;
    }
    void loadUserState(user.uid).then(profile => {
      const teacherPro = Boolean(profile?.teacherPro);
      setHasTeacherPro(teacherPro);
      setCanPlay(
        (creator || canAccessGame(gameId))
        && (!TEACHER_PRO_GAME_IDS.has(gameId) || creator || teacherPro)
        && (!CREATOR_ONLY_GAME_IDS.has(gameId) || creator),
      );
      setAccessReady(true);
    });
  }), [gameId]);

  useEffect(() => {
    if (gameId !== 'countadd') return undefined;
    const handleHud = (event: Event) => setCountAddHud((event as CustomEvent).detail);
    window.addEventListener('count-add:hud', handleHud);
    return () => window.removeEventListener('count-add:hud', handleHud);
  }, [gameId]);

  useEffect(() => {
    if (gameId !== 'sentencebuilder' && gameId !== 'sentence-builder') return undefined;
    const handleHud = (event: Event) => setSentenceBuilderHud((event as CustomEvent).detail);
    window.addEventListener('sentence-builder:hud', handleHud);
    return () => window.removeEventListener('sentence-builder:hud', handleHud);
  }, [gameId]);

  const gameName  = GAME_NAMES[gameId] ?? 'Game';
  const gameIcon  = gameId === 'burgerrun'
    ? (
        <Suspense fallback={<span aria-hidden="true">🍔</span>}>
          <BurgerSprite bun="#e8a24a" size={48} />
        </Suspense>
      )
    : gameId === 'fruitwordhunt' ? '' : GAME_ICONS[gameId] ?? '🎮';
  const GameComp  = GAME_COMPONENTS[gameId];
  const isKnowItAll = gameId === 'knowitall';
  const isEmojiSpelling = gameId === 'emojispelling';
  const profileName = auth?.currentUser
    ? (state.name.trim() && state.name !== 'Explorer' ? state.name.trim() : auth.currentUser.displayName?.trim() ?? '')
    : '';
  const isAirPuck = gameId === 'airpuck';
  const isTracingTrials = gameId === 'tracingtrials';
  const isFryTheEgg = gameId === 'frytheegg';
  const isBlockFight = gameId === 'blockfight';
  const isConnect4 = gameId === 'connect4';
  const isReadingRescue = gameId === 'finnthefox';
  const isTicTacRoll = gameId === 'tictacroll';
  const isFlagmaster = gameId === 'flagmaster';
  const isZooGame = gameId === 'zoogame';
  const isFruitWordHunt = gameId === 'fruitwordhunt';
  const isWordFusion = gameId === 'wordfusion';
  const isWeatherWizard = gameId === 'weatherwizard';
  const isVocabValley = gameId === 'vocabvalley';
  const isCountAdd = gameId === 'countadd';
  const isEmojiSports = gameId === 'emojisportsquiz';
  const isNumberClouds = gameId === 'numberclouds';
  const isSnowySlopes = gameId === 'snowyslopes';
  const isAnimalClass = gameId === 'animalclass';
  const isFindMyFood = gameId === 'findmyfood';
  const isEmojiMatch = gameId === 'emojimatch';
  const isWhatsMissing = gameId === 'whatsmissing';
  const isMissingFruit = gameId === 'missingfruit';
  const isSentenceBuilder = gameId === 'sentencebuilder' || gameId === 'sentence-builder';
  const isMoneyBlocks = gameId === 'moneyblocks';
  const isMathRacing = gameId === 'mathracing';
  const isColourClash = gameId === 'colourclash';
  const findMyFoodShellTheme = {
    forest: { nav: '#123B25', navRaised: '#39D353', navText: '#F4FFE9', navMuted: '#8BEA24', background: '#063B2A' },
    safari: { nav: '#4A2C18', navRaised: '#F4A62A', navText: '#FFF6D6', navMuted: '#E6C35A', background: '#8B5A2B' },
    ocean: { nav: '#063B5B', navRaised: '#18BFE8', navText: '#E8FFFF', navMuted: '#35E0D0', background: '#075985' },
    arctic: { nav: '#193B5A', navRaised: '#63D8FF', navText: '#F4FCFF', navMuted: '#A9E8FF', background: '#326B91' },
    dino: { nav: '#21451D', navRaised: '#58C93C', navText: '#F4FFE9', navMuted: '#9BE33F', background: '#174B35' },
  }[findMyFoodTheme] ?? { nav: '#4A2C18', navRaised: '#F4A62A', navText: '#FFF6D6', navMuted: '#E6C35A', background: '#8B5A2B' };
  const moneyBlocksShellTheme = {
    black: { nav: '#080809', navRaised: '#202127', navText: '#f0ece2', navMuted: '#aaa49b', background: '#080809' },
    gold: { nav: '#171109', navRaised: '#3a2912', navText: '#fff7df', navMuted: '#dfc681', background: '#171109' },
    white: { nav: '#f5f3ee', navRaised: '#ffffff', navText: '#1c1a17', navMuted: '#6b6560', background: '#f5f3ee' },
  }[moneyBlocksTheme] ?? { nav: '#080809', navRaised: '#202127', navText: '#f0ece2', navMuted: '#aaa49b', background: '#080809' };
  const isPlantVegetableQuiz = gameId === 'plantvegetablequiz';
  const zooShellTheme = {
    savanna: { nav: '#4a3728', navRaised: '#b8863a', navText: '#fff8e7', navMuted: '#fce9c8', background: '#d9c9a8' },
    ocean: { nav: '#16445a', navRaised: '#2f8da3', navText: '#effcff', navMuted: '#bde8ec', background: '#8ed1d5' },
    jungle: { nav: '#183d2c', navRaised: '#3c8150', navText: '#f2ffe9', navMuted: '#c9e6af', background: '#9fc27b' },
  }[zooTheme] ?? { nav: '#4a3728', navRaised: '#b8863a', navText: '#fff8e7', navMuted: '#fce9c8', background: '#d9c9a8' };
  const whatsMissingShellTheme = {
    green: { nav: '#31532b', navRaised: '#8fd14f', navText: '#fff', navMuted: '#d7efbf', background: '#8fd14f' },
    blue: { nav: '#15506d', navRaised: '#4fc3f7', navText: '#fff', navMuted: '#d4f1ff', background: '#4fc3f7' },
    red: { nav: '#792b2b', navRaised: '#ef5350', navText: '#fff', navMuted: '#ffdddd', background: '#ef5350' },
    yellow: { nav: '#765b13', navRaised: '#ffd54f', navText: '#fff', navMuted: '#fff5cc', background: '#ffd54f' },
    white: { nav: '#454545', navRaised: '#f0f0f0', navText: '#fff', navMuted: '#e5e5e5', background: '#f0f0f0' },
    black: { nav: '#111', navRaised: '#3a3a3a', navText: '#fff', navMuted: '#bbb', background: '#1a1a1a' },
  }[whatsMissingTheme] ?? { nav: '#31532b', navRaised: '#8fd14f', navText: '#fff', navMuted: '#d7efbf', background: '#8fd14f' };
  const shellThemeVars = isTicTacRoll
    ? { nav: ticTheme.surface, navRaised: ticTheme.bg, navText: ticTheme.text, navMuted: ticTheme.muted, background: ticTheme.bg }
    : isAlphabetHunt
      ? { nav: alphabetTheme === 'ocean' ? '#087f8c' : alphabetTheme === 'arcade' ? '#352354' : '#1b1b1f', navRaised: alphabetTheme === 'ocean' ? '#e5a83b' : alphabetTheme === 'arcade' ? '#ff71ce' : '#c98a2c', navText: '#fffaf0', navMuted: '#eee8da', background: alphabetTheme === 'ocean' ? '#dff4f2' : alphabetTheme === 'arcade' ? '#24183d' : '#eee8da' }
      : isWordFusion
        ? { nav: wordFusionTheme === 'forest' ? '#214c3c' : wordFusionTheme === 'sunset' ? '#7b3f2e' : '#245b6c', navRaised: wordFusionTheme === 'forest' ? '#75b798' : wordFusionTheme === 'sunset' ? '#e29b52' : '#8ed1d5', navText: '#fffaf0', navMuted: '#d6eeee', background: wordFusionTheme === 'forest' ? '#dcefe2' : wordFusionTheme === 'sunset' ? '#f4d4b5' : '#d9eef0' }
        : isZooGame
          ? zooShellTheme
          : isWhatsMissing
            ? whatsMissingShellTheme
            : isFruitWordHunt
              ? { nav: '#a5662a', navRaised: '#f7b05e', navText: '#fffbee', navMuted: '#fff0cf', background: '#ffe0b5' }
              : isFlagmaster
                ? { nav: flagDarkMode ? '#05070d' : '#0b1628', navRaised: flagDarkMode ? '#121a2c' : '#1a3358', navText: flagDarkMode ? '#d4daf0' : '#f9f3e3', navMuted: flagDarkMode ? '#aebbd2' : '#f0e6c8', background: flagDarkMode ? '#05070d' : '#f9f3e3' }
                : isFindMyFood || isEmojiMatch
                  ? findMyFoodShellTheme
                  : isMoneyBlocks
                    ? moneyBlocksShellTheme
                    : isFryTheEgg
                      ? { nav: '#344c3b', navRaised: '#405945', navText: '#fffaf0', navMuted: '#d9e3cf', background: '#f5ebdd' }
                    : getCatalogShellTheme(gameId);

  // ── onComplete: called by React game components ──
  function handleComplete(score: number, accuracy: number) {
    const acc  = Math.min(100, Math.max(0, accuracy));
    const scr  = score;
    const prev = state.games[gameId] ?? { highScore: 0, completions: 0, lastAccuracy: 0, totalQuestions: 100 };

    const updatedRecord = {
      ...prev,
      highScore:    Math.max(prev.highScore, scr),
      completions:  prev.completions + 1,
      lastAccuracy: acc,
    };
    const updatedGames = { ...state.games, [gameId]: updatedRecord };
    const unlockedAvatars = new Set(state.unlockedAvatars);
    const newlyUnlockedAvatars = UNLOCKABLE_AVATARS.filter(avatar => {
      if (avatar.unlock.gameId !== gameId || updatedRecord.completions < avatar.unlock.completions) return false;
      if (unlockedAvatars.has(avatar.id)) return false;
      unlockedAvatars.add(avatar.id);
      return true;
    });

    updateGameStats(gameId, updatedRecord);
    addXP(Math.round(acc / 2));
    setState({
      lastGame: gameId,
      coins: state.coins + Math.round(acc / 10),
      unlockedAvatars: [...unlockedAvatars],
    });
    syncCurrentPlayerToLeaderboard();

    const currentUser = auth?.currentUser;
    if (currentUser && state.classId) {
      saveStudentScore(currentUser.uid, state.classId, state.name, updatedGames).catch(() => {});
    }
    const milestoneRewardGame = gameId === 'hararerun' || gameId === 'santarun';
    const showResultToast = !milestoneRewardGame
      || updatedRecord.completions === 1
      || RUN_GAME_REWARD_MILESTONES.includes(updatedRecord.completions);
    if (showResultToast) {
      window.dispatchEvent(new CustomEvent('esl-game-reward', {
        detail: {
          id: `${gameId}-${Date.now()}`,
          icon: newlyUnlockedAvatars[0]?.icon || '🏆',
          title: newlyUnlockedAvatars.length
            ? `${newlyUnlockedAvatars.map(avatar => avatar.name).join(', ')} unlocked`
            : `${gameName} complete`,
          description: `+${Math.round(acc / 2)} XP  •  +${Math.round(acc / 10)} coins  •  ${scr} points`,
          color: 'var(--gold)',
        },
      }));
    }
  }

  function handleContinue() {
    setResult(null);
    setBurgerRunStartAtMenu(false);
    setSantaRunStartAtMenu(false);
    setSantaHiddenTreasureStartAtMenu(false);
    setC4Hud(null);
    setAirPuckHud(null);
    setBlockFightHud(null);
    setTracingTrialsHud(null);
    setFryTheEggHud(null);
    setGameSession(session => session + 1);
  }

  function handleMainMenu() {
    setResult(null);
    setC4Hud(null);
    if (gameId === 'alphabethunt') {
      setShowRouteWelcome(false);
      window.dispatchEvent(new Event('alphabet-hunt:main-menu'));
    } else if (gameId === 'spellcheckersofasgard') {
      setShowRouteWelcome(false);
      window.dispatchEvent(new Event('spellcheckersofasgard:main-menu'));
    } else if (gameId === 'soccershootout') {
      window.dispatchEvent(new Event('soccer-shootout:main-menu'));
    } else if (gameId === 'tracingtrials') {
      window.dispatchEvent(new Event('tracing-trials:main-menu'));
    } else if (gameId === 'frytheegg') {
      window.dispatchEvent(new Event('fry-the-egg:main-menu'));
    } else if (isAirPuck) {
      setAirPuckHud(null);
      window.dispatchEvent(new Event('air-puck:main-menu'));
    } else if (isBlockFight) {
      setBlockFightHud(null);
      window.dispatchEvent(new Event('block-fight:main-menu'));
    } else if (gameId === 'connect4') {
      setShowRouteWelcome(false);
      window.dispatchEvent(new Event('connect4:main-menu'));
    } else if (isColourClash) {
      setColourClashHud(null);
      if (showRouteWelcome) setShowRouteWelcome(false);
      else window.dispatchEvent(new Event('colour-clash:main-menu'));
    } else if (gameId === 'lookandsay') {
      window.dispatchEvent(new Event('look-and-say:main-menu'));
    } else if (gameId === 'bowlingbattle') {
      window.dispatchEvent(new Event('bowling-battle:main-menu'));
    } else if (gameId === 'generalknowledgequiz') {
      setShowRouteWelcome(false);
      window.dispatchEvent(new Event('general-knowledge-quiz:main-menu'));
    } else if (isWhatsMissing) {
      window.dispatchEvent(new Event('whats-missing:main-menu'));
    } else if (isMissingFruit) {
      window.dispatchEvent(new Event('missing-fruit:main-menu'));
      setShowRouteWelcome(false);
    } else if (gameId === 'buildtower') {
      window.dispatchEvent(new Event('build-tower:main-menu'));
    } else if (gameId === 'languagetower') {
      setLanguageTowerHud(null);
      window.dispatchEvent(new Event('languagetower:main-menu'));
    } else if (gameId === 'duelofthevoid') {
      setShowRouteWelcome(false);
      window.dispatchEvent(new Event('duel-of-the-void:main-menu'));
    } else if (isFindMyFood || isEmojiMatch) {
      window.dispatchEvent(new Event('find-my-food:main-menu'));
    } else if (isEmojiSports) {
      setShowRouteWelcome(false);
      window.dispatchEvent(new Event('emoji-sports:main-menu'));
    } else if (isFlagmaster) {
      setShowRouteWelcome(false);
      window.dispatchEvent(new Event('flagmaster:main-menu'));
    } else if (gameId === 'warriors') {
      setShowRouteWelcome(false);
      window.dispatchEvent(new Event('grammar-gym:main-menu'));
    } else if (isAnimalClass) {
      setAnimalClassHud(null);
      setShowRouteWelcome(false);
      setGameSession(session => session + 1);
    } else if (isZooGame) {
      setShowRouteWelcome(false);
      window.dispatchEvent(new Event('zoo-game:main-menu'));
    } else if (isWeatherWizard || isNumberClouds) {
      setShowRouteWelcome(false);
      if (isWeatherWizard) {
        setWeatherWizardHud(null);
        window.dispatchEvent(new Event('weather-wizard:main-menu'));
      }
      else setGameSession(session => session + 1);
    } else if (gameId === 'snowyslopes' || gameId === 'countadd') {
      setShowRouteWelcome(false);
      window.dispatchEvent(new Event(`${gameId === 'snowyslopes' ? 'snowy-slopes' : 'count-add'}:main-menu`));
    } else if (isTicTacRoll) {
      setShowRouteWelcome(false);
      window.dispatchEvent(new Event('tictacroll:main-menu'));
    } else if (gameId === 'finnthefox') {
      setShowRouteWelcome(false);
      window.dispatchEvent(new Event('reading-rescue:main-menu'));
    } else if (gameId === 'riddlebombs') {
      setRiddleBombsHud(null);
      setShowRouteWelcome(false);
      window.dispatchEvent(new Event('riddle-bombs:main-menu'));
    } else if (gameId === 'phonicsadventure') {
      setShowRouteWelcome(false);
      window.dispatchEvent(new Event('phonics-adventure:main-menu'));
    } else if (gameId === 'phonicsworld') {
      setShowRouteWelcome(false);
      window.dispatchEvent(new Event('phonics-world:main-menu'));
    } else if (gameId === 'burgerrun') {
      setShowRouteWelcome(false);
      setBurgerRunStartAtMenu(true);
      setGameSession(session => session + 1);
    } else if (gameId === 'emojispelling') {
      setShowRouteWelcome(false);
      setEmojiSpellingStartAtMenu(true);
      window.dispatchEvent(new Event('emoji-spelling:main-menu'));
    } else if (gameId === 'santarun') {
      setShowRouteWelcome(false);
      if (showRouteWelcome) {
        setSantaRunStartAtMenu(true);
        setGameSession(session => session + 1);
      } else {
        window.dispatchEvent(new Event('santa-run:main-menu'));
      }
    } else if (gameId === 'santashiddentreasure') {
      setShowRouteWelcome(false);
      setSantaHiddenTreasureStartAtMenu(true);
      setGameSession(session => session + 1);
    } else if (gameId === 'grinchgoldengift' || gameId === 'christmasfeast') {
      setShowRouteWelcome(false);
      setGameSession(session => session + 1);
    } else {
      setShowRouteWelcome(true);
      setGameSession(session => session + 1);
    }
  }

  const requiresAccessCheck = TEACHER_PRO_GAME_IDS.has(gameId)
    || CREATOR_ONLY_GAME_IDS.has(gameId)
    || COMING_SOON_GAME_IDS.has(gameId);

  if (!accessReady && requiresAccessCheck) {
    return (
      <section className="route-game-welcome" aria-busy="true" role="status">
        <div className="route-game-welcome-card">
          <div className="route-game-welcome-icon" aria-hidden="true">{gameIcon}</div>
          <h1>{gameName}</h1>
          <p>Checking game access…</p>
        </div>
      </section>
    );
  }

  if (TEACHER_PRO_GAME_IDS.has(gameId) && !isCreator && !hasTeacherPro) {
    return (
      <div className="route-game-welcome">
        <div className="route-game-welcome-card">
          <div className="route-game-welcome-icon" aria-hidden="true">🔒</div>
          <p className="route-game-welcome-kicker">Teacher Pro game</p>
          <h1>{gameName}</h1>
          <p>This game is available to Teacher Pro accounts and creators.</p>
          <Link href="/subscription" className="pill-btn" style={{ textDecoration: 'none' }}>View Teacher Pro</Link>
        </div>
      </div>
    );
  }

  if (CREATOR_ONLY_GAME_IDS.has(gameId) && !isCreator) {
    return (
      <div className="route-game-welcome">
        <div className="route-game-welcome-card">
          <div className="route-game-welcome-icon" aria-hidden="true">🔒</div>
          <p className="route-game-welcome-kicker">Creator access</p>
          <h1>{gameName}</h1>
          <p>This game is temporarily available to the creator while it is being improved.</p>
          <Link href="/games" className="pill-btn" style={{ textDecoration: 'none' }}>← Back to Games</Link>
        </div>
      </div>
    );
  }

  if (COMING_SOON_GAME_IDS.has(gameId) && !isCreator) {
    return (
      <div className="route-game-welcome">
        <div className="route-game-welcome-card">
          <div className="route-game-welcome-icon" aria-hidden="true">🚧</div>
          <p className="route-game-welcome-kicker">Coming soon</p>
          <h1>{gameName}</h1>
          <p>This game is still being finished. Check back when it is published.</p>
          <Link href="/games" className="pill-btn" style={{ textDecoration: 'none' }}>← Back to Games</Link>
        </div>
      </div>
    );
  }

  if (!GameComp) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100vh', gap: 16, color: 'var(--text)' }}>
        <div style={{ fontSize: '3rem' }}>🎮</div>
        <h1 style={{ fontFamily: 'var(--font-display, Syne)', fontWeight: 800, fontSize: '1.4rem' }}>Game not found</h1>
        <p style={{ color: 'var(--muted)' }}>"{gameId}" doesn't match any game in the library.</p>
        <Link href="/hub" className="pill-btn" style={{ textDecoration: 'none' }}>← Back to Hub</Link>
      </div>
    );
  }

  if (routeError) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', padding: 24 }}>
        <div style={{ maxWidth: 520, width: '100%', padding: 28, borderRadius: 20, border: '1px solid var(--border-bright)', background: 'var(--surface-strong)', textAlign: 'center' }}>
          <div style={{ fontSize: '2.5rem', marginBottom: 12 }}>🔄</div>
          <h1 style={{ margin: '0 0 10px', fontSize: '1.7rem', fontFamily: 'var(--font-display, Syne)' }}>Refreshing the game</h1>
          <p style={{ margin: 0, color: 'var(--muted)', lineHeight: 1.6 }}>{routeError}</p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ position: 'relative', width: '100%', minHeight: '100vh', background: 'transparent', overflow: 'visible' }}>
      <GameShell
        gameId={gameId}
        title={gameName}
        icon={gameIcon}
        sessionKey={gameSession}
        completion={result}
        onContinue={handleContinue}
        onRestart={handleContinue}
        onMainMenu={handleMainMenu}
        mainMenuInDropdownOnly={gameId === 'soccershootout'}
        hideMainMenuButton={gameId === 'dragonslingshot'}
        hidePauseControl={isFlagmaster || (isAirPuck && airPuckHud?.mode === 'card')}
        hideSoundControl={isTracingTrials || isFryTheEgg}
        hideExitControl={false}
        controls={null}
        themeVars={shellThemeVars}
        themeOptions={isTicTacRoll ? TIC_TAC_ROLL_THEMES.map(theme => ({ id: theme.id, name: theme.name })) : isAlphabetHunt ? [{ id: 'classroom', name: 'Classroom' }, { id: 'ocean', name: 'Ocean' }, { id: 'arcade', name: 'Arcade' }] : isWordFusion ? [{ id: 'ocean', name: 'Ocean' }, { id: 'forest', name: 'Forest' }, { id: 'sunset', name: 'Sunset' }] : isZooGame ? [{ id: 'savanna', name: 'Savanna' }, { id: 'ocean', name: 'Ocean' }, { id: 'jungle', name: 'Jungle' }] : isWhatsMissing ? [{ id: 'green', name: 'Green' }, { id: 'blue', name: 'Blue' }, { id: 'red', name: 'Red' }, { id: 'yellow', name: 'Yellow' }, { id: 'white', name: 'White' }, { id: 'black', name: 'Black' }] : isMoneyBlocks ? [{ id: 'black', name: 'Black' }, { id: 'gold', name: 'Gold' }, { id: 'white', name: 'White' }] : (isFindMyFood || isEmojiMatch) ? [{ id: 'forest', name: 'Enchanted Forest' }, { id: 'safari', name: 'African Safari' }, { id: 'ocean', name: 'Ocean Adventure' }, { id: 'arctic', name: 'Arctic Expedition' }, { id: 'dino', name: 'Dinosaur Island' }] : undefined}
        themeValue={isTicTacRoll ? ticTheme.id : isAlphabetHunt ? alphabetTheme : isWordFusion ? wordFusionTheme : isZooGame ? zooTheme : isWhatsMissing ? whatsMissingTheme : isMoneyBlocks ? moneyBlocksTheme : isFindMyFood || isEmojiMatch ? findMyFoodTheme : undefined}
        onThemeChange={isTicTacRoll ? themeId => setTicTheme(TIC_TAC_ROLL_THEMES.find(theme => theme.id === themeId) ?? TIC_TAC_ROLL_THEMES[0]) : isAlphabetHunt ? setAlphabetTheme : isWordFusion ? setWordFusionTheme : isZooGame ? setZooTheme : isWhatsMissing ? setWhatsMissingTheme : isMoneyBlocks ? setMoneyBlocksTheme : isFindMyFood || isEmojiMatch ? setFindMyFoodTheme : undefined}
        headerExtra={
          <>
            {isSantaHiddenTreasure && (
              <span className="game-shell-topbar-stats sht-navbar-controls">
                <span className="sht-navbar-controls-inner">
                <label className="game-shell-header-action sht-navbar-language" title={santaNavbarCopy.language}>
                  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="10" />
                    <path d="M2 12h20M12 2a15.3 15.3 0 0 1 0 20M12 2a15.3 15.3 0 0 0 0 20" />
                  </svg>
                  <select
                    value={santaLanguage}
                    onChange={event => {
                      const language = event.target.value;
                      if (language === 'en' || language === 'th' || language === 'zh') setSantaLanguage(language);
                    }}
                    aria-label={santaNavbarCopy.language}
                    title={santaNavbarCopy.language}
                  >
                    <option value="en">English</option>
                    <option value="th">ภาษาไทย</option>
                    <option value="zh">简体中文</option>
                  </select>
                </label>
                {!showRouteWelcome && (
                  <button
                    type="button"
                    className="game-shell-header-action sht-navbar-icon-action"
                    onClick={() => window.dispatchEvent(new Event('santa-hidden-treasure:new-game'))}
                    aria-label={santaNavbarCopy.newGame}
                    title={santaNavbarCopy.newGame}
                  >
                    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M20 11a8.1 8.1 0 0 0-14.9-4L3 10" />
                      <path d="M3 4v6h6" />
                      <path d="M4 13a8.1 8.1 0 0 0 14.9 4L21 14" />
                      <path d="M21 20v-6h-6" />
                    </svg>
                  </button>
                )}
                </span>
              </span>
            )}
            {isChristmasFeast && (
              <span className="game-shell-topbar-stats">
                <label className="game-shell-header-action christmas-navbar-language" title={christmasFeastNavbarCopy.language}>
                  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="10" />
                    <path d="M2 12h20M12 2a15.3 15.3 0 0 1 0 20M12 2a15.3 15.3 0 0 0 0 20" />
                  </svg>
                  <select
                    value={christmasFeastLanguage}
                    onChange={event => {
                      const language = event.target.value;
                      if (language === 'en' || language === 'th' || language === 'zh') setChristmasFeastLanguage(language);
                    }}
                    aria-label={christmasFeastNavbarCopy.language}
                    title={christmasFeastNavbarCopy.language}
                  >
                    <option value="en">English</option>
                    <option value="th">ภาษาไทย</option>
                    <option value="zh">简体中文</option>
                  </select>
                </label>
              </span>
            )}
            {isTracingTrials && tracingTrialsHud?.screen === 'game' && (
              <span className="game-shell-topbar-stats" aria-label="Tracing Trials controls">
                <span className="game-shell-topbar-stat">
                  <b>{tracingTrialsHud.mode === 'mixed' ? 'Mixed' : tracingTrialsHud.mode === 'numbers' ? 'Number' : 'Letter'} {tracingTrialsHud.character}</b>
                </span>
                <span className="game-shell-topbar-stat"><b>⭐ {tracingTrialsHud.totalStars}</b></span>
                {tracingTrialsHud.canSwitchCase && (
                  <button
                    type="button"
                    className="game-shell-header-action"
                    onClick={() => window.dispatchEvent(new Event('tracing-trials:toggle-case'))}
                    aria-label="Switch letter case"
                    title="Switch letter case"
                  >
                    {tracingTrialsHud.upper ? 'aA' : 'Aa'}
                  </button>
                )}
                <button
                  type="button"
                  className="game-shell-header-action"
                  onClick={() => window.dispatchEvent(new Event('tracing-trials:toggle-guide'))}
                  aria-label={tracingTrialsHud.showGuide ? 'Hide tracing route' : 'Show tracing route'}
                  aria-pressed={tracingTrialsHud.showGuide}
                  title={tracingTrialsHud.showGuide ? 'Hide tracing route' : 'Show tracing route'}
                >
                  {tracingTrialsHud.showGuide ? '⋯→' : 'Route'}
                </button>
                <button
                  type="button"
                  className="game-shell-header-action"
                  onClick={() => window.dispatchEvent(new Event('tracing-trials:undo'))}
                  aria-label="Undo last stroke"
                  title="Undo last stroke"
                >
                  ↶
                </button>
                <button
                  type="button"
                  className="game-shell-header-action"
                  onClick={() => window.dispatchEvent(new Event('tracing-trials:clear'))}
                  aria-label="Clear tracing"
                  title="Clear tracing"
                >
                  🧽
                </button>
                <button
                  type="button"
                  className="game-shell-header-action"
                  onClick={() => window.dispatchEvent(new Event('tracing-trials:toggle-sound'))}
                  aria-label={tracingTrialsHud.sound ? 'Turn tracing sounds off' : 'Turn tracing sounds on'}
                  title={tracingTrialsHud.sound ? 'Turn tracing sounds off' : 'Turn tracing sounds on'}
                >
                  {tracingTrialsHud.sound ? '🔊' : '🔇'}
                </button>
              </span>
            )}
            {isFryTheEgg && fryTheEggHud && (
              <span className="game-shell-topbar-stats" aria-label="Fry the Egg match status">
                <button
                  type="button"
                  className="game-shell-header-action"
                  onClick={() => window.dispatchEvent(new Event('fry-the-egg:toggle-sound'))}
                  aria-label={fryTheEggHud.muted ? 'Unmute sounds' : 'Mute sounds'}
                  title={fryTheEggHud.muted ? 'Unmute sounds' : 'Mute sounds'}
                >
                  {fryTheEggHud.muted ? '🔇' : '🔊'}
                </button>
              </span>
            )}
            {isAirPuck && airPuckHud && (
              <span className="game-shell-topbar-stats" aria-label="Air Puck controls" style={{ maxWidth: '58vw' }}>
                <span className="game-shell-topbar-stat" aria-label={`${airPuckHud.name} ${airPuckHud.playerScore}, AI ${airPuckHud.aiScore}`}>
                  <b>🔵 {airPuckHud.playerScore}</b><span aria-hidden="true">:</span><b>🔴 {airPuckHud.aiScore}</b>
                </span>
              </span>
            )}
            {isBlockFight && blockFightHud && (
              <>
                <span className="game-shell-topbar-stats" aria-label="Block Fight card duel score">
                  <span className="game-shell-topbar-stat"><b>Round {blockFightHud.round}</b></span>
                  <span className="game-shell-topbar-stat"><b className="bf-p1c">P1 {blockFightHud.wins[0]}</b><span>Wins</span></span>
                  <span className="game-shell-topbar-stat"><b className="bf-p2c">P2 {blockFightHud.wins[1]}</b><span>Wins</span></span>
                </span>
              </>
            )}
            {gameId === 'languagetower' && languageTowerHud && (
              <span className="game-shell-topbar-stats" aria-label="Language Tower sentence challenge score">
                <span className="game-shell-topbar-stat"><b>Round {languageTowerHud.round}/{languageTowerHud.rounds}</b></span>
                <span className="game-shell-topbar-stat"><b>{languageTowerHud.playerOne.score}</b><span>{languageTowerHud.playerOne.name}</span></span>
                <span className="game-shell-topbar-stat"><b>{languageTowerHud.playerTwo.score}</b><span>{languageTowerHud.againstAI ? 'AI' : languageTowerHud.playerTwo.name}</span></span>
                <span className="game-shell-topbar-stat"><b>{languageTowerHud.turn}</b><span>Turn</span></span>
              </span>
            )}
            {isColourClash && colourClashHud && (
              <span className="game-shell-topbar-stats" aria-label="Colour Tunes game progress" style={{ flexWrap: 'wrap' }}>
                <span className="game-shell-topbar-stat"><b>Round {colourClashHud.round}</b></span>
                <span className="game-shell-topbar-stat"><b>⭐ {colourClashHud.score}</b></span>
                <span className="game-shell-topbar-stat"><b>{'❤️'.repeat(colourClashHud.lives)}{'🖤'.repeat(colourClashHud.totalLives - colourClashHud.lives)}</b></span>
                <span className="game-shell-topbar-stat"><b>{colourClashHud.phase === 'showing' ? '👀 Watch' : colourClashHud.phase === 'input' ? '👆 Repeat' : colourClashHud.phase === 'correct' ? '✅ Correct' : colourClashHud.phase === 'wrong' ? '❌ Wrong' : 'Get ready'}</b></span>
                <span className="game-shell-topbar-stat"><b>{colourClashHud.sequenceProgress}/{colourClashHud.sequenceLength}</b><span>Sequence</span></span>
              </span>
            )}
            {gameId === 'riddlebombs' && riddleBombsHud?.phase === 'game' && (
              <span className="game-shell-topbar-stats" aria-label="Riddle Bombs progress">
                <span className="game-shell-topbar-stat"><b>{riddleBombsHud.streak}</b><span>Streak</span></span>
                <span className="game-shell-topbar-stat"><b>{riddleBombsHud.score}</b><span>Score</span></span>
                <span className="game-shell-topbar-stat"><b>{riddleBombsHud.question}/10</b><span>Riddle</span></span>
              </span>
            )}
            {isEmojiSports && emojiSportsHud && (
              <span className="game-shell-topbar-stats" aria-label="Sports Quiz progress">
                <span className="game-shell-topbar-stat"><b>⭐ {emojiSportsHud.score}</b><span>Score</span></span>
                <span className="game-shell-topbar-stat"><b>🔥 {emojiSportsHud.streak}</b><span>Streak</span></span>
              </span>
            )}
            {isWeatherWizard && weatherWizardHud && (
              <span className="game-shell-topbar-stats" aria-label="Weather Wizard progress">
                <span className="game-shell-topbar-stat"><b>{weatherWizardHud.question}</b><span>Progress</span></span>
              </span>
            )}
            {isNumberClouds && numberCloudsHud && (
              <span className="game-shell-topbar-stats" aria-label="Number Clouds progress">
                <span className="game-shell-topbar-stat"><b>⭐ {numberCloudsHud.score}</b><span>Score</span></span>
                <span className="game-shell-topbar-stat"><b>☁️ {numberCloudsHud.round}</b><span>Round</span></span>
                <span className="game-shell-topbar-stat"><b>🏆 {numberCloudsHud.best}</b><span>Best</span></span>
              </span>
            )}
            {isWhatsMissing && whatsMissingHud && (
              <span className="game-shell-topbar-stats" aria-label="What's Missing progress">
                <span className="game-shell-topbar-stat"><b>⭐ {whatsMissingHud.score}</b><span>Score</span></span>
                <span className="game-shell-topbar-stat"><b>🔥 {whatsMissingHud.streak}</b><span>Streak</span></span>
                <span className="game-shell-topbar-stat"><b>Round {whatsMissingHud.round}/10</b></span>
              </span>
            )}
            {isSnowySlopes && snowySlopesHud && (
              <span className="game-shell-topbar-stats" aria-label="Snowy Slopes progress">
                <span className="game-shell-topbar-stat"><b>❤️ {snowySlopesHud.lives}</b></span>
                <span className="game-shell-topbar-stat"><b>🪙 {snowySlopesHud.coins}</b></span>
                <span className="game-shell-topbar-stat"><b>⭐ {snowySlopesHud.xp}</b></span>
                <span className="game-shell-topbar-stat">
                  <b style={{ fontSize: '0.8rem' }}>Q{snowySlopesHud.questionIndex + 1}/{snowySlopesHud.totalQuestions}</b>
                </span>
              </span>
            )}
            {isMathRacing && mathRacingHud && (
              <span className="game-shell-topbar-stats" aria-label="Math Racing progress">
                <span className="game-shell-topbar-stat"><b>⭐ {mathRacingHud.score}</b><span>Score</span></span>
                <span className="game-shell-topbar-stat"><b>❓ {mathRacingHud.question}</b><span>Question</span></span>
              </span>
            )}
            {isReadingRescue && readingRescueHud?.active && (
              <span className="game-shell-topbar-stats" aria-label="Find the Letter lives remaining">
                <span className="game-shell-topbar-stat"><b aria-live="polite">{'❤️'.repeat(readingRescueHud.lives)}{'🖤'.repeat(3 - readingRescueHud.lives)}</b><span>Tries</span></span>
              </span>
            )}
            {isAnimalClass && animalClassHud && (
              <span className="game-shell-topbar-stats" aria-label="Animal Class Quest progress">
                <span className="game-shell-topbar-stat"><b>{animalClassHud.level}</b></span>
                <span className="game-shell-topbar-stat"><b>⭐ {animalClassHud.score}</b></span>
                <span className="game-shell-topbar-stat"><b>{animalClassHud.questionIndex + 1}/{animalClassHud.totalQuestions}</b></span>
              </span>
            )}
            {isSentenceBuilder && sentenceBuilderHud && (
              <span className="game-shell-topbar-stats" aria-label="Sentence Builder progress">
                <span className="game-shell-topbar-stat"><b>🎯 {sentenceBuilderHud.level}</b><span>Level</span></span>
                <span className="game-shell-topbar-stat"><b>⭐ {sentenceBuilderHud.score}</b><span>Score</span></span>
              </span>
            )}
          </>
        }
        mobileMenuExtra={
          <>
            {isSantaHiddenTreasure && (
              <>
                <label className="game-shell-mobile-menu-theme">
                  <span aria-hidden="true">🌐</span>
                  <span>{santaNavbarCopy.language}</span>
                  <select
                    value={santaLanguage}
                    onChange={event => {
                      const language = event.target.value;
                      if (language === 'en' || language === 'th' || language === 'zh') setSantaLanguage(language);
                    }}
                    aria-label={santaNavbarCopy.language}
                  >
                    <option value="en">English</option>
                    <option value="th">ภาษาไทย</option>
                    <option value="zh">简体中文</option>
                  </select>
                </label>
                {!showRouteWelcome && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => window.dispatchEvent(new Event('santa-hidden-treasure:new-game'))}
                  >
                    <span aria-hidden="true">↻</span>
                    <span>{santaNavbarCopy.newGame}</span>
                  </button>
                )}
              </>
            )}
            {isChristmasFeast && (
              <label className="game-shell-mobile-menu-theme">
                <span aria-hidden="true">🌐</span>
                <span>{christmasFeastNavbarCopy.language}</span>
                <select
                  value={christmasFeastLanguage}
                  onChange={event => {
                    const language = event.target.value;
                    if (language === 'en' || language === 'th' || language === 'zh') setChristmasFeastLanguage(language);
                  }}
                  aria-label={christmasFeastNavbarCopy.language}
                >
                  <option value="en">English</option>
                  <option value="th">ภาษาไทย</option>
                  <option value="zh">简体中文</option>
                </select>
              </label>
            )}
            {isTracingTrials && tracingTrialsHud?.screen === 'game' && (
              <>
                <button type="button" role="menuitemcheckbox" onClick={() => window.dispatchEvent(new Event('tracing-trials:toggle-guide'))} aria-checked={tracingTrialsHud.showGuide}>
                  <span aria-hidden="true">⋯→</span>
                  <span>{tracingTrialsHud.showGuide ? 'Hide tracing route' : 'Show tracing route'}</span>
                  <small>{tracingTrialsHud.showGuide ? 'On' : 'Off'}</small>
                </button>
                {tracingTrialsHud.canSwitchCase && (
                  <button type="button" role="menuitem" onClick={() => window.dispatchEvent(new Event('tracing-trials:toggle-case'))}>
                    <span aria-hidden="true">Aa</span><span>Switch letter case</span>
                  </button>
                )}
                <button type="button" role="menuitem" onClick={() => window.dispatchEvent(new Event('tracing-trials:undo'))}>
                  <span aria-hidden="true">↶</span><span>Undo last stroke</span>
                </button>
                <button type="button" role="menuitem" onClick={() => window.dispatchEvent(new Event('tracing-trials:clear'))}>
                  <span aria-hidden="true">🧽</span><span>Clear tracing</span>
                </button>
                <button type="button" role="menuitem" onClick={() => window.dispatchEvent(new Event('tracing-trials:toggle-sound'))}>
                  <span aria-hidden="true">{tracingTrialsHud.sound ? '🔊' : '🔇'}</span>
                  <span>{tracingTrialsHud.sound ? 'Turn tracing sounds off' : 'Turn tracing sounds on'}</span>
                </button>
              </>
            )}
            {isFryTheEgg && fryTheEggHud && (
              <button type="button" role="menuitem" onClick={() => window.dispatchEvent(new Event('fry-the-egg:toggle-sound'))}>
                <span aria-hidden="true">{fryTheEggHud.muted ? '🔇' : '🔊'}</span>
                <span>{fryTheEggHud.muted ? 'Unmute sounds' : 'Mute sounds'}</span>
              </button>
            )}
            {isAirPuck && airPuckHud && (
              <>
                <label className="game-shell-mobile-menu-theme">
                  <span aria-hidden="true">🎚</span><span>Difficulty</span>
                  <select value={airPuckHud.difficulty} onChange={event => window.dispatchEvent(new CustomEvent('air-puck:set-difficulty', { detail: event.target.value }))} aria-label="Choose Air Puck difficulty">
                    <option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option>
                  </select>
                </label>
                <button type="button" role="menuitem" onClick={() => window.dispatchEvent(new Event('air-puck:restart'))}><span aria-hidden="true">↻</span><span>Restart match</span></button>
              </>
            )}
            {isBlockFight && blockFightHud && <button type="button" role="menuitem" onClick={() => window.dispatchEvent(new Event('block-fight:restart-duel'))}><span aria-hidden="true">↻</span><span>Restart duel</span></button>}
            {isCountAdd && countAddHud && (
              <label className="game-shell-mobile-menu-theme">
                <span aria-hidden="true">🎯</span><span>Difficulty</span>
                <select value={countAddHud.difficulty} onChange={event => window.dispatchEvent(new CustomEvent('count-add:set-difficulty', { detail: event.target.value }))} aria-label="Choose Count and Add difficulty">
                  <option value="easy">🐣 Easy</option><option value="medium">🐥 Medium</option><option value="hard">🦅 Hard</option><option value="mixed">🎲 Mixed</option>
                </select>
              </label>
            )}
            {isVocabValley && <button type="button" role="menuitem" onClick={() => window.dispatchEvent(new Event('vocab-valley:trail-map'))}><span aria-hidden="true">←</span><span>Trail map</span></button>}
            {isConnect4 && c4Hud && (
              <Suspense fallback={null}>
                <Connect4HeaderActions hud={c4Hud} />
              </Suspense>
            )}
            {isTicTacRoll && <button type="button" role="menuitem" onClick={() => window.dispatchEvent(new Event('tictacroll:new-game'))}><span aria-hidden="true">↻</span><span>New game</span></button>}
            {isFindMyFood && (
              <>
                <button type="button" role="menuitem" onClick={() => window.dispatchEvent(new Event('find-my-food:new-game'))}><span aria-hidden="true">↻</span><span>New game</span></button>
                <button type="button" role="menuitem" onClick={() => window.dispatchEvent(new Event('find-my-food:play-again'))}><span aria-hidden="true">▶</span><span>Play again</span></button>
              </>
            )}
            {isFlagmaster && <button type="button" role="menuitem" onClick={() => setFlagDarkMode(value => !value)}><span aria-hidden="true">{flagDarkMode ? '☀️' : '🌙'}</span><span>{flagDarkMode ? 'Light theme' : 'Dark theme'}</span></button>}
          </>
        }
      >
      <Suspense fallback={
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--muted)' }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '3rem', marginBottom: 12 }}>{gameIcon}</div>
              <div style={{ fontFamily: 'var(--font-display, Syne)', fontWeight: 800 }}>Loading {gameName}…</div>
            </div>
          </div>
      }>
        <div style={{ flex: '1 1 0', minHeight: 0, overflow: 'auto' }}>
          {showRouteWelcome ? (
            isNumberClouds ? (
              <section className="number-clouds-welcome" aria-labelledby="number-clouds-welcome-title" style={{ minHeight: '70vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '32px 16px' }}>
                <div style={{ width: 'min(860px, 90vw)', padding: '44px 28px 32px', borderRadius: 34, background: 'rgba(255,255,255,0.28)', border: '1px solid rgba(255,255,255,0.7)', boxShadow: '0 22px 60px rgba(19,74,94,0.18)', textAlign: 'center', backdropFilter: 'blur(7px)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, fontSize: 'clamp(42px, 5vw, 62px)', fontWeight: 900, color: '#174f78', marginBottom: 8 }}>
                    <span aria-hidden="true">☁️</span>
                    <h1 id="number-clouds-welcome-title" style={{ margin: 0, letterSpacing: '-0.05em' }}>Number Clouds</h1>
                  </div>
                  <div style={{ display: 'inline-block', padding: '10px 22px', borderRadius: 999, background: 'rgba(255,255,255,0.7)', color: '#25628c', fontWeight: 900, marginBottom: 18 }}>Hop across the clouds!</div>
                  <p style={{ margin: '0 0 22px', color: '#2f5d7b', fontSize: 'clamp(18px, 2.2vw, 26px)', fontWeight: 700 }}>Choose your flight path.</p>
                  <div style={{ display: 'grid', gap: 14, maxWidth: 760, margin: '0 auto' }}>
                    {['Level 1: Cloud Hopper', 'Level 2: Sky Explorer', 'Level 3: Cloud Master'].map((label, index) => (
                      <button key={label} type="button" onClick={() => setShowRouteWelcome(false)} style={{ width: '100%', padding: '18px 22px', borderRadius: 20, background: index === 0 ? 'linear-gradient(110deg,#eafff2,#c8f2dc)' : index === 1 ? 'linear-gradient(110deg,#fff8d9,#ffeaa0)' : 'linear-gradient(110deg,#e9f3ff,#c9e2ff)', border: '1px solid rgba(255,255,255,0.75)', color: '#174d75', fontSize: 'clamp(1.1rem, 2vw, 1.8rem)', fontWeight: 800, boxShadow: '0 8px 18px rgba(38,102,137,.12)', cursor: 'pointer' }}>
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              </section>
            ) : isPlantVegetableQuiz ? (
              <section className="plant-quiz-route-welcome" aria-labelledby="plant-quiz-welcome-title" style={{ minHeight: '70vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '28px 12px' }}>
                <div className="plant-quiz-route-card" style={{ width: 'min(980px, 92vw)', background: 'rgba(255,255,255,0.16)', border: '1px solid rgba(255,255,255,0.3)', borderRadius: 30, boxShadow: '0 20px 50px rgba(11,31,26,0.16)', backdropFilter: 'blur(10px)', padding: '26px 24px 30px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, marginBottom: 18, fontWeight: 800, color: '#f7fff4', fontSize: 'clamp(2.2rem, 4vw, 4rem)' }}>
                    <span aria-hidden="true">🌱</span>
                    <h1 className="plant-quiz-route-title" id="plant-quiz-welcome-title" style={{ margin: 0, fontSize: 'inherit', letterSpacing: '-0.04em' }}>Plant &amp; Vegetable Quiz</h1>
                  </div>
                  <div className="plant-quiz-route-levels" style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 18, maxWidth: 820, margin: '0 auto' }}>
                    {[
                      { label: 'Learn the Words', icon: '📖', tone: '#dff4e6' },
                      { label: 'Choose the Answer', icon: '✅', tone: '#e1f0df' },
                      { label: 'Spell It', icon: '✏️', tone: '#eff7d6' },
                      { label: 'Plant and Veg Trivia', icon: '🧠', tone: '#e5f0ff' },
                    ].map((entry, index) => (
                      <button className="plant-quiz-route-level" key={entry.label} type="button" onClick={() => setShowRouteWelcome(false)} style={{ border: '1px solid rgba(255,255,255,0.6)', background: entry.tone, borderRadius: 22, padding: '18px 18px 16px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8, color: '#123d2a', fontWeight: 800, cursor: 'pointer', boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.5), 0 8px 24px rgba(14,53,37,0.08)' }}>
                        <span aria-hidden="true" style={{ fontSize: '2.3rem' }}>{entry.icon}</span>
                        <span style={{ fontSize: 'clamp(1.3rem, 2.5vw, 2rem)', letterSpacing: '-0.04em' }}>{entry.label}</span>
                        <small style={{ display: 'block', fontSize: '0.75rem', letterSpacing: '0.12em', textTransform: 'uppercase', opacity: 0.7 }}>{index === 0 ? 'Level 1' : index === 1 ? 'Level 2' : index === 2 ? 'Level 3' : 'Level 4'}</small>
                      </button>
                    ))}
                  </div>
                </div>
              </section>
            ) : (
              gameId === 'soccershootout' ? (
                <section className="route-game-welcome soccer-shootout-route-welcome" aria-label="Soccer Shootout welcome screen">
                  <button
                    type="button"
                    className="soccer-shootout-welcome-start"
                    onClick={() => setShowRouteWelcome(false)}
                  >
                    START GAME
                  </button>
                </section>
              ) : isEmojiSpelling ? (
                <section className="route-game-welcome emoji-spelling-route-welcome" aria-label="Emoji Spelling welcome screen">
                  <div className="emoji-spelling-welcome-art">
                    <button
                      type="button"
                      className="emoji-spelling-welcome-start"
                      onClick={() => setShowRouteWelcome(false)}
                      aria-label="Start Emoji Spelling"
                    >
                      Start Emoji Spelling
                    </button>
                  </div>
                </section>
              ) : isKnowItAll ? (
                <section className="route-game-welcome know-it-all-route-welcome" aria-label="Know It All welcome screen">
                  <button
                    type="button"
                    className="know-it-all-welcome-start"
                    onClick={() => setShowRouteWelcome(false)}
                    aria-label="Start Know It All"
                  >
                    Start Game
                  </button>
                </section>
              ) : isColourClash ? (
                <section className="route-game-welcome colour-tunes-route-welcome" aria-label="Colour Tunes welcome screen">
                  <button
                    type="button"
                    className="colour-tunes-welcome-start"
                    onClick={() => setShowRouteWelcome(false)}
                    aria-label="Start Colour Tunes"
                  >
                    Start Colour Tunes
                  </button>
                </section>
              ) : (
                <section className="route-game-welcome" aria-labelledby="route-game-welcome-title">
                  <div className="route-game-welcome-card">
                    <div className="route-game-welcome-icon" aria-hidden="true">{gameIcon}</div>
                    <p className="route-game-welcome-kicker">Welcome to</p>
                    <h1 id="route-game-welcome-title">{gameName}</h1>
                    <p>Get ready to play, learn, and build your best score.</p>
                    <button type="button" className="game-shell-primary-action" onClick={() => setShowRouteWelcome(false)}>
                      Start Game
                    </button>
                  </div>
                </section>
              )
            )
          ) : !clientReady ? (
            <div role="status" style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--muted)' }}>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '3rem', marginBottom: 12 }}>{gameIcon}</div>
                <div style={{ fontFamily: 'var(--font-display, Syne)', fontWeight: 800 }}>Loading {gameName}…</div>
              </div>
            </div>
          ) : (
            <GameComp
              key={gameSession}
              onComplete={isBlockFight
                ? (gameResult: { score: number; accuracy: number }) => handleComplete(gameResult.score, gameResult.accuracy)
                : handleComplete}
              {...(isSantaHiddenTreasure ? { language: santaLanguage } : {})}
              {...(isChristmasFeast ? { language: christmasFeastLanguage } : {})}
              {...(gameId === 'burgerrun' ? { startAtMenu: burgerRunStartAtMenu } : {})}
              {...(gameId === 'emojispelling' ? { startAtMenu: emojiSpellingStartAtMenu } : {})}
              {...(gameId === 'santarun' ? { startAtMenu: santaRunStartAtMenu } : {})}
              {...(gameId === 'santashiddentreasure' ? { startAtMenu: santaHiddenTreasureStartAtMenu } : {})}
              profileName={profileName}
              {...(isFindMyFood || isEmojiMatch ? { profileAvatar: state.avatar } : {})}
              {...(gameId === 'riddlebombs' ? { onHudUpdate: setRiddleBombsHud } : {})}
              {...(isTicTacRoll ? { themeId: ticTheme.id, onThemeChange: setTicTheme } : {})}
              {...(isConnect4 ? { onHudUpdate: setC4Hud } : {})}
              {...(isReadingRescue ? { onHudUpdate: setReadingRescueHud } : {})}
              {...(isNumberClouds ? { onHudUpdate: setNumberCloudsHud } : {})}
              {...(isEmojiSports ? { onHudUpdate: setEmojiSportsHud } : {})}
              {...(isWeatherWizard ? { onHudUpdate: setWeatherWizardHud } : {})}
              {...(isSnowySlopes ? { onHudUpdate: setSnowySlopesHud } : {})}
              {...(isMathRacing ? { onHudUpdate: setMathRacingHud } : {})}
              {...(isColourClash ? { onHudUpdate: setColourClashHud } : {})}
              {...(isAirPuck ? { onHudUpdate: setAirPuckHud } : {})}
              {...(isBlockFight ? { onHudUpdate: setBlockFightHud } : {})}
              {...(gameId === 'languagetower' ? { onHudUpdate: setLanguageTowerHud } : {})}
              {...(isTracingTrials ? { onHudUpdate: setTracingTrialsHud } : {})}
              {...(isFryTheEgg ? { onHudUpdate: setFryTheEggHud } : {})}
              {...(isAnimalClass ? { onHudUpdate: setAnimalClassHud } : {})}
              {...(isFlagmaster ? { darkMode: flagDarkMode, isCreator } : {})}
              {...(isZooGame ? { themeId: zooTheme } : {})}
              {...(isAlphabetHunt ? { themeId: alphabetTheme } : {})}
              {...(isWhatsMissing ? { themeId: whatsMissingTheme } : {})}
              {...(isMoneyBlocks ? { themeId: moneyBlocksTheme } : {})}
              {...(isFindMyFood || isEmojiMatch ? { themeId: findMyFoodTheme } : {})}
              {...(isWhatsMissing ? { onHudUpdate: setWhatsMissingHud } : {})}
            />
          )}
        </div>
      </Suspense>
      </GameShell>
    </div>
  );
}
