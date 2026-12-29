// 物品 ID 写入存档，每类第一款是免费原装款。加成为整数百分数，只计算已摆出的款式。
const DINER_STYLES = {
  room: { label: '店面', items: [
    { id: 'original', name: '街坊小馆', price: 0 },
    { id: 'wood', name: '巷口木食堂', price: 4800, traffic: 3 },
    { id: 'soda', name: '海盐汽水铺', price: 12800, traffic: 5 },
    { id: 'palace', name: '金碧大酒楼', price: 36000, traffic: 8 },
  ] },
  table: { label: '桌子', items: [
    { id: 'folding', name: '折叠方桌', price: 0 },
    { id: 'pine', name: '松木圆桌', price: 2600, priceUp: 2 },
    { id: 'gingham', name: '红格布餐桌', price: 7600, priceUp: 4 },
    { id: 'jade', name: '白玉转盘桌', price: 22000, priceUp: 6 },
  ] },
  chair: { label: '椅子', items: [
    { id: 'plastic', name: '红塑料凳', price: 0 },
    { id: 'spindle', name: '曲木靠背椅', price: 1800, traffic: 1 },
    { id: 'mint', name: '薄荷皮椅', price: 5800, traffic: 2 },
    { id: 'velvet', name: '金边绒面椅', price: 16000, traffic: 4 },
  ] },
};
const STYLE_SLOTS = Object.keys(DINER_STYLES);

// 装饰不占用整套装修的槽位，每件只买一次。收起后保留在 owned 里。
const DINER_DECOR = [
  { id: 'landscape', name: '山水挂画', price: 1800, priceUp: 2, note: '换下挂钟。看山看水，忘记时间。' },
  { id: 'aquarium', name: '金鱼缸', price: 6800, relief: 20, note: '等位看鱼。超载扣款打八折，鱼不在菜单上。' },
  { id: 'luckyCat', name: '招财猫', price: 3600, traffic: 3, note: '前台新同事。早晚班都上，不领工资。' },
  { id: 'fairyLights', name: '开业彩灯', price: 2600, traffic: 1, priceUp: 1, note: '天天都像第一天开业。' },
];

function restoreDinerFit(saved) {
  const owned = [];
  const equipped = {};
  for (const slot of STYLE_SLOTS) {
    const { items } = DINER_STYLES[slot];
    const available = items.filter(item => !item.price ||
      (Array.isArray(saved?.owned) && saved.owned.includes(item.id)));
    owned.push(...available.map(item => item.id));
    equipped[slot] = available.find(item => item.id === saved?.equipped?.[slot])?.id || items[0].id;
  }
  const decor = restoreDisplayItems(DINER_DECOR, saved);
  return { owned: owned.concat(decor.owned), equipped, displayed: decor.displayed };
}

function setDinerDecor(id, display) {
  return setDisplayItem(state.dinerFit, DINER_DECOR, id, display);
}

// 家具和餐厅装饰分开存放，共用同一套读档、购买和摆放规则。
function restoreDisplayItems(catalog, saved) {
  const owned = catalog.map(item => item.id).filter(id => Array.isArray(saved?.owned) && saved.owned.includes(id));
  const displayed = owned.filter(id => Array.isArray(saved?.displayed) && saved.displayed.includes(id));
  return { owned, displayed };
}

function setDisplayItem(fit, catalog, id, display) {
  const item = catalog.find(d => d.id === id);
  if (!item || state.night?.active || typeof display !== 'boolean') return false;
  if (!fit.owned.includes(id)) {
    if (state.cash < item.price) return false;
    state.cash -= item.price;
    fit.owned.push(id);
  } else if (fit.displayed.includes(id) === display) return false;
  fit.displayed = fit.displayed.filter(key => key !== id);
  if (display) fit.displayed.push(id);
  return true;
}

function styleItem(slot, id) {
  return DINER_STYLES[slot]?.items.find(item => item.id === id);
}

function fitBonus(selection = state.dinerFit.equipped, displayed = state.dinerFit.displayed) {
  const result = { traffic: 0, priceUp: 0, relief: 0 };
  const items = STYLE_SLOTS.map(slot => styleItem(slot, selection[slot]));
  for (const item of items.concat(DINER_DECOR.filter(d => displayed.includes(d.id)))) {
    result.traffic += item.traffic || 0;
    result.priceUp += item.priceUp || 0;
    result.relief += item.relief || 0;
  }
  return result;
}

function fitBonusText(bonus) {
  if (!bonus) return '';
  return [
    bonus.traffic ? '客流 +' + Number(bonus.traffic) + '%' : '',
    bonus.priceUp ? '客单价 +' + Number(bonus.priceUp) + '%' : '',
    bonus.relief ? '超载损失 -' + Number(bonus.relief) + '%' : '',
  ].filter(Boolean).join(' · ');
}

// 预览、下单用同一张报价单。更换已经买过的项目不收费。
function quoteFit(selection) {
  const changes = [];
  let cost = 0;
  for (const slot of STYLE_SLOTS) {
    const item = styleItem(slot, selection?.[slot]);
    if (!item) return null;
    if (state.dinerFit.equipped[slot] === item.id) continue;
    const price = state.dinerFit.owned.includes(item.id) ? 0 : item.price;
    changes.push({ slot, item, price });
    cost += price;
  }
  return { changes, cost };
}

function applyDinerFit(selection) {
  const order = quoteFit(selection);
  if (!order?.changes.length || (order.cost && state.cash < order.cost) || state.night?.active) return false;
  state.cash -= order.cost;
  for (const { slot, item, price } of order.changes) {
    if (price) state.dinerFit.owned.push(item.id);
    state.dinerFit.equipped[slot] = item.id;
  }
  return true;
}

function upgradeEquipment(id) {
  const up = STATION_UPGRADES.find(item => item.id === id);
  if (!up || state.night?.active || state.cash < up.price || state.stationUpgrades[up.station] >= up.maxLv) return false;
  state.cash -= up.price;
  state.stationUpgrades[up.station]++;
  return true;
}
