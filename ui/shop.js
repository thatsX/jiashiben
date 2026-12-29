// 坐标基于街道底图的 400 × 660 画布，指向各店中心。夜间另有委托清单。
const SHOP_LOTS = {
  ramen: [81, 106], curry: [319, 106], sweet: [81, 342], veg: [319, 342],
  bar: [81, 106], casino: [319, 106], ring: [81, 342], live: [319, 342],
  equip: [81, 579], furniture: [319, 562],
};

function renderShop() {
  if (state.night && state.night.active) return renderNightShop();

  const stores = (state.isMafia ? MAFIA_SHOPS : SHOPS).map(shop => {
    const workers = characters.filter(c => c.current.task === 'work' && c.current.workShop === shop.id);
    return {
      id: shop.id, name: shop.name,
      action: `openShop('${shop.id}')`,
      note: shop.workCount ? `打工 ${shop.workCount} 次` : '打工',
      workers,
    };
  });
  if (state.isMafia) {
    stores.push(
      { id: 'ring', name: '地下拳场', note: '赌声望', action: 'openBoxingRing()' },
      { id: 'live', name: '地下Live', note: `冷却: ${state.liveCooldown || 0}周`, action: 'openUndergroundLive()' },
    );
  }
  stores.push({ id: 'equip', name: '设备交易所', note: '设备 · 装修 · 装饰', action: 'openEquipExchange()' });
  stores.push({ id: 'furniture', name: '街角家具店', note: '送货到家', action: 'openFurnitureShop()' });

  document.getElementById('page-shop').innerHTML = `
    <div id="scene-shop">
      <div class="street-sign">${state.isMafia ? '地下商店街' : '商店街'}</div>
      ${stores.map(storefrontHTML).join('')}
    </div>
  `;
}

// 橱窗贴纸都画在同一个 48 × 48 方格里。
const SHOP_DECALS = {
  furniture: `<path d="M7 31V16q0-6 6-6h22q6 0 6 6v15Z" fill="#5fac8f"/>
    <path d="M24 11v18M9 38v4m30-4v4"/>
    <path fill="#9bd489" d="M5 37 3 24q4-6 9-1l2 6h20l2-6q5-5 9 1l-2 13Z"/>
    <path d="m15 18 9 1-1 8-9-1Z" fill="#ffd654"/>`,
  ramen: `<path d="M24 23 35 4m-5 19L42 6"/><ellipse cx="23" cy="24" rx="19" ry="6" fill="#ffbd5a"/><circle cx="15" cy="20" r="6" fill="white"/><circle cx="15" cy="20" r="2" fill="orange" stroke="none"/><path d="M4 24q18 8 38 0-7 24-30 13Z" fill="#ff7357"/>`,
  curry: `<ellipse cx="24" cy="29" rx="21" ry="11" fill="white"/><path d="M8 27q3-19 17-11l7 15Z" fill="#fffbe9"/><path d="M16 30q0-13 13-11t11 10q-7 10-24 1Z" fill="#ec933b"/><path d="m25 24 2 1m5 3 2-1"/>`,
  sweet: `<path d="M6 39v-20l28-7 8 10v17Z" fill="#ffcd74"/><path d="M6 29h36v5H6zm0-10 28-7 8 10-36 4Z" fill="#fff6eb"/><path d="M18 10q9-10 13 1l-6 8Z" fill="#ff5359"/>`,
  veg: `<path d="M26 19Q8 2 6 39q26-3 26-17Z" fill="#ff9940"/><path d="M24 16q-5-16 6-9 3-8 8 4 12 0 3 8l-11 2Z" fill="#75c863"/><path d="m12 22 6 4m1 3 3 3"/>`,
  equip: `<path d="M30 5a12 12 0 0 0-12 16L5 34a6 6 0 0 0 9 9l13-14a12 12 0 0 0 15-15l-9 7-7-8Z" fill="#a6aabd"/><circle cx="11" cy="37" r="2"/>`,
  casino: `<rect x="7" y="7" width="34" height="34" rx="6" fill="#fff"/><path d="M16 15h.5M32 15h.5M16 33h.5M32 33h.5" stroke-width="5"/><circle cx="24" cy="24" r="4" fill="#ed4040"/>`,
  bar: `<path d="M5 8h38L24 28Zm19 20v12m-9 1h18" fill="#ec798d"/><path d="M10 13h28M29 16l9-13"/><circle cx="29" cy="16" r="4" fill="#b6c764"/>`,
  ring: `<path d="m11 34 3-5C-5 4 40-6 39 20l-6 18Z" fill="#ff504c"/><path d="M14 29q-9-20 6-9l3 5M9 30l23 6-3 8-22-6Z" fill="#ffefd6"/>`,
  live: `<path d="M16 34V11L40 5v25m-24-12 24-6" fill="#ffda61" stroke-width="4"/><g fill="#ffda61"><ellipse cx="10" cy="36" rx="7" ry="6"/><ellipse cx="34" cy="31" rx="7" ry="6"/></g>`,
};

function storefrontHTML({ id, name, note, action, workers = [] }) {
  const [x, y] = SHOP_LOTS[id];
  const avatars = workers.map(c => `
    <span class="shop-worker-avatar" title="${c.name}">${avatarHTML(c.id, 'chars', 28)}${tiredMark(c)}</span>
  `).join('');
  return `
    <button class="shop-building shop-${id}"
            style="left:${x / 4}%;top:${y / 6.6}%" onclick="${action}">
      <span class="shop-name">${name}</span>
      <span class="shop-window">
        <span class="shop-count">${note}</span>
        ${SHOP_DECALS[id] ? `<svg aria-hidden="true" viewBox="0 0 48 48">${SHOP_DECALS[id]}</svg>` : ''}
      </span>
      <span class="shop-worker-bar">${avatars}</span>
    </button>
  `;
}

// 商店打工弹窗
// ============================================================
//   商店打工弹窗（完整版）
// ============================================================
function openShop(shopId) {
  let shop = SHOPS.find(s => s.id === shopId);
  if (!shop) shop = MAFIA_SHOPS.find(s => s.id === shopId);
  if (!shop) return;

  const isMafiaShop = MAFIA_SHOPS.some(s => s.id === shopId);
  const workingHere = characters.filter(c => c.current.task === 'work' && c.current.workShop === shopId);
  
  // 候选角色（休息状态、未筋疲力尽、且没在别处打工）
  const candidates = characters.filter(c => {
    if (c.current.task !== 'rest') return false;
    if (!c.traits.canWork) return false;
    if (isExhausted(c)) return false;
    if (c.current.workShop) return false;
    if (isMafiaShop && c.id === 'ningetsu') return false;
    return true;
  });

  // 1. 渲染菜谱解锁列表
  let recipesHTML = '';
  if (shop.recipes && shop.recipes.length > 0) {
    recipesHTML = shop.recipes.map((rid, i) => {
      const r = RECIPES.find(x => x.id === rid);
      const need = shop.unlockAt[i];
      const unlocked = shop.workCount >= need;
      const cls = unlocked ? 'recipe-unlock unlocked' : 'recipe-unlock';
      return `
        <div class="${cls}">
          <span>${r ? r.name : rid}</span>
          <span>${unlocked ? '已解锁' : `打工 ${need} 次（${shop.workCount}/${need}）`}</span>
        </div>
      `;
    }).join('');
  } else if (isMafiaShop) {
    // ★ 极道商店：显示本店可解锁的黑道菜谱与进度
    const mafiaRecipes = (typeof MAFIA_RECIPES !== 'undefined')
      ? MAFIA_RECIPES.filter(r => r.unlock && r.unlock.shopId === shopId)
      : [];

    if (mafiaRecipes.length > 0) {
      recipesHTML = mafiaRecipes.map(r => {
        const owner = characters.find(c => c.id === r.owner);
        // ★ 按「该菜所属角色」的打工次数判断，与夜间系统保持一致
        const charCounts = (state.mafiaCharWorkCount || {})[r.owner] || {};
        const charWork = charCounts[shopId] || 0;
        const unlocked = charWork >= r.unlock.count;
        const cls = unlocked ? 'recipe-unlock unlocked' : 'recipe-unlock';
        return `
          <div class="${cls}">
            <span>${r.name}（${owner ? owner.name : r.owner}）</span>
            <span>${unlocked ? '已解锁' : `打工 ${r.unlock.count} 次（${charWork}/${r.unlock.count}）`}</span>
          </div>
        `;
      }).join('');
    } else {
      recipesHTML = '<p style="font-size:12px;color:#888;text-align:center;padding:4px">极道店铺不提供菜谱，但提供高额报酬与声望。</p>';
    }
  }

  // 2. 渲染候选人
  const workerHTML = candidates.length > 0
    ? candidates.map(c => {
        const isNingetsu = c.traits.needEscort;
        // 宁月必须有人陪
        const blockByEscort = isNingetsu && workingHere.length === 0;
        const cls = blockByEscort ? 'worker-option disabled' : 'worker-option';
        const click = blockByEscort ? '' : `onclick="toggleWorker('${shopId}','${c.id}')"`;
        const hint = blockByEscort ? '<span style="color:#c62828;font-size:11px">需要有人陪</span>' : '';
        const tiredTag = isTired(c) ? '<span class="tired-tag">疲惫</span>' : '';

        return `
          <div class="${cls}" ${click}>
            ${avatarHTML(c.id, 'chars', 36)}
            <div class="worker-info">
              <div><b>${c.name}</b> ${hint} ${tiredTag}</div>
              <div style="font-size:11px;color:#666">
                精力 ${Math.round(c.current.energy)}/${c.traits.energyMax}
                · 倍率 ${getEffectiveWorkMultiplier(c).toFixed(1)}x
              </div>
            </div>
          </div>
        `;
      }).join('')
    : '<p style="color:#888;font-size:12px">没有可以打工的角色（需要处于休息状态、未筋疲力尽）。</p>';

  // 3. 渲染已选打工者
  const selectedHTML = workingHere.length > 0
    ? workingHere.map(c => `
        <div class="worker-option selected" onclick="toggleWorker('${shopId}','${c.id}')">
          ${avatarHTML(c.id, 'chars', 36)}
          <div class="worker-info">
            <div><b>${c.name}</b> <span style="color:#4caf50;font-size:11px">✔ 打工中</span></div>
            <div style="font-size:11px;color:#666">
              精力 ${Math.round(c.current.energy)}/${c.traits.energyMax}
              · 倍率 ${getEffectiveWorkMultiplier(c).toFixed(1)}x
            </div>
          </div>
        </div>
      `).join('')
    : '';

  // 4. 计算预计收入与极道声望
  const income = workingHere.reduce((s, c) => s + shop.baseWage * getEffectiveWorkMultiplier(c), 0);
  const repInfo = isMafiaShop ? `<div class="ledger-row"><span>极道声望</span><span style="color:#b8860b">+2 / 人</span></div>` : '';

  showModal(`
    <h3>${shop.name}</h3>
    <div class="shop-info">
      <div class="ledger-row"><span>基础工资</span><span>${shop.baseWage}</span></div>
      <div class="ledger-row"><span>精力消耗</span><span>${shop.energyCost}</span></div>
      <div class="ledger-row"><span>累计打工</span><span>${shop.workCount} 次</span></div>
      ${repInfo}
    </div>

    <h4 style="margin-top:12px">可获得菜谱</h4>
    ${recipesHTML}

    <h4 style="margin-top:12px">选择打工者</h4>
    ${selectedHTML}
    ${workerHTML}

    <div class="income-preview">
      预计收入：<b>${Math.round(income)}</b>
    </div>
  `);
  document.getElementById('modal-btn').textContent = '关闭';
}

function toggleWorker(shopId, charId) {
  const c = characters.find(x => x.id === charId);
  if (!c) return;

  const isWorkingHere = c.current.task === 'work' && c.current.workShop === shopId;

  if (isWorkingHere) {
    // 取消打工
    c.current.task = 'rest';
    c.current.workShop = null;
    assignHomeInitialPosition(c);

    // 宁月联动取消
    const workingHere = characters.filter(x => x.current.task === 'work' && x.current.workShop === shopId);
    const nonNingetsu = workingHere.filter(x => !x.traits.needEscort);
    
    if (nonNingetsu.length === 0) {
      workingHere.forEach(x => {
        if (x.traits.needEscort) {
          x.current.task = 'rest';
          x.current.workShop = null;
          assignHomeInitialPosition(x);
        }
      });
    }
  } else {
    // 准备去打工
    if (isExhausted(c)) return;

    if (c.traits.needEscort) {
      const workingHere = characters.filter(x => x.current.task === 'work' && x.current.workShop === shopId);
      if (workingHere.length === 0) return;
    }

    c.current.task = 'work';
    c.current.workShop = shopId;
    c.current.position = { x: -20, y: 60 };
    
  }
  
  renderShop();
  openShop(shopId);
}

// 设备升级和餐厅装修的交易界面见 ui/exchange.js。

// 拳场 UI 弹窗
function openBoxingRing() {
  if (state.weeklyBets >= 5) {
    showModal(`
      <h3>🥊 地下拳场</h3>
      <p style="text-align:center;padding:20px;color:#d32f2f">本周押注次数已用完（5/5）。<br>请等待下周结算刷新。</p>
    `);
    document.getElementById('modal-btn').textContent = '关闭';
    return;
  }

  showModal(`
    <h3>🥊 地下拳场</h3>
    <p style="font-size:12px;color:#666;margin-bottom:12px">本周剩余次数: ${5 - state.weeklyBets} 次</p>
    
    <div class="shop-info" style="background:#222;color:#fff">
      <div class="ledger-row"><span>极道声望</span><span style="color:#b8860b">${state.mafiaRep}</span></div>
      <div class="ledger-row"><span>手头现金</span><span>${Math.round(state.cash)}</span></div>
    </div>
    
    <div style="display:flex; flex-direction:column; gap:10px; margin-top:16px">
      <button style="background:#e57373;color:white;padding:12px" onclick="doImmediateBet('A', 10000)">押 红方（10,000 金）</button>
      <button style="background:#64b5f6;color:white;padding:12px" onclick="doImmediateBet('B', 10000)">押 蓝方（10,000 金）</button>
      <button style="background:#81c784;color:white;padding:12px" onclick="doImmediateBet('C', 10000)">押 绿方（10,000 金）</button>
    </div>
  `);
  document.getElementById('modal-btn').textContent = '关闭';
}

// 地下 Live UI
function openUndergroundLive() {
  const { setupCost, payout, energyCost, reputationGain } = UNDERGROUND_LIVE;
  showModal(`
    <h3>🎸 地下 Live House</h3>
    <p style="font-size:12px;color:#666;margin-bottom:12px">黑帮与摇滚的狂欢。消耗全员 ${energyCost} 精力，花费 ${setupCost} 布置费，换取高额回报。</p>
    
    <div class="shop-info" style="background:#222;color:#fff">
      <div class="ledger-row"><span>冷却状态</span><span style="color:${state.liveCooldown>0?'#ff5252':'#4caf50'}">${state.liveCooldown > 0 ? '还剩 ' + state.liveCooldown + ' 周' : '可以举办'}</span></div>
      <div class="ledger-row"><span>预计收益</span><span style="color:#ffd54f">净赚 ${payout - setupCost} 金 + ${reputationGain} 声望</span></div>
    </div>

    <button style="width:100%;margin-top:12px;background:${state.liveCooldown>0?'#555':'#d32f2f'};color:white" 
            ${state.liveCooldown>0?'disabled':''} onclick="hostUndergroundLive()">
      举办地下 Live
    </button>
  `);
  document.getElementById('modal-btn').textContent = '关闭';
}
