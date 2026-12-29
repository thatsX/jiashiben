// 手绘纸片。身体、制服、墨镜分层，四种轮廓在窄屏上也能认出。
function nestGuardArt(id) {
  const boss = id==='chief', heavy = id==='heavy', horn = id==='horn';
  const coat = boss?'#9e2946':heavy?'#405771':horn?'#324771':'#393649';
  const hair = boss?'#e7ded1':horn?'#854433':'#363143';
  const skin = heavy?'#e1a174':boss?'#efb88e':'#ffd7ae';
  return `<svg viewBox="0 0 112 110" class="guard-art" stroke="#241b2c" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">
    <g class="suit-legs" fill="#30293b">
      <path d="M37 80l-4 15c-13 6-5 11 5 10l9-1 9-19M56 84l7 19c23 6 29-3 14-9l-2-15"/>
      <path d="M30 99h11m25 0h12" stroke="#72637a" stroke-width="2"/>
    </g>
    <g fill="${coat}">
      <path d="M40 55Q20 59 19 79l12 5 7-8-5 13q20 7 45 0l-4-17 9 10 11-9Q89 53 70 55Z"/>
      <path fill="#fff2da" d="M41 57l15 28 13-28"/>
      <path fill="${boss?'#ffcf48':'#e94954'}" stroke-width="2" d="M50 63l3 6-2 8 5 9 4-10-3-7 3-6"/>
      <path fill="#ffffff29" stroke-width="2" d="M42 59l-5 10 8 2-4 5 15 11zm24 0 7 9-7 3 4 5-14 11z"/>
      <path fill="${skin}" d="M22 75c-11-3-12 13-2 14 11 0 14-12 2-14zm67-7c10-6 15 9 6 13-12 4-16-10-6-13z"/>
      <circle cx="67" cy="74" r="3" fill="#ffe173" stroke-width="1"/>
    </g>
    <g class="suit-head" transform="rotate(${boss?0:horn?6:-4} 55 42)">
      <path fill="${skin}" d="M22 32C6 26 6 50 24 49Q32 66 56 65T88 48c15 0 17-23 0-17C83-1 26-1 22 32Z"/>
      <path fill="#c35d5444" stroke="none" d="M25 45Q27 61 54 64Q81 64 86 45Q58 69 25 45"/>
      <path fill="${hair}" d="M22 38L15 24l7 1-5-11 10 2Q42 2 67 7L78 4l-1 7 14 1-4 7 7 4-7 16-5-13Q69 28 60 20l2 7-23-8-2 7-10-1Z"/>
      <path stroke="#fff" opacity=".34" fill="none" d="M29 16l8-3m7-2 10 1"/>
      ${boss?`<path fill="#ffce4a" d="M31 20L27 4l18 9 10-11 11 11L83 4l-4 16Q55 15 31 20Z"/>
      <path fill="#d52146" d="M51 12l4-5 5 5-5 5z" stroke-width="1.6"/>`:''}
      ${heavy?`<path fill="#546585" d="M16 31Q15 3 55 3t39 28l-10 4-3-10-52 1-3 11z"/>
      <path fill="#96aacc" d="M16 30l9-11 62-1 8 12Q61 24 16 30Z"/>
      <path fill="#f8d861" d="M47 5h16l-2 12H49Z" stroke-width="2"/>`:''}
      ${horn?`<path d="M18 31C13-4 93-5 92 34" fill="none" stroke-width="6"/>
      <g fill="#ec7152"><rect x="10" y="26" width="13" height="22" rx="5"/><rect x="86" y="25" width="13" height="22" rx="5"/></g>`:''}
      <path d="M21 31l33 4c-1 18-29 21-30 2zm68 0-33 4c1 18 29 21 30 2Z" fill="#1e1829"/>
      <path d="M29 35l-1 2 5 7 8-8zm34 2 12-2-7 10-4-2Z" stroke="none" fill="#687495"/>
      <path d="M44 39l-4 5m39-7-4 5" stroke="white" opacity=".75" stroke-width="2"/>
      ${boss?`<path fill="#f2efe0" d="M55 49c-13-5-14 9-24 2 3 13 18 11 24 4 8 7 24 9 25-4-9 7-16-7-25-2Z"/>`:horn?
        '<ellipse fill="#b12e39" cx="55" cy="54" rx="6" ry="6"/>':
        '<path d="M49 55q6-4 12 0m7-4 4 4m0-6 4 4" fill="none" stroke-width="2.6"/>'}
    </g>
    ${heavy?`<g transform="rotate(9 38 77)">
      <path fill="#394865" d="M8 55l26-6 27 6-1 21Q56 93 34 102 10 90 9 75Z"/>
      <path fill="#a7bdd0" d="M14 60l20-5 21 5v15Q52 88 34 96 15 85 15 75Z"/>
      <path fill="#667d99" stroke="none" d="M34 57l19 5v11Q51 86 34 94Z"/>
      <path fill="#ffda6a" d="M34 61l5 9 10 1-8 6 2 10-9-6-8 6 2-10-8-6 10-1Z" stroke-width="2"/></g>`:''}
    ${horn?`<g transform="rotate(14 75 65)">
      <path fill="#f74a4b" d="M54 56h18v16H59l4 11-10 2-5-27Z"/>
      <path fill="#fff3da" d="M61 57Q79 54 93 41v44Q78 72 61 70Z"/>
      <ellipse cx="93" cy="63" rx="12" ry="23" fill="#ff6854"/><ellipse cx="94" cy="63" rx="6" ry="15" fill="#782841"/>
      <circle cx="55" cy="79" r="7" fill="${skin}"/></g>`:''}
    ${boss?`<path d="M36 65Q58 97 77 63" stroke="#ffda58" stroke-width="5" fill="none" stroke-dasharray="2 4"/>
      <path d="M48 81l9-7 8 7-8 8Z" fill="#fff1a2"/>`:''}
  </svg>`;
}

// 结算时随队携带的小道具。
function nestItemArt(id) {
  const art = {
    vest:`<path fill="none" d="M20 21C12-1 52-1 44 22M4 36l56-4"/>
      <path fill="#e85742" d="M19 14h26l3 16 8 27H8l8-27Z"/>
      <path fill="#fff5da" d="M19 34h26v11Q31 56 19 45Z"/>
      <path d="M23 20l2 5m14-5-2 5" stroke="#fff5da"/>`,
    mic:`<path fill="none" d="M12 51C-4 70 45 50 55 60"/>
      <path fill="#7e78aa" d="M9 47l23-31 15 15-32 24Z"/>
      <circle cx="42" cy="21" r="16" fill="#a2b8ca"/>
      <path stroke="#485570" stroke-width="2" d="M36 10l18 18M30 15l18 18M46 9L30 25m22-10L36 31"/>
      <path stroke="#ffcb43" d="M21 34l8 8"/>`,
    soda:`<path fill="#47c6d0" d="M16 11h32v42l-5 5H21l-5-5Z"/>
      <path fill="#fff" d="M16 28l32-9v17l-32 9Z"/>
      <path fill="#ffb52c" d="M35 20L22 36h8l-1 10 13-17h-8Z" stroke-width="2"/>
      <ellipse cx="32" cy="10" rx="16" ry="5" fill="#d2eef4"/><path d="M29 10h8M23 52h18"/>`,
  };
  return `<svg viewBox="0 0 64 64" aria-hidden="true" stroke="#262039" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${art[id]}</svg>`;
}
