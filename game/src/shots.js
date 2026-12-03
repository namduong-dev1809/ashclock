// Deterministic ?shot= scene stager playing real engine rules forward for screenshots.
import { findMatchingWords, findWordWithLetter, hasAnyLetter, isValidWord } from './dictionary.js';

// Familiar everyday words preferred by the scripted pilot when they satisfy the active rule.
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

function pickSafeWord(hour, slotIndex, excludeSet) {
  const rule = hour.rules[slotIndex];
  for (const w of PILOT_VOCAB) {
    if (excludeSet.has(w)) continue;
    if (!isValidWord(w)) continue;
    if (hasAnyLetter(w, hour.curses)) continue;
    if (rule.test(w).ok) {
      excludeSet.add(w);
      return w;
    }
  }
  const candidates = findMatchingWords(rule, hour.curses, excludeSet, 40);
  const preferred = candidates.find((w) => w.length >= 6 && w.length <= 8) || candidates[0];
  if (!preferred) throw new Error(`No safe word for ${hour.time} slot ${slotIndex}`);
  excludeSet.add(preferred);
  return preferred;
}

function pickCurseWord(hour, slotIndex, curseIndex, excludeSet) {
  const rule = hour.rules[slotIndex];
  const targetCurse = hour.curses[curseIndex] || hour.curses[0];
  const avoid = hour.curses.filter((c) => c !== targetCurse);
  for (const w of PILOT_VOCAB) {
    if (excludeSet.has(w)) continue;
    if (!isValidWord(w)) continue;
    if (!w.includes(targetCurse)) continue;
    if (hasAnyLetter(w, avoid)) continue;
    if (rule.test(w).ok) return w;
  }
  const word = findWordWithLetter(rule, targetCurse, avoid, excludeSet);
  if (!word) throw new Error(`No curse word for ${hour.time} letter ${targetCurse}`);
  return word;
}

function clearHourSafely(engine, hourIndex, excludeSet) {
  const hour = engine.getSnapshot().night.hours[hourIndex];
  engine.submitWord(pickSafeWord(hour, 0, excludeSet));
  engine.submitWord(pickSafeWord(hour, 1, excludeSet));
}

export function stageShot(name, engine) {
  const snap0 = engine.getSnapshot();
  if (name === 'rules') {
    engine.resetToRules(snap0.seed, false);
    return;
  }

  engine.reset(snap0.seed, false);
  const night = engine.getSnapshot().night;
  const used = new Set();

  if (name === 'rewind') {
    // Clear 9 PM to lock the 10 PM checkpoint, then hit 10 PM's curse letter to show the rewind moment.
    clearHourSafely(engine, 0, used);
    const word = pickCurseWord(night.hours[1], 0, 0, used);
    engine.submitWord(word);
    return;
  }

  if (name === 'cover') {
    // Loop 1: die at 9 PM to etch 9 PM scar, rewind to Loop 2.
    engine.submitWord(pickCurseWord(night.hours[0], 0, 0, used));
    engine.completeRewind();

    // Loop 2: clear 9 PM (unlocks 10 PM checkpoint), then die at 10 PM -> rewind to Loop 3.
    clearHourSafely(engine, 0, used);
    engine.submitWord(pickCurseWord(night.hours[1], 0, 0, used));
    engine.completeRewind();

    // Loop 3: clear 10 PM (unlocks 11 PM checkpoint), then die at 11 PM -> rewind to Loop 4.
    clearHourSafely(engine, 1, used);
    engine.submitWord(pickCurseWord(night.hours[2], 0, 0, used));
    engine.completeRewind();

    // Loop 4 at 11 PM: speak 1 safe word, then type a lively partial draft for Word 2!
    const safe1 = pickSafeWord(night.hours[2], 0, used);
    engine.submitWord(safe1);
    const previewWord = pickSafeWord(night.hours[2], 1, used);
    const partial = previewWord.slice(0, Math.min(5, previewWord.length - 1));
    for (const ch of partial) engine.typeLetter(ch);
    return;
  }

  if (name === 'victory') {
    // Play an authentic 5-loop run: learn scars in Loops 1-4, then clear 11 PM + 12 AM to reach Dawn!
    engine.submitWord(pickCurseWord(night.hours[0], 0, 0, used));
    engine.completeRewind();

    clearHourSafely(engine, 0, used);
    engine.submitWord(pickCurseWord(night.hours[1], 0, 0, used));
    engine.completeRewind();

    clearHourSafely(engine, 1, used);
    engine.submitWord(pickCurseWord(night.hours[2], 0, 0, used));
    engine.completeRewind();

    clearHourSafely(engine, 2, used);
    engine.submitWord(pickCurseWord(night.hours[3], 0, 0, used));
    engine.completeRewind();

    // Loop 5: thread 11 PM and 12 AM cleanly with fresh safe words to reach Dawn!
    const loop5Used = new Set(engine.getSnapshot().eightWords.map((w) => w.word));
    clearHourSafely(engine, 2, loop5Used);
    clearHourSafely(engine, 3, loop5Used);
  }
}
