import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AURA_CATALOG,
  BOSS_CATALOG,
  CAR_CATALOG,
  CASE_BY_ID,
  CASE_CATALOG,
  SEASON_PASS_100,
  SKILL_CATALOG,
  SKIN_CATALOG,
  WEAPON_CATALOG,
  WEB_CATALOG,
} from '../data/world3dCatalog';
import { LEVEL_BY_ID, LEVELS_3D_CATALOG } from '../data/levels3d';
import {
  addFriendEntry,
  applyGraphicsPreset,
  applyXpAndLevel,
  assertAll3DCasesValid,
  buyAuraItem,
  buyCarItem,
  buyCaseItem,
  buySkinItem,
  buyWeaponItem,
  buyWebItem,
  canAccessSkin,
  claimMonthly8thHero,
  claimSeasonPassReward,
  completeCampaignLevel,
  createCreatorSave,
  createDefaultSave,
  createOwnerSave,
  DEFAULT_KEY_BINDINGS,
  getSeasonPassLevel,
  loginCreatorWithCode,
  openCaseFromSave,
  rollRarityFromCaseDef,
  searchPlayersDirectory,
  sendGiftToFriend,
  upgradeSkillItem,
  upgradeWeaponItem,
  xpForNextLevel,
} from '../utils/spider3dStorage';
import {
  checkPortalTrigger,
  computeBlackWidowPistolBossDamage,
  computeCaptainAmericaShieldBossDamage,
  computeCarSpawnPose,
  computeFiveDirectionVector,
  computeGhostRiderChainBossDamage,
  computePantherClawsBossDamage,
  computeThanosSnapBossDamage,
  computeWeaponDamage,
  computeWebReleaseBoost,
  findSkyscraperWebAnchor,
  getBossIndexForMatches,
  getMonthly8thHeroInfo,
  getWeatherForSeason,
  isGhostRiderSkin,
  resolveCityCollision,
  shouldTriggerBossAfterMatch,
  stepAirFlightPhysics,
  stepCarDrivePhysics,
  stepWebSwingPhysics,
} from './worldRules';
import { getHeroPowerProfile } from './heroPowers';
import {
  BROOKLYN_BRIDGE_SPEC,
  CENTRAL_PARK_SPEC,
  NYC_SKYSCRAPER_SPECS,
  STATUE_OF_LIBERTY_SPEC,
} from './nycLandmarks';
import {
  doesTrafficVehicleHitBuilding,
  getTrafficVehicleWorldXY,
  isPointOnNycRoad,
  NYC_TRAFFIC_LANES,
  stepNycTrafficVehicles,
  TrafficVehicleState,
} from './nycTraffic';
import {
  getChunkBuildingSpecs,
  getInfiniteChunkCoordsAround,
  isCoreManhattanChunk,
  NYC_CHUNK_SIZE,
} from './infiniteNycChunks';

test('all 9 case drop tables sum strictly to 100%', () => {
  assert.equal(CASE_CATALOG.length, 9);
  assert.doesNotThrow(() => assertAll3DCasesValid());
});

test('all 5 web directions compute distinct orthogonal unit vectors', () => {
  const dirs = ['FORWARD', 'BACKWARD', 'LEFT', 'RIGHT', 'UPWARD'] as const;
  const vecs = dirs.map((d) => computeFiveDirectionVector(d, 0, 0));
  for (const v of vecs) {
    const len = Math.hypot(v.x, v.y, v.z);
    assert.ok(Math.abs(len - 1) < 0.001, `expected unit length, got ${len}`);
  }
  assert.ok(vecs[0].z < -0.5, 'FORWARD should point -Z at yaw 0');
  assert.ok(vecs[1].z > 0.5, 'BACKWARD should point +Z at yaw 0');
  assert.ok(vecs[2].x < -0.5, 'LEFT should point -X at yaw 0');
  assert.ok(vecs[3].x > 0.5, 'RIGHT should point +X at yaw 0');
  assert.ok(vecs[4].y > 0.9, 'UPWARD should point strongly +Y');
});

test('city collision keeps player grounded on rooftops, ignores disabled platforms, and detects slippery ice', () => {
  const colliders = [
    { id: 'b1', x: 10, y: 0, z: 0, w: 8, h: 12, d: 8, climbable: true, kind: 'building' as const },
    { id: 'ice1', x: -10, y: 0, z: 0, w: 8, h: 4, d: 8, climbable: true, slippery: true, kind: 'platform' as const },
    { id: 'col_dead', x: 0, y: 0, z: -20, w: 8, h: 4, d: 8, disabled: true, kind: 'platform' as const },
  ];
  const groundZero = () => 0;

  // Landing on rooftop
  const onRoof = resolveCityCollision(
    { x: 10, y: 12.1, z: 0 },
    { x: 0, y: -6, z: 0 },
    0.55,
    2.0,
    colliders,
    groundZero,
    0.05
  );
  assert.equal(onRoof.grounded, true);
  assert.equal(onRoof.pos.y, 12);
  assert.equal(onRoof.standingColliderId, 'b1');

  // Landing on slippery ice platform
  const onIce = resolveCityCollision(
    { x: -10, y: 4.1, z: 0 },
    { x: 0, y: -4, z: 0 },
    0.55,
    2.0,
    colliders,
    groundZero,
    0.05
  );
  assert.equal(onIce.onSlipperySurface, true);
  assert.equal(onIce.standingColliderId, 'ice1');

  // Disabled collapsing platform does not support player
  const overDisabled = resolveCityCollision(
    { x: 0, y: 4.1, z: -20 },
    { x: 0, y: -4, z: 0 },
    0.55,
    2.0,
    colliders,
    groundZero,
    0.05
  );
  assert.equal(overDisabled.standingColliderId, null);

  // Pushing into side wall triggers climbable surface
  const againstWall = resolveCityCollision(
    { x: 5.4, y: 2, z: 0 },
    { x: 6, y: 0, z: 0 },
    0.55,
    2.0,
    colliders,
    groundZero,
    0.05
  );
  assert.equal(againstWall.touchingClimbableWall, true);
  assert.ok(againstWall.pos.x <= 5.46, 'player pushed cleanly outside building');
});

test('3D web swing physics pulls player toward anchor, constrains rope, and release launch boosts momentum', () => {
  const swung = stepWebSwingPhysics(
    { x: 0, y: 6, z: 12 },
    { x: 0, y: -2, z: 0 },
    { x: 0, y: 18, z: 0 },
    16,
    { x: 0, y: 0, z: -1 },
    true,
    1.2,
    0.05
  );
  assert.ok(swung.ropeLength < 16, 'pullActive reels rope shorter');
  assert.ok(swung.pos.z < 12, 'swing pulls player forward toward anchor');

  const released = computeWebReleaseBoost({ x: 0, y: 3, z: -16 }, 0, 1.2);
  assert.ok(released.z < -20, 'release launch boosts forward -Z momentum at yaw 0');
  assert.ok(released.y >= 12.2, 'release launch lifts player into aerial flight arc');

  // Skyscraper anchor finder locates elevated building facade inside 5-direction cone
  const skyColliders = [
    { id: 'flat_pad', x: 0, y: 0, z: -18, w: 10, h: 1.5, d: 10, climbable: true, kind: 'platform' as const },
    { id: 'sky_left', x: -16, y: 0, z: -20, w: 10, h: 42, d: 10, climbable: true, kind: 'building' as const },
    { id: 'sky_front', x: 4, y: 0, z: -34, w: 12, h: 52, d: 12, climbable: true, kind: 'building' as const },
  ];
  const leftAim = computeFiveDirectionVector('LEFT', 0, 0);
  const leftAnchor = findSkyscraperWebAnchor({ x: 0, y: 4, z: -20 }, leftAim, skyColliders, 95);
  assert.ok(leftAnchor !== null, 'LEFT shoot finds left skyscraper');
  assert.ok(leftAnchor.y >= 8 && leftAnchor.x < -5, 'anchors high on left skyscraper, never ground');

  const frontAim = computeFiveDirectionVector('FORWARD', 0, 0);
  const frontAnchor = findSkyscraperWebAnchor({ x: 0, y: 3, z: 0 }, frontAim, skyColliders, 95);
  assert.ok(frontAnchor !== null && frontAnchor.y >= 10, 'FORWARD shoot attaches high on skyscraper ahead');

  // Aerodynamic Spider Flight: holding Space glides with much slower sink rate and boost increases forward speed
  const fallingNoGlide = stepAirFlightPhysics(
    { x: 0, y: 0, z: -22 },
    { x: 0, y: 0, z: -1 },
    1,
    0,
    12,
    false,
    false,
    true,
    0.1
  );
  const gliding = stepAirFlightPhysics(
    { x: 0, y: 0, z: -22 },
    { x: 0, y: 0, z: -1 },
    1,
    0,
    12,
    true,
    true,
    true,
    0.1
  );
  assert.ok(gliding.y > fallingNoGlide.y, 'Web-Wings glide reduces gravity sink rate cleanly');
  assert.ok(Math.hypot(gliding.x, gliding.z) >= 22, 'air boost sustains/accelerates horizontal flight speed');

  const defSave = createDefaultSave();
  assert.equal(defSave.settings.keyBindings?.shootWeb, DEFAULT_KEY_BINDINGS.shootWeb);
  assert.equal(defSave.settings.keyBindings?.fireWeapon, 'KeyQ');
  assert.equal(defSave.settings.keyBindings?.skill, '');
  assert.equal(defSave.settings.keyBindings?.web5, 'Digit5');
});

test('100-level adventure campaign has sequential portals, obstacles, 6 enemy types, rising difficulty, and unlocks next level cleanly', () => {
  assert.equal(LEVELS_3D_CATALOG.length, 100);
  const seenEnemyKinds = new Set<string>();
  for (let i = 0; i < 100; i++) {
    const lvl = LEVELS_3D_CATALOG[i];
    assert.equal(lvl.id, i + 1);
    assert.ok(lvl.platforms.length >= 5);
    assert.ok(lvl.obstacles.length >= 3);
    assert.ok(lvl.enemies.length >= 3);
    assert.ok(lvl.portalPos.z < lvl.startPos.z - 60);
    for (const e of lvl.enemies) seenEnemyKinds.add(e.kind);
  }
  assert.equal(seenEnemyKinds.size, 6);
  assert.ok(LEVEL_BY_ID[100].coinReward > LEVEL_BY_ID[1].coinReward);
  assert.ok(LEVEL_BY_ID[100].enemies[0].hp > LEVEL_BY_ID[1].enemies[0].hp);

  // Portal triggers only when physically inside radius
  const lvl1 = LEVEL_BY_ID[1];
  assert.equal(checkPortalTrigger(lvl1.startPos, lvl1.portalPos, 3.6), false);
  assert.equal(
    checkPortalTrigger({ x: lvl1.portalPos.x, y: lvl1.portalPos.y, z: lvl1.portalPos.z + 1.5 }, lvl1.portalPos, 3.6),
    true
  );

  // First clear unlocks level 2, replay gives reduced coins without duplicate clear
  const initialSave = createDefaultSave();
  assert.equal(initialSave.unlockedLevel, 1);
  const firstClear = completeCampaignLevel(initialSave, lvl1);
  assert.equal(firstClear.firstClear, true);
  assert.equal(firstClear.unlockedNextLevel, 2);
  assert.equal(firstClear.save.unlockedLevel, 2);
  assert.deepEqual(firstClear.save.completedLevels, [1]);

  const replayClear = completeCampaignLevel(firstClear.save, lvl1);
  assert.equal(replayClear.firstClear, false);
  assert.ok(replayClear.coinsEarned < firstClear.coinsEarned);
  assert.deepEqual(replayClear.save.completedLevels, [1]);

  // Level 100 clamp check
  const at100 = completeCampaignLevel({ ...initialSave, unlockedLevel: 100 }, LEVEL_BY_ID[100]);
  assert.equal(at100.unlockedNextLevel, 100);
});

test('every 5 completed matches triggers progressive bosses', () => {
  assert.equal(shouldTriggerBossAfterMatch(0), false);
  assert.equal(shouldTriggerBossAfterMatch(4), false);
  assert.equal(shouldTriggerBossAfterMatch(5), true);
  assert.equal(shouldTriggerBossAfterMatch(10), true);
  assert.equal(getBossIndexForMatches(5, BOSS_CATALOG.length), 0);
  assert.equal(getBossIndexForMatches(10, BOSS_CATALOG.length), 1);
  // Boss HP strictly increases from Boss 1 to Boss 7
  for (let i = 1; i < BOSS_CATALOG.length; i++) {
    assert.ok(BOSS_CATALOG[i].maxHp > BOSS_CATALOG[i - 1].maxHp);
  }
});

test('100-level Season Pass has increasing XP curve and claimable milestones', () => {
  assert.equal(SEASON_PASS_100.length, 100);
  for (let i = 1; i < SEASON_PASS_100.length; i++) {
    assert.ok(SEASON_PASS_100[i].xpRequired > SEASON_PASS_100[i - 1].xpRequired);
  }
  let save = createDefaultSave();
  const tier1 = SEASON_PASS_100[0];
  save = { ...save, seasonPassXp: tier1.xpRequired, seasonPremiumUnlocked: true };
  assert.equal(getSeasonPassLevel(save.seasonPassXp), 1);
  const claimedFree = claimSeasonPassReward(save, tier1, 'free');
  assert.ok(claimedFree.coins > save.coins);
});

test('leveling XP curve grows strictly and expensive marketplace / skills / cases enforce balances', () => {
  assert.ok(xpForNextLevel(10) > xpForNextLevel(2));
  const skin = SKIN_CATALOG.find((s) => s.id === 'skin_urban_crawler')!;
  const basicCase = CASE_CATALOG[0];
  assert.equal(skin.coinPrice, 30000);
  assert.equal(basicCase.coinPrice, 15000);
  for (let i = 1; i < CASE_CATALOG.length; i++) {
    const c = CASE_CATALOG[i];
    if (c.itemCategory === 'weapon') {
      assert.equal(c.gemPrice, 500);
      assert.equal(c.vipFree, true);
    } else {
      assert.ok(c.coinPrice >= basicCase.coinPrice);
    }
  }

  // Low balance must be rejected cleanly
  const poorSave = createDefaultSave();
  assert.equal(buySkinItem(poorSave, skin).ok, false);
  assert.equal(buyCaseItem(poorSave, basicCase).ok, false);

  // High balance succeeds and opens cases cleanly
  const richSave = { ...poorSave, coins: 120000, gems: 100 };
  const boughtSkin = buySkinItem(richSave, skin);
  assert.equal(boughtSkin.ok, true);
  if (!boughtSkin.ok) return;

  const dupSkin = buySkinItem(boughtSkin.save, skin);
  assert.equal(dupSkin.ok, false);

  const web = WEB_CATALOG.find((w) => w.id === 'web_ice')!;
  const boughtWeb = buyWebItem(boughtSkin.save, web);
  assert.equal(boughtWeb.ok, true);
  if (!boughtWeb.ok) return;

  const skillRes = upgradeSkillItem(boughtWeb.save, SKILL_CATALOG[0].id);
  assert.equal(skillRes.ok, true);

  // Case buy & open
  const boughtCase = buyCaseItem(boughtWeb.save, basicCase);
  assert.equal(boughtCase.ok, true);
  if (!boughtCase.ok) return;
  const opened = openCaseFromSave(boughtCase.save, basicCase, () => 0.1);
  assert.equal(opened.ok, true);
  if (opened.ok) {
    assert.equal(opened.save.stats.casesOpened, 1);
    assert.ok(opened.itemId.length > 0);
  }
  assert.equal(rollRarityFromCaseDef(basicCase, 99.5), 'EPIC');

  const leveled = applyXpAndLevel(richSave, 1500, 300);
  assert.ok(leveled.leveledUp);
  assert.ok(leveled.save.level > 1);
});

test('catalogs cover all 39 Marvel, DC & Spider skins across 8 rarities, Miles Morales abilities, 8 Auras, 20 monster Bosses, 15 Weapons, 5 Cars, 13 web styles, and 5 graphics presets', () => {
  assert.equal(SKIN_CATALOG.length, 39);
  assert.equal(WEB_CATALOG.length, 13);
  assert.equal(AURA_CATALOG.length, 8);
  assert.equal(BOSS_CATALOG.length, 20);
  assert.equal(WEAPON_CATALOG.length, 15);
  assert.equal(CAR_CATALOG.length, 5);
  const rarities = new Set(SKIN_CATALOG.map((s) => s.rarity));
  assert.equal(rarities.size, 8);

  // Realistic hero suits & distinct Kaiju/Monster Bosses
  assert.ok(SKIN_CATALOG.some((s) => s.id === 'skin_peter_parker' && s.variant === 'peter_classic'));
  assert.ok(SKIN_CATALOG.some((s) => s.id === 'skin_spider_woman' && s.variant === 'spider_woman'));
  assert.ok(SKIN_CATALOG.some((s) => s.id === 'skin_flash_speedster' && s.variant === 'flash'));
  assert.ok(SKIN_CATALOG.some((s) => s.id === 'skin_iron_man_mk85' && s.variant === 'iron_man'));
  assert.ok(BOSS_CATALOG.some((b) => b.id === 'boss_godzilla' && b.modelKind === 'godzilla'));
  assert.ok(BOSS_CATALOG.some((b) => b.id === 'boss_king_kong' && b.modelKind === 'king_kong'));
  assert.ok(BOSS_CATALOG.some((b) => b.id === 'boss_trex_dinosaur' && b.modelKind === 'dinosaur'));

  const miles = SKIN_CATALOG.find((s) => s.id === 'skin_miles_morales');
  assert.ok(miles, 'Miles Morales skin must exist in SKIN_CATALOG');
  assert.equal(miles.rarity, 'LEGENDARY');
  assert.equal(miles.variant, 'miles_morales');
  assert.ok(miles.abilities && miles.abilities.length === 5, 'Miles Morales must define 5 special abilities');
  assert.deepEqual(
    miles.abilities.map((a) => a.name),
    ['Venom Punch', 'Venom Jump', 'Camouflage', 'Venom Dash', 'Venom Strike']
  );

  const low = applyGraphicsPreset('low');
  assert.equal(low.shadows, false);
  assert.equal(low.bloom, false);
  assert.equal(low.viewDistance, 'near');

  const ultra = applyGraphicsPreset('ultra');
  assert.equal(ultra.shadows, true);
  assert.equal(ultra.bloom, true);
  assert.equal(ultra.viewDistance, 'ultra');

  const extreme = applyGraphicsPreset('extreme');
  assert.equal(extreme.graphicsQuality, 'extreme');
  assert.equal(extreme.resolutionScale, 1.25);

  // Newly registered default player starts with strictly 1 basic skin
  const def = createDefaultSave('NewPlayer');
  assert.equal(def.settings.showFps, true);
  assert.equal(def.settings.fpsMode, 'auto');
  assert.deepEqual(def.ownedSkinIds, ['skin_crimson_rookie']);
  assert.equal(def.equippedSkinId, 'skin_crimson_rookie');

  // Owner save has VIP money & Miles Morales unlocked
  const owner = createOwnerSave('Owner');
  assert.equal(owner.role, 'OWNER');
  assert.equal(owner.isVip, true);
  assert.equal(owner.coins, 50_000_000);
  assert.equal(owner.gems, 500_000);
  assert.ok(owner.ownedSkinIds.includes('skin_miles_morales'));
});

test('Creator HACKER code grants full VIP Level 100 access and search masks Creator strictly as ADMIN', () => {
  const badLogin = loginCreatorWithCode('WRONG_CODE');
  assert.equal(badLogin.ok, false);

  const goodLogin = loginCreatorWithCode('HACKER');
  assert.equal(goodLogin.ok, true);
  if (!goodLogin.ok || !goodLogin.save) return;

  assert.equal(goodLogin.save.role, 'CREATOR');
  assert.equal(goodLogin.save.isVip, true);
  assert.equal(goodLogin.save.level, 100);
  assert.equal(goodLogin.save.unlockedLevel, 100);
  assert.equal(goodLogin.save.ownedSkinIds.length, SKIN_CATALOG.length);
  assert.equal(goodLogin.save.ownedAuraIds.length, AURA_CATALOG.length);
  assert.equal(goodLogin.save.ownedWebIds.length, WEB_CATALOG.length);

  // Searching for Creator/Admin reveals ONLY name ADMIN with zero extra info
  const player = createDefaultSave('Ali');
  const results = searchPlayersDirectory('ADMIN', player, [createCreatorSave()]);
  const adminEntry = results.find((r) => r.name === 'ADMIN');
  assert.ok(adminEntry, 'searching ADMIN must find masked Creator entry');
  assert.equal(adminEntry.isMaskedCreator, true);
  assert.equal(adminEntry.uid, 'ADMIN');
  assert.equal(adminEntry.level, 0);
  assert.equal(adminEntry.rankName, '');
  assert.equal(adminEntry.powerScore, 0);
});

test('PUBG friends, gift transfers (Coins, Gems, Skin, Case), buyable Auras, season weather, and Lv.50+ Avengers / 8th-day drop work cleanly', () => {
  // Season weather accuracy
  assert.equal(getWeatherForSeason('WINTER'), 'SNOW');
  assert.equal(getWeatherForSeason('NEW_YEAR'), 'SNOW');
  assert.equal(getWeatherForSeason('SPRING'), 'RAIN');
  assert.equal(getWeatherForSeason('AUTUMN'), 'RAIN');
  assert.equal(getWeatherForSeason('SUMMER'), 'CLEAR');

  // Buyable Aura
  const richPlayer = { ...createDefaultSave('HeroUser'), coins: 250_000, gems: 500 };
  const targetAura = AURA_CATALOG.find((a) => a.id === 'aura_flame')!;
  const boughtAura = buyAuraItem(richPlayer, targetAura);
  assert.equal(boughtAura.ok, true);
  if (!boughtAura.ok) return;
  assert.ok(boughtAura.save.ownedAuraIds.includes('aura_flame'));
  assert.equal(boughtAura.save.equippedAuraId, 'aura_flame');

  // Friends + Coins & Case gift
  const targetFriend = {
    id: 'friend_test_1',
    uid: 'SP-12345',
    name: 'FriendAli',
    role: 'PLAYER' as const,
    avatarColor: '#2563EB',
    level: 12,
    rankName: 'Gold',
    status: 'ONLINE' as const,
    equippedSkinId: 'skin_crimson_rookie',
    equippedAuraId: 'aura_none',
    powerScore: 1000,
  };
  let withFriend = addFriendEntry(boughtAura.save, targetFriend);
  assert.ok(withFriend.friends.some((f) => f.id === 'friend_test_1'));

  const coinGift = sendGiftToFriend(withFriend, 'friend_test_1', { kind: 'coins', amount: 10_000 });
  assert.equal(coinGift.ok, true);
  if (!coinGift.ok) return;
  assert.equal(coinGift.save.coins, withFriend.coins - 10_000);
  assert.equal(coinGift.save.giftHistory.length, 1);

  const tooMuchGift = sendGiftToFriend(coinGift.save, 'friend_test_1', {
    kind: 'coins',
    amount: 999_999_999,
  });
  assert.equal(tooMuchGift.ok, false);

  const caseGift = sendGiftToFriend(coinGift.save, 'friend_test_1', {
    kind: 'case',
    caseId: 'case_basic',
  });
  assert.equal(caseGift.ok, true);

  // Level 50+ Avengers skin gating
  const ironMan = SKIN_CATALOG.find((s) => s.id === 'skin_iron_man_mk85')!;
  assert.equal(canAccessSkin(createDefaultSave('LowLv'), ironMan).ok, false);
  assert.equal(canAccessSkin({ ...createDefaultSave('HighLv'), level: 50 }, ironMan).ok, true);
  assert.equal(canAccessSkin(createCreatorSave(), ironMan).ok, true);

  // Monthly 8th-of-month unlock logic
  const day8 = new Date(2026, 10, 8);
  const day25 = new Date(2026, 10, 25);
  assert.equal(getMonthly8thHeroInfo(day8).is8thDay, true);
  assert.equal(getMonthly8thHeroInfo(day25).is8thDay, false);

  const lv55Player = { ...createDefaultSave('Avenger55'), level: 55 };
  assert.equal(claimMonthly8thHero(lv55Player, day25).ok, false);
  const claimed8 = claimMonthly8thHero(lv55Player, day8);
  assert.equal(claimed8.ok, true);
  if (claimed8.ok) {
    assert.ok(claimed8.save.ownedSkinIds.includes(claimed8.skin.id));
    // Duplicate claim same month rejected
    assert.equal(claimMonthly8thHero(claimed8.save, day8).ok, false);
  }
});

test('driveable cars spawn directly in front of player, move smoothly, and shop cars enforce VIP/balances', () => {
  const groundZero = () => 0;
  const spawnFront = computeCarSpawnPose({ x: 0, y: 0, z: 0 }, 0, groundZero, 5.4);
  assert.ok(Math.abs(spawnFront.pos.x) < 0.01);
  assert.ok(
    spawnFront.pos.z < -5.0 && spawnFront.pos.z > -5.8,
    'car spawns ~5.4m in front along -Z at yaw 0'
  );

  const starterCar = CAR_CATALOG[0];
  const driven = stepCarDrivePhysics(
    spawnFront.pos,
    spawnFront.yaw,
    0,
    1,
    1,
    false,
    starterCar.maxSpeed,
    starterCar.acceleration,
    starterCar.turnRate,
    [],
    groundZero,
    0.25
  );
  assert.ok(driven.speed > 3, 'holding W accelerates spawned car forward');
  assert.ok(driven.pos.z < spawnFront.pos.z, 'car drives forward along facing vector');
  assert.notEqual(driven.yaw, 0, 'holding steering changes car yaw while moving');

  const regular = { ...createDefaultSave('Driver'), coins: 200_000, gems: 200 };
  const vipCar = CAR_CATALOG.find((c) => c.vipExclusive)!;
  assert.equal(buyCarItem(regular, vipCar).ok, false, 'VIP car locked for non-VIP');
  const interceptor = CAR_CATALOG.find((c) => c.id === 'car_police_interceptor')!;
  const boughtCar = buyCarItem(regular, interceptor);
  assert.equal(boughtCar.ok, true);
  if (boughtCar.ok) {
    assert.ok(boughtCar.save.ownedCarIds.includes('car_police_interceptor'));
    assert.equal(boughtCar.save.equippedCarId, 'car_police_interceptor');
  }
});

test('shop weapons, weapon upgrades, per-level stronger weapon drops, and 500-gem VIP-free weapon case work accurately', () => {
  // Weapon damage scales strictly with both weaponLevel and playerLevel
  const baseDmg = computeWeaponDamage(100, 1, 1);
  const upgWeaponDmg = computeWeaponDamage(100, 5, 1);
  const highPlayerDmg = computeWeaponDamage(100, 5, 50);
  assert.ok(upgWeaponDmg > baseDmg);
  assert.ok(highPlayerDmg > upgWeaponDmg);

  // Every level up grants/upgrades a weapon scaled to that player level
  const starter = createDefaultSave('Leveler');
  const lvlUp = applyXpAndLevel(starter, 400, 100);
  assert.equal(lvlUp.leveledUp, true);
  assert.ok(lvlUp.unlockedWeapon, 'leveling up yields a weapon unlock/upgrade');
  assert.ok(lvlUp.save.ownedWeaponIds.includes(lvlUp.unlockedWeapon!.id));

  // Jumping past Lv.24 unlocks stronger tiered weapon than Lv.1 Pistol
  const highLvl = applyXpAndLevel(starter, 400_000, 1000);
  assert.ok(highLvl.save.level >= 20);
  const eqDef = WEAPON_CATALOG.find((w) => w.id === highLvl.save.equippedWeaponId)!;
  assert.ok(eqDef.baseDamage > WEAPON_CATALOG[0].baseDamage);

  // Shop buy + weapon upgrade
  const rich = { ...starter, coins: 200_000, gems: 600 };
  const rifle = WEAPON_CATALOG.find((w) => w.id === 'wpn_cyber_carbine')!;
  const boughtWpn = buyWeaponItem(rich, rifle);
  assert.equal(boughtWpn.ok, true);
  if (!boughtWpn.ok) return;
  const upg = upgradeWeaponItem(boughtWpn.save, rifle.id);
  assert.equal(upg.ok, true);
  if (upg.ok) assert.equal(upg.newLevel, 2);

  // 500-Gem Weapon Case: Non-VIP pays 500 gems; VIP gets it completely FREE (0 gems)
  const weaponCase = CASE_BY_ID.case_weapon_500;
  assert.ok(weaponCase);
  assert.equal(weaponCase.gemPrice, 500);
  assert.equal(weaponCase.vipFree, true);

  const poorNonVip = { ...createDefaultSave('NoGems'), gems: 499 };
  assert.equal(buyCaseItem(poorNonVip, weaponCase).ok, false);

  const richNonVip = { ...createDefaultSave('GemBuyer'), gems: 550 };
  const boughtNonVip = buyCaseItem(richNonVip, weaponCase);
  assert.equal(boughtNonVip.ok, true);
  if (boughtNonVip.ok) {
    assert.equal(boughtNonVip.save.gems, 50, 'non-VIP spends exactly 500 gems');
    const unboxed = openCaseFromSave(boughtNonVip.save, weaponCase, () => 0.4);
    assert.equal(unboxed.ok, true);
    if (unboxed.ok) assert.equal(unboxed.itemKind, 'weapon');
  }

  const ownerVip = createOwnerSave('VipOwner');
  const startGems = ownerVip.gems;
  const vipFreeBuy = buyCaseItem(ownerVip, weaponCase);
  assert.equal(vipFreeBuy.ok, true);
  if (vipFreeBuy.ok) {
    assert.equal(vipFreeBuy.save.gems, startGems, 'VIP claims 500-Gem Weapon Case FREE (0 gems deducted)');
    const vipOpen = openCaseFromSave(vipFreeBuy.save, weaponCase, () => 0.8);
    assert.equal(vipOpen.ok, true);
    if (vipOpen.ok) assert.equal(vipOpen.itemKind, 'weapon');
  }
});

test('every single character in SKIN_CATALOG has a distinct HeroPowerProfile including Flash speed, Iron Man flight/shield/bombs, Superman flight/lasers, Ant-Man shrink, and Wolverine regen', () => {
  assert.equal(SKIN_CATALOG.length, 39);
  const seenCodes = new Set<string>();
  for (const sk of SKIN_CATALOG) {
    const p = getHeroPowerProfile(sk.id, sk.variant);
    assert.ok(p.heroCode && p.heroCode !== 'spider_standard', `${sk.id} must have a tailored heroCode`);
    assert.ok(!seenCodes.has(p.heroCode), `duplicate heroCode ${p.heroCode}`);
    seenCodes.add(p.heroCode);
    assert.ok(p.primaryLabel.length > 0 && p.defenseLabel.length > 0 && p.ultLabel.length > 0);
  }

  // The Flash: Super Speedster
  const flash = getHeroPowerProfile('skin_flash_speedster', 'flash');
  assert.ok(flash.runSpeedMult >= 2.3, 'Flash must run ultra-fast (>= 2.3x)');
  assert.equal(flash.freeFlight, false);

  // Iron Man: Free Flight + Passive Armor/Shield + Explosive Bombs
  const ironMan = getHeroPowerProfile('skin_iron_man_mk85', 'iron_man');
  assert.equal(ironMan.freeFlight, true);
  assert.equal(ironMan.hasExplosiveBomb, true);
  assert.ok(ironMan.bombSplashRadius >= 10);
  assert.ok(ironMan.passiveDamageReduction >= 0.4);
  assert.ok(ironMan.defenseArmorHeal >= 30);

  // Wolverine & Deadpool & Hulk regen + Ant-Man shrink
  const wolverine = getHeroPowerProfile('skin_wolverine', 'wolverine');
  assert.ok(wolverine.passiveRegenPerSec >= 6.5);
  const hulk = getHeroPowerProfile('skin_hulk_gamma', 'hulk');
  assert.ok(hulk.jumpBoostMult >= 1.5);
  const antMan = getHeroPowerProfile('skin_ant_man', 'ant_man');
  assert.equal(antMan.shrinkable, true);
});

test('Ghost Rider mutation (Key K), Hellcycle motorcycle, and 75% Max-HP Flaming Chain Boss strike work accurately', () => {
  assert.equal(DEFAULT_KEY_BINDINGS.transform, 'KeyK');
  assert.equal(isGhostRiderSkin('skin_ghost_rider', 'ghost_rider'), true);
  assert.equal(isGhostRiderSkin('skin_iron_man_mk85', 'iron_man'), false);

  const grPower = getHeroPowerProfile('skin_ghost_rider', 'ghost_rider');
  assert.equal(grPower.primaryStyle, 'chain_whip');

  // Human Johnny Blaze form does regular strike damage
  assert.equal(computeGhostRiderChainBossDamage(1100, false, 90), 90);

  // Mutated Ghost Rider flaming chain deals strictly 75% of Boss Max HP
  const godzillaHit = computeGhostRiderChainBossDamage(1100, true, 90);
  assert.equal(godzillaHit, 825);
  assert.equal(1100 - godzillaHit, 275);

  assert.equal(computeGhostRiderChainBossDamage(2000, true, 120), 1500);
});

test('strict Spider-only web gating, Superman flight & heat vision, and bespoke percentage boss attacks work cleanly', () => {
  const spiderSkinIds = [
    'skin_crimson_rookie',
    'skin_peter_parker',
    'skin_miles_morales',
    'skin_spider_woman',
    'skin_spider_man_2099',
    'skin_symbiote_black',
    'skin_iron_spider',
  ];
  for (const id of spiderSkinIds) {
    const sk = SKIN_CATALOG.find((s) => s.id === id)!;
    assert.ok(sk, `${id} must exist`);
    assert.equal(
      getHeroPowerProfile(sk.id, sk.variant).canShootWeb,
      true,
      `${id} is a Spider hero and must keep spider-webs`
    );
  }

  const nonSpiderSkinIds = [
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
    'skin_flash_speedster',
    'skin_ghost_rider',
    'skin_superman',
  ];
  for (const id of nonSpiderSkinIds) {
    const sk = SKIN_CATALOG.find((s) => s.id === id)!;
    assert.ok(sk, `${id} must exist`);
    assert.equal(
      getHeroPowerProfile(sk.id, sk.variant).canShootWeb,
      false,
      `${id} is non-spider and must NOT shoot spider-webs`
    );
  }

  // Superman exists in catalog with supersonic flight + heat vision eyes
  const superman = getHeroPowerProfile('skin_superman', 'superman');
  assert.equal(superman.freeFlight, true);
  assert.equal(superman.canShootWeb, false);
  assert.equal(superman.signatureKind, 'superman_heat_vision');

  // Bespoke signature percentages
  assert.equal(computeCaptainAmericaShieldBossDamage(1000, 120), 500);
  assert.equal(computeBlackWidowPistolBossDamage(1000, 90), 250);
  assert.equal(computePantherClawsBossDamage(1000, 90), 350);
  assert.equal(computeThanosSnapBossDamage(1000, 90), 600);
});

test('1:1 New York City skyline, iconic skyscrapers, Brooklyn Bridge, Central Park, and Statue of Liberty specs are accurate', () => {
  // Iconic Manhattan towers present with One World Trade Center as tallest focal spire
  const byId = new Map(NYC_SKYSCRAPER_SPECS.map((s) => [s.id, s]));
  const kinds = new Set(NYC_SKYSCRAPER_SPECS.map((s) => s.kind));
  for (const required of [
    'one_wtc',
    'empire_state',
    'chrysler',
    'flatiron',
    'rockefeller',
    'park_432',
    'times_square',
  ] as const) {
    assert.ok(kinds.has(required), `NYC skyline must include ${required}`);
  }
  const oneWtc = byId.get('nyc_one_wtc')!;
  const empire = byId.get('nyc_empire_state')!;
  const chrysler = byId.get('nyc_chrysler')!;
  const oneWtcTotal = oneWtc.h + oneWtc.spireHeight;
  const empireTotal = empire.h + empire.spireHeight;
  const chryslerTotal = chrysler.h + chrysler.spireHeight;
  assert.ok(oneWtcTotal > empireTotal && empireTotal > chryslerTotal);

  // 1:1 proportional Statue of Liberty (11-point Fort Wood, granite pedestal, 7-ray crown, 57m monument)
  assert.equal(STATUE_OF_LIBERTY_SPEC.fortPoints, 11);
  assert.equal(STATUE_OF_LIBERTY_SPEC.crownRays, 7);
  assert.ok(STATUE_OF_LIBERTY_SPEC.statueHeight > STATUE_OF_LIBERTY_SPEC.pedestalHeight);
  assert.ok(STATUE_OF_LIBERTY_SPEC.pedestalHeight > STATUE_OF_LIBERTY_SPEC.fortHeight);
  const libertyTotal =
    STATUE_OF_LIBERTY_SPEC.fortHeight +
    STATUE_OF_LIBERTY_SPEC.pedestalHeight +
    STATUE_OF_LIBERTY_SPEC.statueHeight;
  assert.ok(libertyTotal > 50);

  // Brooklyn Bridge spans across NY Harbor west of Manhattan bulkhead
  assert.ok(BROOKLYN_BRIDGE_SPEC.spanEndX < BROOKLYN_BRIDGE_SPEC.spanStartX);
  assert.ok(BROOKLYN_BRIDGE_SPEC.towerHeight > BROOKLYN_BRIDGE_SPEC.deckY);

  // Central Park sits on East Manhattan opposite the Hudson harbor
  const parkWidth = CENTRAL_PARK_SPEC.maxX - CENTRAL_PARK_SPEC.minX;
  const parkDepth = CENTRAL_PARK_SPEC.maxZ - CENTRAL_PARK_SPEC.minZ;
  assert.ok(CENTRAL_PARK_SPEC.minX > 0 && parkWidth >= 40 && parkDepth >= 80);
});

test('NYC traffic vehicles stay strictly inside straight paved road lanes with zero building collisions or overlaps', () => {
  const buildingColliders = [
    ...NYC_SKYSCRAPER_SPECS.map((s) => ({
      id: s.id,
      x: s.x,
      y: 0,
      z: s.z,
      w: s.w,
      h: s.h,
      d: s.d,
      climbable: true,
      kind: 'building' as const,
    })),
    {
      id: 'statue_liberty',
      x: STATUE_OF_LIBERTY_SPEC.x,
      y: 0,
      z: STATUE_OF_LIBERTY_SPEC.z,
      w: 22,
      h: 40,
      d: 22,
      climbable: true,
      kind: 'building' as const,
    },
  ];

  // Seed 2 vehicles on every NYC directional lane (28 total across 14 lanes)
  const traffic: TrafficVehicleState[] = [];
  for (const lane of NYC_TRAFFIC_LANES) {
    const span = lane.maxPos - lane.minPos;
    for (let k = 0; k < 2; k++) {
      traffic.push({
        id: `${lane.laneId}_v${k}`,
        laneId: lane.laneId,
        axis: lane.axis,
        dir: lane.dir,
        laneCoord: lane.laneCoord,
        pos: lane.minPos + ((k + 0.25) / 2) * span,
        minPos: lane.minPos,
        maxPos: lane.maxPos,
        baseSpeed: 10.5 + (k % 2) * 2.5,
        speed: 10.5,
      });
    }
  }

  // Simulate 60 seconds (600 steps of 0.1s) and enforce road + building + following invariants at every step
  for (let step = 0; step < 600; step++) {
    stepNycTrafficVehicles(traffic, 0.1, 10.5);
    for (let i = 0; i < traffic.length; i++) {
      const v = traffic[i];
      const { x, z } = getTrafficVehicleWorldXY(v);
      assert.equal(
        isPointOnNycRoad(x, z, 0.4),
        true,
        `Vehicle ${v.id} left paved road at (${x.toFixed(2)}, ${z.toFixed(2)}) on step ${step}`
      );
      assert.equal(
        doesTrafficVehicleHitBuilding(x, z, buildingColliders, 1.0),
        false,
        `Vehicle ${v.id} collided with building at (${x.toFixed(2)}, ${z.toFixed(2)}) on step ${step}`
      );
      // Same-lane headway check
      for (let j = i + 1; j < traffic.length; j++) {
        const other = traffic[j];
        if (other.laneId !== v.laneId) continue;
        assert.ok(
          Math.abs(other.pos - v.pos) >= 3.5,
          `Vehicles ${v.id} & ${other.id} overlapped in lane ${v.laneId}`
        );
      }
    }
  }
});

test('infinite NYC streaming chunks generate endless city grids beyond Midtown and car physics have no boundary clamp', () => {
  assert.equal(isCoreManhattanChunk(0, 0), true);
  assert.equal(isCoreManhattanChunk(1, -2), true);
  assert.equal(isCoreManhattanChunk(2, 0), false);
  assert.equal(isCoreManhattanChunk(-40, 65), false);

  // Far coordinate streaming at (5000, -8000) produces non-empty deterministic skyline plots clear of avenues
  const farChunks = getInfiniteChunkCoordsAround(5000, -8000, 3);
  assert.equal(farChunks.length, 49);
  for (const c of farChunks) {
    assert.equal(isCoreManhattanChunk(c.cx, c.cz), false);
    const specs = getChunkBuildingSpecs(c.cx, c.cz);
    assert.equal(specs.length, 4);
    for (const b of specs) {
      assert.ok(b.h >= 20 && b.w >= 12 && b.d >= 12);
      // Verify every streamed building sits clear of the chunk's central 12m roadways
      const localX = Math.abs(b.x - c.cx * NYC_CHUNK_SIZE);
      const localZ = Math.abs(b.z - c.cz * NYC_CHUNK_SIZE);
      assert.ok(localX - b.w * 0.5 >= 6, 'streamed building clears N-S avenue');
      assert.ok(localZ - b.d * 0.5 >= 6, 'streamed building clears E-W street');
    }
  }

  // Driving & spawning at x = 2500, z = -4200 works with zero arbitrary world wall clamps
  const groundZero = () => 0;
  const farSpawn = computeCarSpawnPose({ x: 2500, y: 0, z: -4200 }, 0, groundZero, 5.4);
  assert.ok(farSpawn.pos.x > 2400 && farSpawn.pos.z < -4205, 'car spawns cleanly far beyond old 135m limit');

  const farDrive = stepCarDrivePhysics(
    farSpawn.pos,
    0,
    40,
    1,
    0,
    true,
    50,
    25,
    2.5,
    [],
    groundZero,
    0.5
  );
  assert.ok(farDrive.pos.x > 2400 && farDrive.pos.z < farSpawn.pos.z - 15, 'car drives freely into infinite city');
});
