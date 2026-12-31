const CARD_MOVES = [-3, -2, -1, 1, 2, 3, 4, 5];

function shuffle(values, random) {
  const shuffled = [...values];
  for (let index = shuffled.length - 1; index > 0; index--) {
    const swapIndex = Math.floor(random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }
  return shuffled;
}

export function createMovementDeck(random = Math.random) {
  const negativeMoves = CARD_MOVES.filter(move => move < 0);
  const positiveMoves = CARD_MOVES.filter(move => move > 0);
  const negative = negativeMoves[Math.floor(random() * negativeMoves.length)];
  const positive = positiveMoves[Math.floor(random() * positiveMoves.length)];
  const remaining = CARD_MOVES.filter(move => move !== negative && move !== positive);
  const variedMoves = shuffle(remaining, random).slice(0, 3);

  return shuffle([0, negative, positive, ...variedMoves], random);
}
