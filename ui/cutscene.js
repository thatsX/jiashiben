// 舞台常驻。换一句话仅更新变化的图层，保留没有换人的立绘和小人动作。
function stageNode(name) {
  return document.getElementById('cs-' + name);
}

function mountCutscene() {
  const modal = document.getElementById('modal');
  modal.classList.add('show', 'cutscene');
  document.getElementById('modal-btn').style.display = 'none';
  document.getElementById('modal-text').innerHTML = `
    <div class="cs-root" id="cs-root">
      <div class="cs-screen" onclick="advanceCutscene()">
        <div class="cs-camera" id="cs-camera">
          <div id="cs-bg"></div>
          <div class="cutscene-stage" id="cs-props"></div>
          <div class="cutscene-stage" id="cs-sprites"></div>
          <div id="cs-vignette" aria-hidden="true"></div>
          <div class="cs-cast" id="cs-cast">
            ${['left','center','right'].map(side => `<div id="cs-${side}" class="cs-actor ${side}"></div>`).join('')}
          </div>
        </div>
        <div class="cs-dialogue" id="cs-dialogue">
          <b id="cs-name"></b>
          <div id="cs-copy"><span id="cs-shown"></span><span id="cs-pending" aria-hidden="true"></span></div>
          <div class="cs-footer"><span id="cs-count"></span><span id="cs-hint"></span></div>
        </div>
      </div>
      <div class="cs-tools">
        <b id="cs-title"></b>
        <button id="cs-log" onclick="toggleCutsceneHistory();this.blur()">回看</button>
        <button id="cs-skip" onclick="skipCutscene()">跳过已读</button>
      </div>
      <div id="cs-history" hidden></div>
    </div>`;
}

function stageProps(decos = []) {
  return decos.map(d => `<div class="cutscene-deco"
    style="left:${d.x}%;top:${d.y}%;width:${d.w || 100}px;height:${d.h || 30}px;
    background:${d.color || '#fff'};color:${d.textColor || '#333'};font-size:${d.fontSize || 12}px;
    border:${d.border ?? '2px solid #333'}">${d.text || ''}</div>`).join('');
}

function stageSprites(sprites = []) {
  return sprites.map(s => {
    const c = characters.find(member => member.id === s.id);
    if (!c) return '';
    const src = s.img || (s.anim === 'sleep' ? s.id + '_sleep' : s.id);
    return `<div class="sprite ${s.anim ? 'anim-' + s.anim : ''}" style="left:${s.x}%;top:${s.y}%">
      <img src="assets/sprites/${src}.png" alt="${c.name}">
    </div>`;
  }).join('');
}

function stageActors(scene) {
  if (scene.cast) return scene.cast;
  return scene.portrait ? { [scene.portraitSide || 'center']: scene.portrait } : {};
}

function speakerId(line) {
  const c = characters.find(c => c.name === line.who || c.name.slice(2) === line.who);
  return c?.id || line.portrait?.split('_')[0] || '';
}

function dialogueMode(line) {
  if (line.mode) return line.mode;
  if (!line.who) return '旁白';
  return /^（.*）$/.test(line.say) ? '独白' : '对白';
}

// 有对应的表情就用原图。缺少表情的角色只加漫画符号，保留这句原来的立绘。
// 坐标相对原图。每张图用头顶和腰线定义可见高度，图中的透明边不参与缩放。
// 字段依次为宽高比、头顶、腰线、中心线、表情符号、额头怒气、脸颊汗滴。
const PORTRAIT_FRAMES = {
  leye:           [404/398, 0, 82, 41, [10, 9], [20,19], [56,46]],
  chisato:        [392/420, 0, 83, 47, [81, 6], [26,21], [66,53]],
  ningetsu:       [423/418, 0, 83, 54, [85, 9], [36,24]],
  housaki:        [302/390, 0, 82, 49, [87,10], [72,21], [69,50]],
  kokono:         [398/453, 0, 90, 45, [83, 8], [64,23]],
  kokono_2:       [345/433, 0, 83, 53, [16, 8], [39,19], [73,56]],
  leye_mafia:     [1, 11, 76, 50, [79,16], [34,27], [65,51]],
  chisato_mafia:  [1,  7, 74, 51, [79,14], [38,23], [68,49]],
  ningetsu_mafia: [1, 10, 75, 54, [81,16], [40,25]],
  housaki_mafia:  [532/553,18,80, 51, [79,24], [37,35], [63,58]],
  kokono_mafia:   [1, 10, 77, 53, [80,15], [64,24]],
};

function portraitLayout(img) {
  const [ratio, top, waist, center, mark, anger, cheek] = PORTRAIT_FRAMES[img];
  const height = 100 / (waist - top);
  return `--art-height:${100*height}%;--art-width:${100*height*ratio}cqh;
    --top:${-top}%;--center:${-center}%;--pivot:${center}% ${waist}%;
    --mark-x:${mark[0]}%;--mark-y:${mark[1]}%;--anger-x:${anger[0]}%;--anger-y:${anger[1]}%;
    --cheek-x:${cheek?.[0] || 0}%;--cheek-y:${cheek?.[1] || 0}%`;
}
const CUTSCENE_FACES = {
  kokono: { 无语: 'kokono', 开心: 'kokono_2' },
};

const CUTSCENE_MARKS = {
  得意: '<path d="M31 3 Q31 23 51 26 Q31 30 29 51 Q25 31 6 30 Q26 25 31 3Z"/>',
  兴奋: '<path d="M21 10 Q22 26 36 28 Q21 31 19 48 Q17 32 3 31 Q18 27 21 10Z M43 3 Q44 12 53 14 Q44 16 42 25 Q41 17 33 16 Q41 13 43 3Z"/>',
  开心: '<path fill="#ff9083" d="M27 47C-22 17 21 -5 28 17C42 -7 74 24 27 47Z"/>',
  震惊: '<path fill="#ff604e" d="M18 5L33 7 26 34 18 33Z M40 14L52 21 35 38 30 35Z"/><circle fill="#ff604e" cx="21" cy="44" r="5"/>',
  尴尬: '<path fill="white" d="M13 39C-8 28 5 10 29 10S64 36 34 40L25 48 25 41Z"/><path d="M15 26h1m10 0h1m10 0h1" stroke-width="5"/>',
  生气: '<path fill="#ff554d" d="M12 6 Q28 9 24 24 Q12 25 5 17 L10 13 Q14 18 18 18 Q17 13 10 12Z M33 4L39 7Q35 12 35 17Q40 17 46 10L51 17Q43 25 29 23Q28 12 33 4Z M7 32 Q13 27 24 30Q26 42 17 50L12 45Q17 40 17 36Q12 36 9 39Z M30 30Q44 28 52 36L47 41Q41 36 36 36Q36 42 42 47L35 51Q27 42 30 30Z"/>',
  沮丧: '<path fill="#9c8bbb" d="M7 5H16V25H22L11 39 2 25H7Z M32 16H41V36H48L36 51 25 36H32Z"/>',
  无语: '<path stroke="#544d86" stroke-width="6" d="M12 7v21M24 5v34M36 10v35M48 15v11"/>',
  冷汗: '<path fill="#6cdaff" d="M30 4C29 14 10 28 14 40C20 57 47 50 43 31Z"/><path fill="none" stroke="white" d="M24 29 Q18 38 25 42"/>',
};

function actorExpression(base, mood, mafia = false) {
  if (!base) return { img:'', emotion:'' };
  const id = base.split('_')[0];
  if (id === 'ningetsu' && (mood === '冷汗' || mood === '心虚')) mood = '';
  if (mafia) return { img:id + '_mafia', emotion:mood };
  const face = CUTSCENE_FACES[id]?.[mood];
  return face ? { img: face, emotion: '' } : { img: base, emotion: mood };
}

function emotionMark(emotion) {
  const paths = CUTSCENE_MARKS[emotion === '心虚' ? '冷汗' : emotion];
  return paths ? `<svg aria-hidden="true" viewBox="0 0 56 56" fill="#ffdb4a" stroke="#342639" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${paths}</svg>` : '';
}

function drawCutscene(run, line) {
  const { scene, drawn } = run;
  const root = stageNode('root');
  root.dataset.mode = dialogueMode(line);
  root.dataset.patient = line.patient || '';
  root.dataset.location = !line.patient ? '' : scene.bg === 'restaurant' ? 'diner'
    : scene.bg === 'assets/bg/bedroom.png' ? 'bedroom' : 'home';
  root.dataset.speaker = line.who ? speakerId(line) : '';
  if (!drawn.ready || scene.bg !== drawn.bg) {
    const bg = stageNode('bg');
    const diner = scene.bg === 'restaurant';
    bg.style.backgroundImage = scene.bg && !diner ? `url("${scene.bg}")` : '';
    bg.innerHTML = diner ? `<div class="cutscene-diner" aria-hidden="true">${dinerSceneryHTML()}${stageCounters()}</div>` : '';
    drawn.bg = scene.bg;
  }
  if (!drawn.ready || scene.decos !== drawn.decos) {
    stageNode('props').innerHTML = stageProps(scene.decos);
    drawn.decos = scene.decos;
  }
  if (!drawn.ready || scene.sprites !== drawn.sprites) {
    stageNode('sprites').innerHTML = stageSprites(scene.sprites);
    drawn.sprites = scene.sprites;
  }

  if (!drawn.ready || drawn.line !== line) {
    stageNode('vignette').innerHTML = vignetteHTML(line);
    drawn.line = line;
  }
  const actors = line.patient ? (line.who ? {right:speakerId(line)} : {}) : stageActors(scene);
  const mafia = (run.id.startsWith('quest-') || run.id === 'ending-godfather')
    && scene.bg !== 'assets/bg/bedroom.png';
  const focus = line.focus || speakerId(line);
  const camera = stageNode('camera');
  camera.dataset.camera = line.camera || '';
  camera.dataset.effect = line.effect || '';
  const cast = stageNode('cast');
  cast.dataset.duo = !!(actors.left && actors.right);
  for (const side of ['left','center','right']) {
    const slot = stageNode(side);
    const base = actors[side];
    const speaking = !!base && base.split('_')[0] === focus;
    const mood = speaking || !focus ? (run.options.mood || line.emotion) : line.reaction;
    const { img, emotion } = actorExpression(base, mood || '', mafia);
    if (!drawn.ready || drawn[side] !== img) {
      const src = 'assets/' + (mafia ? 'sprites/' : 'chars_full/') + img + '.png';
      slot.dataset.actor = img || '';
      slot.innerHTML = img ? `<div class="cs-pose" style="${portraitLayout(img)}">
        <img src="${src}" alt="">
        <img class="cs-shadow" src="${src}" alt="" aria-hidden="true">
        <i class="cs-mark" id="cs-mark-${side}" aria-hidden="true"></i>
      </div>` : '';
      slot.hidden = !img;
      drawn[side] = img;
      slot.dataset.emotion = '';
    }
    if (!img) continue;
    slot.dataset.role = !focus ? 'both' : speaking ? 'speaking' : 'listening';
    if (slot.dataset.emotion !== emotion) {
      slot.dataset.emotion = emotion;
      // 心玖的无语脸和墨镜造型本身就有汗，不再叠第二滴。
      const sweat = emotion === '心虚' || emotion === '冷汗';
      stageNode('mark-' + side).innerHTML = sweat && !PORTRAIT_FRAMES[img][6] ? '' : emotionMark(emotion);
    }
    slot.dataset.action = speaking || !focus ? line.action || '' : '';
  }
  drawn.ready = true;
  stageNode('name').textContent = line.who ? line.who + (root.dataset.mode === '独白' ? ' · 心声' : '') : '旁白';
  stageNode('title').textContent = line.caption || run.title;
  stageNode('skip').disabled = !run.canSkip;
  stageNode('skip').textContent = run.script.skippable ? '跳过动画' : '跳过已读';
  stageNode('skip').hidden = !!run.options.preview;
  stageNode('copy').scrollTop = 0;
}

function fitsDialogueBox(message) {
  const copy = stageNode('copy');
  if (!copy.clientHeight) return true;
  stageNode('shown').textContent = '';
  stageNode('pending').textContent = message;
  return copy.scrollHeight <= copy.clientHeight + 1;
}

function displayCutsceneText(run) {
  const typing = run.visible < run.letters.length;
  stageNode('shown').textContent = run.letters.slice(0, run.visible).join('');
  // 尚未出现的字预留空间，打字时对话框高度不跳。
  stageNode('pending').textContent = run.letters.slice(run.visible).join('');
  const more = run.page + 1 < run.pages.length;
  stageNode('count').textContent = (run.index + 1) + ' / ' + run.script.lines.length +
    (run.pages.length > 1 ? ' · ' + (run.page + 1) + '/' + run.pages.length : '');
  const end = !more && run.index === run.script.lines.length - 1 && !run.queue.length;
  stageNode('hint').textContent = run.auto ? '自动播放' : typing ? '点击显示全文' : more ? '接着读 ▼' : end ? '点击结束 ◆' : '点击继续 ▼';
}

function drawCutsceneHistory(run) {
  const panel = stageNode('history');
  panel.hidden = !run.reading;
  stageNode('log').textContent = run.reading ? '返回' : '回看';
  stageNode('skip').disabled = run.reading || !run.canSkip;
  stageNode('root').dataset.paused = run.reading;
  if (!run.reading) return;
  panel.innerHTML = '';
  for (const line of run.history) {
    const row = document.createElement('p');
    row.textContent = (line.who ? line.who + '　' : '') + (line.say ?? line.text);
    panel.appendChild(row);
  }
  panel.scrollTop = panel.scrollHeight;
}
