// 家庭页只更新愿望按钮，不打断正在进行的浇水、看书和对局。
function wishButtonHTML() {
  const { done, total, unread } = wishProgress();
  return `家庭愿望　${done}/${total}${unread ? `<strong>${unread} 段新剧情</strong>` : ''}`;
}

function refreshWishButton() {
  const button = document.getElementById('family-wishes');
  if (button) button.innerHTML = wishButtonHTML();
}

function wishRewardText(id) {
  const names = wishMembers(id).map(c => c.name.slice(2));
  return names.length ? names.join('、') + (names.length > 1 ? ' 各加 ' : ' 增加 ') + WISH_AFFINITY + ' 点好感' : '';
}

function openWishBook() {
  if (state.night?.active) return;
  const { done, total } = wishProgress();
  const { owned, displayed } = state.homeFurniture;
  const rows = HOME_FURNITURE.map(item => {
    const got = owned.includes(item.id);
    const lines = wishMembers(item.id).map(c => `
      <div class="wish-quote"><b>${c.name.slice(2)}</b>${wishLine(c)}</div>`).join('');
    const scenes = Object.entries(WISH_SCENES).filter(([, s]) => s.item === item.id).map(([key, scene]) => {
      if (!wishSceneUnlocked(key)) return `<small>下一段 · ${scene.hint}</small>`;
      const viewed = state.familyMemories.seen.includes(key);
      return `<button class="wish-replay" onclick="showWishScene('${key}')">${viewed ? '重看' : '新剧情'} · ${scene.title}</button>`;
    }).join('');
    const tag = got ? (displayed.includes(item.id) ? '已摆出' : '已收好') : item.price + ' 金';
    return `<section class="wish-entry">
      <div class="wish-entry-head">${furnitureArt(item.id)}<b>${item.name}</b><small>${tag}</small></div>
      ${lines}
      <div class="wish-links">${got ? scenes : `<button onclick="openFurnitureShop(false,'${item.id}')">去试摆</button>`}</div>
    </section>`;
  }).join('');
  showModal(`<div class="wish-paper">
    <div class="wish-head"><h3>家庭愿望单</h3><b>已满足 ${done} / ${total}</b></div>
    <small>首次买下，每位许愿人好感 +${WISH_AFFINITY}。收好也算。</small>
    ${rows}
  </div>`);
  document.getElementById('modal-text').scrollTop = 0;
  document.getElementById('modal-btn').textContent = '回到客厅';
}

// 购买时直接读到小剧场。后续剧情在愿望单里点开，避免自动活动弹窗打断操作。
function showWishScene(key, receipt = '') {
  if (state.night?.active || !wishSceneUnlocked(key)) return;
  const scene = WISH_SCENES[key];
  const seen = state.familyMemories.seen;
  if (!seen.includes(key)) seen.push(key);
  refreshWishButton();
  const item = HOME_FURNITURE.find(f => f.id === scene.item);
  const lines = scene.lines.map(line => {
    if (!line.who) return `<div class="wish-caption">${line.text}</div>`;
    const c = characters.find(c => c.id === line.who);
    return `<div class="wish-dialogue">
      <img src="assets/sprites/${c.id}.png" alt="">
      <div><b>${c.name.slice(2)}</b>${line.say}</div>
    </div>`;
  }).join('');
  showModal(`<div class="wish-paper">
    <div class="wish-head"><h3>${scene.title}</h3><b>家庭小剧场</b></div>
    <div class="wish-prop">${furnitureArt(item.id)}${item.name}</div>
    ${lines}
    ${receipt ? `<div class="wish-reward">愿望达成　${wishRewardText(item.id)}</div>` : ''}
  </div>`);
  document.getElementById('modal-text').scrollTop = 0;
  const back = document.getElementById('modal-btn');
  back.textContent = receipt ? '继续逛家具店' : '回到愿望单';
  back.onclick = receipt ? () => renderFurnitureShop(receipt) : openWishBook;
}
