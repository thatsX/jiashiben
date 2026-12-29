// 两个小游戏只持有本局数据，正式流程由各自的完成回调接回。
let mafiaGame = null;

function shuffledCaseItems(items) {
  const copy = items.slice();
  for (let i = copy.length-1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i+1));
    [copy[i],copy[j]] = [copy[j],copy[i]];
  }
  return copy;
}

function createBookCase() {
  const code = String(1000 + Math.floor(Math.random() * 9000));
  const receipts = BOOK_CASES.map(slip => ({
    day:slip.day + slip.delay, amount:slip.gross - slip.fee,
    clue: Array.from(code,(digit,col) => slip.visible.includes(col+1) ? digit : '·').join(''),
  }));
  const accounts = BOOK_ACCOUNTS.map((name,i) => {
    const digits = Array.from(code);
    if (i) digits[i-1] = String((Number(digits[i-1])+3)%10);
    return {name, code:digits.join('')};
  });
  // 干扰项各只错一栏，不能凭日期或金额单独锁定。
  const bank = shuffledCaseItems([...receipts,
    {day:receipts[0].day, amount:receipts[2].amount},
    {day:receipts[1].day, amount:BOOK_CASES[2].gross},
  ]);
  return {kind:'book', bank, accounts:shuffledCaseItems(accounts), matched:[], phase:'pair', wrong:null};
}

function checkBookItem(game, index) {
  if (game.phase === 'trace') {
    const account = game.accounts[index];
    if (!account) return;
    const clues = game.matched.map(n => game.bank[n].clue);
    const mismatch = Array.from(account.code).findIndex((digit,i) =>
      clues.some(code => code[i] !== '·' && code[i] !== digit));
    if (mismatch >= 0) {
      game.wrong = {index, field:'code', message:'第 ' + (mismatch+1) + ' 位没对上。把三张回单按同一列看。'};
      return;
    }
    game.phase = 'solved';
    game.wrong = null;
    return;
  }
  if (game.phase !== 'pair' || game.matched.includes(index)) return;
  const slip = BOOK_CASES[game.matched.length];
  const entry = game.bank[index];
  if (!entry) return;
  if (entry.day !== slip.day + slip.delay) {
    game.wrong = {index,field:'day',message:slip.delay ? '注意「次日」。这笔要往后数一天。' : '这张是当天到账，日期要和委托单一致。'};
  } else if (entry.amount !== slip.gross - slip.fee) {
    game.wrong = {index,field:'amount',message:slip.fee ? '手续费还没扣对。' + slip.gross + ' 减 ' + slip.fee + '，再找一找。' : '这张不用扣手续费。直接找票面上的金额。'};
  } else {
    game.wrong = null;
    game.matched.push(index);
    game.phase = 'stamp';
  }
}

function startMafiaGame(game, done) {
  if (mafiaGame) return;
  mafiaGame = game;
  game.done = done;
  document.getElementById('modal').classList.add('mission');
  if (game.kind === 'battle') return openNest(game);
  if (game.kind === 'task') return openTaskGame(game);
  renderMafiaGame();
}

function finishMafiaGame() {
  const game = mafiaGame;
  if (!game || game.training || !['won','lost','solved'].includes(game.phase)) return;
  stopArcade();
  mafiaGame = null;
  document.getElementById('modal').classList.remove('mission');
  closeModal();
  game.done?.(game.phase !== 'lost',game.report?.reason);
}

function mafiaGameAction(action, value) {
  const game = mafiaGame;
  if (!game || (game.kind==='task' && arcade?.paused)) return;
  if (action === 'finish') return finishMafiaGame();
  if (action==='skip' && ['task','book'].includes(game.kind)) {
    game.phase='solved';
    return finishMafiaGame();
  }
  if (game.kind==='task') {
    taskAction(game,action,value);
    return paintTask(game);
  }
  if (game.kind !== 'book') return;
  if (action === 'check') checkBookItem(game,value);
  else if (action === 'next' && game.phase === 'stamp') {
    game.phase = game.matched.length === BOOK_CASES.length ? 'trace' : 'pair';
  } else return;
  renderMafiaGame();
}

