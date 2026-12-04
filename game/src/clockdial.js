// Curved brass clock-bridge, pendulum dial, and 4 octagonal manor vignettes for ASHCLOCK.
import { renderGuestPortraitSvg } from './portraits.js';

function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function renderWaxCandleSvg(state) {
  // state: 'lit' | 'smoking' | 'snuffed'
  if (state === 'smoking') {
    return `
      <svg class="candle-svg is-smoking" viewBox="0 0 20 26" aria-hidden="true">
        <path d="M10 11 C8 8 12 6 10 3 C9 2 11 1 12 0" fill="none" stroke="#b93232" stroke-width="1.6" stroke-linecap="round" opacity="0.85"/>
        <path d="M10 12 L10 14" stroke="#231b16" stroke-width="1.4"/>
        <rect x="6" y="14" width="8" height="10" rx="1.5" fill="#e6d5b8" stroke="#6e4b1b" stroke-width="1.2"/>
        <path d="M6 16 Q10 18 14 16" fill="none" stroke="#c8923a" stroke-width="1"/>
      </svg>`;
  }
  if (state === 'snuffed') {
    return `
      <svg class="candle-svg is-snuffed" viewBox="0 0 20 26" aria-hidden="true">
        <path d="M10 13 L10 15" stroke="#5b4d42" stroke-width="1.4"/>
        <rect x="6" y="15" width="8" height="9" rx="1.5" fill="#8b7d70" stroke="#4a3c32" stroke-width="1.2"/>
      </svg>`;
  }
  return `
    <svg class="candle-svg is-lit" viewBox="0 0 20 26" aria-hidden="true">
      <ellipse cx="10" cy="7" rx="5.5" ry="6.5" fill="rgba(232, 166, 54, 0.28)"/>
      <path d="M10 2 C12.5 5.5 13 8.5 10 11.5 C7 8.5 7.5 5.5 10 2 Z" fill="#f5b841"/>
      <path d="M10 5.5 C11.3 7.5 11.4 9.2 10 10.6 C8.6 9.2 8.7 7.5 10 5.5 Z" fill="#fff6d6"/>
      <rect x="6" y="12.5" width="8" height="11.5" rx="1.5" fill="#f3e8d2" stroke="#8a5e22" stroke-width="1.2"/>
      <path d="M6 15 Q10 17 14 15" fill="none" stroke="#c8923a" stroke-width="1"/>
    </svg>`;
}

function renderBrassPadlockSvg(unlocked) {
  return `
    <svg class="cp-padlock-svg" viewBox="0 0 18 18" aria-hidden="true">
      <path d="${unlocked ? 'M6 8 V5.5 A3 3 0 0 1 12 5.5 V8' : 'M6 8 V5.5 A3 3 0 0 1 12 5.5 V7'}" fill="none" stroke="${unlocked ? '#f3c669' : '#8a7357'}" stroke-width="1.8" stroke-linecap="round"/>
      <rect x="4" y="8" width="10" height="8" rx="1.8" fill="${unlocked ? '#c8923a' : '#574636'}" stroke="#231b16" stroke-width="1.2"/>
      <circle cx="9" cy="12" r="1.2" fill="#231b16"/>
    </svg>`;
}

export function renderClockDial(snap) {
  const isRewind = snap.screen === 'rewind' && snap.rewindInfo;
  const activeIdx = isRewind ? snap.rewindInfo.diedHourIndex : snap.hourIndex;
  const targetIdx = isRewind ? snap.rewindInfo.targetHourIndex : snap.checkpointHour;

  // Center coordinates for the 4 octagonal vignettes along the curved brass bridge (viewBox 0 0 1000 72).
  const nodeXs = [130, 376, 624, 870];
  const fromX = nodeXs[activeIdx] ?? 624;
  const toX = nodeXs[targetIdx] ?? 376;

  const rewindArcSvg = isRewind
    ? `
      <g class="rewind-arc-layer">
        <defs>
          <marker id="crimsonArrow" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#d92b3a"/>
          </marker>
        </defs>
        <circle cx="${fromX}" cy="34" r="24" fill="none" stroke="#d92b3a" stroke-width="2.5" stroke-dasharray="5 4" opacity="0.9"/>
        <circle cx="${fromX}" cy="34" r="34" fill="none" stroke="#d92b3a" stroke-width="1.4" opacity="0.5"/>
        <path d="M ${fromX} 26 Q ${(fromX + toX) / 2} -10 ${toX + 12} 26" fill="none" stroke="#d92b3a" stroke-width="4" stroke-linecap="round" marker-end="url(#crimsonArrow)"/>
        <rect x="${(fromX + toX) / 2 - 78}" y="2" width="156" height="22" rx="11" fill="#2b0c10" stroke="#e04b59" stroke-width="1.4"/>
        <text x="${(fromX + toX) / 2}" y="16.5" text-anchor="middle" fill="#ffd9dc" font-size="11" font-weight="800" letter-spacing="0.08em">REWIND ${escapeHtml(snap.rewindInfo.diedTime)} → ${escapeHtml(snap.rewindInfo.targetTime)} CP</text>
      </g>`
    : '';

  const vignettes = snap.night.hours
    .map((hour, idx) => {
      const saved = snap.guestsSaved[idx];
      const lost = snap.guestsLost[idx];
      const isCurrent = idx === activeIdx;
      const isCheckpointNode = idx === 1; // 10 PM is the manor's central CP anchor
      const cpUnlocked = snap.checkpointHour >= 1;
      const candlesLeft = snap.hourCandlesLeft[idx];
      const smoking = isRewind && idx === snap.rewindInfo.diedHourIndex;

      let statusClass = 'is-upcoming';
      let statusLabel = 'AWAITING';
      if (lost) {
        statusClass = 'is-lost';
        statusLabel = 'LOST';
      } else if (smoking) {
        statusClass = 'is-cursed-node';
        statusLabel = 'CURSED';
      } else if (saved) {
        statusClass = 'is-saved';
        statusLabel = 'SAVED';
      } else if (isCurrent) {
        statusClass = 'is-active';
        statusLabel = 'ACTIVE';
      }

      const candlesHtml = [0, 1, 2]
        .map((cIdx) => {
          if (smoking && cIdx === candlesLeft) return renderWaxCandleSvg('smoking');
          return renderWaxCandleSvg(cIdx < candlesLeft ? 'lit' : 'snuffed');
        })
        .join('');

      return `
        <article class="vignette-card ${statusClass}">
          <div class="vignette-frame">
            <div class="vignette-portrait">${renderGuestPortraitSvg(hour.portrait, statusLabel.toLowerCase())}</div>
            ${isCurrent ? '<div class="clock-hand-pin" aria-hidden="true"></div>' : ''}
          </div>
          <div class="vignette-info">
            <div class="vignette-head">
              <span class="vignette-time">${escapeHtml(hour.time)}</span>
              ${
                isCheckpointNode
                  ? `<span class="cp-anchor-badge ${cpUnlocked ? 'is-locked-in' : ''}">${renderBrassPadlockSvg(cpUnlocked)} CP</span>`
                  : `<span class="vignette-status">${statusLabel}</span>`
              }
            </div>
            <div class="vignette-guest">${escapeHtml(hour.guest)}</div>
            <div class="vignette-sub">
              <span class="vignette-room">${escapeHtml(hour.room)}</span>
              <span class="vignette-candles" aria-label="${candlesLeft} candles lit">${candlesHtml}</span>
            </div>
          </div>
        </article>`;
    })
    .join('');

  return `
    <section class="clock-bridge-wrap ${isRewind ? 'is-rewind-spotlight' : ''}" aria-label="Manor Vigil Clock Bridge">
      <svg class="brass-bridge-svg" viewBox="0 0 1000 56" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="brassArcGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#6e4b1b"/>
            <stop offset="50%" stop-color="#e3b15b"/>
            <stop offset="100%" stop-color="#6e4b1b"/>
          </linearGradient>
        </defs>
        <path d="M 60 36 Q 500 10 940 36" fill="none" stroke="url(#brassArcGrad)" stroke-width="5"/>
        <path d="M 60 40 Q 500 15 940 40" fill="none" stroke="#231b16" stroke-width="1.5" opacity="0.6"/>
        ${nodeXs
          .map(
            (x, i) => `
          <circle cx="${x}" cy="${i === 1 || i === 2 ? 24 : 33}" r="${i === activeIdx ? 8 : 5.5}" fill="${i === activeIdx ? '#f3c669' : '#3a291a'}" stroke="#c8923a" stroke-width="2"/>`,
          )
          .join('')}
        ${rewindArcSvg}
      </svg>
      <div class="vignette-row">${vignettes}</div>
    </section>`;
}
