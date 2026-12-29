/* ============================================================
   data/scenes.js —— 场景位置配置
   ============================================================ */

// ---------- 任务分区 ----------
const TASK_ZONE = {
  kitchen: 'restaurant',
  wash:    'restaurant',
  front:   'restaurant',
  buy:     'outside',
  work:    'outside',
  rest:    'home',
};

// 工作台中心与员工、座位坐标都相对整个餐厅场景，单位为百分比。
const STATION_SPOTS = {
  front:   { x: 17, label: '前台', img: 'assets/ui/counter.png' },
  wash:    { x: 50, label: '洗碗', img: 'assets/ui/sink.png' },
  kitchen: { x: 83, label: '后厨', img: 'assets/ui/stove.png' },
};

const STATION_Y = 30;

const TABLES = [
  { x: 26, y: 57 }, { x: 74, y: 57 },
  { x: 26, y: 80 }, { x: 74, y: 80 },
];

const CHAIRS = TABLES.flatMap((table, index) => [
  { id: 'c' + (index * 2 + 1), x: table.x - 13, y: table.y + 1 },
  { id: 'c' + (index * 2 + 2), x: table.x + 13, y: table.y + 1 },
]);

// ---------- 客人出入口 ----------
const CUSTOMER_ENTRY = { x: 50, y: 106 };
const CUSTOMER_EXIT  = { x: 50, y: 106 };

// 客厅的三个沙发位、两个坐垫位。坐标指向小人的底部。
const HOME_SEATS = {
  leye: { x: 24, y: 58, interval: 12000, activities: [
    { id: 'book', label: '研究菜谱', mark: '菜谱' },
    { id: 'score', label: '哼歌中', mark: '♫' },
    { id: 'tea', label: '喝口茶', mark: '茶' },
  ] },
  kokono: { x: 14, y: 91, floor: true, interval: 15000, activities: [
    { id: 'book', label: '对账中', mark: '账本' },
    { id: 'calculator', label: '算水电费' },
    { id: 'sigh', label: '又算了一遍', mark: '…' },
  ] },
  housaki: { x: 76, y: 57, interval: 16000, activities: [
    { id: 'phone', label: '找线上兼职', mark: '…' },
    { id: 'nap', label: '打盹中', mark: 'Zz' },
    { id: 'phone', label: '已读不回', mark: '…' },
  ] },
  chisato: { x: 50, y: 57, interval: 10000, activities: [
    { id: 'score', label: '抢着点歌', mark: '♫' },
    { id: 'banner', label: '设计新招牌', mark: '千樱梨联盟' },
    { id: 'orange', label: '偷吃橘子', mark: '橘' },
  ] },
  ningetsu: { x: 86, y: 91, floor: true, interval: 13500, activities: [
    { id: 'score', label: '跟着打拍子', mark: '♪' },
    { id: 'write', label: '记笔记', mark: '笔记' },
    { id: 'sigh', label: '若有所思', mark: '？' },
  ] },
};

// ============================================================
//   岗位承载力（单人基础值）
// ============================================================
const STATION_CAPACITY = {
  kitchen: 280,
  wash: 350,
  front: 400,
};

// ============================================================
//   设备升级（商店街"设备交易所"购买）
// ============================================================
const STATION_UPGRADES = [
  { id: 'stove',      station: 'kitchen', name: '灶台升级',  price: 30000, maxLv: 3, desc: '后厨承载力 +30%' },
  { id: 'dishwasher', station: 'wash',    name: '洗碗机',    price: 20000, maxLv: 3, desc: '洗碗承载力 +30%' },
  { id: 'pos',        station: 'front',   name: '收银系统',  price: 25000, maxLv: 3, desc: '前台承载力 +30%' },
];
