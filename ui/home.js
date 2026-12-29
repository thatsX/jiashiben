/* ============================================================
   ui/home.js —— 首页渲染
   ============================================================ */

/* ============================================================
   夜间经营：岗位站位（借用白天坐标，避免重叠）
   ============================================================ */
const NIGHT_STATION_POS = {
  front: { x: STATION_SPOTS.front.x, y: STATION_Y },
  wash: { x: STATION_SPOTS.wash.x, y: STATION_Y },
  kitchen: { x: STATION_SPOTS.kitchen.x, y: STATION_Y },
  buy: { x: 76, y: 98 },
};

/* ★ 夜间 sprite 图片兜底：
   优先 _mafia.png → 退回正常图 → 退回简易人形 */
function nightSpriteErr(img, normalSrc) {
  if (!img) return;
  img.onerror = null;
  if (img.src && img.src.indexOf('_mafia') >= 0) {
    img.src = normalSrc;
    img.onerror = function () {
      img.style.display = 'none';
      if (img.nextElementSibling) img.nextElementSibling.style.display = 'block';
    };
  } else {
    img.style.display = 'none';
    if (img.nextElementSibling) img.nextElementSibling.style.display = 'block';
  }
}

function renderNightCharsDOM() {
  const el = document.getElementById('layer-chars');
  if (!el) return;

  if (!state.night || !state.night.assignments) {
    el.innerHTML = '';
    return;
  }

  const items = [];
  Object.keys(state.night.assignments).forEach(stationId => {
    const charId = state.night.assignments[stationId];
    if (!charId) return;
    const c = characters.find(x => x.id === charId);
    if (!c) return;
    const pos = NIGHT_STATION_POS[stationId];
    if (!pos) return;

    const mafiaSrc  = `assets/sprites/${c.id}_mafia.png`;
    const normalSrc = `assets/sprites/${c.id}.png`;
    const energyPct = (c.current.energy / c.traits.energyMax) * 100;

    items.push(`
      <div class="sprite ${stationId === 'buy' ? 'buyer' : ''}"
           data-job="${stationId}"
           data-char-id="${c.id}"
           style="left:${pos.x}%; top:${pos.y}%;"
           onclick="nightTalkToChar('${c.id}')">
        <img src="${mafiaSrc}" onerror="nightSpriteErr(this, '${normalSrc}')">
        <div class="sprite-fallback">
          <div class="fb-head"></div>
          <div class="fb-body"></div>
        </div>
        <div class="sprite-label">${c.name}</div>
        <div class="sprite-energy">
          <div class="sprite-energy-fill" style="width:${energyPct}%"></div>
        </div>
        ${workerEffect(c, stationId)}
      </div>
    `);
  });
  el.innerHTML = items.join('');
}

function showOpeningPoster() {
  showModal('<img class="opening-print" src="assets/bg/grand-opening.png" alt="家是本餐饮店 · 盛大开业！">');
  document.getElementById('modal-btn').textContent = '收起海报';
}

// 今日挂的菜牌、桌上的菜和升级标记都只读当前经营数据。
function dinerMenuHTML(isNight) {
  const recipes = isNight ? MAFIA_RECIPES : RECIPES;
  const ids = isNight ? state.night.selectedRecipes || [] : state.menu;
  const dishes = ids.map(id => recipes.find(r => r.id === id)).filter(Boolean);
  const tags = dishes.map(dish => `<i>${dish.name}</i>`);
  return [tags.slice(0, 2), tags.slice(2)].map((group, i) =>
    `<div class="dish-slats rack-${i}">${group.join('')}</div>`
  ).join('');
}

function dinerNoticeHTML() {
  const event = state.seasonalEvent;
  const featured = RECIPES.filter(r => state.menu.includes(r.id)).sort((a, b) => b.appeal - a.appeal)[0];
  const notice = state.banquet ? ['承接宴席', state.banquet.name]
    : event && event.type !== 'none' ? [event.name, event.desc]
    : featured ? ['今日推荐', featured.name + ' · ' + featured.price + ' 金'] : ['菜单空空', '点击选菜'];
  return `<button class="diner-notice" onclick="openDinerDetails()">
    <b>${notice[0]}</b><span>${notice[1]}</span>
  </button>`;
}

function openDinerDetails() {
  if (!state.banquet && (!state.seasonalEvent || state.seasonalEvent.type === 'none')) {
    switchPage('menu');
    return;
  }
  const sheet = document.querySelector(state.banquet ? '.banquet-sheet' : '.weekly-summary');
  if (sheet) sheet.open = !sheet.open;
}

// 经营和餐馆剧情共用布景。剧情中的布景没有交互按钮。
function dinerSceneryHTML(isNightActive = false, interactive = false, fit = state.dinerFit.equipped, displayed = state.dinerFit.displayed) {
  const tablesHTML = TABLES.map((table, i) => `
    <div class="diner-table" data-table="${fit.table}" style="left:${table.x}%;top:${table.y}%">
      <i class="chopsticks"></i><i class="sauce"></i>
      <i class="serving" data-seat="${CHAIRS[i * 2].id}"></i>
      <i class="serving" data-seat="${CHAIRS[i * 2 + 1].id}"></i>
    </div>
  `).join('');
  const chairsHTML = CHAIRS.map(chair => `
    <div class="diner-stool" data-chair="${fit.chair}" style="left:${chair.x}%;top:${chair.y}%"></div>
  `).join('');
  const poster = '<img src="assets/bg/grand-opening.png" alt="">';
  const festive = state.banquet || state.seasonalEvent?.id === 'holiday';
  const banner = isNightActive ? '夜 间 营 业 中'
    : state.banquet ? '热烈欢迎贵宾'
    : festive ? '欢 度 佳 节'
    : '抓住重大历史机遇';
  return `
    <div class="diner-floor" data-room="${fit.room}"></div>
    <div class="diner-wall" data-room="${fit.room}">
      ${displayed.includes('landscape') ? decorArt('landscape') : '<div class="wall-clock" aria-hidden="true"></div>'}
      <div class="opening-banner">${banner}</div>
      ${dinerMenuHTML(isNightActive)}
      ${festive ? '<i class="lantern"></i><i class="lantern right"></i>' : ''}
      ${interactive
        ? `<button class="wall-poster" aria-label="查看开业海报" onclick="showOpeningPoster()">${poster}</button>`
        : `<div class="wall-poster">${poster}</div>`}
    </div>
    <div class="layer-tables" aria-hidden="true">${tablesHTML}${chairsHTML}</div>
    <div class="welcome-mat" aria-hidden="true">欢迎光临</div>
    ${displayed.includes('aquarium') ? decorArt('aquarium') : ''}
    ${displayed.includes('fairyLights') ? decorArt('fairyLights') : ''}
  `;
}

function renderHome() {
  const el = document.getElementById('page-home');
  const keepBanquetOpen = el.querySelector('.banquet-sheet')?.open;
  const isNightActive = !!state.night?.active;
  const { isOpen, missingStations } = getRestaurantReadiness();
  const preview = isOpen && !isNightActive ? calculateBusiness(true) : null;
  const menuBtnText = state.menu.length > 0
    ? `菜单 (${state.menu.length}/${CONFIG.menuMax})`
    : '菜单';

  const stationsHTML = Object.entries(STATION_SPOTS).map(([id, station]) => {
    const level = state.stationUpgrades[id] || 0;
    const workers = isNightActive ? [] : stationWorkers(id);
    const staffed = isNightActive ? !!state.night.assignments?.[id] : workers.length > 0;
    const label = !isNightActive && !staffed
      ? `<span class="station-tag">＋${station.label}</span>` : '';
    return `
      <button class="station ${id} ${staffed ? 'staffed' : ''}" data-level="${level}" style="left:${station.x}%"
              aria-label="${station.label}排班"
              ${isNightActive ? 'disabled' : `onclick="openStationSchedule('${id}')"`}>
        ${isNightActive ? nightDesk(station.label) : equipmentHTML(id, level)}
        ${counterDecorHTML(id, state.dinerFit.displayed)}
        ${staffed && (isNightActive || isOpen) ? stationEffect(id, isNightActive, level, workers.length > 1) : ''}
        ${label}
        ${level ? `<span class="equipment-stars" title="设备等级 ${level}">${'★'.repeat(Math.min(level, 3))}</span>` : ''}
      </button>`;
  }).join('');

  // ★ 夜间 A 形立牌（缩略图）
  const nightPosterHTML = isNightActive ? `
    <div class="a-stand" onclick="openNightPosterModal()">
      <div class="a-stand-board">
        <img src="assets/ui/poster.png" class="a-stand-poster" onerror="this.style.display='none'">
      </div>
      <div class="a-stand-legs"></div>
    </div>
  ` : '';

  // 采购状态
  let purchaseText, purchaseClass;
  if (state.purchaseWeeks >= CONFIG.purchaseGraceWeeks) {
    purchaseText = '已断采！+100%';
    purchaseClass = 'danger';
  } else if (state.purchaseWeeks === 0) {
    purchaseText = '正常（+' + Math.round(state.lastPurchaseMul * 100) + '%）';
    purchaseClass = '';
  } else {
    const remain = CONFIG.purchaseGraceWeeks - state.purchaseWeeks;
    purchaseText = remain + ' 周内需采购';
    purchaseClass = remain <= 1 ? 'warn' : '';
  }

  const rep = state.reputation;
  let repDesc = '普通小店';
  if (rep >= 80) repDesc = '座无虚席';
  else if (rep >= 60) repDesc = '小有名气';
  else if (rep < 20) repDesc = '快倒闭了';

  // 承载力
  let capacityHTML = '';
  if (preview) {
    const cap = preview.capBottleneck || 0;
    const traffic = Math.round(preview.traffic);
    const isOverload = preview.overloadRatio > 0;

    capacityHTML = `
      <div class="row" style="color:${isOverload ? '#d32f2f' : '#4caf50'}">
        <span class="label">承载力</span>
        <span class="value">${traffic}/${cap}${isOverload ? ' ⚠' : ''}</span>
      </div>
    `;
  }

  // 季节事件显示
  let eventHTML = '';
  if (state.seasonalEvent && state.seasonalEvent.type !== 'none') {
    const ev = state.seasonalEvent;
    const color = ev.value > 0 ? '#4caf50' : '#d32f2f';
    eventHTML = `<div class="row" style="color:${color}"><span class="label">本周</span><span class="value">${ev.name} · ${ev.desc}</span></div>`;
  }

  let previewHTML = '';
  if (state.isMafia) {
    const q = MAFIA_QUESTS[state.mafiaQuestIdx];
    let taskProgressText = '';
    let taskProgressColor = '#333';

    if (q) {
      if (q.type === 'cash') {
        taskProgressText = `${Math.round(state.cash)} / ${q.target}`;
        taskProgressColor = state.cash >= q.target ? '#4caf50' : '#d32f2f';
      } else if (q.type === 'live_hold') {
        // ★ 特殊处理 live_hold：显示声望进度 + Live状态
        const liveText = q.liveDone ? '✅已举办' : '❌未举办';
        const repText = `${state.mafiaRep} / ${q.target}`;
        taskProgressText = `声望: ${repText} · Live: ${liveText}`;
        taskProgressColor = (state.mafiaRep >= q.target && q.liveDone) ? '#4caf50' : '#d32f2f';
      } else if (q.type === 'mafia_rep') {
        taskProgressText = `${state.mafiaRep} / ${q.target}`;
        taskProgressColor = state.mafiaRep >= q.target ? '#4caf50' : '#d32f2f';
      } else {
        taskProgressText = `${q.current || 0} / ${q.target}`;
        taskProgressColor = (q.current || 0) >= q.target ? '#4caf50' : '#d32f2f';
      }

      previewHTML = `
        <div class="row" style="color:#d32f2f;font-weight:bold"><span class="label">极道目标</span><span class="value">${q.title}</span></div>
        <div class="row"><span class="label">任务进度</span><span class="value" style="color:${taskProgressColor}">${taskProgressText}</span></div>
        ${q.type !== 'mafia_rep' && q.type !== 'live_hold' ? `<div class="row"><span class="label">极道声望</span><span class="value" style="color:#b8860b">${state.mafiaRep || 0}</span></div>` : ''}
        <div class="row"><span class="label">截止周数</span><span class="value" style="color:${state.week >= state.mafiaDeadline - 1 ? '#ff9800' : '#333'}">第 ${state.mafiaDeadline} 周</span></div>
      `;
    } else {
      // ★ 新增：无尽模式下的显示（当任务做完，q变成undefined时）
      previewHTML = `
        <div class="row" style="color:#b8860b;font-weight:bold"><span class="label">极道目标</span><span class="value">已通关</span></div>
        <div class="row"><span class="label">当前模式</span><span class="value" style="color:#4caf50">♾️ 无尽经营</span></div>
        <div class="row"><span class="label">极道声望</span><span class="value" style="color:#b8860b">${state.mafiaRep || 0}</span></div>
      `;
    }
  } else if (preview) {
    previewHTML = `
      <div class="row"><span class="label">预计客流</span><span class="value">${Math.round(preview.traffic)}</span></div>
      <div class="row"><span class="label">预计店铺净利</span><span class="value">${preview.profit >= 0 ? '+' : ''}${Math.round(preview.profit)}</span></div>
      <div class="row"><span class="label">家庭开销</span><span class="value">-${Math.round(preview.familyCost)}</span></div>
      <div class="row"><span class="label">打工收入</span><span class="value">+${Math.round(preview.workIncome)}</span></div>
    `;
  } else {
    previewHTML = `<div class="row" style="color:#ff9800"><span class="label">餐馆</span><span class="value">未营业</span></div>`;
  }
  
  
  const musicPlaying = state.currentMusic !== 'none';
  const musicName = getMusicName();

  // ============ 宴席追踪面板 ============
  let banquetTrackerHTML = '';
  if (state.banquet) {
    const b = state.banquet;
    const isUnlocked = state.unlockedPremium.indexOf(b.requiredRecipeId) >= 0;
    const recipe = RECIPES.find(x => x.id === b.requiredRecipeId);
    
    // 生成指派下拉框
    const charOptions = characters.map(c => 
      `<option value="${c.id}" ${b.prepAssignedChar === c.id ? 'selected' : ''}>${c.name}（进度+${getBanquetPrepRate(c.id)}%）</option>`
    ).join('');

    const progressColor = b.isPrepDone ? '#4caf50' : '#ff9800';

    banquetTrackerHTML = `
      <div class="card" style="cursor:default;background:#fff3e0;border-color:#ff9800;margin-bottom:12px">
        <div style="display:flex;justify-content:space-between;margin-bottom:6px">
          <b>🎊 ${b.name}筹备中</b>
          <span style="color:#d32f2f;font-weight:bold">剩 ${b.weeksLeft} 周</span>
        </div>
        
        <div class="ledger-row"><span>1. 解锁 ${recipe.name}</span><span>${isUnlocked ? '✅' : '❌ 未解锁'}</span></div>
        
        <div style="margin-top:8px; margin-bottom:8px;">
          <div style="display:flex; justify-content:space-between; font-size:12px; margin-bottom:2px;">
            <span>2. 筹备进度</span>
            <span style="color:${progressColor};font-weight:bold;">${b.prepProgress}% ${b.isPrepDone ? '✅' : ''}</span>
          </div>
          <div class="energy-bar" style="height:8px;background:#eee;border-radius:4px;overflow:hidden;">
            <div style="width:${b.prepProgress}%;height:100%;background:${progressColor};transition:width 0.3s;"></div>
          </div>
        </div>

        <div style="display:flex; align-items:center; gap:8px; font-size:12px; margin-top:6px;">
          <span>指派筹备：</span>
          <select onchange="changeBanquetPrep(this.value)" style="padding:4px;font-size:12px" ${b.isPrepDone ? 'disabled' : ''}>
            <option value="">（未指派）</option>
            ${charOptions}
          </select>
        </div>
        <p style="font-size:11px;color:#888;margin-top:6px">筹备人员本周工作效率会下降 30%</p>
        
        <div class="ledger-row" style="margin-top:6px"><span>3. 宴席当周全员精力≥20</span><span>（结算时判定）</span></div>
      </div>
    `;
  }

  // ============ 渲染 ============
  const bottomBtnHTML = isNightActive
    ? `<button class="settle-btn" style="background:#b8860b;color:#000" onclick="settleNight()">🌙 算账</button>`
    : `<button class="settle-btn" onclick="settle()">
        ${state.banquet && state.banquet.weeksLeft === 1 ? '🎊 举办宴席结算' : (isOpen ? '营业结算' : '结算（餐馆未营业）')}
      </button>`;
  
  const quickStatus = isNightActive
    ? '待处理委托 ' + state.night.commissions.filter(c => c.status === 'pending').length
    : state.isMafia
      ? MAFIA_QUESTS[state.mafiaQuestIdx]?.title || '无尽经营'
      : isOpen
        ? '预计店铺净利 ' + Math.round(preview.profit)
        : missingStations.length ? '待排班 · ' + missingStations.join(' / ') : '请先选菜';

  el.innerHTML = `
    <div class="shop-report">
      <details class="weekly-summary">
        <summary>
          <span>★ 信誉 ${rep.toFixed(1)}</span>
          <strong>${quickStatus}</strong>
          <span class="summary-toggle">详情</span>
        </summary>
        <div class="scene-status-panel">
          <div class="row"><span class="label">信誉</span><span class="value">${rep.toFixed(1)} · ${repDesc}</span></div>
          <div class="row"><span class="label">上周客流</span><span class="value">${state.lastTraffic}</span></div>
          <div class="row"><span class="label">上周净利</span><span class="value">${state.lastProfit >= 0 ? '+' : ''}${state.lastProfit}</span></div>
          <div class="row ${purchaseClass}"><span class="label">采购</span><span class="value">${purchaseText}</span></div>
          <div class="row"><span class="label">音乐</span><span class="value">${musicName}</span></div>
          ${capacityHTML}
          ${fitBonusText(preview?.renovation) ? `<div class="row"><span class="label">装修加成</span><span class="value">${fitBonusText(preview.renovation)}</span></div>` : ''}
          ${previewHTML}
          ${eventHTML}
        </div>
      </details>
    </div>

    <div id="scene-restaurant" class="${isNightActive ? 'night-shift' : isOpen ? 'serving-food' : ''} ${state.seasonalEvent?.id === 'rain' ? 'rainy' : ''}">
      ${dinerSceneryHTML(isNightActive, true)}
      <div class="layer-chars" id="layer-chars"></div>
      <div class="layer-customers" id="layer-customers"></div>
      <div class="layer-stations-front">${stationsHTML}${nightPosterHTML}</div>
      <button class="music-speaker ${musicPlaying ? 'playing' : ''}" aria-label="音响 · ${musicName}" onclick="openMusicPicker()">
        <span aria-hidden="true">♫</span>
      </button>
      ${isNightActive ? '' : dinerNoticeHTML()}
    </div>

    ${banquetTrackerHTML ? `
      <details class="banquet-sheet">
        <summary>🎊 ${state.banquet.name} · 剩 ${state.banquet.weeksLeft} 周 · 筹备 ${state.banquet.prepProgress}%</summary>
        ${banquetTrackerHTML}
      </details>` : ''}
    <div class="home-bottom-bar">
      ${isNightActive ? '' : `<button class="schedule-shortcut" onclick="openSchedule()">排班</button>`}
      <button class="scene-menu-btn" onclick="switchPage('menu')">${isNightActive ? '夜间菜单' : menuBtnText}</button>
      ${bottomBtnHTML}
    </div>
  `;

  const summary = el.querySelector('.weekly-summary');
  const banquet = el.querySelector('.banquet-sheet');
  if (summary && banquet) {
    banquet.open = keepBanquetOpen;
    summary.ontoggle = () => { if (summary.open) banquet.open = false; };
    banquet.ontoggle = () => { if (banquet.open) summary.open = false; };
  }
  if (isNightActive) {
    renderNightCharsDOM();
    renderNightCommissions();
  } else {
    renderWorkCharsDOM();
    updateCustomersDOM();
  }
}

function renderWorkCharsDOM() {
  const el = document.getElementById('layer-chars');
  if (!el) return;

  const workChars = Object.keys(STATION_SPOTS).flatMap(stationWorkers);

  el.innerHTML = workChars.map(c => {
    const info = spriteInnerHTML(c, false);
    const shared = workChars.some(other => other !== c && other.current.task === c.current.task);
    const helper = shared && workChars.find(other => other.current.task === c.current.task) !== c;
    return `
      <div class="${info.className} ${shared ? 'shared-station' : ''} ${helper ? 'helper' : ''}"
           data-job="${c.current.task}"
           data-char-id="${c.id}"
           style="left:${c.current.position.x}%;top:${c.current.position.y}%"
           onclick="showCharStatus('${c.id}')">
        ${info.html}
        ${workerEffect(c, c.current.task)}
      </div>
    `;
  }).join('');
}

// 辅助函数：指派宴席筹备人员
function changeBanquetPrep(charId) {
  if (state.banquet) {
    state.banquet.prepAssignedChar = charId || null;
    renderHome(); // 刷新UI
  }
}
