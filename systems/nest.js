// 棋局只使用本场数据，不消耗经营体力。每个行动独立结算，播放速度由界面控制。
function createNestBattle() {
  const g = {
    kind:'battle', wave:0, slots:NEST_FORMATION.slice(), perks:[], speed:1,
    help:0, wins:0, units:[],
  };
  // 第一波留出一个可练习的空格。
  [g.slots[1],g.slots[4]] = [g.slots[4],g.slots[1]];
  prepareNest(g);
  return g;
}

function nestLinks(slots) {
  const active = [];
  for (const [id,link] of Object.entries(NEST_LINKS)) {
    if (id==='line') {
      if (slots[1]==='chisato' && slots[0] && slots[2]) active.push(id);
    } else {
      const [a,b] = link.pair.map(name=>slots.indexOf(name));
      if (Math.abs(a-b)===3) active.push(id);
    }
  }
  return active;
}

function nestWave(g) {
  return (g.training?NEST_DRILLS:NEST_WAVES)[g.wave];
}

function prepareNest(g) {
  g.sequence = [];
  g.actionTime = 0;
  g.phase = 'plan';
  g.report = null;
  g.selected = null;
  g.linkInfo = null;
  g.links = nestLinks(g.slots);
  g.usedLinks = [];
  g.rally = true;
  g.round = 0;
  g.stage = NEST_STAGE;
  g.orders = [];
  g.resolving = false;
  g.guardTargets = [];
  g.message = '';
  g.lastLoss = 0;
  g.focus = null;
  g.time = 0;
  g.frame = 0;
  g.cutIn = 0;
  g.events = [];
  g.units = [];
  const add = (ids,enemy) => ids.forEach((id,i)=>{
    if (!id) return;
    const spec = (enemy?NEST_FOES:NEST_TEAM)[id];
    const max = enemy && g.training ? nestWave(g).hp : spec.hp + (!enemy && g.perks.includes('vest') ? 25 : 0);
    const pos = enemy ? i : i+9;
    g.units.push({
      ...spec, id, enemy, key:enemy?'foe'+i:id, pos, max, hp:max,
      atk:enemy && g.training ? 6 : spec.atk + (enemy && g.wave ? 1 : 0) + (!enemy && g.perks.includes('mic') ? 3 : 0),
      rest:0, raid:0, shield:0, stun:0,
      damage:0, casts:0,
    });
  });
  add(nestWave(g).enemies,true);
  add(g.slots,false);
}

function swapNest(g,from,to) {
  if (g.phase!=='plan' || ![from,to].every(n=>Number.isInteger(n) && n>=9 && n<=14)) return;
  if (!g.slots[from-9]) return;
  [g.slots[from-9],g.slots[to-9]] = [g.slots[to-9],g.slots[from-9]];
  prepareNest(g);
  g.help = g.help===0 ? 1 : -1;
}

function beginNest(g) {
  if (g.phase!=='plan') return;
  g.help = -1;
  g.selected = null;
  g.phase = 'play';
  nestNewRound(g);
  if (g.links.includes('line')) {
    for (const u of g.units.filter(u=>!u.enemy && u.pos<12)) {
      u.shield += 12;
      g.events.push({kind:'shield',to:u.key,label:'盾 +12'});
    }
    g.usedLinks.push('line');
  }
}

function advanceNest(g,perk) {
  if (g.phase!=='reward' || !Object.hasOwn(NEST_PERKS,perk) || g.perks.includes(perk)) return;
  g.perks.push(perk);
  g.wave++;
  prepareNest(g);
}

function nestDistance(a,b) {
  return Math.abs(a%3-b%3)+Math.abs(Math.floor(a/3)-Math.floor(b/3));
}

// 普攻只够到上下左右。近战技能在出手那一刻按自己的九宫格取目标。
function nestNearby(center,pos) {
  return Math.abs(center%3-pos%3)<=1 && Math.abs(Math.floor(center/3)-Math.floor(pos/3))<=1;
}

function nestArea(u,alive) {
  const targets = alive.filter(v=>v.enemy && nestNearby(u.pos,v.pos));
  const row = Math.floor(u.pos/3);
  const shield = alive.filter(v=>!v.enemy && Math.floor(v.pos/3)===row);
  return {center:u.pos, targets:targets.map(v=>v.key), shield:shield.map(v=>v.key)};
}

// 广度优先搜索。每次只走一格，不穿过队友，距离一样时优先沿本列推进。
function nestRoute(unit,alive) {
  const forward = unit.enemy?3:-3;
  const occupied = new Map(alive.map(u=>[u.pos,u]));
  const seen = new Set([unit.pos]);
  const queue = [{pos:unit.pos,step:null}];
  for (const {pos,step} of queue) {
    for (const next of [pos+forward,pos-1,pos+1,pos-forward]) {
      if (next<0 || next>14 || nestDistance(next,pos)!==1 || seen.has(next)) continue;
      seen.add(next);
      const other = occupied.get(next);
      if (!other) queue.push({pos:next,step:step??next});
      else if (other.enemy!==unit.enemy) return {target:other,step};
    }
  }
  return null;
}

function nestAim(g,u,alive) {
  if (!u.ranged) {
    const marked = !u.enemy && alive.find(v=>v.key===g.focus && nestDistance(u.pos,v.pos)===1);
    return marked?{target:marked,step:null}:nestRoute(u,alive);
  }
  const foes = alive.filter(v=>v.enemy!==u.enemy);
  const priority = v=>nestDistance(u.pos,v.pos)+(v.pos%3===u.pos%3?0:3);
  const marked = !u.enemy && foes.find(v=>v.key===g.focus);
  return {target:marked || foes.sort((a,b)=>priority(a)-priority(b))[0],step:null};
}

function nestStrike(g,u,v,power) {
  const shield = Math.min(v.shield,power);
  v.shield -= shield;
  const loss = Math.min(v.hp,power-shield);
  v.hp -= loss;
  u.damage += loss;
  if (!v.hp && g.focus===v.key) g.focus = null;
  g.events.push({kind:'hit',from:u.key,to:v.key,label:loss?'−'+loss:'挡住'});
  if (v.id==='leye' && v.hp>0 && v.hp<=v.max/2 && nestUseLink(g,'lunch')) {
    v.hp += 35;
    g.events.push({kind:'heal',to:v.key,label:'+35'});
  }
}

function nestUseLink(g,id) {
  if (!g.links.includes(id) || g.usedLinks.includes(id)) return false;
  if (!NEST_LINKS[id].pair.every(name=>g.units.some(u=>u.id===name && u.hp))) return false;
  g.usedLinks.push(id);
  g.events.push({kind:'link',label:NEST_LINKS[id].name});
  return true;
}

// 每轮先公开拆台目标。左右轮换，重试同一波时可以复盘。
function nestNewRound(g) {
  g.round++;
  g.orders = [];
  g.resolving = false;
  g.guardTargets = [];
  g.message = '';
  const foes = g.units.filter(u=>u.hp && u.enemy);
  for (const u of g.units) {
    u.raid = 0;
    u.stun = 0;
  }
  const boss = foes.find(u=>u.id==='chief');
  const horns = foes.filter(u=>u.id==='horn');
  const offset = (g.round-1)%foes.length;
  const rotation = foes.slice(offset).concat(foes.slice(0,offset));
  const first = boss || rotation[0];
  first.raid = boss || (g.wave && foes.length===1) ? 2 : 1;
  if (g.wave===1 && horns.length===2 && g.round%2===1) {
    first.raid = 0;
    for (const u of horns) u.raid = 1;
  } else if (g.wave && foes.length>1) {
    rotation.find(v=>v!==first).raid = 1;
  }
  g.focus = foes.find(v=>v.raid===2)?.key || rotation.find(v=>v.raid)?.key;
}

function nestLimit(g) {
  return (g.round===1 && g.perks.includes('soda')) ? 3 : 2;
}

function nestCanOrder(g,id) {
  if (g.phase!=='play' || g.resolving) return false;
  if (id==='rally') return g.rally;
  const u = g.units.find(v=>!v.enemy && v.id===id);
  return !!u?.hp && u.rest!==g.round;
}

function nestToggle(g,id) {
  if (!nestCanOrder(g,id)) return;
  const idx = g.orders.indexOf(id);
  if (idx>=0) g.orders.splice(idx,1);
  else {
    if (g.orders.length===nestLimit(g)) {
      g.message='指令已满，点已选头像可撤回。';
      return;
    }
    g.orders.push(id);
  }
  g.message='';
}

function nestCommit(g) {
  if (!g.orders.length || g.phase!=='play' || g.resolving) return;
  g.sequence = nestSequence(g);
  g.resolving = true;
  g.frame = 0;
  g.actionTime = 0;
  g.lastLoss = 0;
  g.message = '';
}

function nestInterrupt(g,target,from) {
  if (target.stun) return;
  target.stun = 1;
  g.events.push({kind:'interrupt',source:from,to:target.key});
}

function nestRally(g) {
  if (g.phase!=='play' || !g.rally) return;
  g.rally = false;
  const allies = g.units.filter(u=>!u.enemy && u.hp);
  const foes = g.units.filter(u=>u.enemy && u.hp);
  g.events.push({kind:'rally',label:'全家出动！'});
  foes.forEach((v,i)=>{
    nestInterrupt(g,v,'rally');
    nestStrike(g,allies[i%allies.length],v,NEST_RALLY_DAMAGE);
  });
}

function nestCast(g,u) {
  if (g.phase!=='play' || !u?.hp || u.enemy || u.rest>=g.round) return false;
  const alive = g.units.filter(v=>v.hp);
  const foes = alive.filter(v=>v.enemy!==u.enemy);
  if (!foes.length) return false;
  const allies = alive.filter(v=>!v.enemy);
  const target = foes.find(v=>v.key===g.focus) || foes.find(v=>v.raid && !v.stun) || foes[0];
  const hurt = allies.sort((a,b)=>(b.max-b.hp)-(a.max-a.hp))[0];
  const area = u.id==='leye' || u.id==='chisato' ? nestArea(u,alive) : null;
  if (u.id==='leye' && !area.targets.length) {
    g.events.push({kind:'empty',to:u.key,area,label:'蕾叶身边没有敌人，本次不消耗技能'});
    return false;
  }
  u.rest = g.round+1;
  u.casts++;
  g.events.push({kind:'cast',to:u.key,label:u.move,area});
  switch (u.id) {
    case 'chisato':
      g.guardTargets = area.targets;
      for (const v of allies.filter(v=>area.shield.includes(v.key))) {
        v.shield += 35;
        g.events.push({kind:'shield',to:v.key,label:'盾 +35'});
      }
      break;
    case 'leye':
      for (const v of foes.filter(v=>area.targets.includes(v.key))) nestStrike(g,u,v,46);
      break;
    case 'housaki':
      nestStrike(g,u,target,76);
      break;
    case 'kokono': {
      const repairs = g.stage<NEST_STAGE;
      g.stage = Math.min(NEST_STAGE,g.stage+1);
      const heal = Math.min(60,hurt.max-hurt.hp);
      hurt.hp += heal;
      if (heal) g.events.push({kind:'heal',to:hurt.key,label:'+'+heal});
      if (repairs) g.events.push({kind:'stage',label:'舞台 +1'});
      break;
    }
    case 'ningetsu':
      nestInterrupt(g,target,u.key);
      nestStrike(g,u,target,25);
      if (target.hp && nestUseLink(g,'manga')) nestStrike(g,allies.find(v=>v.id==='housaki'),target,32);
      break;
  }
  return true;
}

function nestOutcome(g) {
  const timeout = g.round>=38 && g.sequence[g.actionTime-1]?.kind==='raid';
  const live = g.units.filter(u=>u.hp);
  if (!live.some(u=>u.enemy)) {
    g.wins = g.wave+1;
    g.phase = g.training?'trained':g.wins===NEST_WAVES.length?'won':'reward';
  } else if (!g.stage || !live.some(u=>!u.enemy) || timeout) {
    g.phase = 'lost';
    g.report = {reason:!g.stage?'舞台被拆掉了。':timeout?'安保拖到了拆台时间。':'家人们都撑不住了。'};
  }
}


function nestIssue(g,id) {
  if (id==='rally') return nestRally(g);
  const actor = g.units.find(u=>u.id===id);
  if (actor?.hp) return nestCast(g,actor);
  g.events.push({kind:'missed',to:id,label:NEST_TEAM[id].name+'提前退场，无法出招'});
}

function nestDanger(g) {
  const attackers = g.units.filter(u=>u.enemy && u.hp && !u.stun && u.raid);
  const covered = attackers.filter(u=>g.guardTargets.includes(u.key));
  const blocked = covered.find(u=>u.key===g.focus) || covered[0];
  const loss = attackers.reduce((total,u)=>total+u.raid,0)-(blocked?1:0);
  const duet = g.wave===1 && g.round%2===1 && attackers.filter(u=>u.id==='horn').length===2;
  const shock = g.round%2===0 && attackers.some(u=>u.id==='chief');
  const special = duet?'horn':shock?'chief':null;
  return {loss,blocked,attackers,special,blast:special?NEST_BLAST[special].name:''};
}

// 一条指令也会经过普攻阶段。汽水的第三招跟在后手之后，不额外触发一轮普攻。
function nestSequence(g) {
  const moves = g.orders.map((id,i)=>({kind:'skill',id,label:['先手','后手','追加'][i]}));
  const actors = g.units.filter(u=>u.hp).sort((a,b)=>a.delay-b.delay);
  const basics = actors.map(u=>({kind:'basic',id:u.key,label:'普攻'}));
  return [moves[0], ...basics, ...moves.slice(1), {kind:'raid',label:'拆台'}];
}

// 从相同站位开始逐步预演，连普攻改变的站位、治疗对象和后手退场也要算进去。
function nestPreview(g) {
  const sim = {...g, units:g.units.map(u=>({...u})), usedLinks:g.usedLinks.slice(), events:[]};
  if (g.orders.length) {
    nestCommit(sim);
    while (sim.phase==='play' && sim.sequence[sim.actionTime]?.kind!=='raid') nestStep(sim);
  }
  const danger = nestDanger(sim);
  if (sim.phase==='play' && g.orders.length) nestStep(sim);
  const missed = sim.events.find(e=>e.kind==='missed');
  const areas = sim.events.filter(e=>e.area);
  return {...danger, areas, stage:g.orders.length?sim.stage:Math.max(0,g.stage-danger.loss),
    units:sim.units, missed:missed?.label, defeated:sim.phase==='lost'};
}

function nestRaid(g) {
  const {loss,attackers,blast,special} = nestDanger(g);
  g.lastLoss = loss;
  g.stage = Math.max(0,g.stage-loss);
  if (blast) {
    const leader = attackers.find(u=>u.id===special);
    g.events.push({kind:'cast',to:leader.key,label:blast});
    for (const v of g.units.filter(v=>!v.enemy && v.hp)) nestStrike(g,leader,v,NEST_BLAST[special].damage);
  }
  g.events.push({kind:'stage',label:loss?'舞台 −'+loss:'舞台守住了！'});
  for (const u of g.units) u.raid=0;
}

// 每个存活单位只有一次普通行动。近战先尝试走一格，够得到才出手。
function nestBasic(g,u) {
  const alive = g.units.filter(v=>v.hp);
  let aim = nestAim(g,u,alive);
  if (!aim?.target) return;
  if (aim.step!==null) {
    u.pos = aim.step;
    aim = nestAim(g,u,alive);
    if (!aim || aim.step!==null) return;
  }
  if (u.ranged || nestDistance(u.pos,aim.target.pos)===1) nestStrike(g,u,aim.target,u.atk);
}

function nestStep(g) {
  if (g.phase!=='play' || !g.resolving) return;
  const action = g.sequence[g.actionTime++];
  if (!action) {
    nestNewRound(g);
    // 只有冷却中的家人存活时，允许她们继续行动。
    if (!g.units.some(u=>!u.enemy && u.hp && u.rest!==g.round)) {
      for (const u of g.units) u.rest=0;
    }
    return;
  }
  g.time++;
  if (action.kind==='skill') nestIssue(g,action.id);
  else if (action.kind==='raid') nestRaid(g);
  else {
    const u = g.units.find(v=>v.key===action.id);
    if (u.hp && !u.stun) nestBasic(g,u);
  }
  nestOutcome(g);
}
