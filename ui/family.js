// 客厅只展示当前在家的人。互动是生活小动作，不动每周聊天次数和数值。
const HOME_OBJECTS = {
  tea:    { label: '倒茶', mark: '茶', note: '接过一杯热茶，吹了吹。' },
  orange: { label: '分橘子', mark: '橘', note: '剥了一只橘子。' },
  score:  { label: '翻乐谱', mark: '♫', note: '把乐谱翻到了下一页。' },
};

function familyAtHome() {
  return characters.filter(c => TASK_ZONE[c.current.task] === 'home');
}

function livingRoomHTML(members, displayed, preview = false) {
  // 坐垫属于房间。人起身、换座、外出时，垫子仍留在地毯上。
  const cushions = Object.values(HOME_SEATS).filter(seat => seat.floor).map(seat =>
    `<i class="floor-cushion" aria-hidden="true" style="left:${seat.x}%;top:${seat.y}%"></i>`).join('');
  const objects = Object.entries(HOME_OBJECTS).map(([id, item]) => `
    <button class="tea-item ${id}" type="button" onclick="shareAtHome('${id}')"
            aria-label="${item.label}" title="${item.label}" ${members.length ? '' : 'disabled'}>
      <i aria-hidden="true"></i><span>${item.label}</span>
    </button>`).join('');
  return `<div class="living-room" ${preview ? 'inert aria-hidden="true"' : ''}>
      <div class="room-stage">
        <div class="living-rug"></div>
        ${cushions}
        <div class="living-calendar">第 ${state.week} 周</div>
        ${furnitureHTML(displayed)}
        <div ${preview ? '' : 'id="scene-home-chars"'}>${members.map(homeMemberHTML).join('')}</div>
        <div class="tea-table">${objects}</div>
        ${members.length || preview ? '' : '<div class="scene-empty">大家都在外面忙……</div>'}
      </div>
      </div>`;
}

function renderFamily() {
  if (state.night?.active) return renderNightFamily();
  const members = familyAtHome();
  const { owned, displayed } = state.homeFurniture;
  const tip = displayed.length ? '点家具让家人用一用，也可以点茶几分享东西。' : '点茶几上的东西和大家互动，点小人查看状态。';
  document.getElementById('page-family').innerHTML = `
    <div class="living-heading">
      <b>家里蹲观察日记</b>
      <button onclick="openSchedule()">排班系统</button>
    </div>
    <div id="scene-home">
      ${livingRoomHTML(members, displayed)}
      <div id="home-note">${members.length ? tip : '茶还温着，等大家回来。'}</div>
    </div>
    <div class="family-actions">
      <button id="family-wishes" onclick="openWishBook()">${wishButtonHTML()}</button>
      ${owned.length ? `<button class="manage-furniture" onclick="openFurnitureShop(true)">布置客厅　${displayed.length}/${owned.length}</button>` : ''}
    </div>
    <h3 class="family-list-title">家庭成员状态</h3>
    <div class="family-status-list">${characters.map(renderStatusCard).join('')}</div>
  `;
}

// 道具只画物件，手沿用立绘。显示屏逐位输入基础水电费，和实际扣款无关。
function calculatorHTML() {
  const digits = String(CONFIG.utility);
  const display = [...digits].map((digit, i) =>
    `<text x="${60 - 12 * (digits.length - 1 - i)}" y="26" style="--digit:${i}">${digit}</text>`).join('');
  return `<svg viewBox="0 0 74 88" stroke="#372935" stroke-width="3" stroke-linejoin="round">
    <rect x="3" y="5" width="68" height="81" rx="8" fill="#4e5661"/>
    <rect x="3" y="2" width="68" height="79" rx="8" fill="#e8dfc4"/>
    <rect x="10" y="9" width="54" height="22" rx="2" fill="#b2cf9b"/>
    <g class="bill-digits" font-size="19" font-weight="900" font-family="monospace"
       text-anchor="end" stroke="none" fill="#203935">${display}</g>
    <g class="bill-keys" fill="#47414b" stroke="none">
      ${Array.from({length: 9}, (_, i) =>
        `<rect x="${10 + 14 * (i % 3)}" y="${37 + 14 * Math.floor(i / 3)}" width="11" height="10" rx="2"/>`).join('')}
      <rect x="52" y="37" width="12" height="10" rx="2" fill="#f59028"/>
      <rect x="52" y="51" width="12" height="24" rx="2" fill="#df412b"/>
    </g>
    <path d="M54 60h8m-8 6h8" stroke="#fff7cd"/>
  </svg>`;
}

// 镜头在读者对面。书页和笔在里侧，外侧的两片封面始终挡在前面。
function homePropHTML(task) {
  if (FURNITURE_PROPS[task.id]) return FURNITURE_PROPS[task.id];
  if (task.id === 'calculator') return calculatorHTML();
  if (task.id === 'banner') return `
    <svg viewBox="0 0 160 58" stroke="#50282d" stroke-width="3" stroke-linejoin="round">
      <path fill="#ae2225" d="M17 7L2 2l5 19-5 18 18-2m123-30 15-5-5 19 5 18-18-2"/>
      <path fill="#e8322c" d="M14 4Q80 13 146 4v44Q80 58 14 48Z"/>
      <path fill="none" stroke="#ffcb55" stroke-width="2" d="M21 11q59 7 118 0M21 42q59 8 118 0"/>
      <text x="80" y="37" text-anchor="middle" font-size="22" font-weight="900" font-family="SimHei, sans-serif" fill="#ffed83" stroke="none">${task.mark}</text>
    </svg>`;
  if (task.id !== 'book' && task.id !== 'write') return task.mark;
  const writing = task.id === 'write';
  return `<svg viewBox="0 0 120 85" stroke="#503236" stroke-width="3.5" stroke-linejoin="round">
    <path d="M14 23q27-6 46 8 19-14 46-8v38H14z" fill="#fff9da"/>
    ${writing ? `<g class="pencil">
      <path d="M16 4l9-3 12 33-2 10-8-6Z" fill="#ffbb41"/>
      <path d="M18 10l9-3" stroke="#e05650" stroke-width="7"/>
    </g>` : `<path class="inner-leaf" fill="#fffbe3" stroke="#a2784d" stroke-width="2" d="M60 35Q44 19 16 22L20 61 60 75Z"/>`}
    <path d="M9 27q27-3 51 10 24-13 51-10l-5 43q-22-1-46 10-24-11-46-10Z" fill="var(--cover)"/>
    <path d="M60 37v42" stroke="#4d3038" stroke-width="5"/>
    <path d="M64 40l43-7-2 21-41 7Z" fill="#fff3ca" stroke-width="1.5"/>
    <text x="85" y="52" font-size="${task.mark.length > 2 ? 13 : 15}" font-weight="900" text-anchor="middle" transform="rotate(-9 85 48)" stroke="none" fill="#442b30">${task.mark}</text>
  </svg>`;
}

function homeMemberHTML(c) {
  const seat = HOME_SEATS[c.id];
  const task = homeActivity(c);
  return `<button class="at-home ${seat.floor ? 'on-rug' : ''}" data-char-id="${c.id}"
      style="--seat-x:${seat.x}%;--seat-y:${seat.y}%" onclick="showCharStatus('${c.id}')"
      aria-label="查看${c.name}的状态" data-activity="${task.id}" data-using="${task.furniture || ''}">
    <img src="${homeSprite(c, task)}" alt="">
    ${tiredMark(c)}
    <i class="held-object" aria-hidden="true">${homePropHTML(task)}</i>
    <span class="life-bubble">${task.label}</span>
  </button>`;
}

function homeSprite(c, task) {
  if (task.furniture === 'shelf') return 'assets/sprites/' + c.id + '_mafia.png';
  const suffix = isExhausted(c) ? '_exhausted' : task.id === 'nap' ? '_sleep' : isTired(c) ? '_tired' : '';
  return 'assets/sprites/' + c.id + suffix + '.png';
}

function homeActivity(c) {
  if (isExhausted(c)) return { id: 'down', label: '见加拿大老师中', mark: '' };
  const key = c.current.sharedItem;
  if (inTvMatch(c)) return { id: key, label: TV_PHASES[key], furniture: 'tv' };
  if (key && HOME_OBJECTS[key]) return { id: key, ...HOME_OBJECTS[key] };
  const item = displayedFurniture(key);
  if (item) return { ...item.action, label: item.readers?.[c.id] || item.action.label, furniture: item.id };
  return HOME_SEATS[c.id].activities[c.current.activityIndex ?? 0];
}

function refreshHomeActivity(c) {
  const node = document.querySelector('#scene-home-chars [data-char-id="' + c.id + '"]');
  if (!node) return;
  const task = homeActivity(c);
  node.dataset.activity = task.id;
  node.dataset.using = task.furniture || '';
  const img = node.querySelector('img');
  const src = homeSprite(c, task);
  if (img.getAttribute('src') !== src) img.src = src;
  node.querySelector('.held-object').innerHTML = homePropHTML(task);
  node.querySelector('.life-bubble').textContent = task.label;
}

function shareAtHome(itemId) {
  const item = HOME_OBJECTS[itemId];
  const note = document.getElementById('home-note');
  if (!note || !item || state.night?.active) return;
  note.dataset.furnitureWait = 9000;
  const active = familyAtHome().filter(c => !isExhausted(c) && !inTvMatch(c));
  if (!active.length) {
    note.textContent = familyAtHome().some(inTvMatch) ? '等这局打完再分吧！' : '大家都累坏了，先让她们睡一会儿吧。';
    return;
  }

  // 轮流接过小物件。睡着的成员先让其他人接，独自在家时可以被叫醒。
  const awake = active.filter(c => homeActivity(c).id !== 'nap');
  const group = awake.length ? awake : active;
  const last = group.findIndex(c => c.id === note.dataset.last);
  const guest = group[(last + 1) % group.length];
  note.dataset.last = guest.id;
  guest.current.sharedItem = itemId;
  guest.current.moveTimer = 6500;
  refreshHomeActivity(guest);
  note.textContent = guest.name + item.note;
  if (itemId === 'orange' && group.length > 1) {
    const next = group[(last + 2) % group.length];
    next.current.sharedItem = 'orange';
    next.current.moveTimer = 6500;
    refreshHomeActivity(next);
    note.textContent = guest.name + '把橘子分了一半给' + next.name + '。';
  }
}

function nextHomeActivity(c) {
  const seat = HOME_SEATS[c.id];
  c.current.sharedItem = null;
  c.current.activityIndex = ((c.current.activityIndex ?? 0) + 1) % seat.activities.length;
  c.current.moveTimer = seat.interval;
  refreshHomeActivity(c);
}

function tickHomeChars(dt) {
  if (state.night?.active) return;
  for (const c of familyAtHome()) {
    if (isExhausted(c) || inTvMatch(c)) continue;
    c.current.moveTimer -= dt;
    if (c.current.moveTimer > 0) continue;
    nextHomeActivity(c);
  }
  if (!tickTvMatch(dt) && dt !== Infinity) tickFurniture(dt);
}

function renderStatusCard(c) {
  const exhausted = isExhausted(c);
  const tired = isTired(c);
  const energyPct = (c.current.energy / c.traits.energyMax) * 100;

  const skillsText = c.skills.length > 0
    ? c.skills.map(id => {
        const r = RECIPES.find(x => x.id === id);
        return r ? r.name : id;
      }).join('、')
    : '（暂时不会做菜）';

  const talentText = (typeof TALENT !== 'undefined' && TALENT[c.id]) ? TALENT[c.id] : '—';

  let workTag = '';
  if (c.current.task === 'work') {
    const shop = getWorkShop(c.current.workShop);
    workTag = `<span class="status-tag working">打工中${shop ? ' · ' + shop.name : ''}</span>`;
  } else if (c.current.task === 'rest') {
    workTag = `<span class="status-tag resting">休息中</span>`;
  } else {
    const task = TASKS.find(t => t.id === c.current.task);
    if (task) workTag = `<span class="status-tag working">${task.name}</span>`;
  }

  const talkTag = c.current.talkedThisWeek
    ? '<span class="status-tag talked">已聊过</span>'
    : '';

  const tiredTag = tired ? '<span class="tired-tag">疲惫</span>' : '';

  let cls = 'status-card';
  if (exhausted) cls += ' exhausted';
  else if (tired) cls += ' tired';

  return `
    <div class="${cls}" onclick="showCharStatus('${c.id}')">
      <div class="status-avatar">
        ${avatarHTML(c.id, 'chars', 52)}
      </div>
      <div class="status-info">
        <div class="status-name">
          <b>${c.name}</b>
          ${workTag}
          ${talkTag}
          ${tiredTag}
        </div>

        <div class="status-energy">
          <div class="status-energy-bar">
            <div class="status-energy-fill" style="width:${energyPct}%"></div>
          </div>
          <span class="status-energy-text">${Math.round(c.current.energy)}/${c.traits.energyMax}</span>
        </div>

        <div class="status-line"><b>会做：</b>${skillsText}</div>
        <div class="status-line"><b>擅长：</b>${talentText}</div>
      </div>

      ${exhausted ? '<div class="status-overlay">见加拿大老师中</div>' : ''}
    </div>
  `;
}
