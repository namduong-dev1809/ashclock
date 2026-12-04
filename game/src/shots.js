// Deterministic ?shot= scene stager playing real ASHCLOCK engine rules forward for the 4-shot arc.
import { findMatchingWords, findWordWithLetter, hasAnyLetter, isValidWord } from './dictionary.js';
import { evaluateEchoLink } from './rules.js';

const PILOT_VOCAB = [
  'ember', 'candle', 'lantern', 'marble', 'stormy', 'velvet', 'silver', 'shadow',
  'mirror', 'temple', 'throne', 'trophy', 'chalice', 'winter', 'crimson', 'phantom',
  'dagger', 'goblet', 'keeper', 'cinder', 'shroud', 'warden', 'bright', 'silent',
  'broken', 'hollow', 'pillar', 'chapel', 'belfry', 'glimmer', 'whisper', 'scarlet',
  'garnet', 'hearth', 'tallow', 'parlor', 'mantle', 'chime', 'watch', 'clock',
  'tower', 'raven', 'vault', 'flame', 'stone', 'ivory', 'amber', 'spark',
  'frost', 'night', 'dream', 'light', 'crown', 'sword', 'guard', 'cloak',
  'glass', 'brass', 'pearl', 'storm', 'drift', 'charm', 'vigor', 'valor',
  'mercy', 'craft', 'trail', 'orbit', 'prism', 'quill', 'scroll', 'relic',
  'manor', 'crypt', 'torch', 'marrow', 'timber', 'walnut', 'garland', 'harbor',
  'citadel', 'alchemy', 'compass', 'blanket', 'crystal', 'curtain', 'diagram',
  'emerald', 'feather', 'furnace', 'gallery', 'granite', 'harmony', 'journal',
  'kingdom', 'leather', 'mineral', 'morning', 'mystery', 'orchard', 'paladin',
  'passage', 'pattern', 'pendulum', 'pilgrim', 'platter', 'portico', 'proverb',
  'quarrel', 'remnant', 'saffron', 'scepter', 'shelter', 'shimmer', 'thicket',
  'thunder', 'trumpet', 'twilight', 'verdict', 'whistle', 'witness', 'wreath',
];

function forbiddenFor(snap, hour) {
  return Array.from(new Set([...hour.curses, ...snap.shatteredKeys]));
}

function pickSafeWord(engine, hourIndex, slotIndex, excludeSet, preferEchoChain = false) {
  const snap = engine.getSnapshot();
  const hour = snap.night.hours[hourIndex];
  const rule = hour.rules[slotIndex];
  const forbidden = forbiddenFor(snap, hour);
  const prevWord = slotIndex === 1 && snap.wordsByHour[hourIndex][0] ? snap.wordsByHour[hourIndex][0].word : null;

  const isValidCandidate = (w, requireChain) => {
    if (excludeSet.has(w)) return false;
    if (!isValidWord(w)) return false;
    if (hasAnyLetter(w, forbidden)) return false;
    if (!rule.test(w).ok) return false;
    if (slotIndex === 1) {
      const echo = evaluateEchoLink(w, prevWord, hour.omen.letters);
      if (!echo.ok) return false;
      if (requireChain && !echo.chained) return false;
    }
    return true;
  };

  if (preferEchoChain && slotIndex === 1) {
    for (const w of PILOT_VOCAB) {
      if (isValidCandidate(w, true)) {
        excludeSet.add(w);
        return w;
      }
    }
    const all = findMatchingWords(rule, forbidden, excludeSet, 400);
    const chained = all.find((w) => isValidCandidate(w, true) && w.length >= 5 && w.length <= 8);
    if (chained) {
      excludeSet.add(chained);
      return chained;
    }
  }

  for (const w of PILOT_VOCAB) {
    if (isValidCandidate(w, false)) {
      excludeSet.add(w);
      return w;
    }
  }
  const candidates = findMatchingWords(rule, forbidden, excludeSet, 400);
  const preferred =
    candidates.find((w) => isValidCandidate(w, false) && w.length >= 5 && w.length <= 8) ||
    candidates.find((w) => isValidCandidate(w, false));
  if (!preferred) throw new Error(`No safe word for ${hour.time} slot ${slotIndex}`);
  excludeSet.add(preferred);
  return preferred;
}

function pickCurseWord(engine, hourIndex, slotIndex, curseIndex, excludeSet) {
  const snap = engine.getSnapshot();
  const hour = snap.night.hours[hourIndex];
  const rule = hour.rules[slotIndex];
  const targetCurse = hour.curses[curseIndex] || hour.curses[0];
  const avoid = forbiddenFor(snap, hour).filter((c) => c !== targetCurse);
  const prevWord = slotIndex === 1 && snap.wordsByHour[hourIndex][0] ? snap.wordsByHour[hourIndex][0].word : null;

  const okCurse = (w) => {
    if (excludeSet.has(w)) return false;
    if (!isValidWord(w)) return false;
    if (!w.includes(targetCurse)) return false;
    if (hasAnyLetter(w, avoid)) return false;
    if (!rule.test(w).ok) return false;
    if (slotIndex === 1 && !evaluateEchoLink(w, prevWord, hour.omen.letters).ok) return false;
    return true;
  };

  for (const w of PILOT_VOCAB) {
    if (okCurse(w)) return w;
  }
  const word = findWordWithLetter(rule, targetCurse, avoid, excludeSet);
  if (!word) throw new Error(`No curse word for ${hour.time} letter ${targetCurse}`);
  return word;
}

function clearHourSafely(engine, hourIndex, excludeSet) {
  engine.submitWord(pickSafeWord(engine, hourIndex, 0, excludeSet));
  engine.submitWord(pickSafeWord(engine, hourIndex, 1, excludeSet, true));
}

export function stageShot(name, engine) {
  const snap0 = engine.getSnapshot();
  if (name === 'almanac' || name === 'rules') {
    engine.resetToRules(snap0.seed, false);
    return;
  }

  engine.reset(snap0.seed, false);
  const used = new Set();

  if (name === 'rewind') {
    // Clear 9 PM (unlocks 10 PM CP), clear 10 PM, then trigger 11 PM curse -> dramatic 11 PM -> 10 PM CP rewind!
    clearHourSafely(engine, 0, used);
    clearHourSafely(engine, 1, used);
    engine.submitWord(pickCurseWord(engine, 2, 0, 0, used));
    return;
  }

  if (name === 'cover') {
    // Loop 1: die at 9 PM -> shatter 1st global key -> Loop 2.
    engine.submitWord(pickCurseWord(engine, 0, 0, 0, used));
    engine.completeRewind();

    // Loop 2: clear 9 PM (unlocks 10 PM CP), die at 10 PM -> shatter 2nd global key -> Loop 3.
    clearHourSafely(engine, 0, used);
    engine.submitWord(pickCurseWord(engine, 1, 0, 0, used));
    engine.completeRewind();

    // Loop 3: clear 10 PM, die at 11 PM (re-shatter or 3rd? Keep 2 shattered by hitting 10 PM's shattered key? No, 11 PM curse makes 3 or let's stage Loop 4 with 2 global shattered keys: Loop 1 9PM death, Loop 2 10PM death, Loop 3 10PM clear + 11PM word1 -> actually Loop 3 has 2 shattered keys! If we want Loop 4 with 2 shattered keys, Loop 3 can hit a repeat or let's do Loop 3 with 2 global shattered keys cleanly — wait: prompt says "Loop 4 11 PM, 2/4 saved, 2 global shattered crimson keys": let's clear 9 PM, clear 10 PM, die at 11 PM (shatter #2) -> Loop 4! Let's do:
    // Loop 1: clear 9 PM (unlocks 10 PM CP), die at 10 PM (shatter #1) -> Loop 2.
    // Loop 2: clear 10 PM, die at 11 PM (shatter #2) -> Loop 3.
    // Wait: to be Loop 4 with 2 global shattered keys, we only need 3 rewinds total (e.g. 2 unique shattered + 1 repeat, or 2 unique). Let's do:
    // Actually, let's reset and stage cleanly:
    engine.reset(snap0.seed, false);
    const u = new Set();
    // Loop 1: die at 9 PM (shatter #1) -> Loop 2
    engine.submitWord(pickCurseWord(engine, 0, 0, 0, u));
    engine.completeRewind();
    // Loop 2: clear 9 PM (10 PM CP), die at 10 PM (shatter #2) -> Loop 3
    clearHourSafely(engine, 0, u);
    engine.submitWord(pickCurseWord(engine, 1, 0, 0, u));
    engine.completeRewind();
    // Loop 3: clear 10 PM, speak 1 safe word at 11 PM (clears Omen ✓), then type Echo-Link chained live draft!
    clearHourSafely(engine, 1, u);
    const safe1 = pickSafeWord(engine, 2, 0, u);
    engine.submitWord(safe1);
    const previewWord = pickSafeWord(engine, 2, 1, u, true);
    const partial = previewWord.slice(0, Math.min(5, previewWord.length - 1));
    for (const ch of partial) engine.typeLetter(ch);
    return;
  }

  if (name === 'chronicle' || name === 'victory') {
    // 4-Loop Dawn Victory: Loop 1 ✕ -> Loop 2 ✕ -> Loop 3 ✕ -> Loop 4 ☀ DAWN!
    engine.submitWord(pickCurseWord(engine, 0, 0, 0, used));
    engine.completeRewind();

    clearHourSafely(engine, 0, used);
    engine.submitWord(pickCurseWord(engine, 1, 0, 0, used));
    engine.completeRewind();

    clearHourSafely(engine, 1, used);
    engine.submitWord(pickCurseWord(engine, 2, 0, 0, used));
    engine.completeRewind();

    // Loop 4: clear 10 PM, 11 PM, 12 AM cleanly -> DAWN!
    const loop4Used = new Set(engine.getSnapshot().eightWords.map((w) => w.word));
    clearHourSafely(engine, 1, loop4Used);
    clearHourSafely(engine, 2, loop4Used);
    clearHourSafely(engine, 3, loop4Used);
  }
}
