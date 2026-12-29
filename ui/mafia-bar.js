// 酒吧只画一次。所有客人保留各自的按钮，翻牌时不重新排队。
function barCounter() {
  const glass=['#38b5a3','#e98056','#9d79ca','#e9af47','#6faad1'];
  function shelf(x,y,offset) {
    const bottles=Array.from({length:9},(_,i)=>{
      const h=11+(i*7+offset)%6;
      return `<g transform="translate(${4+i*11} ${20-h})">
        <path d="M2 0h4v5l2 2v${h-7}H0V7l2-2Z" fill="${glass[(i+offset)%5]}" stroke="#21182c"/>
        <path d="M1 8h6v4H1Z" fill="#ffebc3"/><path d="M3 2h2" stroke="white"/>
      </g>`;
    }).join('');
    return `<g transform="translate(${x} ${y})"><rect width="104" height="23" fill="#261a30"/>${bottles}
      <path d="M0 21H104" stroke="#cc7651" stroke-width="3"/></g>`;
  }
  const stools=[44,119,281,356].map(x=>`<g transform="translate(${x} 90)" stroke="#291625" stroke-width="3">
    <ellipse cy="13" rx="17" ry="4" fill="#251830"/><path d="M0 0v12" stroke="#e6a960" stroke-width="6"/>
    <ellipse rx="19" ry="8" cy="3" fill="#96304c"/><ellipse rx="19" ry="7" fill="#de5264"/>
    <path d="M-12-2q8-4 18-2" stroke="#ffbd9d" stroke-linecap="round"/></g>`).join('');
  return `<div class="bar-counter" aria-hidden="true">
    <svg viewBox="0 0 400 110" preserveAspectRatio="none">
      <rect width="400" height="88" fill="#4a2434"/>
      ${shelf(3,3,0)}${shelf(3,27,2)}${shelf(293,3,1)}${shelf(293,27,3)}
      <path d="M0 55H400v36H0" fill="#6d3532" stroke="#251828" stroke-width="4"/>
      <path d="M0 74H400" stroke="#522735" stroke-width="24" stroke-dasharray="2 30"/>
      <path d="M0 85H400" stroke="#efa357" stroke-width="2"/>
      <path d="M6 48H394l6 12H0Z" fill="#d67d4f" stroke="#351829" stroke-width="3"/>
      <path d="M0 59H400" stroke="#ffca79" stroke-width="3"/>
      ${[122,278].map(x=>`<g transform="translate(${x} 0)">
        <path d="M0 0v12" stroke="#181524" stroke-width="3"/>
        <path d="M-13 23l-14 35h54L13 23" fill="#ffcc6044"/>
        <circle cy="23" r="6" fill="#fff6bc"/>
        <path d="M-14 22Q-10 8 0 10Q10 8 14 22Z" fill="#e56246" stroke="#331929" stroke-width="2"/>
      </g>`).join('')}
      <g fill="#ffe7ae" stroke="#492431" stroke-width="2">
        <path d="M175 52h50l-5-10h-40Z" fill="#723147"/>
        <path d="M187 44V34h26v10Z" fill="#30223d"/><path d="M191 38h18" stroke="#7de4ce"/>
      </g>
      ${stools}
    </svg><strong>極道酒場</strong></div>`;
}

// 墨镜和西装露在牌后，牌背颜色和人物身份无关。
function barDisguise() {
  return `<svg viewBox="0 0 88 104" aria-hidden="true" class="bar-disguise" stroke="#201727" stroke-width="3" stroke-linejoin="round">
    <g fill="var(--hair,#30283f)">
      <path class="shoe-l" d="M28 81h15v17H23q-6-8 5-10Z"/>
      <path class="shoe-r" d="M60 81H45v17h20q6-8-5-10Z"/>
      <path d="M25 84l-9-16 7-31h42l7 31-9 16q-19 8-38 0Z" fill="var(--suit)"/>
      <path d="M24 39Q3 17 22 5l8 6Q52-2 70 10l-5 4q16 6 1 26Z"/>
      <path d="M15 30q-9 10 7 15 22 18 44 0 17-7 6-15L57 14 43 24l3-8-21 11Z" fill="#e7b494"/>
      <path d="M17 29l25 2v5q-9 12-20 3ZM71 29l-25 2v5q9 12 20 3Z"/>
      <path d="M24 35l5-3m24 4 4-3" stroke="#afabca"/>
    </g>
    <g transform="rotate(-5 44 65)">
      <rect x="14" y="41" width="60" height="47" rx="6" fill="#ffdc94"/>
      <rect x="18" y="45" width="52" height="39" rx="4" fill="var(--card,#612640)" stroke="#be4852" stroke-width="2"/>
      <path d="M33 57c1-12 22-11 22 0 0 8-11 7-11 13" stroke="#ffdc78" stroke-width="6" stroke-linecap="round" fill="none"/>
      <circle cx="44" cy="78" r="3.4" stroke="none" fill="#ffdc78"/>
      <path d="M22 65l3-5 3 5-3 5zm38 0 3-5 3 5-3 5z" stroke="none" fill="#ef8975"/>
    </g>
  </svg>`;
}

function barGameHTML(g) {
  const spec=MAFIA_TASKS[0];
  const guests=g.cards.map((_,i)=>`<button id="guest-${i}" class="bar-guest" style="--step:-${i*73}ms"
    onclick="mafiaGameAction('pick',${i})"><span class="bar-person">${barDisguise()}<span class="bar-face"></span></span></button>`).join('');
  return `<section class="mission-board task-game bar-game">
    <header class="mission-head"><h2>${spec.title}</h2><strong id="task-progress"></strong><button id="arcade-pause">暂停</button></header>
    <div id="arcade-cover" hidden><strong>暂停中</strong><button id="arcade-resume">继续游戏</button></div>
    <div class="bar-timer"><b>打烊倒计时</b><span><i id="bar-fill"></i></span><strong id="bar-seconds"></strong></div>
    <div class="bar-room">
      ${barCounter()}
      <div class="bar-floor">${guests}</div>
      <div id="bar-result" hidden></div>
    </div>
    <div class="bar-guide">${crewImage(spec.actor)}<span id="task-message" role="status"></span></div>
    <div id="task-footer" class="task-tools"></div>
  </section>`;
}

function moveBarGuests(g) {
  const left=g.scene==='ready'?BAR_TIME_MS:g.ms;
  arcadeText('bar-seconds',Math.ceil(left/1000)+' 秒');
  arcadeEl('bar-fill').style.transform='scaleX('+left/BAR_TIME_MS+')';
  for (let i=0;i<g.cards.length;i++) {
    const button=arcadeEl('guest-'+i);
    if (g.found.includes(i)) continue;
    const {x,y,visible}=barPosition(i,g.travel);
    // 整个人走出屏幕后再换边，避免键盘焦点选中场外的客人。
    button.hidden=!visible;
    button.style.left=x+'%';
    button.style.top=y+'%';
  }
}

function paintBar(g) {
  const spec=MAFIA_TASKS[0];
  const over=g.phase!=='play';
  const name=id=>(NEST_TEAM[id]||NEST_FOES[id]).name;
  const art=id=>NEST_TEAM[id]?crewImage(id):nestGuardArt(id);
  arcadeText('task-progress','认出 '+g.found.length/2+' / '+g.cards.length/2+' 对');
  arcadeEl('arcade-pause').hidden=over;
  for (const [i,id] of g.cards.entries()) {
    const button=arcadeEl('guest-'+i);
    const matched=g.found.includes(i);
    const face=matched || g.picks.includes(i);
    const state=matched?'matched':face?(g.cooldown?'wrong':'open'):'back';
    if (button.dataset.face!==state || button.dataset.person!==id) {
      const front=button.querySelector('.bar-face');
      if (front && button.dataset.person!==id) front.innerHTML=art(id)+'<small>'+name(id)+'</small>';
      button.dataset.person=id;
      button.dataset.face=state;
      button.ariaLabel=face?name(id):'翻开第 '+(i+1)+' 位客人';
    }
    button.disabled=over || matched || !!g.cooldown;
  }
  const result=arcadeEl('bar-result');
  result.hidden=!over;
  if (over) {
    const faces=[...new Set(g.found.map(i=>g.cards[i]))];
    result.innerHTML='<b>'+(g.phase==='solved'?'全都认出来啦！':'酒吧打烊了')+'</b><div>'+faces.map(art).join('')+'</div>';
  }
  const tracking=g.picks.length===1 && !over;
  const guide=tracking?'认出「'+name(g.cards[g.picks[0]])+'」了！再找一张相同的脸。走出门也算翻着哦。':spec.tip;
  arcadeText('task-message',g.phase==='solved'?spec.done:g.note||guide);
  const footer=arcadeEl('task-footer');
  if (footer.dataset.phase!==g.phase) {
    footer.innerHTML=taskFooter(g);
    footer.dataset.phase=g.phase;
  }
  moveBarGuests(g);
}
