// 小游戏共用固定步长。失焦时冻结进度，换场时统一解绑按键。
let arcade = null;
const arcadeEl = id => document.getElementById(id);

function stopArcade() {
  if (!arcade) return;
  clearInterval(arcade.timer);
  window.removeEventListener('keydown', arcade.down);
  window.removeEventListener('keyup', arcade.up);
  window.removeEventListener('blur', arcade.blur);
  arcade = null;
}

function openArcade(content, controls) {
  stopArcade();
  arcadeEl('modal').classList.add('mission');
  showModal(content);
  arcadeEl('modal-btn').style.display = 'none';
  arcadeEl('modal-box').scrollTop = 0;
  const game = arcade = { ...controls, paused:false };
  game.down = e => {
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.key === 'Escape' || e.key.toLowerCase() === 'p') {
      if (!e.repeat) pauseArcade(!game.paused);
      return;
    }
    if (!game.paused && game.key(e.key.toLowerCase(),true,e.repeat)) e.preventDefault();
  };
  game.up = e => game.key(e.key.toLowerCase(),false,false);
  game.blur = () => pauseArcade(true);
  window.addEventListener('keydown',game.down);
  window.addEventListener('keyup',game.up);
  window.addEventListener('blur',game.blur);
  arcadeEl('arcade-pause').onclick = () => pauseArcade(true);
  arcadeEl('arcade-resume').onclick = () => pauseArcade(false);
  game.timer = setInterval(() => {
    if (game === arcade && !game.paused && game.active()) game.tick();
  }, 1000/60);
}

function pauseArcade(paused) {
  if (!arcade || !arcade.active()) return;
  arcade.paused = paused;
  if (paused) arcade.release?.();
  arcadeEl('arcade-cover').hidden = !paused;
}

function arcadeDrag(id, move) {
  const el = arcadeEl(id);
  function drag(e) {
    if (!arcade || arcade.paused) return;
    const rect = el.getBoundingClientRect();
    move(Math.max(0, Math.min(1,(e.clientX-rect.left)/rect.width)));
  }
  el.onpointerdown = e => {
    if (e.button !== 0) return;
    el.setPointerCapture(e.pointerId);
    drag(e);
  };
  el.onpointermove = e => { if (el.hasPointerCapture(e.pointerId)) drag(e); };
}

// 给已存在的元素重播一次命中动画。
function arcadeFlash(id, effect) {
  const el = arcadeEl(id);
  el.classList.remove(effect);
  void el.offsetWidth;
  el.classList.add(effect);
}
