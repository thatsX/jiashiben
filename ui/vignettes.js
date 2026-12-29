// 复用餐厅当前的设备与装饰，省掉排班标签和按钮。
function stageCounters() {
  return '<div class="layer-stations-front">' + Object.entries(STATION_SPOTS).map(([id,spot]) => {
    const level = state.stationUpgrades[id] || 0;
    return `<div class="station ${id}" data-level="${level}" style="left:${spot.x}%">
      ${equipmentHTML(id,level)}${counterDecorHTML(id,state.dinerFit.displayed)}
    </div>`;
  }).join('') + '</div>';
}

// 小人动作都在对话框上方的舞台里完成，不依赖设备的像素尺寸。
function vignetteHTML(line) {
  const { vignette: beat, patient: id, condition } = line;
  if (!beat) return '';
  const sprite = (name, role) => `<img class="${role}" src="assets/sprites/${name}.png" alt="">`;
  const zzz = '<span class="cs-zzz">z<sup>Z</sup></span>';
  if (beat === '睡觉' || beat === '撞飞') {
    return `<div class="cs-bed-scene" data-beat="${beat}">
      <div class="cs-bed"></div>
      ${sprite('kokono_sleep','cs-sleeper')}
      ${beat === '睡觉' ? zzz : sprite('leye','cs-runner') + '<b class="cs-bang">咚！</b>'}
    </div>`;
  }
  const wrapped = id === 'housaki' && condition === 'exhausted';
  const visitor = beat === '拖出来' ? 'leye' : speakerId(line);
  const dinerVisitor = id === 'kokono' && visitor && visitor !== id;
  const sleepy = ['点瞌睡','打盹','睡着','坐睡','躺平','蒙头'].includes(beat);
  const carry = beat === '抬走';
  const recline = ['躺平','看电视','打盹','倒回去','逞强'].includes(beat) && id === 'chisato';
  const reaction = {叫不醒:'？！',逞强:'！',栽倒:'咚！',敲门:'叩叩',领悟:'+1',放空:'···',揉眼:'···',摇晃:'？'}[beat];
  return `<div class="cs-after" data-beat="${beat}" data-person="${id}" data-condition="${condition}">
    ${wrapped || (id === 'chisato' && condition === 'tired') ? '<div class="cs-bed"></div>' : ''}
    <div class="cs-contact"></div>
    <div class="cs-patient${recline ? ' recline' : ''}${wrapped ? ' wrapped' : ''}">
      ${sprite(id + (wrapped ? '_sleep' : '_' + condition), 'cs-body')}
      ${wrapped ? '<i class="cs-quilt"></i>' : ''}
      ${['发亮','领悟'].includes(beat) ? '<i class="cs-glint">✦</i>' : ''}
      ${beat === '揉眼' ? '<i class="cs-rub"></i>' : ''}
      ${beat === '看电视' ? '<i class="cs-remote"></i>' : ''}
      ${carry ? sprite('leye','cs-helper a') + sprite('housaki','cs-helper b') : ''}
    </div>
    ${sleepy ? zzz : ''}
    ${reaction ? '<b class="cs-reaction">' + reaction + '</b>' : ''}
    ${visitor && visitor !== id && !dinerVisitor ? sprite(visitor, 'cs-visitor') : ''}
  </div>${dinerVisitor ? sprite(visitor, 'cs-diner-visitor') : ''}`;
}
