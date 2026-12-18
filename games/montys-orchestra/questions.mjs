export const INSTRUMENTS = ['piano', 'cello', 'violin', 'triangle', 'xylophone', 'drum', 'clarinet', 'guitar', 'flute', 'recorder'];

export const INSTRUMENT_LESSONS = {
  piano: 'Press the keys to make hammers strike strings inside the piano.',
  cello: 'The cello is a large string instrument played with a bow or fingers.',
  violin: 'The violin is a small string instrument played with a bow or fingers.',
  triangle: 'Tap the metal triangle with a beater to make a ringing sound.',
  xylophone: 'Tap the wooden bars with mallets. Each bar makes a different note.',
  drum: 'Strike the drumhead with your hands or sticks to make a beat.',
  clarinet: 'Blow through its reed mouthpiece and press the keys to change notes.',
  guitar: 'Strum or pluck the strings to play chords and melodies.',
  flute: 'Blow across the opening to make air vibrate and create notes.',
  recorder: 'Blow into the mouthpiece and cover the holes to change notes.',
};

const NAMES = ['Mr Sheep', 'Mr Sloth', 'Miss Brown', 'Bella', 'June', 'Alice', 'Ben'];
const SUBJECTS = {
  piano: 'The woman',
  cello: 'The man',
  violin: 'The girl',
  triangle: 'The boy',
  xylophone: 'The girl',
  drum: 'The boy',
  clarinet: 'The boy',
  guitar: 'The boy',
  flute: 'The boy',
  recorder: 'The girl',
};
const randomIndex = length => (Math.random() * length) | 0;
const shuffle = items => {
  const shuffled = items.slice();
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = randomIndex(index + 1);
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }
  return shuffled;
};
const otherInstruments = (instrument, count) => shuffle(INSTRUMENTS.filter(item => item !== instrument)).slice(0, count);

export function makeQuestion(questionIndex, mode = 'challenge') {
  const type = mode === 'practice'
    ? questionIndex % 2 === 0 ? 'name' : 'complete'
    : Math.random() < 0.25 ? randomIndex(4) : questionIndex % 4;
  const instrument = INSTRUMENTS[randomIndex(INSTRUMENTS.length)];
  if (type === 'complete' || type === 'name') {
    return { type, instrument, options: shuffle([instrument, ...otherInstruments(instrument, 2)]) };
  }
  if (type === 1) {
    return {
      type: 'listen',
      instrument,
      options: shuffle([instrument, ...otherInstruments(instrument, 2)]),
      sentence: `${SUBJECTS[instrument]} is playing the ${instrument}.`,
    };
  }
  if (type === 2) {
    const truth = Math.random() < 0.5;
    return {
      type: 'judge',
      instrument,
      name: NAMES[randomIndex(NAMES.length)],
      truth,
      sentenceInstrument: truth ? instrument : otherInstruments(instrument, 1)[0],
    };
  }

  const letters = instrument.split('');
  const indexes = [];
  while (indexes.length < 2) {
    const index = randomIndex(letters.length);
    if (!indexes.includes(index)) indexes.push(index);
  }
  indexes.sort((left, right) => left - right);
  const needed = indexes.map(index => letters[index]);
  const extras = shuffle('abcdefghilmnoprstuvxyz'.split('').filter(letter => !needed.includes(letter))).slice(0, 4);
  return { type: 'spell', instrument, letters, indexes, needed, pool: shuffle([...needed, ...extras]) };
}
