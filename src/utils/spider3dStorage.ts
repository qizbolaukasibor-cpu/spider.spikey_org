import {
  AURA_BY_ID,
  AURA_CATALOG,
  BOSS_CATALOG,
  CAR_CATALOG,
  CASE_BY_ID,
  CASE_CATALOG,
  getBestWeaponForLevel,
  RANK_TIERS,
  SEASON_PASS_100,
  SKILL_BY_ID,
  SKILL_CATALOG,
  SKIN_BY_ID,
  SKIN_CATALOG,
  WEAPON_BY_ID,
  WEAPON_CATALOG,
  WEB_BY_ID,
  WEB_CATALOG,
} from '../data/world3dCatalog';
import {
  computeWeaponDamage,
  computeWeaponUpgradeCost,
  getMonthly8thHeroInfo,
  getWeatherForSeason,
} from '../game3d/worldRules';
import {
  AccountRole,
  AchievementDef,
  AuraDef,
  CarDef,
  CaseDef,
  FriendEntry,
  FriendRequestEntry,
  Game3DSettings,
  GraphicsPreset3D,
  KeyBindings3D,
  LevelDef,
  MissionDef,
  PlayerSaveData,
  Rarity,
  SeasonPassTier,
  SkillId,
  SkinDef,
  WeaponDef,
  WebTypeDef,
} from '../types/spider3d';

export const CREATOR_SECRET_CODE = 'HACKER';

export function applyGraphicsPreset(
  preset: GraphicsPreset3D
): Pick<
  Game3DSettings,
  'graphicsQuality' | 'shadows' | 'bloom' | 'particleQuality' | 'viewDistance' | 'resolutionScale'
> {
  switch (preset) {
    case 'low':
      return {
        graphicsQuality: 'low',
        shadows: false,
        bloom: false,
        particleQuality: 'low',
        viewDistance: 'near',
        resolutionScale: 0.75,
      };
    case 'medium':
      return {
        graphicsQuality: 'medium',
        shadows: true,
        bloom: true,
        particleQuality: 'medium',
        viewDistance: 'medium',
        resolutionScale: 0.9,
      };
    case 'high':
      return {
        graphicsQuality: 'high',
        shadows: true,
        bloom: true,
        particleQuality: 'high',
        viewDistance: 'far',
        resolutionScale: 1.0,
      };
    case 'ultra':
      return {
        graphicsQuality: 'ultra',
        shadows: true,
        bloom: true,
        particleQuality: 'high',
        viewDistance: 'ultra',
        resolutionScale: 1.1,
      };
    case 'extreme':
      return {
        graphicsQuality: 'extreme',
        shadows: true,
        bloom: true,
        particleQuality: 'high',
        viewDistance: 'ultra',
        resolutionScale: 1.25,
      };
  }
}

export const DEFAULT_KEY_BINDINGS: KeyBindings3D = {
  forward: 'KeyW',
  backward: 'KeyS',
  left: 'KeyA',
  right: 'KeyD',
  jump: 'Space',
  sprint: 'ShiftLeft',
  interact: 'KeyE',
  skill: '',
  shootWeb: 'KeyF',
  releaseWeb: 'KeyR',
  fight: 'KeyG',
  fireWeapon: 'KeyQ',
  spawnCar: 'KeyB',
  enterCar: 'KeyT',
  transform: 'KeyK',
  web1: 'Digit1',
  web2: 'Digit2',
  web3: 'Digit3',
  web4: 'Digit4',
  web5: 'Digit5',
};

const STORAGE_KEY = 'spider_world_3d_save_v1';
const ACCOUNTS_STORAGE_KEY = 'spider_world_3d_accounts_v2';
const ACTIVE_ACCOUNT_KEY = 'spider_world_3d_active_acc_v2';

export function xpForNextLevel(level: number): number {
  return Math.round(280 * Math.pow(Math.max(1, level), 1.42));
}

export function getRankForPoints(points: number) {
  let current = RANK_TIERS[0];
  let next = RANK_TIERS[1] || null;
  for (let i = 0; i < RANK_TIERS.length; i++) {
    if (points >= RANK_TIERS[i].minPoints) {
      current = RANK_TIERS[i];
      next = RANK_TIERS[i + 1] || null;
    }
  }
  return { current, next };
}

export function getSeasonPassLevel(seasonPassXp: number): number {
  let reached = 0;
  for (const tier of SEASON_PASS_100) {
    if (seasonPassXp >= tier.xpRequired) {
      reached = tier.level;
    } else {
      break;
    }
  }
  return reached;
}

export function assertAll3DCasesValid(): void {
  for (const c of CASE_CATALOG) {
    const sum = c.drops.reduce((acc, d) => acc + d.probability, 0);
    if (Math.abs(sum - 100) > 0.001) {
      throw new Error(`Case ${c.id} drop probabilities sum to ${sum}, expected 100.`);
    }
  }
}

const DEFAULT_SUGGESTED_PLAYERS: FriendEntry[] = [
  {
    id: 'npc_uzbek_spider',
    uid: 'SP-77011',
    name: 'UzbekSpider',
    role: 'PLAYER',
    avatarColor: '#E11D48',
    level: 28,
    rankName: 'Diamond',
    status: 'ONLINE',
    equippedSkinId: 'skin_peter_parker',
    equippedAuraId: 'aura_flame',
    powerScore: 1850,
  },
  {
    id: 'npc_toshkent_pro',
    uid: 'SP-88420',
    name: 'ToshkentPro',
    role: 'PLAYER',
    avatarColor: '#2563EB',
    level: 54,
    rankName: 'Master',
    status: 'IN_LOBBY',
    equippedSkinId: 'skin_iron_man_mk85',
    equippedAuraId: 'aura_cyber',
    powerScore: 3420,
  },
  {
    id: 'npc_venom_strike',
    uid: 'SP-44109',
    name: 'VenomStrike99',
    role: 'PLAYER',
    avatarColor: '#7C3AED',
    level: 41,
    rankName: 'Platinum',
    status: 'ONLINE',
    equippedSkinId: 'skin_miles_morales',
    equippedAuraId: 'aura_lightning',
    powerScore: 2640,
  },
  {
    id: 'npc_sarvinoz_web',
    uid: 'SP-61205',
    name: 'SarvinozWeb',
    role: 'PLAYER',
    avatarColor: '#EC4899',
    level: 36,
    rankName: 'Gold',
    status: 'IN_MATCH',
    equippedSkinId: 'skin_spider_woman',
    equippedAuraId: 'aura_emerald',
    powerScore: 2210,
  },
  {
    id: 'npc_sherzod_boss',
    uid: 'SP-95031',
    name: 'SherzodBoss',
    role: 'PLAYER',
    avatarColor: '#F59E0B',
    level: 67,
    rankName: 'Grandmaster',
    status: 'ONLINE',
    equippedSkinId: 'skin_thor_thunder',
    equippedAuraId: 'aura_vip_gold',
    powerScore: 4180,
  },
];

const DEFAULT_PENDING_REQUESTS: FriendRequestEntry[] = [
  {
    id: 'req_uzbek_spider',
    uid: 'SP-77011',
    name: 'UzbekSpider',
    avatarColor: '#E11D48',
    level: 28,
    rankName: 'Diamond',
    direction: 'INCOMING',
  },
];

function generateUid(seedStr: string): string {
  let hash = 10472;
  for (let i = 0; i < seedStr.length; i++) {
    hash = (hash * 31 + seedStr.charCodeAt(i)) % 90000;
  }
  return `SP-${10000 + hash}`;
}

export function createDefaultSave(
  playerName = 'SpiderHero',
  role: AccountRole = 'PLAYER',
  accountId?: string
): PlayerSaveData {
  const skillLevels = {} as Record<SkillId, number>;
  for (const sk of SKILL_CATALOG) {
    skillLevels[sk.id] = sk.id === 'double_jump' || sk.id === 'wall_climb' ? 1 : 0;
  }

  const resolvedId = accountId || `acc_${playerName.toLowerCase().replace(/[^a-z0-9]/g, '_') || 'player'}`;

  return {
    accountId: resolvedId,
    uid: role === 'OWNER' ? 'OWN-0001' : role === 'CREATOR' ? 'CRT-0000' : generateUid(playerName + resolvedId),
    role,
    isVip: role === 'OWNER' || role === 'CREATOR',
    playerName,
    avatarColor: role === 'OWNER' ? '#F59E0B' : role === 'CREATOR' ? '#A855F7' : '#E11D48',
    title: role === 'OWNER' ? 'Game Owner VIP' : role === 'CREATOR' ? 'System Creator' : 'Rooftop Guardian',
    unlockedTitles:
      role === 'OWNER'
        ? ['Game Owner VIP', 'VIP Champion', 'Rooftop Guardian']
        : ['Rooftop Guardian'],
    level: 1,
    xp: 0,
    coins: 900,
    gems: 25,
    rankPoints: 100,
    unlockedLevel: 1,
    completedLevels: [],
    selectedLevelId: 1,
    // New registered accounts start with 1 basic Spider skin ('skin_crimson_rookie')
    ownedSkinIds: ['skin_crimson_rookie'],
    favoriteSkinIds: ['skin_crimson_rookie'],
    equippedSkinId: 'skin_crimson_rookie',
    ownedWebIds: ['web_classic'],
    equippedWebId: 'web_classic',
    ownedAuraIds: ['aura_none'],
    equippedAuraId: 'aura_none',
    ownedWeaponIds: ['wpn_pulse_pistol'],
    equippedWeaponId: 'wpn_pulse_pistol',
    weaponLevels: { wpn_pulse_pistol: 1 },
    ownedCarIds: ['car_spider_coupe'],
    equippedCarId: 'car_spider_coupe',
    skillLevels,
    casesOwned: {
      case_basic: 2,
    },
    caseHistory: [],
    friends: [DEFAULT_SUGGESTED_PLAYERS[1]],
    friendRequests: [...DEFAULT_PENDING_REQUESTS],
    giftHistory: [],
    pvpEnabled: true,
    pvpWins: 0,
    pvpLosses: 0,
    claimedMonthly8thMonths: [],
    seasonPassXp: 0,
    seasonPremiumUnlocked: false,
    claimedFreePassLevels: [],
    claimedPremiumPassLevels: [],
    matchesCompleted: 0,
    wins: 0,
    bossesDefeatedCount: 0,
    defeatedBossIds: [],
    claimedMissionIds: [],
    claimedAchievementIds: [],
    stats: {
      websShot: 0,
      orbsCollected: 0,
      distanceMeters: 0,
      skillsUsed: 0,
      casesOpened: 0,
      secretVisited: 0,
    },
    settings: {
      graphicsQuality: 'high',
      shadows: true,
      bloom: true,
      particleQuality: 'high',
      viewDistance: 'far',
      fpsMode: 'auto',
      showFps: true,
      resolutionScale: 1.0,
      animations: true,
      soundVolume: 75,
      musicVolume: 50,
      muted: false,
      cameraSensitivity: 1.0,
      mouseSensitivity: 1.0,
      activeSeason: 'WINTER',
      weather: getWeatherForSeason('WINTER'),
      dayNightAuto: true,
      keyBindings: { ...DEFAULT_KEY_BINDINGS },
    },
  };
}

export function createOwnerSave(playerName = 'Owner'): PlayerSaveData {
  const base = createDefaultSave(playerName, 'OWNER', 'owner_vip');
  return {
    ...base,
    uid: 'OWN-0001',
    isVip: true,
    coins: 50_000_000,
    gems: 500_000,
    rankPoints: 2600,
    ownedSkinIds: [
      'skin_crimson_rookie',
      'skin_peter_parker',
      'skin_miles_morales',
      'skin_spider_woman',
      'skin_solar_gold',
      'skin_flash_speedster',
      'skin_iron_man_mk85',
      'skin_thor_thunder',
      'skin_hulk_gamma',
      'skin_captain_america',
      'skin_black_panther',
      'skin_doctor_strange',
      'skin_black_widow',
      'skin_venom_lethal',
      'skin_thanos_titan',
      'skin_vision_synth',
      'skin_ghost_rider',
      'skin_superman',
    ],
    favoriteSkinIds: ['skin_crimson_rookie', 'skin_miles_morales', 'skin_peter_parker'],
    equippedSkinId: 'skin_peter_parker',
    ownedWebIds: ['web_classic', 'web_golden', 'web_electric'],
    equippedWebId: 'web_golden',
    ownedAuraIds: ['aura_none', 'aura_vip_gold', 'aura_flame'],
    equippedAuraId: 'aura_vip_gold',
    ownedWeaponIds: ['wpn_pulse_pistol', 'wpn_volt_railgun', 'wpn_stark_repulsor'],
    equippedWeaponId: 'wpn_stark_repulsor',
    weaponLevels: {
      wpn_pulse_pistol: 3,
      wpn_volt_railgun: 4,
      wpn_stark_repulsor: 5,
    },
    ownedCarIds: ['car_spider_coupe', 'car_vip_gold_hyper'],
    equippedCarId: 'car_vip_gold_hyper',
    casesOwned: {
      case_basic: 5,
      case_rare: 3,
      case_epic: 2,
      case_legendary: 1,
      case_weapon_500: 2,
    },
    seasonPremiumUnlocked: true,
  };
}

export function createCreatorSave(): PlayerSaveData {
  const base = createDefaultSave('ADMIN', 'CREATOR', 'creator_hacker');
  const maxSkills = {} as Record<SkillId, number>;
  for (const sk of SKILL_CATALOG) {
    maxSkills[sk.id] = sk.maxLevel;
  }
  const allCases: Record<string, number> = {};
  for (const c of CASE_CATALOG) {
    allCases[c.id] = 99;
  }
  const allWeaponLevels: Record<string, number> = {};
  for (const w of WEAPON_CATALOG) {
    allWeaponLevels[w.id] = 10;
  }
  return {
    ...base,
    uid: 'CRT-0000',
    playerName: 'ADMIN',
    role: 'CREATOR',
    isVip: true,
    title: 'VIP CREATOR ADMIN',
    unlockedTitles: ['VIP CREATOR ADMIN', 'Game Owner VIP', 'Spider Legend', 'Avengers Supreme'],
    level: 100,
    xp: 0,
    coins: 999_999_999,
    gems: 9_999_999,
    rankPoints: 9999,
    unlockedLevel: 100,
    completedLevels: Array.from({ length: 100 }, (_, i) => i + 1),
    selectedLevelId: 100,
    ownedSkinIds: SKIN_CATALOG.map((s) => s.id),
    favoriteSkinIds: SKIN_CATALOG.map((s) => s.id),
    equippedSkinId: 'skin_ultimate_spider_ex',
    ownedWebIds: WEB_CATALOG.map((w) => w.id),
    equippedWebId: 'web_ultimate',
    ownedAuraIds: AURA_CATALOG.map((a) => a.id),
    equippedAuraId: 'aura_infinity',
    ownedWeaponIds: WEAPON_CATALOG.map((w) => w.id),
    equippedWeaponId: 'wpn_omega_antimatter',
    weaponLevels: allWeaponLevels,
    ownedCarIds: CAR_CATALOG.map((c) => c.id),
    equippedCarId: 'car_vip_gold_hyper',
    skillLevels: maxSkills,
    casesOwned: allCases,
    seasonPassXp: SEASON_PASS_100[SEASON_PASS_100.length - 1].xpRequired,
    seasonPremiumUnlocked: true,
    pvpEnabled: true,
  };
}

function sanitizeSave(parsed: Partial<PlayerSaveData>): PlayerSaveData {
  const role: AccountRole =
    parsed.role === 'OWNER' || parsed.role === 'CREATOR' ? parsed.role : 'PLAYER';
  const def = createDefaultSave(parsed.playerName || 'SpiderHero', role, parsed.accountId);
  const season = parsed.settings?.activeSeason || def.settings.activeSeason;
  const mergedSkins = Array.from(
    new Set([
      'skin_crimson_rookie',
      ...(Array.isArray(parsed.ownedSkinIds) ? parsed.ownedSkinIds : []),
    ])
  );
  const mergedAuras = Array.from(
    new Set([
      'aura_none',
      ...(Array.isArray(parsed.ownedAuraIds) ? parsed.ownedAuraIds : []),
    ])
  );
  const mergedWeapons = Array.from(
    new Set([
      'wpn_pulse_pistol',
      ...(Array.isArray(parsed.ownedWeaponIds) ? parsed.ownedWeaponIds : []),
    ])
  );
  const mergedCars = Array.from(
    new Set([
      'car_spider_coupe',
      ...(Array.isArray(parsed.ownedCarIds) ? parsed.ownedCarIds : []),
    ])
  );
  const mergedWeaponLevels: Record<string, number> = { ...def.weaponLevels };
  if (parsed.weaponLevels && typeof parsed.weaponLevels === 'object') {
    for (const [k, v] of Object.entries(parsed.weaponLevels)) {
      const n = Number(v);
      mergedWeaponLevels[k] = Number.isFinite(n) ? Math.max(1, Math.floor(n)) : 1;
    }
  }
  for (const wid of mergedWeapons) {
    if (!mergedWeaponLevels[wid]) mergedWeaponLevels[wid] = 1;
  }

  return {
    ...def,
    ...parsed,
    role,
    ownedSkinIds: mergedSkins,
    ownedAuraIds: mergedAuras,
    equippedAuraId:
      parsed.equippedAuraId && mergedAuras.includes(parsed.equippedAuraId)
        ? parsed.equippedAuraId
        : def.equippedAuraId,
    ownedWeaponIds: mergedWeapons,
    equippedWeaponId:
      parsed.equippedWeaponId && mergedWeapons.includes(parsed.equippedWeaponId)
        ? parsed.equippedWeaponId
        : mergedWeapons[mergedWeapons.length - 1] || 'wpn_pulse_pistol',
    weaponLevels: mergedWeaponLevels,
    ownedCarIds: mergedCars,
    equippedCarId:
      parsed.equippedCarId && mergedCars.includes(parsed.equippedCarId)
        ? parsed.equippedCarId
        : mergedCars[0] || 'car_spider_coupe',
    completedLevels: Array.isArray(parsed.completedLevels) ? parsed.completedLevels : [],
    unlockedLevel:
      typeof parsed.unlockedLevel === 'number'
        ? Math.min(100, Math.max(1, parsed.unlockedLevel))
        : 1,
    selectedLevelId:
      typeof parsed.selectedLevelId === 'number'
        ? Math.min(100, Math.max(1, parsed.selectedLevelId))
        : 1,
    skillLevels: { ...def.skillLevels, ...(parsed.skillLevels || {}) },
    casesOwned: (() => {
      const merged: Record<string, number> = { ...def.casesOwned };
      if (parsed.casesOwned && typeof parsed.casesOwned === 'object') {
        for (const [k, v] of Object.entries(parsed.casesOwned)) {
          const n = Number(v);
          merged[k] = Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0;
        }
      }
      return merged;
    })(),
    friends: Array.isArray(parsed.friends) ? parsed.friends : def.friends,
    friendRequests: Array.isArray(parsed.friendRequests)
      ? parsed.friendRequests
      : def.friendRequests,
    giftHistory: Array.isArray(parsed.giftHistory) ? parsed.giftHistory : [],
    claimedMonthly8thMonths: Array.isArray(parsed.claimedMonthly8thMonths)
      ? parsed.claimedMonthly8thMonths
      : [],
    stats: { ...def.stats, ...(parsed.stats || {}) },
    settings: {
      ...def.settings,
      ...(parsed.settings || {}),
      activeSeason: season,
      weather: getWeatherForSeason(season),
      keyBindings: {
        ...DEFAULT_KEY_BINDINGS,
        ...(parsed.settings?.keyBindings || {}),
        skill: '',
        fireWeapon:
          !parsed.settings?.keyBindings?.fireWeapon ||
          parsed.settings.keyBindings.fireWeapon === 'KeyH'
            ? 'KeyQ'
            : parsed.settings.keyBindings.fireWeapon,
        transform: parsed.settings?.keyBindings?.transform || 'KeyK',
      },
    },
  };
}

export function loadAccountMap(): Record<string, PlayerSaveData> {
  try {
    const raw = window.localStorage.getItem(ACCOUNTS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Record<string, Partial<PlayerSaveData>>;
      const out: Record<string, PlayerSaveData> = {};
      for (const [id, data] of Object.entries(parsed)) {
        out[id] = sanitizeSave({ ...data, accountId: id });
      }
      if (!out.owner_vip) {
        out.owner_vip = createOwnerSave('Owner');
      }
      return out;
    }
  } catch {
    // fallback below
  }
  const owner = createOwnerSave('Owner');
  return { [owner.accountId]: owner };
}

export function saveAccountMap(map: Record<string, PlayerSaveData>): void {
  try {
    window.localStorage.setItem(ACCOUNTS_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage quota failures
  }
}

export function getActiveAccountId(): string {
  try {
    return window.localStorage.getItem(ACTIVE_ACCOUNT_KEY) || 'owner_vip';
  } catch {
    return 'owner_vip';
  }
}

export function setActiveAccountId(accountId: string): void {
  try {
    window.localStorage.setItem(ACTIVE_ACCOUNT_KEY, accountId);
  } catch {
    // ignore
  }
}

export function load3DSave(): PlayerSaveData {
  try {
    const map = loadAccountMap();
    const activeId = getActiveAccountId();
    if (map[activeId]) {
      return map[activeId];
    }
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PlayerSaveData>;
      const sanitized = sanitizeSave(parsed);
      map[sanitized.accountId] = sanitized;
      saveAccountMap(map);
      setActiveAccountId(sanitized.accountId);
      return sanitized;
    }
    const owner = map.owner_vip || createOwnerSave('Owner');
    map[owner.accountId] = owner;
    saveAccountMap(map);
    setActiveAccountId(owner.accountId);
    save3DProgress(owner);
    return owner;
  } catch {
    return createOwnerSave('Owner');
  }
}

export function save3DProgress(data: PlayerSaveData): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    const map = loadAccountMap();
    map[data.accountId] = data;
    saveAccountMap(map);
    setActiveAccountId(data.accountId);
  } catch {
    // ignore storage quota failures
  }
}

export function registerNewPlayerAccount(rawName: string): {
  ok: boolean;
  save?: PlayerSaveData;
  error?: string;
} {
  const cleanName = rawName.trim().slice(0, 18);
  if (cleanName.length < 2) {
    return { ok: false, error: 'Ism kamida 2 ta harfdan iborat bo‘lishi kerak.' };
  }
  const id = `acc_${cleanName.toLowerCase().replace(/[^a-z0-9]/g, '_')}_${Date.now().toString(36).slice(-4)}`;
  // New account starts with Name and 1 basic oddiy skin ('skin_crimson_rookie')
  const fresh = createDefaultSave(cleanName, 'PLAYER', id);
  const map = loadAccountMap();
  map[fresh.accountId] = fresh;
  saveAccountMap(map);
  save3DProgress(fresh);
  return { ok: true, save: fresh };
}

export function loginCreatorWithCode(code: string): {
  ok: boolean;
  save?: PlayerSaveData;
  error?: string;
} {
  if (code.trim() !== CREATOR_SECRET_CODE) {
    return { ok: false, error: 'Noto‘g‘ri kod! Creator kodini to‘g‘ri kiriting.' };
  }
  const map = loadAccountMap();
  const existing = map.creator_hacker;
  const creator = existing ? sanitizeSave({ ...createCreatorSave(), ...existing, role: 'CREATOR', isVip: true }) : createCreatorSave();
  // Always guarantee all Creator VIP privileges remain unlocked
  const fullCreator: PlayerSaveData = {
    ...creator,
    level: Math.max(100, creator.level),
    unlockedLevel: 100,
    coins: Math.max(999_999_999, creator.coins),
    gems: Math.max(9_999_999, creator.gems),
    ownedSkinIds: Array.from(new Set([...SKIN_CATALOG.map((s) => s.id), ...creator.ownedSkinIds])),
    ownedWebIds: Array.from(new Set([...WEB_CATALOG.map((w) => w.id), ...creator.ownedWebIds])),
    ownedAuraIds: Array.from(new Set([...AURA_CATALOG.map((a) => a.id), ...creator.ownedAuraIds])),
    ownedWeaponIds: WEAPON_CATALOG.map((w) => w.id),
    equippedWeaponId: creator.equippedWeaponId || 'wpn_omega_antimatter',
    ownedCarIds: CAR_CATALOG.map((c) => c.id),
    equippedCarId: creator.equippedCarId || 'car_vip_gold_hyper',
    seasonPremiumUnlocked: true,
  };
  map.creator_hacker = fullCreator;
  saveAccountMap(map);
  save3DProgress(fullCreator);
  return { ok: true, save: fullCreator };
}

export function switchToAccount(accountId: string): PlayerSaveData | null {
  const map = loadAccountMap();
  const found = map[accountId];
  if (!found) return null;
  save3DProgress(found);
  return found;
}

export function listSavedAccounts(includeCreator = false): PlayerSaveData[] {
  const map = loadAccountMap();
  return Object.values(map).filter((acc) => includeCreator || acc.role !== 'CREATOR');
}

export function clear3DSave(current?: PlayerSaveData): PlayerSaveData {
  if (current?.role === 'OWNER') {
    const owner = createOwnerSave(current.playerName || 'Owner');
    save3DProgress(owner);
    return owner;
  }
  if (current?.role === 'CREATOR') {
    const creator = createCreatorSave();
    save3DProgress(creator);
    return creator;
  }
  const fresh = createDefaultSave(current?.playerName || 'SpiderHero', 'PLAYER', current?.accountId);
  save3DProgress(fresh);
  return fresh;
}

export function applyXpAndLevel(
  save: PlayerSaveData,
  gainedXp: number,
  gainedSeasonXp = 0
): { save: PlayerSaveData; leveledUp: boolean; unlockedWeapon?: WeaponDef } {
  let level = save.level;
  let xp = save.xp + Math.max(0, Math.round(gainedXp));
  let coins = save.coins;
  let gems = save.gems;
  let leveledUp = false;
  let unlockedWeapon: WeaponDef | undefined;
  const nextOwnedWeapons = [...(save.ownedWeaponIds || ['wpn_pulse_pistol'])];
  const nextWeaponLevels = { ...(save.weaponLevels || { wpn_pulse_pistol: 1 }) };
  let nextEquippedWeapon = save.equippedWeaponId || 'wpn_pulse_pistol';

  while (xp >= xpForNextLevel(level) && level < 100) {
    xp -= xpForNextLevel(level);
    level += 1;
    leveledUp = true;
    coins += 200 + level * 35;
    if (level % 5 === 0) gems += 20;

    // Every single level grants/upgrades a weapon scaled to that player level!
    const tierWeapon = getBestWeaponForLevel(level);
    if (!nextOwnedWeapons.includes(tierWeapon.id)) {
      nextOwnedWeapons.push(tierWeapon.id);
      nextWeaponLevels[tierWeapon.id] = Math.max(1, Math.floor(level / 8) + 1);
    } else {
      nextWeaponLevels[tierWeapon.id] = (nextWeaponLevels[tierWeapon.id] || 1) + 1;
    }
    const curDef = WEAPON_BY_ID[nextEquippedWeapon];
    const curDmg = curDef
      ? computeWeaponDamage(curDef.baseDamage, nextWeaponLevels[curDef.id] || 1, level)
      : 0;
    const tierDmg = computeWeaponDamage(
      tierWeapon.baseDamage,
      nextWeaponLevels[tierWeapon.id] || 1,
      level
    );
    if (tierDmg >= curDmg) {
      nextEquippedWeapon = tierWeapon.id;
    }
    unlockedWeapon = tierWeapon;
  }

  return {
    leveledUp,
    unlockedWeapon,
    save: {
      ...save,
      level,
      xp,
      coins,
      gems,
      ownedWeaponIds: nextOwnedWeapons,
      weaponLevels: nextWeaponLevels,
      equippedWeaponId: nextEquippedWeapon,
      seasonPassXp: save.seasonPassXp + Math.max(0, Math.round(gainedSeasonXp)),
    },
  };
}

export function canAccessSkin(save: PlayerSaveData, skin: SkinDef): { ok: boolean; reason?: string } {
  if (
    skin.minPlayerLevel &&
    save.level < skin.minPlayerLevel &&
    save.role !== 'CREATOR' &&
    save.role !== 'OWNER'
  ) {
    return {
      ok: false,
      reason: `Level ${skin.minPlayerLevel}+ talab qilinadi (Hozir: Lv.${save.level})`,
    };
  }
  return { ok: true };
}

export function buySkinItem(
  save: PlayerSaveData,
  skin: SkinDef
): { ok: true; save: PlayerSaveData } | { ok: false; error: string } {
  if (save.ownedSkinIds.includes(skin.id)) {
    return { ok: false, error: 'Skin already owned.' };
  }
  const access = canAccessSkin(save, skin);
  if (!access.ok) {
    return { ok: false, error: access.reason || 'Level requirement not met.' };
  }
  if (save.coins < skin.coinPrice || save.gems < skin.gemPrice) {
    return { ok: false, error: 'Not enough Coins or Gems.' };
  }
  return {
    ok: true,
    save: {
      ...save,
      coins: save.coins - skin.coinPrice,
      gems: save.gems - skin.gemPrice,
      ownedSkinIds: [...save.ownedSkinIds, skin.id],
    },
  };
}

export function buyWebItem(
  save: PlayerSaveData,
  web: WebTypeDef
): { ok: true; save: PlayerSaveData } | { ok: false; error: string } {
  if (save.ownedWebIds.includes(web.id)) {
    return { ok: false, error: 'Web type already owned.' };
  }
  if (save.coins < web.coinPrice || save.gems < web.gemPrice) {
    return { ok: false, error: 'Not enough Coins or Gems.' };
  }
  return {
    ok: true,
    save: {
      ...save,
      coins: save.coins - web.coinPrice,
      gems: save.gems - web.gemPrice,
      ownedWebIds: [...save.ownedWebIds, web.id],
    },
  };
}

export function buyAuraItem(
  save: PlayerSaveData,
  aura: AuraDef
): { ok: true; save: PlayerSaveData } | { ok: false; error: string } {
  if (save.ownedAuraIds.includes(aura.id)) {
    return { ok: false, error: 'Aura already owned.' };
  }
  if (save.coins < aura.coinPrice || save.gems < aura.gemPrice) {
    return { ok: false, error: 'Not enough Coins or Gems.' };
  }
  return {
    ok: true,
    save: {
      ...save,
      coins: save.coins - aura.coinPrice,
      gems: save.gems - aura.gemPrice,
      ownedAuraIds: [...save.ownedAuraIds, aura.id],
      equippedAuraId: aura.id,
    },
  };
}

export function claimMonthly8thHero(
  save: PlayerSaveData,
  date = new Date()
): { ok: true; save: PlayerSaveData; skin: SkinDef } | { ok: false; error: string } {
  const info = getMonthly8thHeroInfo(date);
  const skin = SKIN_BY_ID[info.heroSkinId];
  if (!skin) {
    return { ok: false, error: 'Monthly hero skin not found.' };
  }
  if (save.level < 50 && save.role !== 'CREATOR') {
    return { ok: false, error: `Faqat 50+ Level o‘yinchilar ola oladi (Hozir: Lv.${save.level}).` };
  }
  if (!info.is8thDay && save.role !== 'CREATOR' && save.role !== 'OWNER') {
    return {
      ok: false,
      error: `Har oyning 8-sanasida ochiladi! Keyingi sana: ${info.daysUntil8th} kun qoldi.`,
    };
  }
  if (save.claimedMonthly8thMonths.includes(info.monthKey) && save.ownedSkinIds.includes(skin.id)) {
    return { ok: false, error: 'Bu oydagi 8-sana qahramoni allaqachon olingan.' };
  }
  return {
    ok: true,
    skin,
    save: {
      ...save,
      ownedSkinIds: save.ownedSkinIds.includes(skin.id)
        ? save.ownedSkinIds
        : [...save.ownedSkinIds, skin.id],
      equippedSkinId: skin.id,
      claimedMonthly8thMonths: save.claimedMonthly8thMonths.includes(info.monthKey)
        ? save.claimedMonthly8thMonths
        : [...save.claimedMonthly8thMonths, info.monthKey],
    },
  };
}

export function buyWeaponItem(
  save: PlayerSaveData,
  weapon: WeaponDef
): { ok: true; save: PlayerSaveData } | { ok: false; error: string } {
  if (save.ownedWeaponIds.includes(weapon.id)) {
    return { ok: false, error: 'Weapon already owned.' };
  }
  if (save.coins < weapon.coinPrice || save.gems < weapon.gemPrice) {
    return { ok: false, error: 'Not enough Coins or Gems.' };
  }
  return {
    ok: true,
    save: {
      ...save,
      coins: save.coins - weapon.coinPrice,
      gems: save.gems - weapon.gemPrice,
      ownedWeaponIds: [...save.ownedWeaponIds, weapon.id],
      equippedWeaponId: weapon.id,
      weaponLevels: {
        ...save.weaponLevels,
        [weapon.id]: Math.max(1, save.weaponLevels[weapon.id] || 1),
      },
    },
  };
}

export function upgradeWeaponItem(
  save: PlayerSaveData,
  weaponId: string
): { ok: true; save: PlayerSaveData; newLevel: number } | { ok: false; error: string } {
  const w = WEAPON_BY_ID[weaponId];
  if (!w) return { ok: false, error: 'Unknown weapon.' };
  if (!save.ownedWeaponIds.includes(weaponId)) {
    return { ok: false, error: 'Buy or unlock this weapon first.' };
  }
  const curLvl = save.weaponLevels[weaponId] || 1;
  if (curLvl >= 20) {
    return { ok: false, error: 'Weapon is already at max Level 20.' };
  }
  const cost = computeWeaponUpgradeCost(w.coinPrice, curLvl);
  if (save.coins < cost.coins || save.gems < cost.gems) {
    return { ok: false, error: 'Not enough Coins or Gems to upgrade.' };
  }
  const newLevel = curLvl + 1;
  return {
    ok: true,
    newLevel,
    save: {
      ...save,
      coins: save.coins - cost.coins,
      gems: save.gems - cost.gems,
      weaponLevels: {
        ...save.weaponLevels,
        [weaponId]: newLevel,
      },
    },
  };
}

export function buyCarItem(
  save: PlayerSaveData,
  car: CarDef
): { ok: true; save: PlayerSaveData } | { ok: false; error: string } {
  if (save.ownedCarIds.includes(car.id)) {
    return { ok: false, error: 'Car already owned.' };
  }
  if (car.vipExclusive && !save.isVip) {
    return { ok: false, error: 'VIP Sovereign Hypercar requires VIP status.' };
  }
  if (save.coins < car.coinPrice || save.gems < car.gemPrice) {
    return { ok: false, error: 'Not enough Coins or Gems.' };
  }
  return {
    ok: true,
    save: {
      ...save,
      coins: save.coins - car.coinPrice,
      gems: save.gems - car.gemPrice,
      ownedCarIds: [...save.ownedCarIds, car.id],
      equippedCarId: car.id,
    },
  };
}

export function buyCaseItem(
  save: PlayerSaveData,
  c: CaseDef
): { ok: true; save: PlayerSaveData } | { ok: false; error: string } {
  // VIP players get vipFree cases (e.g., 500-Gem Weapon Case) completely FREE!
  const isFreeForVip = Boolean(c.vipFree && save.isVip);
  const coinCost = isFreeForVip ? 0 : c.coinPrice;
  const gemCost = isFreeForVip ? 0 : c.gemPrice;
  if (save.coins < coinCost || save.gems < gemCost) {
    return { ok: false, error: 'Not enough Coins or Gems for this case.' };
  }
  return {
    ok: true,
    save: {
      ...save,
      coins: save.coins - coinCost,
      gems: save.gems - gemCost,
      casesOwned: {
        ...save.casesOwned,
        [c.id]: (save.casesOwned[c.id] || 0) + 1,
      },
    },
  };
}

export function upgradeSkillItem(
  save: PlayerSaveData,
  skillId: SkillId
): { ok: true; save: PlayerSaveData } | { ok: false; error: string } {
  const def = SKILL_BY_ID[skillId];
  if (!def) return { ok: false, error: 'Unknown skill.' };
  const currentLvl = save.skillLevels[skillId] || 0;
  if (currentLvl >= def.maxLevel) {
    return { ok: false, error: 'Skill is already at maximum level.' };
  }
  if (save.level < def.unlockLevel) {
    return { ok: false, error: `Requires Player Level ${def.unlockLevel}.` };
  }
  const coinCost = Math.round(def.coinCost * (1 + currentLvl * 0.65));
  const gemCost = Math.round(def.gemCost * (1 + currentLvl * 0.5));
  if (save.coins < coinCost || save.gems < gemCost) {
    return { ok: false, error: 'Not enough Coins or Gems.' };
  }
  return {
    ok: true,
    save: {
      ...save,
      coins: save.coins - coinCost,
      gems: save.gems - gemCost,
      skillLevels: {
        ...save.skillLevels,
        [skillId]: currentLvl + 1,
      },
    },
  };
}

export function rollRarityFromCaseDef(caseDef: CaseDef, roll0to100: number): Rarity {
  let cumulative = 0;
  for (const drop of caseDef.drops) {
    cumulative += drop.probability;
    if (roll0to100 <= cumulative) return drop.rarity;
  }
  return caseDef.drops[caseDef.drops.length - 1].rarity;
}

export function openCaseFromSave(
  save: PlayerSaveData,
  caseDef: CaseDef,
  rng: () => number = Math.random
):
  | {
      ok: true;
      save: PlayerSaveData;
      itemKind: 'skin' | 'web' | 'weapon';
      itemId: string;
      itemName: string;
      rarity: Rarity;
      wasDuplicate: boolean;
      bonusCoins: number;
    }
  | { ok: false; error: string } {
  const count = Math.max(0, Number(save.casesOwned?.[caseDef.id]) || 0);
  if (count <= 0) {
    return { ok: false, error: 'You do not own this case.' };
  }

  const rolledRarity = rollRarityFromCaseDef(caseDef, rng() * 100);

  let nextSave: PlayerSaveData = {
    ...save,
    casesOwned: {
      ...save.casesOwned,
      [caseDef.id]: count - 1,
    },
    stats: {
      ...save.stats,
      casesOpened: (save.stats?.casesOpened || 0) + 1,
    },
  };

  let itemId = '';
  let itemName = '';
  let itemKind: 'skin' | 'web' | 'weapon' = 'skin';
  let wasDuplicate = false;
  let bonusCoins = 0;

  if (caseDef.itemCategory === 'weapon') {
    const matchingWeapons = WEAPON_CATALOG.filter((w) => w.rarity === rolledRarity);
    const pool = matchingWeapons.length > 0 ? matchingWeapons : WEAPON_CATALOG;
    const picked = pool[Math.floor(rng() * pool.length)];
    itemKind = 'weapon';
    itemId = picked.id;
    itemName = picked.name;
    if (nextSave.ownedWeaponIds.includes(picked.id)) {
      wasDuplicate = true;
      const prevLvl = nextSave.weaponLevels[picked.id] || 1;
      const nextLvl = Math.min(20, prevLvl + 1);
      bonusCoins = Math.max(5000, Math.round(picked.coinPrice * 0.25));
      nextSave = {
        ...nextSave,
        coins: nextSave.coins + bonusCoins,
        weaponLevels: {
          ...nextSave.weaponLevels,
          [picked.id]: nextLvl,
        },
      };
    } else {
      nextSave = {
        ...nextSave,
        ownedWeaponIds: [...nextSave.ownedWeaponIds, picked.id],
        equippedWeaponId: picked.id,
        weaponLevels: {
          ...nextSave.weaponLevels,
          [picked.id]: 1,
        },
      };
    }
  } else {
    const matchingSkins = SKIN_CATALOG.filter(
      (s) =>
        s.rarity === rolledRarity &&
        (!s.minPlayerLevel || save.level >= s.minPlayerLevel || save.role === 'CREATOR')
    );
    const matchingWebs = WEB_CATALOG.filter((w) => w.rarity === rolledRarity);
    const pickSkin = matchingSkins.length > 0 && (matchingWebs.length === 0 || rng() < 0.55);

    if (pickSkin || matchingWebs.length === 0) {
      const fallbackPool = SKIN_CATALOG.filter((s) => !s.minPlayerLevel || save.level >= s.minPlayerLevel);
      const pool = matchingSkins.length > 0 ? matchingSkins : fallbackPool;
      const picked = pool[Math.floor(rng() * pool.length)];
      itemKind = 'skin';
      itemId = picked.id;
      itemName = picked.name;
      if (nextSave.ownedSkinIds.includes(picked.id)) {
        wasDuplicate = true;
        bonusCoins = Math.max(5000, Math.round(picked.coinPrice * 0.35));
        nextSave = { ...nextSave, coins: nextSave.coins + bonusCoins };
      } else {
        nextSave = {
          ...nextSave,
          ownedSkinIds: [...nextSave.ownedSkinIds, picked.id],
        };
      }
    } else {
      const picked = matchingWebs[Math.floor(rng() * matchingWebs.length)];
      itemKind = 'web';
      itemId = picked.id;
      itemName = picked.name;
      if (nextSave.ownedWebIds.includes(picked.id)) {
        wasDuplicate = true;
        bonusCoins = Math.max(4000, Math.round(picked.coinPrice * 0.35));
        nextSave = { ...nextSave, coins: nextSave.coins + bonusCoins };
      } else {
        nextSave = {
          ...nextSave,
          ownedWebIds: [...nextSave.ownedWebIds, picked.id],
        };
      }
    }
  }

  nextSave = {
    ...nextSave,
    caseHistory: [
      {
        timestamp: new Date().toISOString(),
        caseName: caseDef.name,
        itemName,
        itemKind,
        rarity: rolledRarity,
      },
      ...(Array.isArray(nextSave.caseHistory) ? nextSave.caseHistory : []),
    ].slice(0, 30),
  };

  return {
    ok: true,
    save: nextSave,
    itemKind,
    itemId,
    itemName,
    rarity: rolledRarity,
    wasDuplicate,
    bonusCoins,
  };
}

/**
 * PUBG-style player search across local accounts & global roster.
 * Searching the Creator account MUST display ONLY name "ADMIN" with no extra info!
 */
export function searchPlayersDirectory(
  query: string,
  currentSave: PlayerSaveData,
  localAccounts?: PlayerSaveData[]
): FriendEntry[] {
  const q = query.trim().toLowerCase();
  const accounts = localAccounts || (typeof window !== 'undefined' ? listSavedAccounts(true) : []);

  const pool: FriendEntry[] = [...DEFAULT_SUGGESTED_PLAYERS];

  // Always include masked Creator entry in searchable directory
  const creatorEntry: FriendEntry = {
    id: 'creator_hacker',
    uid: 'ADMIN',
    name: 'ADMIN',
    role: 'CREATOR',
    isMaskedCreator: true,
    avatarColor: '#334155',
    level: 0,
    rankName: '',
    status: 'ONLINE',
    equippedSkinId: 'skin_crimson_rookie',
    equippedAuraId: 'aura_none',
    powerScore: 0,
  };
  pool.push(creatorEntry);

  for (const acc of accounts) {
    if (acc.accountId === currentSave.accountId) continue;
    if (acc.role === 'CREATOR') continue; // handled via masked creatorEntry
    if (!pool.some((p) => p.id === acc.accountId)) {
      const rank = getRankForPoints(acc.rankPoints);
      pool.push({
        id: acc.accountId,
        uid: acc.uid,
        name: acc.playerName,
        role: acc.role,
        avatarColor: acc.avatarColor,
        level: acc.level,
        rankName: rank.current.name,
        status: 'ONLINE',
        equippedSkinId: acc.equippedSkinId,
        equippedAuraId: acc.equippedAuraId,
        powerScore: acc.level * 60 + acc.rankPoints,
      });
    }
  }

  if (!q) {
    return pool.filter((p) => !p.isMaskedCreator);
  }

  return pool.filter((p) => {
    if (p.isMaskedCreator) {
      return (
        q.includes('admin') ||
        q.includes('creator') ||
        q.includes('creater') ||
        q.includes('crt-0000') ||
        q.includes('hacker')
      );
    }
    return p.name.toLowerCase().includes(q) || p.uid.toLowerCase().includes(q);
  });
}

export function addFriendEntry(save: PlayerSaveData, target: FriendEntry): PlayerSaveData {
  if (save.friends.some((f) => f.id === target.id)) return save;
  return {
    ...save,
    friends: [...save.friends, target],
    friendRequests: save.friendRequests.filter((r) => r.uid !== target.uid),
  };
}

export function acceptFriendRequest(save: PlayerSaveData, reqId: string): PlayerSaveData {
  const req = save.friendRequests.find((r) => r.id === reqId);
  if (!req) return save;
  const fromDir = DEFAULT_SUGGESTED_PLAYERS.find((p) => p.uid === req.uid);
  const newFriend: FriendEntry = fromDir || {
    id: `friend_${req.uid.toLowerCase()}`,
    uid: req.uid,
    name: req.name,
    role: 'PLAYER',
    avatarColor: req.avatarColor,
    level: req.level,
    rankName: req.rankName,
    status: 'ONLINE',
    equippedSkinId: 'skin_peter_parker',
    equippedAuraId: 'aura_none',
    powerScore: req.level * 60,
  };
  return {
    ...save,
    friends: save.friends.some((f) => f.uid === newFriend.uid)
      ? save.friends
      : [...save.friends, newFriend],
    friendRequests: save.friendRequests.filter((r) => r.id !== reqId),
  };
}

export function removeFriendEntry(save: PlayerSaveData, friendId: string): PlayerSaveData {
  return {
    ...save,
    friends: save.friends.filter((f) => f.id !== friendId),
  };
}

export type GiftPayload =
  | { kind: 'coins'; amount: number }
  | { kind: 'gems'; amount: number }
  | { kind: 'skin'; skinId: string }
  | { kind: 'case'; caseId: string };

export function sendGiftToFriend(
  save: PlayerSaveData,
  friendId: string,
  payload: GiftPayload
): { ok: true; save: PlayerSaveData; message: string } | { ok: false; error: string } {
  const friend = save.friends.find((f) => f.id === friendId);
  if (!friend) {
    return { ok: false, error: 'Do‘st topilmadi.' };
  }

  let nextSave = { ...save };
  let label = '';

  if (payload.kind === 'coins') {
    const amt = Math.floor(payload.amount);
    if (amt <= 0) return { ok: false, error: 'Summa 0 dan katta bo‘lishi kerak.' };
    if (nextSave.coins < amt) return { ok: false, error: 'Yetarli Coin mavjud emas.' };
    nextSave.coins -= amt;
    label = `${amt.toLocaleString()} Coins`;
  } else if (payload.kind === 'gems') {
    const amt = Math.floor(payload.amount);
    if (amt <= 0) return { ok: false, error: 'Gem miqdori 0 dan katta bo‘lishi kerak.' };
    if (nextSave.gems < amt) return { ok: false, error: 'Yetarli Gem mavjud emas.' };
    nextSave.gems -= amt;
    label = `${amt.toLocaleString()} Gems`;
  } else if (payload.kind === 'skin') {
    const skin = SKIN_BY_ID[payload.skinId];
    if (!skin) return { ok: false, error: 'Skin topilmadi.' };
    if (!nextSave.ownedSkinIds.includes(skin.id)) {
      return { ok: false, error: 'Faqat o‘zingizdagi skinni yubora olasiz.' };
    }
    // Starter skin stays with player, VIP/Owner keeps copy; non-starter normal player can gift skin
    if (
      nextSave.role === 'PLAYER' &&
      skin.id !== 'skin_crimson_rookie' &&
      nextSave.ownedSkinIds.length > 1
    ) {
      nextSave.ownedSkinIds = nextSave.ownedSkinIds.filter((id) => id !== skin.id);
      if (nextSave.equippedSkinId === skin.id) {
        nextSave.equippedSkinId = nextSave.ownedSkinIds[0] || 'skin_crimson_rookie';
      }
    }
    nextSave.friends = nextSave.friends.map((f) =>
      f.id === friendId ? { ...f, equippedSkinId: skin.id } : f
    );
    label = `${skin.name} Skin`;
  } else if (payload.kind === 'case') {
    const c = CASE_BY_ID[payload.caseId];
    if (!c) return { ok: false, error: 'Case topilmadi.' };
    const owned = nextSave.casesOwned[c.id] || 0;
    if (owned <= 0) return { ok: false, error: 'Sizda bu casedan yo‘q.' };
    nextSave.casesOwned = { ...nextSave.casesOwned, [c.id]: owned - 1 };
    label = `${c.name}`;
  }

  // If friend is also a real local account in storage, credit them!
  if (typeof window !== 'undefined') {
    const map = loadAccountMap();
    const targetAcc = map[friendId];
    if (targetAcc) {
      if (payload.kind === 'coins') targetAcc.coins += Math.floor(payload.amount);
      if (payload.kind === 'gems') targetAcc.gems += Math.floor(payload.amount);
      if (payload.kind === 'skin' && !targetAcc.ownedSkinIds.includes(payload.skinId)) {
        targetAcc.ownedSkinIds = [...targetAcc.ownedSkinIds, payload.skinId];
      }
      if (payload.kind === 'case') {
        targetAcc.casesOwned = {
          ...targetAcc.casesOwned,
          [payload.caseId]: (targetAcc.casesOwned[payload.caseId] || 0) + 1,
        };
      }
      saveAccountMap(map);
    }
  }

  const record = {
    id: `gift_${Date.now().toString(36)}`,
    timestamp: new Date().toISOString(),
    toName: friend.isMaskedCreator ? 'ADMIN' : friend.name,
    kind: payload.kind,
    label,
  };

  nextSave = {
    ...nextSave,
    giftHistory: [record, ...nextSave.giftHistory].slice(0, 25),
  };

  return {
    ok: true,
    save: nextSave,
    message: `${record.toName} ga ${label} muvaffaqiyatli yuborildi!`,
  };
}

export function claimSeasonPassReward(
  save: PlayerSaveData,
  tier: SeasonPassTier,
  track: 'free' | 'premium'
): PlayerSaveData {
  if (save.seasonPassXp < tier.xpRequired) return save;
  if (track === 'premium' && !save.seasonPremiumUnlocked) return save;

  const list = track === 'free' ? save.claimedFreePassLevels : save.claimedPremiumPassLevels;
  if (list.includes(tier.level)) return save;

  let next: PlayerSaveData = {
    ...save,
    claimedFreePassLevels:
      track === 'free' ? [...save.claimedFreePassLevels, tier.level] : save.claimedFreePassLevels,
    claimedPremiumPassLevels:
      track === 'premium'
        ? [...save.claimedPremiumPassLevels, tier.level]
        : save.claimedPremiumPassLevels,
    casesOwned: { ...save.casesOwned },
    ownedSkinIds: [...save.ownedSkinIds],
    ownedWebIds: [...save.ownedWebIds],
  };

  const rType = track === 'free' ? tier.freeType : tier.premiumType;
  const rAmt = track === 'free' ? tier.freeAmount || 0 : tier.premiumAmount || 0;
  const rRef = track === 'free' ? tier.freeRefId : tier.premiumRefId;

  if (rType === 'coins') next = { ...next, coins: next.coins + rAmt };
  else if (rType === 'gems') next = { ...next, gems: next.gems + rAmt };
  else if (rType === 'case' && rRef && CASE_BY_ID[rRef]) {
    next.casesOwned[rRef] = (next.casesOwned[rRef] || 0) + 1;
  } else if (rType === 'skin' && rRef && SKIN_BY_ID[rRef]) {
    if (!next.ownedSkinIds.includes(rRef)) next.ownedSkinIds.push(rRef);
    else next.coins += 1200;
  } else if (rType === 'web' && rRef && WEB_BY_ID[rRef]) {
    if (!next.ownedWebIds.includes(rRef)) next.ownedWebIds.push(rRef);
    else next.coins += 900;
  }

  return next;
}

export function claimMissionReward(save: PlayerSaveData, mission: MissionDef): PlayerSaveData {
  if (save.claimedMissionIds.includes(mission.id)) return save;
  const updated = applyXpAndLevel(save, mission.xpReward, mission.seasonXpReward).save;
  return {
    ...updated,
    coins: updated.coins + mission.coinReward,
    gems: updated.gems + mission.gemReward,
    claimedMissionIds: [...updated.claimedMissionIds, mission.id],
  };
}

export function claimAchievementReward(
  save: PlayerSaveData,
  ach: AchievementDef
): PlayerSaveData {
  if (save.claimedAchievementIds.includes(ach.id)) return save;
  const updated = applyXpAndLevel(save, ach.xpReward, 120).save;
  return {
    ...updated,
    coins: updated.coins + ach.coinReward,
    gems: updated.gems + ach.gemReward,
    unlockedTitles: updated.unlockedTitles.includes(ach.rewardTitle)
      ? updated.unlockedTitles
      : [...updated.unlockedTitles, ach.rewardTitle],
    claimedAchievementIds: [...updated.claimedAchievementIds, ach.id],
  };
}

export function getNextBossForSave(save: PlayerSaveData) {
  const idx = save.bossesDefeatedCount % BOSS_CATALOG.length;
  return BOSS_CATALOG[idx];
}

export function getRotatingShopOfferIds(date = new Date()): {
  dailySkinId: string;
  weeklyWebId: string;
} {
  const daySeed = Math.floor(date.getTime() / 86_400_000);
  const weekSeed = Math.floor(daySeed / 7);
  const buyableSkins = SKIN_CATALOG.filter((s) => s.coinPrice > 0);
  const buyableWebs = WEB_CATALOG.filter((w) => w.coinPrice > 0);
  return {
    dailySkinId: buyableSkins[daySeed % buyableSkins.length].id,
    weeklyWebId: buyableWebs[weekSeed % buyableWebs.length].id,
  };
}

export function completeCampaignLevel(
  save: PlayerSaveData,
  levelDef: LevelDef
): {
  save: PlayerSaveData;
  leveledUp: boolean;
  firstClear: boolean;
  unlockedNextLevel: number;
  coinsEarned: number;
  gemsEarned: number;
  xpEarned: number;
} {
  const firstClear = !save.completedLevels.includes(levelDef.id);
  const mult = firstClear ? 1 : 0.45;
  const coinsEarned = Math.round(levelDef.coinReward * mult);
  const gemsEarned = firstClear ? levelDef.gemReward : Math.max(4, Math.round(levelDef.gemReward * 0.25));
  const xpEarned = Math.round(levelDef.xpReward * mult);
  const seasonXpEarned = Math.round(levelDef.seasonXpReward * mult);

  const xpResult = applyXpAndLevel(save, xpEarned, seasonXpEarned);
  const nextUnlocked = Math.min(100, Math.max(save.unlockedLevel || 1, levelDef.id + 1));
  const completedLevels = firstClear
    ? [...save.completedLevels, levelDef.id]
    : save.completedLevels;

  const nextSave: PlayerSaveData = {
    ...xpResult.save,
    coins: xpResult.save.coins + coinsEarned,
    gems: xpResult.save.gems + gemsEarned,
    rankPoints: xpResult.save.rankPoints + (firstClear ? 65 : 20),
    unlockedLevel: nextUnlocked,
    completedLevels,
    selectedLevelId: nextUnlocked,
    matchesCompleted: xpResult.save.matchesCompleted + 1,
    wins: xpResult.save.wins + 1,
  };

  return {
    save: nextSave,
    leveledUp: xpResult.leveledUp,
    firstClear,
    unlockedNextLevel: nextUnlocked,
    coinsEarned,
    gemsEarned,
    xpEarned,
  };
}

export { AURA_BY_ID };
