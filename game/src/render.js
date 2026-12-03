// Full DOM renderer for ASHCLOCK: clock bar, guest portraits, rule plaque, scarred keyboard, ledger, and modals.
import { GAME_SUBTITLE, GAME_TITLE, KEYBOARD_ROWS, MAX_MISTAKES_PER_HOUR, WORDS_PER_HOUR } from './config.js';
import { renderCandlePipsHtml, renderClockCrestSvg, renderGuestPortraitSvg } from './portraits.js';

function escapeHtml(text) {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildScarMap(discoveredCurses) {
  const map = new Map();
  for (const scar of discoveredCurses) {
    const key = scar.letter.toUpperCase();
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(scar);
  }
  return map;
}

function renderHourTracker(snap) {
  return snap.night.hours
    .map((hour, idx) => {
      const isCurrent = idx === snap.hourIndex && snap.screen !== 'victory' && snap.screen !== 'defeat';
      const isCleared = snap.wordsByHour[idx].length >= WORDS_PER_HOUR;
      const isLost = snap.guestsLost[idx];
      const cls = [
        'hour-node',
        isCurrent ? 'current' : '',
        isCleared ? 'cleared' : '',
        isLost ? 'lost' : '',
      ]
        .filter(Boolean)
        .join(' ');
      const wordsCount = snap.wordsByHour[idx].length;
      const dots = Array.from({ length: WORDS_PER_HOUR }, (_, s) => {
        const filled = s < wordsCount;
        const active = isCurrent && s === snap.wordSlot;
        return `<span class="slot-dot ${filled ? 'filled' : ''} ${active ? 'active' : ''}"></span>`;
      }).join('');
      const cpTag = hour.checkpointAfter
        ? `<div class="cp-connector ${snap.checkpointHour > idx ? 'unlocked' : ''}" title="Checkpoint after ${hour.time}"><span>CP</span></div>`
        : idx < snap.night.hours.length - 1
          ? '<div class="cp-connector plain"></div>'
          : '';
      return `
        <div class="${cls}">
          <div class="hour-node-top">
            <span class="hour-time">${hour.time}</span>
            <span class="slot-dots">${dots}</span>
          </div>
          <span class="hour-room">${hour.room}</span>
        </div>
        ${cpTag}
      `;
    })
    .join('');
}

function renderGuestsRow(snap) {
  return snap.night.hours
    .map((hour, idx) => {
      const isLost = snap.guestsLost[idx];
      const isSaved = snap.guestsSaved[idx] || (snap.screen === 'victory' && !isLost);
      const isActive = idx === snap.hourIndex && snap.screen !== 'victory' && snap.screen !== 'defeat';
      const status = isLost ? 'lost' : isSaved ? 'saved' : isActive ? 'active' : 'waiting';
      const statusLabel = isLost
        ? 'LOST'
        : isSaved
          ? 'SAVED'
          : isActive
            ? 'ACTIVE'
            : hour.time;
      const tries = snap.hourTriesUsed[idx];
      const candles = snap.hourCandlesLeft[idx];
      return `
        <article class="guest-card status-${status}">
          ${renderGuestPortraitSvg(hour.portrait, status)}
          <div class="guest-meta">
            <div class="guest-name-row">
              <strong class="guest-name">${escapeHtml(hour.guest)}</strong>
              <span class="guest-badge badge-${status}">${statusLabel}</span>
            </div>
            <div class="guest-sub">${escapeHtml(hour.room)} · ${escapeHtml(hour.role)}</div>
            <div class="guest-pressure">
              <div class="candles-wrap">${renderCandlePipsHtml(candles, MAX_MISTAKES_PER_HOUR)}</div>
              <span class="tries-label">TRIES ${tries}/${snap.maxTriesPerHour}</span>
            </div>
          </div>
        </article>
      `;
    })
    .join('');
}

function renderDraftTiles(snap, scarMap) {
  const letters = snap.draft.split('');
  const slotCount = Math.max(7, Math.min(12, letters.length + 1));
  const tiles = [];
  for (let i = 0; i < slotCount; i += 1) {
    const ch = letters[i] || '';
    const scars = ch ? scarMap.get(ch) || [] : [];
    const hitsActiveCurse = scars.some((s) => s.hourIndex === snap.hourIndex);
    const cls = [
      'letter-tile',
      ch ? 'filled' : 'empty',
      i === letters.length ? 'cursor' : '',
      hitsActiveCurse ? 'scar-warn' : '',
    ]
      .filter(Boolean)
      .join(' ');
    tiles.push(`<div class="${cls}">${escapeHtml(ch)}</div>`);
  }
  return tiles.join('');
}

function renderSpokenSlots(snap) {
  const spoken = snap.wordsByHour[snap.hourIndex];
  return [0, 1]
    .map((slotIdx) => {
      const entry = spoken[slotIdx];
      const isCurrent = slotIdx === snap.wordSlot;
      if (entry) {
        return `
          <div class="spoken-chip done">
            <span class="spoken-num">${slotIdx + 1}</span>
            <strong class="spoken-word">${escapeHtml(entry.upper)}</strong>
            <span class="spoken-check">SAFE</span>
          </div>
        `;
      }
      return `
        <div class="spoken-chip ${isCurrent ? 'active' : 'pending'}">
          <span class="spoken-num">${slotIdx + 1}</span>
          <span class="spoken-placeholder">${isCurrent ? 'SPEAKING NOW' : 'NEXT VOW'}</span>
        </div>
      `;
    })
    .join('');
}

function renderKeyboard(snap, scarMap) {
  const draftUpper = snap.draft.toUpperCase();
  return KEYBOARD_ROWS.map((row) => {
    const keysHtml = row
      .map((key) => {
        if (key === 'ENTER') {
          return `<button type="button" class="key-btn key-wide key-enter" data-key="ENTER">SPEAK ↵</button>`;
        }
        if (key === 'BACK') {
          return `<button type="button" class="key-btn key-wide key-back" data-key="BACK">DEL</button>`;
        }
        const scars = scarMap.get(key) || [];
        const isCurrentCurse = scars.some((s) => s.hourIndex === snap.hourIndex);
        const isAnyScar = scars.length > 0;
        const inDraft = draftUpper.includes(key);
        const hourTags = scars.map((s) => s.shortTime).join('/');
        const cls = [
          'key-btn',
          isCurrentCurse ? 'key-scar-active' : isAnyScar ? 'key-scar-past' : '',
          inDraft ? 'key-in-draft' : '',
        ]
          .filter(Boolean)
          .join(' ');
        const scarTag = isAnyScar ? `<span class="key-scar-tag">${escapeHtml(hourTags)}</span>` : '';
        return `<button type="button" class="${cls}" data-key="${key}"><span class="key-char">${key}</span>${scarTag}</button>`;
      })
      .join('');
    return `<div class="kb-row">${keysHtml}</div>`;
  }).join('');
}

function renderSidebar(snap) {
  const hourCursesCount = snap.currentHour.curseCount;
  const knownThisHour = snap.discoveredCurses.filter((c) => c.hourIndex === snap.hourIndex).length;

  const scarsHtml =
    snap.discoveredCurses.length === 0
      ? `<div class="ledger-empty">No curse letters discovered yet. Any fatal word etches its cursed letter here forever.</div>`
      : snap.discoveredCurses
          .map((scar) => {
            const active = scar.hourIndex === snap.hourIndex;
            return `
              <div class="scar-row ${active ? 'scar-row-active' : ''}">
                <span class="scar-seal">${escapeHtml(scar.letter.toUpperCase())}</span>
                <div class="scar-info">
                  <div class="scar-head">
                    <strong>${escapeHtml(scar.time)} · ${escapeHtml(scar.room)}</strong>
                    <span class="scar-loop">LOOP ${scar.loop}</span>
                  </div>
                  <div class="scar-word">Fatal word: <span>${escapeHtml(scar.word)}</span></div>
                </div>
              </div>
            `;
          })
          .join('');

  const timelineHtml = snap.night.hours
    .map((hour, idx) => {
      const words = snap.wordsByHour[idx];
      const locked = idx < snap.checkpointHour;
      const wordsText =
        words.length > 0
          ? words.map((w) => `<span class="tl-word">${escapeHtml(w.upper)}</span>`).join('')
          : `<span class="tl-empty">${idx === snap.hourIndex ? 'In progress...' : 'Unspoken'}</span>`;
      return `
        <div class="tl-hour ${idx === snap.hourIndex ? 'tl-current' : ''} ${locked ? 'tl-locked' : ''}">
          <div class="tl-head">
            <span class="tl-time">${hour.time}</span>
            <span class="tl-room">${hour.room}</span>
            ${locked ? '<span class="tl-lock">ANCHORED</span>' : ''}
          </div>
          <div class="tl-words">${wordsText}</div>
        </div>
      `;
    })
    .join('');

  return `
    <aside class="ledger-panel">
      <section class="ledger-card">
        <div class="ledger-title-row">
          <h2>CURSE MEMORY</h2>
          <span class="ledger-count">${knownThisHour}/${hourCursesCount} AT ${snap.currentHour.time}</span>
        </div>
        <p class="ledger-note">Scars persist across every time loop. Crimson keys mark fatal letters.</p>
        <div class="scar-list">${scarsHtml}</div>
      </section>

      <section class="ledger-card timeline-card">
        <div class="ledger-title-row">
          <h2>NIGHT TIMELINE</h2>
          <span class="ledger-count">${snap.eightWords.length}/8 WORDS</span>
        </div>
        <div class="tl-list">${timelineHtml}</div>
      </section>
    </aside>
  `;
}

function renderRewindModal(snap) {
  const info = snap.rewindInfo;
  if (!info) return '';
  const wordTiles = info.word
    .split('')
    .map((ch) => {
      const isCurse = ch === info.letter;
      return `<span class="fatal-tile ${isCurse ? 'fatal-shatter' : ''}">${escapeHtml(ch)}</span>`;
    })
    .join('');
  const lostBanner = info.guestJustLost
    ? `<div class="rewind-lost-alert">CANDLES EXHAUSTED — ${escapeHtml(info.lostGuestName.toUpperCase())} PERISHED THIS NIGHT</div>`
    : '';
  return `
    <div class="modal-backdrop rewind-backdrop">
      <section class="modal-card rewind-card" role="dialog" aria-modal="true" aria-label="Curse triggered, rewinding time">
        <div class="rewind-eyebrow">ASH-WEAVER'S VOW BROKEN · ${escapeHtml(info.diedTime)} ${escapeHtml(info.diedRoom.toUpperCase())}</div>
        <h1 class="rewind-headline">CURSED: <span class="curse-glow">${escapeHtml(info.letter)}</span> — REWIND TO ${escapeHtml(info.targetTime)}</h1>
        <div class="fatal-word-row">${wordTiles}</div>
        <p class="rewind-body">
          The letter <strong>${escapeHtml(info.letter)}</strong> is cursed during <strong>${escapeHtml(info.diedTime)} (${escapeHtml(info.diedRoom)})</strong>.
          Your heart stops as the bell tolls backward — <strong>${escapeHtml(info.letter)}</strong> stays scarred in crimson on your keyboard for all future loops.
        </p>
        ${lostBanner}
        <div class="rewind-stats">
          <div class="rstat"><span>LOOP</span><strong>${snap.loop} → ${info.nextLoop}</strong></div>
          <div class="rstat"><span>CHECKPOINT</span><strong>${escapeHtml(info.targetTime)} · ${escapeHtml(info.targetRoom)}</strong></div>
          <div class="rstat"><span>SCAR ETCHED</span><strong class="crimson-text">${escapeHtml(info.letter)} (${escapeHtml(info.diedTime)})</strong></div>
        </div>
        <div class="modal-actions">
          <button type="button" class="btn-primary btn-crimson" data-action="complete-rewind">REWIND TO ${escapeHtml(info.targetTime)} (ENTER)</button>
        </div>
      </section>
    </div>
  `;
}

function renderRulesModal(snap) {
  const hasProgress = snap.loop > 1 || snap.eightWords.length > 0 || snap.totalAttempts > 0;
  return `
    <div class="modal-backdrop rules-backdrop">
      <section class="modal-card rules-card" role="dialog" aria-modal="true" aria-label="How to play ASHCLOCK">
        <div class="rules-header">
          <div class="rules-brand">
            ${renderClockCrestSvg()}
            <div>
              <h1 class="rules-title">${GAME_TITLE}</h1>
              <div class="rules-sub">${GAME_SUBTITLE} · Time-Loop Wordplay</div>
            </div>
          </div>
          <div class="rules-seed-tag">${escapeHtml(snap.seedLabel)}</div>
        </div>

        <div class="twist-banner">
          <strong>THE TWIST:</strong> Speak 8 English words across 4 hours to save 4 manor guests. Hidden <em>Curse Letters</em> kill you and rewind time to your last checkpoint — only crimson scars on your keyboard carry over.
        </div>

        <div class="rules-grid">
          <div class="rule-box">
            <span class="rule-num">01</span>
            <h3>4 HOURS · 8 WORDS</h3>
            <p>Clear <strong>2 unique words per hour</strong> (9 PM to 12 AM). Every slot shows a visible rule like <code>6+ LETTERS · HAS N</code>.</p>
          </div>
          <div class="rule-box">
            <span class="rule-num">02</span>
            <h3>LEARN BY DYING</h3>
            <p>Each hour hides <strong>1–2 Curse Letters</strong> fixed by the seed. Speak one and die — it stays <strong>crimson</strong> on your keyboard forever.</p>
          </div>
          <div class="rule-box">
            <span class="rule-num">03</span>
            <h3>CHECKPOINTS</h3>
            <p>Clearing <strong>9 PM</strong> locks a <strong>10 PM</strong> checkpoint; clearing <strong>10 PM</strong> locks <strong>11 PM</strong>. Later deaths rewind there, keeping earlier words.</p>
          </div>
          <div class="rule-box">
            <span class="rule-num">04</span>
            <h3>GUEST CANDLES</h3>
            <p>Each guest has <strong>3 Vigil Candles</strong> (5 tries max per hour). Mistakes &amp; curse deaths snuff candles — save all 4 guests to win.</p>
          </div>
        </div>

        <div class="feedback-legend">
          <span class="legend-title">FEEDBACK:</span>
          <span class="pill pill-safe">SAFE · Vow holds</span>
          <span class="pill pill-cursed">CURSED (E) · Die &amp; rewind</span>
          <span class="pill pill-rule">RULE MISSED · −1 candle</span>
          <span class="pill pill-invalid">NOT A WORD · No try lost</span>
        </div>

        <div class="rules-footer">
          <div class="controls-note">
            <strong>CONTROLS:</strong> Type on keyboard (<code>A–Z</code>, <code>Enter</code>, <code>Backspace</code>) or click on-screen keys. <code>Esc</code> toggles rules.
          </div>
          <div class="modal-actions">
            <button type="button" class="btn-secondary" data-action="daily-seed">DAILY SEED</button>
            <button type="button" class="btn-secondary" data-action="random-seed">RANDOM SEED</button>
            <button type="button" class="btn-primary" data-action="start-play">${hasProgress ? 'RESUME VIGIL (ENTER)' : 'BEGIN VIGIL (ENTER)'}</button>
          </div>
        </div>
      </section>
    </div>
  `;
}

function renderEndModal(snap) {
  const isVictory = snap.screen === 'victory';
  const guestsSummary = snap.night.hours
    .map((hour, idx) => {
      const lost = snap.guestsLost[idx];
      const status = lost ? 'lost' : 'saved';
      const words = snap.wordsByHour[idx];
      return `
        <div class="chronicle-row ${status}">
          <div class="chronicle-guest">
            ${renderGuestPortraitSvg(hour.portrait, status)}
            <div>
              <strong>${escapeHtml(hour.time)} · ${escapeHtml(hour.room)}</strong>
              <div class="chronicle-name">${escapeHtml(hour.guest)} · <span class="status-text-${status}">${lost ? 'LOST' : 'SAVED'}</span></div>
            </div>
          </div>
          <div class="chronicle-words">
            ${words
              .map(
                (w) => `
                  <div class="cword-pill">
                    <strong>${escapeHtml(w.upper)}</strong>
                    <span>${escapeHtml(w.ruleBadge)}</span>
                  </div>
                `,
              )
              .join('')}
          </div>
          <div class="chronicle-curses">
            <span class="cc-label">CURSES</span>
            ${hour.curses.map((c) => `<span class="cc-seal">${escapeHtml(c.toUpperCase())}</span>`).join('')}
          </div>
        </div>
      `;
    })
    .join('');

  return `
    <div class="modal-backdrop ${isVictory ? 'victory-backdrop' : 'defeat-backdrop'}">
      <section class="modal-card end-card ${isVictory ? 'victory-card' : 'defeat-card'}" role="dialog" aria-modal="true" aria-label="Night chronicle">
        <div class="end-header">
          <div>
            <div class="end-eyebrow">${isVictory ? 'FIRST LIGHT OVER CINDERHALL' : 'DAWN BREAKS WITH EMPTY CHAIRS'}</div>
            <h1 class="end-title">${isVictory ? 'DAWN VICTORY — ALL 4 GUESTS SAVED' : `VIGIL BROKEN — ${snap.savedCount}/4 GUESTS SAVED`}</h1>
          </div>
          <div class="end-stats">
            <div class="estat"><span>LOOPS</span><strong>${snap.loop}</strong></div>
            <div class="estat"><span>SAVED</span><strong class="${isVictory ? 'emerald-text' : 'crimson-text'}">${snap.savedCount}/4</strong></div>
            <div class="estat"><span>SCARS</span><strong>${snap.discoveredCurses.length}</strong></div>
            <div class="estat"><span>SEED</span><strong>#${snap.seed}</strong></div>
          </div>
        </div>

        <div class="chronicle-list">${guestsSummary}</div>

        <div class="end-footer">
          <span class="end-note">${isVictory ? 'The Ash-Weaver’s vow is unbroken. Replay this seed for fewer loops or face a new night.' : 'Rewind the whole night on the same seed with your knowledge, or draw a fresh manor seed.'}</span>
          <div class="modal-actions">
            <button type="button" class="btn-secondary" data-action="replay-seed">REPLAY SEED #${snap.seed}</button>
            <button type="button" class="btn-secondary" data-action="daily-seed">DAILY SEED</button>
            <button type="button" class="btn-primary" data-action="random-seed">NEW RANDOM SEED</button>
          </div>
        </div>
      </section>
    </div>
  `;
}

export function renderApp(rootEl, snap, audioMuted) {
  const scarMap = buildScarMap(snap.discoveredCurses);
  const fb = snap.lastFeedback;
  const currentScars = snap.discoveredCurses.filter((c) => c.hourIndex === snap.hourIndex);
  const draftHasKnownCurse = snap.draft
    .toLowerCase()
    .split('')
    .find((ch) => currentScars.some((s) => s.letter === ch));

  const overlay =
    snap.screen === 'rewind'
      ? renderRewindModal(snap)
      : snap.screen === 'rules'
        ? renderRulesModal(snap)
        : snap.screen === 'victory' || snap.screen === 'defeat'
          ? renderEndModal(snap)
          : '';

  rootEl.innerHTML = `
    <div class="manor-shell screen-${snap.screen}">
      <header class="clock-bar">
        <div class="clock-bar-main">
          <div class="brand-cluster">
            ${renderClockCrestSvg()}
            <div class="brand-text">
              <span class="brand-title">${GAME_TITLE}</span>
              <span class="brand-seed">${escapeHtml(snap.seedLabel)}</span>
            </div>
            <div class="loop-pill">LOOP <strong>${snap.loop}</strong></div>
          </div>

          <nav class="hour-track" aria-label="Night vigil hours">
            ${renderHourTracker(snap)}
          </nav>

          <div class="utility-cluster">
            <button type="button" class="util-btn" data-action="open-rules" title="Rules & Controls (Esc)">RULES</button>
            <button type="button" class="util-btn" data-action="replay-seed" title="Restart current seed">RESTART</button>
            <button type="button" class="util-btn" data-action="random-seed" title="Start a new random seed">NEW SEED</button>
            <button type="button" class="util-btn" data-action="toggle-mute" title="Toggle sound">${audioMuted ? 'MUTED' : 'SOUND'}</button>
          </div>
        </div>
        <div class="clock-twist">
          <span class="twist-label">TWIST</span>
          <span class="twist-copy">Die by a cursed letter, wake at the last bell, remember it.</span>
        </div>
      </header>

      <main class="vigil-layout">
        <section class="stage-column">
          <div class="guests-grid" aria-label="Manor guests">
            ${renderGuestsRow(snap)}
          </div>

          <section class="vow-card">
            <div class="vow-top">
              <div class="rule-plaque">
                <div class="rule-meta">
                  <span class="hour-pill">${escapeHtml(snap.currentHour.time)} · ${escapeHtml(snap.currentHour.room.toUpperCase())}</span>
                  <span class="slot-pill">WORD ${snap.wordSlot + 1} OF ${WORDS_PER_HOUR}</span>
                  <span class="curse-hint-pill">${snap.currentHour.curseCount} HIDDEN CURSE${snap.currentHour.curseCount > 1 ? 'S' : ''}</span>
                </div>
                <div class="rule-badge">${escapeHtml(snap.currentRule.badge)}</div>
                <div class="rule-desc">${escapeHtml(snap.currentRule.hint)}</div>
              </div>
              <div class="spoken-col">
                ${renderSpokenSlots(snap)}
              </div>
            </div>

            <div class="draft-area">
              <div class="tiles-row ${draftHasKnownCurse ? 'tiles-danger' : ''}" aria-label="Current word draft">
                ${renderDraftTiles(snap, scarMap)}
              </div>
              <div class="draft-controls">
                <button type="button" class="btn-primary btn-speak" data-action="submit-word">SPEAK WORD</button>
                <button type="button" class="btn-ghost" data-action="clear-draft">CLEAR</button>
              </div>
            </div>

            <div class="feedback-bar fb-${fb.kind}" role="status" aria-live="polite">
              <span class="fb-tag">${escapeHtml(fb.title)}</span>
              <span class="fb-detail">${
                draftHasKnownCurse
                  ? `WARNING: "${draftHasKnownCurse.toUpperCase()}" is a known ${snap.currentHour.time} curse scar!`
                  : escapeHtml(fb.detail)
              }</span>
            </div>
          </section>

          <section class="keyboard-card" aria-label="Curse-scarred keyboard">
            ${renderKeyboard(snap, scarMap)}
          </section>
        </section>

        ${renderSidebar(snap)}
      </main>

      ${overlay}
    </div>
  `;
}
