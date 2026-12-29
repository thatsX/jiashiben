/* ============================================================
   data/loan.js —— 贷款还清过场动画
   ★ 台词自己改 ★
   ============================================================ */

const LOAN_CLEAR_SCRIPT = {
  id: 'loan-clear',
  lines: [
    {
      bg: 'assets/bg/home.png',
      sprites: [],
      portrait: null,
      text: '——最后一笔贷款，还清了。',
    },
    {
      portrait: 'leye',
      portraitSide: 'center',
      who: '蕾叶',
      camera: '推近', say: '现在开始，负债就彻底清零了——',
    },
    {
      portrait: 'leye',
      portraitSide: 'center',
      who: '蕾叶',
      emotion: '兴奋', say: '意味着以后的都是盈利！',
    },
    {
      portrait: 'kokono_2',
      portraitSide: 'center',
      who: '心玖',
      action: '点头', say: '总算是能稍微松一口气……',
    },
    {
      portrait: 'kokono',
      portraitSide: 'center',
      who: '心玖',
      emotion: '无语', say: '难得你有靠谱一次。',
    },
    {
      portrait: 'leye',
      portraitSide: 'center',
      who: '蕾叶',
      emotion: '得意', action: '前倾', say: '我说过了，我们的family在一起就是战无不胜的！',
    },
  ],
};