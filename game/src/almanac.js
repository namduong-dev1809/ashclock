// Open two-page illuminated vellum Vigil Almanac & Rules modal for ASHCLOCK.
import { getDictionarySize } from './dictionary.js';
import { RULE_FAMILIES } from './rules.js';

function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function renderThreeStepDiagramSvg() {
  return `
    <svg class="almanac-diagram-svg" viewBox="0 0 520 124" role="img" aria-label="3-Step Vigil Loop Diagram">
      <defs>
        <marker id="brassArrow" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#8a5e22"/>
        </marker>
      </defs>
      <!-- Step 1 -->
      <rect x="6" y="10" width="154" height="104" rx="10" fill="#fbf3e2" stroke="#b58335" stroke-width="1.8"/>
      <text x="83" y="29" text-anchor="middle" fill="#8a5e22" font-size="10.5" font-weight="800" letter-spacing="0.08em">1 · READ THE OMEN</text>
      <rect x="24" y="40" width="22" height="24" rx="4" fill="#f7e2b2" stroke="#c58622" stroke-width="1.4"/>
      <text x="35" y="56" text-anchor="middle" fill="#4f3308" font-size="12" font-weight="800">L?</text>
      <rect x="50" y="40" width="22" height="24" rx="4" fill="#d8ead3" stroke="#467a44" stroke-width="1.4"/>
      <text x="61" y="56" text-anchor="middle" fill="#1e461d" font-size="12" font-weight="800">A✓</text>
      <rect x="76" y="40" width="22" height="24" rx="4" fill="#f7e2b2" stroke="#c58622" stroke-width="1.4"/>
      <text x="87" y="56" text-anchor="middle" fill="#4f3308" font-size="12" font-weight="800">N?</text>
      <rect x="102" y="40" width="22" height="24" rx="4" fill="#f5d0d3" stroke="#b92d38" stroke-width="1.4"/>
      <text x="113" y="56" text-anchor="middle" fill="#7d141d" font-size="12" font-weight="800">T✕</text>
      <text x="83" y="84" text-anchor="middle" fill="#3a2d24" font-size="10.5" font-weight="600">Safe words clear Amber (?)</text>
      <text x="83" y="99" text-anchor="middle" fill="#3a2d24" font-size="10.5" font-weight="600">suspects to Sage (✓).</text>

      <line x1="162" y1="62" x2="180" y2="62" stroke="#8a5e22" stroke-width="2" marker-end="url(#brassArrow)"/>

      <!-- Step 2 -->
      <rect x="184" y="10" width="154" height="104" rx="10" fill="#fbf3e2" stroke="#b58335" stroke-width="1.8"/>
      <text x="261" y="29" text-anchor="middle" fill="#8a5e22" font-size="10.5" font-weight="800" letter-spacing="0.08em">2 · ECHO LINK</text>
      <rect x="196" y="42" width="58" height="22" rx="4" fill="#efe2c6" stroke="#8a5e22" stroke-width="1.2"/>
      <text x="225" y="57" text-anchor="middle" fill="#231b16" font-size="10" font-weight="800">GARLAN[D]</text>
      <line x1="256" y1="53" x2="270" y2="53" stroke="#c8923a" stroke-width="2" marker-end="url(#brassArrow)"/>
      <rect x="272" y="42" width="56" height="22" rx="4" fill="#efe2c6" stroke="#8a5e22" stroke-width="1.2"/>
      <text x="300" y="57" text-anchor="middle" fill="#231b16" font-size="10" font-weight="800">[D]AGGER</text>
      <text x="261" y="84" text-anchor="middle" fill="#3a2d24" font-size="10.5" font-weight="600">Slot 2 chains from Word 1's</text>
      <text x="261" y="99" text-anchor="middle" fill="#3a2d24" font-size="10.5" font-weight="600">last letter OR tests an Omen.</text>

      <line x1="340" y1="62" x2="358" y2="62" stroke="#8a5e22" stroke-width="2" marker-end="url(#brassArrow)"/>

      <!-- Step 3 -->
      <rect x="362" y="10" width="152" height="104" rx="10" fill="#fbf3e2" stroke="#b92d38" stroke-width="1.8"/>
      <text x="438" y="29" text-anchor="middle" fill="#9c1f29" font-size="10.5" font-weight="800" letter-spacing="0.08em">3 · SHATTER &amp; REWIND</text>
      <circle cx="438" cy="52" r="14" fill="#9c1f29" stroke="#f3c669" stroke-width="1.5"/>
      <text x="438" y="57" text-anchor="middle" fill="#fff3f4" font-size="13" font-weight="900">✕</text>
      <text x="438" y="84" text-anchor="middle" fill="#3a2d24" font-size="10.5" font-weight="600">Cursed letters shatter globally</text>
      <text x="438" y="99" text-anchor="middle" fill="#3a2d24" font-size="10.5" font-weight="600">&amp; rewind you to 10 PM CP.</text>
    </svg>`;
}

export function renderAlmanacModal(snap) {
  const dictSize = getDictionarySize().toLocaleString('en-US');
  const familyRows = RULE_FAMILIES.map(
    (fam) => `
      <div class="matrix-row">
        <span class="matrix-name">${escapeHtml(fam.name)}</span>
        <span class="matrix-example">${escapeHtml(fam.example)}</span>
        <span class="matrix-count">${fam.count} rules</span>
      </div>`,
  ).join('');

  const dangerRows = snap.night.hours
    .map((h, idx) => {
      const cleared = snap.clearedOmenByHour[idx].length;
      const total = h.omen.letters.length;
      return `
        <div class="danger-row">
          <span class="danger-time">${escapeHtml(h.time)}</span>
          <span class="danger-room">${escapeHtml(h.room)}</span>
          <span class="danger-omen">${escapeHtml(h.omen.upper)}</span>
          <span class="danger-curses">${h.curseCount} curse${h.curseCount > 1 ? 's' : ''} · ${cleared}/${total} ✓</span>
        </div>`;
    })
    .join('');

  return `
    <div class="modal-backdrop almanac-backdrop" role="dialog" aria-modal="true" aria-label="Vigil Almanac and Rules">
      <div class="almanac-book">
        <div class="almanac-spine" aria-hidden="true"></div>

        <!-- Left Vellum Page: Rules Diagram, Controls & Seed Buttons -->
        <section class="almanac-page almanac-left">
          <div class="almanac-kicker">CINDERHALL MANOR · VIGIL ALMANAC</div>
          <h2 class="almanac-title">ASHCLOCK — Rules of the Night</h2>
          <p class="almanac-lead">
            Speak <strong>2 safe English words</strong> at each of the 4 hours (<strong>9 PM → 12 AM</strong>) to save all 4 guests before dawn.
            Each hour hides 1–2 fatal Curse Letters inside its <strong>Omen Word</strong>.
          </p>

          ${renderThreeStepDiagramSvg()}

          <div class="almanac-controls-box">
            <div class="almanac-subhead">CONTROLS &amp; KEY LEGEND</div>
            <div class="controls-grid">
              <span><strong>A–Z</strong> Type letters</span>
              <span><strong>ENTER</strong> Speak vow</span>
              <span><strong>BACKSPACE</strong> Delete</span>
              <span><strong>ESC</strong> Toggle Almanac</span>
            </div>
            <div class="legend-pills-row">
              <span class="legend-pill is-suspect">? AMBER OMEN SUSPECT</span>
              <span class="legend-pill is-cleared">✓ SAGE CLEARED</span>
              <span class="legend-pill is-shattered">✕ CRIMSON SHATTERED (GLOBAL)</span>
            </div>
          </div>

          <div class="almanac-actions">
            <button type="button" class="brass-btn is-primary" data-action="start-play">BEGIN VIGIL</button>
            <button type="button" class="brass-btn" data-action="daily-seed">DAILY SEED</button>
            <button type="button" class="brass-btn" data-action="random-seed">RANDOM SEED</button>
          </div>
        </section>

        <!-- Right Vellum Page: Codex, Rule Family Matrix, Seed Danger Profile -->
        <section class="almanac-page almanac-right">
          <div class="almanac-kicker">OFFLINE CODEX &amp; SEED PROFILE · ${escapeHtml(snap.seedLabel)}</div>
          <div class="codex-stats-bar">
            <div class="codex-stat"><strong>${dictSize}</strong><span>Offline Words</span></div>
            <div class="codex-stat"><strong>PAR ${snap.parLoops}</strong><span>Target Loops</span></div>
            <div class="codex-stat"><strong>30+</strong><span>Min Safe/Slot</span></div>
          </div>

          <div class="almanac-subhead">RULE FAMILY MATRIX</div>
          <div class="matrix-list">${familyRows}</div>

          <div class="almanac-subhead">SEED DANGER PROFILE (${escapeHtml(snap.seedLabel)})</div>
          <div class="danger-list">${dangerRows}</div>
        </section>
      </div>
    </div>`;
}
