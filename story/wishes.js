// 家庭愿望 · 占位文案集中在这里。改引号里的中文就行。
// item 对应家具编号。want 未购买，using 已摆出，stored 买过但收起来了。
// 角色编号：leye 蕾叶，kokono 心玖，housaki 蓬咲，chisato 千樱梨，ningetsu 宁月。
const FAMILY_WISHES = {
  leye: {
    item: 'kumquat',
    want: '沙发边上还空着一块嘛。我想种棵金桔，等结果了给大家泡茶！',
    using: '我给金桔拍了张全家福。啊，忘记把我们五个拍进去了。',
    stored: '金桔怎么收起来了？它每天这个点都要晒太阳的呀。',
  },
  kokono: {
    item: 'fan',
    want: '旧货店那台风扇我算过了。只要再热十七天，买它就赚了。',
    using: '转到我这边吹四秒，转过去八秒。……我没计时，真的。',
    stored: '我才刚把风扇不摇头的毛病修好，怎么就收起来了？',
  },
  housaki: {
    item: 'shelf',
    want: '想要个漫画架。《鬼时雨》再堆下去，下面那摞就要变成凳子了。',
    using: '我特地把《鬼时雨》按顺序排好了。谁又把第八卷塞到第一卷前面了？',
    stored: '漫画架收起来以后，我又得从枕头底下找下一卷了。',
  },
  chisato: {
    item: 'tv',
    want: '我们家连台电视都没有，怎么成立伟大的娱乐公司啊！',
    using: '电视遥控器我找到了。谁拿它给茶几垫脚的？',
    stored: '等一下！我昨天放在这里的电视呢？存档还在吧？！',
  },
  ningetsu: {
    item: 'shelf',
    want: '如果买了漫画架……最上面那一层，可以留给我放点参考资料吗？',
    using: '我没看《鬼时雨》。我只是检查了一下，第八卷确实少印了两页。',
    stored: '那个架子……收起来之前，有人看见一本夹着笔记的漫画吗？',
  },
};

// 真正参加过上一局的人才会提到输赢。
const TV_REACTIONS = {
  leye: { win: '原来橙色的才是我的手柄啊！那刚刚赢的人真的是我？', lose: '上次那局我一直在给别人加油。下次轮到我赢了吧？' },
  chisato: { win: '上局冠军宣布，今天客厅的电视节目由我决定！', lose: '昨天那局是手柄的错。今天把三个手柄都给我，我再试试。' },
  housaki: { win: '通关画面只停了三秒。幸好我截图了。要看吗？', lose: '我研究了一下上局的录像。再来一次，马上。' },
};

// 小剧场。title 是标题，lines 每一行是一句，旁白只填 text。
// 前四段买下即解锁。最后两段是后续，hint 是还没解锁时的提示。
const WISH_SCENES = {
  kumquat: {
    item: 'kumquat', title: '第六位家庭成员',
    lines: [
      { text: '蕾叶把一张写着「新员工」的纸条贴在花盆上。' },
      { who: 'leye', say: '它包吃包住，每年还能交几颗金桔！' },
      { who: 'kokono', say: '行。那这笔钱记在绿化费里。' },
      { who: 'leye', say: '不记在人事费里吗？！' },
    ],
  },
  fan: {
    item: 'fan', title: '请勿摇头',
    lines: [
      { who: 'kokono', say: '店主说它有点小毛病，只能朝左边吹。' },
      { who: 'chisato', say: '那我们就坐到左边去嘛！' },
      { text: '五个人默默地坐到了沙发的左边。' },
      { who: 'kokono', say: '……更热了。' },
    ],
  },
  shelf: {
    item: 'shelf', title: '借阅登记',
    lines: [
      { who: 'housaki', say: '《鬼时雨》，一到十二卷。借走要在这里写名字。' },
      { who: 'ningetsu', say: '如果只是站在这里读完，应该不用登记吧？' },
      { text: '蓬咲往架子旁边推了一张小凳子。' },
      { who: 'housaki', say: '那你坐着看吧。' },
    ],
  },
  tv: {
    item: 'tv', title: '开机仪式',
    lines: [
      { text: '电视还没插电，三个手柄已经被瓜分了。' },
      { who: 'chisato', say: '粉色是我的！今天就来决定谁才是一家之主吧！' },
      { who: 'leye', say: '那我要橙色！蓬咲，怎么开始？' },
      { who: 'housaki', say: '先松手。你俩抢的是同一根电源线。' },
    ],
  },
  rematch: {
    item: 'tv', title: '家规第一条', hint: '让至少两位家人一起打完一局游戏。',
    lines: [
      { text: '茶几上多了一张写着「输的人洗碗」的纸。' },
      { who: 'kokono', say: '我说，怎么还要再打一局？' },
      { text: '纸条背面还有一行小字。' },
      { text: '「输的人有权要求重赛，次数不限。」' },
    ],
  },
  notebook: {
    item: 'shelf', title: '第十三卷', hint: '让蓬咲和宁月都读过《鬼时雨》。',
    lines: [
      { text: '书架上多了一本手写的《鬼时雨》第十三卷。' },
      { who: 'housaki', say: '「若有人敢动我家的人……」这页怎么全是划线？' },
      { who: 'ningetsu', say: '那是我的……国文笔记。' },
      { text: '最后一页，宁月认真地画了一张从店门口到后巷的路线图。' },
    ],
  },
};
