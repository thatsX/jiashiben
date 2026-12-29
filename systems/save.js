/* ============================================================
   systems/save.js —— 字符串存档（全量深度版）
   ============================================================ */

// ============================================================
//   收集存档数据
// ============================================================
function collectSaveData() {
  const { customers, night, ...progress } = state;
  const stateCopy = JSON.parse(JSON.stringify(progress));
  const specialCustomers = customers
    .filter(c => c.isSpecial && c.phase !== 'leaving' && c.phase !== 'gone')
    .map(c => ({
      id: c.id,
      talked: c.talked,
      chairId: c.chairId,
      visual: c.visual,
      banquetLevel: c.banquetLevel,
    }));

  // 3. 角色状态
  const charsData = characters.map(c => ({
    id: c.id,
    energy: c.current.energy,
    affinity: c.current.affinity,
    task: c.current.task,
    workShop: c.current.workShop,
    talkedThisWeek: c.current.talkedThisWeek,
    skills: [...c.skills],
    traits: { ...c.traits }, 
    positionBonus: { ...c.positionBonus }
  }));

  // 4. 普通商店数据
  const shopsData = SHOPS.map(s => ({
    id: s.id,
    workCount: s.workCount,
    affinity: s.affinity
  }));

  // 5. 极道商店数据（如果有）
  let mafiaShopsData = [];
  if (typeof MAFIA_SHOPS !== 'undefined') {
    mafiaShopsData = MAFIA_SHOPS.map(s => ({
      id: s.id,
      workCount: s.workCount,
      affinity: s.affinity
    }));
  }

  return {
    version: 2,
    timestamp: Date.now(),
    state: stateCopy,
    specialCustomers,
    characters: charsData,
    shops: shopsData,
    mafiaShops: mafiaShopsData,
    mafiaQuests: (typeof MAFIA_QUESTS !== 'undefined')
      ? MAFIA_QUESTS.map(q => ({
          id: q.id,
          current: q.current || 0,
          liveDone: q.liveDone || false,
        }))
      : [],
  };
}

// ============================================================
//   应用存档数据
// ============================================================
function applySaveData(data) {
  const savedState = data?.state;
  if (!savedState || typeof savedState !== 'object' || Array.isArray(savedState)) return false;

  for (const collection of [data.characters, data.shops, data.mafiaShops, data.mafiaQuests, data.specialCustomers]) {
    if (collection == null) continue;
    if (!Array.isArray(collection) || collection.some(row => !row || typeof row !== 'object')) {
      return false;
    }
  }

  // 从新局默认值恢复，缺字段的旧档也不会继承当前局的进度。
  const restored = createInitialState();
  for (const [key, defaultValue] of Object.entries(restored)) {
    if (!Object.hasOwn(savedState, key) || savedState[key] == null) continue;
    const value = savedState[key];
    if (Array.isArray(defaultValue)) {
      if (Array.isArray(value)) restored[key] = value;
    } else if (defaultValue && typeof defaultValue === 'object') {
      if (typeof value === 'object' && !Array.isArray(value)) {
        restored[key] = { ...defaultValue, ...value };
      }
    } else if (defaultValue === null || typeof value === typeof defaultValue) {
      restored[key] = value;
    }
  }
  // 旧版会把其他状态误放进升级对象，恢复时只取三个工位的等级。
  restored.stationUpgrades = Object.fromEntries(STATION_UPGRADES.map(({station, maxLv}) => {
    const level = restored.stationUpgrades[station];
    return [station, Number.isInteger(level) ? Math.min(maxLv, Math.max(0, level)) : 0];
  }));
  restored.dinerFit = restoreDinerFit(savedState.dinerFit);
  restored.homeFurniture = restoreDisplayItems(HOME_FURNITURE, savedState.homeFurniture);
  restored.familyMemories = restoreFamilyMemories(restored.homeFurniture, savedState.familyMemories);
  restored.night = null;
  state = restored;
  nightCallback = null;
  characters = CHARACTERS.map(createCharacterEntity);
  resetShopAndQuestProgress();

  // 2. 恢复角色状态
  if (data.characters) {
    data.characters.forEach(sc => {
      const c = characters.find(x => x.id === sc.id);
      if (!c) return;
      c.current.energy = sc.energy ?? c.current.energy;
      c.current.affinity = sc.affinity ?? c.current.affinity;
      c.current.task = sc.task ?? c.current.task;
      c.current.workShop = sc.workShop ?? c.current.workShop;
      c.current.talkedThisWeek = sc.talkedThisWeek ?? c.current.talkedThisWeek;
      if (Array.isArray(sc.skills)) c.skills = [...sc.skills];
      if (sc.traits) c.traits = { ...c.traits, ...sc.traits };
      if (sc.positionBonus) c.positionBonus = { ...c.positionBonus, ...sc.positionBonus };
    });
  }

  // 3. 恢复普通商店状态
  if (data.shops) {
    data.shops.forEach(ss => {
      const s = SHOPS.find(x => x.id === ss.id);
      if (!s) return;
      s.workCount = ss.workCount ?? s.workCount;
      s.affinity = ss.affinity ?? s.affinity;
    });
  }

  // 4. 恢复极道商店状态
  if (data.mafiaShops && typeof MAFIA_SHOPS !== 'undefined') {
    data.mafiaShops.forEach(ss => {
      const s = MAFIA_SHOPS.find(x => x.id === ss.id);
      if (!s) return;
      s.workCount = ss.workCount ?? s.workCount;
      s.affinity = ss.affinity ?? s.affinity;
    });
  }

  // 4.5. 恢复极道任务进度
  if (data.mafiaQuests && typeof MAFIA_QUESTS !== 'undefined') {
    data.mafiaQuests.forEach(sq => {
      const q = MAFIA_QUESTS.find(x => x.id === sq.id);
      if (!q) return;
      q.current = sq.current ?? q.current;
      if (sq.liveDone !== undefined) q.liveDone = sq.liveDone;
    });
  }

  // 5. 刷新 UI 和主题
  if (typeof initHomePositions === 'function') initHomePositions();
  if (typeof updateWorkPositions === 'function') updateWorkPositions();

  // 恢复极道 UI 主题
  const appEl = document.getElementById('app');
  if (state.isMafia) {
    appEl.classList.add('theme-mafia');
  } else {
    appEl.classList.remove('theme-mafia');
  }

  // 普通客人重新生成。新版存档保留已经到店的特殊客人。
  state.customers = [];
  spawnNormalCustomer();
  spawnNormalCustomer();
  if (data.specialCustomers) {
    restoreSpecialCustomers(data.specialCustomers);
  } else {
    generateSpecialCustomers();
  }

  return true;
}

function restoreSpecialCustomers(savedCustomers) {
  for (const saved of savedCustomers) {
    const template = saved.id === 'banquet_client'
      ? getBanquetCustomerTemplate(saved.banquetLevel)
      : CUSTOMERS.find(c => c.type === 'special' && c.id === saved.id);
    if (!template || state.customers.some(c => c.id === template.id)) continue;

    const customer = createCustomerFromTemplate(template, true);
    customer.talked = saved.talked === true;
    if (typeof saved.visual === 'string' && /^[a-z0-9_]+$/i.test(saved.visual)) {
      customer.visual = saved.visual;
    }

    const chair = CHAIRS.find(ch => ch.id === saved.chairId);
    if (chair && !state.customers.some(c => c.chairId === chair.id)) {
      customer.chairId = chair.id;
      customer.position = { x: chair.x, y: chair.y };
      customer.phase = 'seated';
      customer.timer = Infinity;
    }
    state.customers.push(customer);
  }
}

// ============================================================
//   导出 / 导入字符串
// ============================================================
function exportSaveString() {
  try {
    const data = collectSaveData();
    const json = JSON.stringify(data);
    const b64 = btoa(unescape(encodeURIComponent(json)));
    return b64;
  } catch (e) {
    console.error('导出失败:', e);
    return '';
  }
}

function importSaveString(str) {
  try {
    if (!str || typeof str !== 'string') return false;
    const cleaned = str.replace(/\s+/g, '');
    const json = decodeURIComponent(escape(atob(cleaned)));
    const data = JSON.parse(json);
    
    // 简单的版本校验（如果是旧版存档可能会出问题）
    if (data.version !== 2) {
      console.warn('正在导入旧版存档，部分新增内容可能丢失。');
    }
    
    return applySaveData(data);
  } catch (e) {
    console.error('导入失败:', e);
    return false;
  }
}
