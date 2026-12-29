// 同一套图用于交易所货架、试摆和餐厅。SVG 内不设全局 ID，允许同屏复用。
const DECOR_ART = {
  landscape: `
    <path d="M15 19L49 2l36 17" fill="none"/><circle cx="49" cy="3" r="2"/>
    <path d="M2 12h96v64H2z" fill="#945033"/>
    <path d="M7 17h86v54H7z" fill="#ffda82" stroke="#492826"/>
    <path d="M10 20h80v48H10z" fill="#fff2ca" stroke-width="1.5"/>
    <circle cx="65" cy="34" r="10" fill="#ed5035" stroke="none"/>
    <path d="M11 54l15-18 8 4 10-12 19 24 16-11 10 8v11H11" fill="#89b0a3" stroke="none"/>
    <path d="M11 41l9-10 12 17 5-4 12 13H11M89 37L72 52l-4-3-9 8h30" fill="#346165" stroke="none"/>
    <path d="M11 57h78v10H11" fill="#b6d9c7" stroke="none"/>
    <path d="M42 59h18l-4 4H46zM51 59V48l6 7h-6" fill="#9c4432" stroke-width="1.5"/>
    <path d="M16 60h17m-9 4h14m27-3h17" stroke="white" stroke-width="2"/>
    <path d="M73 26l4 2 4-3m-51 2 3 1 3-2" fill="none" stroke-width="1.6"/>
    <path d="M13 22h5v7h-5z" fill="#bd342c" stroke="none"/>`,
  aquarium: `
    <path d="M8 55h84v20H8z" fill="#814534"/>
    <path d="M11 67h78v5H11zM47 63v10" fill="#c88250" stroke-width="2"/>
    <path d="M5 10h90v50H5z" fill="#62cbd9"/>
    <path d="M7 14h86v6q-13 5-27 1T39 21t-32 0Z" fill="#b5f6e4" stroke="none"/>
    <path d="M9 57q7-20 2-28 10 6 9 18l9-12-4 23m50 0-6-13 10 4 4-21q6 5 1 30" fill="#629459" stroke="#246564" stroke-width="2"/>
    <path d="M7 55q18-5 40 0t46-2v6H7" fill="#f5c871" stroke="none"/>
    <g class="tank-fish">
      <path d="M38 33l-10-6v16l10-6q8 12 22-1-7-14-22-3z" fill="#ff853d" stroke="#7f3429" stroke-width="2"/>
      <path d="M43 32l2 7" stroke="#fff9d4" stroke-width="4"/>
      <circle cx="53" cy="34" r="1.6" stroke="none"/>
    </g>
    <g stroke="#effffe" fill="none" stroke-width="1.8" class="air-bubbles">
      <circle cx="68" cy="30" r="3"/><circle cx="63" cy="22" r="2"/>
    </g>
    <path d="M11 32l11-15m-5 16 9-12" stroke="#fff" opacity=".65"/>
    <path d="M2 6h96v8H2zM2 59h96v6H2z" fill="#41506b"/>`,
  luckyCat: `
    <rect x="16" y="66" width="70" height="10" rx="5" fill="#cf3632"/>
    <path fill="#fff5db" d="M31 66q-5-18 3-27H65q10 14 4 27z"/>
    <path fill="#fff8df" d="M28 20L29 3l15 9Q50 10 58 12L72 3v17Q86 45 50 45T28 20Z"/>
    <path d="M32 15V8l8 6m23 0 6-6v7" fill="#ff8e76" stroke="none"/>
    <path d="M36 26q4-6 8 0m11 0q4-6 8 0M44 32q2 5 6 1 4 4 6-1" fill="none"/>
    <path d="M35 45h31" stroke="#e52c24" stroke-width="6"/>
    <circle cx="49" cy="46" r="4" fill="#fcbd33" stroke-width="2"/>
    <ellipse cx="56" cy="59" rx="9" ry="12" transform="rotate(20 56 59)" fill="#ffcf40"/>
    <path d="M53 56l7 3m-9 1 7 3" stroke-width="2"/>
    <g class="beckon"><path d="M34 56q-15-1-16-19t13-13q5 3-1 12l8 11Z" fill="#fff6d9"/>
      <path d="M20 32l12-2" stroke="#e53728" stroke-width="4"/></g>`,
};

function lightString() {
  const colors = ['#ff6254','#ffe567','#7ae6d0','#ffb4ce'];
  return Array.from({ length: 4 }, (_, i) => `
    <g transform="translate(${i * 100} 0)">
      <path d="M0 1Q50 22 100 1" stroke="#55384a" stroke-width="2" fill="none"/>
      ${[14,38,62,86].map((x,j) => `<g transform="translate(${x} ${j === 0 || j === 3 ? 6 : 11})">
        <path d="M0 0v5" stroke-width="4"/>
        <circle class="bulb" cy="8" r="4.5" fill="${colors[j]}" stroke-width="1.4"/>
      </g>`).join('')}
    </g>`).join('');
}

function decorArt(id) {
  const strand = id === 'fairyLights';
  return `<svg class="ornament ${id}" viewBox="${strand ? '0 0 400 26' : '0 0 100 80'}"
    ${strand ? 'preserveAspectRatio="none"' : ''} stroke="#412d35" stroke-width="3.5"
    stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">
    ${strand ? lightString() : DECOR_ART[id]}
  </svg>`;
}

function counterDecorHTML(station, displayed) {
  return station === 'front' && displayed.includes('luckyCat') ? decorArt('luckyCat') : '';
}
