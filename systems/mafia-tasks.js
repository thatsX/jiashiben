// 只改临时局面。重试不重进任务、重算经营或触发剧情。
function startQuestActivity(id,done) {
  if (!Object.hasOwn(MAFIA_TASKS,id)) return done();
  startMafiaGame(createTaskGame(id),done);
}

function createTaskGame(id,round=0) {
  const g={kind:'task',id:String(id),phase:'play',scene:'ready',round,note:'',ms:0,picks:[]};
  switch (g.id) {
    case '0':
      g.cards=shuffledCaseItems([...TASK_VISITORS,...TASK_VISITORS]);
      g.found=[];
      g.travel=0;
      g.cooldown=0;
      break;
    case '1':
      g.chips=6;
      prepareRing(g);
      break;
    case '2': {
      const part=ENCORE_PARTS[round];
      g.slots=shuffledCaseItems(Object.keys(NEST_TEAM));
      g.order=shuffledCaseItems(g.slots).slice(0,part.length);
      const indexes=shuffledCaseItems([0,1,2,3,4]);
      g.swaps=Array.from({length:part.swaps},(_,i)=>indexes.slice(i*2,i*2+2));
      g.swapNo=0;
      break;
    }
    case 'A':
      g.mines=[];
      g.open=[];
      g.flags=[];
      g.flagMode=false;
      break;
    case 'B':
      g.hp=24;
      setupAlliance(g,ALLIANCE_FIGHTS[round]);
      g.beats=0;
      g.turn=0;
      g.exchange=null;
      break;
    case 'C':
      g.ops=BOOK_PAGES[round].numbers.slice(1).map(()=>0);
      g.errors=0;
      break;
    case 'D':
      g.cars=NEST_PARKING.map(v=>v[0]);
      g.history=[];
      g.selected=0;
      break;
  }
  return g;
}

function taskTimer(g,scene,ms=0) {
  g.scene=scene;
  g.ms=g.duration=ms;
}

function taskEnd(g,phase,note='') {
  g.ms=0;
  g.phase=phase;
  g.note=note;
}

function taskRoundDone(g) {
  const count=g.id==='2'?ENCORE_PARTS.length:BOOK_PAGES.length;
  taskEnd(g,g.round+1===count?'solved':'next',g.id==='2'?'一个都没认错！下一段再多一拍。':'这页对了，继续下一页。');
}

// 四条错开的人流，客人在屏外走完余下路程，再从原来那侧进场。
// 行内每人使用同一速度，避免后方的人追上前面的人，挡住翻牌。
const BAR_LANES = [
  {period:12400,offsets:[32,71,117]},
  {period:10700,offsets:[12,57,105]},
  {period:11500,offsets:[19,69,107]},
  {period:13100,offsets:[42,84,130]},
];
function barPosition(index,time) {
  const lane=Math.floor(index/3);
  const {period,offsets}=BAR_LANES[lane];
  const distance=(offsets[index%3]+time/period*132)%132;
  const x=lane%2?116-distance:distance-16;
  const y=12.5+lane*25+1.5*Math.sin(distance/17+index);
  return {x,y,visible:x>-11 && x<111};
}

// 选中的客人走出场外时，保留第一翻的身份，直到玩家翻第二张。
function flipVisitor(g,i) {
  if (g.cooldown || g.found.includes(i) || g.picks.includes(i) || !barPosition(i,g.travel).visible) return;
  if (g.scene==='ready') taskTimer(g,'crowd',BAR_TIME_MS);
  g.picks.push(i);
  if (g.picks.length<2) return;
  const [a,b]=g.picks;
  if (g.cards[a]!==g.cards[b]) {
    g.cooldown=BAR_FLIP_MS;
    return;
  }
  g.found.push(a,b);
  g.picks=[];
  if (g.found.length===g.cards.length) taskEnd(g,'solved');
}

function advanceBarClock(g,elapsed) {
  g.travel+=elapsed;
  if (g.scene==='ready') return false;
  g.ms=Math.max(0,g.ms-elapsed);
  if (!g.ms) {
    taskEnd(g,'failed','打烊啦！认出了 '+g.found.length/2+' 对，再去酒吧走一圈吧。');
    return true;
  }
  if (!g.cooldown) return false;
  g.cooldown=Math.max(0,g.cooldown-elapsed);
  if (g.cooldown) return false;
  g.picks=[];
  return true;
}

// 每场先得三分的一方取胜。胜方按倍率连本带利返还，追加时仍押原来的一边。
function prepareRing(g) {
  g.fighters=shuffledCaseItems(RING_FIGHTERS).slice(0,2);
  g.chances=Math.random()<.5?[60,40]:[40,60];
  g.odds=g.chances.map(chance=>chance===60?2:3);
  g.bet=Math.min(2,g.chips);
  g.side=null;
  g.score=[0,0];
  g.lastHit=null;
  g.note='';
  taskTimer(g,'bet');
}

function ringPunch(g) {
  const hit=Math.random()*100<g.chances[0]?0:1;
  g.lastHit=hit;
  g.score[hit]++;
  g.note=(hit?'蓝方':'红方')+'命中！';
  if (g.score[hit]===3) {
    const won=g.side===hit;
    const net=won?g.bet*(g.odds[hit]-1):-g.bet;
    g.chips+=net;
    const note=(hit?'蓝方':'红方')+'获胜，筹码 '+(net>0?'+':'')+net+'。';
    if (g.chips>=10) return taskEnd(g,'solved',note);
    if (g.round===4 || !g.chips) return taskEnd(g,'failed',note+(g.chips?'五场结束，没攒到 10 枚。':'手里没筹码了。'));
    g.note=note;
    taskTimer(g,'result');
  } else if (g.score[0]+g.score[1]===2 && g.chips>=g.bet*2) {
    taskTimer(g,'raise');
    g.note='已经打了两拳。要追加同额筹码吗？押错损失也会翻倍。';
  } else taskTimer(g,'fight',720);
}

// 普通场每拍选一次招。头目战先锁定两拍，再按顺序各结算一次。
function setupAlliance(g,enemy) {
  g.enemyHp=enemy.hp;
  if (!enemy.combos) {
    g.pattern=enemy.pattern;
    return;
  }
  g.combos=enemy.combos[Math.floor(Math.random()*enemy.combos.length)];
  g.pattern=g.combos.flatMap(([first,a,b])=>[first,Math.random()<.5?a:b]);
  g.listens=2;
  g.revealed=false;
}

function allianceBeats(beats,skill) {
  return skill===2?0:Math.min(2,beats+1);
}

function canQueueSkill(g,i) {
  if (g.scene!=='ready' || !ALLIANCE_SKILLS[i] || g.picks.length>=2 || g.picks.includes(i)) return false;
  return i!==2 || g.picks.reduce(allianceBeats,g.beats)>=2;
}

function alliancePick(g,i) {
  if (!canQueueSkill(g,i)) return;
  if (g.combos) g.picks.push(i);
  else allianceStrike(g,i);
}

function alliancePlan(g,action) {
  if (!g.combos || g.scene!=='ready') return;
  if (action==='undo') g.picks.pop();
  if (action==='listen' && g.listens && !g.revealed) {
    g.revealed=true;
    g.listens--;
  }
  if (action==='commit' && g.picks.length===2) allianceStrike(g,g.picks[0]);
}

function allianceStrike(g,i) {
  const intent=g.pattern[g.turn];
  const counter=i===1 && (intent==='直拳'||intent==='重拳');
  const interrupt=i===0 && intent==='搂抱';
  const dealt=counter?4:i===2?14:i===0 && intent!=='防守'?5:0;
  const received=counter||interrupt||dealt>=g.enemyHp?0:ALLIANCE_MOVES[intent].damage;
  g.beats=allianceBeats(g.beats,i);
  g.hp=Math.max(0,g.hp-received);
  g.enemyHp=Math.max(0,g.enemyHp-dealt);
  const label=counter?'招架反击':interrupt?'打断搂抱':i===2?'鼓点重击':i===1?'招架落空':dealt?'快拳':'快拳被挡';
  g.exchange={dealt,received,label,counter};
  g.note=label+'！对方 −'+dealt+'，千樱梨 −'+received+'。';
  taskTimer(g,'exchange',1040);
}

function allianceResolve(g) {
  if (!g.enemyHp) {
    if (g.round+1===ALLIANCE_FIGHTS.length) taskEnd(g,'solved');
    else taskEnd(g,'next',g.round?'西街也服了？等等，你们两边还有个大哥？！':'东街这位已经喊我大姐了。下一个，西街的！');
  } else if (!g.hp || g.turn+1===g.pattern.length) {
    const hint=g.round===0?'遇拳就招架，搂抱用快拳打断，留重击破防。':'还差 '+g.enemyHp+' 点！再来一场。';
    taskEnd(g,'failed',(!g.hp?'体力耗尽。':'回合用完了。')+hint);
  } else {
    g.turn++;
    if (g.combos && g.turn%2) return allianceStrike(g,g.picks[1]);
    g.picks=[];
    g.revealed=false;
    g.scene='ready';
    g.exchange=null;
    g.note=g.combos?'上组对方用了「'+g.pattern[g.turn-2]+' → '+g.pattern[g.turn-1]+'」。这组要出哪两招？同组不能重复。':'';
  }
}

function encoreSwap(g) {
  if (g.swapNo===g.swaps.length) {
    g.note='按原来的出场顺序，点出藏在暗牌下的家人。';
    return taskTimer(g,'answer');
  }
  g.note='注意换位！暗牌里的人也跟着走。';
  const [a,b]=g.swaps[g.swapNo++];
  [g.slots[a],g.slots[b]]=[g.slots[b],g.slots[a]];
  taskTimer(g,'swap',1250);
}

// 返回 true 时才重绘场景，平时只移动来客和时间条。
function advanceTaskClock(g,elapsed) {
  if (g.phase!=='play') return false;
  if (g.id==='0') return advanceBarClock(g,elapsed);
  if (!g.ms) return false;
  g.ms=Math.max(0,g.ms-elapsed);
  if (g.ms>0) return false;
  if (g.id==='1') ringPunch(g);
  else if (g.id==='B') allianceResolve(g);
  else if (g.id==='2') {
    if (g.scene==='memorize') taskTimer(g,'blackout',480);
    else encoreSwap(g);
  }
  return true;
}

function ledgerValue(numbers,ops) {
  // 先把乘除合并为一项，保证除法中间结果可以有小数。
  let total=0,term=numbers[0];
  for (const [i,op] of ops.entries()) {
    const value=numbers[i+1];
    if (op===2) term*=value;
    else if (op===3) term/=value;
    else {
      total+=term;
      term=op===1?-value:value;
    }
  }
  return total+term;
}

// 委托图沿用扫雷规则。首查及周围八格都是真委托。
function deskAround(i) {
  const near=[];
  for(let j=0;j<36;j++) if (i!==j && Math.abs(i%6-j%6)<=1 && Math.abs(Math.floor(i/6)-Math.floor(j/6))<=1) near.push(j);
  return near;
}

function deskCount(g,i) {
  return deskAround(i).filter(j=>g.mines.includes(j)).length;
}

// 试着只按已知数字推出安全格和雷，优先选不需要猜最后一格的局面。
function deskDeducible(mines,start) {
  const safe=new Set([start]),flags=new Set();
  let previous=-1;
  while (safe.size+flags.size!==previous) {
    previous=safe.size+flags.size;
    for (const cell of safe) {
      const around=deskAround(cell);
      const unknown=around.filter(j=>!safe.has(j) && !flags.has(j));
      const left=around.filter(j=>mines.includes(j) && !flags.has(j)).length;
      if (!left) unknown.forEach(j=>safe.add(j));
      else if (left===unknown.length) unknown.forEach(j=>flags.add(j));
    }
  }
  return safe.size===36-mines.length;
}

function deskReveal(g,i) {
  if (g.flagMode) {
    if (g.open.includes(i)) return;
    if (g.flags.includes(i)) g.flags=g.flags.filter(j=>j!==i);
    else if (g.flags.length<DESK_MINES) g.flags.push(i);
    else g.note='六个标记都用完了。再点一次可以撤销标记。';
    return;
  }
  if (g.flags.includes(i)) return;
  if (!g.mines.length) {
    const safe=[i,...deskAround(i)];
    const candidates=Array.from({length:36},(_,n)=>n).filter(n=>!safe.includes(n));
    for (let attempt=0;attempt<40;attempt++) {
      g.mines=shuffledCaseItems(candidates).slice(0,DESK_MINES);
      if (deskDeducible(g.mines,i)) break;
    }
  }
  const queue=[i];
  if (g.open.includes(i)) {
    const around=deskAround(i);
    if (around.filter(j=>g.flags.includes(j)).length===deskCount(g,i)) queue.push(...around);
  }
  for (const j of queue) {
    if (g.flags.includes(j) || g.open.includes(j)) continue;
    if (g.mines.includes(j)) {
      g.boom=j;
      return taskEnd(g,'failed','这是假委托，对方撤走了！数字包括斜角。标记后再点数字，可以查周围剩下的单。');
    }
    g.open.push(j);
    if (!deskCount(g,j)) queue.push(...deskAround(j));
  }
  if (g.open.length===36-DESK_MINES) taskEnd(g,'solved');
}

// 停车场用车头格号表示局面，每步移动一格。提示也沿用相同的碰撞判定。
function parkingMoves(cars) {
  const occupied=new Set();
  cars.forEach((pos,i)=>{
    const [,axis,len]=NEST_PARKING[i];
    for(let k=0;k<len;k++) occupied.add(pos+axis*k);
  });
  const moves=[];
  cars.forEach((pos,i)=>{
    const [,axis,len]=NEST_PARKING[i];
    const start=axis===1?pos%6:Math.floor(pos/6);
    if (start>0 && !occupied.has(pos-axis)) moves.push(-i-1);
    if (start+len<6 && !occupied.has(pos+len*axis)) moves.push(i+1);
  });
  return moves;
}

function parkingStep(cars,move) {
  const index=Math.abs(move)-1;
  const next=cars.slice();
  next[index]+=Math.sign(move)*NEST_PARKING[index][1];
  return next;
}

function parkingHint(cars) {
  const seen=new Set([cars.join()]);
  const queue=[{cars,first:0}];
  for(const cur of queue) {
    for(const move of parkingMoves(cur.cars)) {
      const next=parkingStep(cur.cars,move);
      const first=cur.first || move;
      if (next[0]===16) return first;
      const key=next.join();
      if (seen.has(key)) continue;
      seen.add(key);
      queue.push({cars:next,first});
    }
  }
}

function parkingAction(g,action,value) {
  if (action==='undo' && g.history.length) g.cars=g.history.pop();
  if (action==='hint') {
    const move=parkingHint(g.cars);
    if (!move) return;
    g.selected=Math.abs(move)-1;
    const horizontal=NEST_PARKING[g.selected][1]===1;
    g.note='试试让 '+(g.selected?g.selected+' 号车':'警车')+' 往'+(horizontal?(move>0?'右':'左'):(move>0?'下':'上'))+'挪一格。';
  }
  if (action==='move') {
    const move=(g.selected+1)*value;
    if (!parkingMoves(g.cars).includes(move)) return;
    g.history.push(g.cars);
    g.cars=parkingStep(g.cars,move);
    if (g.cars[0]===16) taskEnd(g,'solved');
    else if (g.history.length>=PARK_LIMIT) taskEnd(g,'failed','步数用完了。把挡道的竖车移开，注意底下两排也要腾出位置。');
  }
}

function taskPick(g,i) {
  if (!Number.isInteger(i) || i<0) return;
  switch(g.id) {
    case '0': if (i<g.cards.length) flipVisitor(g,i); break;
    case '1':
      if (g.scene==='bet' && i<2) {
        g.side=i;
        g.note='开打！先拿三分就赢。';
        taskTimer(g,'fight',700);
      }
      break;
    case '2':
      if (g.scene!=='answer' || i>=5) return;
      if (g.slots[i]!==g.order[g.picks.length]) {
        const name=NEST_TEAM[g.order[g.picks.length]].name;
        return taskEnd(g,'failed','第 '+(g.picks.length+1)+' 拍是'+name+'，你点到了'+NEST_TEAM[g.slots[i]].name+'。');
      }
      g.picks.push(i);
      if (g.picks.length===g.order.length) taskRoundDone(g);
      break;
    case 'A':
      g.note='';
      if (i<36) deskReveal(g,i);
      break;
    case 'B': alliancePick(g,i); break;
    case 'C':
      if (i<g.ops.length) { g.ops[i]=(g.ops[i]+1)%4; g.note=''; }
      break;
    case 'D':
      if (i<g.cars.length) { g.selected=i; g.note=''; }
      break;
  }
}

function taskAction(g,action,value) {
  if (action==='reset' || action==='retry' || (action==='next' && g.phase==='next')) {
    const segment=['2','B','C'].includes(g.id);
    const round=action==='next'?g.round+1:segment?g.round:0;
    return Object.assign(g,createTaskGame(g.id,round));
  }
  if (g.phase!=='play') return;
  if (action==='pick') return taskPick(g,value);
  if (action==='start' && g.scene==='ready') {
    if (g.id==='2') taskTimer(g,'memorize',ENCORE_PARTS[g.round].seconds*1000);
  }
  if (g.id==='1') {
    if (action==='stake' && g.scene==='bet' && [1,2,3].includes(value) && value<=g.chips) g.bet=value;
    if (action==='raise' && g.scene==='raise') {
      if (value===1) g.bet*=2;
      g.lastHit=null;
      taskTimer(g,'fight',640);
    }
    if (action==='continue' && g.scene==='result') { g.round++; prepareRing(g); }
  }
  if (g.id==='B') alliancePlan(g,action);
  if (g.id==='A' && action==='flag') { g.flagMode=!g.flagMode; g.note=''; }
  if (g.id==='C' && action==='submit') {
    const page=BOOK_PAGES[g.round];
    if (Math.abs(ledgerValue(page.numbers,g.ops)-page.target)<1e-8) taskRoundDone(g);
    else if (++g.errors>=3) taskEnd(g,'failed','这页没对上。先算乘除，留心除法得到的小数。');
    else g.note='金额不符。这页还可以交 '+(3-g.errors)+' 次。';
  }
  if (g.id==='D') { g.note=''; parkingAction(g,action,value); }
}
