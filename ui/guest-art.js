// 只补齐 assets/customers 中缺图的客人。衣服、表情和发型共用一套坐标，
// 对话头像和餐桌上的小人使用同一幅图。已有 PNG 的角色走原来的贴图逻辑。
const GUEST_ART = {
  worker: { hair: '#524d59', coat: '#4d5e78', fringe: 'messy', face: 'sleepy', outfit: 'tie', tilt: 4 },
  student: { hair: '#935f50', coat: '#fff5df', fringe: 'bob', face: 'smile', outfit: 'sailor', tilt: -5,
    extra: '<path d="M80 32l10 6m-12-1 9 6" stroke="#ffd76a" stroke-width="3.5"/>' },
  granny: { hair: '#c9bfc1', coat: '#ac7493', fringe: 'part', face: 'happy', outfit: 'shawl', tilt: -3,
    back: '<path fill="#c9bfc1" d="M21 32Q5 9 27 4q20-4 22 17z"/><path fill="none" d="M20 18q1-7 8-8" stroke="#fff" opacity=".7"/>' },
  critic: { hair: '#443c3e', coat: '#86715e', fringe: 'part', face: 'stern', outfit: 'tie', tilt: -4 },
  zhulaoban: { hair: '#383845', coat: '#584454', fringe: 'messy', face: 'sleepy', outfit: 'shirt', tilt: -6,
    extra: '<path fill="none" d="M47 77l1 2m5-2v3m6-3v2M26 66h9m32 0h9" opacity=".55"/>' },
  master: { hair: '#a26f56', coat: '#fffaf1', fringe: 'part', face: 'smile', outfit: 'chef', tilt: 3,
    extra: '<path fill="#fffaf1" d="M24 33l-4-10Q6 8 30 8q12-11 27-1 20-9 27 4 13 4 0 16v7Q53 25 24 33Z"/><path fill="none" d="M23 26q26-6 60 1M38 15l2 8m13-10v9m14-8-2 9"/>' },
  banquet_client: { hair: '#80493e', coat: '#c95649', fringe: 'bob', face: 'happy', outfit: 'shawl', tilt: 3,
    extra: '<path fill="#ffd974" d="M84 22l3 7 8 2-7 4-1 8-5-6-8 1 4-7-3-7Z"/>' },
};

const GUEST_FRINGE = {
  messy: `<path d="M15 56Q7 32 24 22l-9-1q9-8 24-8 5-9 20-10l-4 7q20-6 31 9l8-4-4 12q13 13 2 38L79 42l1 8Q66 45 61 31l-1 14-14-12q-7 12-20 14l5-10Z"/>
    <path d="M24 27l10-5m3-1 4-2m28 1 6 4"/>`,
  bob: `<path d="M17 71Q2 30 28 16 59-3 84 21q17 14 5 51l-9-28-8-14 1 12q-14-1-22-15l5 16-19-2 1-10q-3 9-12 14Z"/>
    <path d="M21 32q4-8 11-10m5-2 3-1m27 0 5 3"/>`,
  part: `<path d="M17 64Q2 24 34 14q12-6 23 0 19-6 30 11t3 40L80 42Q59 37 54 22 47 40 25 43Z"/>
    <path d="M23 32l8-7m5-3 5-2m25 2 9 5"/>`,
};

const GUEST_FACES = {
  smile: `<path fill="#ea9797" d="M45 67l17-1q-2 11-9 10-7-1-8-9Z"/>`,
  happy: `<path d="M27 55q7-11 14 0m23 0q7-11 14 0M46 67q7 8 14-1"/>`,
  sleepy: `<path fill="#fff3e7" d="M27 51q6 17 14 0zm37-1q8 17 14 0z"/>
    <path stroke-width="4" d="M25 50h18m19-1h18"/><path stroke-width="5" d="M34 51v4m36-5v4"/>
    <path stroke="#af8c83" d="M30 61l8 1m28-1 9-2"/><path d="M48 71l10-1"/>
    <path fill="#9ed8e5" d="M86 58q-8 12 0 12 6-2 0-12Z"/>`,
  stern: `<path stroke-width="3.5" d="M26 48l15 4m23 0 15-4m-43 4v5m36-6v5"/><path d="M47 71q6-3 12 0"/>`,
};

const GUEST_OUTFITS = {
  tie: `<path fill="#fffdfa" d="M32 78l21 36 20-36Z"/><path fill="#bc514b" d="M47 83h13l-5 7 4 13-6 11-6-11 5-13Z"/>
    <path fill="none" d="M31 86l7 7-5 2 16 18m25-27-6 7 5 2-15 18"/>
    <path fill="#fff8df" d="M65 96h11v7H65Z"/>`,
  sailor: `<path fill="#44516e" d="M26 84l12-7 15 13 14-13 12 8-26 14Z"/>
    <path stroke="#fff" fill="none" stroke-width="1.5" d="M32 84l21 11 19-11"/>
    <path fill="#e65556" d="M52 94q-21-13-14 9l11-4-4 12 8-3 8 4-4-13 11 4q6-22-16-9Z"/>`,
  shawl: `<path fill="#f4d4b9" d="M26 84l9-6 20 8 16-9 10 9-26 14Z"/>
    <path d="M54 100v14" fill="none"/><circle fill="#ffe38e" cx="54" cy="98" r="5"/>`,
  shirt: `<path fill="#cea570" d="M38 79l14 12 17-12-3 16-11-5-1 26-3-26-10 6Z"/>`,
  chef: `<path fill="#bd403b" d="M36 80h35l-16 10 9 11-13-3-10 5 7-13Z"/><path d="M41 104v1m22-1v1m-22 6v1m22-1v1" stroke-width="4"/>`,
};

function guestArtHTML(id) {
  const { hair, coat, fringe, face, outfit, tilt, back = '', extra = '' } = GUEST_ART[id];
  const longHair = fringe === 'bob';
  const eyes = face === 'smile' ? [34, 71].map(x => `
    <g transform="translate(${x} 54)">
      <ellipse rx="6.4" ry="9.5" fill="#755247"/>
      <path d="M-8-6Q-3-12 7-7" stroke-width="4" fill="none"/>
      <circle cx="-2" cy="-4" r="2.7" fill="#fff" stroke="none"/>
      <path d="M-3 5q3 2 6 0" stroke="#ffcc90"/>
    </g>`).join('') : '';
  const glasses = face === 'happy' || face === 'stern' ? `
    <g fill="#fff" fill-opacity=".15" stroke-width="2.2">
      <ellipse cx="34" cy="56" rx="13" ry="10"/><ellipse cx="71" cy="56" rx="13" ry="10"/>
      <path d="M47 55q5-5 11 0M21 54l-5-2m68 2 6-2" fill="none"/>
    </g>` : '';
  return `<svg class="guest-art" viewBox="0 0 108 122" preserveAspectRatio="xMidYMax meet"
      aria-hidden="true" fill="none" stroke="#433536" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">
    <path fill="${hair}" d="${longHair
      ? 'M16 33Q8 45 12 65L5 81l10-3-1 9q24 10 38-5 28 16 47-2l-7-3 9-3Q93 62 95 44L80 25Z'
      : 'M11 46q-3 19 9 32l3-5q24 22 57 2l5 3q16-15 9-36L68 23Z'}"/>
    <path fill="#4a4556" d="M26 106q-6 17 24 13l6-2q28 6 25-11Z"/>
    <path fill="${coat}" d="M36 76q-13 4-19 24l12 7 5-11-4 14q23 10 46 0l-3-13 5 10 12-7Q85 80 69 76Z"/>
    ${GUEST_OUTFITS[outfit]}
    <path fill="#fff1e6" d="M21 101q-8 11 7 11l12-2q4-2 0-7l-7 1-2-4Zm64-1q9 12-7 12l-11-3q-4-6 4-6h6l1-4Z"/>
    <g transform="rotate(${tilt} 54 62)">
      ${back}
      <path fill="#fff1e6" d="M18 51Q8 45 9 57q1 8 11 9 7 15 34 17 27-2 35-18 11-2 9-12-1-7-9-3Q86 16 51 17 21 17 18 51Z"/>
      <g fill="${hair}" class="guest-fringe">${GUEST_FRINGE[fringe]}</g>
      <path stroke-width="1.7" d="M26 44l10-2m30 0 9 2"/>
      <path stroke="#f4aa9e" stroke-width="5" opacity=".75" d="M22 64l6 1m49-1 6-1"/>
      ${eyes}${GUEST_FACES[face]}${glasses}${extra}
    </g>
  </svg>`;
}
