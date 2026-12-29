function taskControl(action,label,value=0,style='',disabled=false) {
  return `<button class="${style}" onclick="mafiaGameAction('${action}',${value})" ${disabled?'disabled':''}>${label}</button>`;
}

// 赌拳与联盟共用一块场地。赔率或体力条跟随红蓝角，出招时只移动人物。
function fightScene(g) {
  const betting=g.id==='1';
  const opponent=betting?null:ALLIANCE_FIGHTS[g.round];
  const hit=betting?g.lastHit:null;
  const exchange=g.exchange;
  const actors=betting?g.fighters:['chisato',opponent.id];
  const corners=actors.map((id,i)=>{
    const picked=betting && g.side===i;
    const label=betting?(i?'蓝方':'红方')+' · '+NEST_FOES[id].name:i?opponent.name:'千樱梨';
    const health=i?g.enemyHp:g.hp;
    const max=i?opponent?.hp:24;
    const sign=betting?
      '<b>'+label+'　'+g.score[i]+' 分</b><span>每拳 '+g.chances[i]+'%　返 '+g.odds[i]+' 倍</span>':
      '<b>'+label+'　'+health+' / '+max+'</b><span class="fight-hp"><i style="width:'+health*100/max+'%"></i></span>';
    const damage=betting?(hit===1-i?1:0):i?exchange?.dealt:exchange?.received;
    const attacks=betting?hit===i:i?exchange?.received || exchange?.counter:exchange?.dealt;
    const late=exchange && (exchange.counter?i===0:i===1 && exchange.dealt);
    const delayedHit=exchange && (exchange.counter?i===1:i===0 && exchange.dealt);
    const art=id==='chisato'?crewImage(id):nestGuardArt(id);
    return `<button class="corner ${picked?'wager':''}" ${betting&&g.scene==='bet'?'onclick="mafiaGameAction(\'pick\','+i+')"':'disabled'}>
      <span class="fight-sign">${sign}</span>
      <span class="boxer ${attacks?'jab':''} ${late?'late':''}">
        <span class="figure ${damage?'recoil':''} ${delayedHit?'delayed':''}">${art}</span>
      </span>
      ${damage?'<em class="impact '+(delayedHit?'delayed':'')+'">'+(betting?'+1':'−'+damage)+'</em>':''}
      ${picked?'<small>已押 '+g.bet+' 枚</small>':''}
    </button>`;
  }).join('');
  return `<div class="fight-scene ${betting?'club':'alley'}"><div class="fight-floor" aria-hidden="true"></div>${corners}</div>`;
}

function ringBoard(g) {
  const actions={
    bet:[1,2,3].map(n=>taskControl('stake','押 '+n,n,g.bet===n?'up':'',g.chips<n)).join(''),
    raise:taskControl('raise','不加注')+taskControl('raise','再押 '+g.bet,1,'up'),
    result:taskControl('continue','下一场',0,'up'),
  };
  return `<div class="ring-purse">筹码　● ${g.chips} / 10　　${g.scene==='bet'?'选筹码，再点场内拳手':'先拿三分获胜'}</div>
    ${fightScene(g)}
    <div class="task-strip">每拳概率按红蓝双方分配 · 返还含本金</div>
    <div class="task-tools">${g.phase==='play'?(actions[g.scene] || '<b>交锋中……</b>'):''}</div>`;
}

function allianceBoard(g) {
  const intent=g.pattern[g.turn];
  const move=ALLIANCE_MOVES[intent];
  const busy=g.scene==='exchange' || g.phase!=='play';
  const forecast=intent+(move.damage?' '+move.damage+' 点':'')+(g.round===0?' · '+move.tip:'');
  const beats=n=>'●'.repeat(n)+'○'.repeat(2-n);
  let progress='第 '+(g.turn+1)+' / '+g.pattern.length+' 回合';
  let cue=busy?intent+'　·　'+g.exchange.label:'对手将用'+forecast;
  let plan='';
  let projected='';
  if (g.combos) {
    const group=Math.floor(g.turn/2);
    const [first,a,b]=g.combos[group];
    const second=g.revealed || g.turn%2?g.pattern[group*2+1]:'？'+a+' / '+b;
    const slots=[0,1].map(i=>{
      const active=busy && i===g.turn%2;
      return '<b class="'+(active?'playing':'')+'">'+(ALLIANCE_SKILLS[g.picks[i]]||'待选')+'</b>';
    });
    progress='第 '+(group+1)+' / '+g.combos.length+' 组';
    cue='<div class="duel-order"><span>对手</span>'+first+' → '+second+'</div>'+
        '<div class="duel-order"><span>我方</span>'+slots.join(' → ')+'</div>';
    if (!busy && g.picks.length) projected=' → '+beats(g.picks.reduce(allianceBeats,g.beats));
    plan='<div class="task-tools duel-plan">'+
      taskControl('listen',g.revealed?'已听清':'听拍 ×'+g.listens,0,'listen',busy||!g.listens||g.revealed)+
      taskControl('undo','撤回',0,'',busy||!g.picks.length)+
      taskControl('commit','开打',0,g.picks.length===2?'up':'',busy||g.picks.length!==2)+'</div>';
  }
  return '<div class="ring-purse">'+progress+'　　鼓点 '+beats(g.beats)+projected+'</div>'+
    fightScene(g)+'<div class="task-strip">'+cue+'</div>'+
    '<div class="task-tools duel-skills">'+ALLIANCE_SKILLS.map((name,i)=>
      taskControl('pick',name+(i===2?' −2拍':' +1拍'),i,i===2&&canQueueSkill(g,i)?'up':'',busy||!canQueueSkill(g,i))
    ).join('')+'</div>'+plan;
}

function encoreBoard(g) {
  const part=ENCORE_PARTS[g.round];
  const preview=g.scene==='memorize';
  const over=g.phase!=='play';
  const pair=g.scene==='swap'?g.swaps[g.swapNo-1]:[];
  const cue=preview||over?'出场顺序':g.scene==='ready'?'关灯后换位 '+part.swaps+' 次':g.scene==='answer'?'第 '+(g.picks.length+1)+' 拍，轮到谁了？':'看准移动的暗牌';
  return `<div class="task-strip">${cue}</div>
    <div class="encore-order">${g.order.map((id,i)=>{
      const known=preview||over||i<g.picks.length;
      return '<b class="'+(known?'skill-'+id:'')+'">'+(known?NEST_TEAM[id].name:i+1)+'</b>';
    }).join('')}</div>
    <div class="encore-band">${g.slots.map((id,i)=>{
      const known=preview||over||g.picks.includes(i);
      const dx=pair.includes(i)?pair.find(n=>n!==i)-i:0;
      const face=known?crewImage(id)+'<small>'+NEST_TEAM[id].name+'</small>':'<strong>★</strong>';
      return `<div style="--offset:${dx*100}%" class="${dx?'swapping':''}">${taskControl('pick',face,i,known?'skill-'+id:'back',g.scene!=='answer'||g.picks.includes(i)||over)}</div>`;
    }).join('')}</div>
    <div class="task-strip">${part.seconds} 秒记忆　·　${part.length} 拍　·　换位 ${part.swaps} 次</div>`;
}

function deskBoard(g) {
  const done=g.phase!=='play';
  const squares=Array.from({length:36},(_,i)=>{
    const open=g.open.includes(i);
    const mine=g.mines.includes(i);
    const flag=g.flags.includes(i);
    const count=deskCount(g,i);
    const style=done && mine?'danger':open?'open count-'+count:flag?'flagged':'';
    const face=done && mine?'假':open?count||'':flag?'疑':'';
    const label=done && mine?'假委托':open?'已查，周围假委托 '+count:flag?'标记可疑':'待查委托';
    return `<button class="${style}" aria-label="第${Math.floor(i/6)+1}行第${i%6+1}列 ${label}"
      onclick="mafiaGameAction('pick',${i})" ${done?'disabled':''}>${face}</button>`;
  }).join('');
  return `<div class="task-strip">假单 ${DESK_MINES}　·　标疑 ${g.flags.length}　·　已查 ${g.open.length}/${36-DESK_MINES}</div>
    <div class="desk-board">${squares}</div>
    ${done?'':'<div class="task-tools">'+taskControl('flag',g.flagMode?'标记中 · 切换查单':'查单中 · 切换标疑',0,g.flagMode?'up':'')+'</div>'}`;
}

function ledgerBoard(g) {
  const page=BOOK_PAGES[g.round];
  return `<div class="ledger-goal"><small>第 0${g.round+1} 页　/　${page.item}</small>应收　<b>${page.target}</b> 金</div>
    <div class="ledger-formula">${page.numbers.map((v,i)=>(i?taskControl('pick',BOOK_SIGNS[g.ops[i-1]],i-1,'',g.phase!=='play'):'')+'<b>'+v+'</b>').join('')}</div>
    <div class="task-strip">＋ → − → × → ÷　·　先乘除，后加减</div>
    ${g.phase==='play'?taskControl('submit','交账　剩 '+(3-g.errors)+' 次',0,'up'):''}`;
}

function parkingBoard(g) {
  const horizontal=NEST_PARKING[g.selected][1]===1;
  const valid=parkingMoves(g.cars);
  const arrow=(d,label)=>taskControl('move',label,d,'',!valid.includes((g.selected+1)*d));
  return `<div class="task-strip">已走 ${g.history.length} / ${PARK_LIMIT} 步　·　第三排向右出场</div>
    <div class="park-grid">${g.cars.map((pos,i)=>{
      const [,axis,len]=NEST_PARKING[i];
      const style='grid-column:'+(pos%6+1)+' / span '+(axis===1?len:1)+';grid-row:'+(Math.floor(pos/6)+1)+' / span '+(axis===6?len:1);
      return `<button class="car ${axis===6?'vertical':''} ${g.selected===i?'selected':''}" style="${style};--paint:var(--car-${i%4})" onclick="mafiaGameAction('pick',${i})"><b>${i||'警车'}</b></button>`;
    }).join('')}</div>
    ${g.phase==='play'?'<div class="task-tools">'+arrow(-1,horizontal?'◀ 左':'▲ 上')+arrow(1,horizontal?'右 ▶':'下 ▼')+taskControl('undo','撤回',0,'',!g.history.length)+taskControl('hint','提示')+'</div>':''}`;
}

const TASK_BOARDS={'1':ringBoard,'2':encoreBoard,A:deskBoard,B:allianceBoard,C:ledgerBoard,D:parkingBoard};

function taskGameHTML(g) {
  const spec=MAFIA_TASKS[g.id];
  if (g.id==='0') return barGameHTML(g);
  return `<section class="mission-board task-game task-${g.id}" style="background-image:linear-gradient(#24112570,#201224dc),url('assets/bg/${spec.bg}.png')">
    <header class="mission-head"><h2>${spec.title}</h2><strong id="task-progress"></strong><button id="arcade-pause">暂停</button></header>
    <div id="arcade-cover" hidden><strong>暂停中</strong><button id="arcade-resume">继续游戏</button></div>
    <div class="book-voice">${crewImage(spec.actor)}<div role="status" id="task-message"></div></div>
    <div class="task-paper"><b class="task-tag">★　${spec.tag}</b><div id="task-clock"><i></i><b id="task-seconds"></b></div>
      <div id="task-board"></div></div>
    <div id="task-footer" class="task-tools"></div>
  </section>`;
}

function taskFooter(g) {
  if (g.phase==='solved') return missionButton('finish','继续剧情　→');
  const skip=taskControl('skip','跳过小游戏');
  if (g.phase==='next') return missionButton('next','下一轮　→')+skip;
  if (g.phase==='failed') return taskControl('retry',['2','B','C'].includes(g.id)?'本轮重试':'重新挑战',0,'up')+skip;
  if (g.scene==='ready' && g.id==='2') return taskControl('start','开始记忆',0,'up')+skip;
  return taskControl('reset',['2','B','C'].includes(g.id)?'本轮重来':'重来')+skip;
}

function paintTaskClock(g) {
  const bar=arcadeEl('task-clock');
  bar.hidden=g.id!=='2' || !g.ms;
  if (!bar.hidden) {
    const portion=g.ms/g.duration;
    bar.style.setProperty('--left',portion*100+'%');
    arcadeText('task-seconds',(Math.ceil(g.ms/100)/10).toFixed(1)+' s');
  }
}

function paintTask(g) {
  if (g.id==='0') return paintBar(g);
  const spec=MAFIA_TASKS[g.id];
  const progress={1:'第 '+(g.round+1)+' / 5 场',2:'第 '+(g.round+1)+' / 3 段',A:'桌面侦查',B:'第 '+(g.round+1)+' / '+ALLIANCE_FIGHTS.length+' 战',C:'第 '+(g.round+1)+' / 3 页',D:'疏通出口'};
  const status={solved:'完成！',failed:'挑战失败',next:'过关！'};
  arcadeText('task-progress',status[g.phase]||progress[g.id]);
  arcadeEl('arcade-pause').hidden=g.phase!=='play';
  const tip=g.id==='B'?ALLIANCE_FIGHTS[g.round].intro||spec.tip:spec.tip;
  arcadeText('task-message',g.phase==='solved'?(g.note||'')+spec.done:g.note||tip);
  arcadeEl('task-board').innerHTML=TASK_BOARDS[g.id](g);
  arcadeEl('task-footer').innerHTML=taskFooter(g);
  paintTaskClock(g);
}

function openTaskGame(g) {
  openArcade(taskGameHTML(g),{
    active:()=>g.phase==='play',
    key:()=>false,
    tick:()=>{
      if (g.id!=='0' && !g.ms) return;
      if (advanceTaskClock(g,1000/60)) paintTask(g);
      else if (g.id==='0') moveBarGuests(g);
      else if (g.id==='2') paintTaskClock(g);
    },
  });
  paintTask(g);
}
