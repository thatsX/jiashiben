/* ============================================================
   core/preloader.js —— 资源预加载
   ============================================================ */

// 全局持有图片引用，防止浏览器丢弃缓存
const __preloadedImages = [];

function buildPreloadList() {
  const list = ['assets/chars_full/kokono_2.png','assets/sprites/kokono_sleep.png','assets/sprites/housaki_sleep.png'];

  if (typeof CHARACTERS !== 'undefined') {
    CHARACTERS.forEach(c => {
      list.push('assets/chars/' + c.id + '.png');
      list.push('assets/chars_full/' + c.id + '.png');
      list.push('assets/sprites/' + c.id + '.png');
      if (c.id !== 'leye' && c.id !== 'kokono') list.push('assets/sprites/' + c.id + '_tired.png');
      list.push('assets/sprites/' + c.id + '_exhausted.png');
      list.push('assets/sprites/' + c.id + '_mafia.png');
    });
  }

  if (typeof CUSTOMERS !== 'undefined') {
    CUSTOMERS.filter(c => !GUEST_ART[c.id]).forEach(c => {
      list.push('assets/customers/' + c.id + '.png');
    });
  }

  ['home', 'bedroom', 'bridge', 'nest'].forEach(name => {
    list.push('assets/bg/' + name + '.png');
  });

  ['stove', 'sink', 'counter', 'red-stool'].forEach(name => {
    list.push('assets/ui/' + name + '.png');
  });

  return list;
}

function startPreload(onProgress, onDone) {
  const urls = buildPreloadList();
  const total = urls.length;
  let done = 0;
  let finished = false;

  const finish = () => {
    if (finished) return;
    finished = true;
    if (onProgress) onProgress(1, total, total);
    // 延迟 500ms，让浏览器稳定缓存
    setTimeout(() => {
      if (onDone) onDone();
    }, 500);
  };

  // 60 秒兜底
  setTimeout(finish, 60000);

  if (total === 0) { finish(); return; }

  urls.forEach(url => {
    const img = new Image();

    // ★ 关键：持有引用，不让 GC 回收
    __preloadedImages.push(img);

    let counted = false;
    const next = () => {
      if (counted) return;
      counted = true;
      done++;
      if (onProgress) onProgress(done / total, done, total);
      if (done >= total) finish();
    };

    img.onload = () => {
      // ★ 关键：decode() 确保图片可以被立即绘制
      if (img.decode) {
        img.decode().then(next).catch(next);
      } else {
        next();
      }
    };
    img.onerror = next;
    img.src = url;

    // 单张图 15 秒超时，避免某张图卡住整个流程
    setTimeout(next, 15000);
  });
}
