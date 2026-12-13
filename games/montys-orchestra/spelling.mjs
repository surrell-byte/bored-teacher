export function advanceSpellingAfterCorrectChoice(spelling, selectedIndex, pool, needed) {
  const position = spelling.position + 1;
  const nextLetter = needed[position];

  return {
    ...spelling,
    position,
    used: [...spelling.used, selectedIndex],
    wrong: nextLetter === undefined
      ? spelling.wrong
      : spelling.wrong.filter(index => pool[index] !== nextLetter),
  };
}
