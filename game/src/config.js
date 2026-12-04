// Core manor configuration, vigil hours, guest roster, and gameplay limits for ASHCLOCK.

export const GAME_TITLE = 'ASHCLOCK';
export const GAME_SUBTITLE = 'Cinderhall Night Vigil';

export const WORDS_PER_HOUR = 2;
export const MAX_TRIES_PER_HOUR = 5;
export const MAX_MISTAKES_PER_HOUR = MAX_TRIES_PER_HOUR - WORDS_PER_HOUR;
export const MIN_WORD_LEN = 3;
export const MAX_WORD_LEN = 12;
export const PAR_LOOPS = 3;
export const PAR_SHATTERED = 2;

export const KEYBOARD_ROWS = [
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
  ['ENTER', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', 'BACK'],
];

export const VIGIL_HOURS = [
  {
    id: 0,
    time: '9 PM',
    shortTime: '9P',
    room: 'Courtyard',
    guest: 'Lady Corvus',
    role: 'Steward',
    curseCount: 1,
    checkpointAfter: true,
    portrait: 'corvus',
  },
  {
    id: 1,
    time: '10 PM',
    shortTime: '10P',
    room: 'Banquet',
    guest: 'Lord Vance',
    role: 'Alchemist',
    curseCount: 1,
    checkpointAfter: false,
    portrait: 'vance',
  },
  {
    id: 2,
    time: '11 PM',
    shortTime: '11P',
    room: 'Gallery',
    guest: 'Dame Mireille',
    role: 'Archivist',
    curseCount: 2,
    checkpointAfter: false,
    portrait: 'mireille',
  },
  {
    id: 3,
    time: '12 AM',
    shortTime: '12A',
    room: 'Bell Tower',
    guest: 'Father Thorne',
    role: 'Bellkeeper',
    curseCount: 2,
    checkpointAfter: false,
    portrait: 'thorne',
  },
];

export function getDailySeedNumber(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return Number(`${y}${m}${d}`);
}
