/**
 * @param {number} answerIndex
 * @param {number} correctIndex
 * @param {number} wrongAttemptCount
 * @returns {{ outcome: 'correct' | 'retry' | 'reveal', wrongAttemptCount: number }}
 */
export function resolveESLAnswerAttempt(answerIndex, correctIndex, wrongAttemptCount) {
  if (answerIndex === correctIndex) {
    return { outcome: 'correct', wrongAttemptCount };
  }

  const nextWrongAttemptCount = wrongAttemptCount + 1;
  return {
    outcome: nextWrongAttemptCount >= 2 ? 'reveal' : 'retry',
    wrongAttemptCount: nextWrongAttemptCount,
  };
}
