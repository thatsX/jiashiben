const KOKONO_BARRAGE = [
  { text: '不要再跑划小船门口叫Family…' },
  { text: '教母到底是谁教的？' },
  { text: '还买杯面…' },
  { text: '这日子过不下去了！' },
  { text: '看着我！' },
];

const LEYE_COUNTERS = [
  { text: '过的下去过的下去！' },
  { text: '你明明也在关心吧~' },
  { text: '呜，心玖~' },
  { text: '心玖有在摸耳朵吧~' },
];

let mgState = null;

function startKokonoMinigame(onFinish) {
  const g = mgState = {
    onFinish, started:false, finished:false, phase:1, clock:0, invincible:0,
    leyeX:50, leyeHp:100, kokonoX:50, kokonoHp:200, velocity:.32, nextTurn:80,
    target:null, left:false, right:false, shoot:false, auto:true, cooldown:0,
    bullets:[], barrage:[], charges:[], washers:[], noodles:[],
  };
  openArcade(meetingHTML(),{
    active:()=>g.started && !g.finished, tick:mgTick, key:mgKey,
    release:()=>{g.left = g.right = g.shoot = false; g.target = null;},
  });
  arcadeEl('arcade-pause').disabled = true;
  arcadeEl('mg-start').onclick = () => {
    g.started = true;
    arcadeEl('mg-intro').hidden = true;
    arcadeEl('arcade-pause').disabled = false;
  };
  arcadeDrag('mg-field', x=>{ if (g.started) g.target = Math.max(10,Math.min(90,x*100)); });
  for (const action of ['left','right','shoot']) {
    const btn = arcadeEl('mg-btn-'+action);
    btn.onpointerdown = e => {
      if (!g.started || !arcade || arcade.paused || e.button!==0) return;
      btn.setPointerCapture(e.pointerId);
      mgInput(action,true);
    };
    btn.onlostpointercapture = btn.onpointerup = btn.onpointercancel = () => { g[action] = false; };
  }
  arcadeEl('mg-auto').onclick = () => {
    g.auto = !g.auto;
    arcadeEl('mg-auto').textContent = '自动反驳　'+(g.auto?'开':'关');
  };
  paintMeeting(g);
}

function mgInput(action,down) {
  const g = mgState;
  if (!g || g.finished) return;
  g[action] = down;
  if (down && action!=='shoot') g.target = null;
  if (down && action==='shoot') mgShoot(g);
}

function mgKey(key,down) {
  if (!mgState.started) return false;
  const action = {arrowleft:'left',a:'left',arrowright:'right',d:'right',' ':'shoot',enter:'shoot'}[key];
  if (typeof action!=='string') return false;
  mgInput(action,down);
  return true;
}

function mgShoot(g) {
  if (!g.phase || g.cooldown>0) return;
  g.cooldown = 18;
  const line = LEYE_COUNTERS[Math.floor(Math.random()*LEYE_COUNTERS.length)];
  g.bullets.push({x:g.leyeX,y:78,text:line.text});
  arcadeText('mg-reply',line.text);
}

// 所有攻击都共用受击保护，避免光柱和洗衣机同时叠伤。
function mgDamage(g,damage) {
  if (g.invincible) return;
  g.leyeHp = Math.max(0,g.leyeHp-damage);
  g.invincible = 36;
  arcadeFlash('mg-leye','struck');
}

function mgSpawn(g) {
  const t = g.clock;
  if (t % (g.phase===1?48:72)===24) {
    const line = KOKONO_BARRAGE[Math.floor(Math.random()*KOKONO_BARRAGE.length)];
    arcadeEl('mg-scold').textContent = line.text;
    g.barrage.push({x:15+Math.random()*70,y:22,text:line.text});
  }
  if (g.phase!==2) return;
  if (t%180===75) g.charges.push({x:g.leyeX,timer:72});
  if (t%240===145) {
    const left = Math.random()<.5;
    g.washers.push({x:left?10:90,y:34,vx:left ? .65 : -.65,vy:.57,life:300});
  }
  if (t%360===100) g.noodles.push({x:Math.random()<.5?15:85,y:83,life:200});
}

// 按实际显示宽度折成字号单位。改台词或换字体时，不必另外配伤害。
function mgWordDamage(widthEm, counter) {
  const power = counter ? 43 : 78;
  // 伤害以半个字为一档，避免不同屏幕上边框取整导致相同台词差一点伤害。
  const width = Math.max(1,Math.round(widthEm*2)/2);
  return Math.max(2,Math.min(counter ? 9 : 15,Math.round(power/width)));
}

function mgResolveWord(shot, target, field, hit) {
  const box = shot.box;
  const touches = box.left < target.right && box.right > target.left &&
    box.top < target.bottom && box.bottom > target.top;
  if (!touches && box.bottom>field.top && box.top<field.bottom) return true;
  if (touches) hit(shot.damage);
  shot.node.remove();
  return false;
}

function mgTick() {
  const g = mgState;
  if (!g?.started || g.finished || arcade?.paused) return;
  g.clock++;
  if (g.invincible) g.invincible--;
  if (g.cooldown) g.cooldown--;
  const dx = g.target===null ? 1.5*(Number(g.right)-Number(g.left)) :
    Math.max(-2.4,Math.min(2.4,g.target-g.leyeX));
  g.leyeX = Math.max(10,Math.min(90,g.leyeX+dx));
  if (g.phase===0) {
    if (g.clock>=120) {
      g.phase = 2;
      g.clock = 0;
      g.nextTurn = 80;
    }
    paintMeeting(g);
    return;
  }

  if (g.clock>=g.nextTurn) {
    g.velocity = (Math.random()>.5?1:-1)*(.20+Math.random()*.30);
    g.nextTurn = g.clock+55+Math.floor(Math.random()*35);
  }
  g.kokonoX += g.velocity;
  if (g.kokonoX>=82 || g.kokonoX<=18) g.velocity *= -1;
  if (g.shoot || g.auto) mgShoot(g);
  mgSpawn(g);

  for (const b of g.bullets) b.y -= 3;
  for (const b of g.barrage) b.y += 1.22;
  const field = layoutMeetingWords(g);
  g.bullets = g.bullets.filter(b=>mgResolveWord(b,field.kokono,field,damage=>{
    g.kokonoHp = Math.max(0,g.kokonoHp-damage);
    arcadeFlash('mg-kokono','struck');
  }));
  g.barrage = g.barrage.filter(b=>mgResolveWord(b,field.leye,field,damage=>mgDamage(g,damage)));
  g.charges = g.charges.filter(c=>{
    if (--c.timer===0 && Math.abs(c.x-g.leyeX)<8) mgDamage(g,25);
    return c.timer>0;
  });
  g.washers = g.washers.filter(w=>{
    w.x += w.vx;
    w.y += w.vy;
    if (w.x<=6 || w.x>=94) w.vx *= -1;
    if (w.y<=18 || w.y>=88) w.vy *= -1;
    if (Math.abs(w.x-g.leyeX)<10 && w.y>76) {
      mgDamage(g,15);
      return false;
    }
    return --w.life>0;
  });
  g.noodles = g.noodles.filter(n=>{
    if (Math.abs(n.x-g.leyeX)<10 && g.leyeHp>0 && g.leyeHp<100) {
      g.leyeHp = Math.min(100,g.leyeHp+15);
      arcadeFlash('mg-leye','healed');
      return false;
    }
    return --n.life>0;
  });
  if (!g.kokonoHp || !g.leyeHp) return mgEndGame(!g.kokonoHp);
  if (g.phase===1 && g.kokonoHp<=100) {
    g.phase = 0;
    g.clock = 0;
    arcadeEl('mg-words').replaceChildren();
    g.bullets = [];
    g.barrage = [];
    arcadeEl('mg-scold').textContent = '我说你装乖也没用……';
  }
  paintMeeting(g);
}

function mgEndGame(win) {
  const g = mgState;
  if (!g || g.finished) return;
  g.finished = true;
  stopArcade();
  const gain = win?120:100;
  showModal(meetingResultHTML(win,gain));
  arcadeEl('modal-btn').style.display = 'none';
  if (!win) arcadeEl('mg-retry').onclick = () => {
    if (mgState===g) startKokonoMinigame(g.onFinish);
  };
  arcadeEl('mg-finish').onclick = () => {
    if (mgState!==g) return;
    mgState = null;
    arcadeEl('modal').classList.remove('mission');
    closeModal();
    g.onFinish?.(win,gain);
  };
}
