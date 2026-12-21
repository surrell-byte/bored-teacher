export const COMING_SOON_GAME_IDS = new Set([
  'animalAdventureRace',
  'archersduel',
  'bubblepop',
  'crimsonduel',
  'deepseaReveal',
  'dragonslingshot',
  'feedmonster',
  'fishingnumbers',
  'swampjump',
  'monkeytree',
  'monsterbound',
  'neonbridge',
  'pacman',
  'picturerace',
  'tankwars',
  'powerpointslide',
  'unicorn',
  'turbodash',
  'superwings',
  'pluralquest',
  'quiztrail',
  'shuttlecock',
  'tonguetwister',
  'treasurechest',
  'unicornwings',
  'victoryvet',
  'volcanoracer',
  'wgrandprix',
  'wordfusion',
  'shapebuilder',
  'airpuck',
  'tidaldash',
  'emojicategories',
  'languagetower',
  'angryverbs',
  'wordquest',
]);

export const TEACHER_PRO_GAME_IDS = new Set([
  'compound',
  'descriptiondetective',
  'findtheword',
  'higherorlower',
  'redorblack',
  'wordmatch',
  'oceanquest',
  'parachutedrop',
  'pizzafractions2',
  'vocabvalley',
  'tilelanes',
  'snowyslopes',
]);

export const CREATOR_ONLY_GAME_IDS = new Set([
  'cannonclash',
  'volcanoescape',
  'doordash',
  'basketballshoot',
  'miniracer',
  'snowballshowdown',
]);

export function canAccessGame(gameId: string) {
  return !COMING_SOON_GAME_IDS.has(gameId);
}

export function isPublicGame(gameId: string) {
  return canAccessGame(gameId)
    && !TEACHER_PRO_GAME_IDS.has(gameId)
    && !CREATOR_ONLY_GAME_IDS.has(gameId);
}

export function isVisibleToUser(gameId: string, isCreator: boolean) {
  return isCreator || !CREATOR_ONLY_GAME_IDS.has(gameId);
}
