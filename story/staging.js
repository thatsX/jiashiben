// 试映和正式游戏共用同一份演出。只复制台词，不在这里发奖励或结算。
function affinityScene(id, story) {
  const name = characters.find(c => c.id === id).name.slice(2);
  const solo = id === 'leye';
  return {
    id: 'affinity-' + id + '-' + story.at, title: name + ' · 好感 ' + story.at,
    lines: story.lines.map((line, index) => ({
      ...(index === 0 ? { bg: solo && story.at <= 40 ? 'restaurant' : 'assets/bg/home.png' } : {}),
      cast: solo ? { center: line.img || 'leye' } :
        { left: line.leyeImg || 'leye', right: line.img || (id === 'kokono' ? 'kokono_2' : id) },
      ...(solo && line.who ? { mode: '独白' } : {}),
      ...line,
    })),
  };
}

function settlementScene(key) {
  const label = {big:'大赚',small:'小赚',slightLoss:'小亏',bigLoss:'大亏'}[key];
  const lines = STORY.settlement[key].map(line => ({ ...line }));
  lines[0].bg = key === 'big' ? 'assets/bg/bedroom.png' : 'restaurant';
  lines[0].cast = {left:'leye', right:'kokono_2'};
  return {title:'结算 · ' + label, lines, skippable:true};
}

// 每个动作对应原文的一句，可以在试映中直接选到那一拍。
const FATIGUE_BEATS = {
  tired: {
    housaki: ['拖出来','打盹'],
    chisato: ['逞强','倒回去','打盹'],
    ningetsu: ['揉眼','点瞌睡','打盹','打盹','睡着'],
  },
  exhausted: {
    leye: ['站稳','摇晃','失衡','栽倒'],
    kokono: ['坐睡','叫不醒','坐睡','抬走'],
    housaki: ['敲门','蒙头','睡着'],
    chisato: ['看电视','躺平','逞强','倒回去'],
    ningetsu: ['放空','发亮','领悟'],
  },
};

function fatigueScene(id, type) {
  const name = characters.find(c => c.id === id).name.slice(2);
  const bedroom = (type === 'exhausted' && id === 'housaki') || (type === 'tired' && id === 'chisato');
  const diner = id === 'leye' || id === 'kokono';
  const bg = diner ? 'restaurant' : bedroom ? 'assets/bg/bedroom.png' : 'assets/bg/home.png';
  return {
    title: (type === 'tired' ? '劳累' : '累趴') + ' · ' + name, skippable:true,
    lines: STORY[type][id].map((line,i) => ({
      ...(i === 0 ? {bg} : {}),
      ...line, vignette: FATIGUE_BEATS[type][id][i] || '打盹', patient: id, condition: type,
    })),
  };
}

function fatigueReel(scenes) {
  return {
    title: '收工后', skippable: true,
    lines: scenes.flatMap(scene => scene.lines.map(line => ({ ...line, caption:scene.title }))),
  };
}
