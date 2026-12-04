// Deterministic Hour Omen Word generator and deduction helpers for ASHCLOCK.
import { getWordList } from './dictionary.js';

// Atmospheric 5-7 letter manor words prioritized as Omen plaques when they contain the hour's curse(s).
const CURATED_OMENS = [
  'lantern', 'chalice', 'phantom', 'crimson', 'shroud', 'belfry', 'garnet', 'tallow',
  'crystal', 'goblet', 'warden', 'cinder', 'thicket', 'marble', 'velvet', 'candle',
  'mirror', 'temple', 'throne', 'shadow', 'silver', 'winter', 'dagger', 'keeper',
  'pillar', 'chapel', 'hearth', 'parlor', 'mantle', 'scroll', 'relics', 'quartz',
  'pendant', 'vesper', 'ember', 'tower', 'raven', 'vault', 'flame', 'stone',
  'ivory', 'amber', 'spark', 'frost', 'night', 'dream', 'light', 'crown',
  'sword', 'guard', 'cloak', 'glass', 'brass', 'pearl', 'storm', 'drift',
  'charm', 'vigor', 'valor', 'mercy', 'craft', 'trail', 'orbit', 'prism',
  'quill', 'manor', 'crypt', 'torch', 'marrow', 'timber', 'walnut', 'harbor',
  'citadel', 'alchemy', 'compass', 'blanket', 'curtain', 'diagram', 'emerald',
  'feather', 'furnace', 'gallery', 'granite', 'harmony', 'journal', 'kingdom',
  'leather', 'mineral', 'morning', 'mystery', 'orchard', 'paladin', 'passage',
  'pattern', 'pilgrim', 'platter', 'portico', 'proverb', 'quarrel', 'remnant',
  'saffron', 'scepter', 'shelter', 'shimmer', 'thunder', 'trumpet', 'verdict',
  'whistle', 'witness', 'wreath', 'whisper', 'scarlet', 'glimmer', 'hollow',
  'broken', 'silent', 'bright', 'watch', 'clock', 'chime', 'trophy', 'stormy',
];

function uniqueLetters(word) {
  const out = [];
  const seen = new Set();
  for (let i = 0; i < word.length; i += 1) {
    const ch = word[i];
    if (!seen.has(ch)) {
      seen.add(ch);
      out.push(ch);
    }
  }
  return out;
}

function containsAll(word, letters) {
  for (let i = 0; i < letters.length; i += 1) {
    if (!word.includes(letters[i])) return false;
  }
  return true;
}

function countOverlap(word, letters) {
  let n = 0;
  for (let i = 0; i < letters.length; i += 1) {
    if (word.includes(letters[i])) n += 1;
  }
  return n;
}

export function pickHourOmenWord(curses, otherCurses, usedOmens, rng) {
  const candidates = [];
  for (const w of CURATED_OMENS) {
    if (w.length < 5 || w.length > 7) continue;
    if (usedOmens.has(w)) continue;
    if (!containsAll(w, curses)) continue;
    const uniq = uniqueLetters(w).length;
    const overlap = countOverlap(w, otherCurses);
    candidates.push({ word: w, score: uniq * 4 - overlap * 6 + rng() * 1.5 });
  }

  if (candidates.length > 0) {
    candidates.sort((a, b) => b.score - a.score);
    const picked = candidates[0].word;
    usedOmens.add(picked);
    return {
      word: picked,
      upper: picked.toUpperCase(),
      letters: uniqueLetters(picked),
    };
  }

  // Fallback to full offline dictionary.
  const list = getWordList();
  let best = null;
  let bestScore = -1e9;
  const start = Math.floor(rng() * list.length);
  const step = 17;
  for (let k = 0; k < list.length; k += 1) {
    const w = list[(start + k * step) % list.length];
    if (w.length < 5 || w.length > 7) continue;
    if (usedOmens.has(w)) continue;
    if (!containsAll(w, curses)) continue;
    const uniq = uniqueLetters(w).length;
    const overlap = countOverlap(w, otherCurses);
    const sc = uniq * 4 - overlap * 6;
    if (sc > bestScore) {
      bestScore = sc;
      best = w;
      if (overlap === 0 && uniq >= 6) break;
    }
  }

  if (!best) {
    throw new Error(`Could not find Omen word for curses ${curses.join(',')}`);
  }
  usedOmens.add(best);
  return {
    word: best,
    upper: best.toUpperCase(),
    letters: uniqueLetters(best),
  };
}

export function getOmenLetterStatus(letter, clearedSet, shatteredSet) {
  if (shatteredSet.has(letter)) return 'shattered';
  if (clearedSet.has(letter)) return 'cleared';
  return 'suspect';
}
