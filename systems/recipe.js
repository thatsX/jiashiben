function getAvailableRecipes() {
  const set = new Set();
  characters.forEach(c => {
    if (c.current.task === 'kitchen') {
      c.skills.forEach(id => set.add(id));
    }
  });
  return Array.from(set);
}

function syncMenuWithKitchen() {
  // 临时空出后厨时保留菜单，等排上厨师再移除做不了的菜。
  if (!characters.some(c => c.current.task === 'kitchen')) return;
  const available = new Set(getAvailableRecipes());
  state.menu = state.menu.filter(id => available.has(id));
}

function getMenuCost() {
  const sum = state.menu.reduce((s, id) => {
    const r = RECIPES.find(x => x.id === id);
    return s + (r ? r.cost : 0);
  }, 0);
  return sum * CONFIG.menuCostMultiplier;
}
