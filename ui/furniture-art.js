// 画稿以家具本身为坐标系，在货架、试摆和家中按相同比例缩放。
const ROOM_ART = {
  kumquat: ['0 0 80 118', `
    <path d="M39 91Q48 58 30 33M42 67l14-23" fill="none" stroke="#79452c" stroke-width="7"/>
    <g class="tree-crown">
      <path fill="#6b9d45" d="M13 49Q-5 27 19 23 15 4 37 11 56 1 59 23 83 24 69 47 80 67 53 62 35 75 23 62 2 70 13 49Z"/>
      <path d="M15 31q-1-12 17-3-5 11-17 3ZM52 54q5-16 16-10-4 12-16 10ZM39 24Q31 9 25 16q1 8 14 8Z" fill="#b0d766" stroke-width="2"/>
      <g fill="#ffb01a" stroke="#833e25">
        <circle cx="48" cy="24" r="9"/><circle cx="27" cy="44" r="10"/><circle cx="51" cy="48" r="8"/>
        <circle class="new-fruit" cx="13" cy="56" r="8"/>
      </g>
      <path d="M44 22l3-2m-25 22 4-3m22 7 2-1" stroke="#fff6a0"/>
    </g>
    <path fill="#db7044" d="M15 83h50l-6 29H21Z"/>
    <rect x="10" y="77" width="60" height="10" rx="3" fill="#ffb36a"/>
    <path d="M39 89l11 10-11 10-11-10Z" fill="#b33227" stroke="none"/>
    <path d="M35 98h8m-4-4v9" stroke="#ffe270"/>
  `],
  fan: ['0 0 84 130', `
    <path d="M37 63h10v53H37Z" fill="#b2ded2"/>
    <path d="M12 125q3-17 30-17t30 17Z" fill="#6bb4b1"/>
    <path d="M32 113h6m5 0h6m5 1h4" stroke="#fff0c6"/>
    <circle cx="42" cy="42" r="39" fill="#daf0e3"/>
    <g class="fan-blades" fill="#48a9a4">
      ${[0,120,240].map(a => `<path transform="rotate(${a} 42 42)" d="M42 42Q6 20 34 11 62 4 42 42Z"/>`).join('')}
    </g>
    <circle cx="42" cy="42" r="32" fill="none" stroke="#3a534c" stroke-width="2"/>
    <path d="M42 4v76M4 42h76M15 15l54 54m0-54L15 69" stroke="#344d51" stroke-width="1.7"/>
    <circle cx="42" cy="42" r="9" fill="#ffc44e"/>
    <path class="fan-air" d="M10 32h-20q-10-6-1-10M5 43h-30m34 11h-20q-12 5-3 11" fill="none" stroke="#e6ffff"/>
  `],
  shelf: ['0 0 112 66', `
    <path d="M14 43v19l20-17m62-2v19L75 45" fill="#724830"/>
    <path d="M8 13h15v34H8Z" fill="#c46b52"/>
    <path d="M23 6h16v41H23Z" fill="#6ba6a3"/>
    <path d="M39 12h14v35H39Z" fill="#e8af40"/>
    <g class="shelf-comic"><path d="M54 5h17v42H54Z" fill="#cd79a4"/><path d="M58 14h9m-9 6h9" stroke="#fff1ce"/></g>
    <path d="M74 9l15-4 12 38-15 4Z" fill="#6784bd"/>
    <path stroke="#ffe9ac" d="M12 21h7m8-7h8m-8 6h8m8 14h6m-6 5h6m32-22 7-2"/>
    <rect x="2" y="46" width="108" height="9" rx="2" fill="#e29b60"/>
  `],
  // 家具店看正面，在家看背面。机顶、散热槽、铭牌和电线都朝向镜头。
  tvBack: ['0 0 150 92', `
    <ellipse cx="73" cy="83" rx="68" ry="7" fill="#43282855" stroke="none"/>
    <path d="M19 71v10h18v-9m73 0v9h17V70" fill="#452f31"/>
    <path fill="#b86b3c" d="M6 9Q6 4 12 4h123q6 0 6 5v59l-9 9H15L6 68Z"/>
    <path fill="#e6a765" d="M6 9Q6 4 12 4h123q6 0 6 5l-10 9H16Z"/>
    <path d="M20 11h47m9 0h4" stroke="#fbe0a3"/>
    <rect x="14" y="16" width="119" height="62" rx="6" fill="#694a45"/>
    <path d="M24 27h98l-12 43H37Z" fill="#3e3540"/>
    <path d="M24 27h98l-11 12H36Z" fill="#90746a"/>
    <rect x="35" y="38" width="77" height="35" rx="4" fill="#564550"/>
    <g stroke="#251e2b" stroke-width="2.6">
      <path d="M37 31h73M40 34h67M42 45h35M42 50h35M42 55h35M42 60h35"/>
      <path d="M21 40v15m4-15v15m98-15v15m4-15v15"/>
    </g>
    <path d="M84 45h21v16H84Z" stroke-width="1" fill="#ffdb6c"/>
    <path d="M98 46l-8 7h5l-2 7 8-9h-6Z" stroke="none" fill="#4b3037"/>
    <circle class="tv-power" cx="123" cy="68" r="3.5" fill="#db5346" stroke-width="1.8"/>
    <path d="M63 67q-7 21 29 17t49 1" stroke="#302933" stroke-width="4" fill="none"/>
  `],
  tv: ['0 0 124 82', `
    <rect x="4" y="5" width="116" height="72" rx="7" fill="#744436"/>
    <rect x="4" y="2" width="116" height="70" rx="7" fill="#e79556"/>
    <rect x="11" y="9" width="85" height="56" rx="10" fill="#343949"/>
    <path d="M16 40l23-25m-9 26 21-26" stroke="#5e6979" stroke-width="5"/>
    <g class="broadcast">
      <rect x="13" y="11" width="81" height="52" rx="9" fill="#68c5be" stroke="none"/>
      <path d="M23 46q26-9 58-3-12 24-46 13Z" fill="#40333e"/>
      <path d="M73 48l16-9" stroke-width="6"/>
      <g class="tv-egg"><path d="M32 34q-3-8 10-8 8-10 17-1 16-1 12 10-9 10-20 4-17 6-19-5Z" fill="#fffbe3" stroke-width="2"/><circle cx="52" cy="31" r="7" fill="#ffb017" stroke="#d77929" stroke-width="2"/></g>
      <circle cx="84" cy="20" r="4" fill="#ef4432" stroke="none"/>
    </g>
    <circle cx="108" cy="20" r="7" fill="#fff4cb"/><path d="M104 24l8-9m-9 27h9m-9 7h9m-9 7h9"/>
    <path d="M19 77v3m85-3v3" stroke-width="6"/>
  `],
};

function furnitureArt(id, inRoom = false) {
  const [box, art] = ROOM_ART[id === 'tv' && inRoom ? 'tvBack' : id];
  return `<svg viewBox="${box}" class="furn-art" aria-hidden="true" stroke="#442d31"
    stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round">${art}</svg>`;
}

// 小人沿用原立绘，道具不额外画手。漫画复用内页翻动的动作。
const GAMEPAD = `<svg viewBox="0 0 92 52" stroke="#382634" stroke-width="4" stroke-linejoin="round">
  <path fill="var(--pad)" d="M10 16Q13 2 25 4l10 3h22l10-3q12-2 15 12l6 23q0 13-13 8L61 34H31L17 47Q4 52 4 39Z"/>
  <path d="M20 14h6v6h6v6h-6v6h-6v-6h-6v-6h6Z" fill="#40364c" stroke-width="2"/>
  <path d="M39 23h5m4 0h5" stroke-linecap="round"/>
  <g stroke-width="2.5"><circle cx="64" cy="26" r="5" fill="#ffcf4d"/>
  <circle class="pad-key" cx="73" cy="17" r="5" fill="#fc5148"/></g>
</svg>`;

const FURNITURE_PROPS = {
  gaming: GAMEPAD, victory: GAMEPAD, defeat: GAMEPAD,
  watering: `<svg viewBox="0 0 76 55" stroke="#402f36" stroke-width="4" stroke-linejoin="round">
    <path d="M55 14Q75 9 72 25T55 40" fill="none"/>
    <path d="M25 39 5 15l7-5 16 14V12h33l-3 36H28Z" fill="#6bc3d8"/>
    <path d="M4 19l11-11M24 11h40" stroke-width="6"/><path stroke="#defefa" d="M37 18v20"/>
    <g transform="translate(4 18) rotate(32)">
      <path class="tree-rain" d="M-6 8l-6 10M0 9l-2 14M6 8l2 10" stroke="#9bf3ff" stroke-width="4" stroke-linecap="round"/>
    </g>
  </svg>`,
  cooling: `<svg viewBox="0 0 60 44" stroke="#e6ffff" fill="none" stroke-linecap="round" stroke-width="4">
    <path d="M56 8H29q-11 0-6-6M47 22H4m52 12H31q-13 0-7 7"/>
  </svg>`,
  watching: `<svg viewBox="0 0 35 66" stroke="#372b39" stroke-width="3">
    <rect x="3" y="4" width="28" height="59" rx="6" fill="#50556a"/>
    <circle cx="12" cy="14" r="5" fill="#ff5946"/>
    <path d="M9 26h6m4 0h6M9 34h6m4 0h6M9 42h6m4 0h6" stroke="#ffe9b8"/>
  </svg>`,
};
