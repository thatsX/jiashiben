// 账本是剧情中的道具。金额只供推理，不计入玩家的营业账或任务收入。
// visible 指回单上能看清尾号的第几位。
const BOOK_CASES = [
  { job:'东街 · 音箱搬运', day:12, gross:8600, fee:0, delay:0, visible:[3,4] },
  { job:'西街 · 清点器材', day:12, gross:9000, fee:400, delay:1, visible:[2] },
  { job:'后巷 · 拆旧招牌', day:13, gross:12800, fee:600, delay:0, visible:[1] },
];
const BOOK_ACCOUNTS = ['北口工程部','东街音响行','西街货运社','车站广告社'];
const BOOK_NOTES = {
  first: '蕾叶，把委托单和银行回单对上。先找日期和金额都一样的那张。',
  second: '看清楚小字。这笔隔天才入账，还得扣掉手续费。',
  third: '日期一样也别急着盖章。再算算实际到账多少？',
  trace: '三张回单的章都糊了……把露出来的尾号拼在一起，能看出钱去了哪儿吗？',
  solved: '北口工程部……我查了他们的施工地址。蕾叶，那是 NEST。',
};

// NEST 回合指挥。格号从左上角 0 到右下角 14，每行三格。delay 越小，普攻越早行动。
const NEST_TEAM = {
  chisato: {name:'千樱梨', role:'近战', hp:200, atk:11, delay:13, skill:'顶住', move:'千樱梨联盟', tip:'同一横排全员（含自己）加 35 点盾。只挡出手时自己九宫格内敌人的拆台，每轮共挡 1 格，不打断技能。'},
  leye: {name:'蕾叶', role:'近战', hp:146, atk:16, delay:11, skill:'横扫', move:'FAMILY！', tip:'横扫自己所在的九宫格，范围内所有敌人各受 46 点伤害。'},
  housaki: {name:'蓬咲', role:'远程', hp:88, atk:14, delay:10, ranged:true, skill:'追击', move:'鬼时雨', tip:'瞄准选中的敌人，造成 76 点伤害。'},
  kokono: {name:'心玖', role:'远程', hp:90, atk:8, delay:12, ranged:true, skill:'修补', move:'味增汤好了', tip:'修复 1 格舞台，并给受伤最重的家人回复 60 点体力。'},
  ningetsu: {name:'宁月', role:'全能型', hp:148, atk:14, delay:12, skill:'打断', move:'四宫家出面', tip:'无视距离，对黄框目标造成 25 点伤害，打断它本轮剩余行动，包括普攻、拆台、双喇叭合喊和队长冲击。打断任一喊话员就能阻止合喊。'},
};
const NEST_FORMATION = ['leye','chisato','ningetsu','housaki',null,'kokono'];
const NEST_FOES = {
  guard:{name:'安保', hp:145, atk:18, delay:12, tip:'近战，优先拦下离自己最近的家人。'},
  heavy:{name:'盾卫', hp:214, atk:18, delay:14, tip:'近战，特别耐打。远程可以绕过它集火后排。'},
  horn:{name:'喊话员', hp:105, atk:21, delay:11, ranged:true, tip:'远程，站在后排持续喊话，优先攻击同列。'},
  chief:{name:'队长', hp:330, atk:26, delay:12, tip:'每轮拆台 2 点，并在偶数轮发动全场冲击。'},
};
const NEST_WAVES = [
  {name:'正门冲突', enemies:[null,'horn',null,'guard','heavy','guard'], tip:'盾卫在中间。把千樱梨放在它对面保护队友。'},
  {name:'扩音器阵地', enemies:['horn',null,'horn','heavy','guard','heavy'], tip:'奇数轮两名喊话员会合喊。打断或击倒一个就能阻止合喊。'},
  {name:'安保队长', enemies:['horn','horn','horn','heavy','chief','guard'], tip:'队长每回合拆 2 格，偶数轮还会全场冲击。用宁月或全家出动打断。'},
];
const NEST_PERKS = {
  vest:{name:'加厚围裙', desc:'全员体力上限 +25'},
  mic:{name:'二手话筒', desc:'全员普通攻击 +3'},
  soda:{name:'冰镇汽水', desc:'首回合后手之后再追加 1 招'},
};
// 演习沿用实战的拆台、合喊与行动顺序，独立布阵，不发放战利品。
const NEST_DRILLS = [
  {name:'先手与后手',enemies:[null,null,null,null,'heavy'],hp:136,lesson:'后手出招前会先挨一轮普攻。护盾放在先手能保住队友，心玖放在后手能救治刚受伤的家人。',
    prompt:'先点千樱梨「顶住」，再点蓬咲「追击」。',
    tip:'先点千樱梨，再点蓬咲。护盾只给同排，挡拆只管身边九格。先手 → 普攻 → 后手 → 拆台。'},
  {name:'打断合喊',enemies:['horn',null,'horn'],hp:74,lesson:'红标是拆台格数。打断一人就能阻止合喊，但另一人仍可拆台。用过技能的家人下回合要休息，仍可普攻。',
    prompt:'先让宁月打断左边的喊话员，再让蓬咲追击。',
    tip:'点左边红标，先让宁月打断，再让蓬咲追击。打断一人就能阻止合喊，另一人还会拆台。试试长按宁月。'},
  {name:'守住舞台',enemies:[null,null,null,null,'chief','guard'],hp:105,lesson:'队长每轮拆两格，偶数轮会冲击全场。打断、击倒都能阻止它。千樱梨只能抵消一格拆台。舞台归零就输了。',
    prompt:'先点全家出动，再点蕾叶横扫。',
    tip:'全家出动打断全场。蕾叶普攻只打上下左右，后手横扫能打到移动后身边一圈。'},
];
const NEST_HELP = [
  '把千樱梨拖到她正上方的黄框里。也可以先点她，再点格子。前排挡人，远程放后排。',
  '先手技能 → 双方普攻一轮 → 后手技能 → 拆台。长按查看技能。出招后休息一轮，仍可普攻。',
];

// 按开局站位锁定配合。战斗中小人移动，不会拆散已有组合。
const NEST_LINKS = {
  lunch:{name:'双人便当', pair:['leye','kokono'], tip:'蕾叶和心玖前后同列。蕾叶首次降到半血时，心玖给她回 35 点体力。'},
  manga:{name:'漫画同好', pair:['housaki','ningetsu'], tip:'蓬咲和宁月前后同列。宁月首次打断敌人时，蓬咲追加 32 点伤害。'},
  line:{name:'左右护法', tip:'千樱梨站在前排正中，左右两边都站人。前排开场各得 12 点护盾。'},
};
const NEST_BLAST = {
  horn:{name:'双喇叭合喊', damage:23},
  chief:{name:'队长冲击', damage:29},
};
const NEST_STAGE = 4;
const NEST_RALLY_DAMAGE = 28;
const NEST_RALLY_TIP = '每波一次。对全体敌人造成 '+NEST_RALLY_DAMAGE+' 点伤害，打断所有敌人本轮剩余的普攻、拆台、合喊和冲击。';


const NEST_ORDER_TIPS = {
  chisato:'同排加盾。只有九宫格内的敌人拆台时，才能挡 1 格。',
  leye:'蕾叶横扫自己的九宫格，每人 46 点。',
  housaki:'蓬咲追击指定敌人，打 76 点。点敌人换目标。',
  kokono:'心玖先修 1 格舞台，再给伤最重的人回 60 点。',
  ningetsu:'宁月打 25 点，打断目标本轮剩余的普攻、拆台和技能。',
  rally:'每波一次，全场打 28 点，打断所有敌人。'
};

// 正式支线小游戏。演出中的筹码、账目和步数只在本局生效。
const MAFIA_TASKS = {
  0:{title:'找上门去',actor:'chisato',tag:'酒吧认人',
    tip:'点路过的客人，配齐六对！第一翻开始计时。走出门的还会回来，翻错不限次。',done:'这下人认全了，连拳场入口也找到了！'},
  1:{title:'黑市门路',actor:'leye',bg:'ring',tag:'赌拳 Plus',
    tip:'带 6 枚试玩筹码进场，五场内攒到 10 枚。先拿三分的拳手赢，打完两拳可以追加同额筹码。',done:'心玖！这次我真的赢了！……啊？筹码不能带走？'},
  2:{title:'极道晚宴',actor:'leye',bg:'bkstage',tag:'返场应援',
    tip:'先记出场顺序和大家的位置。灯一灭，跟着交换的暗牌看，按原来的出场顺序点人。点错可重练这一段。',done:'最后一排也跟上了！大家一起，谢幕！'},
  A:{title:'幽灵军师',actor:'housaki',bg:'home',tag:'NEST 周边委托图',
    tip:'我在家查委托单就好……数字是周围八格里的假委托数。标记可疑单，查清所有真委托，别惊动对方！',done:'去掉这六张假单……清理证据、打扫现场，怎么都在 NEST 附近？'},
  B:{title:'联盟分盟',actor:'chisato',bg:'nest',tag:'千樱梨踢馆',
    tip:'东街西街都来收物业费？先拿你练手！快拳打 5 点，招架反击打 4 点。攒两拍就能重击，打 14 点。',done:'都服气了吧！来，跟我喊一遍，千樱梨联盟万岁！'},
  C:{title:'教母的账本',actor:'kokono',bg:'home',tag:'缺了符号的流水账',
    tip:'蕾叶，数字别动。点数字中间的符号轮换加减乘除，先乘除后加减。每页有三次交账机会。',done:'三页都对上了。下次别拿账本垫杯面了。'},
  D:{title:'大小姐驾到',actor:'ningetsu',bg:'nest',tag:'门口大堵车',
    tip:'警车堵在门口了。选一辆车，沿车身方向挪动。30 步内把警车送到右边出口，每格算一步。',done:'路已经让开了。接下来……我来和他们说。'},
};
const BAR_TIME_MS = 60000;
const BAR_FLIP_MS = 500;
const TASK_VISITORS = ['guard','horn','chief','heavy','chisato','leye'];
const ENCORE_PARTS = [
  {length:3,seconds:5,swaps:0},
  {length:4,seconds:5,swaps:1},
  {length:5,seconds:8,swaps:2},
];
const ALLIANCE_FIGHTS = [
  {name:'东街打手',id:'guard',hp:26,pattern:['直拳','搂抱','防守','重拳','直拳','搂抱','防守']},
  {name:'西街打手',id:'heavy',hp:42,pattern:['重拳','搂抱','防守','直拳','重拳','直拳','搂抱'],
    intro:'西街这位说，七回合之内打倒他，物业费就归我。哼，我是来收小弟的！'},
  {name:'两街头目',id:'chief',hp:50,
    intro:'每组先排两招，不能重复。第二拍是暗招，听拍能提前看穿，全场只有两次。排好后按「开打」。',
    // 每行一组，第一拍明示，后两项是第二拍的两个候选。开局即选定，听拍和改招不重抽。
    combos:[
      [['重拳','直拳','防守'],['搂抱','重拳','直拳'],['直拳','防守','搂抱'],['直拳','重拳','搂抱']],
      [['防守','重拳','直拳'],['直拳','重拳','搂抱'],['直拳','搂抱','重拳'],['重拳','直拳','防守']],
    ]},
];
const ALLIANCE_SKILLS = ['快拳','招架','重击'];
const ALLIANCE_MOVES = {
  直拳:{damage:6,tip:'招架能反击'},
  重拳:{damage:11,tip:'招架能反击'},
  搂抱:{damage:8,tip:'快拳可以打断，招架无效'},
  防守:{damage:0,tip:'挡住快拳，重击能破防'},
};
const RING_FIGHTERS = ['guard','heavy','chief'];
const BOOK_PAGES = [
  {item:'包间茶水',numbers:[8,3,2,4],target:18},
  {item:'音响租金',numbers:[36,4,7,5,3],target:41},
  {item:'场地尾款',numbers:[9,8,12,3,7,2],target:54},
];
const BOOK_SIGNS = ['＋','−','×','÷'];
// 车头位置、移动轴、车长，第一辆是警车。棋盘从 0 开始，第三行向右出场。
const NEST_PARKING = [[12,1,2],[11,6,3],[3,1,2],[26,1,2],[32,1,3],[0,1,2],[20,1,3],[2,6,3],[9,1,2],[28,1,2]];
const PARK_LIMIT = 30;
const DESK_MINES = 6;
