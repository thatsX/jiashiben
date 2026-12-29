// 单人道具。动作节奏由 motion.css 统一控制。
const COUNTER_PROPS = {
  front: `
    <g class="ticket">
      <path fill="#fffbea" d="M9 62V39l3 2 3-2 3 2 3-2 3 2 3-2v23z"/>
      <path stroke="#ca4642" d="M13 45h10"/>
      <path d="M13 50h7m-7 4h10m-5 4h5"/>
    </g>
    <path d="M6 62h24" stroke-width="3"/>
    <path class="twinkle" fill="#ffe541" d="M34 27q1 10 8 10-7 1-8 10-2-9-9-10 8-1 9-10Z"/>`,
  wash: `
    <g class="clean-plate">
      <ellipse cx="64" cy="62" rx="18" ry="10" fill="#fffdf1"/>
      <ellipse cx="64" cy="62" rx="13" ry="6" fill="#ccf1f5" stroke="#5484a5"/>
    </g>
    <g class="scrubber">
      <rect x="54" y="53" width="19" height="10" rx="3" fill="#69ae78"/>
      <rect x="54" y="50" width="19" height="9" rx="3" fill="#ffda57"/>
      <path d="M57 61q-6-9-9-2-7 0-4 6h18q1-5-5-4" fill="white" stroke="#5c97af"/>
    </g>
    <g fill="#e5fdff" stroke="#5495bc">
      <circle class="suds" cx="75" cy="54" r="5"/>
      <circle class="suds" cx="59" cy="57" r="3"/>
      <circle class="suds" cx="85" cy="57" r="4"/>
    </g>
    <path class="twinkle" fill="#fffbd6" d="M81 34q1 9 7 9-6 2-7 10-1-8-7-10 6-1 7-9Z"/>`,
  kitchen: `
    <path class="flame" fill="#ffbb28" stroke="#e14b24" d="M17 68l-2-10 8 7 4-12 6 10 9-7-1 12z"/>
    <g class="wok">
      <path d="M42 54l18-3" stroke-width="6"/>
      <path d="M46 53l13-2" stroke="#cf8250" stroke-width="3"/>
      <path fill="#484757" d="M10 51q18-5 36 0l-2 6q-13 17-31 1z"/>
      <path d="M16 56l7 5" stroke="#aca7a7"/>
    </g>
    <path class="greens" fill="#88c945" d="M26 51Q10 39 20 39q4 0 5 7 3-11 8-5 2 5-7 10Z"/>
    <path class="carrot" fill="#ff8335" d="M24 50l5-10 7 6-8 6Z"/>
    <path class="egg" fill="#ffdd59" d="M33 52l-4-6 5-5 7 4-1 6Z"/>`
};

// 两人同岗时，左侧继续颠锅，右侧揭开蒸笼。洗碗从左往右交接同一只碗。
const STEAMER = `
  <g class="steamer">
    <path d="M65 66h28" stroke="#ff9621" stroke-width="4"/>
    <path d="M61 54h36" stroke-width="4"/>
    <path fill="#85b9bb" d="M64 52h30l-2 11q-13 4-26 0Z"/>
    <path fill="#e8aa58" d="M63 46h32v11q-16 4-32 0Z"/>
    <ellipse cx="79" cy="46" rx="16" ry="4.5" fill="#a46338"/>
    <path fill="#fff6da" d="M66 46q1-11 7-9 6 1 6 10-7 3-13-1Zm13 1q1-12 8-9 5 1 5 8-5 4-13 1Z"/>
    <path stroke="#ce9560" d="M71 40l2 2 2-2m9 1 2 2 2-2"/>
    <path d="M65 53q14 4 28 0" stroke="#ffdc91"/>
    <path class="steam-puff" d="M70 42c-8-6 6-8 0-15m11 17c-7-6 6-9 0-14m9 11c-5-6 5-7 0-12" stroke="#fff8e6" stroke-width="3"/>
    <g class="pot-lid">
      <path fill="#ffc775" d="M62 44q4-17 34 0v3q-17 5-34 0Z"/>
      <path d="M63 44q16 4 32 0" stroke="#a35b31"/>
      <path d="M76 37v-4h6v4" stroke-width="3"/>
    </g>
  </g>`;

const DISH_RELAY = `
  <g class="dish-relay">
    <path fill="#fffdeb" d="M24 54h30q-3 15-15 14T24 54Z"/>
    <path d="M28 60q11 4 22 0" stroke="#4c8cac"/>
    <ellipse cx="39" cy="54" rx="15" ry="5" fill="#def7f9"/>
    <path class="leftovers" fill="#c77638" stroke="#935236" d="M29 54l5-4 4 4 6-5 5 6q-11 4-20-1Z"/>
  </g>
  <g class="relay-sponge">
    <rect x="29" y="44" width="20" height="11" rx="3" fill="#72b378"/>
    <rect x="29" y="42" width="20" height="9" rx="3" fill="#ffcf49"/>
    <path d="M27 55q-4-7 3-6 4-7 7 0 6 0 4 7Z" fill="white" stroke="#69a5bd"/>
  </g>
  <g class="relay-soap" fill="#eeffff" stroke="#5793b1">
    <circle cx="48" cy="50" r="4"/><circle cx="26" cy="43" r="3"/><circle cx="39" cy="39" r="2"/>
  </g>
  <path class="relay-glint" fill="#fff7a8" d="M87 25q1 9 7 9-6 2-7 10-1-8-7-10 6-1 7-9Z"/>`;

// 夜间仍用原排班字段。撤掉厨具，沿用原来台面的站位和体力条。
function nightDesk(label) {
  return `<span class="night-desk" aria-hidden="true"><b>“${label}”</b></span>`;
}

const NIGHT_PROPS = {
  front: `
    <g class="hotline">
      <path fill="#bb2836" d="M8 55h25l6 11H3Z"/>
      <path fill="#622337" d="M3 66h36v4H3Z"/>
      <ellipse cx="21" cy="61" rx="8" ry="4.5" fill="#ffefc3"/>
      <ellipse cx="21" cy="61" rx="4" ry="2" fill="#302338"/>
    </g>
    <path class="phone-ring" d="M3 42l-5-5m10 2-2-7m36 11 5-5" stroke="#ffda52" stroke-width="3"/>
    <path class="receiver" fill="#fc4147" d="M2 54Q0 42 21 43T40 54l-10 1-2-5H14l-2 5Z"/>
    <g class="hush" fill="#fff6d0">
      <path d="M67 26l5-6q-3-2-3-7 0-9 14-9t14 9q0 10-17 9Z"/>
      <path stroke-width="3" d="M76 14h.1m7 0h.1m7 0h.1"/>
    </g>`,
  wash: `
    <path fill="#44465d" d="M50 60h40l4 5-2 15H50Z"/>
    <g class="redacted">
      <path fill="#fff3ce" d="M58 63V35h19l6 6v22Z"/>
      <path d="M76 36v6h6M62 43h10m-10 5h16m-16 5h16m-16 5h8" stroke-width="3"/>
    </g>
    <path d="M54 63h32" stroke-width="3"/>
    <path d="M53 68h37v13H53Z" fill="#222238"/>
    <path class="shreds" stroke="#fff3ce" stroke-width="3" d="M59 71v13m5-13v10m5-10v15m5-15v12m5-12v9m5-9v13"/>
    <path d="M89 65h1" stroke="#8dff94" stroke-width="2"/>`,
  kitchen: `
    <g class="dossier">
      <path fill="#d5a254" d="M7 57l35-2 12 13-43 5Z"/>
      <path fill="#fff4cf" d="M12 53l31-2 8 14-35 4Z"/>
      <path d="M18 57l10-1m-8 5 6-1"/>
      <g class="secret">
        <circle cx="37" cy="59" r="9" fill="#fff8da" stroke="#d22631"/>
        <text x="37" y="63" fill="#d22631" stroke="none" font-weight="900" font-size="12" text-anchor="middle">秘</text>
      </g>
    </g>
    <g class="stamp">
      <path fill="#b2323e" d="M31 54l2-8a6 6 0 1 1 8 0l2 8Z"/>
      <rect x="26" y="53" width="22" height="7" rx="2" fill="#392638"/>
      <path d="M28 58h18" stroke="#ff5742"/>
    </g>`
};

function stationEffect(id, night, level = 0, paired = false) {
  // 满级的盘子和喷淋直接画在传送带上，夜班则继续用夜间道具。
  if (!night && id === 'wash' && level === 3) return '';
  let props = (night ? NIGHT_PROPS : COUNTER_PROPS)[id];
  if (!night && paired && id === 'kitchen') props = `<g class="fry-station">${props}</g>${STEAMER}`;
  if (!night && paired && id === 'wash') props = DISH_RELAY;
  if (!props) return '';
  return `<svg class="work-fx" viewBox="0 0 100 70" aria-hidden="true"
    fill="none" stroke="#452c31" stroke-width="1.7" stroke-linecap="round"
    stroke-linejoin="round">${props}</svg>`;
}

function tiredMark(c) {
  if (!isTired(c)) return '';
  return c.id === 'ningetsu' ? '<i class="drowsy" aria-hidden="true">zZ</i>' : '<i class="sweat" aria-hidden="true"></i>';
}

function workerEffect(c, job) {
  const sweat = tiredMark(c);
  if (job !== 'buy') return sweat;
  return sweat + `<svg class="briefcase" viewBox="0 0 42 38" aria-hidden="true"
    stroke="#171424" stroke-width="2" stroke-linejoin="round">
    <rect x="14" y="5" width="14" height="13" rx="3" fill="none" stroke-width="4"/>
    <rect x="2" y="11" width="38" height="25" rx="3" fill="#383643"/>
    <path d="M3 20h36M6 13h30" stroke="#848396"/>
    <path fill="#f5c95c" d="M9 18h5v6H9Zm19 0h5v6h-5Z"/>
    <path class="case-glint" fill="#fff7bb" stroke="none" d="M32 7l2 7 7 2-7 2-2 7-2-7-7-2 7-2Z"/>
  </svg>`;
}
