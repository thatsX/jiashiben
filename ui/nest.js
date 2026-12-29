// 棋盘上的格子只负责输入，移动的棋子和特效在上层，不抢走拖动事件。
function nestHTML(g) {
  const wave = nestWave(g);
  const pauseExtra = g.training?'<button onclick="nestLeaveDrill()">返回决战</button>':'';
  const title = g.training?'家是本作战演习中！':'决战 <i>NEST</i>';
  const waves = g.training?NEST_DRILLS:NEST_WAVES;
  const playing = g.phase==='play';
  const cells = Array.from({length:15},(_,pos)=>{
    const unit = g.units.find(u=>u.pos===pos);
    const label = unit?.name || (pos>=9?'空位':'空地');
    return `<button class="nest-square" data-pos="${pos}" aria-label="${label}，第 ${Math.floor(pos/3)+1} 排第 ${pos%3+1} 列"
      onclick="nestPick(${pos})">${pos>=9 && !unit && !playing?'+':''}</button>`;
  }).join('');
  return `<section class="arcade nest" data-mode="${g.phase}" data-drill="${!!g.training}" id="nest-stage">
    ${arcadeHeading(title,'第 '+(g.wave+1)+' / '+waves.length+' 波',pauseExtra+'<button onclick="nestRetry()">本波重来</button>')}
    <div class="nest-tour" aria-hidden="true">${waves.map((w,i)=>'<i class="'+(i<=g.wave?'lit':'')+'"></i>').join('')}</div>
    <header class="nest-info"><strong id="nest-round">${wave.name}</strong>
      ${playing?'<span id="nest-count"></span><button id="nest-details" title="查看黄框敌人">敌情</button><button id="nest-restart" onclick="nestRetry()">本波重来</button><button id="nest-speed" onclick="nestSpeed()">'+g.speed+' 倍速</button>':
        '<span>拖动换位 · 点人看技能</span><button onclick="nestHelp()">玩法</button>'}</header>
    <div id="nest-board">
      <div class="nest-lighting" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
      <div id="nest-cells">${cells}</div>
      ${playing?'<div id="nest-legend"><b>红标</b> 拆几格　<em>黄框</em> 当前目标　·　长按查资料</div>':'<div class="nest-split"><b>安保队</b><em>VS</em><b>家是本</b></div>'}
      ${g.units.map(nestPieceHTML).join('')}
      <div id="nest-effects"></div>
    </div>
    ${playing?`<div id="nest-flow"></div><div id="nest-intel" role="dialog" aria-modal="true" aria-labelledby="nest-intel-name" hidden></div>
      <div class="nest-readout">
      <b id="nest-alert"></b><span id="nest-feed" role="status"></span>
      </div>
      <div id="nest-skills" class="nest-skills">${Object.entries(NEST_TEAM).map(([id,u])=>`
        <button id="skill-${id}" class="skill-${id}" data-actor="${id}" aria-label="${u.name} · ${u.skill}" onclick="nestSkill('${id}')">
          <span>${crewImage(id)}</span><b>${u.skill}</b><em id="order-${id}"></em></button>`).join('')}</div>
      <div class="nest-actions"><button id="nest-rally" data-actor="rally" onclick="nestSkill('rally')">全家出动</button>
      <button class="arcade-go" id="nest-confirm" onclick="nestConfirm()">确认出招</button></div>`:
      `<div class="nest-links">${Object.entries(NEST_LINKS).map(([id,link])=>
        `<button aria-pressed="${g.links.includes(id)}" onclick="nestLinkInfo('${id}')">${g.links.includes(id)?'★':'☆'} ${link.name}</button>`).join('')}</div>
      <aside id="nest-note" aria-live="polite"></aside>
      <div class="nest-buttons">
      ${g.training?'<button onclick="nestLeaveDrill()">返回决战</button>':'<button id="nest-drill" onclick="nestDrill(0)">新手演习</button>'}
      <button onclick="nestRecommend()">推荐阵型</button>
      <button id="nest-start" class="arcade-go" onclick="nestStart()">开战！</button></div>`}
  </section>`;
}

function nestPieceHTML(u) {
  const art = u.enemy?nestGuardArt(u.id):crewImage(u.id);
  return `<div id="piece-${u.key}" class="nest-piece ${u.id} ${u.enemy?'enemy':'ally'}" style="left:${u.pos%3*100/3}%;top:${Math.floor(u.pos/3)*20}%">
    <div class="nest-body">${art}</div><b class="piece-name">${u.name}</b>
    <span class="piece-hp"><i></i></span><span class="nest-vital" id="vital-${u.key}"></span><span class="raid-tag" id="raid-${u.key}"></span>
  </div>`;
}

function nestFlow(g,current) {
  const names = g.orders.map(id=>id==='rally'?'全家出动':NEST_TEAM[id].skill);
  const labels = [names[0] || '先手','全员普攻',names[1] || '后手'];
  if (nestLimit(g)===3) labels.push(names[2] || '追加');
  labels.push('拆台');
  const active = !current?-1:current.kind==='basic'?1:current.kind==='raid'?labels.length-1:
    current.label==='先手'?0:current.label==='后手'?2:3;
  arcadeEl('nest-flow').innerHTML = labels.map((text,i)=>
    '<span class="'+(active===i?'now':active>i?'passed':'')+'">'+text+'</span>').join('<em>›</em>');
}

// 先亮出立绘，收起后才结算技能，避免横幅挡住目标、伤害和打断印章。
function nestCue(g,action) {
  if (!action || action.kind==='basic') return false;
  const board = arcadeEl('nest-effects');
  const banner = document.createElement('div');
  const unit = g.units.find(u=>u.key===action.id);
  if (action.kind==='raid') {
    const danger = nestDanger(g);
    if (!danger.special) return false;
    banner.className = 'nest-cut enemy-cut';
    banner.innerHTML = nestGuardArt(danger.special)+'<div><small>安保队 · 全场攻击</small><strong>'+danger.blast+'</strong></div>';
  } else if (action.id==='rally') {
    banner.className = 'nest-all';
    banner.innerHTML = Object.keys(NEST_TEAM).map(crewImage).join('')+'<strong>'+action.label+' · 全家出动！</strong>';
  } else {
    if (!unit?.hp || (unit.id==='leye' && !g.units.some(v=>v.hp && v.enemy && nestNearby(unit.pos,v.pos)))) return false;
    banner.className = 'nest-cut skill-'+unit.id;
    banner.innerHTML = crewImage(unit.id)+'<div><small>'+action.label+'　'+unit.name+' · '+unit.skill+'</small><strong>'+unit.move+'</strong></div>';
  }
  arcadeText('nest-alert',action.label);
  arcadeText('nest-feed',unit?unit.name+' · '+unit.skill:action.kind==='raid'?'安保队发动技能！':'全家出动！');
  banner.id = 'nest-banner';
  banner.style.animationDuration = (.9/g.speed)+'s';
  board.appendChild(banner);
  g.cutIn = 54;
  return true;
}

function nestTick(g) {
  if (arcade.inspecting || !g.resolving) return;
  if (g.frame>0) { g.frame-=g.speed; return; }
  if (g.phase!=='play') return showNestResult(g);
  const action = g.sequence[g.actionTime];
  if (g.cutIn>0) {
    g.cutIn-=g.speed;
    if (g.cutIn>0) return;
    arcadeEl('nest-banner').remove();
  } else {
    nestFlow(g,action);
    if (nestCue(g,action)) return;
  }
  nestStep(g);
  if (action) {
    g.frame = action.kind==='basic'?15:42;
    if (action.kind==='basic') {
      const actor = g.units.find(u=>u.key===action.id);
      if (!actor.hp || actor.stun) { g.frame=0; return; }
      const hit = g.events.find(e=>e.kind==='hit');
      const target = g.units.find(u=>u.key===hit?.to);
      arcadeText('nest-alert','全员普攻');
      arcadeFlash('piece-'+actor.key,'acting');
      arcadeText('nest-feed',actor.name+(target?' → '+target.name+'　'+hit.label:' · 调整站位'));
    } else if (action.kind==='raid') {
      arcadeText('nest-feed','第 '+g.round+' 回合 · 拆台结算');
    }
  }
  paintNestFight(g);
  if (g.phase!=='play') g.frame=48;
}

function openNest(g) {
  openArcade(nestHTML(g),{
    active:()=>g.phase==='play' || g.resolving,
    tick:()=>nestTick(g),
    key(key,down,repeat) {
      if (!down || repeat || arcade.inspecting || g.phase!=='play') return false;
      if (key===' ') { nestSkill('rally'); return true; }
      if (key==='enter') { nestConfirm(); return true; }
      if (!/^[1-5]$/.test(key)) return false;
      nestSkill(Object.keys(NEST_TEAM)[Number(key)-1]);
      return true;
    },
  });
  arcadeEl('arcade-pause').disabled = g.phase!=='play';
  if (g.phase==='plan') {
    bindNestDrag(g);
    paintNestPlan(g);
  } else {
    bindNestIntel(g);
    paintNestFight(g);
  }
}

function bindNestDrag(g) {
  const board = arcadeEl('nest-board');
  let drag = null;
  function dropPos(e) {
    const r = board.getBoundingClientRect();
    const col = Math.floor(3*(e.clientX-r.left)/r.width);
    const row = Math.floor(5*(e.clientY-r.top)/r.height);
    return col>=0 && col<=2 && row>=3 && row<=4 ? row*3+col : -1;
  }
  board.onpointerdown = e=>{
    if (e.button!==0 || drag) return;
    const from = dropPos(e);
    const unit = g.units.find(u=>u.pos===from);
    if (!unit) return;
    drag = {from,x:e.clientX,y:e.clientY,pointer:e.pointerId,piece:arcadeEl('piece-'+unit.key)};
  };
  board.onpointermove = e=>{
    if (!drag || drag.pointer!==e.pointerId) return;
    const dx = e.clientX-drag.x, dy = e.clientY-drag.y;
    if (!drag.moving && Math.hypot(dx,dy)<6) return;
    if (!drag.moving) {
      drag.moving = true;
      board.setPointerCapture(e.pointerId);
      drag.piece.classList.add('dragging');
    }
    drag.piece.style.translate = dx+'px '+dy+'px';
    for (const cell of arcadeEl('nest-cells').children) cell.classList.toggle('over',Number(cell.dataset.pos)===dropPos(e));
  };
  board.onpointerup = board.onpointercancel = board.onlostpointercapture = e=>{
    if (!drag || drag.pointer!==e.pointerId) return;
    const {from,moving,piece} = drag;
    drag = null;
    if (!moving) return;
    piece.style.translate = '';
    piece.classList.remove('dragging');
    for (const cell of arcadeEl('nest-cells').children) cell.classList.remove('over');
    const to = dropPos(e);
    if (e.type==='pointerup' && to>=9 && to!==from) {
      swapNest(g,from,to);
      openNest(g);
    }
  };
}

// 绿签和敌情卡共用出招预演。减伤只影响舞台，不能把攻击者标成已打断。
function nestFoeTag(u,next) {
  if (!u.enemy || !u.hp) return '';
  if (next && !next.hp) return '击倒';
  if ((next || u).stun) return '打断';
  return u.raid?'拆 '+u.raid:'';
}

function nestAllyHTML(g,u) {
  const index = g.orders.indexOf(u.key);
  let status = '可以出招';
  if (!u.hp) status = '已退场';
  else if (u.rest>g.round) status = '已出招，下回合休息';
  else if (u.rest===g.round) status = '休息中，仍能普攻';
  else if (index>=0) status = '已选 · '+['先手','后手','追加'][index];
  const timing = {
    chisato:'后手出招时，按移动后的横排加盾。离得太远的红标挡不住。',
    leye:'横扫跟着蕾叶走，黄框不会改变范围。开场可以先走近，再后手横扫。',
    housaki:'黄框目标提前退场时，会优先改打仍在拆台的敌人。',
    kokono:'后手可以治疗刚挨过普攻的家人，无法救回已退场的人。',
    ningetsu:'先手能阻止普攻，后手仍能阻止拆台和技能。已经受到的伤害不会撤回。',
  };
  const links = g.links.filter(id=>NEST_LINKS[id].pair?.includes(u.id) || (id==='line' && g.slots.indexOf(u.id)<3));
  return `<article class="ally-card skill-${u.id}">
    <header>${crewImage(u.id)}<div><small>家是本　/　${u.role}</small>
      <strong id="nest-intel-name">${u.name}</strong>
      <span>体力 ${u.hp} / ${u.max}　护盾 ${u.shield}</span></div></header>
    <div class="intel-turn safe">第 ${g.round} 回合　${status}</div>
    <div><b>普攻　${u.atk}</b>　${u.ranged?'远程，优先瞄准黄框目标。':'近战，最多走一格，只打上下左右之一。'}</div>
    <div><b>${u.skill} · ${u.move}</b><br>${u.tip}</div>
    <div class="intel-rule">${timing[u.id]}</div>
    ${links.map(id=>'<div><b>'+NEST_LINKS[id].name+(g.usedLinks.includes(id)?'（已触发）':'')+'</b>　'+NEST_LINKS[id].tip+'</div>').join('')}
    <button class="arcade-go">返回战斗</button>
  </article>`;
}

function nestIntelHTML(g,u) {
  if (u==='rally') return `<article><strong id="nest-intel-name">全家出动 · ${g.rally?'可用':'本波已用'}</strong>
    <div>${NEST_RALLY_TIP}</div><div class="intel-rule">占一条指令。先手能拦下这一轮的普攻，后手不会撤回已经受到的伤害。</div>
    <button class="arcade-go">返回战斗</button></article>`;
  if (!u.enemy) return nestAllyHTML(g,u);
  const preview = g.resolving?null:nestPreview(g);
  const next = preview?.units.find(v=>v.key===u.key);
  const tag = nestFoeTag(u,next);
  const stopped = tag==='打断' || tag==='击倒';
  const blast = NEST_BLAST[u.id];
  const duo = u.id==='horn' && g.wave===1;
  const special = duo || u.id==='chief';
  const ability = special?
    '<b>'+blast.name+'</b>　'+(duo?'奇数回合，两名喊话员一起拆台时':'偶数回合拆台时')+
    '，对全家各造成 '+blast.damage+' 点伤害。':'';
  const raid = u.id==='chief'?'每回合拆 2 格。':u.raid?'本回合拆 '+u.raid+' 格。':'轮到拆台时，红标数字就是拆掉的格数。';
  const danger = nestDanger(g);
  const action = u.raid?'拆 '+u.raid+' 格':'普通行动';
  let result = action;
  if (stopped) result = (preview?'预计':'已')+tag+'，取消剩余行动';
  else if ((preview || danger).special===u.id) result += ' ＋ '+blast.name;
  else if (preview && danger.special===u.id) result += '，合喊取消';
  else if (g.resolving && g.actionTime>=g.sequence.length) result = '拆台阶段已结束';
  if (preview?.blocked?.key===u.key) result += '（挡 1 格）';
  return `<article>
    <header>${nestGuardArt(u.id)}<div><small>安保队　/　${u.ranged?'远程':'近战'}</small>
      <strong id="nest-intel-name">${u.name}</strong>
      <span>体力 ${u.hp} / ${u.max}　攻击 ${u.atk}</span></div></header>
    <div class="intel-turn ${stopped?'safe':''}">第 ${g.round} 回合　${result}</div>
    <div><b>普通攻击</b>　${u.ranged?'远程优先攻击同列的家人。':'靠近家人后近身攻击。'}${u.id==='heavy'?'盾卫体力高，可以先集火后排。':''}</div>
    <div><b>拆台</b>　${raid}</div>
    ${ability?'<div>'+ability+'</div>':''}
    <button class="arcade-go">返回战斗</button>
  </article>`;
}

// 按住棋子或指令时冻结战斗，避免按下和松开时同一格已经换人。查看不会改黄框或指令。
function bindNestIntel(g) {
  const game = arcade;
  const panel = arcadeEl('nest-intel');
  panel.hidden = true;
  const cells = arcadeEl('nest-cells');
  let hold = null, origin = null, moved = false;
  function release() {
    if (hold) clearTimeout(hold.timer);
    hold = null;
    game.inspecting = !panel.hidden;
  }
  function close() {
    if (!panel.hidden) {
      panel.hidden = true;
      for (const el of panel.parentElement.children) el.inert = false;
      origin?.focus({preventScroll:true});
    }
    release();
  }
  function show(u,button) {
    if (!u || arcade!==game || game.paused || !panel.hidden) return;
    origin = button;
    panel.innerHTML = nestIntelHTML(g,u);
    panel.hidden = false;
    game.inspecting = true;
    for (const el of panel.parentElement.children) el.inert = el!==panel;
    const back = panel.querySelector('button');
    back.onclick = close;
    back.focus({preventScroll:true});
  }
  game.release = close;
  panel.onkeydown = e=>{
    e.stopPropagation();
    if (e.key==='Escape') close();
    if (e.key==='Tab') e.preventDefault();
  };
  panel.onpointerdown = e=>{ if (e.target===panel) close(); };
  const details = arcadeEl('nest-details');
  details.onkeydown = e=>{ if (e.key==='Enter' || e.key===' ') e.stopPropagation(); };
  details.onclick = ()=>show(g.units.find(u=>u.key===g.focus),details);
  function startHold(e) {
    if (e.button!==0 || hold || game.paused || !panel.hidden) return;
    moved = false;
    const cell = e.target.closest('button');
    if (!cell) return;
    const id = cell.dataset.actor;
    const u = id==='rally'?'rally':g.units.find(v=>id?v.key===id:v.hp && v.pos===Number(cell.dataset.pos));
    if (!u) return;
    const {pointerId,x,y} = e;
    cell.setPointerCapture(pointerId);
    game.inspecting = true;
    hold = {pointerId,x,y,timer:setTimeout(()=>show(u,cell),420)};
  };
  function moveHold(e) {
    if (hold?.pointerId!==e.pointerId || Math.hypot(e.x-hold.x,e.y-hold.y)<=12) return;
    moved = true;
    release();
  };
  for (const area of [cells,arcadeEl('nest-skills'),arcadeEl('nest-rally')]) {
    area.oncontextmenu = e=>e.preventDefault();
    area.onpointerdown = startHold;
    area.onpointermove = moveHold;
    area.addEventListener?.('click',e=>{
      if (moved && e.detail) e.stopPropagation();
    },true);
    area.onpointerup = area.onpointercancel = area.onlostpointercapture = e=>{
      if (hold?.pointerId===e.pointerId) release();
    };
  }
}

function nestPick(pos) {
  const g = mafiaGame;
  if (!g || arcade?.paused || arcade?.inspecting || g.cutIn) return;
  const u = g.units.find(v=>v.pos===pos && v.hp);
  if (g.phase==='play') {
    if (g.resolving) return;
    if (u?.enemy) {
      g.focus = u.key;
      g.message = '';
      paintNestFight(g);
    } else if (u) nestSkill(u.id);
    return;
  }
  if (g.phase!=='plan') return;
  if (g.selected>=9 && pos>=9 && g.selected!==pos) {
    swapNest(g,g.selected,pos);
    openNest(g);
    return;
  }
  g.linkInfo = null;
  g.selected = u && g.selected!==pos ? pos : null;
  if (g.help!==0 || pos!==13) g.help = -1;
  paintNestPlan(g);
}

function nestLinkInfo(id) {
  const g = mafiaGame;
  g.selected = null;
  g.help = -1;
  g.linkInfo = g.linkInfo===id?null:id;
  paintNestPlan(g);
}

function nestHelp() {
  const g = mafiaGame;
  g.selected = null;
  g.linkInfo = null;
  g.help = g.help===1 ? -1 : 1;
  paintNestPlan(g);
}

function paintNestPlan(g) {
  const selected = g.units.find(u=>u.pos===g.selected);
  const note = arcadeEl('nest-note');
  if (g.linkInfo) {
    const link = NEST_LINKS[g.linkInfo];
    note.innerHTML = '<b>'+(g.links.includes(g.linkInfo)?'已激活':'未激活')+' · '+link.name+'　</b>'+link.tip;
  } else if (g.help>=0) {
    note.innerHTML = '<b>新手教学 '+(g.help+1)+'/2　</b>'+NEST_HELP[g.help];
  } else if (selected) {
    note.innerHTML = '<b>'+selected.name+(selected.enemy?'':' · '+selected.role+' · '+selected.move)+'</b>　体力 '+selected.max+'　攻击 '+selected.atk+'<br>'+selected.tip;
  } else {
    note.innerHTML = '<b>作战提示　</b>'+nestWave(g).tip+
      (g.perks.length?'<small>已装备　'+g.perks.map(id=>NEST_PERKS[id].name).join(' / ')+'</small>':'');
  }
  arcadeText('nest-start',g.training?'开始演习':g.help===0?'直接开战':'开战！');
  for (const cell of arcadeEl('nest-cells').children) {
    const n = Number(cell.dataset.pos);
    const link = NEST_LINKS[g.linkInfo];
    const linkedCell = link && n>=9 && (link.pair?link.pair.includes(g.slots[n-9]):n<=11);
    cell.classList.toggle('picked',g.selected===n || !!linkedCell);
    cell.classList.toggle('guide',g.help===0 && n===10);
  }
}

// 演习单独开局，退出后接回原来的正式战斗（包括布阵、战利品和剧情回调）。
function nestDrill(wave) {
  const original = mafiaGame.original || mafiaGame;
  const drill = createNestBattle();
  Object.assign(drill,{training:true,original,wave,help:-1,speed:original.speed,slots:NEST_FORMATION.slice()});
  prepareNest(drill);
  mafiaGame = drill;
  openNest(drill);
}

function nestLeaveDrill() {
  if (!mafiaGame?.training) return;
  mafiaGame = mafiaGame.original;
  openNest(mafiaGame);
}

function nestDrillResult(g) {
  const next = g.phase==='trained' && g.wave+1<NEST_DRILLS.length;
  const title = g.phase==='trained'?'演习通过！':'再试一次吧！';
  showModal(`<section class="arcade nest nest-end">
    <div class="nest-photo">${Object.keys(NEST_TEAM).map(crewImage).join('')}</div>
    <h2>${title}</h2><strong>第 ${g.wave+1} 波 · ${nestWave(g).name}</strong>
    <p>${nestWave(g).lesson}</p>
    ${next?'<button class="arcade-go" id="nest-next" onclick="nestDrill('+(g.wave+1)+')">下一波演习</button>':''}
    <button onclick="nestDrill(${g.wave})">再练这一波</button>
    <button id="nest-leave" class="${next?'':'arcade-go'}" onclick="nestLeaveDrill()">返回决战布阵</button>
  </section>`);
  arcadeEl('modal-btn').style.display = 'none';
}

function nestRecommend() {
  const g = mafiaGame;
  if (g.phase!=='plan') return;
  g.slots = NEST_FORMATION.slice();
  g.help = g.help===0 ? 1 : -1;
  prepareNest(g);
  openNest(g);
}

function nestStart() {
  const g = mafiaGame;
  if (g.phase!=='plan') return;
  if (g.help===0) g.slots = NEST_FORMATION.slice();
  prepareNest(g);
  beginNest(g);
  openNest(g);
}

function nestSpeed() {
  const g = mafiaGame;
  g.speed = g.speed===1?2:1;
  arcadeText('nest-speed',g.speed+' 倍速');
}

function nestConfirm() {
  const g = mafiaGame;
  if (g?.phase!=='play' || g.resolving || arcade?.paused || arcade?.inspecting) return;
  nestCommit(g);
  arcadeText('nest-feed','家人们，上！');
  paintNestFight(g);
}

function nestSkill(id) {
  const g = mafiaGame;
  if (g?.phase!=='play' || g.resolving || arcade?.paused || arcade?.inspecting) return;
  nestToggle(g,id);
  paintNestFight(g);
}

function nestHint(g,preview) {
  if (g.message) return g.message;
  if (preview.areas.some(e=>e.kind==='empty')) return g.orders[0]==='leye'?'身边没有敌人，试试让蕾叶后手横扫。':'蕾叶走近后仍打不到，请换一条指令。';
  if (preview.missed) return preview.missed+'。试试改为先手。';
  if (preview.defeated && preview.stage) return '全家会退场，试试先手加盾或打断。';
  if (!g.orders.length && g.training && g.round===1) return nestWave(g).prompt;
  const picked = g.orders.at(-1);
  const target = g.units.find(u=>u.key===g.focus);
  const danger = nestDanger(g);
  if (danger.blast && !preview.blast) {
    if (danger.special==='horn' && preview.attackers.length) return '合喊已破！另一名喊话员仍会拆 1 格。';
    return danger.blast+'已阻止。'+(preview.attackers.length?'剩下的红标仍会拆台。':'本轮无人拆台。');
  }
  if (picked) {
    const area = preview.areas.find(e=>e.to===picked)?.area;
    if (area && picked==='leye') return '橙色九宫格 · 横扫 '+area.targets.length+' 人，每人 46 点。';
    if (area && picked==='chisato') return '同排 '+area.shield.length+' 人加盾。'+(preview.blocked?'挡住'+preview.blocked.name+'拆台 1 格。':'九宫格内无人拆台。');
    if (picked==='ningetsu' && g.orders.indexOf(picked)>0) return '后手打断能拦拆台和技能，但敌人会先普攻。';
    if (picked==='ningetsu' && !target?.raid && preview.attackers.length) return '黄框目标不拆台。点红标敌人，改为打断它。';
    return NEST_ORDER_TIPS[picked];
  }
  if (!target?.raid) return '黄框目标不拆台。点红标敌人，再选宁月「打断」。';
  if (!nestCanOrder(g,'ningetsu')) return g.rally?'宁月暂不能出招。全家出动能打断全场，每波一次。':'宁月暂不能出招。先用技能击倒红标敌人也能阻止拆台。';
  return '点红标敌人 → 选宁月「打断」→ 出招。长按双方看技能。';
}

function paintNestFight(g) {
  const busy = g.resolving;
  const preview = busy?null:nestPreview(g);
  arcadeEl('nest-legend').hidden = busy || g.round!==1;
  arcadeEl('nest-details').disabled = !g.focus;
  const confirm = arcadeEl('nest-confirm');
  confirm.disabled = busy || !g.orders.length;
  arcadeText('nest-confirm',busy?'交战中…':'出招　'+g.orders.length+' / '+nestLimit(g));
  arcadeText('nest-round','第 '+g.round+' 回合');
  arcadeText('nest-count','舞台 '+g.stage+' / '+NEST_STAGE);
  const call = arcadeEl('nest-rally');
  call.setAttribute?.('aria-disabled',String(busy || !g.rally));
  call.classList.toggle('chosen',g.orders.includes('rally'));
  arcadeText('nest-rally',g.orders.includes('rally')?'✓ 全家出动':g.rally?'全家出动':'本波已用');
  const lost = preview && (!preview.stage || preview.defeated);
  arcadeEl('nest-alert').classList.toggle('urgent',!!lost);
  arcadeEl('nest-board').classList.toggle('warning',!!lost);
  if (!busy) {
    const change = preview.stage-g.stage;
    nestFlow(g,null);
    const forecast = lost?(preview.stage?'全员退场！':'舞台会被拆！'):change<0?'舞台 −'+(-change):change>0?'舞台 +'+change:'舞台安全';
    arcadeText('nest-alert',forecast+(preview.blast?' · '+preview.blast:''));
    arcadeText('nest-feed',nestHint(g,preview));
    if (lost && g.orders.length) arcadeText('nest-confirm','仍然出招');
  }
  const cells = arcadeEl('nest-cells').children;
  const zone = preview?.areas.at(-1);
  for (const cell of cells) {
    const pos = Number(cell.dataset.pos);
    cell.setAttribute('aria-label','空地');
    cell.classList.toggle('reach',!!zone && nestNearby(zone.area.center,pos));
    cell.classList.toggle('guard-row',zone?.to==='chisato' && Math.floor(zone.area.center/3)===Math.floor(pos/3));
  }
  for (const u of g.units) {
    const el = arcadeEl('piece-'+u.key);
    el.style.left = (u.pos%3*100/3)+'%';
    el.style.top = (Math.floor(u.pos/3)*20)+'%';
    el.style.setProperty('--hp',u.hp/u.max*100+'%');
    const next = preview?.units.find(v=>v.key===u.key);
    const covered = preview?.blocked?.key===u.key;
    const tag = covered?(u.raid===1?'减 1':'拆 '+(u.raid-1)):nestFoeTag(u,next);
    const stopped = tag==='击倒' || tag==='打断';
    el.classList.toggle('covered',!!covered);
    const selected = u.key===g.focus;
    el.classList.toggle('stopped',!!stopped);
    el.classList.toggle('raiding',!!u.raid);
    const hp = next && next.hp!==u.hp ? u.hp+'→'+next.hp : u.hp;
    arcadeText('vital-'+u.key,selected && !busy?'HP '+hp:'');
    arcadeText('raid-'+u.key,tag);
    el.classList.toggle('out',u.hp===0);
    el.classList.toggle('marked',u.key===g.focus);
    el.classList.toggle('stun',u.stun>0);
    el.classList.toggle('warning',!!u.raid && !stopped);
    el.classList.toggle('shielded',u.shield>0);
    if (cells[u.pos] && u.hp) cells[u.pos].setAttribute('aria-label',u.name+' '+u.hp+'/'+u.max+' '+tag+'，长按看资料');
    if (!u.enemy) {
      const skill = arcadeEl('skill-'+u.id);
      const index = g.orders.indexOf(u.id);
      skill.classList.toggle('chosen',index>=0);
      skill.setAttribute?.('aria-disabled',String(!nestCanOrder(g,u.id)));
      arcadeText('order-'+u.id,!u.hp?'退场':index>=0?index+1:u.rest===g.round?'休息':'');
    }
  }
  for (const effect of g.events) nestEffect(g,effect);
  const stops = g.events.filter(e=>e.kind==='interrupt');
  if (stops.length) {
    const target = g.units.find(u=>u.key===stops[0].to);
    arcadeText('nest-alert','打断成功！');
    arcadeText('nest-feed',stops[0].source==='rally'?'全家出动 · 全场停手':'宁月 → '+target.name+' · 本轮剩余行动取消');
    g.frame = 60;
  }
  g.events = [];
}

function nestEffect(g,event) {
  const u = g.units.find(v=>v.key===event.to);
  const from = g.units.find(v=>v.key===event.from);
  const board = arcadeEl('nest-effects');
  if (event.kind==='stage') {
    arcadeText('nest-alert',event.label);
    return;
  }
  if (event.kind==='link') {
    arcadeText('nest-feed','★ 配合 · '+event.label);
    return;
  }
  if (event.kind==='rally') return;
  if (event.kind==='missed' || event.kind==='empty') {
    arcadeText('nest-feed',event.label);
    return;
  }
  if (event.kind==='interrupt') {
    const stamp = document.createElement('strong');
    stamp.className = 'nest-stop';
    stamp.style.animationDuration = (.96/g.speed)+'s';
    stamp.textContent = '打断成功';
    stamp.style.left = (u.pos%3+.5)*100/3+'%';
    stamp.style.top = (Math.floor(u.pos/3)+.58)*20+'%';
    stamp.onanimationend = ()=>stamp.remove();
    board.appendChild(stamp);
    return;
  }
  const piece = arcadeEl('piece-'+u.key);
  if (from) {
    const actor = arcadeEl('piece-'+from.key);
    const dx = u.pos%3-from.pos%3;
    const dy = Math.floor(u.pos/3)-Math.floor(from.pos/3);
    actor.style.setProperty('--dx',dx*(from.ranged?5:34)+'%');
    actor.style.setProperty('--dy',dy*(from.ranged?5:34)+'%');
    arcadeFlash(actor.id,'swing');
    arcadeFlash(piece.id,'bonk');
    if (from.ranged) {
      const ball = document.createElement('i');
      ball.className = from.enemy?'shout':from.id==='kokono'?'soup':'shot';
      ball.style.left = (from.pos%3+.5)*100/3+'%';
      ball.style.top = (Math.floor(from.pos/3)+.5)*20+'%';
      ball.style.setProperty('--x',(u.pos%3+.5)*100/3+'%');
      ball.style.setProperty('--y',(Math.floor(u.pos/3)+.5)*20+'%');
      ball.onanimationend = ()=>ball.remove();
      board.appendChild(ball);
    }
  }
  if (event.kind==='cast') {
    arcadeText('nest-feed',u.name+' · '+event.label+'！');
    arcadeFlash(piece.id,'casting');
    if (!u.enemy) return;
    const burst = document.createElement('em');
    burst.className = 'nest-burst '+u.id;
    burst.textContent = event.label;
    burst.style.left = (u.pos%3+.5)*100/3+'%';
    burst.style.top = (Math.floor(u.pos/3)+.19)*20+'%';
    burst.onanimationend = ()=>burst.remove();
    board.appendChild(burst);
    return;
  }
  const flash = document.createElement('span');
  flash.className = 'nest-spark '+event.kind;
  flash.style.left = (u.pos%3+.5)*100/3+'%';
  flash.style.top = (Math.floor(u.pos/3)+.43)*20+'%';
  flash.onanimationend = ()=>flash.remove();
  board.appendChild(flash);
  const fx = document.createElement('b');
  fx.className = event.kind+(u.enemy?' foe':'');
  fx.textContent = event.label;
  fx.style.left = (u.pos%3+(g.time%2 ? .73 : .26))*100/3+'%';
  fx.style.top = (Math.floor(u.pos/3)+.42)*20+'%';
  fx.onanimationend = ()=>fx.remove();
  board.appendChild(fx);
}

function showNestResult(g) {
  stopArcade();
  if (g.training) return nestDrillResult(g);
  const reward = g.phase==='reward';
  const lost = g.phase==='lost';
  const best = g.units.filter(u=>!u.enemy).sort((a,b)=>b.damage-a.damage)[0];
  const title = reward?'第 '+g.wins+' 波守住了！':lost?'暂时撤退……':'守住 NEST 了！';
  const buttons = reward?Object.entries(NEST_PERKS).filter(([id])=>!g.perks.includes(id)).map(([id,p])=>
    `<button class="nest-perk" onclick="nestReward('${id}')">${nestItemArt(id)}<b>${p.name}</b><span>${p.desc}</span>＋</button>`).join(''):
    (lost?'<button class="arcade-go" id="nest-retry" onclick="nestRetry()">本波重来 · 重新布阵</button>':'')+
    missionButton('finish',lost?'放弃决战，回到日常经营':'推开 NEST 的门　→');
  showModal(`<section class="arcade nest nest-end">
    <div class="nest-photo">${['housaki','chisato','leye','kokono','ningetsu'].map(crewImage).join('')}</div>
    <h2>${title}</h2>
    <strong>本波主攻　${best.name} · ${best.damage} 点伤害</strong>
    <div class="nest-scores">${Object.keys(NEST_TEAM).map(id=>{
      const u=g.units.find(v=>v.id===id);
      return `<div style="--bar:${100*u.damage/Math.max(best.damage,1)}%" class="skill-${id}"><b>${u.name}</b><i></i><span>${u.damage}</span></div>`;
    }).join('')}</div>
    ${reward?'<p>全员已恢复！选一件带到后面的战斗。</p>':lost?'<p>'+g.report.reason+'<br>点红标敌人，用宁月打断，或合力击倒。</p>':'<p>三波安保全部撤退。蕾叶，去见老爹吧！</p>'}
    ${buttons}
  </section>`);
  arcadeEl('modal-btn').style.display = 'none';
}

function nestReward(perk) {
  const g = mafiaGame;
  if (g?.phase!=='reward') return;
  advanceNest(g,perk);
  if (g.phase==='plan') openNest(g);
}

function nestRetry() {
  const g = mafiaGame;
  if (g?.kind!=='battle' || !['play','lost'].includes(g.phase)) return;
  prepareNest(g);
  openNest(g);
}
