// Original inline SVG guest medallions and clock crest art for Cinderhall manor.

export function renderClockCrestSvg() {
  return `
    <svg class="crest-svg" viewBox="0 0 40 40" aria-hidden="true">
      <circle cx="20" cy="20" r="17" fill="#1b151e" stroke="#d8a95b" stroke-width="2"/>
      <circle cx="20" cy="20" r="13.5" fill="none" stroke="#6c5233" stroke-width="1" stroke-dasharray="2 2.4"/>
      <line x1="20" y1="7" x2="20" y2="10" stroke="#f0c878" stroke-width="1.5"/>
      <line x1="20" y1="30" x2="20" y2="33" stroke="#f0c878" stroke-width="1.5"/>
      <line x1="7" y1="20" x2="10" y2="20" stroke="#f0c878" stroke-width="1.5"/>
      <line x1="30" y1="20" x2="33" y2="20" stroke="#f0c878" stroke-width="1.5"/>
      <line x1="20" y1="20" x2="20" y2="11.5" stroke="#f7e7c4" stroke-width="2" stroke-linecap="round"/>
      <line x1="20" y1="20" x2="27" y2="16" stroke="#e64553" stroke-width="2" stroke-linecap="round"/>
      <circle cx="20" cy="20" r="2.4" fill="#f3b856"/>
    </svg>
  `;
}

export function renderGuestPortraitSvg(portraitId, status) {
  const accent =
    status === 'saved'
      ? '#4cc98a'
      : status === 'lost'
        ? '#8b303a'
        : status === 'active'
          ? '#f3b856'
          : '#7d738a';
  const haloOpacity = status === 'lost' ? '0.18' : status === 'active' ? '0.45' : '0.28';

  const silhouettes = {
    corvus: `
      <path d="M12 48 C13 36, 18 33, 24 33 C30 33, 35 36, 36 48 Z" fill="#2c2434" stroke="${accent}" stroke-width="1.2"/>
      <circle cx="24" cy="21" r="7.5" fill="#d9c6b0"/>
      <path d="M15 21 C15 11, 33 11, 33 21 C31 16, 17 16, 15 21 Z" fill="#231c2b"/>
      <path d="M16 14 L24 9 L32 14 L29 17 L19 17 Z" fill="${accent}"/>
      <path d="M19 34 L24 41 L29 34" fill="none" stroke="#f3d8a3" stroke-width="1.4"/>
    `,
    vance: `
      <path d="M11 48 C12 35, 17 32, 24 32 C31 32, 36 35, 37 48 Z" fill="#252836" stroke="${accent}" stroke-width="1.2"/>
      <circle cx="24" cy="21" r="7.5" fill="#d3bea7"/>
      <path d="M16 18 C17 11, 31 11, 32 18 L30 16 L18 16 Z" fill="#3a3342"/>
      <circle cx="21" cy="21" r="2.4" fill="none" stroke="${accent}" stroke-width="1.3"/>
      <circle cx="27" cy="21" r="2.4" fill="none" stroke="${accent}" stroke-width="1.3"/>
      <line x1="23.4" y1="21" x2="24.6" y2="21" stroke="${accent}" stroke-width="1.2"/>
    `,
    mireille: `
      <path d="M12 48 C13 35, 18 32, 24 32 C30 32, 35 35, 36 48 Z" fill="#32212e" stroke="${accent}" stroke-width="1.2"/>
      <circle cx="24" cy="22" r="7.2" fill="#e1cfba"/>
      <path d="M15 26 C14 12, 34 12, 33 26 C31 19, 17 19, 15 26 Z" fill="#4b2938"/>
      <circle cx="24" cy="12" r="3" fill="${accent}"/>
      <path d="M20 34 L24 39 L28 34" fill="none" stroke="${accent}" stroke-width="1.5"/>
    `,
    thorne: `
      <path d="M11 48 C11 33, 16 28, 24 28 C32 28, 37 33, 37 48 Z" fill="#231f29" stroke="${accent}" stroke-width="1.2"/>
      <path d="M14 28 C14 11, 34 11, 34 28 C30 23, 18 23, 14 28 Z" fill="#18151d" stroke="${accent}" stroke-width="1.1"/>
      <circle cx="24" cy="22" r="6.5" fill="#ccb7a0"/>
      <line x1="24" y1="33" x2="24" y2="43" stroke="${accent}" stroke-width="1.8"/>
      <line x1="20" y1="37" x2="28" y2="37" stroke="${accent}" stroke-width="1.8"/>
    `,
  };

  const lostSlash =
    status === 'lost'
      ? '<line x1="9" y1="9" x2="39" y2="39" stroke="#e63946" stroke-width="2.6" stroke-linecap="round"/>'
      : '';

  return `
    <svg class="guest-portrait" viewBox="0 0 48 48" aria-hidden="true">
      <defs>
        <radialGradient id="halo-${portraitId}-${status}" cx="50%" cy="42%" r="54%">
          <stop offset="0%" stop-color="${accent}" stop-opacity="${haloOpacity}"/>
          <stop offset="100%" stop-color="#14101a" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect x="2" y="2" width="44" height="44" rx="10" fill="#17121d" stroke="${accent}" stroke-width="1.6"/>
      <circle cx="24" cy="22" r="20" fill="url(#halo-${portraitId}-${status})"/>
      ${silhouettes[portraitId] || silhouettes.corvus}
      ${lostSlash}
    </svg>
  `;
}

export function renderCandlePipsHtml(candlesLeft, totalCandles) {
  let html = '';
  for (let i = 0; i < totalCandles; i += 1) {
    const lit = i < candlesLeft;
    html += `<span class="candle-pip ${lit ? 'lit' : 'snuffed'}" title="${lit ? 'Vigil candle lit' : 'Candle snuffed'}"></span>`;
  }
  return html;
}
