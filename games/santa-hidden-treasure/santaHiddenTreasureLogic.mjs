export const HAT_COUNT = 30;
export const HIDDEN_CANE_COUNT = 12;
export const HIDDEN_BOMB_COUNT = 7;
export const HIDDEN_EMPTY_COUNT = 5;
export const HIDDEN_STEAL_COUNT = 6;
export const WINNING_SCORE = 3;

const HAT_PRIZES = [
  ...Array.from({ length: HIDDEN_CANE_COUNT }, () => 'cane'),
  ...Array.from({ length: HIDDEN_BOMB_COUNT }, () => 'bomb'),
  ...Array.from({ length: HIDDEN_EMPTY_COUNT }, () => 'empty'),
  ...Array.from({ length: HIDDEN_STEAL_COUNT }, () => 'steal'),
];

export function createHatBoard(random = Math.random) {
  const prizes = [...HAT_PRIZES];
  for (let index = prizes.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [prizes[index], prizes[swapIndex]] = [prizes[swapIndex], prizes[index]];
  }
  return prizes.map((prize, id) => ({ id, prize, revealed: false }));
}

export function resolveHatPick(teams, activeTeamIndex, prize) {
  const nextTeams = teams.map((team) => ({ ...team }));
  const currentTeam = nextTeams[activeTeamIndex];
  if (!currentTeam) throw new RangeError('The active team does not exist.');

  let stolenFrom = null;
  if (prize === 'cane') {
    currentTeam.score += 1;
  } else if (prize === 'bomb') {
    currentTeam.score = Math.max(0, currentTeam.score - 1);
  } else if (prize === 'steal') {
    const victim = nextTeams
      .map((team, index) => ({ team, index }))
      .filter(({ team, index }) => index !== activeTeamIndex && team.score > 0)
      .sort((left, right) => right.team.score - left.team.score || left.index - right.index)[0];
    if (victim) {
      currentTeam.score += 1;
      victim.team.score -= 1;
      stolenFrom = victim.index;
    }
  }

  return {
    teams: nextTeams,
    stolenFrom,
    winner: currentTeam.score >= WINNING_SCORE ? activeTeamIndex : null,
  };
}
