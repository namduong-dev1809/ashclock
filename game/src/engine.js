// Core ASHCLOCK state machine: time-loop rewind, persistent curse scars, checkpoints, and guest survival.
import { MAX_MISTAKES_PER_HOUR, MAX_TRIES_PER_HOUR, MAX_WORD_LEN, MIN_WORD_LEN, WORDS_PER_HOUR, getDailySeedNumber } from './config.js';
import { hasAnyLetter, isValidWord } from './dictionary.js';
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
      lastFeedback: {
        kind: 'idle',
        title: 'SPEAK THE VOW',
        detail: 'Type a valid word matching the current rule. Beware hidden curse letters.',
        word: '',
        curseLetter: null,
      },
      rewindInfo: null,
      totalDeaths: 0,
      totalAttempts: 0,
      timelineLog: [],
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

  function recordCurseDiscovery(letter, hourIdx, word) {
    const exists = state.discoveredCurses.some((c) => c.letter === letter && c.hourIndex === hourIdx);
    if (exists) return false;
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

    const curseHit = hasAnyLetter(raw, hour.curses);
    if (curseHit) {
      const isNewScar = recordCurseDiscovery(curseHit, state.hourIndex, raw);
      const guestJustLost = recordMistake(state.hourIndex);
      state.totalDeaths += 1;
      const targetHour = state.night.hours[state.checkpointHour];
      const upperCurse = curseHit.toUpperCase();
      state.draft = '';
      state.lastFeedback = {
        kind: 'cursed',
        title: `CURSED: ${upperCurse}`,
        detail: `"${upper}" broke the vow at ${hour.time}. Rewind to ${targetHour.time}.`,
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
        guestJustLost,
        lostGuestName: guestJustLost ? hour.guest : null,
      };
      state.timelineLog.push({
        kind: 'death',
        loop: state.loop,
        time: hour.time,
        word: upper,
        letter: upperCurse,
      });
      state.screen = 'rewind';
      return { type: 'cursed', word: upper, letter: upperCurse, guestJustLost };
    }

    // Safe word accepted.
    state.wordsByHour[state.hourIndex].push({
      word: raw,
      upper,
      ruleBadge: rule.badge,
      loop: state.loop,
      hourIndex: state.hourIndex,
      time: hour.time,
      room: hour.room,
      guest: hour.guest,
    });
    state.timelineLog.push({
      kind: 'safe',
      loop: state.loop,
      time: hour.time,
      word: upper,
      ruleBadge: rule.badge,
    });
    state.draft = '';

    const completedSlot = state.wordSlot;
    state.wordSlot += 1;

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
        state.lastFeedback = {
          kind: 'safe',
          title: allAlive ? 'DAWN REACHED' : 'VIGIL INCOMPLETE',
          detail: allAlive
            ? `"${upper}" sealed the Bell Tower. All 4 guests survived the night.`
            : `"${upper}" cleared 12 AM, but ${state.guestsLost.filter(Boolean).length} guest(s) perished.`,
          word: upper,
          curseLetter: null,
        };
        return { type: allAlive ? 'victory' : 'defeat', word: upper };
      }

      const nextHour = state.night.hours[state.hourIndex + 1];
      state.hourIndex += 1;
      state.wordSlot = 0;
      state.lastFeedback = {
        kind: unlockedCheckpoint ? 'checkpoint' : 'safe',
        title: unlockedCheckpoint ? `SAFE · CHECKPOINT ${nextHour.time}` : `SAFE · ${hour.time} CLEARED`,
        detail: unlockedCheckpoint
          ? `"${upper}" saved ${hour.guest}. Time anchored at ${nextHour.time} (${nextHour.room}).`
          : `"${upper}" saved ${hour.guest}. Entering ${nextHour.time} (${nextHour.room}).`,
        word: upper,
        curseLetter: null,
      };
      return { type: 'hour_cleared', word: upper, unlockedCheckpoint };
    }

    state.lastFeedback = {
      kind: 'safe',
      title: 'SAFE',
      detail: `"${upper}" held the vow (${completedSlot + 1}/${WORDS_PER_HOUR} at ${hour.time}). One word remains.`,
      word: upper,
      curseLetter: null,
    };
    return { type: 'safe', word: upper };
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
      title: `LOOP ${state.loop} · ${info.targetTime}`,
      detail: `Scar ${info.letter} (${info.diedTime}) etched in memory. Thread past it.`,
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
    return {
      ...state,
      currentHour: hour,
      currentRule: rule,
      savedCount,
      eightWords,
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
