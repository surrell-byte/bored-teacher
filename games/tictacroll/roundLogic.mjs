/**
 * @param {'X' | 'O' | null} winner
 * @param {'X' | 'O'} currentStarter
 * @returns {'X' | 'O'}
 */
export function getNextRoundStarter(winner, currentStarter) {
  if (winner === 'X') return 'O';
  if (winner === 'O') return 'X';
  return currentStarter === 'X' ? 'O' : 'X';
}
