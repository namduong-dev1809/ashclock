// Deterministic PRNG and solvable night generator for ASHCLOCK seeds.
import { VIGIL_HOURS, WORDS_PER_HOUR, getDailySeedNumber } from './config.js';
import { countMatchingWords } from './dictionary.js';
import { RULE_POOL } from './rules.js';

const HIGH_FREQ_CURSES = ['a', 'e', 'i', 'o', 'r', 's', 't', 'n'];
const MID_FREQ_CURSES = ['l', 'd', 'c', 'u', 'm', 'p', 'g', 'h', 'b'];
const MIN_SOLUTIONS_PER_SLOT = 50;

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
  const usedSingleCurses = new Set();
  const usedRuleIds = new Set();

  const hours = VIGIL_HOURS.map((hourMeta, hourIndex) => {
    const curses = [];
    if (hourMeta.curseCount === 1) {
      const candidate = highPool.find((ch) => !usedSingleCurses.has(ch)) ?? highPool[hourIndex % highPool.length];
      curses.push(candidate);
      usedSingleCurses.add(candidate);
    } else {
      const first = highPool.find((ch) => !usedSingleCurses.has(ch)) ?? highPool[hourIndex % highPool.length];
      usedSingleCurses.add(first);
      const second = midPool.find((ch) => ch !== first && !usedSingleCurses.has(ch)) ?? midPool[hourIndex % midPool.length];
      usedSingleCurses.add(second);
      curses.push(first, second);
    }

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
      if (rule.requiredLetter && curses.includes(rule.requiredLetter)) continue;
      if (pickedRules.some((p) => p.requiredLetter && p.requiredLetter === rule.requiredLetter)) continue;
      if (countMatchingWords(rule, curses, MIN_SOLUTIONS_PER_SLOT) < MIN_SOLUTIONS_PER_SLOT) continue;
      pickedRules.push(rule);
      usedRuleIds.add(rule.id);
    }

    if (pickedRules.length < WORDS_PER_HOUR) {
      throw new Error(`Seed ${seed} hour ${hourIndex} could not find ${WORDS_PER_HOUR} solvable rules`);
    }

    return {
      ...hourMeta,
      curses,
      rules: pickedRules,
    };
  });

  return {
    seed,
    isDaily,
    seedLabel: formatSeedLabel(seed, isDaily),
    hours,
  };
}
