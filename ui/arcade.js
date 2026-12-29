function arcadeText(id, value) {
  const el = arcadeEl(id);
  if (el.textContent !== String(value)) el.textContent = value;
}

function arcadeHeading(title,subtitle,pauseButtons='') {
  return `<header class="arcade-title"><h2>${title}</h2><b id="arcade-stage">${subtitle}</b>
    <button id="arcade-pause">暂停</button></header>
    <div id="arcade-cover" hidden><strong>暂停中</strong><button id="arcade-resume">继续游戏</button>${pauseButtons}</div>`;
}

function crewImage(id) {
  return '<img draggable="false" alt="" src="assets/sprites/'+id+'_mafia.png">';
}

function meetingHTML() {
  return `<section class="arcade meeting">
    ${arcadeHeading('教父的家训','家庭会议')}
    <div class="mg-hud"><b>心玖 · 怒气</b><meter id="mg-kokono-hp" max="200" value="200"></meter><strong id="mg-angry"></strong></div>
    <div class="mg-say" id="mg-scold">到底为什么会变成这样？杯面中毒了？！</div>
    <div id="mg-arena">
      <div id="mg-field">
        <div id="mg-kokono">${crewImage('kokono')}</div>
        <div id="mg-leye">${crewImage('leye')}</div>
        <div id="mg-entities"></div>
        <div id="mg-words"></div>
      </div>
      <div id="mg-toast" hidden>心玖认真了！<small>躲开红色光柱和洗衣机，接杯面回精力。</small></div>
      <div id="mg-intro">
        <b>家庭会议，开始！</b>
        <div>拖动蕾叶，对准心玖自动回嘴。<br>趁精力还在，把心玖的怒气降到 0。</div>
        <div>躲红字和光柱。长句打得宽，短句更疼。<br><img src="assets/ui/wash.png" alt=""> 躲洗衣机　<img src="assets/ui/noodle.png" alt=""> 杯面 +15</div>
        <button id="mg-start" class="arcade-go">听我解释！</button>
      </div>
    </div>
    <div class="mg-say" id="mg-reply">呜，心玖~</div>
    <div class="mg-hud"><b>蕾叶 · 精力</b><meter id="mg-leye-hp" max="100" value="100"></meter><strong id="mg-energy"></strong></div>
    <div class="mg-pad"><button id="mg-btn-left" aria-label="向左">◀</button><button id="mg-btn-right" aria-label="向右">▶</button>
      <button id="mg-btn-shoot">按住反驳</button></div>
    <div class="mg-switch"><small>← → 移动　空格反驳</small><button id="mg-auto">自动反驳　开</button></div>
  </section>`;
}

function placeMeetingActors(g) {
  arcadeEl('mg-leye').style.left = g.leyeX+'%';
  arcadeEl('mg-kokono').style.left = g.kokonoX+'%';
}

// 先统一排版，再取得边框的实际位置。贴边时 CSS 会把整句话移回场内。
function layoutMeetingWords(g) {
  placeMeetingActors(g);
  const host = arcadeEl('mg-words');
  const place = (b,type) => {
    if (!b.node) {
      b.node = document.createElement('div');
      b.node.className = type;
      b.node.textContent = b.text;
      host.appendChild(b.node);
    }
    b.node.style.setProperty('--word-x',b.x+'cqw');
    b.node.style.top = b.y+'%';
  };
  for (const b of g.bullets) place(b,'answer');
  for (const b of g.barrage) place(b,'scolding');
  const {top,bottom} = host.getBoundingClientRect();
  const fontSize = parseFloat(getComputedStyle(host).fontSize);
  function measure(b,counter) {
    b.box = b.node.getBoundingClientRect();
    b.damage = mgWordDamage(b.box.width/fontSize,counter);
  }
  for (const b of g.bullets) measure(b,true);
  for (const b of g.barrage) measure(b,false);

  // 512 方图显示在等比缩放的容器中。去掉两张立绘各自的透明边缘。
  function actorBox(id,width,height) {
    const rect = arcadeEl(id).getBoundingClientRect();
    const side = Math.min(rect.width,rect.height);
    const x = rect.left+rect.width/2, y = rect.top+rect.height/2;
    return {left:x-side*width/2,right:x+side*width/2,top:y-side*height/2,bottom:y+side*height/2};
  }
  return {top,bottom,kokono:actorBox('mg-kokono',.66,.83),leye:actorBox('mg-leye',.71,.78)};
}

function paintMeeting(g) {
  placeMeetingActors(g);
  arcadeEl('mg-kokono-hp').value = g.kokonoHp;
  arcadeEl('mg-leye-hp').value = g.leyeHp;
  arcadeText('mg-angry',g.kokonoHp);
  arcadeText('mg-energy',g.leyeHp);
  arcadeEl('mg-toast').hidden = g.phase!==0;
  arcadeText('arcade-stage',g.phase===2?'二阶段 · 暴走':'家庭会议');
  const host = arcadeEl('mg-entities');
  const items = [...g.charges,...g.washers,...g.noodles];
  while (host.children.length>items.length) host.lastElementChild.remove();
  items.forEach((item,i)=>{
    let node = host.children[i];
    if (!node) {
      node = document.createElement('div');
      host.appendChild(node);
    }
    const type = item.timer ? (item.timer<=15?'beam hot':'beam') :
      item.vx?'washer':'noodle';
    if (node.className!==type) {
      node.className = type;
      node.textContent = item.timer?'快躲':'';
    }
    node.style.left = item.x+'%';
    node.style.top = (item.y || 0)+'%';
  });
}

function meetingResultHTML(win,gain) {
  return `<section class="arcade meeting arcade-result">
    <div>${crewImage('kokono')}${crewImage('leye')}</div>
    <h2>${win?'教父的胜利':'狼狈通关'}</h2>
    <p>${win?'“Family，胜利！”<br>真的是拿你没办法……':'虽然被骂得狗血淋头，但心玖最后还是叹了口气…算是过关了？'}</p>
    <strong>黑道声望 +${gain}</strong>
    ${win?'':'<button id="mg-retry" class="arcade-go">重新挑战</button>'}
    <button id="mg-finish" class="arcade-go">结束家庭会议</button>
  </section>`;
}
