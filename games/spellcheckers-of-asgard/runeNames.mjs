const NORSE_RUNE_BY_LETTER = {
  A: "ᚨ", B: "ᛒ", C: "ᚲ", D: "ᛞ", E: "ᛖ", F: "ᚠ", G: "ᚷ",
  H: "ᚺ", I: "ᛁ", J: "ᛃ", K: "ᚲ", L: "ᛚ", M: "ᛗ", N: "ᚾ",
  O: "ᛟ", P: "ᛈ", Q: "ᚲ", R: "ᚱ", S: "ᛊ", T: "ᛏ", U: "ᚢ",
  V: "ᚹ", W: "ᚹ", X: "ᛉ", Y: "ᛇ", Z: "ᛉ",
};

export function toNorseRunes(value) {
  return [...String(value)].map((character) => (
    NORSE_RUNE_BY_LETTER[character.toUpperCase()] ?? character
  )).join("");
}
