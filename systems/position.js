function stationWorkers(task) {
  return characters.filter(c => c.current.task === task && !isExhausted(c));
}

function updateWorkPositions() {
  // 双人时把靠墙的组往里挪，洗碗组则向人少的一边借位。
  const groups = Object.fromEntries(Object.keys(STATION_SPOTS).map(task => [task, stationWorkers(task)]));
  const shift = { front: 3, kitchen: -3, wash: Math.sign(groups.front.length - groups.kitchen.length) * 3 };
  Object.entries(STATION_SPOTS).forEach(([task, station]) => {
    const group = groups[task];
    if (!group.length) return;
    const spacing = Math.min(15, 30 / group.length);
    group.forEach((c, index) => {
      const offset = (index - (group.length - 1) / 2) * spacing + (group.length > 1 ? shift[task] : 0);
      c.current.position = { x: station.x + offset, y: STATION_Y };
    });
  });
}

function assignHomeInitialPosition(c) {
  const seat = HOME_SEATS[c.id];
  c.current.position = { x: seat.x, y: seat.y };
  c.current.activityIndex = (state.week - 1) % seat.activities.length;
  c.current.sharedItem = null;
  c.current.moveTimer = seat.interval;
}

function initHomePositions() {
  characters.forEach(c => {
    if (TASK_ZONE[c.current.task] === 'home') {
      assignHomeInitialPosition(c);
    }
  });
}
