const ANSWER_COUNT = 4;

function shuffle(values, random) {
  const shuffled = [...values];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }
  return shuffled;
}

function hasAdjacentRepeat(values) {
  return values.some((value, index) => index > 0 && value === values[index - 1]);
}

export function createAnswerOrders(correctAnswers, random = Math.random) {
  const balancedPositions = Array.from(
    { length: correctAnswers.length },
    (_, index) => index % ANSWER_COUNT,
  );
  let correctPositions = balancedPositions;

  for (let attempt = 0; attempt < 50; attempt += 1) {
    const shuffledPositions = shuffle(balancedPositions, random);
    if (!hasAdjacentRepeat(shuffledPositions)) {
      correctPositions = shuffledPositions;
      break;
    }
  }

  if (hasAdjacentRepeat(correctPositions)) correctPositions = balancedPositions;

  return correctAnswers.map((correctAnswer, questionIndex) => {
    const distractors = shuffle(
      Array.from({ length: ANSWER_COUNT }, (_, index) => index)
        .filter((index) => index !== correctAnswer),
      random,
    );
    const optionOrder = [...distractors];
    optionOrder.splice(correctPositions[questionIndex], 0, correctAnswer);
    return optionOrder;
  });
}
