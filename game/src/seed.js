// Deterministic PRNG and globally solvable night generator for ASHCLOCK seeds.
import { VIGIL_HOURS, WORDS_PER_HOUR, getDailySeedNumber } from './config.js';
import { countMatchingWords } from './dictionary.js';
import { pickHourOmenWord } from './omen.js';
import { RULE_POOL } from './rules.js';

const HIGH_FREQ_CURSES = ['a', 'e', 'i', 'o', 'r', 's', 't', 'n'];
const MID_FREQ_CURSES = ['l', 'd', 'c', 'u', 'm', 'p', 'g', 'h', 'b'];
const MIN_SOLUTIONS_GLOBAL = 30;

export function normalizeSeed(raw) {
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    return (Math.abs(Math.trunc(raw)) % 99999999) || 1;
  }
  const text = String(raw ?? '').trim();
  if (/^\d+$/.test(text)) {
    return (Math.abs(Number(text)) % 99999999) || 1;
  }
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 99999999) || 1;
}

export function createRng(seed) {
  let state = (normalizeSeed(seed) >>> 0) || 1;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleWithRng(items, rng) {
  const arr = items.slice();
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

export function randomSeedNumber() {
  return 1000 + Math.floor(Math.random() * 900000);
}

export function formatSeedLabel(seed, isDaily = false) {
  return isDaily ? `DAILY #${seed}` : `SEED #${seed}`;
}

export function generateNight(seedInput, isDaily = false) {
  const seed = seedInput === undefined || seedInput === null ? getDailySeedNumber() : normalizeSeed(seedInput);
  const rng = createRng(seed);

  const highPool = shuffleWithRng(HIGH_FREQ_CURSES, rng);
  const midPool = shuffleWithRng(MID_FREQ_CURSES, rng);
  const usedCurses = new Set();

  // Phase 1: Assign distinct curse letters to all 4 hours first so global shattered-key solvability is guaranteed.
  const hourCursesList = VIGIL_HOURS.map((hourMeta, hourIndex) => {
    const curses = [];
    if (hourMeta.curseCount === 1) {
      const candidate = highPool.find((ch) => !usedCurses.has(ch)) ?? highPool[hourIndex % highPool.length];
      curses.push(candidate);
      usedCurses.add(candidate);
    } else {
      const first = highPool.find((ch) => !usedCurses.has(ch)) ?? highPool[hourIndex % highPool.length];
      usedCurses.add(first);
      const second = midPool.find((ch) => ch !== first && !usedCurses.has(ch)) ?? midPool[hourIndex % midPool.length];
      usedCurses.add(second);
      curses.push(first, second);
    }
    return curses;
  });

  const allNightCurses = Array.from(usedCurses);
  const usedRuleIds = new Set();
  const usedOmens = new Set();

  // Phase 2: Pick deterministic Omen words and globally solvable rules for every hour.
  const hours = VIGIL_HOURS.map((hourMeta, hourIndex) => {
    const curses = hourCursesList[hourIndex];
    const otherCurses = allNightCurses.filter((ch) => !curses.includes(ch));
    const omen = pickHourOmenWord(curses, otherCurses, usedOmens, rng);

    const desiredTiers = hourIndex === 0 ? [0] : hourIndex === 1 ? [0, 1] : hourIndex === 2 ? [1, 2] : [1, 2];
    const shuffledRules = shuffleWithRng(RULE_POOL, rng);
    const orderedCandidates = [
      ...shuffledRules.filter((r) => desiredTiers.includes(r.tier)),
      ...shuffledRules.filter((r) => !desiredTiers.includes(r.tier)),
    ];

    const pickedRules = [];
    for (const rule of orderedCandidates) {
      if (pickedRules.length >= WORDS_PER_HOUR) break;
      if (usedRuleIds.has(rule.id)) continue;
      // Never require any letter that could be globally shattered during the night.
      if (rule.requiredLetter && usedCurses.has(rule.requiredLetter)) continue;
      if (pickedRules.some((p) => p.requiredLetter && p.requiredLetter === rule.requiredLetter)) continue;
      // Must remain solvable even if ALL night curses are globally shattered!
      if (countMatchingWords(rule, allNightCurses, MIN_SOLUTIONS_GLOBAL) < MIN_SOLUTIONS_GLOBAL) continue;
      pickedRules.push(rule);
      usedRuleIds.add(rule.id);
    }

    if (pickedRules.length < WORDS_PER_HOUR) {
      throw new Error(`Seed ${seed} hour ${hourIndex} could not find ${WORDS_PER_HOUR} globally solvable rules`);
    }

    return {
      ...hourMeta,
      curses,
      omen,
      rules: pickedRules,
    };
  });

  return {
    seed,
    isDaily,
    seedLabel: formatSeedLabel(seed, isDaily),
    allNightCurses,
    hours,
  };
}
