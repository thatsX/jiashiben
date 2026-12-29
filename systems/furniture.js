// 家具首次购买实现愿望，日常使用不消耗精力或聊天次数。
const HOME_FURNITURE = [
  {
    id: 'kumquat', name: '金桔盆栽', price: 680, spot: '沙发左边',
    action: { id: 'watering', label: '给金桔浇水', mark: '' },
    first: 'leye',
    lines: {
      leye: '再长两颗，就够做一杯金桔茶了。', kokono: '水费……算了，这一点没事。',
      housaki: '这颗最大，先留着。', chisato: '今年的收成就拜托你了！', ningetsu: '昨天这里还只有三颗呢。',
    },
  },
  {
    id: 'fan', name: '老式落地扇', price: 1200, spot: '沙发右边',
    action: { id: 'cooling', label: '吹风中', mark: '' },
    first: 'housaki',
    lines: {
      leye: '终于把身上的油烟味吹散了。', kokono: '比开空调省多了。', housaki: '再往这边转一点……',
      chisato: '啊——啊——啊——', ningetsu: '我的笔记！',
    },
  },
  {
    id: 'shelf', name: '壁挂漫画架', price: 1900, spot: '日历左边',
    description: '《鬼时雨》',
    action: { id: 'book', label: '看《鬼时雨》', mark: '鬼时雨' },
    first: 'housaki',
    readers: { housaki: '看《鬼时雨》', ningetsu: '偷研《鬼时雨》' },
    lines: {
      housaki: '站起来啊大哥！！说好要一起回去吃饭的啊！！',
      ningetsu: '（小声）这句得抄下来……谁敢动我家的人，先过我这一关！！',
    },
  },
  {
    id: 'tv', name: '二手小电视', price: 3200, spot: '茶几前面',
    description: '打游戏 / 看节目',
    action: { id: 'watching', label: '看美食节目', mark: '' },
    first: 'chisato',
    lines: {
      leye: '火再关早一点就好了。', kokono: '他们这个定价，真的能回本吗？', housaki: '这个时间播这个，太过分了。',
      chisato: '下次请我们店上节目吧！', ningetsu: '刚才放了多少盐来着？',
    },
  },
];

function setHomeFurniture(id, display) {
  const firstPurchase = !state.homeFurniture.owned.includes(id);
  if (!setDisplayItem(state.homeFurniture, HOME_FURNITURE, id, display)) return false;
  if (firstPurchase) {
    for (const c of wishMembers(id)) c.current.affinity += WISH_AFFINITY;
  }
  // 收起时立即归还道具，下次摆出也不会接着上一次的动作。
  if (!display) {
    for (const { id: charId, current } of characters) {
      if (current.sharedItem !== id && !(id === 'tv' && TV_PHASES[current.sharedItem])) continue;
      current.sharedItem = null;
      current.moveTimer = HOME_SEATS[charId].interval;
    }
  }
  return true;
}

function displayedFurniture(id) {
  return state.homeFurniture.displayed.includes(id) && HOME_FURNITURE.find(item => item.id === id);
}

// 避开外出、累倒、打盹的人。多人在家时，同一件家具轮流使用。
function furnitureUser(item, lastId, automatic) {
  const here = familyAtHome().filter(c => (!item.readers || item.readers[c.id])
    && !isExhausted(c) && !inTvMatch(c) && homeActivity(c).id !== 'nap');
  const free = here.filter(c => !c.current.sharedItem);
  const group = automatic || free.length ? free : here;
  // 连点时上一位还没归还道具，不在 free 中。按完整座次找她之后的空闲成员。
  const last = characters.findIndex(c => c.id === lastId);
  if (last >= 0) {
    const order = characters.slice(last + 1).concat(characters.slice(0, last + 1));
    return order.find(c => group.includes(c));
  }
  return group.find(c => c.id === item.first) || group[0];
}

// 对局跟茶几活动一样是临时状态。共用回合时间，只在对局结束时抽一次胜者。
const TV_GAMERS = ['chisato', 'leye', 'housaki'];
const TV_PHASES = { gaming: '打游戏中', victory: '赢了！', defeat: '输了…' };

function inTvMatch(c) {
  return Object.hasOwn(TV_PHASES, c.current.sharedItem);
}

function availableGamers(automatic) {
  return familyAtHome().filter(c => TV_GAMERS.includes(c.id) && !isExhausted(c)
    && homeActivity(c).id !== 'nap' && (!automatic || !c.current.sharedItem));
}

function tvWinner(players) {
  return players[Math.floor(Math.random() * players.length)];
}
