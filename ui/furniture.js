// 商店和家里复用同一个客厅。试摆只用临时列表，点击确认才修改库存。
let furnitureShop;

function openFurnitureShop(manage = false, selected = null) {
  if (state.night?.active) return;
  furnitureShop = { manage, selected };
  renderFurnitureShop();
}

function tryFurniture(id) {
  furnitureShop.selected = furnitureShop.selected === id ? null : id;
  renderFurnitureShop();
}

function orderFurniture(id, display) {
  if (!furnitureShop || id !== furnitureShop.selected) return;
  if (furnitureShop.manage && !state.homeFurniture.owned.includes(id)) return;
  const isNew = !state.homeFurniture.owned.includes(id);
  if (!setHomeFurniture(id, display)) return;
  const item = HOME_FURNITURE.find(f => f.id === id);
  furnitureShop.selected = null;
  renderStatus();
  if (document.querySelector('#page-family.active')) renderFamily();
  const receipt = item.name + (display ? '摆好了，回家点它试试。' : '收好了，随时可免费摆出。');
  if (isNew && WISH_SCENES[id]) return showWishScene(id, receipt);
  renderFurnitureShop(receipt);
}

function renderFurnitureShop(message = '') {
  const { owned, displayed } = state.homeFurniture;
  const { manage, selected } = furnitureShop;
  const list = HOME_FURNITURE.filter(f => !manage || owned.includes(f.id));
  const item = list.find(f => f.id === selected);
  const out = displayed.includes(selected);
  const buying = item && !owned.includes(selected);
  const short = buying && state.cash < item.price;
  const preview = !item ? displayed : out ? displayed.filter(id => id !== selected) : [...displayed, selected];
  const label = !item ? '请选择家具' : short ? '还差 ' + Math.ceil(item.price - state.cash) + ' 金'
    : buying ? '买下并摆出 · ' + item.price + ' 金' : out ? '收起来' : '免费摆出';
  const cards = list.map(f => {
    const status = displayed.includes(f.id) ? '已摆出' : owned.includes(f.id) ? '已收起' : f.price + ' 金';
    return `<button class="furn-choice" onclick="tryFurniture('${f.id}')" aria-pressed="${f === item}">
      ${furnitureArt(f.id)}
      <b>${f.name}</b><small>${f.description || f.action.label}</small><strong>${status}</strong>
    </button>`;
  }).join('');
  const caption = item ? (out ? '预览收起' : '试摆') + ' · ' + item.name + '　' + item.spot
    : '我家客厅　已摆出 ' + displayed.length + ' 件';
  showModal(`<section class="exchange furniture-catalog">
    <div class="exchange-title"><h3>${manage ? '布置客厅' : '街角家具店'}</h3>
      <b>${manage ? '已有 ' + owned.length + ' 件' : '现金 ' + Math.floor(state.cash) + ' 金'}</b>
    </div>
    <div class="room-sample">${livingRoomHTML([], preview, true)}</div>
    <div class="fit-caption">${caption}</div>
    <div class="fit-options styles">${cards}</div>
    <div class="fit-note" role="status">${buying ? '首次购买 · ' + wishRewardText(selected) + '<br>' : ''}${message || (selected === 'tv' ? '千樱梨、蕾叶、蓬咲凑够两人就能对战，否则看节目。' : '摆出来后家人会自己用，点家具也能互动。')}</div>
    <div class="fit-actions">
      ${buying && !short ? `<button onclick="orderFurniture('${selected}',false)">买下先收好</button>` : ''}
      <button class="fit-pay" ${!item || short ? 'disabled' : `onclick="orderFurniture('${selected}',${!out})"`}>${label}</button>
    </div>
  </section>`);
  const back = document.getElementById('modal-btn');
  back.textContent = manage ? '回到客厅' : '离开家具店';
  if (manage) back.onclick = () => {
    closeModal();
    document.getElementById('page-container')?.scrollTo(0, 0);
  };
}

function furnitureHTML(displayed) {
  return HOME_FURNITURE.filter(f => displayed.includes(f.id)).map(f =>
    `<button class="room-item item-${f.id}" onclick="useFurniture('${f.id}')"
        aria-label="${f.name}，${f.description || f.action.label}">${furnitureArt(f.id, true)}</button>`).join('');
}

// 借用茶几的活动计时。交互结束后恢复正常活动，和购买、存档及每周聊天无关。
function useFurniture(id, automatic = false) {
  const item = displayedFurniture(id);
  const note = document.getElementById('home-note');
  if (!note || !item || state.night?.active) return false;
  if (id === 'tv') {
    if (familyAtHome().some(inTvMatch)) return false;
    const players = availableGamers(automatic);
    if (players.length >= 2) {
      startTvMatch(players, note);
      return true;
    }
  }
  const lastKey = 'last_' + id;
  const guest = furnitureUser(item, note.dataset[lastKey], automatic);
  if (!guest) {
    if (!automatic && !familyAtHome().some(inTvMatch)) {
      note.textContent = item.readers ? '等蓬咲或宁月有空再看《鬼时雨》吧。'
        : familyAtHome().length ? '嘘，先让大家休息一会儿。' : '等大家回家再用吧。';
    }
    return false;
  }
  for (const c of familyAtHome()) {
    if (c === guest || c.current.sharedItem !== id) continue;
    c.current.sharedItem = null;
    c.current.moveTimer = HOME_SEATS[c.id].interval;
    refreshHomeActivity(c);
  }
  guest.current.sharedItem = id;
  guest.current.moveTimer = 7400;
  if (id === 'shelf' && !state.familyMemories.readers.includes(guest.id)) {
    state.familyMemories.readers.push(guest.id);
    refreshWishButton();
  }
  refreshHomeActivity(guest);
  note.dataset[lastKey] = guest.id;
  note.dataset.furnitureWait = 15800;
  note.dataset.lastFurniture = id;
  note.textContent = guest.name + '「' + item.lines[guest.id] + '」';
  return true;
}

function startTvMatch(players, note) {
  // 关掉原先的节目，参赛者各用一个手柄，其他人继续原有活动。
  for (const c of familyAtHome()) {
    if (players.includes(c)) {
      c.current.sharedItem = 'gaming';
      c.current.moveTimer = 5600;
    } else if (c.current.sharedItem === 'tv') {
      c.current.sharedItem = null;
      c.current.moveTimer = HOME_SEATS[c.id].interval;
    } else continue;
    refreshHomeActivity(c);
  }
  note.dataset.lastFurniture = 'tv';
  note.dataset.furnitureWait = 16200;
  note.textContent = players.map(c => c.name).join('、') + '抢到了手柄。开局！';
}

function tickTvMatch(dt) {
  const players = familyAtHome().filter(inTvMatch);
  if (!players.length) return false;
  const note = document.getElementById('home-note');
  const remaining = players[0].current.moveTimer - dt;
  const cancelled = !displayedFurniture('tv') || players.length < 2 || players.some(isExhausted);
  if (!cancelled && remaining > 0) {
    for (const c of players) c.current.moveTimer = remaining;
    return true;
  }
  if (!cancelled && players[0].current.sharedItem === 'gaming') {
    const winner = tvWinner(players);
    state.familyMemories.match = { players: players.map(c => c.id), winner: winner.id };
    refreshWishButton();
    const others = players.filter(c => c !== winner).map(c => c.name);
    for (const c of players) {
      c.current.sharedItem = c === winner ? 'victory' : 'defeat';
      c.current.moveTimer = 4000;
      refreshHomeActivity(c);
    }
    if (note) note.textContent = winner.name + '赢了！' + others.join('、') + '要求再来一局。';
  } else {
    for (const c of players) nextHomeActivity(c);
    if (cancelled && note) note.textContent = '这局先暂停，等人齐再打。';
  }
  return true;
}

function tickFurniture(dt) {
  const { displayed } = state.homeFurniture;
  if (!displayed.length) return;
  const note = document.getElementById('home-note');
  if (!note) return;
  const remaining = Number(note.dataset.furnitureWait ?? 1800) - dt;
  note.dataset.furnitureWait = remaining;
  if (remaining > 0) return;
  const index = (displayed.indexOf(note.dataset.lastFurniture) + 1) % displayed.length;
  if (!useFurniture(displayed[index], true)) {
    // 读者不在家也要继续轮到其他家具。
    note.dataset.lastFurniture = displayed[index];
    note.dataset.furnitureWait = 3000;
  }
}
