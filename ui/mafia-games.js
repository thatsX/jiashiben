function renderMafiaGame() {
  const g = mafiaGame;
  showModal(bookGameHTML(g));
  document.getElementById('modal-btn').style.display = 'none';
  document.getElementById('modal-box').scrollTop = 0;
}

function missionButton(action, label, disabled = false) {
  return `<button class="mission-go" onclick="mafiaGameAction('${action}')" ${disabled ? 'disabled' : ''}>${label}</button>`;
}

function bookGameHTML(g) {
  const count = g.matched.length;
  const tracing = ['trace','solved'].includes(g.phase);
  const stamped = g.phase === 'stamp';
  const slip = BOOK_CASES[stamped ? count-1 : count];
  const note = g.wrong?.message || (tracing ? BOOK_NOTES[g.phase] : stamped
    ? '这笔对上了！尾号是「' + g.bank[g.matched[count-1]].clue + '」。剩下的数字被印章挡住了。'
    : [BOOK_NOTES.first,BOOK_NOTES.second,BOOK_NOTES.third][count]);
  const money = n => n.toLocaleString('en-US');
  const mark = (i,field) => g.wrong?.index === i && g.wrong.field === field ? 'mismatch' : '';
  const entries = g.bank.map((item,i) => {
    const checked = g.matched.includes(i);
    return `<button class="bank-row ${checked ? 'checked':''}" onclick="mafiaGameAction('check',${i})" ${checked || stamped ? 'disabled' : ''}>
      <small>0${i+1}</small><span class="${mark(i,'day')}">6 月 ${item.day} 日</span>
      <strong class="${mark(i,'amount')}">${money(item.amount)}</strong>
      ${checked ? '<b>已核</b>' : '<i>核对</i>'}
    </button>`;
  }).join('');
  const stubs = g.matched.map(index => `<span>回单 0${index+1}<strong>${g.bank[index].clue}</strong></span>`).join('');
  const accounts = g.accounts.map((acct,i) => `
    <button class="bank-row account" onclick="mafiaGameAction('check',${i})" ${g.phase==='solved'?'disabled':''}>
      <span>${acct.name}</span><strong class="${mark(i,'code')}">${acct.code}</strong>
      ${g.phase==='solved' && acct.name===BOOK_ACCOUNTS[0] ? '<b>查实</b>' : ''}
    </button>`).join('');
  const slipHTML = tracing ? `<div class="book-clues">
    ${stubs}
    </div>` : `<div class="book-slip">
      <header>委托单 0${BOOK_CASES.indexOf(slip)+1}　·　${slip.job}</header>
      <div>6 月 ${slip.day} 日　<strong>${money(slip.gross)} 金</strong></div>
      <small>${slip.delay ? '次日到账' : '当天到账'}　／　${slip.fee ? '扣手续费 '+slip.fee+' 金' : '免手续费'}</small>
      ${stamped ? '<b class="book-stamp">核对无误</b>' : ''}
    </div>`;
  return `<section class="mission-board book-game">
    <header class="mission-head"><h2>教母的账本</h2><strong>${tracing ? '追查去向' : '已核 ' + count + ' / 3'}</strong>${g.phase==='solved'?'':taskControl('skip','跳过')}</header>
    <div class="book-voice"><img alt="心玖" src="assets/sprites/kokono_mafia.png"><div role="status">${note}</div></div>
    <div class="book-paper">
      ${slipHTML}
      <h3>${tracing ? '哪家收款方符合全部尾号？' : '点击对应的银行回单　/　实收金额'}</h3>
      ${tracing ? accounts : entries}
      <footer>${tracing ? '· 代表看不清的一位数字' : '实收金额 ＝ 票面金额 − 手续费'}</footer>
    </div>
    ${!tracing && count ? '<div class="book-stubs">'+stubs+'</div>' : ''}
    ${stamped ? missionButton('next',count===BOOK_CASES.length ? '拼起三张回单　→' : '下一张委托单　→') :
      g.phase==='solved' ? missionButton('finish','把账本递给心玖　→') : ''}
  </section>`;
}

