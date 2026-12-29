// 过场只负责播放。经营、奖励、结局由原调用方在整个队列结束后处理一次。
let cutscene = null;
const readChapters = new Set();

function chapterInfo(script) {
  const titles = {
    'opening-living': '开场 · 客厅', 'opening-bedroom': '开场 · 卧室',
    'loan-clear': '贷款还清', bankrupt: '桥洞下', success: '重返 NEST',
    zaojie_script: '餐馆奇遇', 'ending-godfather': '极道终章',
  };
  const quest = !script.id && MAFIA_QUESTS.find(q => MAFIA_QUESTS_SCRIPTS[q.id] === script.lines);
  const id = script.id || (quest ? 'quest-' + quest.id : '');
  return { id, title: script.title || titles[id] || quest?.title || '家是本' };
}

// 已读属于这台设备，重开和破产后仍保留。禁用本地存储时仅在当前页面有效。
function chapterRead(id, mark = false) {
  if (!id) return false;
  const key = 'jiasheben.read.' + id;
  if (mark) readChapters.add(id);
  try {
    if (mark) localStorage.setItem(key, '1');
    else if (localStorage.getItem(key) === '1') readChapters.add(id);
  } catch { /* file 页面或隐私模式下可能无权存取 */ }
  return readChapters.has(id);
}

function playCutscene(script, callback, options) {
  playCutscenes([script], callback, options);
}

function playCutscenes(scripts, callback, options = {}) {
  if (cutscene) cleanupCutscene();
  cutscene = {
    queue: scripts.filter(s => s?.lines?.length), callback, options, history: [],
    timer: null, reading: false, index: 0,
  };
  mountCutscene();
  window.addEventListener('keydown', cutsceneKey);
  nextCutscene();
}

function nextCutscene() {
  const run = cutscene;
  clearTimeout(run.timer);
  run.script = run.queue.shift();
  if (!run.script) {
    cleanupCutscene();
    run.callback?.();
    return;
  }
  const { id, title } = chapterInfo(run.script);
  run.id = id;
  run.title = title;
  run.canSkip = run.script.skippable === true || (!run.options.preview && chapterRead(id));
  run.start = run.history.length;
  run.index = 0;
  run.scene = {};
  run.drawn = {};
  renderCutsceneLine();
}

// 旧剧本的背景、道具、立绘一直有效。换景清场，表情、镜头、动作只作用于当前句。
function stageAt(scene, line) {
  const next = line.bg !== undefined ? { bg: line.bg } : { ...scene };
  for (const prop of ['sprites','decos','portrait','portraitSide','cast']) {
    if (line[prop] !== undefined) next[prop] = line[prop];
  }
  return next;
}

function renderCutsceneLine() {
  const run = cutscene;
  clearTimeout(run.timer);
  const line = run.script.lines[run.index];
  run.scene = stageAt(run.scene, line);
  drawCutscene(run, line);
  const message = line.say ?? line.text ?? '';
  run.pages = line.auto ? [message] : splitDialogue(message, fitsDialogueBox);
  run.page = 0;
  run.auto = line.auto ? (typeof line.auto === 'number' ? line.auto : 1200) : 0;
  run.instant = run.auto || line.instant || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  run.options.onLine?.(run.index);
  showDialoguePage(run);
}

// 按当前字号和可用宽度分页。尽量在句末停顿，避免拆开英文、引号和省略号。
function splitDialogue(message, fits) {
  const pages = [];
  while (message && !fits(message)) {
    const chars = Array.from(message);
    let low = 1, high = chars.length;
    while (low + 1 < high) {
      const mid = Math.floor((low + high) / 2);
      if (fits(chars.slice(0,mid).join(''))) low = mid;
      else high = mid;
    }
    let cut = low, best = -Infinity;
    for (let i = Math.max(1,Math.floor(low * .45)); i <= low; i++) {
      const prev = chars[i-1], next = chars[i] || '';
      const sentence = /[。！？…」”）]/.test(prev);
      const pause = /[，、：；\s]/.test(prev);
      const awkward = /[「“（]/.test(prev) || /[。！？…」”，、：；）]/.test(next)
        || /[\w]/.test(prev) && /[\w]/.test(next);
      const score = (sentence ? 2 : pause ? 1 : 0) + i/low
        - (awkward ? 6 : 0) - (chars.length - i < 6 ? 3 : 0);
      if (score > best) { cut = i; best = score; }
    }
    pages.push(chars.slice(0,cut).join(''));
    message = chars.slice(cut).join('');
  }
  pages.push(message);
  return pages;
}

function showDialoguePage(run) {
  const line = run.script.lines[run.index];
  const content = run.pages[run.page];
  if (!run.page) run.history.push({who:line.who, text:content});
  else run.history[run.history.length-1].text += content;
  run.letters = Array.from(content);
  run.visible = run.instant ? run.letters.length : 0;
  stageNode('copy').scrollTop = 0;
  tickCutscene();
}

function tickCutscene() {
  const run = cutscene;
  const typing = run.visible < run.letters.length;
  if (typing) run.visible++;
  displayCutsceneText(run);
  if (run.visible < run.letters.length) {
    const pause = /[。！？…，]/.test(run.letters[run.visible - 1]) ? 80 : 26;
    run.timer = setTimeout(tickCutscene, pause);
  } else if (run.auto) {
    run.deadline = Date.now() + run.auto;
    run.timer = setTimeout(advanceCutscene, run.auto);
  }
}

function advanceCutscene() {
  const run = cutscene;
  if (!run || run.reading) return;
  clearTimeout(run.timer);
  if (run.visible < run.letters.length) {
    run.visible = run.letters.length;
    displayCutsceneText(run);
    return;
  }
  if (run.page + 1 < run.pages.length) {
    run.page++;
    showDialoguePage(run);
    return;
  }
  if (++run.index >= run.script.lines.length) {
    if (!run.options.preview) chapterRead(run.id, true);
    nextCutscene();
  } else renderCutsceneLine();
}

function skipCutscene() {
  if (!cutscene?.canSkip || cutscene.reading) return;
  nextCutscene();
}

function toggleCutsceneHistory() {
  const run = cutscene;
  if (!run) return;
  run.reading = !run.reading;
  if (run.reading) {
    clearTimeout(run.timer);
    if (run.auto) run.auto = Math.max(1, run.deadline - Date.now());
  }
  drawCutsceneHistory(run);
  if (!run.reading) tickCutscene();
}

function cutsceneKey(event) {
  if (!cutscene || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
  if (event.target.closest?.('select,input,textarea,button')) return;
  if (event.key === 'Escape' && cutscene.reading) toggleCutsceneHistory();
  else if (!cutscene.reading && [' ', 'Enter'].includes(event.key)) {
    event.preventDefault();
    advanceCutscene();
  }
}

// 试映专用。重建目标句之前的布景，不实际播放前面的自动动作。
function previewCutsceneLine(index) {
  const run = cutscene;
  if (!run?.options.preview || !run.script.lines[index]) return;
  if (run.reading) {
    run.reading = false;
    drawCutsceneHistory(run);
  }
  run.index = index;
  const previous = run.script.lines.slice(0, index);
  run.history = run.history.slice(0, run.start).concat(previous);
  run.scene = previous.reduce(stageAt, {});
  run.drawn = {};
  renderCutsceneLine();
}

function cleanupCutscene() {
  clearTimeout(cutscene?.timer);
  cutscene = null;
  window.removeEventListener('keydown', cutsceneKey);
  document.getElementById('modal').classList.remove('cutscene');
  document.getElementById('modal-text').innerHTML = '';
  closeModal();
}
