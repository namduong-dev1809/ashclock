// Visible wordplay rules and evaluators for each vigil slot.

const VOWELS = new Set(['a', 'e', 'i', 'o', 'u']);

function countVowels(word) {
  let n = 0;
  for (let i = 0; i < word.length; i += 1) {
    if (VOWELS.has(word[i])) n += 1;
  }
  return n;
}

function hasDoubleLetter(word) {
  for (let i = 1; i < word.length; i += 1) {
    if (word[i] === word[i - 1]) return true;
  }
  return false;
}

function allUniqueLetters(word) {
  const seen = new Set();
  for (let i = 0; i < word.length; i += 1) {
    if (seen.has(word[i])) return false;
    seen.add(word[i]);
  }
  return true;
}

function makeHasLetterRule(minLen, letter, tier) {
  const upper = letter.toUpperCase();
  return {
    id: `len${minLen}_has_${letter}`,
    tier,
    requiredLetter: letter,
    badge: `${minLen}+ LETTERS · HAS ${upper}`,
    hint: `At least ${minLen} letters and contains ${upper}`,
    test(word) {
      if (word.length < minLen) return { ok: false, reason: `Needs ${minLen}+ letters` };
      if (!word.includes(letter)) return { ok: false, reason: `Must contain ${upper}` };
      return { ok: true, reason: '' };
    },
  };
}

function makeStartsWithRule(minLen, letter, tier) {
  const upper = letter.toUpperCase();
  return {
    id: `len${minLen}_starts_${letter}`,
    tier,
    requiredLetter: letter,
    badge: `STARTS WITH ${upper} · ${minLen}+ LETTERS`,
    hint: `Starts with ${upper} and has ${minLen}+ letters`,
    test(word) {
      if (word[0] !== letter) return { ok: false, reason: `Must start with ${upper}` };
      if (word.length < minLen) return { ok: false, reason: `Needs ${minLen}+ letters` };
      return { ok: true, reason: '' };
    },
  };
}

function makeEndsWithRule(minLen, letter, tier) {
  const upper = letter.toUpperCase();
  return {
    id: `len${minLen}_ends_${letter}`,
    tier,
    requiredLetter: letter,
    badge: `ENDS IN ${upper} · ${minLen}+ LETTERS`,
    hint: `Ends with ${upper} and has ${minLen}+ letters`,
    test(word) {
      if (word[word.length - 1] !== letter) return { ok: false, reason: `Must end in ${upper}` };
      if (word.length < minLen) return { ok: false, reason: `Needs ${minLen}+ letters` };
      return { ok: true, reason: '' };
    },
  };
}

export function buildRulePool() {
  const rules = [];
  const hasLettersEarly = ['n', 'r', 's', 't', 'l', 'c', 'm', 'p', 'd'];
  const hasLettersLate = ['n', 'r', 's', 't', 'l', 'c', 'm', 'p', 'g', 'h', 'b', 'w'];
  const startLetters = ['b', 'c', 'd', 'f', 'g', 'h', 'l', 'm', 'p', 'r', 's', 't', 'w'];
  const endLetters = ['d', 'g', 'l', 'n', 'r', 's', 't', 'y'];

  for (const ch of hasLettersEarly) rules.push(makeHasLetterRule(5, ch, 0));
  for (const ch of hasLettersLate) rules.push(makeHasLetterRule(6, ch, 1));
  for (const ch of hasLettersEarly) rules.push(makeHasLetterRule(7, ch, 2));

  for (const ch of startLetters) rules.push(makeStartsWithRule(5, ch, 0));
  for (const ch of startLetters) rules.push(makeStartsWithRule(6, ch, 1));

  for (const ch of endLetters) rules.push(makeEndsWithRule(5, ch, 0));
  for (const ch of endLetters) rules.push(makeEndsWithRule(6, ch, 2));

  rules.push({
    id: 'len5_double',
    tier: 1,
    requiredLetter: null,
    badge: '5+ LETTERS · DOUBLE LETTER',
    hint: 'At least 5 letters with a doubled letter (like BELL)',
    test(word) {
      if (word.length < 5) return { ok: false, reason: 'Needs 5+ letters' };
      if (!hasDoubleLetter(word)) return { ok: false, reason: 'Needs a double letter' };
      return { ok: true, reason: '' };
    },
  });

  rules.push({
    id: 'len6_double',
    tier: 2,
    requiredLetter: null,
    badge: '6+ LETTERS · DOUBLE LETTER',
    hint: 'At least 6 letters with a doubled letter (like MIRROR)',
    test(word) {
      if (word.length < 6) return { ok: false, reason: 'Needs 6+ letters' };
      if (!hasDoubleLetter(word)) return { ok: false, reason: 'Needs a double letter' };
      return { ok: true, reason: '' };
    },
  });

  rules.push({
    id: 'len5_isogram',
    tier: 0,
    requiredLetter: null,
    badge: '5+ LETTERS · NO REPEAT LETTERS',
    hint: 'At least 5 letters with every letter used only once',
    test(word) {
      if (word.length < 5) return { ok: false, reason: 'Needs 5+ letters' };
      if (!allUniqueLetters(word)) return { ok: false, reason: 'No letter may repeat' };
      return { ok: true, reason: '' };
    },
  });

  rules.push({
    id: 'len6_isogram',
    tier: 2,
    requiredLetter: null,
    badge: '6+ LETTERS · NO REPEAT LETTERS',
    hint: 'At least 6 letters with every letter used only once',
    test(word) {
      if (word.length < 6) return { ok: false, reason: 'Needs 6+ letters' };
      if (!allUniqueLetters(word)) return { ok: false, reason: 'No letter may repeat' };
      return { ok: true, reason: '' };
    },
  });

  rules.push({
    id: 'len6_vowels3',
    tier: 1,
    requiredLetter: null,
    badge: '6+ LETTERS · 3+ VOWELS',
    hint: 'At least 6 letters containing 3 or more vowels (A E I O U)',
    test(word) {
      if (word.length < 6) return { ok: false, reason: 'Needs 6+ letters' };
      if (countVowels(word) < 3) return { ok: false, reason: 'Needs at least 3 vowels' };
      return { ok: true, reason: '' };
    },
  });

  rules.push({
    id: 'len6_consonant_frame',
    tier: 1,
    requiredLetter: null,
    badge: '6+ LETTERS · CONSONANT BOOKENDS',
    hint: 'At least 6 letters, starting and ending with consonants',
    test(word) {
      if (word.length < 6) return { ok: false, reason: 'Needs 6+ letters' };
      if (VOWELS.has(word[0]) || VOWELS.has(word[word.length - 1])) {
        return { ok: false, reason: 'Must start and end with consonants' };
      }
      return { ok: true, reason: '' };
    },
  });

  return rules;
}

export const RULE_POOL = buildRulePool();

export const RULE_FAMILIES = [
  { id: 'has', name: 'ANCHOR LETTER', example: '6+ LETTERS · HAS R', count: RULE_POOL.filter((r) => r.id.includes('_has_')).length },
  { id: 'starts', name: 'PREFIX SEAL', example: 'STARTS WITH M · 5+', count: RULE_POOL.filter((r) => r.id.includes('_starts_')).length },
  { id: 'ends', name: 'SUFFIX SEAL', example: 'ENDS IN D · 5+', count: RULE_POOL.filter((r) => r.id.includes('_ends_')).length },
  { id: 'pattern', name: 'PATTERN VOW', example: 'DOUBLE · ISOGRAM · 3+ VOWELS', count: RULE_POOL.filter((r) => !r.requiredLetter).length },
];

export function evaluateEchoLink(word, prevWord, omenLetters = []) {
  const prevLast = prevWord ? prevWord[prevWord.length - 1] : null;
  const chained = Boolean(prevLast && word[0] === prevLast);
  const testedOmen = omenLetters.filter((ch) => word.includes(ch));
  const ok = chained || testedOmen.length > 0;
  return {
    ok,
    chained,
    prevLast,
    testedOmen,
    reason: ok
      ? ''
      : prevLast
        ? `Echo Link: start with ${prevLast.toUpperCase()} or test 1+ Omen letter`
        : 'Echo Link: test 1+ Omen letter',
  };
}
