const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const index = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const scripts = [...index.matchAll(/<script src="([^"]+)"/g)].map(([, file]) =>
  new vm.Script(fs.readFileSync(path.join(root, file), 'utf8'), { filename: file })
);

// Run the same scripts as index.html with a minimal DOM for game-rule tests.
function loadGame() {
  const elements = new Map();
  let activePage = 'home';
  const document = {
    getElementById(id) {
      if (!elements.has(id)) {
        elements.set(id, {
          children: [],
          dataset: {},
          innerHTML: '',
          style: { setProperty() {} },
          get lastElementChild() { return this.children.at(-1); },
          classList: { add() {}, remove() {}, toggle() {} },
          querySelector() { return null; },
          appendChild(child) {
            this.children.push(child);
            child.remove = () => { this.children = this.children.filter(item => item !== child); };
          },
          remove() {},
        });
      }
      return elements.get(id);
    },
    createElement() { return { dataset: {}, style: { setProperty() {} }, classList: { toggle() {} } }; },
    querySelector(selector) {
      return selector === '.tab.active' ? { dataset: { page: activePage } } : null;
    },
  };

  const context = vm.createContext({
    assert, document, btoa, atob, alert() {},
    window: { addEventListener() {}, removeEventListener() {} },
    setInterval() { return 1; }, clearInterval() {},
    setTimeout() { return 1; }, clearTimeout() {},
  });
  for (const script of scripts) script.runInContext(context);
  const run = code => vm.runInContext(code, context);
  run('Math.random = () => 0.5;');
  return { run, setPage: page => { activePage = page; } };
}

test('给前台先排班时保留初始菜单，排好后厨时保留可做的菜', () => {
  const { run } = loadGame();
  run(`
    characters[0].current.task = 'front';
    syncMenuWithKitchen();
    assert.equal(state.menu.join(','), 'rice,miso,congyou');

    characters[1].current.task = 'kitchen';
    syncMenuWithKitchen();
    assert.equal(state.menu.join(','), 'rice,miso');
  `);
});

test('餐厅排班后同岗分开站，剩一人回到台面中间', () => {
  const { run } = loadGame();
  run(`
    changeTask('kokono', 'kitchen');
    changeTask('chisato', 'kitchen');
    const kitchen = characters.filter(c => c.current.task === 'kitchen');
    const center = STATION_SPOTS.kitchen.x;
    assert.ok(kitchen[0].current.position.x < center);
    assert.ok(kitchen[1].current.position.x > center);
    assert.match(document.getElementById('layer-chars').innerHTML, /shared-station/);
    changeTask('chisato', 'rest');
    assert.equal(kitchen[0].current.position.x, center);
    assert.doesNotMatch(document.getElementById('layer-chars').innerHTML, /shared-station/);
    assert.equal(new Set(CHAIRS.map(c => c.x + ',' + c.y)).size, 8);
    assert.equal(new Set(NIGHT_COMMISSION_SPOTS.map(c => c.x + ',' + c.y)).size, 8);
  `);
});

test('缺岗只待命，同岗共用一个动画层，撤下菜单后收起道具', () => {
  const { run } = loadGame();
  run(`
    const diner = document.getElementById('page-home');
    const people = document.getElementById('layer-chars');
    renderHome();
    assert.equal(diner.innerHTML.match(/class="station-tag"/g).length, 3);
    changeTask('leye', 'front');
    assert.equal(diner.innerHTML.match(/class="station-tag"/g).length, 2);
    assert.doesNotMatch(diner.innerHTML, /＋前台/);
    assert.ok(diner.innerHTML.includes("openStationSchedule('front')"));
    assert.doesNotMatch(diner.innerHTML, /work-fx/);
    changeTask('kokono', 'kitchen');
    changeTask('housaki', 'wash');
    changeTask('chisato', 'kitchen');
    assert.equal(diner.innerHTML.match(/work-fx/g).length, 3);
    assert.equal(diner.innerHTML.match(/class="wok"/g).length, 1);
    assert.match(people.innerHTML, /shared-station helper/);
    assert.doesNotMatch(diner.innerHTML, /station-tag/);
    state.menu = [];
    renderHome();
    assert.doesNotMatch(diner.innerHTML, /work-fx|station-tag/);
    changeTask('leye', 'rest');
    assert.match(diner.innerHTML, /＋前台/);
  `);
});

test('夜班只按夜间委托排班摆道具，返昼恢复收银机、海绵和炒锅', () => {
  const { run } = loadGame();
  run(`
    const diner = document.getElementById('page-home');
    const people = document.getElementById('layer-chars');
    changeTask('leye', 'front');
    changeTask('kokono', 'kitchen');
    changeTask('housaki', 'wash');
    ensureNightState();
    state.night.active = true;
    state.night.assignments = { front: 'kokono', wash: 'leye', buy: 'chisato' };
    renderHome();
    for (const label of ['“前台”', '“洗碗”', '“后厨”']) assert.ok(diner.innerHTML.includes(label));
    assert.doesNotMatch(diner.innerHTML, /station-tag|交涉|善后|批件/);
    assert.match(diner.innerHTML, /receiver/);
    assert.match(diner.innerHTML, /shreds/);
    assert.doesNotMatch(diner.innerHTML, /class="stamp"/);
    assert.match(people.innerHTML, /briefcase/);
    assert.match(people.innerHTML, /kokono_mafia/);
    renderFamily();
    const bedroom = document.getElementById('page-family').innerHTML;
    assert.equal(bedroom.match(/night-sleeper/g).length, 2);
    assert.doesNotMatch(bedroom, /kokono_sleep/);
    state.night.assignments.kitchen = 'housaki';
    renderHome();
    assert.match(diner.innerHTML, /class="stamp"/);
    assert.doesNotMatch(diner.innerHTML, /ticket|scrubber|wok|stove.png|sink.png|counter.png/);
    state.night.active = false;
    renderHome();
    assert.doesNotMatch(diner.innerHTML, /night-desk|receiver|shreds|class="stamp"/);
    assert.doesNotMatch(people.innerHTML, /briefcase|_mafia/);
    for (const prop of ['ticket','scrubber','wok']) assert.ok(diner.innerHTML.includes(prop));
  `);
});

test('卧室区分值班、熟睡和心玖在楼下的剧情，听梦话不加好感，值班聊天只加一次', () => {
  const { run } = loadGame();
  run(`
    ensureNightState();
    state.night.active = true;
    state.night.assignments = { buy: 'chisato' };
    state.night.commissions = [{ isQuestE: true }];
    const room = document.getElementById('page-family');
    renderNightFamily();
    assert.match(room.innerHTML, /3 人入睡 · 2 人外出/);
    assert.match(room.innerHTML, /马桥心玖 · 在楼下/);
    assert.match(room.innerHTML, /梅里千樱梨 · 采购/);
    assert.equal(room.innerHTML.match(/folded-quilt/g).length, 2);
    assert.doesNotMatch(room.innerHTML, /kokono_sleep|chisato_sleep/);
    const resting = characters.find(c => c.id === 'housaki');
    const worker = characters.find(c => c.id === 'chisato');
    const before = [resting.current.affinity, worker.current.affinity];
    nightSleepTalk(resting.id);
    nightTalkToChar(worker.id);
    nightTalkToChar(worker.id);
    assert.equal(resting.current.affinity, before[0]);
    assert.equal(worker.current.affinity, before[1] + 5);
    state.night.commissions = [];
    renderNightFamily();
    assert.match(room.innerHTML, /kokono_sleep/);
    assert.match(room.innerHTML, /听矢仓蓬咲的梦话，今晚已听/);
  `);
});

test('打盹、疲惫和累倒切换现有立绘，累倒优先', () => {
  const { run } = loadGame();
  run(`
    initHomePositions();
    const c = characters.find(person => person.id === 'housaki');
    c.current.energy = 10;
    assert.match(homeMemberHTML(c), /housaki_tired/);
    c.current.activityIndex = 1;
    assert.match(homeMemberHTML(c), /housaki_sleep/);
    c.current.energy = 0;
    assert.match(homeMemberHTML(c), /housaki_exhausted/);
  `);
});

test('派人、取消打工后商店街立刻刷新头像，并保留设备升级入口', () => {
  const { run, setPage } = loadGame();
  setPage('shop');
  run(`
    toggleWorker('ramen', 'chisato');
    const street = document.getElementById('page-shop');
    assert.ok(street.innerHTML.includes('assets/chars/chisato.png'));
    assert.ok(street.innerHTML.includes('openEquipExchange()'));
    toggleWorker('ramen', 'chisato');
    assert.ok(!street.innerHTML.includes('assets/chars/chisato.png'));
  `);
});

test('剧情补全、回看和跳过各自生效，跨章只在最后回调一次', () => {
  const { run } = loadGame();
  run(`
    const first = {id:'a', lines:[{text:'开场演示'},{who:'蕾叶',say:'（好）',instant:true}]};
    const second = {id:'b', lines:[{text:'敲门',auto:900}]};
    let ended = 0;
    playCutscenes([first, second], () => ended++);
    skipCutscene();
    assert.equal(cutscene.visible, 1);
    advanceCutscene();
    assert.equal(stageNode('shown').textContent, '开场演示');
    assert.equal(cutscene.index, 0);
    advanceCutscene();
    assert.equal(stageNode('root').dataset.mode, '独白');
    advanceCutscene();
    assert.equal(chapterRead('a'), true);
    assert.equal(cutscene.canSkip, false);
    toggleCutsceneHistory();
    advanceCutscene();
    assert.equal(cutscene.history.length, 3);
    assert.equal(ended, 0);
    toggleCutsceneHistory();
    advanceCutscene();
    advanceCutscene();
    assert.equal(ended, 1);
    playCutscenes([first, {id:'c',skippable:true,lines:[{text:'累趴'}]}], () => ended++);
    skipCutscene();
    assert.equal(cutscene.id, 'c');
    skipCutscene();
    assert.equal(ended, 2);
    assert.equal(cutscene, null);
  `);
});

test('心玖优先换表情，其他人缺图时加特效，下一句恢复原立绘', () => {
  const { run } = loadGame();
  run(`
    playCutscene({lines:[
      {cast:{left:'leye',right:'kokono_2'},who:'蕾叶',say:'啊',emotion:'无语',reaction:'无语'},
      {who:'心玖',say:'嗯'},
      {who:'心玖',say:'唔',emotion:'黑脸'},
    ]});
    assert.equal(cutscene.drawn.left,'leye');
    assert.equal(stageNode('left').dataset.emotion,'无语');
    assert.match(stageNode('mark-left').innerHTML, /svg/);
    assert.equal(cutscene.drawn.right,'kokono');
    assert.equal(stageNode('right').dataset.emotion,'');
    assert.equal(stageNode('right').dataset.role,'listening');
    advanceCutscene();
    assert.equal(cutscene.drawn.right,'kokono_2');
    assert.equal(stageNode('mark-left').innerHTML,'');
    advanceCutscene();
    assert.equal(stageNode('right').dataset.emotion,'黑脸');
    assert.equal(cutscene.drawn.right,'kokono_2');
  `);
});

test('试映可跨句还原站位、听者反应和黑场，不记录已读', () => {
  const { run } = loadGame();
  run(`
    const script = OPENING_LIVING_SCRIPT;
    playCutscene(script, null, {preview:true});
    previewCutsceneLine(script.lines.findIndex(l => l.reaction === '震惊'));
    assert.equal(stageNode('left').dataset.emotion,'兴奋');
    assert.equal(stageNode('right').dataset.emotion,'震惊');
    previewCutsceneLine(script.lines.length - 1);
    assert.ok(stageNode('left').hidden && stageNode('right').hidden);
    advanceCutscene();
    advanceCutscene();
    assert.equal(cutscene,null);
    assert.equal(chapterRead(script.id),false);
  `);
});

test('减少动态效果下所有正式过场、极道任务都能逐句走完', () => {
  const { run } = loadGame();
  run(`
    window.matchMedia = () => ({matches:true});
    const scripts = [OPENING_LIVING_SCRIPT, OPENING_BEDROOM_SCRIPT, ZAOJIE_SCRIPT,
      LOAN_CLEAR_SCRIPT, BANKRUPT_SCRIPT, SUCCESS_SCRIPT,
      ...MAFIA_QUESTS.map(q => ({ lines: MAFIA_QUESTS_SCRIPTS[q.id] })), GODFATHER_ENDING_SCRIPT];
    playCutscenes(scripts);
    for (const script of scripts) {
      assert.ok(cutscene.id && !chapterRead(cutscene.id));
      for (const line of script.lines) {
        assert.equal(stageNode('shown').textContent,line.say ?? line.text ?? '');
        advanceCutscene();
      }
      assert.ok(chapterRead(chapterInfo(script).id));
    }
    assert.equal(cutscene,null);
  `);
});

test('卧室撞飞前保留被子，撞后清场，极道梦醒换回日常立绘', () => {
  const { run } = loadGame();
  run(`
    playCutscene(OPENING_BEDROOM_SCRIPT,null,{preview:true});
    previewCutsceneLine(1);
    assert.match(stageNode('vignette').innerHTML,/kokono_sleep/);
    previewCutsceneLine(2);
    assert.match(stageNode('vignette').innerHTML,/cs-runner/);
    assert.match(stageNode('vignette').innerHTML,/cs-sleeper/);
    assert.ok(cutscene.auto >= 2000);
    advanceCutscene();
    assert.equal(stageNode('vignette').innerHTML,'');
    playCutscene({lines:MAFIA_QUESTS_SCRIPTS[0]},null,{preview:true});
    previewCutsceneLine(1);
    assert.match(stageNode('center').innerHTML,/sprites.chisato_mafia/);
    playCutscene(GODFATHER_ENDING_SCRIPT,null,{preview:true});
    previewCutsceneLine(3);
    assert.equal(cutscene.drawn.center,'leye_mafia');
    previewCutsceneLine(cutscene.script.lines.length-1);
    assert.equal(cutscene.drawn.center,'kokono');
  `);
});

test('三种劳累和五种累趴逐句有动作，所有引用的小人图片都存在', () => {
  const { run } = loadGame();
  const files = run(`
    const paths = new Set();
    let total = 0;
    for (const type of ['tired','exhausted']) for (const id of Object.keys(STORY[type])) {
      const scene = fatigueScene(id,type);
      total++;
      assert.equal(scene.lines.length,FATIGUE_BEATS[type][id].length);
      for (const line of scene.lines) {
        const html = vignetteHTML(line);
        assert.match(html,/cs-patient/);
        for (const [,src] of html.matchAll(/src="([^"]+)"/g)) paths.add(src);
      }
    }
    assert.equal(total,8);
    [...paths];
  `);
  for (const file of files) assert.ok(fs.existsSync(path.join(root,file)),file);
});

test('多人同周累趴在账单上都有记录，整组跳过只接一次后续流程', () => {
  const { run } = loadGame();
  run(`
    let continued = 0;
    maybeStartNightBusiness = () => continued++;
    const [a,b] = characters;
    a.current.task = 'front';
    b.current.task = 'kitchen';
    characters[2].current.task = 'wash';
    a.current.energy = getTaskEnergyCost(a);
    b.current.energy = getTaskEnergyCost(b) + 1;
    doSettle();
    const bill = document.getElementById('modal-text').innerHTML;
    assert.match(bill,/蕾叶累趴/);
    assert.match(bill,/心玖累趴/);
    const balance = state.cash;
    document.getElementById('modal-btn').onclick();
    assert.ok(cutscene.title.startsWith('结算'));
    skipCutscene();
    assert.deepEqual([...new Set(cutscene.script.lines.map(l=>l.patient))],['leye','kokono']);
    assert.equal(a.current.task,'rest');
    assert.equal(b.current.task,'rest');
    skipCutscene();
    skipCutscene();
    assert.equal(continued,1);
    assert.equal(state.cash,balance);
    assert.equal(state.ledger.length,1);
  `);
});

test('夜班失败追加扣到零只播一次累趴，跳过后正常收工', () => {
  const { run } = loadGame();
  run(`
    ensureNightState();
    let ended = 0;
    nightCallback = () => ended++;
    const c = characters[2];
    c.current.energy = 23;
    Object.assign(state.night,{active:true,phase:'taking',commissions:[
      {id:'late',assignee:c.id,status:'pending',energyCost:20,successRate:0,
       failPenalty:{energyPenalty:4,reputationDelta:0,moneyPenalty:0}}
    ]});
    acceptCommission('late');
    assert.equal(c.current.energy,0);
    assert.equal(nightFatigue().length,1);
    finishNight();
    assert.equal(cutscene.script.lines[0].condition,'exhausted');
    assert.equal(nightFatigue().length,0);
    skipCutscene();
    assert.equal(ended,1);
  `);
});

test('好感剧情蕾叶独白，其他人双人出镜，已读跳过仍只给一次奖励', () => {
  const { run } = loadGame();
  run(`
    const story = AFFINITY_STORIES.leye[0];
    const before = characters[0].traits.energyMax;
    const solo = affinityScene('leye',story);
    assert.equal(solo.lines[1].mode,'独白');
    assert.equal(solo.lines[1].cast.center,'leye');
    assert.equal(affinityScene('kokono',AFFINITY_STORIES.kokono[0]).lines[0].cast.left,'leye');
    chapterRead(solo.id,true);
    startAffinityFlow([{story,charId:'leye'}]);
    skipCutscene();
    skipCutscene();
    assert.equal(characters[0].traits.energyMax,before+10);
    assert.deepEqual([...state.seenAffinityStories],['leye_20']);
  `);
});

test('长对白分页保留全部文字，翻页时保留原动作，回看不泄露后文', () => {
  const { run } = loadGame();
  run(`
    const message = '今天准备营业！盛大开业。明天也要加油！';
    const fits = value => value.length <= 10;
    const chunks = splitDialogue(message,fits);
    assert.ok(chunks.length >= 2 && chunks.every(fits));
    assert.equal(chunks.join(''),message);
    assert.equal(chunks[0],'今天准备营业！');
    fitsDialogueBox = fits;
    let finished = 0;
    playCutscene({id:'pages',lines:[{portrait:'leye',who:'蕾叶',say:message,emotion:'兴奋',instant:true}]},()=>finished++);
    const drawn = cutscene.drawn;
    for (let i=0;i<chunks.length;i++) {
      assert.equal(cutscene.index,0);
      assert.equal(cutscene.page,i);
      assert.equal(cutscene.drawn,drawn);
      assert.equal(cutscene.history.length,1);
      assert.equal(cutscene.history[0].text,chunks.slice(0,i+1).join(''));
      assert.equal(stageNode('shown').textContent,chunks[i]);
      assert.equal(chapterRead('pages'),false);
      advanceCutscene();
    }
    assert.equal(finished,1);
    assert.equal(chapterRead('pages'),true);
  `);
});

test('宁月两种造型和劳累状态都不叠汗，心玖自带汗的立绘不重复叠加', () => {
  const { run } = loadGame();
  run(`
    for(const mafia of [true,false]) {
      for(const mood of ['心虚','冷汗']) assert.equal(actorExpression('ningetsu',mood,mafia).emotion,'');
    }
    const n = characters.find(c=>c.id==='ningetsu');
    n.current.energy = 12;
    assert.doesNotMatch(homeMemberHTML(n) + workerEffect(n,'front'),/sweat/);
    assert.match(tiredMark(n),/drowsy/);
    const story = AFFINITY_STORIES.ningetsu.find(s => s.at===60);
    assert.equal(story.lines.at(-1).emotion,undefined);
    playCutscene({lines:[{portrait:'kokono',emotion:'冷汗',say:'嗯'}]});
    assert.equal(stageNode('mark-center').innerHTML,'');
    for(const c of characters) {
      for (const key of [c.id,c.id+'_mafia']) assert.match(portraitLayout(key),/--pivot:/);
    }
  `);
});

test('劳累和累趴只在对白出前景说话人，餐馆沿用已升级设备且没有排班按钮', () => {
  const { run } = loadGame();
  run(`
    state.stationUpgrades.front = 2;
    for(const type of ['tired','exhausted']) for(const id of Object.keys(STORY[type])) {
      const script = fatigueScene(id,type);
      playCutscene(script,null,{preview:true});
      for(const [i,line] of script.lines.entries()) {
        previewCutsceneLine(i);
        assert.equal(stageNode('right').hidden,!line.who);
        if (line.who) assert.equal(cutscene.drawn.right,speakerId(line));
        assert.match(stageNode('vignette').innerHTML,/cs-patient/);
        if(id==='leye'||id==='kokono') {
          assert.match(stageNode('bg').innerHTML,/station front" data-level="2"/);
          assert.doesNotMatch(stageNode('bg').innerHTML,/<button/);
        }
      }
    }
  `);
});

test('餐馆剧情可复用无按钮的餐厅布景，预加载的图片都有对应文件', () => {
  const { run } = loadGame();
  run(`
    playCutscene(ZAOJIE_SCRIPT);
    const scene = document.getElementById('cs-bg').innerHTML;
    assert.match(scene, /cutscene-diner/);
    assert.match(scene, /diner-table/);
    assert.doesNotMatch(scene, /<button/);
  `);
  for (const file of run('buildPreloadList()')) assert.ok(fs.existsSync(path.join(root, file)), file);
});

test('家人各有座位，茶几互动不改聊天、精力和好感，外出的家人不会参与', () => {
  const { run, setPage } = loadGame();
  setPage('family');
  run(`
    initHomePositions();
    assert.equal(new Set(characters.map(c => c.current.position.x + ',' + c.current.position.y)).size, 5);
    characters[0].current.task = 'front';
    characters[3].current.energy = 0;
    renderFamily();
    const before = collectSaveData();
    shareAtHome('orange');
    assert.equal(characters[0].current.sharedItem, null);
    assert.equal(characters[1].current.sharedItem, 'orange');
    assert.equal(characters[2].current.sharedItem, 'orange');
    assert.equal(characters[3].current.sharedItem, null);
    const after = collectSaveData();
    assert.deepEqual({ ...after, timestamp: before.timestamp }, before);
    tickHomeChars(7000);
    assert.equal(characters[2].current.sharedItem, null);
    assert.equal(homeActivity(characters[2]).id, 'nap');
    characters.forEach(c => c.current.task = 'work');
    renderFamily();
    assert.match(document.getElementById('page-family').innerHTML, /大家都在外面忙/);
  `);
});

test('手绘顾客等比显示并沿用原对话，已有贴图和换表情的顾客继续使用图片', () => {
  const { run } = loadGame();
  run(`
    const guests = ['worker','student','granny','critic','zhulaoban','master','banquet_client'];
    for (const id of guests) {
      const art = guestArtHTML(id);
      assert.match(art, /preserveAspectRatio="xMidYMax meet"/);
      assert.doesNotMatch(art, /undefined/);
      assert.ok(avatarHTML(id, 'customers', 64).includes(art));
    }
    state.customers = ['worker', 'bassist', 'cat', 'kid'].map(id => {
      const def = CUSTOMERS.find(c => c.id === id);
      return createCustomerFromTemplate(def, def.type === 'special');
    });
    state.customers[2].visual = 'happy';
    updateCustomersDOM();
    const seats = document.getElementById('layer-customers').children;
    assert.ok(seats[0].innerHTML.includes(guestArtHTML('worker')));
    assert.ok(seats[1].innerHTML.includes('bassist.png'));
    assert.ok(seats[2].innerHTML.includes('cat_happy.png'));
    assert.ok(seats[3].innerHTML.includes('kid.png'));
    seats[0].onclick();
    assert.ok(state.customers[0].talked);
    assert.match(document.getElementById('modal-text').innerHTML, /上班族/);
  `);
});

test('营业后入座才上菜，离席收碗，节日和升级能改变布景', () => {
  const { run } = loadGame();
  run(`
    const dish = { dataset: { seat: 'c1' } };
    const room = { querySelectorAll: () => [dish] };
    state.customers = [{ chairId: 'c1', phase: 'seated' }];
    updateServings(room);
    assert.equal(dish.dataset.dish, state.menu[0]);
    state.customers = [];
    updateServings(room);
    assert.equal(dish.dataset.dish, '');
    state.seasonalEvent = SEASONAL_EVENTS.find(e => e.id === 'holiday');
    state.stationUpgrades.wash = 2;
    renderHome();
    const roomHTML = document.getElementById('page-home').innerHTML;
    assert.match(roomHTML, /lantern/);
    assert.match(roomHTML, /★★/);
    assert.match(roomHTML, /葱油饼/);
  `);
});

test('设备保留原价和每级承载加成，三级外观各不相同，满级不能再扣款', () => {
  const { run } = loadGame();
  run(`
    const prices = { stove: 30000, dishwasher: 20000, pos: 25000 };
    assert.equal(upgradeEquipment('stove'), false);
    assert.equal(upgradeEquipment('missing'), false);
    state.cash = 300000;
    for (const up of STATION_UPGRADES) {
      const { station, id } = up;
      characters[0].current.task = station;
      const base = STATION_CAPACITY[station] * getEffectivePositionBonus(characters[0], station);
      const looks = new Set([equipmentHTML(station, 0)]);
      const before = state.cash;
      for (let lv = 1; lv <= 3; lv++) {
        assert.equal(upgradeEquipment(id), true);
        assert.equal(getStationCapacity(station), Math.round(base * (1 + lv * .3)));
        looks.add(equipmentHTML(station, state.stationUpgrades[station]));
      }
      assert.equal(looks.size, 4);
      assert.equal(upgradeEquipment(id), false);
      assert.equal(state.cash, before - prices[id] * 3);
    }
  `);
});

test('双人一炒一蒸，手洗交接和机洗三碗一摞。累倒后恢复单人动作', () => {
  const { run } = loadGame();
  run(`
    ['front','wash','kitchen','wash','kitchen'].forEach((task,i) => characters[i].current.task = task);
    const page = document.getElementById('page-home');
    updateWorkPositions();
    for (let level = 0; level <= 3; level++) {
      state.stationUpgrades.wash = state.stationUpgrades.kitchen = level;
      renderHome();
      assert.equal(page.innerHTML.match(/class="wok"/g).length, 1);
      assert.equal(page.innerHTML.match(/class="steamer"/g).length, 1);
      assert.equal(page.innerHTML.includes('dish-relay'), level < 3);
      assert.equal((page.innerHTML.match(/washer-bowl/g) || []).length, level === 3 ? 6 : 0);
    }
    state.stationUpgrades.wash = 1;
    characters[3].current.energy = characters[4].current.energy = 0;
    updateWorkPositions();
    renderHome();
    assert.doesNotMatch(page.innerHTML, /steamer|dish-relay|washer-bowl/);
    assert.match(page.innerHTML, /scrubber/);
    assert.equal(characters[2].current.position.x, STATION_SPOTS.kitchen.x);
    assert.equal(characters[1].current.position.x, STATION_SPOTS.wash.x);
  `);
});

test('三级洗碗改为传送带，夜班不受影响，前台与灶台按级别换装', () => {
  const { run } = loadGame();
  run(`
    assert.match(equipmentHTML('front', 0), /counter.png/);
    assert.match(equipmentHTML('front', 3), />家</);
    assert.equal(equipmentHTML('wash', 1).match(/sink-tap/g).length, 2);
    assert.match(equipmentHTML('wash', 2), /dish-rack/);
    assert.equal(equipmentHTML('kitchen', 1).match(/class="burner"/g).length, 3);
    for (const lv of [2, 3]) {
      const stove = equipmentHTML('kitchen', lv);
      assert.equal(stove.match(/class="burner"/g).length, 4);
      assert.match(stove, /range-hood/);
    }
    ['front','wash','kitchen'].forEach((job,i) => { characters[i].current.task = job; });
    const page = document.getElementById('page-home');
    state.stationUpgrades.wash = 2;
    renderHome();
    assert.match(page.innerHTML, /scrubber/);
    state.stationUpgrades.wash = 3;
    renderHome();
    assert.match(page.innerHTML, /tray-in/);
    assert.match(page.innerHTML, /tray-out/);
    assert.doesNotMatch(page.innerHTML, /scrubber|clean-plate|suds/);
    ensureNightState();
    state.night.active = true;
    state.night.assignments = { wash: characters[1].id };
    renderHome();
    assert.match(page.innerHTML, /shreds/);
    assert.doesNotMatch(page.innerHTML, /tray-in|scrubber/);
  `);
});

test('交易所跨分类试搭不改实际餐厅，钱不够时整单取消，已购款可免费换回', () => {
  const { run } = loadGame();
  run(`
    const before = JSON.stringify(state.dinerFit);
    openEquipExchange();
    fitTab('room');
    tryStyle('palace');
    fitTab('table');
    tryStyle('jade');
    assert.equal(quoteFit(fitting.selection).cost, 58000);
    assert.match(document.getElementById('modal-text').innerHTML, /还差 48000 金/);
    checkoutFit();
    assert.equal(state.cash, 10000);
    assert.equal(JSON.stringify(state.dinerFit), before);
    state.cash = 58000;
    checkoutFit();
    assert.equal(state.cash, 0);
    assert.deepEqual(state.dinerFit.equipped, { room: 'palace', table: 'jade', chair: 'plastic' });
    ensureNightState();
    for (const night of [true, false]) {
      state.night.active = night;
      renderHome();
      const scene = document.getElementById('page-home').innerHTML;
      assert.match(scene, /data-room="palace"/);
      assert.equal(scene.match(/data-table="jade"/g).length, 4);
      assert.equal(scene.match(/data-chair="plastic"/g).length, 8);
    }
    tryStyle('folding');
    checkoutFit();
    assert.equal(state.dinerFit.equipped.room, 'palace');
    assert.equal(fitBonus().priceUp, 0);
    tryStyle('jade');
    checkoutFit();
    assert.equal(fitBonus().priceUp, 6);
    assert.equal(state.cash, 0);
    assert.equal(state.dinerFit.owned.length, 5);
    tryStyle('pine');
    openEquipExchange('table');
    assert.equal(fitting.selection.table, 'jade');
  `);
});

test('全部 64 种搭配可独立结账和显示，重复选择不扣款', () => {
  const { run } = loadGame();
  run(`
    state.cash = 400000;
    const scenes = new Set();
    for (const room of DINER_STYLES.room.items)
      for (const table of DINER_STYLES.table.items)
        for (const chair of DINER_STYLES.chair.items) {
          const selection = { room: room.id, table: table.id, chair: chair.id };
          applyDinerFit(selection);
          assert.deepEqual(state.dinerFit.equipped, selection);
          assert.equal(quoteFit(selection).cost, 0);
          assert.equal(applyDinerFit(selection), false);
          scenes.add(dinerSceneryHTML());
        }
    assert.equal(scenes.size, 64);
    assert.equal(state.dinerFit.owned.length, 12);
    const allPrices = Object.values(DINER_STYLES).flatMap(slot => slot.items).reduce((n,i) => n + i.price, 0);
    assert.equal(state.cash, 400000 - allPrices);
  `);
});

test('装修只加成当前营业，周结算与预估一致，换回原装不改历史账本', () => {
  const { run } = loadGame();
  run(`
    characters[0].current.task = 'front';
    characters[1].current.task = 'kitchen';
    characters[2].current.task = 'wash';
    characters[4].current.task = 'buy';
    syncMenuWithKitchen();
    const before = calculateBusiness(true);
    assert.ok(applyDinerFit({room:'wood', table:'pine', chair:'spindle'}));
    assert.equal(state.cash, 800);
    const estimate = calculateBusiness(true);
    assert.equal(estimate.traffic, before.traffic * 1.04);
    assert.equal(estimate.unitPrice, before.unitPrice * 1.02);
    assert.equal(calculateBusiness(false).revenue, 0);
    assert.equal(estimate.capBottleneck, before.capBottleneck);
    doSettle();
    assert.equal(state.lastProfit, Math.round(estimate.profit));
    assert.equal(state.ledger[0].revenue, Math.round(estimate.revenue));
    assert.ok(applyDinerFit(restoreDinerFit().equipped));
    assert.equal(fitBonusText(fitBonus()), '');
    assert.equal(fitBonusText(state.ledger[0].renovation), '客流 +4% · 客单价 +2%');
    renderLedger();
    assert.ok(document.getElementById('page-ledger').innerHTML.includes('客流 +4% · 客单价 +2%'));
  `);
});

test('装修与设备随 V2 存档恢复，旧档、未知款式和未购款回退到原装', () => {
  const { run } = loadGame();
  run(`
    state.cash = 90000;
    upgradeEquipment('pos');
    applyDinerFit({room:'palace', table:'gingham', chair:'mint'});
    applyDinerFit({...state.dinerFit.equipped, chair:'plastic'});
    const key = exportSaveString();
    resetGame();
    assert.deepEqual(state.dinerFit, restoreDinerFit());
    assert.ok(importSaveString(key));
    assert.equal(state.stationUpgrades.front, 1);
    assert.equal(state.dinerFit.equipped.room, 'palace');
    assert.equal(state.dinerFit.equipped.chair, 'plastic');
    assert.ok(state.dinerFit.owned.includes('mint'));
    assert.equal(quoteFit({...state.dinerFit.equipped, chair:'mint'}).cost, 0);
    const old = collectSaveData();
    delete old.state.dinerFit;
    assert.ok(applySaveData(old));
    assert.deepEqual(state.dinerFit, restoreDinerFit());
    old.state.dinerFit = {owned:['wood','wood','missing'],equipped:{room:'wood',chair:'velvet',table:'missing'}};
    assert.ok(applySaveData(old));
    assert.deepEqual(state.dinerFit.equipped, {room:'wood',chair:'plastic',table:'folding'});
    assert.equal(state.dinerFit.owned.length, 4);
  `);
});

test('单件试摆和整套试搭分开结账，重复摆放、收纳不扣款', () => {
  const { run } = loadGame();
  run(`
    openEquipExchange('room');
    tryStyle('wood');
    fitTab('decor');
    tryDecor('aquarium');
    const modal = document.getElementById('modal-text');
    assert.match(modal.innerHTML, /摆出后 · 超载损失 -20%/);
    assert.doesNotMatch(dinerSceneryHTML(), /tank-fish/);
    assert.equal(state.cash, 10000);
    checkoutDecor('aquarium', false);
    assert.equal(state.cash, 3200);
    assert.equal(fitBonus().relief, 0);
    assert.equal(state.dinerFit.equipped.room, 'original');
    assert.equal(fitting.selection.room, 'wood');
    tryDecor('aquarium');
    checkoutDecor('aquarium', true);
    assert.match(dinerSceneryHTML(), /tank-fish/);
    tryDecor('aquarium');
    assert.match(modal.innerHTML, /收起后 · 无/);
    assert.equal(fitBonus().relief, 20);
    checkoutDecor('aquarium', false);
    assert.equal(setDinerDecor('aquarium', false), false);
    assert.equal(setDinerDecor('luckyCat', true), false);
    assert.equal(setDinerDecor('missing', true), false);
    assert.equal(state.cash, 3200);
    assert.equal(fitBonusText(fitBonus()), '');
    ensureNightState();
    state.night.active = true;
    assert.equal(setDinerDecor('landscape', true), false);
    assert.equal(state.cash, 3200);
  `);
});

test('四件装饰可共存，摆设与库存分别读档，不重复计算或摆出未购买装饰', () => {
  const { run } = loadGame();
  run(`
    state.cash = 14800;
    for (const d of DINER_DECOR) assert.ok(setDinerDecor(d.id, true));
    assert.equal(state.cash, 0);
    assert.deepEqual(fitBonus(), {traffic:4,priceUp:3,relief:20});
    renderHome();
    const home = document.getElementById('page-home');
    for (const d of DINER_DECOR) assert.ok(home.innerHTML.includes('ornament ' + d.id));
    assert.ok(setDinerDecor('landscape', false));
    const code = exportSaveString();
    resetGame();
    assert.ok(importSaveString(code));
    assert.deepEqual(fitBonus(), {traffic:4,priceUp:1,relief:20});
    assert.match(dinerSceneryHTML(), /wall-clock/);
    assert.ok(setDinerDecor('landscape', true));
    assert.equal(state.cash, 0);
    const restored = restoreDinerFit({ owned:['aquarium','aquarium','xxx'], displayed:['xxx','aquarium','aquarium','luckyCat'] });
    assert.deepEqual(restored.displayed, ['aquarium']);
    assert.deepEqual(restoreDinerFit({owned:['wood']}).displayed, []);
  `);
});

test('金鱼缸只减免超载损失，预估与周结算一致，收起不改历史', () => {
  const { run } = loadGame();
  run(`
    ['front','kitchen','wash','buy'].forEach((job,i) => characters[i].current.task = job);
    syncMenuWithKitchen();
    assert.ok(getRestaurantReadiness().isOpen);
    state.tempTrafficBonus = 10;
    const before = calculateBusiness(true);
    assert.ok(before.overloadPenalty > 0);
    assert.ok(setDinerDecor('aquarium', true));
    const after = calculateBusiness(true);
    assert.equal(after.traffic, before.traffic);
    assert.equal(after.overloadPenalty, before.overloadPenalty * .8);
    assert.ok(after.revenue > before.revenue);
    doSettle();
    assert.equal(state.ledger[0].revenue, Math.round(after.revenue));
    setDinerDecor('aquarium', false);
    assert.equal(fitBonus().relief, 0);
    assert.equal(state.ledger[0].renovation.relief, 20);
  `);
});

test('家庭的书页在封面内侧，笔记用铅笔，新招牌用横幅', () => {
  const { run } = loadGame();
  run(`
    const prop = (id, index) => homePropHTML(HOME_SEATS[id].activities[index]);
    for (const id of ['leye','kokono']) {
      const html = prop(id, 0);
      assert.match(html, /inner-leaf/);
      assert.ok(html.indexOf('inner-leaf') < html.indexOf('--cover'));
    }
    assert.match(prop('ningetsu', 1), /pencil/);
    assert.match(prop('chisato', 1), /千樱梨联盟/);
    assert.doesNotMatch(prop('chisato', 1) + prop('ningetsu', 1), /inner-leaf/);
  `);
});

test('心玖算水电费独用计算器，受赠和累倒会中断动作，其他手机活动不变', () => {
  const { run } = loadGame();
  run(`
    initHomePositions();
    const k = characters.find(c => c.id === 'kokono');
    const cash = state.cash;
    k.current.activityIndex = 1;
    const bill = homeMemberHTML(k);
    assert.match(bill, /data-activity="calculator"/);
    assert.match(bill, /bill-digits/);
    assert.match(bill, /bill-keys/);
    assert.doesNotMatch(bill, /data-activity="phone"/);
    assert.equal(HOME_SEATS.housaki.activities[0].id, 'phone');
    k.current.sharedItem = 'tea';
    assert.doesNotMatch(homeMemberHTML(k), /bill-keys/);
    k.current.sharedItem = null;
    k.current.energy = 0;
    assert.doesNotMatch(homeMemberHTML(k), /bill-keys/);
    assert.equal(state.cash, cash);
  `);
});

test('家具店独立于打工和设备。试摆不扣款，购买、收纳、旧档互不串货', () => {
  const { run } = loadGame();
  run(`
    for (const mafia of [false,true]) {
      state.isMafia = mafia;
      renderShop();
      const street = document.getElementById('page-shop').innerHTML;
      assert.match(street, /openFurnitureShop\(\)/);
      assert.match(street, /openEquipExchange/);
    }
    state.isMafia = false;
    const modal = document.getElementById('modal-text');
    state.cash = 3200;
    openFurnitureShop();
    tryFurniture('tv');
    assert.match(modal.innerHTML, /item-tv/);
    assert.equal(state.cash, 3200);
    assert.equal(state.homeFurniture.owned.length, 0);
    orderFurniture('tv', false);
    assert.equal(state.cash, 0);
    assert.equal(state.homeFurniture.displayed.length, 0);
    assert.equal(setHomeFurniture('shelf', true), false);
    assert.equal(setHomeFurniture('aquarium', true), false);
    assert.ok(setHomeFurniture('tv', true));
    assert.equal(setHomeFurniture('tv', true), false);
    assert.deepEqual(state.dinerFit, restoreDinerFit());
    const code = exportSaveString();
    resetGame();
    assert.ok(importSaveString(code));
    assert.deepEqual(state.homeFurniture, {owned:['tv'],displayed:['tv']});
    assert.ok(setHomeFurniture('tv', false));
    assert.equal(state.cash, 0);
    const saved = collectSaveData();
    saved.state.homeFurniture.displayed = ['fan','ghost'];
    assert.ok(applySaveData(saved));
    assert.deepEqual(state.homeFurniture, {owned:['tv'],displayed:[]});
    delete saved.state.homeFurniture;
    assert.ok(applySaveData(saved));
    assert.deepEqual(state.homeFurniture, {owned:[],displayed:[]});
  `);
});

test('家庭愿望从试摆到购买、收纳、重看只奖励一次，每周聊天和好感事件照常', () => {
  const { run } = loadGame();
  run(`
    initHomePositions();
    const modal = document.getElementById('modal-text');
    const back = document.getElementById('modal-btn');
    const [leye, kokono, housaki, chisato, ningetsu] = characters;
    assert.deepEqual(wishProgress(), {done:0,total:5,unread:0});
    openWishBook();
    for (const c of characters) assert.ok(modal.innerHTML.includes(FAMILY_WISHES[c.id].want));
    state.cash = 0;
    openFurnitureShop(false,'shelf');
    orderFurniture('shelf',true);
    assert.equal(wishProgress().done,0);
    assert.equal(housaki.current.affinity,0);
    state.cash = 1900;
    housaki.current.affinity = 15;
    assert.equal(wishLine(housaki), FAMILY_WISHES.housaki.want);
    orderFurniture('shelf',false);
    assert.equal(state.cash,0);
    assert.ok(modal.innerHTML.includes(WISH_SCENES.shelf.title));
    assert.deepEqual(wishProgress(), {done:2,total:5,unread:0});
    assert.equal(wishLine(housaki), FAMILY_WISHES.housaki.stored);
    assert.equal(wishLine(ningetsu), FAMILY_WISHES.ningetsu.stored);
    assert.deepEqual(characters.map(c=>c.current.affinity),[0,0,20,0,5]);
    assert.ok(checkAffinityTriggers().some(x => x.charId === housaki.id && x.story.at === 20));
    assert.ok(characters.every(c=>!c.current.talkedThisWeek));
    back.onclick();
    assert.match(modal.innerHTML,/furniture-catalog/);
    for (const display of [true,false,true]) {
      assert.ok(setHomeFurniture('shelf',display));
      showWishScene('shelf');
      assert.doesNotMatch(modal.innerHTML,/wish-reward/);
    }
    assert.equal(wishLine(housaki), FAMILY_WISHES.housaki.using);
    assert.deepEqual(characters.map(c=>c.current.affinity),[0,0,20,0,5]);
    Math.random = () => 0;
    talkToChar(ningetsu.id);
    assert.ok(modal.innerHTML.includes(FAMILY_WISHES.ningetsu.using));
    talkToChar(ningetsu.id);
    assert.equal(ningetsu.current.affinity,10);
    assert.equal(familyChatLine(leye),FAMILY_WISHES.leye.want);
    Math.random = () => .8;
    assert.ok(STORY.talk[kokono.name].includes(familyChatLine(kokono)));
  `);
});

test('小剧场解锁、已读与对局记忆随存档往返，旧档不重发好感，清理无效记录', () => {
  const { run } = loadGame();
  run(`
    initHomePositions();
    for (const f of HOME_FURNITURE) {
      assert.ok(setHomeFurniture(f.id,true));
      showWishScene(f.id);
    }
    assert.deepEqual(wishProgress(),{done:5,total:5,unread:0});
    assert.ok(characters.every(c=>c.current.affinity===5));
    useFurniture('shelf');
    assert.ok(!wishSceneUnlocked('notebook'));
    useFurniture('shelf');
    assert.ok(wishSceneUnlocked('notebook'));
    useFurniture('tv');
    assert.ok(!wishSceneUnlocked('rematch'));
    setHomeFurniture('tv',false);
    assert.equal(state.familyMemories.match,null);
    setHomeFurniture('tv',true);
    useFurniture('tv');
    tickHomeChars(5600);
    assert.ok(wishSceneUnlocked('rematch'));
    assert.equal(wishProgress().unread,2);
    showWishScene('notebook');
    const code = exportSaveString();
    resetGame();
    assert.equal(wishProgress().done,0);
    assert.ok(importSaveString(code));
    assert.deepEqual(wishProgress(),{done:5,total:5,unread:1});
    assert.equal(state.familyMemories.match.winner,'housaki');
    assert.ok(characters.every(c=>!c.current.sharedItem && c.current.affinity===5));
    let rolls = [0,.99,0,.99];
    Math.random = () => rolls.shift();
    assert.equal(familyChatLine(characters[2]),TV_REACTIONS.housaki.win);
    assert.equal(familyChatLine(characters[3]),TV_REACTIONS.chisato.lose);
    Math.random = () => .5;
    const legacy = collectSaveData();
    delete legacy.state.familyMemories;
    assert.ok(applySaveData(legacy));
    assert.deepEqual(wishProgress(),{done:5,total:5,unread:4});
    setHomeFurniture('tv',false);
    setHomeFurniture('tv',true);
    assert.ok(characters.every(c=>c.current.affinity===5));
    legacy.state.familyMemories = {seen:['bad','fan','fan'], readers:['bad','leye'],match:{players:['leye','leye'],winner:'leye'}};
    assert.ok(applySaveData(legacy));
    assert.deepEqual(state.familyMemories,{seen:['fan'],readers:[],match:null});
  `);
});

test('家具自动互动、手动切换和收起，避开外出、睡眠和累倒，保留茶几与夜班', () => {
  const { run } = loadGame();
  run(`
    initHomePositions();
    for (const f of HOME_FURNITURE) assert.ok(setHomeFurniture(f.id,true));
    assert.equal(state.cash,3020);
    characters[0].current.task = 'front';
    characters[1].current.energy = 0;
    characters[2].current.activityIndex = 1;
    renderFamily();
    const html = document.getElementById('page-family').innerHTML;
    for (const f of HOME_FURNITURE) assert.ok(html.includes('item-' + f.id));
    const before = collectSaveData();
    tickHomeChars(2000);
    assert.equal(characters[3].current.sharedItem,'kumquat');
    assert.equal(homeActivity(characters[3]).id,'watering');
    assert.ok(useFurniture('kumquat'));
    assert.equal(characters[4].current.sharedItem,'kumquat');
    assert.equal(characters[3].current.sharedItem,null);
    for (const f of HOME_FURNITURE) {
      assert.ok(useFurniture(f.id));
      const active = characters.find(c => c.current.sharedItem === f.id);
      assert.equal(homeActivity(active).id,f.action.id);
      assert.ok(homeMemberHTML(active).includes('data-using="' + f.id + '"'));
    }
    assert.ok(characters.slice(0,3).every(c=>!c.current.sharedItem));
    const after = collectSaveData();
    before.state.familyMemories.readers = ['ningetsu'];
    assert.deepEqual({...after, timestamp:before.timestamp},before);
    assert.ok(setHomeFurniture('tv',false));
    assert.equal(useFurniture('tv'),false);
    assert.ok(characters.every(c=>c.current.sharedItem !== 'tv'));
    shareAtHome('tea');
    assert.ok(characters.some(c=>c.current.sharedItem === 'tea'));
    ensureNightState();
    state.night.active = true;
    assert.equal(useFurniture('fan'),false);
    assert.equal(setHomeFurniture('fan',false),false);
  `);
});

test('地毯上的两个坐垫独立于人物，连续换人浇水时水滴跟着壶走', () => {
  const { run } = loadGame();
  run(`
    initHomePositions();
    assert.ok(setHomeFurniture('kumquat',true));
    const cushions = members => livingRoomHTML(members,['kumquat']).match(/<i class="floor-cushion"[^>]*>/g);
    const fixed = cushions([]);
    assert.equal(fixed.length,2);
    const seen = new Set();
    for (let i=0; i<characters.length; i++) {
      assert.ok(useFurniture('kumquat'));
      const c = characters.find(c => c.current.sharedItem === 'kumquat');
      seen.add(c.id);
      assert.match(homeMemberHTML(c), /tree-rain/);
      assert.doesNotMatch(homeMemberHTML(c), /floor-cushion/);
      assert.deepEqual(cushions(characters),fixed);
    }
    assert.equal(seen.size,characters.length);
    tickHomeChars(7500);
    assert.deepEqual(cushions(characters),fixed);
    assert.ok(characters.every(c => !homeMemberHTML(c).includes('tree-rain')));
  `);
});

test('漫画仅两位读者轮流看，换人、结束和收起都能还原立绘，缺席不阻塞其他家具', () => {
  const { run } = loadGame();
  run(`
    initHomePositions();
    const note = document.getElementById('home-note');
    assert.ok(setHomeFurniture('shelf',true));
    assert.ok(setHomeFurniture('kumquat',true));
    const shelf = displayedFurniture('shelf');
    const reader = characters.find(c=>c.id === 'housaki');
    const second = characters.find(c=>c.id === 'ningetsu');
    const before = collectSaveData();
    for (const c of [reader,second]) {
      assert.ok(useFurniture('shelf'));
      assert.equal(c.current.sharedItem,'shelf');
      assert.ok(homeMemberHTML(c).includes(c.id + '_mafia.png'));
      assert.ok(homeMemberHTML(c).includes(shelf.action.mark));
      assert.ok(note.textContent.includes(shelf.lines[c.id]));
    }
    assert.doesNotMatch(homeMemberHTML(reader), /_mafia/);
    tickHomeChars(7500);
    assert.doesNotMatch(homeMemberHTML(second), /_mafia/);
    before.state.familyMemories.readers = ['housaki','ningetsu'];
    assert.deepEqual({...collectSaveData(),timestamp:before.timestamp},before);
    assert.ok(useFurniture('shelf'));
    assert.ok(setHomeFurniture('shelf',false));
    assert.doesNotMatch(homeMemberHTML(reader), /_mafia/);
    assert.ok(setHomeFurniture('shelf',true));
    reader.current.task = 'wash';
    second.current.energy = 0;
    assert.equal(useFurniture('shelf'),false);
    note.dataset.lastFurniture = 'kumquat';
    tickFurniture(20000);
    tickFurniture(3100);
    assert.ok(characters.some(c => c.current.sharedItem === 'kumquat'));
  `);
});

test('电视三人赛平等抽签，点击、刷新或茶几互动不能重复开奖', () => {
  const { run } = loadGame();
  run(`
    assert.ok(setHomeFurniture('tv', true));
    const before = collectSaveData();
    const winners = new Set();
    for (const roll of [0, .5, .999]) {
      initHomePositions();
      let drawCount = 0;
      Math.random = () => { drawCount++; return roll; };
      assert.ok(useFurniture('tv'));
      const players = familyAtHome().filter(inTvMatch);
      assert.deepEqual(players.map(c => c.id).sort(), ['chisato','housaki','leye']);
      assert.ok(players.every(c => homeMemberHTML(c).includes('pad-key')));
      assert.equal(useFurniture('tv'), false);
      shareAtHome('orange');
      assert.ok(players.every(c => homeActivity(c).id === 'gaming'));
      tickHomeChars(5400);
      assert.equal(drawCount,0);
      tickHomeChars(200);
      assert.equal(drawCount,1);
      assert.equal(players.filter(c => homeActivity(c).id === 'defeat').length,2);
      const winner = players.find(c => homeActivity(c).id === 'victory');
      winners.add(winner.id);
      renderFamily();
      assert.equal(useFurniture('tv'), false);
      tickHomeChars(3900);
      assert.equal(homeActivity(winner).id,'victory');
      assert.equal(drawCount,1);
      tickHomeChars(100);
      assert.ok(!characters.some(inTvMatch));
      assert.equal(homeActivity(characters[3]).id, 'banner');
    }
    assert.equal(winners.size,3);
    before.state.familyMemories.match = { players:['leye','housaki','chisato'], winner:'chisato' };
    assert.deepEqual({...collectSaveData(), timestamp:before.timestamp},before);
  `);
});

test('电视自动开双人局，收起即结束。打盹、外出和累倒不参赛，人数不足看节目', () => {
  const { run } = loadGame();
  run(`
    initHomePositions();
    setHomeFurniture('tv', true);
    characters[2].current.activityIndex = 1;
    tickHomeChars(2000);
    assert.equal(characters.filter(inTvMatch).length, 2);
    assert.equal(homeActivity(characters[2]).id, 'nap');
    tickHomeChars(5600);
    assert.equal(characters.filter(c => homeActivity(c).id === 'victory').length, 1);
    assert.equal(characters.filter(c => homeActivity(c).id === 'defeat').length, 1);
    assert.ok(setHomeFurniture('tv', false));
    assert.equal(characters.some(inTvMatch),false);
    assert.equal(useFurniture('tv'),false);
    setHomeFurniture('tv', true);
    characters[0].current.task = 'front';
    characters[2].current.energy = 0;
    assert.ok(useFurniture('tv'));
    assert.equal(characters.some(inTvMatch),false);
    assert.ok(characters.some(c => homeActivity(c).id === 'watching'));
  `);
});

test('有采购和本周即将断采时，预计利润与结算一致', () => {
  const { run } = loadGame();
  run(`
    characters[0].current.task = 'front';
    characters[1].current.task = 'kitchen';
    characters[2].current.task = 'wash';
    characters[4].current.task = 'buy';
    syncMenuWithKitchen();
    const forecastWithBuyer = calculateBusiness(true);
    doSettle();
    assert.equal(forecastWithBuyer.purchaseMul, 1.25);
    assert.equal(state.lastProfit, Math.round(forecastWithBuyer.profit));

    characters[4].current.task = 'rest';
    state.purchaseWeeks = CONFIG.purchaseGraceWeeks - 1;
    const forecastWithoutBuyer = calculateBusiness(true);
    doSettle();
    assert.equal(forecastWithoutBuyer.purchaseMul, 2);
    assert.equal(state.lastProfit, Math.round(forecastWithoutBuyer.profit));
  `);
});

test('煤气涨价计入营业与停业的固定成本', () => {
  const { run } = loadGame();
  run(`
    const normal = calculateBusiness(false).fixedCost;
    state.seasonalEvent = SEASONAL_EVENTS.find(event => event.id === 'gasUp');
    assert.equal(calculateBusiness(false).fixedCost, normal * 1.3);
    assert.equal(calculateBusiness(true).fixedCost, normal * 1.3);
  `);
});

test('排班确认用实际消耗检查极道店和多人岗位', () => {
  const { run } = loadGame();
  run(`
    Object.assign(characters[0].current, { task: 'work', workShop: 'casino', energy: 30 });
    Object.assign(characters[1].current, { task: 'front', energy: 13 });
    characters[3].current.task = 'front';
    const costs = calcAllEnergyCosts();
    assert.equal(costs[0].cost, 35);
    assert.equal(costs[0].ok, false);
    assert.equal(costs[1].ok, false);
    confirmAndSettle();
    assert.equal(state.week, 1);
  `);
});

for (const pay of [true, false]) {
  test(`第 15 周停业且${pay ? '交钱' : '拒交保护费'}时，账本营业额为零`, () => {
    const { run } = loadGame();
    run(`
      state.week = 15;
      state.cash = 100000;
      doSettle();
      resolveProtectionFee(${pay});
      assert.equal(state.week, 16);
      assert.equal(state.ledger[0].revenue, 0);
      assert.equal(state.isMafia, ${!pay});
    `);
  });
}

test('V2 往返保留未交谈的特殊客人与已交谈状态', () => {
  const { run } = loadGame();
  run(`
    state.week = 12;
    state.seenCustomers = ['critic'];
    const critic = createCustomerFromTemplate(CUSTOMERS.find(c => c.id === 'critic'), true);
    const cat = createCustomerFromTemplate(CUSTOMERS.find(c => c.id === 'cat'), true);
    Object.assign(cat, { talked: true, visual: 'happy', chairId: 'c1' });
    state.customers.push(critic, cat, createCustomerFromTemplate(getBanquetCustomerTemplate(1), true));
    const key = exportSaveString();

    resetGame();
    assert.equal(importSaveString(key), true);
    assert.equal(state.customers.find(c => c.id === 'critic').talked, false);
    assert.equal(state.customers.find(c => c.id === 'cat').visual, 'happy');
    assert.equal(state.customers.find(c => c.id === 'cat').talked, true);
    assert.equal(state.customers.find(c => c.id === 'cat').phase, 'seated');
    assert.equal(state.customers.find(c => c.id === 'banquet_client').banquetData.level, 1);
  `);
});

test('缺字段的旧档能读入，重开清除无尽和极道进度', () => {
  const { run } = loadGame();
  run(`
    assert.equal(applySaveData({ version: 2, state: {
      week: 20, endlessMode: true, bankruptCount: 1, tutorialDone: true,
      stationUpgrades: { kitchen: 2 }, liveCooldown: 2
    }}), true);
    assert.equal(state.researchProject.assignedChar, null);
    assert.equal(state.stationUpgrades.wash, 0);
    MAFIA_QUESTS[2].liveDone = true;
    resetGame();
    assert.equal(state.endlessMode, false);
    assert.equal(state.liveCooldown, 0);
    assert.equal(MAFIA_QUESTS[2].liveDone, false);
    assert.equal(state.bankruptCount, 1);
    assert.equal(state.tutorialDone, true);
  `);
});

test('在商店街处理完委托和结束夜间时刷新当前页面', () => {
  const { run, setPage } = loadGame();
  setPage('shop');
  run(`
    state.isMafia = true;
    ensureNightState();
    state.night.active = true;
    state.night.phase = 'taking';
    renderCurrentPage();
    assert.match(document.getElementById('page-shop').innerHTML, /夜巷委托/);
    afterCommissionHandled();
    assert.match(document.getElementById('modal-text').innerHTML, /今夜算账/);
    finishNight();
    assert.match(document.getElementById('page-shop').innerHTML, /极道酒吧/);
  `);
});

test('地下 Live 预估与实际声望相符，举办后启动冷却', () => {
  const { run, setPage } = loadGame();
  setPage('shop');
  run(`
    state.isMafia = true;
    state.cash = 60000;
    openUndergroundLive();
    assert.ok(document.getElementById('modal-text').innerHTML.includes('净赚 100000 金 + 50 声望'));
    hostUndergroundLive();
    assert.equal(state.cash, 160000);
    assert.equal(state.mafiaRep, 50);
    assert.equal(state.liveCooldown, 3);
    assert.match(document.getElementById('page-shop').innerHTML, /冷却: 3周/);
  `);
});

test('停业时只在宴席当周警告并扣违约金', () => {
  const { run } = loadGame();
  run(`
    state.banquet = { name: '升学宴', weeksLeft: 2, penalty: 5000 };
    openScheduleConfirm();
    assert.doesNotMatch(document.getElementById('modal-text').innerHTML, /违约金/);
    doSettle();
    assert.equal(state.banquet.weeksLeft, 1);

    openScheduleConfirm();
    assert.match(document.getElementById('modal-text').innerHTML, /违约金/);
    doSettle();
    assert.equal(state.banquet, null);
    assert.match(document.getElementById('modal-text').innerHTML, /赔付违约金 5000 金/);
  `);
});

test('极道七项任务小游戏均可通关，试玩筹码不影响经营，完成回调只触发一次', () => {
  const { run } = loadGame();
  run(`
    const before=JSON.stringify(state);
    for (const id of Object.keys(MAFIA_TASKS)) {
      let finished=0;
      startQuestActivity(id,()=>finished++);
      const g=mafiaGame;
      const pick=i=>mafiaGameAction('pick',i);
      const next=()=>mafiaGameAction('next');
      mafiaGameAction('finish');
      assert.equal(finished,0);
      mafiaGameAction('reset');
      if (id==='0') {
        const tapGuest=i=>{
          while(!barPosition(i,g.travel).visible && g.phase==='play')advanceTaskClock(g,100);
          pick(i);
        };
        for(const name of TASK_VISITORS) {
          tapGuest(g.cards.indexOf(name));
          tapGuest(g.cards.lastIndexOf(name));
        }
      } else if (id==='1') {
        const random=Math.random;
        Math.random=()=>0;
        pick(0);
        advanceTaskClock(g,g.ms);
        advanceTaskClock(g,g.ms);
        assert.equal(g.scene,'raise');
        mafiaGameAction('raise',1);
        assert.equal(g.bet,4);
        advanceTaskClock(g,g.ms);
        Math.random=random;
      } else if (id==='2') {
        for(let i=0;i<3;i++) {
          mafiaGameAction('start');
          const original=g.slots.slice();
          while (g.ms) advanceTaskClock(g,g.ms);
          assert.equal(g.scene,'answer');
          assert.equal(g.slots.filter((name,pos)=>name!==original[pos]).length,i*2);
          for(const who of g.order) pick(g.slots.indexOf(who));
          next();
        }
      } else if (id==='A') {
        pick(14);
        assert.equal(deskCount(g,14),0);
        assert.equal(g.mines.length,DESK_MINES);
        assert.ok(!deskAround(5).includes(6));
        for(let i=0;i<36;i++) if(!g.mines.includes(i)&&!g.open.includes(i))pick(i);
      } else if (id==='B') {
        for(const plan of [[1,0,2,1],[1,0,2,1,1,2]]) {
          for(const move of plan) {
            pick(move);
            assert.equal(g.scene,'exchange');
            const hp=g.enemyHp;
            pick(0);
            assert.equal(g.enemyHp,hp);
            advanceTaskClock(g,g.ms);
          }
          if(g.phase==='next')next();
        }
        const combo=g.combos===ALLIANCE_FIGHTS[2].combos[0]
          ?(g.pattern[1]==='直拳'?'10012002':'10210210')
          :(g.pattern[3]==='重拳'?'01012012':'01102012');
        for(let i=0;i<8;i+=2) {
          pick(+combo[i]);pick(+combo[i+1]);
          mafiaGameAction('commit');
          while(g.ms)advanceTaskClock(g,g.ms);
        }
      } else if (id==='C') {
        assert.equal(ledgerValue([2,3,4],[0,2]),14);
        assert.equal(ledgerValue([9,2,4],[3,2]),18);
        for(const solution of ['211','3021','21312']) {
          [...solution].forEach((n,i)=>{for(let t=0;t<Number(n);t++)pick(i)});
          mafiaGameAction('submit');next();
        }
      } else if (id==='D') {
        mafiaGameAction('move',1);
        assert.equal(g.cars[0],12);
        for (let n=0;n<PARK_LIMIT && g.phase==='play';n++) {
          const move=parkingHint(g.cars);
          pick(Math.abs(move)-1);
          mafiaGameAction('move',Math.sign(move));
        }
        assert.equal(g.history.length,21);
      }
      assert.equal(g.phase,'solved',id);
      mafiaGameAction('finish');
      mafiaGameAction('skip');
      assert.equal(finished,1);
      assert.equal(mafiaGame,null);
      assert.equal(arcade,null);
      assert.equal(JSON.stringify(state),before);
    }
  `);
});

test('酒吧翻牌只在翻错时短暂锁定，不限次数，配对后可以立刻继续', () => {
  const {run}=loadGame();
  run(`
    const g=createTaskGame('0');
    const flip=i=>taskAction(g,'pick',i);
    advanceTaskClock(g,12400);
    assert.equal(g.ms,0);
    assert.ok(g.travel>0);
    g.cards=[...TASK_VISITORS,...TASK_VISITORS];
    const other=3;
    for(let n=0;n<12;n++) {
      flip(0);flip(0);
      assert.deepEqual(g.picks,[0]);
      flip(other);
      assert.equal(g.cooldown,500);
      advanceTaskClock(g,499);
      flip(1);
      assert.deepEqual(g.picks,[0,other]);
      advanceTaskClock(g,1);
      assert.deepEqual(g.picks,[]);
    }
    assert.equal(g.ms,54000);
    flip(0);flip(6);
    assert.equal(g.found.length,2);
    flip(0);flip(other);
    assert.deepEqual(g.picks,[other]);
    assert.equal(g.cooldown,0);
  `);
});

test('酒吧客人穿过场地后离开再入场，场外不能选，第一翻继续有效', () => {
  const {run}=loadGame();
  run(`
    const g=createTaskGame('0');
    for(let i=0;i<g.cards.length;i++) {
      const path=Array.from({length:300},(_,j)=>barPosition(i,j*100));
      assert.ok(path.some(p=>p.x< -11));
      assert.ok(path.some(p=>p.x>111));
      const back=path.findIndex(p=>!p.visible);
      assert.ok(path.slice(back).some(p=>p.visible));
      assert.ok(path.every((p,j)=>!j || Math.abs(path[j-1].x-p.x)<2 || !p.visible && !path[j-1].visible));
    }
    taskAction(g,'pick',0);
    advanceTaskClock(g,9200);
    assert.equal(barPosition(0,g.travel).visible,false);
    const outside=createTaskGame('0');
    outside.travel=g.travel;
    taskAction(outside,'pick',0);
    assert.equal(outside.scene,'ready');
    assert.deepEqual(g.picks,[0]);
    const other=g.cards.lastIndexOf(g.cards[0]);
    while(!barPosition(other,g.travel).visible)advanceTaskClock(g,100);
    taskAction(g,'pick',other);
    assert.deepEqual(g.found,[0,other]);
  `);
});

test('踢馆逐场撤掉提示，头目暗招固定，听拍和撤回不改结果，连招逐拍结算', () => {
  const {run}=loadGame();
  run(`
    assert.match(allianceBoard(createTaskGame('B')),/招架能反击/);
    const street=createTaskGame('B',1);
    for(let i=0;i<street.pattern.length;i++) {
      street.turn=i;
      const board=allianceBoard(street);
      assert.ok(board.includes(street.pattern[i]));
      assert.doesNotMatch(board,/反击|打断|破防/);
    }
    const g=createTaskGame('B',2);
    const action=(a,v)=>taskAction(g,a,v);
    const hidden=g.pattern[1];
    assert.match(allianceBoard(g),/？/);
    action('listen');action('listen');
    assert.equal(g.listens,1);
    assert.doesNotMatch(allianceBoard(g),/？/);
    action('pick',1);action('pick',1);action('commit');
    assert.deepEqual(g.picks,[1]);
    assert.equal(g.scene,'ready');
    action('undo');
    assert.equal(g.pattern[1],hidden);
    assert.equal(g.revealed,true);
    action('pick',0);action('pick',1);action('commit');action('undo');
    assert.equal(g.scene,'exchange');
    assert.equal(g.beats,1);
    advanceTaskClock(g,g.ms);
    assert.equal(g.turn,1);
    assert.equal(g.beats,2);
    assert.equal(g.scene,'exchange');
    advanceTaskClock(g,g.ms);
    assert.equal(g.revealed,false);
    assert.equal(g.scene,'ready');
    action('listen');action('pick',2);action('pick',0);action('commit');
    while(g.ms)advanceTaskClock(g,g.ms);
    action('listen');
    assert.equal(g.listens,0);
    assert.equal(g.revealed,false);
    // 一组内被击倒，不能自动打出第二拍，也不能跳回教学场。
    g.hp=1;
    g.pattern[g.turn]='重拳';
    action('pick',0);action('pick',1);action('commit');
    advanceTaskClock(g,g.ms);
    assert.equal(g.phase,'failed');
    assert.equal(g.turn,4);
    action('retry');
    assert.equal(g.round,2);
    assert.equal(g.listens,2);
    assert.equal(g.hp,24);
    assert.equal(g.enemyHp,50);
    assert.deepEqual(g.picks,[]);
    assert.equal(g.turn,0);
  `);
});

test('踢馆两套出招的 32 种组合都能通关', () => {
  const {run}=loadGame();
  run(`
    for(const [idx,set] of ALLIANCE_FIGHTS[2].combos.entries()) {
      for(let mask=0;mask<16;mask++) {
        const g=createTaskGame('B',2);
        g.combos=set;
        g.pattern=set.flatMap(([a,b,c],j)=>[a,(mask>>j)&1?b:c]);
        // 只需根据第一或第二组的听拍结果选择后续动作，未揭示的暗招不影响这条通关路线。
        const moves=idx?(mask&2?'01012012':'01102012'):(mask&1?'10012002':'10210210');
        for(let j=0;j<8 && g.phase==='play';j+=2) {
          taskAction(g,'pick',+moves[j]);taskAction(g,'pick',+moves[j+1]);
          taskAction(g,'commit');
          while(g.ms)advanceTaskClock(g,g.ms);
        }
        assert.equal(g.phase,'solved',g.pattern.join(','));
      }
    }
  `);
});

test('账本不显示试算，晚宴第三段记忆八秒，委托图使用侦查提示', () => {
  const {run}=loadGame();
  run(`
    const book=createTaskGame('C');
    taskAction(book,'pick',1);
    assert.doesNotMatch(ledgerBoard(book),/试算|ledger-total/);
    const show=createTaskGame('2',2);
    taskAction(show,'start');
    assert.equal(show.ms,8000);
    const desk=deskBoard(createTaskGame('A'));
    assert.match(desk,/假单/);
    assert.doesNotMatch(desk,/雷|插旗/);
  `);
});

test('认人可暂停，打烊、赌拳破产、应援记错、查到假单、踢馆失败、错账、堵车均能重试', () => {
  const {run}=loadGame();
  run(`
    for (const id of ['0','1','2','A','B','C','D']) {
      let finished=0;
      startQuestActivity(id,()=>finished++);
      const g=mafiaGame;
      const action=(a,v)=>mafiaGameAction(a,v);
      if (id==='0') {
        action('pick',0);
        pauseArcade(true);
        const ms=g.ms;
        action('reset');
        assert.equal(g.ms,ms);
        pauseArcade(false);
        advanceTaskClock(g,g.ms);
      }
      if (id==='1') {
        const random=Math.random;
        Math.random=()=>.99;
        action('stake',3);action('pick',0);
        for(let n=0;n<2;n++) advanceTaskClock(g,g.ms);
        action('raise',1);
        advanceTaskClock(g,g.ms);
        assert.equal(g.chips,0);
        Math.random=random;
      }
      if (id==='2') {
        Object.assign(g,createTaskGame('2',1));
        action('start');
        while(g.ms)advanceTaskClock(g,g.ms);
        action('pick',g.slots.findIndex(id=>id!==g.order[0]));
      }
      if (id==='A') {
        action('pick',0);
        action('flag');action('pick',g.mines[0]);action('flag');
        action('pick',g.mines[0]);
        assert.equal(g.phase,'play');
        action('pick',g.mines[1]);
      }
      if (id==='B') {
        Object.assign(g,createTaskGame('B',1));
        action('pick',2);
        assert.equal(g.scene,'ready');
        for(let n=0;n<7;n++) {
          action('pick',1);
          advanceTaskClock(g,g.ms);
        }
      }
      if (id==='C') {
        Object.assign(g,createTaskGame('C',2));
        for(let n=0;n<3;n++)action('submit');
      }
      if (id==='D') {
        const move=parkingMoves(g.cars)[0];
        action('pick',Math.abs(move)-1);
        action('move',Math.sign(move));
        action('undo');
        assert.deepEqual(g.cars,NEST_PARKING.map(row=>row[0]));
        for(let i=0;i<PARK_LIMIT;i++)action('move',Math.sign(move)*(i%2?-1:1));
      }
      assert.equal(g.phase,'failed',id);
      action('finish');
      assert.equal(finished,0);
      action('retry');
      assert.equal(g.phase,'play');
      assert.equal(g.ms,0);
      assert.equal(g.round,['2','B'].includes(id)?1:id==='C'?2:0);
      action('skip');
      assert.equal(finished,1);
    }
  `);
});

test('家庭会议失败重试会丢弃旧结果，只接受最后一场奖励', () => {
  const {run}=loadGame();
  run(`
    let total=0;
    startKokonoMinigame((_,gain)=>total+=gain);
    mgEndGame(false);
    const stale=arcadeEl('mg-finish').onclick;
    arcadeEl('mg-retry').onclick();
    stale();
    assert.equal(total,0);
    assert.equal(mgState.leyeHp,100);
    mgEndGame(true);
    arcadeEl('mg-finish').onclick();
    assert.equal(total,120);
  `);
});

test('经营条件完成后插入任务小游戏，跳过只推进一次且接回原剧本', () => {
  for (const id of [0,1,2,'A','B']) {
    const {run}=loadGame();
    run(`
      const id=${JSON.stringify(id)};
      state.isMafia=true; state.cash=90000; state.mafiaRep=230;
      const at=MAFIA_QUESTS.findIndex(q=>q.id===id);
      state.mafiaQuestIdx=at;
      state.mafiaDeadline=state.week;
      const q=MAFIA_QUESTS[at];
      q.current=q.target;q.liveDone=true;
      chapterRead('quest-'+id,true);
      doSettle();
      document.getElementById('modal-btn').onclick();
      assert.equal(mafiaGame.id,String(id));
      const cash=state.cash;
      mafiaGameAction('skip');
      assert.equal(state.mafiaQuestIdx,at+1);
      assert.equal(state.cash,cash);
      assert.equal(cutscene.script.lines,MAFIA_QUESTS_SCRIPTS[id]);
      skipCutscene();
      assert.match(document.getElementById('modal-text').innerHTML,/夜间经营/);
    `);
  }
});

test('教母的账本保留存档进度，跳过对账可播放原剧情，接回宁月的夜间任务', () => {
  const { run } = loadGame();
  run(`
    state.isMafia = true;
    state.cash = 50000;
    state.mafiaQuestIdx = MAFIA_QUESTS.findIndex(q => q.id === 'C');
    const q = MAFIA_QUESTS[state.mafiaQuestIdx];
    const week = state.week;
    state.mafiaDeadline = week;
    q.current = q.target;
    const saved = exportSaveString();
    q.current = 0;
    importSaveString(saved);
    assert.equal(q.current,30000);
    chapterRead('quest-C',true);
    doSettle();
    const cash = state.cash;
    document.getElementById('modal-btn').onclick();
    assert.equal(mafiaGame.id,'C');
    mafiaGameAction('skip');
    assert.equal(cutscene.id,'quest-C');
    assert.equal(cutscene.script.lines,MAFIA_QUESTS_SCRIPTS.C);
    assert.equal(mafiaGame,null);
    assert.equal(MAFIA_QUESTS[state.mafiaQuestIdx].id,'D');
    assert.equal(state.mafiaDeadline,week+MAFIA_QUESTS[state.mafiaQuestIdx].deadlineAdd);
    assert.equal(state.cash,cash);
    assert.equal(state.ledger.length,1);
    skipCutscene();
    assert.match(document.getElementById('modal-text').innerHTML,/夜间经营/);
    beginNight();
    assert.equal(mafiaGame.id,'D');
    mafiaGameAction('skip');
    assert.equal(cutscene.id,'quest-D');
  `);
});

test('对账可独立试玩且答案唯一', () => {
  const { run } = loadGame();
  run(`
    startMafiaGame(createBookCase(),()=>{});
    const {bank,accounts} = mafiaGame;
    mafiaGameAction('finish');
    for (const slip of BOOK_CASES) {
      const matches = bank.filter(row => row.day === slip.day+slip.delay && row.amount === slip.gross-slip.fee);
      assert.equal(matches.length,1);
      mafiaGameAction('check',bank.indexOf(matches[0]));
      assert.equal(mafiaGame.phase,'stamp');
      mafiaGameAction('next');
    }
    const candidates = accounts.filter(account => mafiaGame.matched.every(i =>
      [...bank[i].clue].every((digit,col) => digit==='·' || account.code[col]===digit)));
    assert.equal(candidates.length,1);
    mafiaGameAction('check',accounts.findIndex(a=>a!==candidates[0]));
    assert.equal(mafiaGame.wrong.field,'code');
    mafiaGameAction('check',accounts.indexOf(candidates[0]));
    mafiaGameAction('finish');
    mafiaGameAction('finish');
    assert.equal(mafiaGame,null);
  `);
});

test('回单错日或错额可重试，已盖章的单据不能再次配对', () => {
  const { run } = loadGame();
  run(`
    const g = createBookCase();
    checkBookItem(g,g.bank.findIndex(t => t.day!==12));
    assert.equal(g.wrong.field,'day');
    checkBookItem(g,g.bank.findIndex(t => t.day===12 && t.amount!==8600));
    assert.equal(g.wrong.field,'amount');
    assert.equal(g.matched.length,0);
    const correct = g.bank.findIndex(t => t.day===12 && t.amount===8600);
    checkBookItem(g,correct);
    assert.equal(g.wrong,null);
    g.phase = 'pair';
    checkBookItem(g,correct);
    assert.equal(g.matched.length,1);
  `);
});

test('NEST 布阵可换位与填空，不能占敌方位置或开战后改阵', () => {
  const { run } = loadGame();
  run(`
    const g = createNestBattle();
    startMafiaGame(g,()=>{});
    assert.equal(g.phase,'plan');
    assert.equal(g.help,0);
    nestPick(13);
    nestPick(10);
    assert.equal(g.help,1);
    assert.deepEqual(g.slots,NEST_FORMATION);
    const team = g.slots.slice();
    swapNest(g,9,3);
    assert.deepEqual(g.slots,team);
    nestPick(9);
    nestPick(11);
    assert.equal(g.slots[0],'ningetsu');
    assert.equal(g.slots[2],'leye');
    nestRecommend();
    nestStart();
    swapNest(g,9,11);
    assert.deepEqual(g.slots,team);
    assert.equal(g.phase,'play');
    nestPick(1);
    assert.equal(g.focus,'foe1');
    const archers=g.units.filter(u=>!u.enemy&&u.ranged);
    assert.equal(archers.length,2);
    assert.ok(archers.every(u=>nestAim(g,u,g.units).target.key===g.focus));
    nestPick(3);
    assert.equal(g.focus,'foe3');
  `);
});

test('五人的指令分别加盾、群攻、追击、修台回血和打断，不可连用', () => {
  const { run } = loadGame();
  run(`
    const g = createNestBattle();
    g.wave=2;
    g.slots=NEST_FORMATION.slice();
    prepareNest(g);
    beginNest(g);
    const who = id=>g.units.find(u=>u.id===id);
    const cast = id=>{
      const u=who(id);
      assert.equal(nestCast(g,u),true);
      assert.equal(nestCast(g,u),false);
      assert.equal(u.casts,1);
    };
    assert.equal(who('leye').shield,12);
    cast('chisato');
    assert.equal(who('leye').shield,47);
    nestStrike(g,who('chief'),who('leye'),58);
    assert.equal(who('leye').hp,who('leye').max-11);
    g.stage=2;
    cast('kokono');
    assert.equal(g.stage,3);
    assert.equal(who('leye').hp,who('leye').max);
    who('leye').pos=6;
    g.focus=who('heavy').key;
    cast('leye');
    assert.equal(who('heavy').hp,who('heavy').max-46);
    assert.equal(who('chief').hp,who('chief').max-46);
    const weak=who('horn');
    g.focus=weak.key;
    weak.hp=12;
    cast('housaki');
    assert.equal(weak.hp,0);
    g.focus=who('chief').key;
    cast('ningetsu');
    assert.ok(who('chief').stun);
  `);
});

test('千樱梨同排加盾，顶住只挡出手时身边的拆台，目标被打断后不转移到远处', () => {
  const { run } = loadGame();
  run(`
    const g=createNestBattle();
    g.wave=2;
    g.slots=['chisato','leye','ningetsu','housaki',null,'kokono'];
    prepareNest(g);
    beginNest(g);
    const who=id=>g.units.find(u=>u.id===id);
    who('chief').pos=7;
    nestCast(g,who('chisato'));
    assert.equal(who('ningetsu').shield,35);
    assert.equal(who('housaki').shield,0);
    assert.equal(nestDanger(g).loss,2);
    nestCast(g,who('ningetsu'));
    assert.equal(nestDanger(g).loss,1);
    assert.equal(nestDanger(g).blocked,undefined);
  `);
});

test('近战普攻不能斜击或跨行绕边，蕾叶按自身九宫格横扫，宁月跨场打断', () => {
  const { run } = loadGame();
  run(`
    const g=createNestBattle();
    beginNest(g);
    const leye=g.units.find(u=>u.id==='leye');
    const ning=g.units.find(u=>u.id==='ningetsu');
    const horn=g.units.find(u=>u.id==='horn');
    assert.equal(nestNearby(5,6),false);
    assert.equal(nestCast(g,leye),false);
    assert.equal(leye.rest,0);
    leye.pos=6;
    const diagonal=g.units.find(u=>u.pos===4);
    g.focus=diagonal.key;
    nestBasic(g,leye);
    assert.equal(diagonal.hp,diagonal.max);
    g.focus=horn.key;
    nestCast(g,leye);
    assert.equal(diagonal.hp,diagonal.max-46);
    assert.equal(horn.hp,horn.max);
    nestCast(g,ning);
    assert.ok(horn.stun);
    assert.equal(horn.hp,horn.max-25);
  `);
});

test('NEST 按开战站位锁定配合，便当和漫画追击每波只触发一次', () => {
  const { run } = loadGame();
  run(`
    const g = createNestBattle();
    swapNest(g,13,10);
    assert.deepEqual(g.links,['line']);
    swapNest(g,12,14);
    assert.deepEqual(g.links,['lunch','manga','line']);
    beginNest(g);
    const who=id=>g.units.find(u=>u.id===id);
    const leye = who('leye');
    const guard = who('guard');
    nestStrike(g,guard,leye,90);
    assert.equal(leye.hp,leye.max-78+35);
    nestStrike(g,guard,leye,40);
    assert.equal(leye.hp,leye.max-78+35-40);
    const ning = who('ningetsu');
    ning.pos=8;
    const right=g.units.find(u=>u.key==='foe5');
    g.focus='foe5';
    nestCast(g,ning);
    assert.equal(right.hp,right.max-25-32);
    assert.equal(who('housaki').damage,32);
    g.round+=2;
    nestCast(g,ning);
    assert.equal(right.hp,right.max-50-32);
    assert.equal(g.usedLinks.length,3);
  `);
});

test('布阵后不会挂机过关，指令可撤销，结算不能改令，休息一轮后恢复', () => {
  const { run } = loadGame();
  run(`
    const g=createNestBattle();
    startMafiaGame(g,()=>{});
    nestStart();
    const opening=JSON.stringify(g);
    nestConfirm();
    for(let t=0;t<2000;t++) arcade.tick();
    assert.equal(JSON.stringify(g),opening);
    nestSkill('ningetsu');
    nestSkill('leye');
    nestSkill('housaki');
    assert.deepEqual(g.orders,['ningetsu','leye']);
    nestSkill('leye');
    assert.deepEqual(g.orders,['ningetsu']);
    nestConfirm();
    nestSkill('chisato');
    assert.deepEqual(g.orders,['ningetsu']);
    for(let t=0;t<2000;t++) arcade.tick();
    assert.equal(g.round,2);
    assert.equal(g.sequence.filter(a=>a.kind==='basic').length,g.units.length);
    assert.equal(g.time,g.sequence.length);
    assert.equal(g.stage,NEST_STAGE);
    assert.equal(nestCanOrder(g,'ningetsu'),false);
    nestSkill('housaki');
    nestConfirm();
    for(let t=0;t<2000;t++) arcade.tick();
    assert.equal(g.round,3);
    assert.equal(nestCanOrder(g,'ningetsu'),true);
  `);
});

test('预演不改实战，双喇叭合喊和队长冲击都可打断，全家出动每波一次', () => {
  const { run } = loadGame();
  run(`
    for (const wave of [1,2]) {
      const g=createNestBattle();
      g.wave=wave;
      prepareNest(g);
      beginNest(g);
      if (wave===2) nestNewRound(g);
      const danger=nestDanger(g);
      assert.ok(danger.blast);
      assert.equal(danger.loss,wave+1);
      nestToggle(g,'ningetsu');
      const before=JSON.stringify(g);
      const predicted=nestPreview(g);
      assert.equal(predicted.blast,'');
      assert.equal(predicted.loss,1);
      assert.equal(JSON.stringify(g),before);
      nestToggle(g,'ningetsu');
      nestToggle(g,'rally');
      assert.equal(nestPreview(g).stage,NEST_STAGE);
      assert.ok(g.rally);
      nestCommit(g);
      for(let i=0;i<6;i++)nestStep(g);
      assert.equal(g.rally,false);
      assert.equal(g.stage,NEST_STAGE);
      assert.ok(g.units.filter(u=>u.enemy).every(u=>u.stun>0));
      for(let i=0;i<30;i++)nestStep(g);
      assert.equal(nestCanOrder(g,'rally'),false);
    }
  `);
});

test('敌情卡使用实战数值，区分减伤、单体打断和全体打断，不修改指令', () => {
  const { run } = loadGame();
  run(`
    const g=createNestBattle();
    g.wave=1;
    prepareNest(g);
    beginNest(g);
    const [left,right]=g.units;
    nestToggle(g,'chisato');
    assert.equal(nestPreview(g).loss,2); // 两名喊话员都在千樱梨的九宫格外
    assert.match(nestIntelHTML(g,left),/攻击 22/);
    assert.match(nestIntelHTML(g,left),/拆 1 格 ＋ 双喇叭合喊/);
    nestToggle(g,'ningetsu');
    const snapshot=JSON.stringify(g);
    assert.match(nestIntelHTML(g,left),/预计打断/);
    assert.match(nestIntelHTML(g,right),/拆 1 格，合喊取消/);
    assert.equal(JSON.stringify(g),snapshot);
    nestToggle(g,'ningetsu');
    nestToggle(g,'rally');
    for (const u of g.units.filter(v=>v.enemy)) assert.match(nestIntelHTML(g,u),/预计打断/);
    g.wave=2;
    prepareNest(g);
    beginNest(g);
    nestNewRound(g);
    const chief=g.units.find(u=>u.id==='chief');
    assert.match(nestIntelHTML(g,chief),/拆 2 格 ＋ 队长冲击/);
    nestToggle(g,'ningetsu');
    assert.match(nestIntelHTML(g,chief),/预计打断/);
    nestCommit(g);
    nestStep(g);
    assert.match(nestIntelHTML(g,chief),/已打断/);
  `);
});

test('先手打断拦普攻，后手打断只拦剩余行动，预演和实战完全一致', () => {
  const { run } = loadGame();
  run(`
    function play(first) {
      const g=createNestBattle();
      beginNest(g);
      const horn=g.units.find(u=>u.id==='horn');
      for(const id of first?['ningetsu','kokono']:['kokono','ningetsu']) nestToggle(g,id);
      const before=JSON.stringify(g);
      const predicted=nestPreview(g);
      assert.equal(JSON.stringify(g),before);
      nestCommit(g);
      assert.deepEqual(g.sequence.map(a=>a.kind),['skill',...g.units.map(()=>'basic'),'skill','raid']);
      assert.equal(new Set(g.sequence.filter(a=>a.kind==='basic').map(a=>a.id)).size,g.units.length);
      for (const action of g.sequence) nestStep(g);
      assert.equal(g.stage,NEST_STAGE);
      assert.equal(g.stage,predicted.stage);
      assert.deepEqual(g.units,predicted.units);
      assert.ok(g.events.some(e=>e.kind==='interrupt' && e.to===horn.key));
      return horn.damage;
    }
    assert.equal(play(true),0);
    assert.ok(play(false)>0);
  `);
});

test('后手退场不会出招，冰镇汽水追加技能不重复普攻，打断说明归属家人', () => {
  const { run } = loadGame();
  run(`
    const g=createNestBattle();
    g.perks=['soda'];
    prepareNest(g);
    beginNest(g);
    const horn=g.units.find(u=>u.id==='horn');
    const actor=nestAim(g,horn,g.units).target;
    actor.hp=1;
    const ning=g.units.find(u=>u.id==='ningetsu');
    assert.match(nestIntelHTML(g,ning),/打断.*队长冲击/);
    assert.doesNotMatch(nestIntelHTML(g,horn),/怎么打断/);
    assert.match(nestIntelHTML(g,'rally'),/打断所有/);
    for(const id of ['housaki',actor.id,'rally']) nestToggle(g,id);
    const predicted=nestPreview(g);
    assert.match(predicted.missed,/提前退场/);
    nestCommit(g);
    assert.deepEqual(g.sequence.slice(-3).map(a=>a.label),['后手','追加','拆台']);
    for(const action of g.sequence) nestStep(g);
    assert.equal(actor.casts,0);
    assert.equal(g.rally,false);
    assert.deepEqual(g.units,predicted.units);
  `);
});

test('新手演习独立三波，可跳过或重试，返回时原阵型和战利品不变', () => {
  const { run } = loadGame();
  run(`
    const original=createNestBattle();
    original.wave=1;
    original.perks=['mic'];
    prepareNest(original);
    startMafiaGame(original,()=>assert.fail('演习不能结算正式剧情'));
    const initial=JSON.stringify(original);
    nestDrill(0);
    nestStart();
    nestRetry();
    assert.ok(mafiaGame.training);
    nestLeaveDrill();
    assert.equal(mafiaGame,original);
    for(let wave=0;wave<3;wave++) {
      nestDrill(wave);
      const g=mafiaGame;
      assert.match(nestHTML(g),/家是本作战演习中！/);
      nestStart();
      for(let t=0;t<2200 && arcade;t++){
        if(!g.resolving) {
          const team=[['chisato','housaki'],['ningetsu','housaki'],['rally','leye']][wave];
          for(const id of g.round===1?team:['leye','housaki','ningetsu','chisato'])nestSkill(id);
          nestConfirm();
        }
        arcade.tick();
      }
      assert.equal(g.phase,'trained');
      assert.equal(arcade,null);
    }
    nestLeaveDrill();
    assert.equal(mafiaGame,original);
    assert.equal(JSON.stringify(original),initial);
  `);
});

test('同一目标下的连击、切换目标、击倒与舞台损伤预览均和结算相符', () => {
  const { run } = loadGame();
  run(`
    const g=createNestBattle();
    beginNest(g);
    g.units.find(u=>u.key==='foe1').hp=95;
    nestToggle(g,'housaki');
    nestToggle(g,'leye');
    assert.equal(nestPreview(g).loss,0);
    assert.equal(nestPreview(g).units.find(u=>u.key==='foe1').hp,0);
    g.focus='foe3';
    const preview=nestPreview(g);
    assert.equal(preview.loss,1);
    nestCommit(g);
    for(const action of g.sequence) nestStep(g);
    assert.equal(g.stage,preview.stage);
    assert.deepEqual(g.units.map(u=>u.hp),preview.units.map(u=>u.hp));
  `);
});

test('本波重来清空战斗状态并保留装备、布阵和速度，不改经营数据', () => {
  const { run } = loadGame();
  run(`
    const g=createNestBattle();
    const cash=state.cash,week=state.week;
    g.wave=1;
    g.perks=['soda'];
    g.speed=2;
    g.help=-1;
    const slots=g.slots.slice();
    startMafiaGame(g,()=>assert.fail('重来不能触发胜败'));
    nestStart();
    const old=arcade;
    nestPick(0);
    nestSkill('rally');
    nestConfirm();
    for(let i=0;i<3;i++) arcade.tick();
    assert.ok(g.rally && g.cutIn>0);
    while(g.cutIn>0) arcade.tick();
    assert.equal(g.rally,false);
    pauseArcade(true);
    nestRetry();
    assert.notEqual(arcade,old);
    assert.equal(arcade.paused,false);
    assert.equal(g.phase,'plan');
    assert.equal(g.time+g.cutIn,0);
    assert.equal(g.focus,null);
    assert.equal(g.wave,1);
    assert.deepEqual(g.perks,['soda']);
    assert.deepEqual(g.slots,slots);
    assert.equal(g.speed,2);
    assert.equal(g.round,0);
    assert.equal(g.stage,NEST_STAGE);
    assert.equal(g.orders.length,0);
    assert.ok(g.rally);
    assert.ok(g.units.every(u=>u.hp===u.max && !u.shield && !u.stun));
    nestStart();
    assert.equal(nestLimit(g),3);
    assert.equal(state.cash,cash);
    assert.equal(state.week,week);
  `);
});

test('NEST 三组装备均可通过，行动不重叠，过波恢复且不能重复领取装备', () => {
  const { run } = loadGame();
  run(`
    for(const picks of [['vest','mic'],['soda','mic'],['vest','soda']]) {
      const g = createNestBattle();
      swapNest(g,13,10);
      for(let wave=0;wave<3;wave++) {
        assert.equal(g.wave,wave);
        assert.ok(g.units.every(u=>u.hp===u.max));
        beginNest(g);
        for(let t=0;t<600 && g.phase==='play';t++){
          if (!g.resolving) {
            const ids=g.round%2?['ningetsu','leye','housaki']:['rally','housaki','chisato'];
            if (wave===2 && g.round===5 && !g.perks.includes('mic')) ids[1]='kokono';
            for (const id of ids) nestToggle(g,id);
            nestCommit(g);
          }
          nestStep(g);
          const cells=g.units.filter(u=>u.hp).map(u=>u.pos);
          assert.equal(new Set(cells).size,cells.length);
          assert.ok(cells.every(pos=>pos>=0&&pos<15));
        }
        if(wave<2) {
          assert.equal(g.phase,'reward');
          if (wave===1) advanceNest(g,picks[0]);
          assert.equal(g.phase,'reward');
          advanceNest(g,picks[wave]);
          advanceNest(g,picks[wave]);
          assert.equal(g.perks.length,wave+1);
        }
      }
      assert.equal(g.phase,'won');
    }
  `);
});

test('决战同阵同装备，忽视拆台会失败，分配好打断和合击能获胜', () => {
  const { run } = loadGame();
  run(`
    for(const defend of [false,true]) {
      const g=createNestBattle();
      g.wave=2;
      g.slots=NEST_FORMATION.slice();
      g.perks=['vest','mic'];
      prepareNest(g);
      beginNest(g);
      for(let i=0;i<10 && g.phase==='play';i++) {
        const plan = defend
          ? (g.round%2 ? ['ningetsu','leye'] : [g.rally?'rally':'chisato','housaki'])
          : (g.round%2 ? ['leye','housaki'] : ['chisato','ningetsu']);
        for(const id of plan) nestToggle(g,id);
        const predicted = nestPreview(g);
        nestCommit(g);
        for(let t=0;t<60 && g.phase==='play' && g.resolving;t++) nestStep(g);
        assert.equal(predicted.stage,g.stage);
      }
      assert.equal(g.phase,defend?'won':'lost');
      if(!defend) assert.equal(g.stage,0);
    }
  `);
});

test('决战资金达标自动开场，五人守住三波，衔接无尽模式', () => {
  const { run } = loadGame();
  run(`
    state.isMafia = true;
    state.mafiaQuestIdx = MAFIA_QUESTS.length-1;
    state.mafiaDeadline = state.week+4;
    state.cash = 300000;
    chapterRead('quest-3',true);
    chapterRead('ending-godfather',true);
    doSettle();
    const cash = state.cash;
    document.getElementById('modal-btn').onclick();
    skipCutscene();
    const g = mafiaGame;
    assert.equal(g.kind,'battle');
    for (let i=0;i<3;i++) {
      nestStart();
      for(let t=0;t<4000&&g.phase==='play';t++) {
        if (!g.resolving) {
          const ids=g.round%2?['ningetsu','leye']:g.rally?['rally','housaki']:['housaki','chisato'];
          for(const id of ids) nestSkill(id);
          nestConfirm();
        }
        arcade.tick();
      }
      if (i<2) nestReward(i===0?'vest':'mic');
    }
    assert.equal(g.phase,'won');
    assert.equal(g.wins,3);
    for(let i=0;i<60 && arcade;i++) arcade.tick();
    assert.equal(arcade,null);
    mafiaGameAction('finish');
    assert.equal(cutscene.script,GODFATHER_ENDING_SCRIPT);
    skipCutscene();
    assert.match(document.getElementById('modal-text').innerHTML,/开启无尽模式/);
    assert.equal(state.cash,cash);
    startEndlessMode();
    checkEnding();
    assert.equal(mafiaGame,null);
  `);
});

test('决战失败保留本波阵型和装备，放弃才返回日常线', () => {
  const { run } = loadGame();
  run(`
    state.isMafia = true;
    startFinalBattle();
    nestStart();
    const g=mafiaGame;
    for(let i=0;i<4000&&g.phase==='play';i++) {
      if (!g.resolving) {
        nestSkill(g.round%2?'ningetsu':'housaki');
        nestSkill(g.round%2?'leye':'chisato');
        nestConfirm();
      }
      arcade.tick();
    }
    nestReward('vest');
    g.slots=['leye','kokono','housaki','chisato','ningetsu',null];
    for(let attempt=0;attempt<2;attempt++) {
      nestStart();
      for(let i=0;i<4000&&g.phase==='play';i++) {
        if (!g.resolving) {
          nestPick(4);
          nestSkill(g.round%2?'leye':'housaki');
          nestConfirm();
        }
        arcade.tick();
      }
      assert.equal(g.phase,'lost');
      assert.equal(g.stage,0);
      assert.equal(state.isMafia,true);
      if (!attempt) {
        nestRetry();
        assert.equal(g.phase,'plan');
        assert.equal(g.wave,1);
        assert.equal(g.perks.join(','),'vest');
        assert.equal(g.slots[1],'kokono');
      }
    }
    mafiaGameAction('finish');
    assert.equal(state.isMafia,false);
    assert.match(document.getElementById('modal-text').innerHTML,/极道梦碎/);
    document.getElementById('modal-btn').onclick();
    assert.equal(mafiaGame,null);
  `);
});

test('家庭会议字弹整框判定，擦边不重叠不扣血，长句伤害更低', () => {
  const { run } = loadGame();
  run(`
    const field = {top:0,bottom:360};
    const target = {left:130,right:170,top:280,bottom:340};
    for (const counter of [true,false]) {
      const short = mgWordDamage(6,counter);
      const long = mgWordDamage(16,counter);
      assert.ok(short>long && long>0);
      assert.equal(mgWordDamage(5.43,counter),mgWordDamage(5.35,counter));
      let damage = 0, removed = 0;
      const shot = {damage:long,box:{left:10,right:130,top:270,bottom:292},node:{remove(){ removed++; }}};
      const step = () => mgResolveWord(shot,target,field,n=>{damage+=n;});
      assert.equal(step(),true);
      shot.box.right = 131;
      shot.box.bottom = 280;
      assert.equal(step(),true);
      assert.equal(damage,0);
      shot.box.bottom = 281;
      assert.equal(step(),false);
      assert.equal(damage,long);
      assert.equal(removed,1);
      shot.box.top = 360;
      shot.box.bottom = 382;
      assert.equal(step(),false);
      assert.equal(damage,long);
    }
  `);
});

test('家庭会议按住反驳、暂停、转阶段、受击保护、杯面和单次领奖', () => {
  const { run } = loadGame();
  run(`
    // 此测试用固定尺寸模拟浏览器排版，坐标单位为场地百分比。
    arcadeEl('mg-words').replaceChildren = () => {};
    layoutMeetingWords = game => {
      for (const b of [...game.bullets,...game.barrage]) {
        b.node = {remove(){}};
        b.box = {left:b.x-10,right:b.x+10,top:b.y-2,bottom:b.y+2};
        b.damage = mgWordDamage(8,game.bullets.includes(b));
      }
      return {top:0,bottom:100,kokono:{left:40,right:60,top:3,bottom:20},leye:{left:40,right:60,top:80,bottom:97}};
    };
    let reward=0;
    startKokonoMinigame((win,n)=>{ reward+=n; });
    const g=mgState;
    mgTick();
    assert.equal(g.clock,0);
    arcadeEl('mg-start').onclick();
    arcadeEl('mg-auto').onclick();
    mgKey(' ',true);
    for (let i=0;i<19;i++) mgTick();
    assert.equal(g.bullets.length,1);
    assert.equal(g.bullets[0].text,LEYE_COUNTERS[2].text);
    assert.equal(g.kokonoHp,195);
    mgKey(' ',false);
    pauseArcade(true);
    mgTick();
    assert.equal(g.clock,19);
    pauseArcade(false);
    g.kokonoHp=100;
    mgTick();
    assert.equal(g.phase,0);
    for(let i=0;i<120;i++) mgTick();
    assert.equal(g.phase,2);
    g.charges.push({timer:1,x:50});
    g.washers.push({x:50,y:80,vx:1,vy:0,life:10});
    mgTick();
    assert.equal(g.leyeHp,75);
    g.noodles.push({x:50,y:83,life:1});
    mgTick();
    assert.equal(g.leyeHp,90);
    g.kokonoHp=5;
    g.bullets.push({x:g.kokonoX,y:21,text:LEYE_COUNTERS[2].text});
    mgTick();
    assert.equal(arcade,null);
    const finish = arcadeEl('mg-finish').onclick;
    finish();
    finish();
    assert.equal(reward,120);
  `);
});

test('空菜单仍能触发家庭会议，失败奖励由结果回调发放', () => {
  const { run } = loadGame();
  run(`
    state.isMafia = true;
    state.mafiaQuestIdx = MAFIA_QUESTS.findIndex(quest => quest.id === 'E');
    ensureNightState();
    state.night.active = true;
    state.night.assignments.front = 'leye';
    confirmNightMenu();
    assert.equal(state.night.commissions[0].id, 'nc_special_kokono');
    openCommissionDetail('nc_special_kokono');
    mgEndGame(false);
    assert.ok(document.getElementById('modal-text').innerHTML.includes('黑道声望 +100'));
    document.getElementById('mg-finish').onclick();
    assert.equal(state.mafiaRep, 100);
    assert.equal(MAFIA_QUESTS[state.mafiaQuestIdx].id, 3);
  `);
});
