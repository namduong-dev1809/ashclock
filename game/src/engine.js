// Core ASHCLOCK state machine: time-loop rewind, global shattered keys, Hour Omen deduction, Echo Link, and Par grading.
import {
  MAX_MISTAKES_PER_HOUR,
  MAX_TRIES_PER_HOUR,
  MAX_WORD_LEN,
  MIN_WORD_LEN,
  PAR_LOOPS,
  PAR_SHATTERED,
  WORDS_PER_HOUR,
  getDailySeedNumber,
} from './config.js';
import { hasAnyLetter, isValidWord } from './dictionary.js';
import { evaluateEchoLink } from './rules.js';
import { generateNight } from './seed.js';

function emptyHoursArray(factory) {
  return [factory(0), factory(1), factory(2), factory(3)];
}

export function createGameEngine(initialSeed = getDailySeedNumber(), isDaily = true) {
  let state = makeInitialState(initialSeed, isDaily);

  function makeInitialState(seedInput, dailyFlag) {
    const night = generateNight(seedInput, dailyFlag);
    return {
      screen: 'rules',
      previousScreen: 'play',
      seed: night.seed,
      seedLabel: night.seedLabel,
      isDaily: night.isDaily,
      night,
      loop: 1,
      checkpointHour: 0,
      hourIndex: 0,
      wordSlot: 0,
      draft: '',
      wordsByHour: emptyHoursArray(() => []),
      mistakesByHour: [0, 0, 0, 0],
      guestsLost: [false, false, false, false],
      guestsSaved: [false, false, false, false],
      discoveredCurses: [],
      shatteredKeys: [],
      clearedOmenByHour: emptyHoursArray(() => []),
      omenClearsCount: 0,
      repeatShatteredHits: 0,
      echoChainsCount: 0,
      lastFeedback: {
        kind: 'idle',
        title: 'SPEAK THE VOW',
        detail: 'Type a valid word matching the rule. Safe words clear Amber (?) Omen suspects to Sage (✓).',
        word: '',
        curseLetter: null,
      },
      rewindInfo: null,
      totalDeaths: 0,
      totalAttempts: 0,
      timelineLog: [],
      loopHistory: [],
    };
  }

  function currentHour() {
    return state.night.hours[state.hourIndex];
  }

  function currentRule() {
    const rules = currentHour().rules;
    return rules[Math.min(state.wordSlot, rules.length - 1)];
  }

  function allSpokenWordsSet() {
    const set = new Set();
    for (let h = 0; h < state.wordsByHour.length; h += 1) {
      for (const entry of state.wordsByHour[h]) set.add(entry.word);
    }
    return set;
  }

  function activeForbiddenLetters(hourIdx) {
    const set = new Set(state.night.hours[hourIdx].curses);
    for (const ch of state.shatteredKeys) set.add(ch);
    return Array.from(set);
  }

  function recordCurseDiscovery(letter, hourIdx, word) {
    const alreadyShattered = state.shatteredKeys.includes(letter);
    if (!alreadyShattered) {
      state.shatteredKeys.push(letter);
      const hour = state.night.hours[hourIdx];
      state.discoveredCurses.push({
        letter,
        hourIndex: hourIdx,
        time: hour.time,
        shortTime: hour.shortTime,
        room: hour.room,
        loop: state.loop,
        word: word.toUpperCase(),
      });
      return true;
    }
    return false;
  }

  function clearOmenLettersFromSafeWord(hourIdx, word) {
    const hour = state.night.hours[hourIdx];
    const cleared = state.clearedOmenByHour[hourIdx];
    const newlyCleared = [];
    for (const ch of hour.omen.letters) {
      if (word.includes(ch) && !cleared.includes(ch) && !state.shatteredKeys.includes(ch)) {
        cleared.push(ch);
        newlyCleared.push(ch.toUpperCase());
        state.omenClearsCount += 1;
      }
    }
    return newlyCleared;
  }

  function recordMistake(hourIdx) {
    state.mistakesByHour[hourIdx] += 1;
    if (state.mistakesByHour[hourIdx] > MAX_MISTAKES_PER_HOUR && !state.guestsLost[hourIdx]) {
      state.guestsLost[hourIdx] = true;
      return true;
    }
    return false;
  }

  function getHourTriesUsed(hourIdx) {
    return state.mistakesByHour[hourIdx] + state.wordsByHour[hourIdx].length;
  }

  function getHourCandlesLeft(hourIdx) {
    return Math.max(0, MAX_MISTAKES_PER_HOUR - state.mistakesByHour[hourIdx]);
  }

  function computeGrade(savedCount, avoidableShattered) {
    if (savedCount < state.night.hours.length) return 'C';
    if (state.loop <= PAR_LOOPS && avoidableShattered === 0) return 'S';
    if (state.loop <= PAR_LOOPS + 1) return 'A';
    if (state.loop <= PAR_LOOPS + 2) return 'B';
    return 'C';
  }

  function startPlay() {
    state.screen = 'play';
    return { type: 'start' };
  }

  function openRules() {
    if (state.screen === 'rules') return { type: 'noop' };
    state.previousScreen = state.screen;
    state.screen = 'rules';
    return { type: 'rules_open' };
  }

  function closeRules() {
    if (state.screen !== 'rules') return { type: 'noop' };
    state.screen = state.previousScreen || 'play';
    return { type: 'rules_close' };
  }

  function typeLetter(rawChar) {
    if (state.screen !== 'play') return { type: 'noop' };
    const ch = String(rawChar || '').toUpperCase();
    if (!/^[A-Z]$/.test(ch)) return { type: 'noop' };
    if (state.draft.length >= MAX_WORD_LEN) return { type: 'full' };
    state.draft += ch;
    return { type: 'input', draft: state.draft };
  }

  function backspace() {
    if (state.screen !== 'play' || state.draft.length === 0) return { type: 'noop' };
    state.draft = state.draft.slice(0, -1);
    return { type: 'input', draft: state.draft };
  }

  function clearDraft() {
    if (state.screen !== 'play') return { type: 'noop' };
    state.draft = '';
    return { type: 'input', draft: '' };
  }

  function submitWord(explicitWord) {
    if (state.screen !== 'play') return { type: 'noop' };
    const raw = (explicitWord !== undefined ? String(explicitWord) : state.draft).trim().toLowerCase();
    const upper = raw.toUpperCase();
    const hour = currentHour();
    const rule = currentRule();

    if (raw.length < MIN_WORD_LEN || !/^[a-z]+$/.test(raw)) {
      state.lastFeedback = {
        kind: 'invalid',
        title: 'NOT A WORD',
        detail: `Speak ${MIN_WORD_LEN}–${MAX_WORD_LEN} letters from the manor lexicon.`,
        word: upper,
        curseLetter: null,
      };
      return { type: 'invalid', word: upper };
    }

    if (!isValidWord(raw)) {
      state.lastFeedback = {
        kind: 'invalid',
        title: 'NOT A WORD',
        detail: `"${upper}" is not in the offline English lexicon. No try lost.`,
        word: upper,
        curseLetter: null,
      };
      return { type: 'invalid', word: upper };
    }

    state.totalAttempts += 1;

    if (allSpokenWordsSet().has(raw)) {
      const guestJustLost = recordMistake(state.hourIndex);
      state.draft = '';
      state.lastFeedback = {
        kind: 'rule',
        title: 'RULE MISSED',
        detail: `"${upper}" was already spoken tonight.${guestJustLost ? ` ${hour.guest} was lost!` : ''}`,
        word: upper,
        curseLetter: null,
      };
      return { type: 'rule_missed', word: upper, guestJustLost };
    }

    const check = rule.test(raw);
    if (!check.ok) {
      const guestJustLost = recordMistake(state.hourIndex);
      state.draft = '';
      state.lastFeedback = {
        kind: 'rule',
        title: 'RULE MISSED',
        detail: `"${upper}" — ${check.reason}.${guestJustLost ? ` ${hour.guest} was lost!` : ''}`,
        word: upper,
        curseLetter: null,
      };
      return { type: 'rule_missed', word: upper, reason: check.reason, guestJustLost };
    }

    // Slot-2 Echo Link check: must chain from Word 1's last letter OR test 1+ Omen letter.
    let echoInfo = null;
    if (state.wordSlot === 1) {
      const prevEntry = state.wordsByHour[state.hourIndex][0];
      echoInfo = evaluateEchoLink(raw, prevEntry ? prevEntry.word : null, hour.omen.letters);
      if (!echoInfo.ok) {
        const guestJustLost = recordMistake(state.hourIndex);
        state.draft = '';
        state.lastFeedback = {
          kind: 'rule',
          title: 'ECHO LINK MISSED',
          detail: `"${upper}" — ${echoInfo.reason}.${guestJustLost ? ` ${hour.guest} was lost!` : ''}`,
          word: upper,
          curseLetter: null,
        };
        return { type: 'rule_missed', word: upper, reason: echoInfo.reason, guestJustLost };
      }
    }

    // Global Shattered Keys + Current Hour Curse check.
    const forbidden = activeForbiddenLetters(state.hourIndex);
    const curseHit = hasAnyLetter(raw, forbidden);
    if (curseHit) {
      const wasAlreadyShattered = state.shatteredKeys.includes(curseHit);
      const isNewScar = recordCurseDiscovery(curseHit, state.hourIndex, raw);
      if (wasAlreadyShattered) state.repeatShatteredHits += 1;
      const guestJustLost = recordMistake(state.hourIndex);
      state.totalDeaths += 1;
      const targetHour = state.night.hours[state.checkpointHour];
      const upperCurse = curseHit.toUpperCase();
      state.draft = '';
      state.lastFeedback = {
        kind: 'cursed',
        title: `SHATTERED: ${upperCurse}`,
        detail: wasAlreadyShattered
          ? `"${upper}" struck already-shattered key ${upperCurse}. Rewind to ${targetHour.time}.`
          : `"${upper}" broke the ${hour.time} vow. Key ${upperCurse} shattered globally — rewind to ${targetHour.time}.`,
        word: upper,
        curseLetter: upperCurse,
      };
      state.rewindInfo = {
        letter: upperCurse,
        word: upper,
        diedHourIndex: state.hourIndex,
        diedTime: hour.time,
        diedRoom: hour.room,
        targetHourIndex: state.checkpointHour,
        targetTime: targetHour.time,
        targetRoom: targetHour.room,
        nextLoop: state.loop + 1,
        isNewScar,
        wasAlreadyShattered,
        guestJustLost,
        lostGuestName: guestJustLost ? hour.guest : null,
      };
      state.timelineLog.push({
        kind: 'death',
        loop: state.loop,
        time: hour.time,
        word: upper,
        letter: upperCurse,
        wasAlreadyShattered,
      });
      state.loopHistory.push({
        loop: state.loop,
        outcome: 'death',
        hourIndex: state.hourIndex,
        time: hour.time,
        room: hour.room,
        word: upper,
        letter: upperCurse,
        targetTime: targetHour.time,
        avoidable: wasAlreadyShattered,
      });
      state.screen = 'rewind';
      return { type: 'cursed', word: upper, letter: upperCurse, guestJustLost, wasAlreadyShattered };
    }

    // Safe word accepted: clear overlapping Hour Omen letters to Sage ✓.
    const newlyCleared = clearOmenLettersFromSafeWord(state.hourIndex, raw);
    const echoChained = Boolean(echoInfo && echoInfo.chained);
    if (echoChained) state.echoChainsCount += 1;

    state.wordsByHour[state.hourIndex].push({
      word: raw,
      upper,
      ruleBadge: rule.badge,
      loop: state.loop,
      hourIndex: state.hourIndex,
      time: hour.time,
      room: hour.room,
      guest: hour.guest,
      echoChained,
      clearedOmen: newlyCleared,
    });
    state.timelineLog.push({
      kind: 'safe',
      loop: state.loop,
      time: hour.time,
      word: upper,
      ruleBadge: rule.badge,
      echoChained,
      clearedOmen: newlyCleared,
    });
    state.draft = '';

    const completedSlot = state.wordSlot;
    state.wordSlot += 1;

    const omenSuffix = newlyCleared.length > 0 ? ` Cleared Omen: ${newlyCleared.join(', ')} ✓.` : '';

    if (state.wordSlot >= WORDS_PER_HOUR) {
      if (!state.guestsLost[state.hourIndex]) {
        state.guestsSaved[state.hourIndex] = true;
      }
      const unlockedCheckpoint = hour.checkpointAfter && state.checkpointHour < state.hourIndex + 1;
      if (unlockedCheckpoint) {
        state.checkpointHour = state.hourIndex + 1;
      }

      if (state.hourIndex === state.night.hours.length - 1) {
        const allAlive = state.guestsLost.every((lost) => !lost);
        state.screen = allAlive ? 'victory' : 'defeat';
        state.loopHistory.push({
          loop: state.loop,
          outcome: allAlive ? 'dawn' : 'broken',
          hourIndex: state.hourIndex,
          time: 'DAWN',
          room: hour.room,
          word: upper,
          letter: null,
          targetTime: null,
          avoidable: false,
        });
        state.lastFeedback = {
          kind: 'safe',
          title: allAlive ? 'DAWN REACHED' : 'VIGIL INCOMPLETE',
          detail: allAlive
            ? `"${upper}" sealed the Bell Tower. All 4 guests survived.${omenSuffix}`
            : `"${upper}" cleared 12 AM, but ${state.guestsLost.filter(Boolean).length} guest(s) perished.`,
          word: upper,
          curseLetter: null,
        };
        return { type: allAlive ? 'victory' : 'defeat', word: upper, newlyCleared };
      }

      const nextHour = state.night.hours[state.hourIndex + 1];
      state.hourIndex += 1;
      state.wordSlot = 0;
      state.lastFeedback = {
        kind: unlockedCheckpoint ? 'checkpoint' : 'safe',
        title: unlockedCheckpoint ? `SAFE · CHECKPOINT ${nextHour.time}` : `SAFE · ${hour.time} CLEARED`,
        detail: unlockedCheckpoint
          ? `"${upper}" saved ${hour.guest}. Time anchored at ${nextHour.time}.${omenSuffix}`
          : `"${upper}" saved ${hour.guest}. Entering ${nextHour.time}.${omenSuffix}`,
        word: upper,
        curseLetter: null,
      };
      return { type: 'hour_cleared', word: upper, unlockedCheckpoint, newlyCleared };
    }

    state.lastFeedback = {
      kind: 'safe',
      title: 'SAFE',
      detail: `"${upper}" held (${completedSlot + 1}/${WORDS_PER_HOUR}).${omenSuffix} Chain from "${upper[upper.length - 1]}" or test an Omen letter.`,
      word: upper,
      curseLetter: null,
    };
    return { type: 'safe', word: upper, newlyCleared };
  }

  function completeRewind() {
    if (state.screen !== 'rewind') return { type: 'noop' };
    const info = state.rewindInfo;
    state.loop += 1;
    state.hourIndex = state.checkpointHour;
    state.wordSlot = 0;
    state.draft = '';
    for (let h = state.checkpointHour; h < state.wordsByHour.length; h += 1) {
      state.wordsByHour[h] = [];
      state.guestsSaved[h] = false;
    }
    state.rewindInfo = null;
    state.screen = 'play';
    state.lastFeedback = {
      kind: 'checkpoint',
      title: `LOOP ${state.loop} · ${info.targetTime} CP`,
      detail: `Key ${info.letter} shattered globally. Thread past it using the Omen plaque.`,
      word: info.word,
      curseLetter: info.letter,
    };
    return { type: 'rewound', loop: state.loop, targetHourIndex: state.checkpointHour };
  }

  function reset(newSeed = state.seed, dailyFlag = false) {
    state = makeInitialState(newSeed, dailyFlag);
    state.screen = 'play';
    return { type: 'reset', seed: state.seed };
  }

  function resetToRules(newSeed = state.seed, dailyFlag = state.isDaily) {
    state = makeInitialState(newSeed, dailyFlag);
    state.screen = 'rules';
    return { type: 'reset_rules', seed: state.seed };
  }

  function getSnapshot() {
    const hour = currentHour();
    const rule = currentRule();
    const savedCount = state.night.hours.reduce((acc, _h, idx) => acc + (state.guestsLost[idx] ? 0 : 1), 0);
    const eightWords = state.wordsByHour.flat();
    const totalCandlesLeft = state.night.hours.reduce((acc, _h, idx) => acc + getHourCandlesLeft(idx), 0);
    const avoidableShatteredKeys = state.repeatShatteredHits + Math.max(0, state.shatteredKeys.length - PAR_SHATTERED);
    const grade = computeGrade(savedCount, avoidableShatteredKeys);
    const slot1Word = state.wordsByHour[state.hourIndex][0] || null;

    return {
      ...state,
      currentHour: hour,
      currentRule: rule,
      slot1Word,
      savedCount,
      eightWords,
      totalCandlesLeft,
      parLoops: PAR_LOOPS,
      parShattered: PAR_SHATTERED,
      avoidableShatteredKeys,
      grade,
      maxTriesPerHour: MAX_TRIES_PER_HOUR,
      maxMistakesPerHour: MAX_MISTAKES_PER_HOUR,
      hourTriesUsed: state.night.hours.map((_h, idx) => getHourTriesUsed(idx)),
      hourCandlesLeft: state.night.hours.map((_h, idx) => getHourCandlesLeft(idx)),
    };
  }

  return {
    startPlay,
    openRules,
    closeRules,
    typeLetter,
    backspace,
    clearDraft,
    submitWord,
    completeRewind,
    reset,
    resetToRules,
    getSnapshot,
  };
}
