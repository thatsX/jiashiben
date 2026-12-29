// 从客席看向员工。画布上沿是操作面，下沿只画柜台背板。
// 版面坐标统一为 100 × 76，升级后保留出小票、洗碗和颠锅的位置。
const EQUIPMENT_LOOKS = {
  front: ['原装收银台', '木柜收银台', '石面双层收银台', '大酒店礼宾台'],
  wash: ['手洗池', '双龙头大水槽', '双龙头沥水架', '全自动洗碗机'],
  kitchen: ['双眼灶', '三眼猛火灶', '四眼排烟灶', '镶金四眼灶'],
};

function tillParts(level) {
  // 看到的是收银机后盖、支座和出纸口，屏幕与钱箱朝内。
  const register = `
    <path d="M8 19l4-9h17l5 9v3H8Z" fill="#504449"/>
    <path d="M18 7h6v10h-6Z" fill="#abafb4"/>
    <path d="M5 0h29l-2 13H6Z" fill="#474351"/>
    <path d="M7 2h25M10 9h7m2 0h2" stroke="#9d97a2" stroke-width="1.5"/>
    <path d="M11 17h16" stroke="#221d29" stroke-width="3"/>`;
  if (level === 1) {
    return `
      <path fill="#9a5636" d="M6 23h88v48H6Z"/>
      <path fill="#c88751" d="M9 30h82v35H9Z"/>
      <path d="M20 31v33m12-33v33m12-33v33m12-33v33m12-33v33m12-33v33" stroke="#884628"/>
      <path d="M13 37q5 9 0 21m13-7v7m12-20v13m22-17v19m12-8 1 16m13-25v9" stroke="#efb97e" stroke-width="1.4"/>
      <path fill="#edb16e" d="M2 21l7-12h82l7 12v6H2Z"/><path d="M3 22h94" stroke="#9a5436"/>
      <path d="M5 71h90" stroke-width="4"/>
      ${register}`;
  }
  const deluxe = level === 3;
  const stone = deluxe ? '#393039' : '#d2cebd';
  const metal = deluxe ? '#f3c660' : '#827d75';
  return `
    <path fill="${stone}" d="M5 25h90v45H5Z"/>
    <path fill="${metal}" d="M5 66h90v6H5Z"/>
    <path d="M9 55l23-15 7 2 15-8m11 32 7-11 8 1 12-10M11 60l18-10" stroke="${deluxe ? '#685053' : '#ebeadd'}" stroke-width="1.5"/>
    <path fill="#f9ebd4" d="M2 21l7-12h82l7 12v7H2Z"/>
    ${register}
    ${deluxe ? `
      <path fill="#69253b" d="M10 30h80v33H10Z"/>
      <path stroke="#d5984b" d="M15 34v25h70V34ZM20 37v19m6-19v19m6-19v19m36-19v19m6-19v19m6-19v19"/>
      <path fill="#f6da82" d="M2 20h96v6H2Z"/>
      <path fill="#9b642c" d="M3 24h94"/>
      <path fill="#292536" stroke="#f4ce69" d="M50 30l15 16-15 16-15-16Z"/>
      <text x="50" y="51" font-weight="900" font-size="14" fill="#ffe28b" stroke="none" text-anchor="middle">家</text>
      <path stroke="#e6b54a" d="M41 65h18M39 68h22"/>
      <g class="desk-bell">
        <path fill="#eec055" d="M75 17q0-12 9-12t9 12Z"/><path d="M74 18h20M84 5V2m-2 0h4"/>
        <path stroke="#fff8cf" d="M79 12l2-3"/>
      </g>
      <g class="desk-plaque">
        <path fill="#342a38" stroke="#dbb868" d="M49 10h17l3 9H46Z"/><path stroke="#ffdd87" d="M51 15h12"/>
      </g>`
    : `
      <path stroke="#817769" d="M30 32v33m40-33v33M7 61h86"/>
      <path fill="#e6e3dc" d="M37 17h53l5 10v6H35Z"/>
      <path stroke="#8a7b74" d="M36 27h58"/>
      <path fill="#fff9e6" d="M57 19l15-1 4 6H60Z"/>
      <path d="M61 21h9" stroke="#978878"/>
      <path fill="#587284" d="M79 12h10l-1 10h-8Z"/>
      <path d="M81 12l-2-8m6 8 2-10m-2 10 6-6"/>
    `}`;
}

function sinkParts(level) {
  const taps = [level === 1 ? 26 : 44, 79].map(x => `
    <g class="sink-tap" transform="translate(${x} 0)">
      <ellipse cx="0" cy="24" rx="5" ry="2.4" fill="#d4edee"/>
      <path d="M0 24V6Q0-3-6-3t-6 10" stroke-width="6"/>
      <path d="M0 24V6Q0-3-6-3t-6 10" stroke="#f1faf8" stroke-width="2.6"/>
      <path d="M-14 8h4M0 17l6-3"/>
    </g>`).join('');
  return `
    <path fill="#8dabb2" d="M6 25h88v46H6Z"/>
    <path fill="#b6cdd0" d="M10 34h80v29H10Z"/>
    <path stroke="#dfeeed" d="M13 36h73M14 60V39m5 19V43m67-4v20"/>
    <path stroke="#597884" d="M7 64h86"/>
    <path fill="#d9ebe9" d="M2 25l7-17h82l7 17v5H2Z"/>
    <path d="M3 26h94" stroke="#79949b"/>
    <path fill="#527585" d="M${level === 1 ? '14 11h72l5 12H9' : '35 11h51l5 12H32'}Z"/>
    <path fill="#82d6ec" stroke="none" d="M${level === 1 ? '12 17q10 3 24 0' : '35 17'}q12 3 25 0t27 0l2 5H${level === 1 ? 11 : 34}Z"/>
    ${taps}
    ${level === 2 ? `
      <g class="dish-rack">
        <path fill="#6da0a7" d="M5 19h27v6H5Z"/>
        ${[10,16,22,28].map(x => `<ellipse cx="${x}" cy="10" rx="4" ry="11" fill="#fffdf1" stroke-width="1.5" transform="rotate(-12 ${x} 10)"/>`).join('')}
        <path d="M5 12h27v12H5Zm6 1v10m7-10v10m7-10v10" stroke="#475667" stroke-width="1.8"/>
      </g>` : ''}`;
}

// 传送带从左往右走。洗涤罩挡住送入的盘子，干净的从另一端出来。
function autoWasher() {
  const stack = dirty => [0, -5, -10].map(y => `
    <g class="washer-bowl" transform="translate(${dirty ? 4 : 74} ${y + 13})">
      <path fill="${dirty ? '#e4bc7c' : '#fffcef'}" d="M0 0h22q-1 8-11 8T0 0Z"/>
      <path d="M4 3h14" stroke="${dirty ? '#be834c' : '#5c9ba9'}" stroke-width="1.3"/>
    </g>`).join('');
  return `
    <path fill="#558a92" d="M7 24h86v47H7Z"/>
    <path fill="#a8d3d1" d="M11 31h78v33H11Z"/>
    <path stroke="#f0f8f1" d="M15 36v23m5-17v16m3-25h61"/>
    <path stroke="#609e9d" d="M65 54h18m-18 4h18"/>
    <path fill="#e9f1e5" d="M2 22l7-13h82l7 13v6H2Z"/>
    <path d="M6 24h88" stroke="#66868d" stroke-dasharray="4 3"/>
    <g class="tray-in">
      ${stack(true)}
      <path stroke="#995236" d="M9 3l3-4 4 4m2 0 3-3"/>
    </g>
    <g class="tray-out">${stack(false)}</g>
    <path fill="#73aeaf" d="M25 20V4l6-7h38l6 7v16Z"/>
    <path fill="#d7eeeb" d="M25 4h50v17H25Z"/>
    <path fill="#44677f" d="M31 7h38v11H31Z"/>
    <path class="jets" d="M37 10l-2 5m8-5-2 5m8-5-2 5m8-5-2 5m8-5-2 5" stroke="#a9f4ff"/>
    <circle class="cycle-led" cx="64" cy="0" r="2.5" fill="#69e6ad" stroke-width="1.2"/>
    <path class="rinse-shine" fill="#fff1a0" d="M91-14q0 7 7 8-7 0-7 8-1-7-7-8 7-1 7-8Z"/>
    <path d="M33 49q4-4 8 0t8 0 8 0m-24 5q4-4 8 0t8 0 8 0" stroke="#639b9b"/>`;
}

function stoveParts(level) {
  const gold = level === 3;
  const trim = gold ? '#ffce58' : '#d2d7d6';
  const top = gold ? '#8b4b24' : '#767f8c';
  const positions = level === 1 ? [[24,18],[51,18],[78,18]] : [[41,10],[73,10],[25,22],[58,22]];
  return `
    <path fill="${gold ? '#801d24' : level === 1 ? '#526a7e' : '#424753'}" d="M6 25h88v46H6Z"/>
    <path fill="${top}" d="M2 27L9 5h82l7 22Z"/>
    <path fill="${trim}" d="M2 27h96v5H2ZM5 66h90v6H5Z"/>
    ${positions.map(([x,y]) => `<g class="burner" transform="translate(${x} ${y})">
      <ellipse rx="12" ry="4.7" fill="#2c2630" stroke="${trim}" stroke-width="1.5"/>
      <ellipse rx="6" ry="2.2" fill="#161724" stroke="${gold ? '#ffab42' : '#68dff4'}" stroke-width="1.3"/>
      <path d="M-14 0h5m18 0h5M0-6v3m0 6v3"/>
    </g>`).join('')}
    <path d="M12 39h76v21H12Z" stroke="${trim}"/>
    ${gold ? `
      <path stroke="#f6c562" d="M16 43h9v5h-5v-2m64-3h-9v5h5v-2M16 56h9m50 0h9M32 50h5m26 0h5"/>
      <path fill="#ffcc54" d="M41 55q-2-6 3-11l3 6 5-10 3 9 4-5q4 7-1 12Z"/>`
    : '<path stroke="#81919d" d="M20 43h60m-60 4h60M20 51h60m-60 4h60"/>'}`;
}

function rangeHood(level) {
  const trim = level === 3 ? '#ffcd59' : '#bdc8d4';
  return `<svg class="range-hood" viewBox="0 0 100 32" preserveAspectRatio="none" aria-hidden="true"
      fill="#383444" stroke="#3a2d38" stroke-width="2" stroke-linejoin="round">
    <path d="M40-33h22v48H40Z" fill="${trim}"/>
    <path d="M46-32V7" stroke="#fff" opacity=".5" stroke-width="3"/>
    <path d="M39-10h24v4H39Z" fill="${trim}"/>
    <path d="M2 21L21 8h58l19 13v6L90 31H10l-8-4Z" fill="${level === 3 ? '#a52d33' : '#858e9c'}"/>
    <path fill="${trim}" d="M2 20h96v6H2Z"/>
    <path d="M12 27h76l-5 4H17Z"/>
    <path d="M22 29h56" stroke="#968d95" stroke-dasharray="4 3"/>
    <path d="M16 23h6m2 0h5M78 23h6"/>
  </svg>`;
}

function equipmentHTML(id, level) {
  if (!level) return `<img src="${STATION_SPOTS[id].img}" alt="">`;
  const parts = id === 'front' ? tillParts(level) : id === 'kitchen' ? stoveParts(level)
    : level === 3 ? autoWasher() : sinkParts(level);
  const hood = id === 'kitchen' && level >= 2 ? rangeHood(level) : '';
  return `${hood}<svg class="new-machine" viewBox="0 0 100 76" preserveAspectRatio="none"
    stroke="#40313b" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true">
    <path d="M13 69v4m74-4v4" stroke-width="5"/>
    ${parts}
  </svg>`;
}
