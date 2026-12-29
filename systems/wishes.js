// 首次购买只认家具库存。收纳、重看、导入已有家具的存档都不会再领奖。
const WISH_AFFINITY = 5;

function wishMembers(itemId) {
  return characters.filter(c => FAMILY_WISHES[c.id]?.item === itemId);
}

function wishLine(c) {
  const wish = FAMILY_WISHES[c.id];
  if (!wish) return '';
  if (!state.homeFurniture.owned.includes(wish.item)) return wish.want;
  return displayedFurniture(wish.item) ? wish.using : wish.stored;
}

function familyChatLine(c) {
  const normal = STORY.talk[c.name] || ['……'];
  const match = state.familyMemories.match;
  const result = displayedFurniture('tv') && match?.players.includes(c.id)
    ? TV_REACTIONS[c.id]?.[match.winner === c.id ? 'win' : 'lose'] : null;
  const topics = [wishLine(c), result].filter(Boolean);
  const pool = topics.length && Math.random() < 1 / 3 ? topics : normal;
  return pool[Math.floor(Math.random() * pool.length)];
}

// 只记读过的人、最后一局的结果和看过的剧场，不保存动作中途的状态。
function restoreFamilyMemories(inventory, saved) {
  const owned = id => inventory.owned.includes(id);
  const readers = owned('shelf') && Array.isArray(saved?.readers)
    ? Object.keys(HOME_FURNITURE.find(f => f.id === 'shelf').readers).filter(id => saved.readers.includes(id)) : [];
  const last = saved?.match;
  const players = owned('tv') && Array.isArray(last?.players)
    ? TV_GAMERS.filter(id => last.players.includes(id)) : [];
  const match = players.length >= 2 && players.includes(last.winner) ? { players, winner: last.winner } : null;
  const seen = Object.keys(WISH_SCENES).filter(key => owned(WISH_SCENES[key].item)
    && Array.isArray(saved?.seen) && saved.seen.includes(key));
  return { readers, match, seen };
}

function wishSceneUnlocked(key) {
  const scene = WISH_SCENES[key];
  if (!scene || !state.homeFurniture.owned.includes(scene.item)) return false;
  const { readers, match } = state.familyMemories;
  if (key === 'rematch') return !!match;
  if (key === 'notebook') return readers.includes('housaki') && readers.includes('ningetsu');
  return true;
}

function wishProgress() {
  const done = characters.filter(c => state.homeFurniture.owned.includes(FAMILY_WISHES[c.id]?.item)).length;
  const unread = Object.keys(WISH_SCENES).filter(key =>
    wishSceneUnlocked(key) && !state.familyMemories.seen.includes(key)).length;
  return { done, total: Object.keys(FAMILY_WISHES).length, unread };
}
