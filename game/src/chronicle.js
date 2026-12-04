// Dawn Chronicle & Avoidable-Key Audit broadsheet with inline SVG Branching Time-Loop Graph.

function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function renderTimeLoopGraphSvg(loopHistory) {
  const nodes = loopHistory.length > 0
    ? loopHistory.slice(-5)
    : [{ loop: 1, outcome: 'dawn', time: 'DAWN', word: 'DAWN', letter: null }];

  const width = 880;
  const stepX = nodes.length > 1 ? Math.floor(720 / (nodes.length - 1)) : 0;
  const startX = 80;
  const mainY = 58;

  const edges = [];
  const items = [];

  nodes.forEach((n, idx) => {
    const x = startX + idx * stepX;
    const isDawn = n.outcome === 'dawn';
    const isBroken = n.outcome === 'broken';
    const isDeath = n.outcome === 'death';

    if (idx < nodes.length - 1) {
      const nextX = startX + (idx + 1) * stepX;
      edges.push(`
        <path d="M ${x + 18} ${mainY} L ${nextX - 18} ${mainY}" stroke="#8a5e22" stroke-width="2.5" stroke-dasharray="${isDeath ? '6 4' : 'none'}"/>
      `);
      if (isDeath) {
        // Branching crimson rewind arc underneath
        edges.push(`
          <path d="M ${x} ${mainY + 18} Q ${(x + nextX) / 2} ${mainY + 46} ${nextX - 12} ${mainY + 14}" fill="none" stroke="#b92d38" stroke-width="1.8" opacity="0.85"/>
          <text x="${(x + nextX) / 2}" y="${mainY + 42}" text-anchor="middle" fill="#8f1c25" font-size="9.5" font-weight="700">REWIND → ${escapeHtml(n.targetTime || '10 PM')} CP</text>
        `);
      }
    }

    const fill = isDawn ? '#2f6d3a' : isBroken ? '#6c5a4c' : '#a8222d';
    const stroke = isDawn ? '#e3b15b' : '#f3e8d2';
    const glyph = isDawn ? '☀' : '✕';

    items.push(`
      <g>
        <circle cx="${x}" cy="${mainY}" r="18" fill="${fill}" stroke="${stroke}" stroke-width="2.5"/>
        <text x="${x}" y="${mainY + 5}" text-anchor="middle" fill="#fff8eb" font-size="14" font-weight="900">${glyph}</text>
        <text x="${x}" y="${mainY - 26}" text-anchor="middle" fill="#231b16" font-size="11" font-weight="800">LOOP ${n.loop} · ${escapeHtml(n.time)}</text>
        <text x="${x}" y="${mainY + 32}" text-anchor="middle" fill="${isDeath ? '#8f1c25' : '#28522d'}" font-size="10" font-weight="700">${isDeath ? `${escapeHtml(n.word)} (${escapeHtml(n.letter)}✕)` : `${escapeHtml(n.word)} · DAWN`}</text>
      </g>
    `);
  });

  return `
    <svg class="loop-graph-svg" viewBox="0 0 ${width} 118" role="img" aria-label="Branching Time-Loop Graph">
      ${edges.join('')}
      ${items.join('')}
    </svg>`;
}

export function renderChronicleModal(snap) {
  const isVictory = snap.screen === 'victory';
  const wordsHtml = snap.eightWords
    .map(
      (w, idx) => `
      <div class="chronicle-word-chip">
        <span class="cw-num">${idx + 1}</span>
        <span class="cw-time">${escapeHtml(w.time)}</span>
        <strong class="cw-word">${escapeHtml(w.upper)}</strong>
        ${w.echoChained ? '<span class="cw-echo">ECHO ⛓</span>' : ''}
      </div>`,
    )
    .join('');

  const avoidableDetail =
    snap.avoidableShatteredKeys === 0
      ? 'Zero avoidable keys shattered — clean deduction!'
      : `${snap.avoidableShatteredKeys} key(s) shattered beyond Par ${snap.parShattered} or repeated`;

  return `
    <div class="modal-backdrop chronicle-backdrop" role="dialog" aria-modal="true" aria-label="Dawn Chronicle and Avoidable-Key Audit">
      <div class="chronicle-sheet">
        <header class="chronicle-header">
          <div>
            <div class="almanac-kicker">CINDERHALL BROADSHEET · ${escapeHtml(snap.seedLabel)}</div>
            <h2 class="chronicle-title">${isVictory ? 'DAWN CHRONICLE — ALL 4 GUESTS SAVED' : 'VIGIL BROKEN — NIGHT AUDIT'}</h2>
          </div>
          <div class="grade-seal">
            <span class="grade-label">GRADE</span>
            <strong class="grade-letter">${escapeHtml(snap.grade)}</strong>
          </div>
        </header>

        <section class="chronicle-graph-box">
          <div class="almanac-subhead">BRANCHING TIME-LOOP GRAPH (${snap.loop} LOOPS · PAR ${snap.parLoops})</div>
          ${renderTimeLoopGraphSvg(snap.loopHistory)}
        </section>

        <section class="chronicle-audit-grid">
          <div class="audit-card is-sage">
            <span class="audit-label">CANDLES SAVED</span>
            <strong class="audit-val">${snap.totalCandlesLeft} / 12</strong>
            <span class="audit-sub">${snap.savedCount}/4 guests alive at dawn</span>
          </div>
          <div class="audit-card is-amber">
            <span class="audit-label">OMEN CLEARS</span>
            <strong class="audit-val">${snap.omenClearsCount} ✓</strong>
            <span class="audit-sub">${snap.echoChainsCount} Echo Link chains sealed</span>
          </div>
          <div class="audit-card ${snap.avoidableShatteredKeys > 0 ? 'is-crimson' : 'is-sage'}">
            <span class="audit-label">AVOIDABLE SHATTERED KEYS</span>
            <strong class="audit-val">${snap.avoidableShatteredKeys}</strong>
            <span class="audit-sub">${escapeHtml(avoidableDetail)}</span>
          </div>
        </section>

        <section class="chronicle-chain-box">
          <div class="almanac-subhead">8-WORD DAWN CHAIN TIMELINE</div>
          <div class="chronicle-words-grid">${wordsHtml}</div>
        </section>

        <footer class="chronicle-actions">
          <button type="button" class="brass-btn is-primary" data-action="replay-seed">REPLAY SEED</button>
          <button type="button" class="brass-btn" data-action="random-seed">NEW RANDOM SEED</button>
          <button type="button" class="brass-btn" data-action="open-rules">VIGIL ALMANAC</button>
        </footer>
      </div>
    </div>`;
}
