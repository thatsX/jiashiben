/* ============================================================
   systems/business.js —— 经营计算
   ============================================================ */

function combineRestaurantBonus(mults) {
  if (!mults || mults.length === 0) return 1;
  let sum = 0;
  mults.forEach(m => { sum += (m - 1); });
  return Math.max(0, 1 + sum);
}

function getWorkShop(shopId) {
  return SHOPS.find(shop => shop.id === shopId) || MAFIA_SHOPS.find(shop => shop.id === shopId);
}

function getRestaurantReadiness() {
  const staffed = new Set(characters.filter(c => !isExhausted(c)).map(c => c.current.task));
  const missingStations = ['kitchen', 'wash', 'front']
    .filter(task => !staffed.has(task))
    .map(task => TASKS.find(item => item.id === task).name);
  const hasMenu = state.menu.length > 0;

  return { isOpen: missingStations.length === 0 && hasMenu, missingStations, hasMenu };
}

function forecastPurchasing() {
  const buyers = characters.filter(c => c.current.task === 'buy' && !isExhausted(c));
  const weeks = buyers.length > 0 ? 0 : state.purchaseWeeks + 1;
  const lastBonus = buyers.length > 0
    ? Math.min(...buyers.map(c => getEffectivePositionBonus(c, 'buy')))
    : state.lastPurchaseMul;
  const costMultiplier = 1 + (weeks >= CONFIG.purchaseGraceWeeks ? CONFIG.purchasePenalty : lastBonus);
  return { weeks, lastBonus, costMultiplier };
}

// ============================================================
//   岗位承载力
// ============================================================
function getStationCapacity(stationId, upgradeLv = state.stationUpgrades[stationId] || 0) {
  const chars = characters.filter(c =>
    c.current.task === stationId && !isExhausted(c)
  );

  if (chars.length === 0) return 0;

  const base = STATION_CAPACITY[stationId] || 300;
  let total = 0;
  chars.forEach(c => {
    total += base * getEffectivePositionBonus(c, stationId);
  });

  // 设备升级加成
  total *= (1 + upgradeLv * 0.3);

  return Math.round(total);
}

// ============================================================
//   经营计算
// ============================================================
function calculateBusiness(restaurantOpen, purchaseMul = forecastPurchasing().costMultiplier) {
  const event = state.seasonalEvent;
  const fixedMultiplier = event?.type === 'fixed' ? 1 + event.value : 1;
  const fixedCost = (CONFIG.rent + CONFIG.utility + state.loan * CONFIG.loanRate) * fixedMultiplier;
  const familyCost = CONFIG.familyCost * purchaseMul;
  const workIncome = characters.reduce((total, character) => {
    if (character.current.task !== 'work' || isExhausted(character)) return total;
    const shop = getWorkShop(character.current.workShop);
    return shop ? total + shop.baseWage * getEffectiveWorkMultiplier(character) : total;
  }, 0);

  // ============ 未营业 ============
  if (!restaurantOpen) {
    const profit = -fixedCost;
    const cashChange = profit - familyCost + workIncome;

    return {
      traffic: 0, unitPrice: 0, revenue: 0,
      foodCost: 0, fixedCost, familyCost,
      workIncome, profit, cashChange,
      purchaseMul, kitchenMul: 1, washMul: 1, frontMul: 1,
      repCoeff: 1, priceCoeff: 1, menuTrafficCoeff: 1, menuPriceCoeff: 1, musicMul: 1,
      tempTraffic: 0, unitPriceBonus: 0,
      overloadPenalty: 0, overloadedStation: null, overloadRatio: 0,
      capKitchen: 0, capWash: 0, capFront: 0, capBottleneck: 0,
    };
  }

  // ============ 正常营业 ============
  const menuRecipes = state.menu
    .map(id => RECIPES.find(r => r.id === id))
    .filter(Boolean);

  const kitchenChars = characters.filter(c => c.current.task === 'kitchen' && !isExhausted(c));
  const kitchenMul = combineRestaurantBonus(kitchenChars.map(c => getEffectivePositionBonus(c, 'kitchen')));

  const washChars = characters.filter(c => c.current.task === 'wash' && !isExhausted(c));
  const washMul = combineRestaurantBonus(washChars.map(c => getEffectivePositionBonus(c, 'wash')));

  const frontChars = characters.filter(c => c.current.task === 'front' && !isExhausted(c));
  const frontMul = combineRestaurantBonus(frontChars.map(c => getEffectivePositionBonus(c, 'front')));

  const avgPrice = menuRecipes.length > 0
    ? menuRecipes.reduce((s, r) => s + r.price, 0) / menuRecipes.length
    : 0;

  const repCoeff = 1 + (state.reputation - 50) * 0.006;

  const priceCoeff = Math.max(
    CONFIG.priceCoeffMin,
    1 - (avgPrice - CONFIG.priceCoeffBase) * CONFIG.priceCoeffRate
  );

  const menuCount = menuRecipes.length;
  const menuTrafficCoeff = 1 + (menuCount - 1) * CONFIG.menuCountTrafficRate;
  const menuPriceCoeff   = 1 + (menuCount - 1) * CONFIG.menuCountPriceRate;

  const musicMul = getMusicMultiplier();

  const tempTraffic = state.tempTrafficBonus || 0;
  const tempPrice   = state.tempUnitPriceBonus || 0;

  // 季节事件：客流
  const eventTraffic = event?.type === 'traffic' ? event.value : 0;
  const renovation = fitBonus();

  // 客流
  let traffic = CONFIG.baseTraffic;
  traffic *= repCoeff;
  traffic *= washMul;
  traffic *= priceCoeff;
  traffic *= menuTrafficCoeff;
  traffic *= musicMul;
  traffic *= (1 + tempTraffic);
  traffic *= (1 + eventTraffic);
  traffic *= (1 + renovation.traffic / 100);

  // ============ 承载力检查（超载扣营收）============
  const capKitchen = getStationCapacity('kitchen');
  const capWash = getStationCapacity('wash');
  const capFront = getStationCapacity('front');

  const capBottleneck = Math.min(capKitchen, capWash, capFront);

  let overloadPenalty = 0;
  let overloadedStation = null;
  let overloadRatio = 0;

  if (capBottleneck > 0 && traffic > capBottleneck) {
    overloadRatio = (traffic - capBottleneck) / capBottleneck;

    if (overloadRatio > 0.5) overloadPenalty = 0.30;
    else if (overloadRatio > 0.2) overloadPenalty = 0.15;
    else overloadPenalty = 0.05;
    // 只减免超载造成的营收损失，不改变实际承载力或口碑罚分。
    overloadPenalty *= 1 - renovation.relief / 100;

    if (capKitchen === capBottleneck) overloadedStation = '后厨';
    else if (capWash === capBottleneck) overloadedStation = '洗碗';
    else overloadedStation = '前台';
  }

  // 客单价
  const unitPrice = avgPrice * frontMul * menuPriceCoeff * (1 + tempPrice) * (1 + renovation.priceUp / 100);

  // 营业额（超载扣减直接作用在营收上）
  const revenue = traffic * unitPrice * (1 - overloadPenalty);

  // 成本率
  const avgCostRate = menuRecipes.length > 0
    ? menuRecipes.reduce((s, r) => s + r.cost, 0)
      / menuRecipes.reduce((s, r) => s + r.price, 0)
    : 0;

  // 季节事件：食材成本
  const eventCost = event?.type === 'cost' ? event.value : 0;

  const foodCost = revenue * avgCostRate * purchaseMul * (1 + eventCost);

  const profit = revenue - foodCost - fixedCost;
  const cashChange = profit - familyCost + workIncome;

  return {
    traffic, unitPrice, revenue, renovation,
    foodCost, fixedCost, familyCost,
    workIncome, profit, cashChange,
    purchaseMul, kitchenMul, washMul, frontMul,
    repCoeff, priceCoeff, menuTrafficCoeff, menuPriceCoeff, musicMul,
    tempTraffic, unitPriceBonus: tempPrice,
    overloadPenalty, overloadedStation, overloadRatio,
    capKitchen, capWash, capFront, capBottleneck,
  };
}
