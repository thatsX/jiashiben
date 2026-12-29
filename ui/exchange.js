// 试搭只存在于这次弹窗中，关掉或重新进店都不改存档。
let fitting;

function openEquipExchange(tab = 'equipment') {
  fitting = { tab, selection: { ...state.dinerFit.equipped }, machine: null };
  renderExchange();
}

function fitTab(tab) {
  fitting.tab = tab;
  fitting.machine = null;
  fitting.decor = null;
  renderExchange();
}

function tryStyle(id) {
  fitting.selection[fitting.tab] = id;
  renderExchange();
}

function tryMachine(id) {
  fitting.machine = id;
  renderExchange();
}

function checkoutFit() {
  if (!applyDinerFit(fitting.selection)) return;
  renderStatus();
  renderExchange('已换好，回餐厅就能看到。');
}

function buyUpgrade(id) {
  if (!upgradeEquipment(id)) return;
  renderStatus();
  if (!fitting) return openEquipExchange();
  fitting.machine = null;
  renderExchange('升级完成，设备已经装上。');
}

function exchangePreview(machine, displayed = state.dinerFit.displayed) {
  const levels = { ...state.stationUpgrades };
  if (machine) levels[machine.station]++;
  const fit = STYLE_SLOTS.includes(fitting.tab) ? fitting.selection : state.dinerFit.equipped;
  const stations = Object.entries(STATION_SPOTS).map(([id, spot]) => `
    <div class="station ${id}" data-level="${levels[id]}" style="left:${spot.x}%">
      ${equipmentHTML(id, levels[id])}
      ${counterDecorHTML(id, displayed)}
    </div>`).join('');
  return `<div class="fit-room" aria-hidden="true">
    ${dinerSceneryHTML(false, false, fit, displayed)}
    <div class="layer-stations-front">${stations}</div>
  </div>`;
}

function machineChoices() {
  return STATION_UPGRADES.map(up => {
    const level = state.stationUpgrades[up.station];
    const max = level >= up.maxLv;
    const current = getStationCapacity(up.station);
    const next = getStationCapacity(up.station, level + 1);
    const capacity = current ? `承载 ${current}${max ? '' : ' → ' + next}` : '待排班';
    return `<button class="machine-choice" aria-pressed="${fitting.machine === up.id}"
        onclick="tryMachine('${up.id}')" ${max ? 'disabled' : ''}>
      <span class="machine-icon">${equipmentHTML(up.station, max ? level : level + 1)}</span>
      <span><b>${up.name}　Lv.${level}/${up.maxLv}</b>
        <small>${capacity} · ${max ? '已满级' : up.desc}</small></span>
      <strong>${max ? '满级' : up.price + ' 金'}</strong>
    </button>`;
  }).join('');
}

function styleChoices() {
  const slot = fitting.tab;
  return DINER_STYLES[slot].items.map(item => {
    const using = state.dinerFit.equipped[slot] === item.id;
    const owned = state.dinerFit.owned.includes(item.id);
    return `<button class="style-choice" data-style="${item.id}" aria-pressed="${fitting.selection[slot] === item.id}"
        onclick="tryStyle('${item.id}')">
      <b>${item.name}</b><small>${fitBonusText(item) || '原装款'}</small>
      <strong>${using ? '使用中' : owned ? '已拥有' : item.price + ' 金'}</strong>
    </button>`;
  }).join('');
}

function tryDecor(id) {
  fitting.decor = fitting.decor === id ? null : id;
  renderExchange();
}

function checkoutDecor(id, display) {
  if (fitting.tab !== 'decor' || id !== fitting.decor || !setDinerDecor(id, display)) return;
  fitting.decor = null;
  renderStatus();
  const item = DINER_DECOR.find(d => d.id === id);
  renderExchange(item.name + (display ? '已摆出，加成生效。' : '已收好，随时可免费摆出。'));
}

// 装饰按件结账，不会连同其他分类未确认的试搭一起买下。
function decorPanel(message) {
  const { owned, displayed } = state.dinerFit;
  const item = DINER_DECOR.find(d => d.id === fitting.decor);
  const out = item && displayed.includes(item.id);
  const buying = item && !owned.includes(item.id);
  const preview = !item ? displayed : out
    ? displayed.filter(key => key !== item.id) : [...displayed, item.id];
  const bonus = fitBonusText(fitBonus(state.dinerFit.equipped, preview)) || '无';
  const caption = !item ? '当前加成' : out ? '收起后' : '摆出后';
  const cards = DINER_DECOR.map(d => {
    const status = displayed.includes(d.id) ? '已摆出' : owned.includes(d.id) ? '已收起' : d.price + ' 金';
    return `<button class="decor-choice" aria-pressed="${d === item}" onclick="tryDecor('${d.id}')">
      <span class="decor-icon">${decorArt(d.id)}</span>
      <b>${d.name}</b><strong>${status}</strong><small>${fitBonusText(d)}</small>
    </button>`;
  }).join('');
  const short = buying && state.cash < item.price;
  const action = !item ? '请选择装饰' : short ? '还差 ' + Math.ceil(item.price - state.cash) + ' 金'
    : buying ? '买下并摆出 · ' + item.price + ' 金' : out ? '收起来' : '免费摆出';
  return `${exchangePreview(null, preview)}
    <div class="fit-caption">${caption} · ${bonus}</div>
    <div class="fit-options styles">${cards}</div>
    <div class="fit-note" role="status">${message || item?.note || '点击试摆或预览收起。装饰单独结账，摆出才生效。'}</div>
    <div class="fit-actions">
      ${buying && !short ? `<button onclick="checkoutDecor('${item.id}', false)">买下先收好</button>` : ''}
      <button class="fit-pay" ${!item || short ? 'disabled' : `onclick="checkoutDecor('${item.id}', ${!out})"`}>${action}</button>
    </div>`;
}

function renderExchange(message = '') {
  const { changes } = quoteFit(fitting.selection);
  const choices = [['equipment', '设备'], ...STYLE_SLOTS.map(slot => [slot, DINER_STYLES[slot].label]), ['decor', '装饰']];
  const tabs = choices.map(([key, name]) => `
    <button aria-pressed="${fitting.tab === key}" onclick="fitTab('${key}')">${name}${changes.some(c => c.slot === key) ? ' •' : ''}</button>`).join('');
  showModal(`<section class="exchange">
    <div class="exchange-title"><h3>设备交易所</h3><b>现金 ${Math.floor(state.cash)} 金</b></div>
    <div class="exchange-tabs">${tabs}</div>
    ${fitting.tab === 'decor' ? decorPanel(message) : renovationPanel(message)}
  </section>`);
  document.getElementById('modal-btn').textContent = '离开交易所';
}

function renovationPanel(message) {
  const equipment = fitting.tab === 'equipment';
  const machine = STATION_UPGRADES.find(up => up.id === fitting.machine);
  const { cost, changes } = quoteFit(fitting.selection);
  const total = equipment ? machine?.price || 0 : cost;
  const short = total > 0 && state.cash < total;
  const maxed = STATION_UPGRADES.every(up => state.stationUpgrades[up.station] >= up.maxLv);
  const label = equipment
    ? (machine ? '升级 · ' + total + ' 金' : maxed ? '全部设备已满级' : '请选择设备')
    : !changes.length ? '正在使用' : cost ? '购买并换上 · ' + cost + ' 金' : '免费换上';
  const selected = machine && EQUIPMENT_LOOKS[machine.station][state.stationUpgrades[machine.station]+1];
  const summary = equipment
    ? machine ? '升级预览 · ' + selected : maxed ? '店内设备实景' : '点击设备预览下一级外观'
    : '搭配加成 · ' + (fitBonusText(fitBonus(fitting.selection)) || '无');
  const note = equipment ? '每级增加基础承载力的 30%，最高三级。'
    : changes.length ? '待换 · ' + changes.map(c => c.item.name).join('、')
    : '可跨分类试搭，整店更换，已购款免费切换。';
  return `${exchangePreview(machine)}
    <div class="fit-caption">${summary}</div>
    <div class="fit-options ${equipment ? 'machines' : 'styles'}">${equipment ? machineChoices() : styleChoices()}</div>
    <div class="fit-note" role="status">${message || note}</div>
    <div class="fit-actions">
      ${equipment || !changes.length ? '' : '<button onclick="openEquipExchange(fitting.tab)">还原试搭</button>'}
      <button class="fit-pay" onclick="${equipment ? `buyUpgrade('${machine?.id || ''}')` : 'checkoutFit()'}"
        ${short || (equipment ? !machine : !changes.length) ? 'disabled' : ''}>
        ${short ? `共 ${total} 金 · 还差 ${Math.ceil(total - state.cash)} 金` : label}
      </button>
    </div>`;
}
