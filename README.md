[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/namduong-dev1809/ashclock/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/namduong-dev1809/ashclock/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

Entry for the make.fun bounty [Build a Word Game People Want to Play](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01).

# ASHCLOCK — Cinderhall Night Vigil

A self-contained, offline time-loop wordplay game built for desktop Chrome.

## The Wordplay Twist

You are an envoy bound to **Cinderhall**, a cliffside manor during one night vigil (**9 PM** to **12 AM**). Speak **8 valid English words** (2 per hour) to save all 4 manor guests before dawn.

Each hour hides **1–2 Curse Letters** fixed by the seed. Speak a valid word containing one and you die instantly — the bell tolls backward to your last checkpoint (**10 PM** after clearing 9 PM; **11 PM** after clearing 10 PM), advancing the loop counter. Only your memory survives: every fatal letter stays **scarred in crimson** on the on-screen keyboard and Memory Ledger across all later loops.

## Rules

- **4 Hours, 8 Unique Words:** 9 PM Courtyard (Lady Corvus), 10 PM Banquet (Lord Vance), 11 PM Gallery (Dame Mireille), 12 AM Bell Tower (Father Thorne). Every slot displays a visible structural rule (e.g., `6+ LETTERS · HAS N`, `5+ LETTERS · DOUBLE LETTER`). No word may be repeated in the same night.
- **Instant Feedback:** Every guess prints `SAFE`, `CURSED: <LETTER>`, `RULE MISSED`, or `NOT A WORD`.
- **Guest Vigil Candles:** Each hour allows at most **5 tries** (2 safe words + 3 mistakes/deaths). Exceeding 5 tries snuffs that guest's candles and loses them for the night; reach dawn with all 4 guests alive to win.
- **Seeds & Offline Lexicon:** Supports Daily Seed, fixed seeds, and random seeds, validated offline against a 60,540-word English dictionary (`game/vendor/words.min.js`) with zero network requests.

## Controls

- **Keyboard:** `A–Z` to type, `Enter` to speak word or confirm rewind, `Backspace` to delete, `Esc` to open/close Rules.
- **Mouse:** Click keys on the on-screen curse-scarred keyboard, or use the top bar buttons (`RULES`, `RESTART`, `NEW SEED`, `SOUND`).

## Run Locally

```bash
node serve.ts
# Open http://localhost:8080
```
