function createInitialState() {
  return {
    week: 1,
    tutorialDone: false,
    bankruptCount: 0,
    endlessMode: false,

    // 餐厅与账务
    cash: CONFIG.startCash,
    loan: CONFIG.startLoan,
    totalProfit: 0,
    reputation: 50,
    ledger: [],
    lastTraffic: 0,
    lastProfit: 0,
    purchaseWeeks: 0,
    lastPurchaseMul: 0,
    tempTrafficBonus: 0,
    tempUnitPriceBonus: 0,
    seasonalEvent: null,
    totalRepaid: 0,
    earlyLoanWeek: null,
    microLoans: [],
    stationUpgrades: { kitchen: 0, wash: 0, front: 0 },
    dinerFit: restoreDinerFit(),
    homeFurniture: restoreDisplayItems(HOME_FURNITURE),
    familyMemories: { readers: [], match: null, seen: [] },

    // 菜谱、研发与宴席
    menu: ['rice', 'miso', 'congyou'],
    learnedRecipes: [],
    pendingRecipes: [],
    researchProject: { recipeId: null, progress: 0, assignedChar: null },
    unlockedPremium: [],
    banquet: null,

    // 客人、剧情与解锁
    customers: [],
    seenCustomers: [],
    lastWeekSpecials: [],
    achievements: [],
    seenAffinityStories: [],
    houseworkCost: 5,
    currentMusic: 'none',
    unlockedMusic: [],

    // 极道与夜间经营
    isMafia: false,
    mafiaBribePending: false,
    mafiaRep: 0,
    mafiaQuestIdx: 0,
    mafiaEventDone: false,
    mafiaDeadline: 0,
    mafiaFailMsg: '',
    betting: [],
    weeklyBets: 0,
    liveCooldown: 0,
    unlockedMafiaRecipes: [],
    mafiaCharWorkCount: {},
    night: null,
  };
}

let state = createInitialState();

function createCharacterEntity(data) {
  return {
    id: data.id,
    name: data.name,
    traits: { ...data.traits },
    skills: [...(data.skills || [])],
    positionBonus: { ...data.positionBonus },
    defaultState: { ...data.defaultState },
    current: {
      task: data.defaultState.task,
      visual: data.defaultState.visual,
      energy: data.traits.energyMax,
      affinity: 0,
      position: { x: 50, y: 70 },
      moveTimer: 0,
      sharedItem: null,
      activityIndex: 0,
      workShop: null,
      talkedThisWeek: false,
    },
  };
}

let characters = CHARACTERS.map(createCharacterEntity);

function resetShopAndQuestProgress() {
  for (const shop of [...SHOPS, ...MAFIA_SHOPS]) {
    shop.workCount = 0;
    shop.affinity = 0;
  }

  for (const quest of MAFIA_QUESTS) {
    quest.current = 0;
    if (Object.hasOwn(quest, 'liveDone')) quest.liveDone = false;
  }
}
