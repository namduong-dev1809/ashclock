// Tactile Warm Chiaroscuro renderer for ASHCLOCK (Smoked Walnut Desk + Antique Vellum Folio + Brushed Brass).
import { renderAlmanacModal } from './almanac.js';
import { renderChronicleModal } from './chronicle.js';
import { renderClockDial } from './clockdial.js';
import { GAME_TITLE, KEYBOARD_ROWS, WORDS_PER_HOUR } from './config.js';
import { getOmenLetterStatus } from './omen.js';
import { renderClockCrestSvg } from './portraits.js';

function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function renderOmenPlaque(snap) {
  const hour = snap.currentHour;
  const clearedSet = new Set(snap.clearedOmenByHour[snap.hourIndex]);
  const shatteredSet = new Set(snap.shatteredKeys);

  const tiles = hour.omen.upper
    .split('')
    .map((ch) => {
      const lower = ch.toLowerCase();
      const status = getOmenLetterStatus(lower, clearedSet, shatteredSet);
      const badge = status === 'shattered' ? '✕' : status === 'cleared' ? '✓' : '?';
      return `
        <span class="omen-tile is-${status}" title="${ch}: ${status}">
          <span class="omen-ch">${ch}</span>
          <span class="omen-mark">${badge}</span>
        </span>`;
    })
    .join('');

  return `
    <div class="omen-plaque">
      <div class="omen-head">
        <span class="omen-label">${escapeHtml(hour.time)} OMEN PLAQUE</span>
        <span class="omen-hint">Contains ${hour.curseCount} hidden curse${hour.curseCount > 1 ? 's' : ''} · Safe words clear <strong>?</strong> → <strong>✓</strong></span>
      </div>
      <div class="omen-tiles">${tiles}</div>
    </div>`;
}

function renderRuleAndEchoStrip(snap) {
  const hour = snap.currentHour;
  const rule = snap.currentRule;
  const slot1 = snap.slot1Word;
  const isSlot2 = snap.wordSlot === 1 && slot1;

  let echoHtml = '';
  if (isSlot2) {
    const prevUpper = slot1.upper;
    const prefix = prevUpper.slice(0, -1);
    const lastCh = prevUpper[prevUpper.length - 1];
    const draftUpper = snap.draft || '';
    const firstMatch = draftUpper.length > 0 && draftUpper[0] === lastCh;
    echoHtml = `
      <div class="echo-link-bar">
        <span class="echo-tag">ECHO LINK</span>
        <span class="echo-chain">
          <span class="echo-word">${escapeHtml(prefix)}<strong class="echo-pivot">${escapeHtml(lastCh)}</strong></span>
          <span class="echo-arrow" aria-hidden="true">━━▶</span>
          <span class="echo-word ${firstMatch ? 'is-matched' : ''}"><strong class="echo-pivot">${escapeHtml(lastCh)}</strong>${escapeHtml(firstMatch ? draftUpper.slice(1) : '…')}</span>
        </span>
        <span class="echo-or">OR TEST 1+ OMEN <strong>?</strong></span>
      </div>`;
  }

  return `
    <div class="rule-plaque">
      <div class="rule-top">
        <span class="rule-slot">WORD ${Math.min(snap.wordSlot + 1, WORDS_PER_HOUR)} OF ${WORDS_PER_HOUR} · ${escapeHtml(hour.time)} ${escapeHtml(hour.room).toUpperCase()}</span>
        <span class="rule-badge">${escapeHtml(rule.badge)}</span>
      </div>
      ${echoHtml}
    </div>`;
}

function renderDraftRack(snap) {
  const shatteredSet = new Set(snap.shatteredKeys);
  const clearedSet = new Set(snap.clearedOmenByHour[snap.hourIndex]);
  const omenSet = new Set(snap.currentHour.omen.letters);
  const chars = snap.draft.split('');
  const tileCount = Math.max(7, Math.min(12, chars.length + 1));

  const tiles = [];
  for (let i = 0; i < tileCount; i += 1) {
    const ch = chars[i] || '';
    const lower = ch.toLowerCase();
    let cls = 'bone-tile';
    if (ch) {
      cls += ' is-filled';
      if (shatteredSet.has(lower)) cls += ' is-shattered-warn';
      else if (omenSet.has(lower) && !clearedSet.has(lower)) cls += ' is-omen-suspect';
      else if (clearedSet.has(lower)) cls += ' is-omen-cleared';
    } else if (i === chars.length) {
      cls += ' is-cursor';
    }
    tiles.push(`<div class="${cls}">${escapeHtml(ch)}</div>`);
  }

  const fb = snap.lastFeedback;
  return `
    <div class="draft-zone">
      <div class="bone-rack" aria-label="Current word draft">${tiles.join('')}</div>
      <div class="feedback-ribbon is-${escapeHtml(fb.kind)}">
        <strong class="fb-title">${escapeHtml(fb.title)}</strong>
        <span class="fb-detail">${escapeHtml(fb.detail)}</span>
      </div>
    </div>`;
}

function renderKeyboard(snap) {
  const shatteredSet = new Set(snap.shatteredKeys);
  const clearedSet = new Set(snap.clearedOmenByHour[snap.hourIndex]);
  const omenSet = new Set(snap.currentHour.omen.letters);

  const rowsHtml = KEYBOARD_ROWS.map((row) => {
    const keysHtml = row
      .map((key) => {
        if (key === 'ENTER' || key === 'BACK') {
          const label = key === 'ENTER' ? 'SPEAK ↵' : 'DEL ⌫';
          return `<button type="button" class="type-key is-wide" data-key="${key}">${label}</button>`;
        }
        const lower = key.toLowerCase();
        let stateCls = '';
        let badge = '';
        if (shatteredSet.has(lower)) {
          stateCls = 'is-shattered';
          badge = '<span class="key-badge">✕</span>';
        } else if (omenSet.has(lower) && clearedSet.has(lower)) {
          stateCls = 'is-cleared';
          badge = '<span class="key-badge">✓</span>';
        } else if (omenSet.has(lower)) {
          stateCls = 'is-suspect';
          badge = '<span class="key-badge">?</span>';
        }
        return `
          <button type="button" class="type-key ${stateCls}" data-key="${key}">
            <span class="key-cap">${key}</span>
            ${badge}
          </button>`;
      })
      .join('');
    return `<div class="kb-row">${keysHtml}</div>`;
  }).join('');

  return `
    <section class="keyboard-desk" aria-label="Brass Typewriter Keyboard">
      ${rowsHtml}
      <div class="kb-legend-strip">
        <span><strong class="leg-shattered">✕</strong> Shattered (Global Ban)</span>
        <span><strong class="leg-suspect">?</strong> Hour Omen Suspect</span>
        <span><strong class="leg-cleared">✓</strong> Cleared Safe</span>
        <span class="leg-sep">·</span>
        <span><strong>A–Z</strong> Type · <strong>ENTER</strong> Speak · <strong>ESC</strong> Almanac</span>
      </div>
    </section>`;
}

function renderSidebar(snap) {
  const shatteredHtml =
    snap.discoveredCurses.length === 0
      ? '<div class="empty-note">No keys shattered yet. Test Omen letters carefully.</div>'
      : snap.discoveredCurses
          .map(
            (c) => `
          <div class="wax-seal-pill">
            <span class="wax-letter">${escapeHtml(c.letter.toUpperCase())}</span>
            <span class="wax-meta">${escapeHtml(c.shortTime)} · L${c.loop}</span>
          </div>`,
          )
          .join('');

  const timelineItems = snap.night.hours
    .map((h, hIdx) => {
      const words = snap.wordsByHour[hIdx];
      const w1 = words[0] ? words[0].upper : '—';
      const w2 = words[1] ? words[1].upper : '—';
      const echo = words[1] && words[1].echoChained ? ' ⛓' : '';
      return `
        <div class="ledger-hour-row ${hIdx === snap.hourIndex ? 'is-now' : ''}">
          <span class="lh-time">${escapeHtml(h.shortTime)}</span>
          <span class="lh-words">${escapeHtml(w1)} <span class="lh-arrow">→</span> ${escapeHtml(w2)}${echo}</span>
        </div>`;
    })
    .join('');

  return `
    <aside class="folio-sidebar" aria-label="Vigil Chronicle Sidebar">
      <div class="side-block">
        <div class="side-head">
          <span>SHATTERED WAX KEYS</span>
          <span class="side-count">${snap.shatteredKeys.length} GLOBAL</span>
        </div>
        <div class="wax-tray">${shatteredHtml}</div>
      </div>

      <div class="side-block">
        <div class="side-head">
          <span>NIGHT CHAIN LEDGER</span>
          <span class="side-count">${snap.eightWords.length}/8</span>
        </div>
        <div class="ledger-list">${timelineItems}</div>
      </div>

      <div class="side-stats-row">
        <div class="mini-stat"><span>SAVED</span><strong>${snap.guestsSaved.filter(Boolean).length}/4</strong></div>
        <div class="mini-stat"><span>OMEN ✓</span><strong>${snap.omenClearsCount}</strong></div>
        <div class="mini-stat"><span>PAR</span><strong>L${snap.parLoops}</strong></div>
      </div>
    </aside>`;
}

function renderRewindOverlay(snap) {
  const info = snap.rewindInfo;
  if (!info) return '';
  const tiles = info.word
    .split('')
    .map((ch) => {
      const isCurse = ch === info.letter;
      return `<span class="fracture-tile ${isCurse ? 'is-fatal' : ''}">${escapeHtml(ch)}</span>`;
    })
    .join('');

  const causalCaption = info.wasAlreadyShattered
    ? `Already-shattered key ${info.letter} struck at ${info.diedTime} — avoidable rewind to ${info.targetTime} CP.`
    : `Key ${info.letter} shattered globally across all hours — rewinding ${info.diedTime} → ${info.targetTime} CP.`;

  return `
    <div class="rewind-lower-backdrop" role="dialog" aria-modal="true" aria-label="Crimson Rewind">
      <div class="rewind-plaque">
        <div class="rewind-kicker">BELL TOLL · CURSE TRIGGERED AT ${escapeHtml(info.diedTime)} (${escapeHtml(info.diedRoom).toUpperCase()})</div>
        <div class="fracture-word-row">${tiles}</div>
        <p class="rewind-caption">${escapeHtml(causalCaption)}</p>
        <div class="rewind-actions">
          <button type="button" class="brass-btn is-crimson" data-action="complete-rewind">
            WAKE AT ${escapeHtml(info.targetTime)} CP (LOOP ${info.nextLoop}) ↵
          </button>
        </div>
      </div>
    </div>`;
}

export function renderApp(rootEl, snap, isMuted) {
  const modalHtml =
    snap.screen === 'rules'
      ? renderAlmanacModal(snap)
      : snap.screen === 'victory' || snap.screen === 'defeat'
        ? renderChronicleModal(snap)
        : '';

  const rewindHtml = snap.screen === 'rewind' ? renderRewindOverlay(snap) : '';

  rootEl.innerHTML = `
    <div class="walnut-desk ${snap.screen === 'rewind' ? 'is-rewinding' : ''}">
      <header class="top-brass-bar">
        <div class="brand-cluster">
          <div class="crest-box">${renderClockCrestSvg()}</div>
          <div class="brand-text">
            <div class="brand-row">
              <h1 class="brand-title">${GAME_TITLE}</h1>
              <span class="loop-pill">LOOP ${snap.loop}</span>
              <span class="seed-pill">${escapeHtml(snap.seedLabel)}</span>
            </div>
            <div class="twist-line">Die by a cursed letter, shatter it globally, wake at 10 PM CP with your Omen memory intact.</div>
          </div>
        </div>
        <nav class="top-actions" aria-label="Game controls">
          <button type="button" class="brass-btn is-sm" data-action="open-rules">ALMANAC</button>
          <button type="button" class="brass-btn is-sm" data-action="toggle-mute">${isMuted ? 'SOUND OFF' : 'SOUND ON'}</button>
          <button type="button" class="brass-btn is-sm" data-action="random-seed">NEW SEED</button>
        </nav>
      </header>

      ${renderClockDial(snap)}

      <main class="vellum-folio">
        <section class="folio-stage">
          ${renderOmenPlaque(snap)}
          ${renderRuleAndEchoStrip(snap)}
          ${renderDraftRack(snap)}
          ${renderKeyboard(snap)}
        </section>
        ${renderSidebar(snap)}
      </main>

      ${rewindHtml}
      ${modalHtml}
    </div>`;
}
