// Offline English lexicon backed by a Set for O(1) validation and solvability checks.
import { WORD_DATA } from '../vendor/words.min.js';

const WORD_LIST = WORD_DATA.split(' ');
const WORD_SET = new Set(WORD_LIST);

export function isValidWord(word) {
  if (typeof word !== 'string') return false;
  return WORD_SET.has(word.toLowerCase());
}

export function getDictionarySize() {
  return WORD_SET.size;
}

export function getWordList() {
  return WORD_LIST;
}

export function hasAnyLetter(word, letters) {
  for (let i = 0; i < letters.length; i += 1) {
    if (word.includes(letters[i])) return letters[i];
  }
  return null;
}

export function countMatchingWords(rule, forbiddenLetters = [], limit = 60) {
  let count = 0;
  for (let i = 0; i < WORD_LIST.length; i += 1) {
    const w = WORD_LIST[i];
    if (hasAnyLetter(w, forbiddenLetters)) continue;
    if (rule.test(w).ok) {
      count += 1;
      if (count >= limit) return count;
    }
  }
  return count;
}

export function findMatchingWords(rule, forbiddenLetters = [], excludeSet = null, limit = 12) {
  const out = [];
  for (let i = 0; i < WORD_LIST.length; i += 1) {
    const w = WORD_LIST[i];
    if (excludeSet && excludeSet.has(w)) continue;
    if (hasAnyLetter(w, forbiddenLetters)) continue;
    if (rule.test(w).ok) {
      out.push(w);
      if (out.length >= limit) break;
    }
  }
  return out;
}

export function findWordWithLetter(rule, requiredCurse, avoidLetters = [], excludeSet = null) {
  for (let i = 0; i < WORD_LIST.length; i += 1) {
    const w = WORD_LIST[i];
    if (w.length < 5 || w.length > 8) continue;
    if (excludeSet && excludeSet.has(w)) continue;
    if (!w.includes(requiredCurse)) continue;
    if (hasAnyLetter(w, avoidLetters)) continue;
    if (rule.test(w).ok) return w;
  }
  for (let i = 0; i < WORD_LIST.length; i += 1) {
    const w = WORD_LIST[i];
    if (excludeSet && excludeSet.has(w)) continue;
    if (!w.includes(requiredCurse)) continue;
    if (hasAnyLetter(w, avoidLetters)) continue;
    if (rule.test(w).ok) return w;
  }
  return null;
}
