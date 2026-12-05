export const ESL_SENTENCES = [
  { before: 'I eat an', after: 'every morning.', answer: 'apple', clue: '🍎', clueLabel: 'an apple' },
  { before: 'The cat is sleeping on the', after: '.', answer: 'mat', clue: '🐈🛏️', clueLabel: 'a cat sleeping on a bed' },
  { before: 'Please close the', after: 'when you leave.', answer: 'door', clue: '🚪', clueLabel: 'a door' },
  { before: 'We drink water from a', after: '.', answer: 'glass', clue: '🥛', clueLabel: 'a drinking glass' },
  { before: 'Birds can', after: 'in the sky.', answer: 'fly', clue: '🐦💨', clueLabel: 'a bird flying' },
  { before: 'She is reading a', after: 'about a dragon.', answer: 'book', clue: '📖🐉', clueLabel: 'a book about a dragon' },
  { before: 'Put on your coat. It is', after: 'outside.', answer: 'cold', clue: '🧥🥶', clueLabel: 'a cold day' },
  { before: 'We brush our teeth with a', after: '.', answer: 'toothbrush', clue: '🪥', clueLabel: 'a toothbrush' },
  { before: 'A fish lives in the', after: '.', answer: 'water', clue: '🐟💧', clueLabel: 'a fish in water' },
  { before: 'I write with a', after: 'at school.', answer: 'pencil', clue: '✏️', clueLabel: 'a pencil' },
  { before: 'The opposite of up is', after: '.', answer: 'down', clue: '⬇️', clueLabel: 'an arrow pointing down' },
  { before: 'A young dog is called a', after: '.', answer: 'puppy', clue: '🐶🍼', clueLabel: 'a young dog' },
  { before: 'You wear shoes on your', after: '.', answer: 'feet', clue: '🦶👟', clueLabel: 'feet wearing shoes' },
  { before: 'The day after Monday is', after: '.', answer: 'Tuesday', clue: '🗓️2️⃣', clueLabel: 'a calendar showing the second day' },
  { before: 'We use an umbrella when it', after: '.', answer: 'rains', clue: '☔🌧️', clueLabel: 'rain and an umbrella' },
  { before: 'The soup is too hot. Let it', after: 'for a minute.', answer: 'cool', clue: '🍲❄️', clueLabel: 'hot soup cooling down' },
];

export function normalizeEslAnswer(value) {
  return String(value).trim().toLocaleLowerCase().replace(/[.!?]+$/, '');
}
