const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');
const componentPath = path.join(root, 'games/santa-hidden-treasure/SantasHiddenTreasure.jsx');

test('Santa’s Hidden Treasure offers complete Thai and Chinese question translations', () => {
  const component = fs.readFileSync(componentPath, 'utf8');
  const translationSource = component.match(/const QUESTION_TRANSLATIONS = \{([\s\S]*?)\n\};\n\nconst COPY/);

  assert.ok(translationSource, 'question translations should be defined');

  const localeBlocks = [
    translationSource[1].match(/  th: \[([\s\S]*?)\n  \],\n  zh:/),
    translationSource[1].match(/  zh: \[([\s\S]*)/),
  ];

  for (const [locale, match] of [['Thai', localeBlocks[0]], ['Chinese', localeBlocks[1]]]) {
    assert.ok(match, `${locale} question translations should be present`);
    const questions = [...match[1].matchAll(/\{ prompt: '[^']*', answers: \[([^\]]*)\] \}/g)];
    assert.equal(questions.length, 28, `${locale} should translate every question`);
    assert.ok(questions.every(([, answers]) => [...answers.matchAll(/'[^']*'/g)].length === 3),
      `${locale} should translate all three choices for every question`);
  }

  assert.match(component, /<option value="th">ภาษาไทย<\/option>/);
  assert.match(component, /<option value="zh">简体中文<\/option>/);
});

test('Santa’s Hidden Treasure numbers every hat and omits the gameplay mode kicker', () => {
  const component = fs.readFileSync(componentPath, 'utf8');

  assert.match(component, /className="sht-hat-number" aria-hidden="true">\{index \+ 1\}<\/span>/);
  assert.doesNotMatch(component, /ESL mode · answer · discover|Regular mode · pick · discover/);
});
