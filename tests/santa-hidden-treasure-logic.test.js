const assert = require('node:assert/strict');
const test = require('node:test');

test('Santa’s Hidden Treasure shuffles the requested 30-prize mix', async () => {
  const {
    createHatBoard,
    HAT_COUNT,
    HIDDEN_BOMB_COUNT,
    HIDDEN_CANE_COUNT,
    HIDDEN_EMPTY_COUNT,
    HIDDEN_STEAL_COUNT,
  } = await import('../games/santa-hidden-treasure/santaHiddenTreasureLogic.mjs');
  const board = createHatBoard(() => 0.5);
  const counts = board.reduce((result, { prize }) => ({
    ...result,
    [prize]: (result[prize] ?? 0) + 1,
  }), {});

  assert.equal(board.length, HAT_COUNT);
  assert.equal(new Set(board.map(({ id }) => id)).size, HAT_COUNT);
  assert.equal(counts.cane, HIDDEN_CANE_COUNT);
  assert.equal(counts.bomb, HIDDEN_BOMB_COUNT);
  assert.equal(counts.empty, HIDDEN_EMPTY_COUNT);
  assert.equal(counts.steal, HIDDEN_STEAL_COUNT);
  assert.equal(counts.cane, 12);
  assert.equal(counts.bomb, 7);
  assert.equal(counts.empty, 5);
  assert.equal(counts.steal, 6);
  assert.ok(board.every(({ revealed }) => !revealed));
});

test('bombs cannot reduce a team below zero and ninjas steal from the leading opponent', async () => {
  const { resolveHatPick } = await import('../games/santa-hidden-treasure/santaHiddenTreasureLogic.mjs');
  const teams = [
    { name: 'Team 1', score: 2 },
    { name: 'Team 2', score: 3 },
    { name: 'Team 3', score: 1 },
  ];

  const bombAtZero = resolveHatPick([{ name: 'Team 1', score: 0 }], 0, 'bomb');
  assert.equal(bombAtZero.teams[0].score, 0);

  const noTarget = resolveHatPick([{ name: 'Team 1', score: 0 }, { name: 'Team 2', score: 0 }], 0, 'steal');
  assert.equal(noTarget.stolenFrom, null);
  assert.equal(noTarget.teams[0].score, 0);

  const theft = resolveHatPick(teams, 0, 'steal');
  assert.equal(theft.teams[0].score, 3);
  assert.equal(theft.teams[1].score, 2);
  assert.equal(theft.teams[2].score, 1);
  assert.equal(theft.stolenFrom, 1);
  assert.equal(theft.winner, 0);

  const cane = resolveHatPick([{ name: 'Team 1', score: 2 }], 0, 'cane');
  assert.equal(cane.teams[0].score, 3);
  assert.equal(cane.winner, 0);
});
