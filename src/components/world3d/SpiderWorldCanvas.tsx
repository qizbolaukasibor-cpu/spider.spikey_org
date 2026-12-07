import React, { useEffect, useImperativeHandle, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import {
  AURA_BY_ID,
  AURA_CATALOG,
  CAR_BY_ID,
  CAR_CATALOG,
  SKIN_BY_ID,
  SKIN_CATALOG,
  WEAPON_BY_ID,
  WEAPON_CATALOG,
  WEB_BY_ID,
} from '../../data/world3dCatalog';
import { getHeroPowerProfile, HeroSignatureKind } from '../../game3d/heroPowers';
import {
  buildBoss3D,
  buildDriveableCar3D,
  buildHellcycleMotorcycle3D,
  buildSpiderCharacter3D,
  BossRig3D,
  CarRig3D,
  createProceduralTextures,
  createSkyDomeTexture,
  getSeasonPalette,
  HeroActionFlags3D,
  SpiderRig3D,
} from '../../game3d/proceduralModels';
import { buildAdventureLevel3D, BuiltLevelWorld3D } from '../../game3d/levelBuilder';
import { buildCityWorld } from '../../game3d/worldBuilder';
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
  isGhostRiderSkin,
  resolveCityCollision,
  stepAirFlightPhysics,
  stepCarDrivePhysics,
  stepWebSwingPhysics,
} from '../../game3d/worldRules';
import {
  BossDef,
  FriendEntry,
  LevelDef,
  PlayerSaveData,
  SpiderAnimState,
  WebDirection,
} from '../../types/spider3d';
import { audio3d } from '../../utils/spider3dAudio';
import { DEFAULT_KEY_BINDINGS } from '../../utils/spider3dStorage';

export interface HudSnapshot3D {
  hp: number;
  maxHp: number;
  shieldTimer: number;
  shadowTimer: number;
  ultTimer: number;
  dashCooldown: number;
  strikeCooldown: number;
  trapCooldown: number;
  shieldCooldown: number;
  shadowCooldown: number;
  ultCooldown: number;
  webAttached: boolean;
  webPulling: boolean;
  activeDirection: WebDirection;
  matchScore: number;
  matchTarget: number;
  orbsRun: number;
  dronesRun: number;
  bossHp: number;
  bossMaxHp: number;
  bossTelegraph: boolean;
  pvpOpponentHp: number;
  pvpOpponentMaxHp: number;
  pvpOpponentName: string | null;
  timePhase: 'DAY' | 'DUSK' | 'NIGHT';
  secretFound: boolean;
  animState: SpiderAnimState;
  movementStyle: string;
  isFlying: boolean;
  altitude: number;
  speedKmh: number;
  bannerText: string | null;
  levelId: number | null;
  levelName: string | null;
  portalDistance: number | null;
  warpingPortal: boolean;
  fps: number;
  carSpawned: boolean;
  inCar: boolean;
  carSpeedKmh: number;
  carName: string | null;
  equippedWeaponId: string | null;
  equippedWeaponName: string | null;
  equippedWeaponLevel: number;
  equippedWeaponDamage: number;
  heroName: string;
  heroArchetype: string;
  heroFreeFlight: boolean;
  heroHasBombs: boolean;
  heroCanShootWeb: boolean;
  heroSignatureKind: HeroSignatureKind;
  heroSpeedMult: number;
  heroArmorPct: number;
  heroRegenPerSec: number;
  heroPrimaryLabel: string;
  heroDefenseLabel: string;
  heroUtilityLabel: string;
  heroUltLabel: string;
  heroTransformed: boolean;
  isMotorcycle: boolean;
}

export interface SpiderWorldHandle {
  shootWeb: (overrideDir?: WebDirection) => void;
  releaseWeb: () => void;
  setPulling: (active: boolean) => void;
  triggerJump: () => void;
  triggerFight: () => void;
  triggerSkill: (kind: 'dash' | 'shield' | 'shadow' | 'trap' | 'ult') => void;
  fireWeapon: () => void;
  spawnCar: () => void;
  toggleDriveCar: () => void;
  toggleTransform: () => void;
}

interface SpiderWorldCanvasProps {
  mode: 'MENU_IDLE' | 'LEVEL_MATCH' | 'CITY_MATCH' | 'BOSS_ARENA' | 'PVP_ARENA';
  paused: boolean;
  save: PlayerSaveData;
  activeDirection: WebDirection;
  activeBoss: BossDef | null;
  activeLevel: LevelDef | null;
  activePvpOpponent: FriendEntry | null;
  runKey: number;
  onChangeDirection: (dir: WebDirection) => void;
  onHudUpdate: (snap: HudSnapshot3D) => void;
  onCollectOrb: (kind: 'orb' | 'gem' | 'secret') => void;
  onShootWebStat: () => void;
  onUseSkillStat: () => void;
  onDistanceStat: (meters: number) => void;
  onMatchVictory: (summary: { orbs: number; drones: number; coins: number; xp: number }) => void;
  onLevelCompleted: (level: LevelDef, stats: { orbs: number; enemies: number }) => void;
  onBossVictory: (boss: BossDef) => void;
  onPvpVictory: (opponent: FriendEntry) => void;
  onPlayerDefeat: (fromBoss: boolean, reason?: string) => void;
  onTogglePause: () => void;
}

const MAX_WEATHER = 480;
const MAX_BURST = 96;

export const SpiderWorldCanvas = React.forwardRef<SpiderWorldHandle, SpiderWorldCanvasProps>(
  function SpiderWorldCanvas(props, ref) {
    const {
      mode,
      paused,
      save,
      activeDirection,
      activeBoss,
      activeLevel,
      activePvpOpponent,
      runKey,
      onChangeDirection,
      onHudUpdate,
      onCollectOrb,
      onShootWebStat,
      onUseSkillStat,
      onDistanceStat,
      onMatchVictory,
      onLevelCompleted,
      onBossVictory,
      onPvpVictory,
      onPlayerDefeat,
      onTogglePause,
    } = props;

    const mountRef = useRef<HTMLDivElement>(null);

    // Live reactive refs read by the single WebGL animation loop
    const modeRef = useRef(mode);
    const pausedRef = useRef(paused);
    const saveRef = useRef(save);
    const dirRef = useRef(activeDirection);
    const bossRef = useRef(activeBoss);
    const levelRef = useRef(activeLevel);
    const pvpOpponentRef = useRef(activePvpOpponent);
    const callbacksRef = useRef({
      onChangeDirection,
      onHudUpdate,
      onCollectOrb,
      onShootWebStat,
      onUseSkillStat,
      onDistanceStat,
      onMatchVictory,
      onLevelCompleted,
      onBossVictory,
      onPvpVictory,
      onPlayerDefeat,
      onTogglePause,
    });

    modeRef.current = mode;
    pausedRef.current = paused;
    saveRef.current = save;
    dirRef.current = activeDirection;
    bossRef.current = activeBoss;
    levelRef.current = activeLevel;
    pvpOpponentRef.current = activePvpOpponent;
    callbacksRef.current = {
      onChangeDirection,
      onHudUpdate,
      onCollectOrb,
      onShootWebStat,
      onUseSkillStat,
      onDistanceStat,
      onMatchVictory,
      onLevelCompleted,
      onBossVictory,
      onPvpVictory,
      onPlayerDefeat,
      onTogglePause,
    };

    // Imperative trigger bridge
    const actionQueueRef = useRef<Array<() => void>>([]);
    const manualPullRef = useRef(false);

    useImperativeHandle(ref, () => ({
      shootWeb: (overrideDir?: WebDirection) => {
        if (overrideDir) callbacksRef.current.onChangeDirection(overrideDir);
        actionQueueRef.current.push(() => fireWebInternalRef.current(overrideDir));
      },
      releaseWeb: () => {
        actionQueueRef.current.push(() => releaseWebInternalRef.current());
      },
      setPulling: (active: boolean) => {
        manualPullRef.current = active;
      },
      triggerJump: () => {
        actionQueueRef.current.push(() => jumpInternalRef.current());
      },
      triggerFight: () => {
        actionQueueRef.current.push(() => fightInternalRef.current());
      },
      triggerSkill: (kind) => {
        actionQueueRef.current.push(() => skillInternalRef.current(kind));
      },
      fireWeapon: () => {
        actionQueueRef.current.push(() => fireWeaponInternalRef.current());
      },
      spawnCar: () => {
        actionQueueRef.current.push(() => spawnCarInternalRef.current());
      },
      toggleDriveCar: () => {
        actionQueueRef.current.push(() => toggleCarInternalRef.current());
      },
      toggleTransform: () => {
        actionQueueRef.current.push(() => toggleTransformInternalRef.current());
      },
    }));

    const fireWebInternalRef = useRef<(overrideDir?: WebDirection) => void>(() => {});
    const releaseWebInternalRef = useRef<() => void>(() => {});
    const jumpInternalRef = useRef<() => void>(() => {});
    const fightInternalRef = useRef<() => void>(() => {});
    const skillInternalRef = useRef<(k: 'dash' | 'shield' | 'shadow' | 'trap' | 'ult') => void>(() => {});
    const fireWeaponInternalRef = useRef<() => void>(() => {});
    const spawnCarInternalRef = useRef<() => void>(() => {});
    const toggleCarInternalRef = useRef<() => void>(() => {});
    const toggleTransformInternalRef = useRef<() => void>(() => {});
    const resetRunRef = useRef<() => void>(() => {});

    // Trigger reset when mode, runKey, activeBoss, activeLevel, or activePvpOpponent changes
    const prevRunSignatureRef = useRef('');
    useEffect(() => {
      const sig = `${mode}:${runKey}:${activeBoss?.id || 'none'}:${activeLevel?.id || 'none'}:${activePvpOpponent?.id || 'none'}`;
      if (prevRunSignatureRef.current !== sig) {
        prevRunSignatureRef.current = sig;
        resetRunRef.current();
      }
    }, [mode, runKey, activeBoss, activeLevel, activePvpOpponent]);

    useEffect(() => {
      const container = mountRef.current;
      if (!container) return;

      // 1. Renderer & Software WebGL Probe (Three.js skill §3 + Ultra Mode)
      const probeCanvas = document.createElement('canvas');
      const glProbe = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
      const hwProbeCanvas = document.createElement('canvas');
      const hwGl =
        hwProbeCanvas.getContext('webgl2', { failIfMajorPerformanceCaveat: true }) ||
        hwProbeCanvas.getContext('webgl', { failIfMajorPerformanceCaveat: true });
      let isSoftwareGl = Boolean(glProbe && !hwGl) || Boolean(navigator.webdriver);
      if (glProbe) {
        const rendererParam = String(glProbe.getParameter(glProbe.RENDERER) || '');
        if (/SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererParam)) {
          isSoftwareGl = true;
        }
        const dbg = glProbe.getExtension('WEBGL_debug_renderer_info');
        if (dbg) {
          const rStr = String(glProbe.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '');
          if (/SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rStr)) {
            isSoftwareGl = true;
          }
        }
      }

      const renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: isSoftwareGl ? 'low-power' : 'high-performance',
      });
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.02;
      renderer.shadowMap.enabled = !isSoftwareGl && saveRef.current.settings.shadows;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      container.appendChild(renderer.domElement);

      let contextLost = false;
      const onContextLost = (e: Event) => {
        e.preventDefault();
        contextLost = true;
      };
      const onContextRestored = () => {
        contextLost = false;
      };
      renderer.domElement.addEventListener('webglcontextlost', onContextLost);
      renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

      // 2. Scene, Camera, RoomEnvironment IBL
      const scene = new THREE.Scene();
      const initialPal = getSeasonPalette(saveRef.current.settings.activeSeason);
      scene.background = new THREE.Color(initialPal.skyColor);
      scene.fog = new THREE.FogExp2(initialPal.fogColor, 0.0021);

      const pmrem = new THREE.PMREMGenerator(renderer);
      const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
      scene.environment = envRT.texture;
      scene.environmentIntensity = 0.62;
      pmrem.dispose();

      const camera = new THREE.PerspectiveCamera(
        58,
        (container.clientWidth || 1280) / (container.clientHeight || 720),
        0.2,
        760
      );

      // Post-processing Bloom Pipeline (GPU-only so SwiftShader software captures stay instant)
      const initW = container.clientWidth || window.innerWidth;
      const initH = container.clientHeight || window.innerHeight;
      let composer: EffectComposer | null = null;
      let bloomPass: UnrealBloomPass | null = null;
      if (!isSoftwareGl) {
        composer = new EffectComposer(renderer);
        composer.addPass(new RenderPass(scene, camera));
        bloomPass = new UnrealBloomPass(new THREE.Vector2(initW, initH), 0.24, 0.34, 0.85);
        composer.addPass(bloomPass);
        composer.addPass(new OutputPass());
      }

      // Procedural Atmospheric Sky Dome & Glowing Sun Disc
      const skyTex = createSkyDomeTexture('#0A1833', initialPal.hemiSky, initialPal.fogColor);
      const skyDomeGeo = new THREE.SphereGeometry(540, 18, 12);
      const skyDomeMat = new THREE.MeshBasicMaterial({
        map: skyTex,
        side: THREE.BackSide,
        fog: false,
        depthWrite: false,
      });
      const skyDome = new THREE.Mesh(skyDomeGeo, skyDomeMat);
      skyDome.renderOrder = 1;
      scene.add(skyDome);

      const sunDiscGeo = new THREE.SphereGeometry(8.5, 18, 12);
      const sunDiscMat = new THREE.MeshBasicMaterial({
        color: initialPal.sunColor,
        fog: false,
      });
      const sunDisc = new THREE.Mesh(sunDiscGeo, sunDiscMat);
      scene.add(sunDisc);

      // 3. Lighting (Hemisphere + Sun Directional + Cool Rim Light for metallic PBR highlights)
      const hemiLight = new THREE.HemisphereLight(initialPal.hemiSky, initialPal.hemiGround, 0.56);
      scene.add(hemiLight);

      const sunLight = new THREE.DirectionalLight(initialPal.sunColor, initialPal.sunIntensity);
      sunLight.position.set(42, 68, 36);
      sunLight.castShadow = !isSoftwareGl && saveRef.current.settings.shadows;
      const hiShadow = !isSoftwareGl && ['high', 'ultra', 'extreme'].includes(saveRef.current.settings.graphicsQuality);
      sunLight.shadow.mapSize.set(hiShadow ? 2048 : 1024, hiShadow ? 2048 : 1024);
      sunLight.shadow.camera.near = 5;
      sunLight.shadow.camera.far = 220;
      const d = 55;
      sunLight.shadow.camera.left = -d;
      sunLight.shadow.camera.right = d;
      sunLight.shadow.camera.top = d;
      sunLight.shadow.camera.bottom = -d;
      scene.add(sunLight);
      scene.add(sunLight.target);

      const rimLight = new THREE.DirectionalLight('#93C5FD', 0.85);
      rimLight.position.set(-36, 28, -42);
      scene.add(rimLight);
      scene.add(rimLight.target);

      // 4. World, Procedural Textures & Player Spider Rig
      const maxAniso = isSoftwareGl ? 1 : Math.min(8, renderer.capabilities.getMaxAnisotropy());
      const textures = createProceduralTextures(maxAniso);
      const world = buildCityWorld(textures, saveRef.current.settings.activeSeason);
      scene.add(world.worldGroup);

      const initialSkin = SKIN_BY_ID[saveRef.current.equippedSkinId] || Object.values(SKIN_BY_ID)[0];
      const spider: SpiderRig3D = buildSpiderCharacter3D(initialSkin, textures.contactShadowMap);
      const initialAura = AURA_BY_ID[saveRef.current.equippedAuraId] || AURA_CATALOG[0];
      const initialWeaponId = saveRef.current.equippedWeaponId || WEAPON_CATALOG[0].id;
      const initialWeapon = WEAPON_BY_ID[initialWeaponId] || WEAPON_CATALOG[0];
      spider.updateAura(initialAura);
      spider.updateWeapon(initialWeapon);
      scene.add(spider.root);

      // Pooled Weapon Energy Bolts & Hero Explosive Bombs (Zero-GC fixed pool)
      const MAX_WEAPON_BOLTS = 16;
      const boltGeo = new THREE.SphereGeometry(0.24, 10, 8);
      const weaponBolts: Array<{
        active: boolean;
        mesh: THREE.Mesh;
        mat: THREE.MeshBasicMaterial;
        pos: THREE.Vector3;
        vel: THREE.Vector3;
        life: number;
        dmg: number;
        color: string;
        splashRadius: number;
        isExplosive: boolean;
      }> = [];
      for (let i = 0; i < MAX_WEAPON_BOLTS; i++) {
        const mat = new THREE.MeshBasicMaterial({ color: '#38BDF8' });
        const mesh = new THREE.Mesh(boltGeo, mat);
        mesh.scale.set(1, 1, 2.8);
        mesh.visible = false;
        scene.add(mesh);
        weaponBolts.push({
          active: false,
          mesh,
          mat,
          pos: new THREE.Vector3(),
          vel: new THREE.Vector3(),
          life: 0,
          dmg: 0,
          color: '#38BDF8',
          splashRadius: 0,
          isExplosive: false,
        });
      }

      // Pooled 3D Explosive Bomb Blast Sphere (Zero-GC detonation flash)
      const bombBlastGeo = new THREE.SphereGeometry(1, 16, 12);
      const bombBlastMat = new THREE.MeshBasicMaterial({
        color: '#FB923C',
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
        wireframe: false,
      });
      const bombBlastSphere = new THREE.Mesh(bombBlastGeo, bombBlastMat);
      bombBlastSphere.visible = false;
      scene.add(bombBlastSphere);
      let bombBlastTimer = 0;
      let bombBlastRadiusTarget = 8;

      // Pooled 3D Flaming Hellfire Chain Whip (Ghost Rider attack beam)
      const CHAIN_LINK_COUNT = 16;
      const chainLinkGeo = new THREE.TorusGeometry(0.15, 0.044, 6, 12);
      const chainCoreGeo = new THREE.SphereGeometry(0.11, 8, 6);
      const chainFlameMat1 = new THREE.MeshBasicMaterial({ color: '#F97316' });
      const chainFlameMat2 = new THREE.MeshBasicMaterial({ color: '#FACC15' });
      const hellfireChainGroup = new THREE.Group();
      for (let i = 0; i < CHAIN_LINK_COUNT; i++) {
        const mesh = new THREE.Mesh(
          i % 2 === 0 ? chainLinkGeo : chainCoreGeo,
          i % 2 === 0 ? chainFlameMat1 : chainFlameMat2
        );
        hellfireChainGroup.add(mesh);
      }
      hellfireChainGroup.visible = false;
      scene.add(hellfireChainGroup);
      let chainWhipTimer = 0;
      const chainStartPos = new THREE.Vector3();
      const chainEndPos = new THREE.Vector3();

      // Zero-GC Bespoke Hero Signature Ability 3D VFX Pools
      // 1) Thor Mjolnir Boomerang + Sky Lightning Pillar
      const mjolnirProjGroup = new THREE.Group();
      const mjolnirProjMat = new THREE.MeshStandardMaterial({ color: '#CBD5E1', metalness: 0.9, roughness: 0.16 });
      const mjolnirHandleMat = new THREE.MeshStandardMaterial({ color: '#78350F', roughness: 0.65 });
      const mjolnirGlowMat = new THREE.MeshBasicMaterial({ color: '#7DD3FC' });
      const mProjHead = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.36, 0.66), mjolnirProjMat);
      const mProjHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.72, 8), mjolnirHandleMat);
      mProjHandle.rotation.x = Math.PI / 2;
      mProjHandle.position.z = 0.42;
      const mProjCore = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.1, 0.45), mjolnirGlowMat);
      mjolnirProjGroup.add(mProjHead, mProjHandle, mProjCore);
      mjolnirProjGroup.visible = false;
      scene.add(mjolnirProjGroup);

      const thorBoltGeo = new THREE.CylinderGeometry(0.28, 0.55, 36, 8);
      const thorBoltMat = new THREE.MeshBasicMaterial({ color: '#7DD3FC', transparent: true, opacity: 0.9 });
      const thorLightningPillar = new THREE.Mesh(thorBoltGeo, thorBoltMat);
      thorLightningPillar.visible = false;
      scene.add(thorLightningPillar);

      // 2) Captain America Vibranium Shield Boomerang
      const capShieldProjGeo = new THREE.CylinderGeometry(0.48, 0.48, 0.08, 22);
      const capShieldProjMat = new THREE.MeshStandardMaterial({
        color: '#EF4444',
        emissive: '#3B82F6',
        emissiveIntensity: 0.55,
        metalness: 0.88,
        roughness: 0.18,
      });
      const capShieldProjMesh = new THREE.Mesh(capShieldProjGeo, capShieldProjMat);
      const capRingDecal = new THREE.Mesh(
        new THREE.TorusGeometry(0.28, 0.045, 6, 18),
        new THREE.MeshBasicMaterial({ color: '#F8FAFC' })
      );
      capRingDecal.rotation.x = Math.PI / 2;
      capRingDecal.position.y = 0.045;
      capShieldProjMesh.add(capRingDecal);
      capShieldProjMesh.visible = false;
      scene.add(capShieldProjMesh);

      // 3) Superman Twin Crimson Heat-Vision Eye Lasers + Vision Mind Stone Forehead Laser
      const beamCylGeo = new THREE.CylinderGeometry(0.065, 0.065, 1, 8);
      const heatLaserMat = new THREE.MeshBasicMaterial({ color: '#EF4444', transparent: true, opacity: 0.94 });
      const supermanLaserL = new THREE.Mesh(beamCylGeo, heatLaserMat);
      const supermanLaserR = new THREE.Mesh(beamCylGeo, heatLaserMat);
      supermanLaserL.visible = false;
      supermanLaserR.visible = false;
      scene.add(supermanLaserL, supermanLaserR);

      const mindLaserMat = new THREE.MeshBasicMaterial({ color: '#FACC15', transparent: true, opacity: 0.96 });
      const visionMindLaserMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.125, 1, 10), mindLaserMat);
      visionMindLaserMesh.visible = false;
      scene.add(visionMindLaserMesh);

      // 4) Hulk Earth-Shattering Ground Fracture Spikes Ring (10 jagged gamma-stone cones)
      const hulkSpikeGeo = new THREE.ConeGeometry(0.48, 3.1, 5);
      const hulkSpikeMat = new THREE.MeshStandardMaterial({
        color: '#3F3F46',
        emissive: '#22C55E',
        emissiveIntensity: 0.72,
        roughness: 0.75,
      });
      const hulkShatterGroup = new THREE.Group();
      for (let i = 0; i < 10; i++) {
        const sp = new THREE.Mesh(hulkSpikeGeo, hulkSpikeMat);
        const ang = (i / 10) * Math.PI * 2;
        sp.position.set(Math.cos(ang) * 3.8, 1.0, Math.sin(ang) * 3.8);
        sp.rotation.z = -Math.cos(ang) * 0.35;
        sp.rotation.x = Math.sin(ang) * 0.35;
        hulkShatterGroup.add(sp);
      }
      hulkShatterGroup.visible = false;
      scene.add(hulkShatterGroup);

      // 5) Black Panther Crossed Purple Vibranium Claw Crescent Slashes
      const pantherSlashGeo = new THREE.TorusGeometry(1.75, 0.085, 6, 16, Math.PI * 0.78);
      const pantherSlashMat = new THREE.MeshBasicMaterial({ color: '#C084FC', transparent: true, opacity: 0.92 });
      const pantherSlashGroup = new THREE.Group();
      for (let i = 0; i < 3; i++) {
        const arc = new THREE.Mesh(pantherSlashGeo, pantherSlashMat);
        arc.rotation.z = (i - 1) * 0.55;
        arc.rotation.x = 0.25 * (i % 2 === 0 ? 1 : -1);
        pantherSlashGroup.add(arc);
      }
      pantherSlashGroup.visible = false;
      scene.add(pantherSlashGroup);

      // 6) Doctor Strange Golden Sling-Ring Portal + 2 Splitting Eldritch Blade Discs
      const strangePortalGroup = new THREE.Group();
      const strangePortalRingMat = new THREE.MeshBasicMaterial({ color: '#F59E0B', transparent: true, opacity: 0.9 });
      const strangePortalRing = new THREE.Mesh(new THREE.TorusGeometry(2.5, 0.14, 8, 28), strangePortalRingMat);
      const strangeInnerPortal = new THREE.Mesh(
        new THREE.CircleGeometry(2.35, 24),
        new THREE.MeshBasicMaterial({ color: '#FBBF24', transparent: true, opacity: 0.22, side: THREE.DoubleSide })
      );
      const strangeSplitBladeA = new THREE.Mesh(
        new THREE.TorusGeometry(1.05, 0.09, 6, 18),
        new THREE.MeshBasicMaterial({ color: '#FDE047' })
      );
      const strangeSplitBladeB = strangeSplitBladeA.clone();
      strangePortalGroup.add(strangePortalRing, strangeInnerPortal, strangeSplitBladeA, strangeSplitBladeB);
      strangePortalGroup.visible = false;
      scene.add(strangePortalGroup);

      // 7) Venom 12 Ground-Erupting Black Symbiote Spikes/Tendrils
      const venomSpikeGeo = new THREE.ConeGeometry(0.24, 3.8, 6);
      const venomSpikeMat = new THREE.MeshStandardMaterial({
        color: '#09090B',
        emissive: '#3B0764',
        emissiveIntensity: 0.65,
        roughness: 0.2,
        metalness: 0.4,
      });
      const venomTendrilsGroup = new THREE.Group();
      for (let i = 0; i < 12; i++) {
        const sp = new THREE.Mesh(venomSpikeGeo, venomSpikeMat);
        const ang = (i / 12) * Math.PI * 2;
        const rad = 1.6 + (i % 3) * 1.45;
        sp.position.set(Math.cos(ang) * rad, 1.4, Math.sin(ang) * rad);
        sp.rotation.z = -Math.cos(ang) * 0.28;
        sp.rotation.x = Math.sin(ang) * 0.28;
        venomTendrilsGroup.add(sp);
      }
      venomTendrilsGroup.visible = false;
      scene.add(venomTendrilsGroup);

      // 8) Thanos 6-Stone Infinity Snap Cosmic Dome
      const thanosSnapMat = new THREE.MeshBasicMaterial({
        color: '#F5C451',
        transparent: true,
        opacity: 0.65,
        wireframe: true,
      });
      const thanosSnapDome = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 2), thanosSnapMat);
      thanosSnapDome.visible = false;
      scene.add(thanosSnapDome);

      // 5. Active Web Beam Mesh + Projectile + Anchor Ring + Trap Snare Ring
      const webMat = new THREE.MeshBasicMaterial({ color: '#F1F5F9' });
      const webCylinder = new THREE.Mesh(
        new THREE.CylinderGeometry(0.055, 0.055, 1, 8),
        webMat
      );
      webCylinder.visible = false;
      scene.add(webCylinder);

      const webAnchorNode = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.32, 0),
        new THREE.MeshBasicMaterial({ color: '#38BDF8' })
      );
      webAnchorNode.visible = false;
      scene.add(webAnchorNode);

      const trapRing = new THREE.Mesh(
        new THREE.RingGeometry(2.6, 3.3, 32),
        new THREE.MeshBasicMaterial({
          color: '#E2E8F0',
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.72,
        })
      );
      trapRing.rotation.x = -Math.PI / 2;
      trapRing.visible = false;
      scene.add(trapRing);

      // Soft circular spark/snow sprite texture (eliminates blocky square points near camera)
      const sparkCanvas = document.createElement('canvas');
      sparkCanvas.width = 32;
      sparkCanvas.height = 32;
      const sparkCtx = sparkCanvas.getContext('2d');
      if (sparkCtx) {
        const grad = sparkCtx.createRadialGradient(16, 16, 1, 16, 16, 15);
        grad.addColorStop(0, 'rgba(255,255,255,1)');
        grad.addColorStop(0.45, 'rgba(255,255,255,0.75)');
        grad.addColorStop(1, 'rgba(255,255,255,0)');
        sparkCtx.fillStyle = grad;
        sparkCtx.fillRect(0, 0, 32, 32);
      }
      const sparkTex = new THREE.CanvasTexture(sparkCanvas);

      // 6. Pooled Weather Particles: Snow/Wind Points vs Crisp Vertical Rain LineSegments
      const weatherPositions = new Float32Array(MAX_WEATHER * 3);
      for (let i = 0; i < MAX_WEATHER; i++) {
        weatherPositions[i * 3] = (Math.random() - 0.5) * 90;
        weatherPositions[i * 3 + 1] = Math.random() * 44;
        weatherPositions[i * 3 + 2] = (Math.random() - 0.5) * 90;
      }
      const weatherGeo = new THREE.BufferGeometry();
      weatherGeo.setAttribute('position', new THREE.BufferAttribute(weatherPositions, 3));
      const weatherMat = new THREE.PointsMaterial({
        color: '#F8FAFC',
        map: sparkTex,
        size: 0.48,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
      });
      const weatherPoints = new THREE.Points(weatherGeo, weatherMat);
      scene.add(weatherPoints);

      const rainPositions = new Float32Array(MAX_WEATHER * 6);
      for (let i = 0; i < MAX_WEATHER; i++) {
        const rx = (Math.random() - 0.5) * 86;
        const ry = Math.random() * 42;
        const rz = (Math.random() - 0.5) * 86;
        const base = i * 6;
        rainPositions[base] = rx;
        rainPositions[base + 1] = ry;
        rainPositions[base + 2] = rz;
        rainPositions[base + 3] = rx - 0.08;
        rainPositions[base + 4] = ry - 1.35;
        rainPositions[base + 5] = rz;
      }
      const rainGeo = new THREE.BufferGeometry();
      rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
      const rainMat = new THREE.LineBasicMaterial({
        color: '#7DD3FC',
        transparent: true,
        opacity: 0.68,
        depthWrite: false,
      });
      const rainSegments = new THREE.LineSegments(rainGeo, rainMat);
      rainSegments.visible = false;
      scene.add(rainSegments);

      const burstPositions = new Float32Array(MAX_BURST * 3);
      const burstVelocities = new Float32Array(MAX_BURST * 3);
      const burstLife = new Float32Array(MAX_BURST);
      const burstGeo = new THREE.BufferGeometry();
      burstGeo.setAttribute('position', new THREE.BufferAttribute(burstPositions, 3));
      const burstMat = new THREE.PointsMaterial({
        color: '#F5C451',
        map: sparkTex,
        size: 0.42,
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
      });
      const burstPoints = new THREE.Points(burstGeo, burstMat);
      scene.add(burstPoints);

      // High-Speed Wind / Web-Trail Streak Pool
      const MAX_STREAK = 64;
      const streakPositions = new Float32Array(MAX_STREAK * 3);
      const streakGeo = new THREE.BufferGeometry();
      streakGeo.setAttribute('position', new THREE.BufferAttribute(streakPositions, 3));
      const streakMat = new THREE.PointsMaterial({
        color: '#7DD3FC',
        map: sparkTex,
        size: 0.34,
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
      });
      const streakPoints = new THREE.Points(streakGeo, streakMat);
      scene.add(streakPoints);
      let streakCursor = 0;

      const spawnBurst = (cx: number, cy: number, cz: number, colorHex: string, speed = 11) => {
        burstMat.color.set(colorHex);
        for (let i = 0; i < MAX_BURST; i++) {
          const theta = (i * 2.39996) % (Math.PI * 2);
          const up = ((i % 7) - 2) * 0.35;
          burstPositions[i * 3] = cx;
          burstPositions[i * 3 + 1] = cy;
          burstPositions[i * 3 + 2] = cz;
          burstVelocities[i * 3] = Math.cos(theta) * speed * (0.4 + ((i * 13) % 10) * 0.08);
          burstVelocities[i * 3 + 1] = up * speed;
          burstVelocities[i * 3 + 2] = Math.sin(theta) * speed * (0.4 + ((i * 17) % 10) * 0.08);
          burstLife[i] = 0.55 + (i % 5) * 0.1;
        }
        burstGeo.attributes.position.needsUpdate = true;
      };

      // Boss Telegraphed Slam Ring
      const bossAttackRing = new THREE.Mesh(
        new THREE.RingGeometry(1.5, 2.2, 36),
        new THREE.MeshBasicMaterial({
          color: '#EF4444',
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.78,
        })
      );
      bossAttackRing.rotation.x = -Math.PI / 2;
      bossAttackRing.visible = false;
      scene.add(bossAttackRing);

      // Miles Morales Venom Bio-Electric Shockwave Ring
      const venomShockGeo = new THREE.RingGeometry(0.9, 1.65, 32);
      const venomShockMat = new THREE.MeshBasicMaterial({
        color: '#FF2E4D',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
      });
      const venomShockRing = new THREE.Mesh(venomShockGeo, venomShockMat);
      venomShockRing.rotation.x = -Math.PI / 2;
      venomShockRing.visible = false;
      scene.add(venomShockRing);
      let venomShockTimer = 0;
      let venomDashTrailTimer = 0;

      const isMilesActive = () =>
        SKIN_BY_ID[saveRef.current.equippedSkinId]?.variant === 'miles_morales';

      const getActiveHeroPower = () => {
        const sk = SKIN_BY_ID[saveRef.current.equippedSkinId];
        return getHeroPowerProfile(saveRef.current.equippedSkinId, sk?.variant);
      };

      const triggerVenomShockwave = (cx: number, cy: number, cz: number, colorHex = '#FF2E4D') => {
        venomShockMat.color.set(colorHex);
        venomShockRing.position.set(cx, Math.max(0.18, cy + 0.35), cz);
        venomShockRing.scale.setScalar(0.8);
        venomShockRing.visible = true;
        venomShockTimer = 0.45;
      };

      // 7. Mutable Gameplay Simulation State
      const raycaster = new THREE.Raycaster();
      const tmpOrigin = new THREE.Vector3();
      const tmpDir = new THREE.Vector3();
      const tmpStart = new THREE.Vector3();
      const tmpEnd = new THREE.Vector3();
      const tmpCamPos = new THREE.Vector3();
      const tmpLookAt = new THREE.Vector3();
      const upVec = new THREE.Vector3(0, 1, 0);

      let activeBossRig: BossRig3D | null = null;
      let bossHp = 0;
      let bossMaxHp = 1000;
      let bossAttackTimer = 2.0;
      let bossTelegraphTimer = 0;
      let bossRingExpandTimer = 0;
      let bossRingOrigin = new THREE.Vector3();
      let bossDefeatedFlag = false;

      let activePvpRig: SpiderRig3D | null = null;
      let pvpOppHp = 0;
      let pvpOppMaxHp = 220;
      let pvpAttackCooldown = 1.3;
      let pvpFightAnim = 0;
      let pvpDefeatedFlag = false;

      const playerPos = { x: 0, y: 0, z: 12 };
      const playerVel = { x: 0, y: 0, z: 0 };
      let playerYaw = 0;
      let camYaw = 0;
      let camPitch = 0.28;
      let grounded = true;
      let jumpsUsed = 0;
      let touchingWall = false;
      let landTimer = 0;
      let fightTimer = 0;
      let dodgeTimer = 0;
      let skillAnimTimer = 0;
      let victoryTimer = 0;
      let entranceTimer = 1.1;
      let matchFinished = false;

      let hp = 100;
      const maxHp = 100;
      let shieldTimer = 0;
      let shadowTimer = 0;
      let ultTimer = 0;
      let shrinkTimer = 0;
      let giantTimer = 0;
      let regenAccum = 0;
      let trapTimer = 0;
      let dashCooldown = 0;
      let strikeCooldown = 0;
      let trapCooldown = 0;
      let shieldCooldown = 0;
      let shadowCooldown = 0;
      let ultCooldown = 0;
      let invulnTimer = 0;

      // Bespoke Hero Signature Action Timers & Anchors (zero-GC)
      let mjolnirTimer = 0;
      let mjolnirHitDone = false;
      const mjolnirStartPos = new THREE.Vector3();
      const mjolnirTargetPos = new THREE.Vector3();
      let thorBoltTimer = 0;

      let capShieldTimer = 0;
      let capShieldHitDone = false;
      const capShieldStartPos = new THREE.Vector3();
      const capShieldTargetPos = new THREE.Vector3();

      let heatVisionTimer = 0;
      let mindLaserTimer = 0;
      const beamTargetPos = new THREE.Vector3();

      let hulkShatterTimer = 0;
      let pantherSlashTimer = 0;
      let clawSurgeTimer = 0;
      let strangePortalTimer = 0;
      let venomTendrilsTimer = 0;
      let thanosSnapTimer = 0;

      // Web projectile + attachment + Spider Flight state
      let webFlightActive = false;
      let webAttached = false;
      let webRopeLength = 14;
      const webProjPos = new THREE.Vector3();
      const webProjVel = new THREE.Vector3();
      const webAnchorPos = new THREE.Vector3();
      const webStartOrigin = new THREE.Vector3();
      const webAimDir = new THREE.Vector3(0, 0, -1);
      let webFlightTimer = 0;
      let airLaunchTimer = 0;
      let playerBank = 0;
      let camBank = 0;
      let flightBannerShown = false;

      let orbsRun = 0;
      let dronesRun = 0;
      const matchTarget = 5;
      let secretFound = false;
      let distAccum = 0;
      let bannerText: string | null = null;
      let bannerTimer = 0;
      let animState: SpiderAnimState = 'entrance';
      let appliedSkinId = initialSkin.id;
      let appliedAuraId = initialAura.id;
      let appliedWeaponId: string | null = initialWeapon.id;
      let appliedCarId: string = saveRef.current.equippedCarId || CAR_CATALOG[0].id;
      let appliedVehicleKind: 'car' | 'motorcycle' = 'car';
      let ghostTransformed = false;
      let weaponCooldown = 0;
      let activeCarRig: CarRig3D | null = null;
      let carSpawned = false;
      let inCar = false;
      const carPos = { x: 0, y: 0, z: 0 };
      let carYaw = 0;
      let carSpeed = 0;
      let carSteerAngle = 0;
      let appliedSeason = saveRef.current.settings.activeSeason;
      let appliedQualitySig = '';
      let fireworksCooldown = 2.5;
      let dayClock = 0.25; // start bright morning/midday
      let lastHudPush = 0;
      let fpsFrames = 0;
      let fpsWindowStart = performance.now();
      let measuredFps = 60;
      let lastRenderMs = performance.now();

      const setBanner = (msg: string, sec = 2.6) => {
        bannerText = msg;
        bannerTimer = sec;
      };

      let activeLevelWorld: BuiltLevelWorld3D | null = null;
      let portalTriggered = false;
      let portalWarpTimer = 0;

      const rebuildActiveBoss = () => {
        if (activeBossRig) {
          scene.remove(activeBossRig.root);
          activeBossRig = null;
        }
        const bDef = bossRef.current;
        if (modeRef.current === 'BOSS_ARENA' && bDef) {
          activeBossRig = buildBoss3D(bDef, textures.contactShadowMap);
          activeBossRig.root.position.set(0, 0.85, 118);
          scene.add(activeBossRig.root);
          bossHp = bDef.maxHp;
          bossMaxHp = bDef.maxHp;
          bossAttackTimer = bDef.attackInterval;
          bossTelegraphTimer = 0;
          bossRingExpandTimer = 0;
          bossDefeatedFlag = false;
          bossAttackRing.visible = false;
        }
      };

      const rebuildActivePvpOpponent = () => {
        if (activePvpRig) {
          scene.remove(activePvpRig.root);
          activePvpRig = null;
        }
        const opp = pvpOpponentRef.current;
        if (modeRef.current === 'PVP_ARENA' && opp) {
          const oppSkin = SKIN_BY_ID[opp.equippedSkinId] || SKIN_CATALOG[0];
          const oppAura = AURA_BY_ID[opp.equippedAuraId] || AURA_CATALOG[0];
          activePvpRig = buildSpiderCharacter3D(oppSkin, textures.contactShadowMap);
          activePvpRig.updateAura(oppAura);
          activePvpRig.root.position.set(0, 0.85, 110);
          activePvpRig.root.rotation.y = Math.PI;
          scene.add(activePvpRig.root);
          pvpOppMaxHp = opp.isMaskedCreator ? 320 : 180 + Math.min(200, (opp.level || 10) * 3);
          pvpOppHp = pvpOppMaxHp;
          pvpAttackCooldown = 1.4;
          pvpFightAnim = 0;
          pvpDefeatedFlag = false;
        }
      };

      const syncActiveWorld = () => {
        if (activeLevelWorld) {
          scene.remove(activeLevelWorld.worldGroup);
          activeLevelWorld.dispose();
          activeLevelWorld = null;
        }
        if (modeRef.current === 'LEVEL_MATCH' && levelRef.current) {
          world.worldGroup.visible = false;
          activeLevelWorld = buildAdventureLevel3D(levelRef.current, textures);
          scene.add(activeLevelWorld.worldGroup);
        } else {
          world.worldGroup.visible = true;
        }
      };

      const resetRunState = () => {
        syncActiveWorld();
        playerVel.x = 0;
        playerVel.y = 0;
        playerVel.z = 0;
        webFlightActive = false;
        webAttached = false;
        webCylinder.visible = false;
        webAnchorNode.visible = false;
        trapRing.visible = false;
        airLaunchTimer = 0;
        playerBank = 0;
        camBank = 0;
        flightBannerShown = false;
        inCar = false;
        carSpawned = false;
        carSpeed = 0;
        carSteerAngle = 0;
        weaponCooldown = 0;
        if (activeCarRig) activeCarRig.root.visible = false;
        for (let i = 0; i < weaponBolts.length; i++) {
          weaponBolts[i].active = false;
          weaponBolts[i].mesh.visible = false;
        }
        spider.root.visible = true;
        spider.root.scale.setScalar(1);
        spider.root.rotation.z = 0;
        hp = maxHp;
        orbsRun = 0;
        dronesRun = 0;
        matchFinished = false;
        portalTriggered = false;
        portalWarpTimer = 0;
        victoryTimer = 0;
        entranceTimer = 1.0;
        shieldTimer = 0;
        shadowTimer = 0;
        ultTimer = 0;
        shrinkTimer = 0;
        giantTimer = 0;
        regenAccum = 0;
        bombBlastTimer = 0;
        bombBlastSphere.visible = false;
        ghostTransformed = false;
        chainWhipTimer = 0;
        hellfireChainGroup.visible = false;
        mjolnirTimer = 0;
        mjolnirProjGroup.visible = false;
        thorBoltTimer = 0;
        thorLightningPillar.visible = false;
        capShieldTimer = 0;
        capShieldProjMesh.visible = false;
        heatVisionTimer = 0;
        supermanLaserL.visible = false;
        supermanLaserR.visible = false;
        mindLaserTimer = 0;
        visionMindLaserMesh.visible = false;
        hulkShatterTimer = 0;
        hulkShatterGroup.visible = false;
        pantherSlashTimer = 0;
        pantherSlashGroup.visible = false;
        clawSurgeTimer = 0;
        strangePortalTimer = 0;
        strangePortalGroup.visible = false;
        venomTendrilsTimer = 0;
        venomTendrilsGroup.visible = false;
        thanosSnapTimer = 0;
        thanosSnapDome.visible = false;
        invulnTimer = 0.8;

        // Restore city world collectibles & drones cleanly
        world.collectibles.forEach((c) => {
          c.collected = false;
          c.mesh.visible = true;
        });
        world.drones.forEach((dr) => {
          dr.alive = true;
          dr.hp = dr.maxHp;
          dr.koTimer = 0;
          dr.group.visible = true;
          dr.group.position.copy(dr.origin);
        });

        if (modeRef.current !== 'PVP_ARENA' && activePvpRig) {
          scene.remove(activePvpRig.root);
          activePvpRig = null;
        }

        if (modeRef.current === 'LEVEL_MATCH' && activeLevelWorld) {
          if (activeBossRig) {
            scene.remove(activeBossRig.root);
            activeBossRig = null;
          }
          const lvl = activeLevelWorld.levelDef;
          playerPos.x = lvl.startPos.x;
          playerPos.y = lvl.startPos.y;
          playerPos.z = lvl.startPos.z;
          camYaw = 0;
          camPitch = 0.28;
          playerYaw = 0;
          setBanner(`LEVEL ${lvl.id}: ${lvl.name.toUpperCase()} — REACH THE PORTAL!`, 3.4);
        } else if (modeRef.current === 'BOSS_ARENA') {
          playerPos.x = 0;
          playerPos.y = 0.85;
          playerPos.z = 92;
          camYaw = Math.PI; // look toward +Z boss at (0, 118)
          camPitch = 0.12;
          playerYaw = Math.PI;
          rebuildActiveBoss();
          setBanner(
            bossRef.current ? `BOSS ENCOUNTER: ${bossRef.current.name.toUpperCase()}` : 'BOSS ARENA',
            3.0
          );
        } else if (modeRef.current === 'PVP_ARENA') {
          if (activeBossRig) {
            scene.remove(activeBossRig.root);
            activeBossRig = null;
          }
          playerPos.x = 0;
          playerPos.y = 0.85;
          playerPos.z = 92;
          camYaw = Math.PI;
          camPitch = 0.2;
          playerYaw = Math.PI;
          rebuildActivePvpOpponent();
          const oppName = pvpOpponentRef.current?.isMaskedCreator
            ? 'ADMIN'
            : pvpOpponentRef.current?.name || 'RIVAL';
          setBanner(`1v1 PVP DUEL: VS ${oppName.toUpperCase()}!`, 3.2);
        } else {
          if (activeBossRig) {
            scene.remove(activeBossRig.root);
            activeBossRig = null;
          }
          playerPos.x = 0;
          playerPos.y = 0;
          playerPos.z = 12;
          camYaw = 0; // look down -Z central skyline
          camPitch = 0.28;
          playerYaw = 0;
          if (modeRef.current === 'CITY_MATCH') {
            setBanner('COLLECT 5 ORBS OR DEFEAT DRONES — SWING WITH 1-5 + LMB / F', 3.4);
          }
        }
        lastHudPush = 0;
        spider.root.position.set(playerPos.x, playerPos.y, playerPos.z);
        spider.root.rotation.y = playerYaw;
        const snapDist = 9.2;
        const snapHeight = 3.6;
        camera.position.set(
          playerPos.x + Math.sin(camYaw) * Math.cos(camPitch) * snapDist,
          Math.max(1.2, playerPos.y + 1.65 + Math.sin(camPitch) * snapDist + snapHeight * 0.45),
          playerPos.z + Math.cos(camYaw) * Math.cos(camPitch) * snapDist
        );
        camera.lookAt(playerPos.x, playerPos.y + 1.65, playerPos.z);
      };

      resetRunRef.current = resetRunState;
      resetRunState();

      // 8. Input Listeners (Keyboard + Mouse Drag + Wheel + Click Shoot)
      const keys = new Set<string>();
      let mouseDragging = false;
      let dragMoved = false;
      let lastPointerX = 0;
      let lastPointerY = 0;

      const findBestSignatureTarget = (maxRange = 95, fallbackDist = 18) => {
        let bestDist = maxRange;
        let found: { x: number; y: number; z: number } | null = null;
        if (modeRef.current === 'BOSS_ARENA' && activeBossRig && !bossDefeatedFlag) {
          const bx = activeBossRig.root.position.x;
          const by = activeBossRig.root.position.y + 2.3;
          const bz = activeBossRig.root.position.z;
          const d = Math.hypot(bx - playerPos.x, bz - playerPos.z);
          if (d < bestDist) {
            bestDist = d;
            found = { x: bx, y: by, z: bz };
          }
        }
        if (modeRef.current === 'PVP_ARENA' && activePvpRig && !pvpDefeatedFlag) {
          const px = activePvpRig.root.position.x;
          const py = activePvpRig.root.position.y + 1.3;
          const pz = activePvpRig.root.position.z;
          const d = Math.hypot(px - playerPos.x, pz - playerPos.z);
          if (d < bestDist) {
            bestDist = d;
            found = { x: px, y: py, z: pz };
          }
        }
        if (activeLevelWorld) {
          for (const en of activeLevelWorld.enemies) {
            if (!en.alive) continue;
            const ex = en.rig.group.position.x;
            const ey = en.rig.group.position.y + 1.25;
            const ez = en.rig.group.position.z;
            const d = Math.hypot(ex - playerPos.x, ez - playerPos.z);
            if (d < bestDist) {
              bestDist = d;
              found = { x: ex, y: ey, z: ez };
            }
          }
        }
        if (modeRef.current === 'CITY_MATCH') {
          for (const dr of world.drones) {
            if (!dr.alive) continue;
            const d = Math.hypot(dr.group.position.x - playerPos.x, dr.group.position.z - playerPos.z);
            if (d < bestDist) {
              bestDist = d;
              found = { x: dr.group.position.x, y: dr.group.position.y + 0.4, z: dr.group.position.z };
            }
          }
        }
        if (found) return { ...found, locked: true };
        return {
          x: playerPos.x - Math.sin(camYaw) * fallbackDist,
          y: playerPos.y + 1.5,
          z: playerPos.z - Math.cos(camYaw) * fallbackDist,
          locked: false,
        };
      };

      const applySignatureHitAt = (
        cx: number,
        cy: number,
        cz: number,
        radius: number,
        dmg: number,
        colorHex: string,
        bossOverrideDamage?: number
      ) => {
        if (modeRef.current === 'BOSS_ARENA' && activeBossRig && !bossDefeatedFlag && bossRef.current) {
          const bx = activeBossRig.root.position.x;
          const by = activeBossRig.root.position.y + 2.2;
          const bz = activeBossRig.root.position.z;
          if (Math.hypot(bx - cx, bz - cz) <= radius + 4.2) {
            const bDmg = bossOverrideDamage ?? dmg;
            bossHp = Math.max(0, bossHp - bDmg);
            spawnBurst(bx, by, bz, colorHex, 16);
            if (bossHp <= 0 && !bossDefeatedFlag) {
              bossDefeatedFlag = true;
              victoryTimer = 2.6;
              audio3d.playVictory();
              spawnBurst(bx, by + 1, bz, '#F5C451', 20);
              callbacksRef.current.onBossVictory(bossRef.current);
            }
          }
        }
        if (modeRef.current === 'PVP_ARENA' && activePvpRig && !pvpDefeatedFlag && pvpOpponentRef.current) {
          const px = activePvpRig.root.position.x;
          const py = activePvpRig.root.position.y + 1.3;
          const pz = activePvpRig.root.position.z;
          if (Math.hypot(px - cx, pz - cz) <= radius + 2.2) {
            pvpOppHp = Math.max(0, pvpOppHp - dmg);
            spawnBurst(px, py, pz, colorHex, 12);
            if (pvpOppHp <= 0 && !pvpDefeatedFlag) {
              pvpDefeatedFlag = true;
              matchFinished = true;
              victoryTimer = 2.6;
              audio3d.playVictory();
              callbacksRef.current.onPvpVictory(pvpOpponentRef.current);
            }
          }
        }
        if (activeLevelWorld) {
          for (const en of activeLevelWorld.enemies) {
            if (!en.alive) continue;
            if (Math.hypot(en.rig.group.position.x - cx, en.rig.group.position.z - cz) <= radius + 1.6 && Math.abs(en.rig.group.position.y - cy) < radius + 4) {
              en.hp -= dmg;
              if (en.hp <= 0) {
                en.alive = false;
                en.rig.group.visible = false;
                en.koTimer = 18;
                dronesRun += 1;
                audio3d.playPickup();
              }
            }
          }
        }
        if (modeRef.current === 'CITY_MATCH') {
          for (const dr of world.drones) {
            if (!dr.alive) continue;
            if (Math.hypot(dr.group.position.x - cx, dr.group.position.z - cz) <= radius + 1.8) {
              dr.hp -= dmg;
              if (dr.hp <= 0) {
                dr.alive = false;
                dr.group.visible = false;
                dr.koTimer = 14;
                dronesRun += 1;
                audio3d.playPickup();
              }
            }
          }
        }
      };

      const fireWeb = (overrideDir?: WebDirection) => {
        if (modeRef.current === 'MENU_IDLE' || pausedRef.current || matchFinished) return;
        const hpProf = getActiveHeroPower();
        if (!hpProf.canShootWeb) {
          // Strict Web Gating: non-spider heroes execute their bespoke hero attack instead of shooting webs
          performFight();
          return;
        }
        const chosenDir = overrideDir || dirRef.current;
        const webDef = WEB_BY_ID[saveRef.current.equippedWebId] || Object.values(WEB_BY_ID)[0];
        const miles = isMilesActive();
        const fastSwingLvl = saveRef.current.skillLevels.fast_swing || 0;
        const vec = computeFiveDirectionVector(chosenDir, camYaw, camPitch);
        const speed = 132 * webDef.speedMultiplier * (1 + fastSwingLvl * 0.08);

        // Support fluid mid-air web-to-web chaining without losing flight/swing momentum
        if (webAttached) {
          webAttached = false;
          webAnchorNode.visible = false;
          playerVel.y = Math.max(playerVel.y, 5.2);
          airLaunchTimer = Math.max(airLaunchTimer, 1.4);
        }

        webStartOrigin.set(playerPos.x, playerPos.y + 1.5, playerPos.z);
        webAimDir.set(vec.x, vec.y, vec.z).normalize();
        webProjPos.copy(webStartOrigin);
        webProjVel.copy(webAimDir).multiplyScalar(speed);
        webFlightActive = true;
        webFlightTimer = 0.88;
        skillAnimTimer = 0.22;
        if (miles && webDef.id === 'web_classic') {
          webMat.color.set('#FF2E4D');
          (webAnchorNode.material as THREE.MeshBasicMaterial).color.set('#A855F7');
          spawnBurst(playerPos.x, playerPos.y + 1.4, playerPos.z, '#FF2E4D', 7);
        } else {
          webMat.color.set(webDef.color);
          (webAnchorNode.material as THREE.MeshBasicMaterial).color.set(webDef.glowColor);
        }
        audio3d.playWebShoot(webDef.soundPitch);
        callbacksRef.current.onShootWebStat();
      };

      const releaseWeb = () => {
        if (webAttached || webFlightActive) {
          const wasAttached = webAttached;
          webAttached = false;
          webFlightActive = false;
          webCylinder.visible = false;
          webAnchorNode.visible = false;
          if (wasAttached) {
            const swingLvl = saveRef.current.skillLevels.fast_swing || 0;
            const boosted = computeWebReleaseBoost(playerVel, camYaw, 1 + swingLvl * 0.1);
            playerVel.x = boosted.x;
            playerVel.y = boosted.y;
            playerVel.z = boosted.z;
            airLaunchTimer = 2.6;
            const webDef = WEB_BY_ID[saveRef.current.equippedWebId];
            spawnBurst(
              playerPos.x,
              playerPos.y + 1.2,
              playerPos.z,
              isMilesActive() ? '#A855F7' : webDef?.particleColor || '#38BDF8',
              11
            );
            if (!flightBannerShown && getActiveHeroPower().canShootWeb) {
              flightBannerShown = true;
              setBanner('SPIDER FLIGHT ACTIVE — HOLD SPACE TO GLIDE & SHOOT NEXT WEB!', 2.6);
            }
          }
        }
      };

      const triggerBombExplosion = (
        cx: number,
        cy: number,
        cz: number,
        radius: number,
        colorHex: string,
        splashDmg: number
      ) => {
        bombBlastMat.color.set(colorHex);
        bombBlastSphere.position.set(cx, cy, cz);
        bombBlastSphere.scale.setScalar(0.9);
        bombBlastSphere.visible = true;
        bombBlastRadiusTarget = Math.max(4, radius);
        bombBlastTimer = 0.42;
        triggerVenomShockwave(cx, Math.max(0.2, cy - 0.5), cz, colorHex);
        spawnBurst(cx, cy, cz, colorHex, 15);
        audio3d.playStrike();

        const splash = Math.max(15, Math.round(splashDmg));
        if (modeRef.current === 'BOSS_ARENA' && activeBossRig && !bossDefeatedFlag && bossRef.current) {
          const bx = activeBossRig.root.position.x;
          const by = activeBossRig.root.position.y + 2.2;
          const bz = activeBossRig.root.position.z;
          if (Math.hypot(bx - cx, by - cy, bz - cz) <= radius + 3.2) {
            bossHp = Math.max(0, bossHp - splash);
            if (bossHp <= 0 && !bossDefeatedFlag) {
              bossDefeatedFlag = true;
              victoryTimer = 2.6;
              audio3d.playVictory();
              spawnBurst(bx, by + 1, bz, '#F5C451', 20);
              callbacksRef.current.onBossVictory(bossRef.current);
            }
          }
        }
        if (modeRef.current === 'PVP_ARENA' && activePvpRig && !pvpDefeatedFlag && pvpOpponentRef.current) {
          const px = activePvpRig.root.position.x;
          const py = activePvpRig.root.position.y + 1.3;
          const pz = activePvpRig.root.position.z;
          if (Math.hypot(px - cx, py - cy, pz - cz) <= radius + 1.5) {
            pvpOppHp = Math.max(0, pvpOppHp - splash);
            if (pvpOppHp <= 0 && !pvpDefeatedFlag) {
              pvpDefeatedFlag = true;
              matchFinished = true;
              victoryTimer = 2.6;
              audio3d.playVictory();
              callbacksRef.current.onPvpVictory(pvpOpponentRef.current);
            }
          }
        }
        if (activeLevelWorld) {
          for (const en of activeLevelWorld.enemies) {
            if (!en.alive) continue;
            const d = Math.hypot(en.rig.group.position.x - cx, en.rig.group.position.z - cz);
            if (d <= radius + 1.2 && Math.abs(en.rig.group.position.y - cy) < radius) {
              en.hp -= splash;
              if (en.hp <= 0) {
                en.alive = false;
                en.rig.group.visible = false;
                en.koTimer = 18;
                dronesRun += 1;
                audio3d.playPickup();
              }
            }
          }
        }
        if (modeRef.current === 'CITY_MATCH') {
          for (const dr of world.drones) {
            if (!dr.alive) continue;
            const d = Math.hypot(dr.group.position.x - cx, dr.group.position.y - cy, dr.group.position.z - cz);
            if (d <= radius + 1.4) {
              dr.hp -= splash;
              if (dr.hp <= 0) {
                dr.alive = false;
                dr.group.visible = false;
                dr.koTimer = 14;
                dronesRun += 1;
                audio3d.playPickup();
              }
            }
          }
        }
      };

      const launchHeroProjectile = (
        dmg: number,
        projSpeed: number,
        colorHex: string,
        splashRadius: number,
        isExplosive: boolean,
        rangeOverride?: number,
        bossOverrideDamage?: number
      ) => {
        const slot = weaponBolts.find((b) => !b.active);
        if (!slot) return false;
        let aimX = -Math.sin(camYaw);
        let aimY = -Math.sin(camPitch) * 0.4;
        let aimZ = -Math.cos(camYaw);
        const originX = playerPos.x;
        const originY = playerPos.y + 1.45;
        const originZ = playerPos.z;
        const searchRange = rangeOverride || (modeRef.current === 'BOSS_ARENA' ? 98 : 68);
        let bestDist = searchRange;
        let lockPos: { x: number; y: number; z: number } | null = null;

        if (modeRef.current === 'BOSS_ARENA' && activeBossRig && !bossDefeatedFlag) {
          const bx = activeBossRig.root.position.x;
          const by = activeBossRig.root.position.y + 2.3;
          const bz = activeBossRig.root.position.z;
          const d = Math.hypot(bx - originX, by - originY, bz - originZ);
          if (d < bestDist) {
            bestDist = d;
            lockPos = { x: bx, y: by, z: bz };
          }
        }
        if (modeRef.current === 'PVP_ARENA' && activePvpRig && !pvpDefeatedFlag) {
          const px = activePvpRig.root.position.x;
          const py = activePvpRig.root.position.y + 1.3;
          const pz = activePvpRig.root.position.z;
          const d = Math.hypot(px - originX, py - originY, pz - originZ);
          if (d < bestDist) {
            bestDist = d;
            lockPos = { x: px, y: py, z: pz };
          }
        }
        if (activeLevelWorld) {
          for (const en of activeLevelWorld.enemies) {
            if (!en.alive) continue;
            const ex = en.rig.group.position.x;
            const ey = en.rig.group.position.y + 1.2;
            const ez = en.rig.group.position.z;
            const d = Math.hypot(ex - originX, ey - originY, ez - originZ);
            if (d < bestDist) {
              bestDist = d;
              lockPos = { x: ex, y: ey, z: ez };
            }
          }
        }
        if (modeRef.current === 'CITY_MATCH') {
          for (const dr of world.drones) {
            if (!dr.alive) continue;
            const dx = dr.group.position.x;
            const dy = dr.group.position.y;
            const dz = dr.group.position.z;
            const d = Math.hypot(dx - originX, dy - originY, dz - originZ);
            if (d < bestDist) {
              bestDist = d;
              lockPos = { x: dx, y: dy, z: dz };
            }
          }
        }

        if (lockPos) {
          const lx = lockPos.x - originX;
          const ly = lockPos.y - originY;
          const lz = lockPos.z - originZ;
          const lLen = Math.hypot(lx, ly, lz) || 1;
          aimX = lx / lLen;
          aimY = ly / lLen;
          aimZ = lz / lLen;
        } else {
          const aLen = Math.hypot(aimX, aimY, aimZ) || 1;
          aimX /= aLen;
          aimY /= aLen;
          aimZ /= aLen;
        }

        slot.active = true;
        slot.pos.set(originX + aimX * 0.9, originY + aimY * 0.9, originZ + aimZ * 0.9);
        slot.vel.set(aimX * projSpeed, aimY * projSpeed, aimZ * projSpeed);
        slot.life = searchRange / Math.max(12, projSpeed);
        slot.dmg = bossOverrideDamage && modeRef.current === 'BOSS_ARENA' ? bossOverrideDamage : dmg;
        slot.color = colorHex;
        slot.splashRadius = splashRadius;
        slot.isExplosive = isExplosive;
        slot.mat.color.set(colorHex);
        slot.mesh.position.copy(slot.pos);
        if (isExplosive) {
          slot.mesh.scale.set(1.75, 1.75, 1.75);
        } else {
          slot.mesh.scale.set(1, 1, 2.8);
          slot.mesh.lookAt(slot.pos.x + aimX, slot.pos.y + aimY, slot.pos.z + aimZ);
        }
        slot.mesh.visible = true;
        playerYaw = Math.atan2(-aimX, -aimZ);
        spawnBurst(slot.pos.x, slot.pos.y, slot.pos.z, colorHex, 6);
        return true;
      };

      const performJump = () => {
        if (modeRef.current === 'MENU_IDLE' || pausedRef.current || matchFinished) return;
        const miles = isMilesActive();
        const hpProf = getActiveHeroPower();
        const jumpScale = hpProf.jumpBoostMult;
        if (webAttached) {
          releaseWeb();
          playerVel.y = Math.max(playerVel.y, (miles ? 15.2 : 13.8) * jumpScale);
          jumpsUsed = 1;
          airLaunchTimer = 2.6;
          if (miles || hpProf.freeFlight) {
            triggerVenomShockwave(playerPos.x, playerPos.y, playerPos.z, hpProf.trailColor2);
            spawnBurst(playerPos.x, playerPos.y + 0.5, playerPos.z, hpProf.trailColor1, 12);
          }
          audio3d.playJump(false);
          return;
        }
        const superJumpLvl = saveRef.current.skillLevels.super_jump || 0;
        const dblJumpLvl = saveRef.current.skillLevels.double_jump || 1;
        if (grounded || touchingWall) {
          playerVel.y = (13.2 + superJumpLvl * 1.3 + (miles ? 1.8 : 0)) * jumpScale;
          grounded = false;
          jumpsUsed = 1;
          if (miles || hpProf.freeFlight || hpProf.runSpeedMult >= 1.5) {
            triggerVenomShockwave(playerPos.x, playerPos.y, playerPos.z, hpProf.trailColor1);
            spawnBurst(playerPos.x, playerPos.y + 0.35, playerPos.z, hpProf.trailColor2, 10);
          }
          audio3d.playJump(false);
        } else if (jumpsUsed < 2 || hpProf.freeFlight) {
          playerVel.y = (12.6 + dblJumpLvl * 1.25 + (miles ? 2.6 : 0)) * jumpScale;
          jumpsUsed = hpProf.freeFlight ? 1 : 2;
          airLaunchTimer = Math.max(airLaunchTimer, hpProf.freeFlight ? 2.8 : 1.6);
          audio3d.playJump(true);
          if (miles) {
            triggerVenomShockwave(playerPos.x, playerPos.y, playerPos.z, '#A855F7');
            spawnBurst(playerPos.x, playerPos.y + 0.4, playerPos.z, '#FF2E4D', 14);
            setBanner('VENOM JUMP SHOCKWAVE!', 1.3);
            for (const dr of world.drones) {
              if (!dr.alive || modeRef.current === 'LEVEL_MATCH') continue;
              if (Math.hypot(dr.group.position.x - playerPos.x, dr.group.position.z - playerPos.z) < 7.5) {
                dr.hp -= 55;
                if (dr.hp <= 0) {
                  dr.alive = false;
                  dr.group.visible = false;
                  dr.koTimer = 14;
                  dronesRun += 1;
                }
              }
            }
          } else if (hpProf.freeFlight) {
            spawnBurst(playerPos.x, playerPos.y + 0.25, playerPos.z, hpProf.trailColor1, 9);
            setBanner(`${hpProf.archetypeLabel} — THRUSTERS ENGAGED!`, 1.4);
          } else {
            spawnBurst(playerPos.x, playerPos.y + 0.4, playerPos.z, hpProf.trailColor1, 7);
          }
        }
      };

      const toggleHeroTransform = () => {
        if (modeRef.current === 'MENU_IDLE' || pausedRef.current || matchFinished) return;
        const sk = SKIN_BY_ID[saveRef.current.equippedSkinId];
        if (!isGhostRiderSkin(saveRef.current.equippedSkinId, sk?.variant)) {
          const hpProf = getActiveHeroPower();
          setBanner(`${hpProf.archetypeLabel} ACTIVE`, 1.4);
          return;
        }
        ghostTransformed = !ghostTransformed;
        skillAnimTimer = 0.65;
        if (ghostTransformed) {
          triggerVenomShockwave(playerPos.x, playerPos.y + 0.3, playerPos.z, '#F97316');
          spawnBurst(playerPos.x, playerPos.y + 1.4, playerPos.z, '#F97316', 18);
          audio3d.playLevelUp();
          setBanner('MUTATION COMPLETE — GHOST RIDER UNLEASHED! (FLAMING CHAIN -75% BOSS HP)', 3.0);
        } else {
          spawnBurst(playerPos.x, playerPos.y + 1.2, playerPos.z, '#94A3B8', 8);
          audio3d.playClick();
          setBanner('REVERTED TO JOHNNY BLAZE (HUMAN FORM)', 2.0);
        }
      };

      const executeBespokeSpecialQ = () => {
        const curSave = saveRef.current;
        const hpProf = getActiveHeroPower();
        const curSk = SKIN_BY_ID[curSave.equippedSkinId];
        const ghostActive = isGhostRiderSkin(curSave.equippedSkinId, curSk?.variant);
        const wId = curSave.equippedWeaponId || WEAPON_CATALOG[0].id;
        const weaponDef = WEAPON_BY_ID[wId] || WEAPON_CATALOG[0];
        const wLvl = curSave.weaponLevels?.[weaponDef.id] || 1;
        const ultMult = ultTimer > 0 ? 1.55 : 1.0;
        const dmg = Math.round(
          computeWeaponDamage(weaponDef.baseDamage, wLvl, curSave.level) *
            ultMult *
            hpProf.bombDamageMult
        );

        const sig = hpProf.signatureKind;
        const target = findBestSignatureTarget(96, 26);
        playerYaw = Math.atan2(-(target.x - playerPos.x), -(target.z - playerPos.z));

        if (sig === 'cap_shield_combat') {
          if (capShieldTimer > 0) return false;
          capShieldStartPos.set(playerPos.x, playerPos.y + 1.45, playerPos.z);
          capShieldTargetPos.set(target.x, target.y, target.z);
          capShieldTimer = 0.72;
          capShieldHitDone = false;
          weaponCooldown = 0.75;
          fightTimer = 0.42;
          audio3d.playWebShoot(1.2);
          setBanner('VIBRANIUM SHIELD THROW! (-50% BOSS HP)', 1.8);
          return true;
        }

        if (sig === 'thor_mjolnir') {
          if (mjolnirTimer > 0) return false;
          mjolnirStartPos.set(playerPos.x, playerPos.y + 1.45, playerPos.z);
          mjolnirTargetPos.set(target.x, target.y, target.z);
          mjolnirTimer = 0.76;
          mjolnirHitDone = false;
          weaponCooldown = 0.8;
          fightTimer = 0.45;
          audio3d.playStrike();
          setBanner('MJOLNIR THROW & SKY LIGHTNING!', 1.7);
          return true;
        }

        if (sig === 'superman_heat_vision') {
          beamTargetPos.set(target.x, target.y, target.z);
          heatVisionTimer = 0.44;
          weaponCooldown = 0.48;
          fightTimer = 0.35;
          audio3d.playWebShoot(1.65);
          applySignatureHitAt(target.x, target.y, target.z, 7.5, Math.round(dmg * 1.45), '#EF4444');
          setBanner('SOLAR HEAT VISION EYE LASER!', 1.3);
          return true;
        }

        if (sig === 'vision_mind_laser') {
          beamTargetPos.set(target.x, target.y, target.z);
          mindLaserTimer = 0.44;
          weaponCooldown = 0.48;
          fightTimer = 0.35;
          audio3d.playWebShoot(1.52);
          applySignatureHitAt(target.x, target.y, target.z, 7.5, Math.round(dmg * 1.45), '#FACC15');
          setBanner('MIND STONE FOREHEAD BEAM!', 1.3);
          return true;
        }

        if (sig === 'hulk_shatter') {
          const curGround = activeLevelWorld ? activeLevelWorld.groundYAt : world.groundYAt;
          hulkShatterGroup.position.set(playerPos.x, curGround(playerPos.x, playerPos.z), playerPos.z);
          hulkShatterTimer = 0.65;
          weaponCooldown = 0.7;
          fightTimer = 0.48;
          audio3d.playStrike();
          triggerVenomShockwave(playerPos.x, playerPos.y + 0.3, playerPos.z, '#22C55E');
          applySignatureHitAt(playerPos.x, playerPos.y, playerPos.z, 16, Math.round(dmg * 1.5), '#22C55E');
          setBanner('HULK SMASH — EARTH SHATTERED!', 1.5);
          return true;
        }

        if (sig === 'panther_claws') {
          pantherSlashGroup.position.set(target.x, target.y, target.z);
          pantherSlashTimer = 0.48;
          clawSurgeTimer = 0.85;
          weaponCooldown = 0.55;
          fightTimer = 0.42;
          audio3d.playStrike();
          const bpBossDmg = computePantherClawsBossDamage(bossMaxHp, Math.round(dmg * 1.3));
          applySignatureHitAt(target.x, target.y, target.z, 8.5, Math.round(dmg * 1.35), '#A855F7', bpBossDmg);
          setBanner('VIBRANIUM CLAWS FRENZY (-35% BOSS HP)!', 1.6);
          return true;
        }

        if (sig === 'strange_portal_slice') {
          strangePortalGroup.position.set(target.x, target.y + 0.4, target.z);
          strangePortalGroup.lookAt(playerPos.x, playerPos.y + 1.4, playerPos.z);
          strangePortalTimer = 0.68;
          weaponCooldown = 0.65;
          fightTimer = 0.42;
          audio3d.playSkill(true);
          applySignatureHitAt(target.x, target.y, target.z, 11, Math.round(dmg * 1.55), '#F59E0B');
          setBanner('ELDRITCH PORTAL CLEAVE — TARGET SPLIT!', 1.6);
          return true;
        }

        if (sig === 'venom_tendrils') {
          const curGround = activeLevelWorld ? activeLevelWorld.groundYAt : world.groundYAt;
          venomTendrilsGroup.position.set(target.x, curGround(target.x, target.z), target.z);
          venomTendrilsTimer = 0.62;
          weaponCooldown = 0.55;
          fightTimer = 0.42;
          audio3d.playStrike();
          applySignatureHitAt(target.x, target.y, target.z, 11.5, Math.round(dmg * 1.4), '#9333EA');
          setBanner('SYMBIOTE GROUND SPIKES ERUPTED!', 1.4);
          return true;
        }

        if (sig === 'widow_pistols') {
          const widowBossDmg = computeBlackWidowPistolBossDamage(bossMaxHp, dmg);
          const launchedL = launchHeroProjectile(
            dmg,
            105,
            '#FACC15',
            0,
            false,
            95,
            widowBossDmg
          );
          launchHeroProjectile(Math.round(dmg * 0.5), 105, '#FB923C', 0, false, 95, 0);
          if (launchedL) {
            weaponCooldown = 0.36;
            fightTimer = 0.3;
            audio3d.playWebShoot(1.7);
            setBanner('DUAL WIDOW PISTOLS! (-25% BOSS HP)', 1.5);
          }
          return launchedL;
        }

        if (sig === 'ghost_rider_chain' && ghostActive && ghostTransformed) {
          performFight();
          weaponCooldown = 0.45;
          return true;
        }

        if (sig === 'thanos_gauntlet') {
          const launched = launchHeroProjectile(Math.round(dmg * 1.4), 68, '#A855F7', 9.5, true, 95);
          if (launched) {
            weaponCooldown = 0.55;
            fightTimer = 0.36;
            audio3d.playLevelUp();
            setBanner('INFINITY GAUNTLET COSMIC BLAST!', 1.4);
          }
          return launched;
        }

        return false;
      };

      const performFight = () => {
        if (modeRef.current === 'MENU_IDLE' || pausedRef.current || matchFinished) return;
        if (strikeCooldown > 0) return;
        const miles = isMilesActive();
        const curSk = SKIN_BY_ID[saveRef.current.equippedSkinId];
        const ghostActive = isGhostRiderSkin(saveRef.current.equippedSkinId, curSk?.variant);
        const hpProf = getActiveHeroPower();
        const strikeLvl = saveRef.current.skillLevels.spider_strike || 0;
        const ultMult = (ultTimer > 0 ? 1.8 : 1.0) * (giantTimer > 0 ? 1.55 : 1.0);
        const skinPower = 1 + ((curSk?.powerBonus || 0) / 100);
        const dmg = Math.round(
          (48 + strikeLvl * 16) * ultMult * skinPower * hpProf.bombDamageMult * (miles ? 1.2 : 1.0)
        );
        strikeCooldown = hpProf.runSpeedMult >= 1.8 ? 0.28 : 0.4;
        fightTimer = 0.36;
        audio3d.playStrike();
        const strikeX = playerPos.x - Math.sin(playerYaw) * 1.4;
        const strikeZ = playerPos.z - Math.cos(playerYaw) * 1.4;
        triggerVenomShockwave(strikeX, playerPos.y + 0.6, strikeZ, ghostActive && ghostTransformed ? '#F97316' : hpProf.bombColor);
        spawnBurst(strikeX, playerPos.y + 1.2, strikeZ, ghostActive && ghostTransformed ? '#F97316' : hpProf.trailColor1, 11);

        // Bespoke Primary Hero Signature Visuals on G/RMB
        const sig = hpProf.signatureKind;
        const lockedTarget = findBestSignatureTarget(92, 16);
        if (sig === 'hulk_shatter') {
          const curGround = activeLevelWorld ? activeLevelWorld.groundYAt : world.groundYAt;
          hulkShatterGroup.position.set(playerPos.x, curGround(playerPos.x, playerPos.z), playerPos.z);
          hulkShatterTimer = 0.6;
        } else if (sig === 'thor_mjolnir') {
          thorLightningPillar.position.set(lockedTarget.x, lockedTarget.y + 16, lockedTarget.z);
          thorBoltTimer = 0.36;
        } else if (sig === 'panther_claws') {
          clawSurgeTimer = 0.72;
          pantherSlashGroup.position.set(lockedTarget.x, lockedTarget.y, lockedTarget.z);
          pantherSlashTimer = 0.4;
        } else if (sig === 'strange_portal_slice') {
          strangePortalGroup.position.set(lockedTarget.x, lockedTarget.y + 0.35, lockedTarget.z);
          strangePortalGroup.lookAt(playerPos.x, playerPos.y + 1.4, playerPos.z);
          strangePortalTimer = 0.52;
        } else if (sig === 'superman_heat_vision') {
          beamTargetPos.set(lockedTarget.x, lockedTarget.y, lockedTarget.z);
          heatVisionTimer = 0.36;
        } else if (sig === 'vision_mind_laser') {
          beamTargetPos.set(lockedTarget.x, lockedTarget.y, lockedTarget.z);
          mindLaserTimer = 0.36;
        } else if (sig === 'venom_tendrils') {
          const curGround = activeLevelWorld ? activeLevelWorld.groundYAt : world.groundYAt;
          venomTendrilsGroup.position.set(lockedTarget.x, curGround(lockedTarget.x, lockedTarget.z), lockedTarget.z);
          venomTendrilsTimer = 0.52;
        } else if (sig === 'widow_pistols') {
          const widowBossDmg = computeBlackWidowPistolBossDamage(bossMaxHp, dmg);
          launchHeroProjectile(dmg, 105, '#FACC15', 0, false, 95, widowBossDmg);
        }

        // Ghost Rider Flaming Hellfire Chain Lash Visual
        if (ghostActive && ghostTransformed) {
          chainStartPos.set(playerPos.x, playerPos.y + 1.35, playerPos.z);
          if (lockedTarget.locked) {
            chainEndPos.set(lockedTarget.x, lockedTarget.y, lockedTarget.z);
          } else {
            chainEndPos.set(
              playerPos.x - Math.sin(playerYaw) * 14,
              playerPos.y + 1.4,
              playerPos.z - Math.cos(playerYaw) * 14
            );
          }
          chainWhipTimer = 0.48;
          spawnBurst(chainEndPos.x, chainEndPos.y, chainEndPos.z, '#F97316', 14);
        }

        // Signature Hero Projectile / Explosive Bomb when configured (e.g. Iron Man repulsors/missiles, Scarlet Witch, Star-Lord)
        if (hpProf.projectileKind !== 'none' && sig !== 'widow_pistols') {
          const speed = hpProf.hasExplosiveBomb ? 46 : 74;
          launchHeroProjectile(
            dmg,
            speed,
            hpProf.bombColor,
            hpProf.hasExplosiveBomb ? hpProf.bombSplashRadius : 0,
            hpProf.hasExplosiveBomb
          );
          if (hpProf.hasExplosiveBomb) {
            setBanner(`${hpProf.primaryLabel} LAUNCHED!`, 1.0);
          }
        }

        // Melee / Signature Area Strike hits nearby drones, enemies, boss & PvP rivals cleanly
        const hitRadius =
          (miles || giantTimer > 0 ? 8.5 : 6.8) +
          (sig === 'hulk_shatter' ? 8.5 : 0) +
          (sig === 'panther_claws' || sig === 'strange_portal_slice' || sig === 'venom_tendrils' || sig === 'thor_mjolnir' ? 3.5 : 0) +
          (ghostActive && ghostTransformed ? 9.5 : 0);
        const reachCenterX =
          sig === 'thor_mjolnir' || sig === 'strange_portal_slice' || sig === 'superman_heat_vision' || sig === 'vision_mind_laser'
            ? lockedTarget.x
            : playerPos.x;
        const reachCenterZ =
          sig === 'thor_mjolnir' || sig === 'strange_portal_slice' || sig === 'superman_heat_vision' || sig === 'vision_mind_laser'
            ? lockedTarget.z
            : playerPos.z;

        for (const dr of world.drones) {
          if (!dr.alive || modeRef.current === 'LEVEL_MATCH') continue;
          const dist = Math.hypot(dr.group.position.x - reachCenterX, dr.group.position.z - reachCenterZ);
          if (dist < hitRadius && Math.abs(dr.group.position.y - playerPos.y) < 10) {
            dr.hp -= dmg;
            if (dr.hp <= 0) {
              dr.alive = false;
              dr.group.visible = false;
              dr.koTimer = 14;
              dronesRun += 1;
              audio3d.playPickup();
              spawnBurst(dr.group.position.x, dr.group.position.y, dr.group.position.z, '#FBBF24', 12);
              setBanner(`${hpProf.primaryLabel} KO! (${orbsRun + dronesRun}/${matchTarget})`, 1.6);
            }
          }
        }

        if (activeLevelWorld) {
          for (const en of activeLevelWorld.enemies) {
            if (!en.alive) continue;
            const dist = Math.hypot(en.rig.group.position.x - reachCenterX, en.rig.group.position.z - reachCenterZ);
            if (dist < hitRadius + 0.6 && Math.abs(en.rig.group.position.y - playerPos.y) < 8) {
              en.hp -= dmg;
              spawnBurst(
                en.rig.group.position.x,
                en.rig.group.position.y + 1.1,
                en.rig.group.position.z,
                hpProf.bombColor,
                9
              );
              if (en.hp <= 0) {
                en.alive = false;
                en.rig.group.visible = false;
                en.koTimer = 18;
                dronesRun += 1;
                audio3d.playPickup();
                spawnBurst(en.rig.group.position.x, en.rig.group.position.y + 1.2, en.rig.group.position.z, '#FBBF24', 14);
                setBanner(`${hpProf.primaryLabel} K.O.! (+${dronesRun} KO)`, 1.5);
              }
            }
          }
        }

        if (modeRef.current === 'BOSS_ARENA' && activeBossRig && !bossDefeatedFlag) {
          const dist = Math.hypot(
            activeBossRig.root.position.x - reachCenterX,
            activeBossRig.root.position.z - reachCenterZ
          );
          const bossReach = ghostActive && ghostTransformed ? 95 : hitRadius + 3.0;
          if (dist < bossReach && sig !== 'widow_pistols') {
            const bossDmg = ghostActive
              ? computeGhostRiderChainBossDamage(bossMaxHp, ghostTransformed, dmg)
              : sig === 'panther_claws'
                ? computePantherClawsBossDamage(bossMaxHp, dmg)
                : dmg;
            bossHp = Math.max(0, bossHp - bossDmg);
            spawnBurst(
              activeBossRig.root.position.x,
              activeBossRig.root.position.y + 2.2,
              activeBossRig.root.position.z,
              ghostActive && ghostTransformed ? '#F97316' : hpProf.bombColor,
              16
            );
            if (ghostActive && ghostTransformed) {
              setBanner(`HELLFIRE CHAIN STRIKE! -75% BOSS HP (-${bossDmg} HP)`, 2.2);
            } else if (ghostActive && !ghostTransformed) {
              setBanner('PRESS K TO MUTATE INTO GHOST RIDER FOR 75% CHAIN!', 2.0);
            } else if (sig === 'panther_claws') {
              setBanner(`PANTHER CLAWS SHRED! -35% BOSS HP (-${bossDmg} HP)`, 1.8);
            }
            if (bossHp <= 0 && !bossDefeatedFlag && bossRef.current) {
              bossDefeatedFlag = true;
              victoryTimer = 2.6;
              audio3d.playVictory();
              spawnBurst(
                activeBossRig.root.position.x,
                activeBossRig.root.position.y + 3,
                activeBossRig.root.position.z,
                '#F5C451',
                18
              );
              callbacksRef.current.onBossVictory(bossRef.current);
            }
          }
        }

        if (modeRef.current === 'PVP_ARENA' && activePvpRig && !pvpDefeatedFlag && pvpOpponentRef.current) {
          const dist = Math.hypot(
            activePvpRig.root.position.x - reachCenterX,
            activePvpRig.root.position.z - reachCenterZ
          );
          if (dist < hitRadius + 1.5) {
            pvpOppHp = Math.max(0, pvpOppHp - dmg);
            spawnBurst(
              activePvpRig.root.position.x,
              activePvpRig.root.position.y + 1.5,
              activePvpRig.root.position.z,
              hpProf.bombColor,
              12
            );
            if (pvpOppHp <= 0 && !pvpDefeatedFlag) {
              pvpDefeatedFlag = true;
              matchFinished = true;
              victoryTimer = 2.6;
              audio3d.playVictory();
              callbacksRef.current.onPvpVictory(pvpOpponentRef.current);
            }
          }
        }
      };

      const performSkill = (kind: 'dash' | 'shield' | 'shadow' | 'trap' | 'ult') => {
        if (modeRef.current === 'MENU_IDLE' || pausedRef.current || matchFinished) return;
        const hpProf = getActiveHeroPower();
        const lvls = saveRef.current.skillLevels;
        if (kind === 'dash') {
          return;
        } else if (kind === 'shield' && shieldCooldown <= 0) {
          shieldTimer = 4.8 + (lvls.web_shield || 0) * 0.8 + (hpProf.passiveDamageReduction >= 0.35 ? 1.5 : 0);
          shieldCooldown = 10;
          skillAnimTimer = 0.35;
          hp = Math.min(maxHp, hp + hpProf.defenseArmorHeal);
          audio3d.playSkill(true);
          spawnBurst(playerPos.x, playerPos.y + 1.2, playerPos.z, hpProf.shieldColor, 12);
          setBanner(`${hpProf.defenseLabel} ACTIVE (+${hpProf.defenseArmorHeal} HP)!`, 1.7);
          callbacksRef.current.onUseSkillStat();
        } else if (kind === 'shadow' && shadowCooldown <= 0) {
          if (hpProf.shrinkable) {
            shrinkTimer = shrinkTimer > 0 ? 0 : 8.5;
            giantTimer = 0;
            shadowCooldown = 5;
            dodgeTimer = 0.45;
            audio3d.playSkill(false);
            spawnBurst(playerPos.x, playerPos.y + 0.8, playerPos.z, hpProf.trailColor1, 14);
            setBanner(
              shrinkTimer > 0 ? 'PYM SHRINK ENGAGED (0.48x TINY SPEED)!' : 'RETURNED TO NORMAL SIZE!',
              1.9
            );
          } else {
            shadowTimer = 5.0 + (lvls.shadow_mode || 0) * 0.8;
            dodgeTimer = 0.45;
            shadowCooldown = 11;
            audio3d.playSkill(false);
            spawnBurst(playerPos.x, playerPos.y + 1, playerPos.z, hpProf.trailColor2, 11);
            setBanner(`${hpProf.utilityLabel} ENGAGED!`, 1.8);
          }
          callbacksRef.current.onUseSkillStat();
        } else if (kind === 'trap' && trapCooldown <= 0) {
          trapTimer = 5.0;
          trapCooldown = 8;
          trapRing.position.set(playerPos.x, playerPos.y + 0.15, playerPos.z);
          trapRing.visible = true;
          skillAnimTimer = 0.35;
          audio3d.playWebAttach(0.8);
          setBanner('ENERGY SNARE DEPLOYED', 1.5);
          callbacksRef.current.onUseSkillStat();
        } else if (kind === 'ult' && ultCooldown <= 0) {
          ultTimer = 8.0;
          ultCooldown = 18;
          skillAnimTimer = 0.7;
          hp = Math.min(maxHp, hp + 28);
          if (hpProf.shrinkable) {
            shrinkTimer = 0;
            giantTimer = 8.0;
          }
          if (hpProf.signatureKind === 'thanos_gauntlet') {
            thanosSnapDome.position.set(playerPos.x, playerPos.y + 1.2, playerPos.z);
            thanosSnapTimer = 0.65;
          } else if (hpProf.signatureKind === 'venom_tendrils') {
            const curGround = activeLevelWorld ? activeLevelWorld.groundYAt : world.groundYAt;
            venomTendrilsGroup.position.set(playerPos.x, curGround(playerPos.x, playerPos.z), playerPos.z);
            venomTendrilsTimer = 0.72;
          } else if (hpProf.signatureKind === 'hulk_shatter') {
            const curGround = activeLevelWorld ? activeLevelWorld.groundYAt : world.groundYAt;
            hulkShatterGroup.position.set(playerPos.x, curGround(playerPos.x, playerPos.z), playerPos.z);
            hulkShatterTimer = 0.72;
          } else if (hpProf.signatureKind === 'panther_claws') {
            clawSurgeTimer = 1.4;
          }
          audio3d.playLevelUp();
          triggerVenomShockwave(playerPos.x, playerPos.y + 0.4, playerPos.z, hpProf.ultColor);
          spawnBurst(playerPos.x, playerPos.y + 1.2, playerPos.z, hpProf.trailColor1, 18);
          setBanner(
            hpProf.signatureKind === 'thanos_gauntlet'
              ? 'INFINITY GAUNTLET SNAP! (-60% BOSS HP)'
              : `${hpProf.ultLabel} ACTIVATED!`,
            2.2
          );

          const aoERadius = hpProf.ultAoERadius;
          const aoEDmg = Math.round(
            hpProf.ultAoEDamage * (1 + (SKIN_BY_ID[saveRef.current.equippedSkinId]?.powerBonus || 0) / 100)
          );
          const bossUltDmg =
            hpProf.signatureKind === 'thanos_gauntlet'
              ? computeThanosSnapBossDamage(bossMaxHp, aoEDmg)
              : aoEDmg;
          applySignatureHitAt(playerPos.x, playerPos.y, playerPos.z, aoERadius, aoEDmg, hpProf.ultColor, bossUltDmg);
          callbacksRef.current.onUseSkillStat();
        }
      };

      const spawnCarInFront = () => {
        if (modeRef.current === 'MENU_IDLE' || pausedRef.current || matchFinished) return;
        const curSave = saveRef.current;
        const curSk = SKIN_BY_ID[curSave.equippedSkinId];
        const wantMoto = isGhostRiderSkin(curSave.equippedSkinId, curSk?.variant);
        const wantKind: 'car' | 'motorcycle' = wantMoto ? 'motorcycle' : 'car';
        const carId = curSave.equippedCarId || CAR_CATALOG[0].id;
        const carDef = CAR_BY_ID[carId] || CAR_CATALOG[0];

        if (inCar) {
          inCar = false;
          spider.root.visible = true;
        }
        if (activeCarRig && (appliedVehicleKind !== wantKind || (!wantMoto && appliedCarId !== carDef.id))) {
          scene.remove(activeCarRig.root);
          activeCarRig.dispose();
          activeCarRig = null;
        }
        if (!activeCarRig) {
          activeCarRig = wantMoto
            ? buildHellcycleMotorcycle3D(textures.contactShadowMap)
            : buildDriveableCar3D(carDef, textures.contactShadowMap);
          appliedCarId = carDef.id;
          appliedVehicleKind = wantKind;
          scene.add(activeCarRig.root);
        }

        const curGround = activeLevelWorld ? activeLevelWorld.groundYAt : world.groundYAt;
        const pose = computeCarSpawnPose(playerPos, playerYaw, curGround, 5.4);
        carPos.x = pose.pos.x;
        carPos.y = pose.pos.y;
        carPos.z = pose.pos.z;
        carYaw = pose.yaw;
        carSpeed = 0;
        carSteerAngle = 0;
        carSpawned = true;
        activeCarRig.root.position.set(carPos.x, carPos.y, carPos.z);
        activeCarRig.root.rotation.y = carYaw;
        activeCarRig.root.visible = true;

        audio3d.playPickup();
        spawnBurst(carPos.x, carPos.y + 0.9, carPos.z, wantMoto ? '#F97316' : carDef.accentColor, 14);
        setBanner(
          wantMoto
            ? 'HELLCYCLE MOTORCYCLE SPAWNED AHEAD — PRESS T TO RIDE!'
            : `${carDef.name.toUpperCase()} SPAWNED AHEAD — PRESS T TO DRIVE!`,
          2.8
        );
      };

      const toggleDriveCar = () => {
        if (modeRef.current === 'MENU_IDLE' || pausedRef.current || matchFinished) return;
        const curSk = SKIN_BY_ID[saveRef.current.equippedSkinId];
        const wantMoto = isGhostRiderSkin(saveRef.current.equippedSkinId, curSk?.variant);
        if (inCar) {
          inCar = false;
          carSpeed = 0;
          spider.root.visible = true;
          const exitX = carPos.x - Math.cos(carYaw) * 2.25;
          const exitZ = carPos.z + Math.sin(carYaw) * 2.25;
          const curGround = activeLevelWorld ? activeLevelWorld.groundYAt : world.groundYAt;
          playerPos.x = exitX;
          playerPos.y = curGround(exitX, exitZ);
          playerPos.z = exitZ;
          if (modeRef.current !== 'CITY_MATCH') {
            playerPos.x = THREE.MathUtils.clamp(playerPos.x, -135, 135);
            playerPos.z = THREE.MathUtils.clamp(playerPos.z, -175, 134);
          }
          playerVel.x = 0;
          playerVel.y = 0;
          playerVel.z = 0;
          grounded = true;
          audio3d.playClick();
          setBanner(wantMoto ? 'DISMOUNTED HELLCYCLE — BACK ON FOOT' : 'EXITED VEHICLE — BACK ON FOOT', 1.8);
          return;
        }

        if (!carSpawned || !activeCarRig || appliedVehicleKind !== (wantMoto ? 'motorcycle' : 'car')) {
          spawnCarInFront();
        }
        if (!activeCarRig) return;

        // If vehicle is far away (> 20m), teleport it neatly in front before boarding
        const distToCar = Math.hypot(carPos.x - playerPos.x, carPos.z - playerPos.z);
        if (distToCar > 20) {
          const curGround = activeLevelWorld ? activeLevelWorld.groundYAt : world.groundYAt;
          const pose = computeCarSpawnPose(playerPos, playerYaw, curGround, 5.4);
          carPos.x = pose.pos.x;
          carPos.y = pose.pos.y;
          carPos.z = pose.pos.z;
          carYaw = pose.yaw;
          activeCarRig.root.position.set(carPos.x, carPos.y, carPos.z);
          activeCarRig.root.rotation.y = carYaw;
        }

        webAttached = false;
        webFlightActive = false;
        webCylinder.visible = false;
        webAnchorNode.visible = false;
        inCar = true;
        carSpeed = 0;
        spider.root.visible = wantMoto;
        audio3d.playSkill(true);
        const carDef = CAR_BY_ID[appliedCarId] || CAR_CATALOG[0];
        setBanner(
          wantMoto
            ? 'RIDING HELLCYCLE MOTORCYCLE — WASD STEER · SHIFT FLAME NITRO · T EXIT'
            : `DRIVING ${carDef.name.toUpperCase()} — WASD STEER · SHIFT NITRO · T EXIT`,
          2.8
        );
      };

      const fireEquippedWeapon = () => {
        if (modeRef.current === 'MENU_IDLE' || pausedRef.current || matchFinished) return;
        if (weaponCooldown > 0) return;

        // Bespoke Hero Signature Attacks on Q take precedence for Marvel/DC heroes
        if (executeBespokeSpecialQ()) return;

        const curSave = saveRef.current;
        const hpProf = getActiveHeroPower();
        const wId = curSave.equippedWeaponId || WEAPON_CATALOG[0].id;
        const weaponDef = WEAPON_BY_ID[wId] || WEAPON_CATALOG[0];
        const wLvl = curSave.weaponLevels?.[weaponDef.id] || 1;
        const ultMult = ultTimer > 0 ? 1.5 : 1.0;
        const dmg = Math.round(
          computeWeaponDamage(weaponDef.baseDamage, wLvl, curSave.level) *
            ultMult *
            (hpProf.hasExplosiveBomb ? Math.max(1.25, hpProf.bombDamageMult * 0.85) : 1.0)
        );

        const launched = launchHeroProjectile(
          dmg,
          weaponDef.projectileSpeed,
          hpProf.hasExplosiveBomb ? hpProf.bombColor : weaponDef.glowColor,
          hpProf.hasExplosiveBomb ? hpProf.bombSplashRadius : 0,
          hpProf.hasExplosiveBomb,
          modeRef.current === 'BOSS_ARENA' ? Math.max(weaponDef.range, 95) : weaponDef.range
        );
        if (!launched) return;

        weaponCooldown = 1 / Math.max(1, weaponDef.fireRate);
        fightTimer = 0.28;
        audio3d.playWebShoot(1.38);
      };

      fireWebInternalRef.current = fireWeb;
      releaseWebInternalRef.current = releaseWeb;
      jumpInternalRef.current = performJump;
      fightInternalRef.current = performFight;
      skillInternalRef.current = performSkill;
      fireWeaponInternalRef.current = fireEquippedWeapon;
      spawnCarInternalRef.current = spawnCarInFront;
      toggleCarInternalRef.current = toggleDriveCar;
      toggleTransformInternalRef.current = toggleHeroTransform;

      const onKeyDown = (e: KeyboardEvent) => {
        if (e.code === 'Escape' || e.code === 'KeyP') {
          if (modeRef.current !== 'MENU_IDLE') {
            callbacksRef.current.onTogglePause();
          }
          return;
        }
        if (modeRef.current === 'MENU_IDLE' || pausedRef.current) return;
        keys.add(e.code);
        const kb = saveRef.current.settings.keyBindings || DEFAULT_KEY_BINDINGS;
        const hpCanWeb = getActiveHeroPower().canShootWeb;

        if (e.code === kb.web1 && hpCanWeb) {
          dirRef.current = 'FORWARD';
          callbacksRef.current.onChangeDirection('FORWARD');
        } else if (e.code === kb.web2 && hpCanWeb) {
          dirRef.current = 'BACKWARD';
          callbacksRef.current.onChangeDirection('BACKWARD');
        } else if (e.code === kb.web3 && hpCanWeb) {
          dirRef.current = 'LEFT';
          callbacksRef.current.onChangeDirection('LEFT');
        } else if (e.code === kb.web4 && hpCanWeb) {
          dirRef.current = 'RIGHT';
          callbacksRef.current.onChangeDirection('RIGHT');
        } else if (e.code === kb.web5 && hpCanWeb) {
          dirRef.current = 'UPWARD';
          callbacksRef.current.onChangeDirection('UPWARD');
        } else if (e.code === kb.jump) {
          e.preventDefault();
          performJump();
        } else if (e.code === kb.shootWeb) {
          fireWeb();
        } else if (e.code === kb.releaseWeb) {
          releaseWeb();
        } else if (e.code === kb.fight) {
          performFight();
        } else if (e.code === kb.interact) {
          if (!webAttached) performSkill('shield');
        } else if (e.code === 'KeyC') {
          performSkill('shadow');
        } else if (e.code === 'KeyX') {
          performSkill('trap');
        } else if (e.code === 'KeyV') {
          performSkill('ult');
        } else if (e.code === (kb.fireWeapon || 'KeyQ') || e.code === 'KeyQ') {
          fireEquippedWeapon();
        } else if (e.code === (kb.spawnCar || 'KeyB')) {
          spawnCarInFront();
        } else if (e.code === (kb.enterCar || 'KeyT')) {
          toggleDriveCar();
        } else if (e.code === (kb.transform || 'KeyK')) {
          toggleHeroTransform();
        }
      };

      const onKeyUp = (e: KeyboardEvent) => {
        keys.delete(e.code);
      };

      const onPointerDown = (e: PointerEvent) => {
        if (e.target !== renderer.domElement) return;
        if (modeRef.current === 'MENU_IDLE' || pausedRef.current) return;
        mouseDragging = true;
        dragMoved = false;
        lastPointerX = e.clientX;
        lastPointerY = e.clientY;
        if (e.button === 2) {
          if (webAttached || webFlightActive) {
            releaseWeb();
          } else {
            performFight();
          }
        }
      };

      const onPointerMove = (e: PointerEvent) => {
        if (!mouseDragging || modeRef.current === 'MENU_IDLE' || pausedRef.current) return;
        const dx = e.clientX - lastPointerX;
        const dy = e.clientY - lastPointerY;
        if (Math.hypot(dx, dy) > 4) dragMoved = true;
        lastPointerX = e.clientX;
        lastPointerY = e.clientY;
        const sens =
          0.0048 *
          (saveRef.current.settings.cameraSensitivity || 1) *
          (saveRef.current.settings.mouseSensitivity ?? 1);
        camYaw -= dx * sens;
        camPitch = THREE.MathUtils.clamp(camPitch + dy * sens * 0.75, -0.25, 0.95);
      };

      const onPointerUp = (e: PointerEvent) => {
        if (e.button === 0 && !dragMoved && e.target === renderer.domElement) {
          if (modeRef.current !== 'MENU_IDLE' && !pausedRef.current) {
            if (getActiveHeroPower().canShootWeb) {
              fireWeb();
            } else {
              performFight();
            }
          }
        }
        mouseDragging = false;
      };

      const onContextMenu = (e: MouseEvent) => {
        if (e.target === renderer.domElement) e.preventDefault();
      };

      const onResize = () => {
        const w = container.clientWidth || window.innerWidth;
        const h = container.clientHeight || window.innerHeight;
        renderer.setSize(w, h);
        if (composer) composer.setSize(w, h);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      };

      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);
      window.addEventListener('pointerdown', onPointerDown);
      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerUp);
      window.addEventListener('contextmenu', onContextMenu);
      window.addEventListener('resize', onResize);

      // 9. Animation Loop with Software-WebGL afterDraw Pacing
      let running = true;
      let prevMs = performance.now();
      let elapsed = 0;

      const afterDraw = (cb: () => void) => {
        if (!isSoftwareGl) {
          requestAnimationFrame(cb);
          return;
        }
        const gl = renderer.getContext() as WebGL2RenderingContext;
        if (typeof gl.fenceSync === 'function') {
          const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
          gl.flush();
          const poll = () => {
            if (!running) return;
            if (!sync || gl.clientWaitSync(sync, 0, 0) !== gl.TIMEOUT_EXPIRED) {
              if (sync) gl.deleteSync(sync);
              requestAnimationFrame(cb);
            } else {
              window.setTimeout(poll, 8);
            }
          };
          window.setTimeout(poll, 65);
        } else {
          window.setTimeout(() => requestAnimationFrame(cb), 80);
        }
      };

      const tick = () => {
        if (!running) return;
        if (document.hidden) {
          window.setTimeout(() => requestAnimationFrame(tick), 200);
          return;
        }

        const nowMs = performance.now();
        const rawDt = (nowMs - prevMs) / 1000;
        prevMs = nowMs;
        const dt = Math.min(Math.max(rawDt, 0.001), 0.05);
        elapsed += dt;

        // Sync live skin, season, graphics preset, resolution scale, view distance & particle density
        const curSave = saveRef.current;
        const st = curSave.settings;
        const kb = st.keyBindings || DEFAULT_KEY_BINDINGS;
        if (curSave.equippedSkinId !== appliedSkinId) {
          appliedSkinId = curSave.equippedSkinId;
          const sk = SKIN_BY_ID[appliedSkinId];
          if (sk) spider.updateSkin(sk);
          if (!isGhostRiderSkin(appliedSkinId, sk?.variant)) {
            ghostTransformed = false;
          }
          if (!getHeroPowerProfile(appliedSkinId, sk?.variant).canShootWeb) {
            webAttached = false;
            webFlightActive = false;
            webCylinder.visible = false;
            webAnchorNode.visible = false;
          }
        }
        if (curSave.equippedAuraId !== appliedAuraId) {
          appliedAuraId = curSave.equippedAuraId;
          const au = AURA_BY_ID[appliedAuraId] || AURA_CATALOG[0];
          spider.updateAura(au);
        }
        const desiredWeaponId = curSave.equippedWeaponId || WEAPON_CATALOG[0].id;
        if (desiredWeaponId !== appliedWeaponId) {
          appliedWeaponId = desiredWeaponId;
          spider.updateWeapon(WEAPON_BY_ID[appliedWeaponId] || WEAPON_CATALOG[0]);
        }
        const desiredCarId = curSave.equippedCarId || CAR_CATALOG[0].id;
        const activeSk = SKIN_BY_ID[curSave.equippedSkinId];
        const desiredVehicleKind: 'car' | 'motorcycle' = isGhostRiderSkin(curSave.equippedSkinId, activeSk?.variant)
          ? 'motorcycle'
          : 'car';
        if (desiredCarId !== appliedCarId || desiredVehicleKind !== appliedVehicleKind) {
          appliedCarId = desiredCarId;
          appliedVehicleKind = desiredVehicleKind;
          if (carSpawned && activeCarRig) {
            scene.remove(activeCarRig.root);
            activeCarRig.dispose();
            const carDef = CAR_BY_ID[appliedCarId] || CAR_CATALOG[0];
            activeCarRig =
              desiredVehicleKind === 'motorcycle'
                ? buildHellcycleMotorcycle3D(textures.contactShadowMap)
                : buildDriveableCar3D(carDef, textures.contactShadowMap);
            activeCarRig.root.position.set(carPos.x, carPos.y, carPos.z);
            activeCarRig.root.rotation.y = carYaw;
            scene.add(activeCarRig.root);
            spider.root.visible = !inCar || desiredVehicleKind === 'motorcycle';
          }
        }
        if (st.activeSeason !== appliedSeason) {
          appliedSeason = st.activeSeason;
          world.applySeason(appliedSeason);
        }
        const qSig = `${st.graphicsQuality}:${st.resolutionScale ?? 1}:${st.viewDistance ?? 'far'}:${st.particleQuality ?? 'high'}:${st.bloom ?? true}`;
        if (qSig !== appliedQualitySig) {
          appliedQualitySig = qSig;
          const baseMaxDpr =
            st.graphicsQuality === 'low'
              ? 1
              : st.graphicsQuality === 'medium'
                ? Math.min(window.devicePixelRatio || 1, 1.4)
                : Math.min(window.devicePixelRatio || 1, 2);
          const scale = THREE.MathUtils.clamp(st.resolutionScale ?? 1, 0.6, 1.25);
          const effectiveDpr = isSoftwareGl ? 1 : THREE.MathUtils.clamp(baseMaxDpr * scale, 0.6, 2.25);
          renderer.setPixelRatio(effectiveDpr);
          const curW = container.clientWidth || window.innerWidth;
          const curH = container.clientHeight || window.innerHeight;
          renderer.setSize(curW, curH);
          if (composer) {
            composer.setSize(curW, curH);
          }
          if (bloomPass) {
            bloomPass.strength =
              st.graphicsQuality === 'extreme'
                ? 0.28
                : st.graphicsQuality === 'ultra'
                  ? 0.22
                  : st.graphicsQuality === 'high'
                    ? 0.16
                    : 0.1;
          }
          const vd = st.viewDistance ?? 'far';
          camera.far = vd === 'near' ? 280 : vd === 'medium' ? 420 : vd === 'far' ? 580 : 750;
          camera.updateProjectionMatrix();
          if (scene.fog instanceof THREE.FogExp2) {
            scene.fog.density =
              vd === 'near' ? 0.0068 : vd === 'medium' ? 0.0046 : vd === 'far' ? 0.0032 : 0.0022;
          }
          const pq = st.particleQuality ?? 'high';
          const activeWeatherCount = pq === 'low' ? 120 : pq === 'medium' ? 280 : MAX_WEATHER;
          weatherGeo.setDrawRange(0, activeWeatherCount);
          rainGeo.setDrawRange(0, activeWeatherCount * 2);
        }
        const allowShadows =
          !isSoftwareGl && st.shadows && st.graphicsQuality !== 'low';
        renderer.shadowMap.enabled = allowShadows;
        sunLight.castShadow = allowShadows;

        // Day/Night & Seasonal Atmosphere + Sky Dome & Sun Disc
        if (st.dayNightAuto) {
          dayClock = (dayClock + dt * 0.012) % 1;
        } else {
          dayClock = 0.25;
        }
        const sunWave = Math.sin(dayClock * Math.PI * 2); // -1 night .. +1 noon
        const timePhase: 'DAY' | 'DUSK' | 'NIGHT' =
          sunWave > 0.25 ? 'DAY' : sunWave > -0.25 ? 'DUSK' : 'NIGHT';
        const lvlAtmospheric = modeRef.current === 'LEVEL_MATCH' && activeLevelWorld ? activeLevelWorld.levelDef : null;
        const sPal = getSeasonPalette(appliedSeason);
        const dayFactor = THREE.MathUtils.clamp((sunWave + 1) * 0.5, 0.22, 1);
        const skyHex = lvlAtmospheric ? lvlAtmospheric.skyColor : sPal.skyColor;
        const fogHex = lvlAtmospheric ? lvlAtmospheric.fogColor : sPal.fogColor;
        const bgCol = new THREE.Color(skyHex).multiplyScalar(0.48 + dayFactor * 0.34);
        (scene.background as THREE.Color).copy(bgCol);
        skyDome.position.set(playerPos.x, 0, playerPos.z);
        skyDomeMat.color.copy(new THREE.Color('#FFFFFF').multiplyScalar(0.46 + dayFactor * 0.36));
        if (scene.fog instanceof THREE.FogExp2) {
          scene.fog.color.copy(new THREE.Color(fogHex).multiplyScalar(0.48 + dayFactor * 0.34));
        }
        sunLight.color.set(lvlAtmospheric ? lvlAtmospheric.sunColor : sPal.sunColor);
        sunLight.intensity = (lvlAtmospheric ? lvlAtmospheric.sunIntensity : sPal.sunIntensity) * (0.42 + dayFactor * 0.46);
        const sunOffX = Math.cos(dayClock * Math.PI * 2) * 58;
        const sunOffY = 28 + Math.max(0, sunWave) * 48;
        sunLight.position.set(playerPos.x + sunOffX, sunOffY, playerPos.z + 36);
        sunLight.target.position.set(playerPos.x, 0, playerPos.z);
        rimLight.position.set(playerPos.x - sunOffX * 0.65, 28, playerPos.z - 40);
        rimLight.target.position.set(playerPos.x, 1, playerPos.z);
        sunDisc.position.set(playerPos.x + sunOffX * 3.8, sunOffY * 2.5, playerPos.z - 280);
        sunDiscMat.color.set(lvlAtmospheric ? lvlAtmospheric.sunColor : sPal.sunColor);

        // Animate Clouds drifting across sky + Infinite Streaming NYC Chunks + Straight-Lane Traffic
        if (world.worldGroup.visible && !pausedRef.current) {
          world.updateWorld(elapsed, dt, playerPos.x, playerPos.z);
        }
        const activeClouds = activeLevelWorld ? activeLevelWorld.cloudsGroup : world.cloudsGroup;
        for (let i = 0; i < activeClouds.children.length; i++) {
          const c = activeClouds.children[i];
          c.position.x += dt * (1.2 + (i % 3) * 0.4);
          if (activeLevelWorld) {
            if (c.position.x > 130) c.position.x = -130;
          } else {
            if (c.position.x > playerPos.x + 190) c.position.x = playerPos.x - 190;
            if (c.position.x < playerPos.x - 190) c.position.x = playerPos.x + 190;
            if (c.position.z > playerPos.z + 190) c.position.z = playerPos.z - 190;
            if (c.position.z < playerPos.z - 190) c.position.z = playerPos.z + 190;
          }
        }

        // Update Season-Accurate Weather: RAIN = crisp streaks, SNOW = soft falling flakes, CLEAR = nothing
        const weatherMode = st.weather;
        const weatherLoopMax =
          st.particleQuality === 'low' ? 120 : st.particleQuality === 'medium' ? 280 : MAX_WEATHER;
        if (weatherMode === 'RAIN') {
          weatherPoints.visible = false;
          rainSegments.visible = true;
          const rAttr = rainGeo.attributes.position as THREE.BufferAttribute;
          const rArr = rAttr.array as Float32Array;
          for (let i = 0; i < weatherLoopMax; i++) {
            const base = i * 6;
            rArr[base] -= 1.6 * dt;
            rArr[base + 1] -= 36 * dt;
            rArr[base + 3] = rArr[base] - 0.1;
            rArr[base + 4] = rArr[base + 1] - 1.45;
            rArr[base + 5] = rArr[base + 2];
            if (rArr[base + 1] < 0) {
              const nx = playerPos.x + (Math.random() - 0.5) * 84;
              const ny = 36 + Math.random() * 10;
              const nz = playerPos.z + (Math.random() - 0.5) * 84;
              rArr[base] = nx;
              rArr[base + 1] = ny;
              rArr[base + 2] = nz;
              rArr[base + 3] = nx - 0.1;
              rArr[base + 4] = ny - 1.45;
              rArr[base + 5] = nz;
            }
          }
          rAttr.needsUpdate = true;
        } else if (weatherMode === 'SNOW' || weatherMode === 'WIND') {
          rainSegments.visible = false;
          weatherPoints.visible = true;
          weatherMat.color.set(weatherMode === 'WIND' ? '#FDE68A' : '#F8FAFC');
          weatherMat.size = weatherMode === 'WIND' ? 0.34 : 0.46;
          const posAttr = weatherGeo.attributes.position as THREE.BufferAttribute;
          const arr = posAttr.array as Float32Array;
          for (let i = 0; i < weatherLoopMax; i++) {
            const idx = i * 3;
            arr[idx] += (weatherMode === 'WIND' ? 16 : 1.4) * dt;
            arr[idx + 1] -= (weatherMode === 'SNOW' ? 5.2 : 2.8) * dt;
            if (arr[idx + 1] < 0) {
              arr[idx + 1] = 38 + Math.random() * 8;
              arr[idx] = playerPos.x + (Math.random() - 0.5) * 84;
              arr[idx + 2] = playerPos.z + (Math.random() - 0.5) * 84;
            }
            if (arr[idx] > playerPos.x + 48) arr[idx] -= 96;
          }
          posAttr.needsUpdate = true;
        } else {
          weatherPoints.visible = false;
          rainSegments.visible = false;
        }

        // New Year Fireworks
        if (appliedSeason === 'NEW_YEAR' && modeRef.current !== 'BOSS_ARENA') {
          fireworksCooldown -= dt;
          if (fireworksCooldown <= 0) {
            fireworksCooldown = 3.2;
            const anch =
              world.fireworksAnchors[Math.floor(Math.random() * world.fireworksAnchors.length)];
            const colors = ['#F5C451', '#38BDF8', '#FB7185', '#34D399'];
            spawnBurst(
              anch.x,
              anch.y,
              anch.z,
              colors[Math.floor(Math.random() * colors.length)],
              14
            );
          }
        }

        // Update Particle Burst Pool
        let burstAny = false;
        const bPos = burstGeo.attributes.position as THREE.BufferAttribute;
        const bArr = bPos.array as Float32Array;
        for (let i = 0; i < MAX_BURST; i++) {
          if (burstLife[i] > 0) {
            burstAny = true;
            burstLife[i] -= dt;
            const k = i * 3;
            bArr[k] += burstVelocities[k] * dt;
            bArr[k + 1] += burstVelocities[k + 1] * dt;
            bArr[k + 2] += burstVelocities[k + 2] * dt;
            burstVelocities[k + 1] -= 12 * dt;
          } else {
            bArr[i * 3 + 1] = -200;
          }
        }
        if (burstAny) bPos.needsUpdate = true;

        // Flush imperative queued UI/button actions
        while (actionQueueRef.current.length > 0) {
          const fn = actionQueueRef.current.shift();
          if (fn) fn();
        }

        if (modeRef.current === 'MENU_IDLE') {
          // Showcase Idle Spider looking down the illuminated metropolis
          spider.root.visible = true;
          if (activeCarRig) activeCarRig.root.visible = false;
          spider.root.position.set(0, 0, 12);
          spider.root.rotation.y = Math.sin(elapsed * 0.35) * 0.28;
          spider.animate('idle', elapsed, dt, 0, false, false);

          const orbitYaw = Math.sin(elapsed * 0.16) * 0.42;
          camera.position.set(Math.sin(orbitYaw) * 6.2, 3.0, 12 + Math.cos(orbitYaw) * 6.2);
          camera.lookAt(0, 2.75, -8);
        } else if (!pausedRef.current) {
          // Cooldowns & timers
          if (dashCooldown > 0) dashCooldown = Math.max(0, dashCooldown - dt);
          if (strikeCooldown > 0) strikeCooldown = Math.max(0, strikeCooldown - dt);
          if (weaponCooldown > 0) weaponCooldown = Math.max(0, weaponCooldown - dt);
          if (trapCooldown > 0) trapCooldown = Math.max(0, trapCooldown - dt);
          if (shieldCooldown > 0) shieldCooldown = Math.max(0, shieldCooldown - dt);
          if (shadowCooldown > 0) shadowCooldown = Math.max(0, shadowCooldown - dt);
          if (ultCooldown > 0) ultCooldown = Math.max(0, ultCooldown - dt);
          if (shieldTimer > 0) shieldTimer = Math.max(0, shieldTimer - dt);
          if (shadowTimer > 0) shadowTimer = Math.max(0, shadowTimer - dt);
          if (ultTimer > 0) ultTimer = Math.max(0, ultTimer - dt);
          if (shrinkTimer > 0) shrinkTimer = Math.max(0, shrinkTimer - dt);
          if (giantTimer > 0) giantTimer = Math.max(0, giantTimer - dt);
          if (invulnTimer > 0) invulnTimer = Math.max(0, invulnTimer - dt);
          if (landTimer > 0) landTimer = Math.max(0, landTimer - dt);
          if (fightTimer > 0) fightTimer = Math.max(0, fightTimer - dt);
          if (dodgeTimer > 0) dodgeTimer = Math.max(0, dodgeTimer - dt);
          if (skillAnimTimer > 0) skillAnimTimer = Math.max(0, skillAnimTimer - dt);
          if (entranceTimer > 0) entranceTimer = Math.max(0, entranceTimer - dt);
          if (victoryTimer > 0) victoryTimer = Math.max(0, victoryTimer - dt);
          if (bannerTimer > 0) {
            bannerTimer -= dt;
            if (bannerTimer <= 0) bannerText = null;
          }
          if (trapTimer > 0) {
            trapTimer -= dt;
            trapRing.rotation.z += dt * 3;
            if (trapTimer <= 0) trapRing.visible = false;
          }
          if (venomShockTimer > 0) {
            venomShockTimer -= dt;
            const prog = 1 - Math.max(0, venomShockTimer / 0.45);
            venomShockRing.scale.setScalar(0.8 + prog * 7.2);
            venomShockMat.opacity = Math.max(0, 0.92 * (1 - prog));
            if (venomShockTimer <= 0) venomShockRing.visible = false;
          }
          if (bombBlastTimer > 0) {
            bombBlastTimer -= dt;
            const bProg = 1 - Math.max(0, bombBlastTimer / 0.42);
            bombBlastSphere.scale.setScalar(0.8 + bProg * bombBlastRadiusTarget);
            bombBlastMat.opacity = Math.max(0, 0.72 * (1 - bProg));
            if (bombBlastTimer <= 0) bombBlastSphere.visible = false;
          }
          if (venomDashTrailTimer > 0) venomDashTrailTimer = Math.max(0, venomDashTrailTimer - dt);

          if (chainWhipTimer > 0) {
            chainWhipTimer = Math.max(0, chainWhipTimer - dt);
            hellfireChainGroup.visible = chainWhipTimer > 0;
            if (chainWhipTimer > 0) {
              chainStartPos.set(
                playerPos.x - Math.sin(playerYaw + 0.5) * 0.45,
                playerPos.y + 1.25,
                playerPos.z - Math.cos(playerYaw + 0.5) * 0.45
              );
              const whipWave = Math.sin((0.48 - chainWhipTimer) * 28);
              for (let i = 0; i < hellfireChainGroup.children.length; i++) {
                const link = hellfireChainGroup.children[i];
                const t = (i + 1) / hellfireChainGroup.children.length;
                link.position.lerpVectors(chainStartPos, chainEndPos, t);
                link.position.y += Math.sin(t * Math.PI) * (0.9 + whipWave * 0.65);
                link.rotation.set(elapsed * 18 + i, elapsed * 14, i * 0.6);
                link.scale.setScalar(0.95 + Math.sin(elapsed * 24 + i) * 0.25);
              }
            }
          } else {
            hellfireChainGroup.visible = false;
          }

          // Animate Thor Mjolnir Boomerang + Lightning Pillar
          if (mjolnirTimer > 0) {
            mjolnirTimer = Math.max(0, mjolnirTimer - dt);
            mjolnirProjGroup.visible = mjolnirTimer > 0;
            if (mjolnirTimer > 0) {
              const prog = 1 - mjolnirTimer / 0.76;
              if (prog < 0.5) {
                const u = prog * 2;
                mjolnirProjGroup.position.lerpVectors(mjolnirStartPos, mjolnirTargetPos, u);
              } else {
                if (!mjolnirHitDone) {
                  mjolnirHitDone = true;
                  thorLightningPillar.position.set(mjolnirTargetPos.x, mjolnirTargetPos.y + 16, mjolnirTargetPos.z);
                  thorBoltTimer = 0.36;
                  const hpP = getActiveHeroPower();
                  const curSk = SKIN_BY_ID[curSave.equippedSkinId];
                  const dmg = Math.round(95 * hpP.bombDamageMult * (1 + (curSk?.powerBonus || 0) / 100));
                  applySignatureHitAt(mjolnirTargetPos.x, mjolnirTargetPos.y, mjolnirTargetPos.z, 11.5, dmg, '#7DD3FC');
                  triggerVenomShockwave(mjolnirTargetPos.x, mjolnirTargetPos.y, mjolnirTargetPos.z, '#7DD3FC');
                }
                const u = (prog - 0.5) * 2;
                tmpOrigin.set(playerPos.x + Math.cos(playerYaw) * 0.45, playerPos.y + 1.45, playerPos.z - Math.sin(playerYaw) * 0.45);
                mjolnirProjGroup.position.lerpVectors(mjolnirTargetPos, tmpOrigin, u);
              }
              mjolnirProjGroup.rotation.x += dt * 26;
              mjolnirProjGroup.rotation.y += dt * 18;
            }
          } else {
            mjolnirProjGroup.visible = false;
          }
          if (thorBoltTimer > 0) {
            thorBoltTimer = Math.max(0, thorBoltTimer - dt);
            thorLightningPillar.visible = thorBoltTimer > 0;
            thorBoltMat.opacity = Math.min(1, thorBoltTimer * 3);
            thorLightningPillar.scale.set(0.8 + Math.sin(elapsed * 45) * 0.35, 1, 0.8 + Math.cos(elapsed * 45) * 0.35);
          } else {
            thorLightningPillar.visible = false;
          }

          // Animate Captain America Shield Boomerang (-50% Boss HP on impact!)
          if (capShieldTimer > 0) {
            capShieldTimer = Math.max(0, capShieldTimer - dt);
            capShieldProjMesh.visible = capShieldTimer > 0;
            if (capShieldTimer > 0) {
              const prog = 1 - capShieldTimer / 0.72;
              if (prog < 0.5) {
                capShieldProjMesh.position.lerpVectors(capShieldStartPos, capShieldTargetPos, prog * 2);
              } else {
                if (!capShieldHitDone) {
                  capShieldHitDone = true;
                  const curSk = SKIN_BY_ID[curSave.equippedSkinId];
                  const baseDmg = Math.round(90 * (1 + (curSk?.powerBonus || 0) / 100));
                  const bossShieldDmg = computeCaptainAmericaShieldBossDamage(bossMaxHp, baseDmg);
                  applySignatureHitAt(
                    capShieldTargetPos.x,
                    capShieldTargetPos.y,
                    capShieldTargetPos.z,
                    9.5,
                    baseDmg,
                    '#EF4444',
                    bossShieldDmg
                  );
                  audio3d.playStrike();
                }
                tmpOrigin.set(playerPos.x - Math.cos(playerYaw) * 0.45, playerPos.y + 1.45, playerPos.z + Math.sin(playerYaw) * 0.45);
                capShieldProjMesh.position.lerpVectors(capShieldTargetPos, tmpOrigin, (prog - 0.5) * 2);
              }
              capShieldProjMesh.rotation.y += dt * 34;
            }
          } else {
            capShieldProjMesh.visible = false;
          }

          // Animate Superman Twin Crimson Eye Lasers
          if (heatVisionTimer > 0) {
            heatVisionTimer = Math.max(0, heatVisionTimer - dt);
            const showHv = heatVisionTimer > 0;
            supermanLaserL.visible = showHv;
            supermanLaserR.visible = showHv;
            if (showHv) {
              for (const side of [-1, 1] as const) {
                const beam = side === -1 ? supermanLaserL : supermanLaserR;
                tmpStart.set(
                  playerPos.x + Math.cos(playerYaw) * (side * 0.1) - Math.sin(playerYaw) * 0.28,
                  playerPos.y + 1.96,
                  playerPos.z - Math.sin(playerYaw) * (side * 0.1) - Math.cos(playerYaw) * 0.28
                );
                const len = Math.max(1, tmpStart.distanceTo(beamTargetPos));
                beam.position.copy(tmpStart).lerp(beamTargetPos, 0.5);
                beam.scale.set(1, len, 1);
                beam.quaternion.setFromUnitVectors(upVec, tmpDir.copy(beamTargetPos).sub(tmpStart).normalize());
              }
            }
          } else {
            supermanLaserL.visible = false;
            supermanLaserR.visible = false;
          }

          // Animate Vision Forehead Mind Stone Laser
          if (mindLaserTimer > 0) {
            mindLaserTimer = Math.max(0, mindLaserTimer - dt);
            visionMindLaserMesh.visible = mindLaserTimer > 0;
            if (mindLaserTimer > 0) {
              tmpStart.set(
                playerPos.x - Math.sin(playerYaw) * 0.28,
                playerPos.y + 2.04,
                playerPos.z - Math.cos(playerYaw) * 0.28
              );
              const len = Math.max(1, tmpStart.distanceTo(beamTargetPos));
              visionMindLaserMesh.position.copy(tmpStart).lerp(beamTargetPos, 0.5);
              visionMindLaserMesh.scale.set(1, len, 1);
              visionMindLaserMesh.quaternion.setFromUnitVectors(
                upVec,
                tmpDir.copy(beamTargetPos).sub(tmpStart).normalize()
              );
            }
          } else {
            visionMindLaserMesh.visible = false;
          }

          // Animate Hulk Earth Shatter Spikes, Black Panther Slashes, Strange Portal Cleave, Venom Tendrils, Thanos Snap
          if (hulkShatterTimer > 0) {
            hulkShatterTimer = Math.max(0, hulkShatterTimer - dt);
            hulkShatterGroup.visible = hulkShatterTimer > 0;
            const p = 1 - hulkShatterTimer / 0.72;
            const sc = p < 0.25 ? p * 4 : Math.max(0.1, 1 - (p - 0.25) * 1.1);
            hulkShatterGroup.scale.set(1 + p * 0.8, sc * 1.35, 1 + p * 0.8);
          } else {
            hulkShatterGroup.visible = false;
          }

          if (clawSurgeTimer > 0) clawSurgeTimer = Math.max(0, clawSurgeTimer - dt);
          if (pantherSlashTimer > 0) {
            pantherSlashTimer = Math.max(0, pantherSlashTimer - dt);
            pantherSlashGroup.visible = pantherSlashTimer > 0;
            pantherSlashGroup.rotation.z += dt * 14;
            pantherSlashGroup.scale.setScalar(1 + (0.48 - pantherSlashTimer) * 2.2);
          } else {
            pantherSlashGroup.visible = false;
          }

          if (strangePortalTimer > 0) {
            strangePortalTimer = Math.max(0, strangePortalTimer - dt);
            strangePortalGroup.visible = strangePortalTimer > 0;
            strangePortalRing.rotation.z += dt * 11;
            const spProg = 1 - strangePortalTimer / 0.68;
            strangeSplitBladeA.position.set(-spProg * 3.8, Math.sin(spProg * 6) * 0.4, 0);
            strangeSplitBladeB.position.set(spProg * 3.8, -Math.sin(spProg * 6) * 0.4, 0);
            strangeSplitBladeA.rotation.z += dt * 20;
            strangeSplitBladeB.rotation.z -= dt * 20;
          } else {
            strangePortalGroup.visible = false;
          }

          if (venomTendrilsTimer > 0) {
            venomTendrilsTimer = Math.max(0, venomTendrilsTimer - dt);
            venomTendrilsGroup.visible = venomTendrilsTimer > 0;
            const vp = 1 - venomTendrilsTimer / 0.72;
            const sy = vp < 0.3 ? vp * 3.3 : Math.max(0.1, 1 - (vp - 0.3) * 1.3);
            venomTendrilsGroup.scale.set(1, sy * 1.35, 1);
          } else {
            venomTendrilsGroup.visible = false;
          }

          if (thanosSnapTimer > 0) {
            thanosSnapTimer = Math.max(0, thanosSnapTimer - dt);
            thanosSnapDome.visible = thanosSnapTimer > 0;
            const tp = 1 - thanosSnapTimer / 0.65;
            thanosSnapDome.scale.setScalar(1 + tp * 18);
            thanosSnapMat.opacity = Math.max(0, 0.75 * (1 - tp));
          } else {
            thanosSnapDome.visible = false;
          }

          if (airLaunchTimer > 0) airLaunchTimer = Math.max(0, airLaunchTimer - dt);

          const heroPower = getActiveHeroPower();
          if (heroPower.passiveRegenPerSec > 0 && hp > 0 && hp < maxHp && !matchFinished) {
            regenAccum += heroPower.passiveRegenPerSec * dt;
            if (regenAccum >= 1) {
              const healInt = Math.floor(regenAccum);
              regenAccum -= healInt;
              hp = Math.min(maxHp, hp + healInt);
            }
          }

          // Camera keyboard turn with ArrowLeft/ArrowRight
          if (keys.has('ArrowLeft')) camYaw += 1.9 * dt;
          if (keys.has('ArrowRight')) camYaw -= 1.9 * dt;

          // Movement input vector relative to camera yaw (using customizable keybindings)
          let inF = 0;
          let inR = 0;
          if (keys.has(kb.forward) || keys.has('ArrowUp')) inF += 1;
          if (keys.has(kb.backward) || keys.has('ArrowDown')) inF -= 1;
          if (keys.has(kb.right)) inR += 1;
          if (keys.has(kb.left)) inR -= 1;

          const fX = -Math.sin(camYaw);
          const fZ = -Math.cos(camYaw);
          const rX = Math.cos(camYaw);
          const rZ = -Math.sin(camYaw);

          let wishX = fX * inF + rX * inR;
          let wishZ = fZ * inF + rZ * inR;
          const wLen = Math.hypot(wishX, wishZ);
          if (wLen > 0.001) {
            wishX /= wLen;
            wishZ /= wLen;
          }

          const skinData = SKIN_BY_ID[curSave.equippedSkinId];
          const speedSkill = curSave.skillLevels.spider_speed || 0;
          const isSprinting = keys.has(kb.sprint) || keys.has('ShiftRight');
          const sizeSpeedMult = shrinkTimer > 0 ? 1.42 : giantTimer > 0 ? 1.15 : 1.0;
          const baseSpeed =
            (isSprinting ? 17.5 : 11.2) *
            heroPower.runSpeedMult *
            sizeSpeedMult *
            (1 + (skinData?.speedBonus || 0) + speedSkill * 0.07) *
            (shadowTimer > 0 ? 1.35 : 1) *
            (ultTimer > 0 ? 1.25 : 1);

          // Advance dynamic level obstacles BEFORE collision resolution so platforms carry delta cleanly
          if (modeRef.current === 'LEVEL_MATCH' && activeLevelWorld && !portalTriggered) {
            activeLevelWorld.updateDynamicObjects(elapsed, dt);
            activeLevelWorld.portal.animate(elapsed, dt, false);
          }

          const curColliders = activeLevelWorld
            ? activeLevelWorld.colliders
            : world.getActiveColliders();
          const curRaycastTargets = activeLevelWorld
            ? activeLevelWorld.raycastTargets
            : world.getActiveRaycastTargets();
          const curGroundYAt = activeLevelWorld ? activeLevelWorld.groundYAt : world.groundYAt;

          // Advance Web Projectile Raycast in Flight with Skyscraper Cone Assist
          if (webFlightActive && !portalTriggered) {
            webFlightTimer -= dt;
            const prevP = webProjPos.clone();
            const stepVec = webProjVel.clone().multiplyScalar(dt);
            const stepLen = stepVec.length();
            let attachedPoint: THREE.Vector3 | null = null;
            if (stepLen > 0.001) {
              raycaster.set(prevP, stepVec.clone().normalize());
              raycaster.far = stepLen + 1.5;
              const hits = raycaster.intersectObjects(curRaycastTargets, false);
              const elevatedHit = hits.find(
                (h) => h.distance >= 0.4 && h.point.y >= Math.max(2.2, playerPos.y - 2.5)
              );
              if (elevatedHit) {
                attachedPoint = elevatedHit.point;
              } else {
                webProjPos.add(stepVec);
                if (webFlightTimer <= 0.74) {
                  const assist = findSkyscraperWebAnchor(
                    webStartOrigin,
                    webAimDir,
                    curColliders,
                    95
                  );
                  if (assist) {
                    attachedPoint = new THREE.Vector3(assist.x, assist.y, assist.z);
                  }
                }
              }
            }
            if (attachedPoint) {
              webAnchorPos.copy(attachedPoint);
              webFlightActive = false;
              webAttached = true;
              webRopeLength = Math.max(
                4.5,
                Math.min(
                  48,
                  webAnchorPos.distanceTo(tmpStart.set(playerPos.x, playerPos.y + 1.2, playerPos.z))
                )
              );
              webAnchorNode.position.copy(webAnchorPos);
              webAnchorNode.visible = true;
              const webDef = WEB_BY_ID[curSave.equippedWebId];
              audio3d.playWebAttach(webDef?.soundPitch || 1);
              spawnBurst(
                webAnchorPos.x,
                webAnchorPos.y,
                webAnchorPos.z,
                webDef?.particleColor || '#38BDF8',
                8
              );
              // Immediate swing lift & momentum nudge
              playerVel.y = Math.max(playerVel.y, 4.8);
            } else if (webFlightTimer <= 0 && webFlightActive) {
              webFlightActive = false;
              webCylinder.visible = false;
            }
          }

          const isPulling = keys.has(kb.interact) || manualPullRef.current;
          const prevGrounded = grounded;
          let standingColId: string | null = null;
          let onIce = false;

          if (portalTriggered && activeLevelWorld) {
            // Cinematic Teleportation Sequence inside Final Portal
            portalWarpTimer -= dt;
            activeLevelWorld.portal.animate(elapsed, dt, true);
            const pPos = activeLevelWorld.levelDef.portalPos;
            playerPos.x = THREE.MathUtils.lerp(playerPos.x, pPos.x, Math.min(1, dt * 6));
            playerPos.y = THREE.MathUtils.lerp(playerPos.y, pPos.y + 1.8, Math.min(1, dt * 5));
            playerPos.z = THREE.MathUtils.lerp(playerPos.z, pPos.z, Math.min(1, dt * 6));
            playerYaw += dt * 11;
            const shrink = Math.max(0.18, portalWarpTimer / 1.35);
            spider.root.scale.setScalar(shrink);
            if (portalWarpTimer <= 0 && !matchFinished) {
              matchFinished = true;
              spider.root.scale.setScalar(1);
              callbacksRef.current.onLevelCompleted(activeLevelWorld.levelDef, {
                orbs: orbsRun,
                enemies: dronesRun,
              });
            }
          } else if (inCar && carSpawned && activeCarRig) {
            const carDef = CAR_BY_ID[appliedCarId] || CAR_CATALOG[0];
            const carSteered = stepCarDrivePhysics(
              carPos,
              carYaw,
              carSpeed,
              inF,
              inR,
              isSprinting,
              carDef.maxSpeed,
              carDef.acceleration,
              carDef.turnRate,
              curColliders,
              curGroundYAt,
              dt
            );
            const prevCarX = carPos.x;
            const prevCarZ = carPos.z;
            carPos.x = carSteered.pos.x;
            carPos.y = carSteered.pos.y;
            carPos.z = carSteered.pos.z;
            carYaw = carSteered.yaw;
            carSpeed = carSteered.speed;
            carSteerAngle = carSteered.steerAngle;

            activeCarRig.root.position.set(carPos.x, carPos.y, carPos.z);
            activeCarRig.root.rotation.y = carYaw;
            activeCarRig.animate(carSpeed, carSteerAngle, isSprinting, dt);

            const ridingMoto = appliedVehicleKind === 'motorcycle';
            spider.root.visible = ridingMoto;
            if (ridingMoto) {
              playerPos.x = carPos.x + Math.sin(carYaw) * 0.28;
              playerPos.y = carPos.y + 0.34;
              playerPos.z = carPos.z + Math.cos(carYaw) * 0.28;
            } else {
              playerPos.x = carPos.x;
              playerPos.y = carPos.y;
              playerPos.z = carPos.z;
            }
            playerVel.x = -Math.sin(carYaw) * carSpeed;
            playerVel.z = -Math.cos(carYaw) * carSpeed;
            playerVel.y = 0;
            playerYaw = carYaw;
            grounded = true;
            touchingWall = false;

            const carStepDist = Math.hypot(carPos.x - prevCarX, carPos.z - prevCarZ);
            if (carStepDist > 0.01) {
              distAccum += carStepDist;
              if (distAccum >= 12) {
                callbacksRef.current.onDistanceStat(Math.floor(distAccum));
                distAccum %= 12;
              }
            }

            // High-speed car ramming damage on Drones / Level Enemies
            if (Math.abs(carSpeed) > 10) {
              for (const dr of world.drones) {
                if (!dr.alive || modeRef.current === 'LEVEL_MATCH') continue;
                if (Math.hypot(dr.group.position.x - carPos.x, dr.group.position.z - carPos.z) < 3.6) {
                  dr.hp = 0;
                  dr.alive = false;
                  dr.group.visible = false;
                  dr.koTimer = 14;
                  dronesRun += 1;
                  audio3d.playPickup();
                  spawnBurst(dr.group.position.x, dr.group.position.y + 0.6, dr.group.position.z, '#F59E0B', 14);
                }
              }
              if (activeLevelWorld) {
                for (const en of activeLevelWorld.enemies) {
                  if (!en.alive) continue;
                  if (Math.hypot(en.rig.group.position.x - carPos.x, en.rig.group.position.z - carPos.z) < 3.6) {
                    en.hp = 0;
                    en.alive = false;
                    en.rig.group.visible = false;
                    en.koTimer = 18;
                    dronesRun += 1;
                    audio3d.playPickup();
                    spawnBurst(en.rig.group.position.x, en.rig.group.position.y + 1, en.rig.group.position.z, '#F59E0B', 14);
                  }
                }
              }
            }
          } else if (webAttached) {
            const webDef = WEB_BY_ID[curSave.equippedWebId];
            const swingLvl = curSave.skillLevels.fast_swing || 0;
            const boost = (webDef?.pullForce || 1) * (1 + swingLvl * 0.12);
            const stepped = stepWebSwingPhysics(
              playerPos,
              playerVel,
              webAnchorPos,
              webRopeLength,
              { x: wishX, y: 0, z: wishZ },
              isPulling,
              boost,
              dt
            );
            playerVel.x = stepped.vel.x;
            playerVel.y = stepped.vel.y;
            playerVel.z = stepped.vel.z;
            webRopeLength = stepped.ropeLength;

            // Step against colliders safely
            const resolved = resolveCityCollision(
              playerPos,
              playerVel,
              0.55,
              2.0,
              curColliders,
              curGroundYAt,
              dt
            );
            playerPos.x = resolved.pos.x;
            playerPos.y = resolved.pos.y;
            playerPos.z = resolved.pos.z;
            playerVel.x = resolved.vel.x;
            playerVel.y = resolved.vel.y;
            playerVel.z = resolved.vel.z;
            grounded = resolved.grounded;
            touchingWall = resolved.touchingClimbableWall;
            standingColId = resolved.standingColliderId;
            onIce = resolved.onSlipperySurface;
            if (grounded && !isPulling && playerPos.y >= webAnchorPos.y - 1.0) {
              // Auto-detach cleanly once perched near anchor rooftop
              webAttached = false;
              webAnchorNode.visible = false;
              webCylinder.visible = false;
            }
          } else {
            if (grounded) {
              airLaunchTimer = 0;
              const accel = onIce ? 2.8 : 14;
              playerVel.x = THREE.MathUtils.lerp(
                playerVel.x,
                wLen > 0.01 ? wishX * baseSpeed : 0,
                Math.min(1, accel * dt)
              );
              playerVel.z = THREE.MathUtils.lerp(
                playerVel.z,
                wLen > 0.01 ? wishZ * baseSpeed : 0,
                Math.min(1, accel * dt)
              );
              playerVel.y -= 28 * dt;
            } else {
              const wallClimbLvl = curSave.skillLevels.wall_climb || 1;
              if (touchingWall && (keys.has(kb.forward) || keys.has('ArrowUp'))) {
                const climbBoost = baseSpeed * 0.7;
                playerVel.x = THREE.MathUtils.lerp(playerVel.x, wishX * climbBoost, Math.min(1, 8 * dt));
                playerVel.z = THREE.MathUtils.lerp(playerVel.z, wishZ * climbBoost, Math.min(1, 8 * dt));
                playerVel.y = 8.5 + wallClimbLvl * 1.4;
              } else if (heroPower.freeFlight) {
                const glideHeld = keys.has(kb.jump);
                const jetSpeed = baseSpeed * (isSprinting ? 1.55 : 1.25);
                const dirX = wLen > 0.01 ? wishX : fX * 0.35;
                const dirZ = wLen > 0.01 ? wishZ : fZ * 0.35;
                const dNorm = Math.hypot(dirX, dirZ) || 1;
                playerVel.x = THREE.MathUtils.lerp(
                  playerVel.x,
                  wLen > 0.01 ? (dirX / dNorm) * jetSpeed : playerVel.x * 0.94,
                  Math.min(1, 6.5 * dt)
                );
                playerVel.z = THREE.MathUtils.lerp(
                  playerVel.z,
                  wLen > 0.01 ? (dirZ / dNorm) * jetSpeed : playerVel.z * 0.94,
                  Math.min(1, 6.5 * dt)
                );
                if (glideHeld) {
                  playerVel.y = THREE.MathUtils.lerp(playerVel.y, 13.5, Math.min(1, 7 * dt));
                } else {
                  playerVel.y = THREE.MathUtils.lerp(playerVel.y, -0.4, Math.min(1, 5 * dt));
                }
              } else {
                const glideHeld = keys.has(kb.jump);
                const airStepped = stepAirFlightPhysics(
                  playerVel,
                  { x: wishX, y: 0, z: wishZ },
                  wLen,
                  camYaw,
                  baseSpeed,
                  glideHeld,
                  isSprinting,
                  airLaunchTimer > 0,
                  dt
                );
                playerVel.x = airStepped.x;
                playerVel.y = airStepped.y;
                playerVel.z = airStepped.z;
              }
            }

            const prevX = playerPos.x;
            const prevZ = playerPos.z;
            const resolved = resolveCityCollision(
              playerPos,
              playerVel,
              0.55,
              2.0,
              curColliders,
              curGroundYAt,
              dt
            );
            playerPos.x =
              modeRef.current === 'CITY_MATCH'
                ? resolved.pos.x
                : THREE.MathUtils.clamp(resolved.pos.x, -135, 135);
            playerPos.y = resolved.pos.y;
            playerPos.z =
              modeRef.current === 'CITY_MATCH'
                ? resolved.pos.z
                : THREE.MathUtils.clamp(resolved.pos.z, -175, 134);
            playerVel.x = resolved.vel.x;
            playerVel.y = resolved.vel.y;
            playerVel.z = resolved.vel.z;
            grounded = resolved.grounded;
            touchingWall = resolved.touchingClimbableWall;
            standingColId = resolved.standingColliderId;
            onIce = resolved.onSlipperySurface;

            const stepDist = Math.hypot(playerPos.x - prevX, playerPos.z - prevZ);
            if (stepDist > 0.005) {
              distAccum += stepDist;
              if (distAccum >= 12) {
                callbacksRef.current.onDistanceStat(Math.floor(distAccum));
                distAccum %= 12;
              }
            }
          }

          if (carSpawned && !inCar && activeCarRig) {
            activeCarRig.animate(0, 0, false, dt);
          }

          if (grounded) {
            jumpsUsed = 0;
            if (!prevGrounded && playerVel.y <= -4) {
              landTimer = 0.22;
              audio3d.playLand();
              if (heroPower.signatureKind === 'hulk_shatter' && playerVel.y <= -12) {
                const curGround = activeLevelWorld ? activeLevelWorld.groundYAt : world.groundYAt;
                hulkShatterGroup.position.set(playerPos.x, curGround(playerPos.x, playerPos.z), playerPos.z);
                hulkShatterTimer = 0.65;
                triggerVenomShockwave(playerPos.x, playerPos.y + 0.25, playerPos.z, '#22C55E');
                applySignatureHitAt(playerPos.x, playerPos.y, playerPos.z, 15, 145, '#22C55E');
                setBanner('HULK LANDING QUAKE — GROUND CRACKED!', 1.4);
              }
            }
          }

          // Character facing
          const horizSpd = Math.hypot(playerVel.x, playerVel.z);
          if (!inCar && horizSpd > 0.6) {
            const targetYaw = Math.atan2(-playerVel.x, -playerVel.z);
            let diff = targetYaw - playerYaw;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            playerYaw += diff * Math.min(1, dt * 11);
          }

          // Advance Equipped Weapon Bolts & Explosive Hero Bombs
          for (let i = 0; i < weaponBolts.length; i++) {
            const b = weaponBolts[i];
            if (!b.active) continue;
            b.life -= dt;
            if (b.life <= 0) {
              if (b.isExplosive && b.splashRadius > 0) {
                triggerBombExplosion(b.pos.x, b.pos.y, b.pos.z, b.splashRadius, b.color, b.dmg);
              }
              b.active = false;
              b.mesh.visible = false;
              continue;
            }
            b.pos.addScaledVector(b.vel, dt);
            b.mesh.position.copy(b.pos);

            // Ground / floor detonation for explosive bombs
            if (b.isExplosive && b.pos.y <= curGroundYAt(b.pos.x, b.pos.z) + 0.35) {
              triggerBombExplosion(b.pos.x, b.pos.y, b.pos.z, b.splashRadius, b.color, b.dmg);
              b.active = false;
              b.mesh.visible = false;
              continue;
            }

            // 1. Boss Hit Check
            if (modeRef.current === 'BOSS_ARENA' && activeBossRig && !bossDefeatedFlag && bossRef.current) {
              const bx = activeBossRig.root.position.x;
              const by = activeBossRig.root.position.y + 2.2;
              const bz = activeBossRig.root.position.z;
              if (Math.hypot(b.pos.x - bx, b.pos.y - by, b.pos.z - bz) < 4.5) {
                b.active = false;
                b.mesh.visible = false;
                if (b.isExplosive && b.splashRadius > 0) {
                  triggerBombExplosion(b.pos.x, b.pos.y, b.pos.z, b.splashRadius, b.color, b.dmg);
                } else {
                  bossHp = Math.max(0, bossHp - b.dmg);
                  audio3d.playStrike();
                  spawnBurst(b.pos.x, b.pos.y, b.pos.z, b.color, 12);
                  if (bossHp <= 0 && !bossDefeatedFlag) {
                    bossDefeatedFlag = true;
                    victoryTimer = 2.6;
                    audio3d.playVictory();
                    spawnBurst(bx, by + 1, bz, '#F5C451', 20);
                    callbacksRef.current.onBossVictory(bossRef.current);
                  }
                }
                continue;
              }
            }

            // 2. PvP Rival Hit Check
            if (modeRef.current === 'PVP_ARENA' && activePvpRig && !pvpDefeatedFlag && pvpOpponentRef.current) {
              const px = activePvpRig.root.position.x;
              const py = activePvpRig.root.position.y + 1.3;
              const pz = activePvpRig.root.position.z;
              if (Math.hypot(b.pos.x - px, b.pos.y - py, b.pos.z - pz) < 2.4) {
                b.active = false;
                b.mesh.visible = false;
                if (b.isExplosive && b.splashRadius > 0) {
                  triggerBombExplosion(b.pos.x, b.pos.y, b.pos.z, b.splashRadius, b.color, b.dmg);
                } else {
                  pvpOppHp = Math.max(0, pvpOppHp - b.dmg);
                  audio3d.playStrike();
                  spawnBurst(b.pos.x, b.pos.y, b.pos.z, b.color, 10);
                  if (pvpOppHp <= 0 && !pvpDefeatedFlag) {
                    pvpDefeatedFlag = true;
                    matchFinished = true;
                    victoryTimer = 2.6;
                    audio3d.playVictory();
                    callbacksRef.current.onPvpVictory(pvpOpponentRef.current);
                  }
                }
                continue;
              }
            }

            // 3. Adventure Level Enemies Hit Check
            if (activeLevelWorld) {
              let hitEnemy = false;
              for (const en of activeLevelWorld.enemies) {
                if (!en.alive) continue;
                const ex = en.rig.group.position.x;
                const ey = en.rig.group.position.y + 1.2;
                const ez = en.rig.group.position.z;
                if (Math.hypot(b.pos.x - ex, b.pos.y - ey, b.pos.z - ez) < 2.4) {
                  b.active = false;
                  b.mesh.visible = false;
                  if (b.isExplosive && b.splashRadius > 0) {
                    triggerBombExplosion(b.pos.x, b.pos.y, b.pos.z, b.splashRadius, b.color, b.dmg);
                  } else {
                    en.hp -= b.dmg;
                    audio3d.playStrike();
                    spawnBurst(b.pos.x, b.pos.y, b.pos.z, b.color, 10);
                    if (en.hp <= 0) {
                      en.alive = false;
                      en.rig.group.visible = false;
                      en.koTimer = 18;
                      dronesRun += 1;
                      audio3d.playPickup();
                      setBanner(`WEAPON KO! (${dronesRun})`, 1.4);
                    }
                  }
                  hitEnemy = true;
                  break;
                }
              }
              if (hitEnemy) continue;
            }

            // 4. City Patrol Drones Hit Check
            if (modeRef.current === 'CITY_MATCH') {
              for (const dr of world.drones) {
                if (!dr.alive) continue;
                const dx = dr.group.position.x;
                const dy = dr.group.position.y;
                const dz = dr.group.position.z;
                if (Math.hypot(b.pos.x - dx, b.pos.y - dy, b.pos.z - dz) < 2.5) {
                  b.active = false;
                  b.mesh.visible = false;
                  if (b.isExplosive && b.splashRadius > 0) {
                    triggerBombExplosion(b.pos.x, b.pos.y, b.pos.z, b.splashRadius, b.color, b.dmg);
                  } else {
                    dr.hp -= b.dmg;
                    audio3d.playStrike();
                    spawnBurst(b.pos.x, b.pos.y, b.pos.z, b.color, 10);
                    if (dr.hp <= 0) {
                      dr.alive = false;
                      dr.group.visible = false;
                      dr.koTimer = 14;
                      dronesRun += 1;
                      audio3d.playPickup();
                      setBanner(`DRONE DESTROYED (${orbsRun + dronesRun}/${matchTarget})`, 1.6);
                    }
                  }
                  break;
                }
              }
            }
          }

          // Update visible web strand cylinder + animated anchor flare & special web trail colors
          if (webFlightActive || webAttached) {
            const eqWeb = WEB_BY_ID[curSave.equippedWebId];
            const milesNow = isMilesActive();
            if (eqWeb?.trailStyle === 'rainbow') {
              webMat.color.setHSL((elapsed * 0.85) % 1, 0.95, 0.62);
            } else if (eqWeb?.trailStyle === 'cosmic') {
              webMat.color.setHSL((0.72 + Math.sin(elapsed * 4) * 0.08) % 1, 0.9, 0.68);
            } else if (milesNow && eqWeb?.id === 'web_classic') {
              webMat.color.set(Math.sin(elapsed * 22) > 0 ? '#FF2E4D' : '#FB7185');
            }
            if (webAttached) {
              webAnchorNode.scale.setScalar(1.0 + Math.sin(elapsed * 16) * 0.22);
            }
            tmpStart.set(playerPos.x, playerPos.y + 1.42, playerPos.z);
            tmpEnd.copy(webAttached ? webAnchorPos : webProjPos);
            const segLen = tmpStart.distanceTo(tmpEnd);
            if (segLen > 0.1) {
              webCylinder.visible = true;
              webCylinder.position.copy(tmpStart).lerp(tmpEnd, 0.5);
              const pulseThick = webAttached && isPulling ? 1.55 : webAttached ? 1.15 : 1.0;
              webCylinder.scale.set(pulseThick, segLen, pulseThick);
              webCylinder.quaternion.setFromUnitVectors(
                upVec,
                tmpDir.copy(tmpEnd).sub(tmpStart).normalize()
              );
            }
          } else {
            webCylinder.visible = false;
            webAnchorNode.visible = false;
          }

          // Update Hero Signature Speed/Flight/Lightning & Hellfire Flame Streaks
          const totalSpd = Math.hypot(playerVel.x, playerVel.y, playerVel.z);
          const hellfireEmbersActive =
            ghostTransformed || (inCar && appliedVehicleKind === 'motorcycle');
          if (
            (hellfireEmbersActive ||
              webAttached ||
              airLaunchTimer > 0 ||
              venomDashTrailTimer > 0 ||
              totalSpd > 13.5 ||
              heroPower.freeFlight) &&
            st.particleQuality !== 'low' &&
            st.graphicsQuality !== 'low'
          ) {
            const eqWeb = WEB_BY_ID[curSave.equippedWebId];
            const hasSpecialHeroTrail = heroPower.heroCode !== 'spider_standard';
            streakMat.color.set(
              hellfireEmbersActive
                ? Math.sin(elapsed * 24) > 0
                  ? '#F97316'
                  : '#FACC15'
                : hasSpecialHeroTrail
                  ? Math.sin(elapsed * 26) > 0
                    ? heroPower.trailColor1
                    : heroPower.trailColor2
                  : eqWeb?.trailStyle === 'rainbow'
                    ? new THREE.Color().setHSL((elapsed * 1.1) % 1, 0.95, 0.65)
                    : eqWeb?.particleColor || '#7DD3FC'
            );
            streakMat.opacity = Math.min(
              0.94,
              Math.max(
                0.35,
                (totalSpd - 9) * 0.055 +
                  (hellfireEmbersActive || webAttached || airLaunchTimer > 0 || venomDashTrailTimer > 0 || heroPower.freeFlight ? 0.42 : 0)
              )
            );
            const emitCount = hellfireEmbersActive || heroPower.runSpeedMult >= 1.8 || airLaunchTimer > 0 ? 2 : 1;
            for (let e = 0; e < emitCount; e++) {
              const sIdx = (streakCursor % MAX_STREAK) * 3;
              if (inCar && appliedVehicleKind === 'motorcycle') {
                streakPositions[sIdx] = carPos.x + Math.sin(carYaw) * 1.5 + (Math.random() - 0.5) * 0.65;
                streakPositions[sIdx + 1] = carPos.y + 0.35 + Math.random() * 0.65;
                streakPositions[sIdx + 2] = carPos.z + Math.cos(carYaw) * 1.5 + (Math.random() - 0.5) * 0.65;
              } else {
                streakPositions[sIdx] = playerPos.x + (Math.random() - 0.5) * 1.25;
                streakPositions[sIdx + 1] = playerPos.y + 0.5 + Math.random() * 1.4;
                streakPositions[sIdx + 2] = playerPos.z + (Math.random() - 0.5) * 1.25;
              }
              streakCursor++;
            }
            streakGeo.attributes.position.needsUpdate = true;
          } else if (streakMat.opacity > 0.01) {
            streakMat.opacity = Math.max(0, streakMat.opacity - dt * 2.5);
          }

          // 10-Level Adventure: Moving Platforms, Collapsing Platforms, Wind, Hazards, Enemies, Orbs, & Physical Portal
          if (modeRef.current === 'LEVEL_MATCH' && activeLevelWorld && !portalTriggered && !matchFinished) {
            const lvl = activeLevelWorld.levelDef;

            // Carry player smoothly on moving/sliding platforms + trigger collapsing platforms
            for (const obs of activeLevelWorld.obstacles) {
              if (standingColId && obs.collider && obs.collider.id === standingColId) {
                playerPos.x += obs.deltaX;
                playerPos.y += obs.deltaY;
                playerPos.z += obs.deltaZ;
                if (obs.spec.kind === 'collapsing_platform' && obs.collapseTimer <= 0 && obs.respawnTimer <= 0) {
                  obs.collapseTimer = 0.65;
                  audio3d.playPlatformCollapse();
                  setBanner('PLATFORM COLLAPSING — JUMP!', 1.0);
                }
              }

              // Wind zone drift
              if (obs.spec.kind === 'wind_zone') {
                const s = obs.spec;
                if (
                  Math.abs(playerPos.x - s.x) < s.w * 0.5 &&
                  Math.abs(playerPos.y - s.y) < s.h * 0.5 &&
                  Math.abs(playerPos.z - s.z) < s.d * 0.5
                ) {
                  const wx = lvl.windForce?.x ?? 5.5;
                  const wz = lvl.windForce?.z ?? 0;
                  playerVel.x += wx * dt;
                  playerVel.z += wz * dt;
                }
              }

              // Lethal hazard AABB overlap check
              if (obs.spec.lethal && obs.activeDangerBox && invulnTimer <= 0) {
                const db = obs.activeDangerBox;
                const hitX = Math.abs(playerPos.x - db.x) < db.w * 0.5 + 0.42;
                const hitY = playerPos.y + 1.85 > db.y - db.h * 0.5 && playerPos.y < db.y + db.h * 0.5;
                const hitZ = Math.abs(playerPos.z - db.z) < db.d * 0.5 + 0.42;
                if (hitX && hitY && hitZ) {
                  if (shieldTimer > 0 || shadowTimer > 0) {
                    invulnTimer = 0.7;
                    setBanner(`${heroPower.defenseLabel} DEFLECTED HAZARD!`, 1.1);
                  } else {
                    const dmgTaken = Math.max(10, Math.round(55 * (1 - heroPower.passiveDamageReduction)));
                    hp = Math.max(0, hp - dmgTaken);
                    invulnTimer = 0.95;
                    playerVel.y = 7.5;
                    audio3d.playHazardHit();
                    spawnBurst(playerPos.x, playerPos.y + 1.0, playerPos.z, '#EF4444', 14);
                    if (hp <= 0) {
                      matchFinished = true;
                      callbacksRef.current.onPlayerDefeat(false, 'Struck by a deadly obstacle hazard!');
                    } else {
                      setBanner(`HAZARD HIT! -${dmgTaken} HP`, 1.2);
                    }
                  }
                }
              }
            }

            // Void pit fall -> Game Over
            if (lvl.hasVoidPit && playerPos.y < -14) {
              hp = 0;
              matchFinished = true;
              audio3d.playHazardHit();
              callbacksRef.current.onPlayerDefeat(false, 'Fell into the abyss below!');
            }

            // Level collectible orbs & gems
            for (const col of activeLevelWorld.orbs) {
              if (col.collected) continue;
              col.mesh.rotation.y += dt * 2.4;
              col.mesh.position.y = col.baseY + Math.sin(elapsed * 3.1 + col.mesh.position.x) * 0.22;
              const dCol = Math.hypot(
                col.mesh.position.x - playerPos.x,
                col.mesh.position.y - (playerPos.y + 1.0),
                col.mesh.position.z - playerPos.z
              );
              if (dCol < 2.4) {
                col.collected = true;
                col.mesh.visible = false;
                orbsRun += 1;
                audio3d.playPickup();
                spawnBurst(col.mesh.position.x, col.mesh.position.y, col.mesh.position.z, lvl.accentColor, 8);
                callbacksRef.current.onCollectOrb(col.kind);
              }
            }

            // 6 Enemy types AI (Patrol + Aggro Chase + Contact Damage)
            for (const en of activeLevelWorld.enemies) {
              if (!en.alive) {
                en.koTimer -= dt;
                if (en.koTimer <= 0) {
                  en.alive = true;
                  en.hp = en.maxHp;
                  en.rig.group.visible = true;
                  en.rig.group.position.copy(en.origin);
                }
                continue;
              }
              if (en.attackCooldown > 0) en.attackCooldown -= dt;
              const ex = en.rig.group.position.x;
              const ez = en.rig.group.position.z;
              const dx = playerPos.x - ex;
              const dz = playerPos.z - ez;
              const distP = Math.hypot(dx, dz) || 1;
              const trapSlow =
                trapTimer > 0 &&
                Math.hypot(trapRing.position.x - ex, trapRing.position.z - ez) < 4.5
                  ? 0.25
                  : 1.0;

              const aggroVisible = distP < 16 && shadowTimer <= 0;
              if (aggroVisible) {
                en.rig.group.position.x += (dx / distP) * en.speed * trapSlow * dt;
                en.rig.group.position.z += (dz / distP) * en.speed * trapSlow * dt;
                en.rig.group.rotation.y = Math.atan2(dx, dz);
              } else {
                const patAng = elapsed * 0.9 + en.origin.z;
                en.rig.group.position.x = en.origin.x + Math.sin(patAng) * Math.min(3.5, en.patrolRadius * 0.5);
                en.rig.group.position.z = en.origin.z + Math.cos(patAng) * Math.min(3.5, en.patrolRadius * 0.5);
                en.rig.group.rotation.y = patAng;
              }
              en.rig.animate(elapsed, dt, aggroVisible);

              if (
                distP < 1.85 &&
                Math.abs(playerPos.y - en.rig.group.position.y) < 2.6 &&
                en.attackCooldown <= 0 &&
                invulnTimer <= 0
              ) {
                en.attackCooldown = 1.4;
                if (shieldTimer > 0 || shadowTimer > 0) {
                  setBanner(`${heroPower.defenseLabel} BLOCKED STRIKE!`, 1.0);
                } else {
                  const dmgTaken = Math.max(4, Math.round(en.damage * (1 - heroPower.passiveDamageReduction)));
                  hp = Math.max(0, hp - dmgTaken);
                  invulnTimer = 0.7;
                  audio3d.playHurt();
                  if (hp <= 0) {
                    matchFinished = true;
                    callbacksRef.current.onPlayerDefeat(false, 'Overrun by enemy forces!');
                  }
                }
              }
            }

            // Physical Collision with Final Animated Portal
            if (checkPortalTrigger(playerPos, lvl.portalPos, 3.6)) {
              portalTriggered = true;
              portalWarpTimer = 1.35;
              webAttached = false;
              webFlightActive = false;
              webCylinder.visible = false;
              webAnchorNode.visible = false;
              audio3d.playPortalTeleport();
              spawnBurst(lvl.portalPos.x, lvl.portalPos.y + 2.2, lvl.portalPos.z, lvl.portalGlowColor, 20);
              setBanner('PORTAL ENTERED — TELEPORTING TO NEXT STAGE!', 1.6);
            }
          }

          // Collectibles & Secret Cave Detection (City Match)
          if (modeRef.current === 'CITY_MATCH') {
            if (!secretFound) {
              const dSec = Math.hypot(
                playerPos.x - world.secretZoneCenter.x,
                playerPos.z - world.secretZoneCenter.z
              );
              if (dSec < 8.5) {
                secretFound = true;
                setBanner('SECRET MOUNTAIN CAVERN DISCOVERED! +GEMS', 3.0);
                callbacksRef.current.onCollectOrb('secret');
              }
            }

            for (const col of world.collectibles) {
              if (col.collected) continue;
              col.mesh.rotation.y += dt * 2.2;
              col.mesh.position.y = col.baseY + Math.sin(elapsed * 3 + col.mesh.position.x) * 0.25;
              const dCol = Math.hypot(
                col.mesh.position.x - playerPos.x,
                col.mesh.position.y - (playerPos.y + 1.0),
                col.mesh.position.z - playerPos.z
              );
              if (dCol < 2.35) {
                col.collected = true;
                col.mesh.visible = false;
                orbsRun += 1;
                audio3d.playPickup();
                spawnBurst(
                  col.mesh.position.x,
                  col.mesh.position.y,
                  col.mesh.position.z,
                  col.kind === 'orb' ? '#38BDF8' : '#F5C451',
                  8
                );
                callbacksRef.current.onCollectOrb(col.kind);
                setBanner(
                  col.kind === 'secret'
                    ? 'SECRET VAULT CRYSTAL CLAIMED!'
                    : `ENERGY COLLECTED (${orbsRun + dronesRun}/${matchTarget})`,
                  1.6
                );
              }
            }

            // Drone Patrol AI (City Match)
            for (const dr of world.drones) {
              if (!dr.alive) {
                dr.koTimer -= dt;
                if (dr.koTimer <= 0) {
                  dr.alive = true;
                  dr.hp = dr.maxHp;
                  dr.group.visible = true;
                }
                continue;
              }
              const t = elapsed + dr.phaseOffset;
              dr.group.position.x = dr.origin.x + Math.sin(t * 0.9) * 6;
              dr.group.position.z = dr.origin.z + Math.cos(t * 0.9) * 6;
              dr.group.position.y = dr.origin.y + Math.sin(t * 2.6) * 0.35;
              dr.group.rotation.y += dt * 1.4;
            }
          }

          // Match Victory Threshold Check (City Match)
          if (
            modeRef.current === 'CITY_MATCH' &&
            !matchFinished &&
            orbsRun + dronesRun >= matchTarget
          ) {
            matchFinished = true;
            victoryTimer = 2.4;
            audio3d.playVictory();
            const earnedCoins = 260 + orbsRun * 35 + dronesRun * 55;
            const earnedXp = 220 + orbsRun * 25 + dronesRun * 40;
            callbacksRef.current.onMatchVictory({
              orbs: orbsRun,
              drones: dronesRun,
              coins: earnedCoins,
              xp: earnedXp,
            });
          }

          // Boss Arena AI & Telegraphed Shockwave Attacks
          if (modeRef.current === 'BOSS_ARENA' && activeBossRig && bossRef.current) {
            const bDef = bossRef.current;
            if (!bossDefeatedFlag && !matchFinished) {
              const bx = activeBossRig.root.position.x;
              const bz = activeBossRig.root.position.z;
              const dx = playerPos.x - bx;
              const dz = playerPos.z - bz;
              const dist = Math.hypot(dx, dz) || 1;
              const trapSlow =
                trapTimer > 0 &&
                Math.hypot(trapRing.position.x - bx, trapRing.position.z - bz) < 4.5
                  ? 0.35
                  : 1.0;

              if (bossTelegraphTimer <= 0 && dist > 4.2) {
                activeBossRig.root.position.x += (dx / dist) * bDef.speed * trapSlow * dt;
                activeBossRig.root.position.z += (dz / dist) * bDef.speed * trapSlow * dt;
              }
              activeBossRig.root.rotation.y = Math.atan2(-dx, -dz);

              if (bossTelegraphTimer > 0) {
                bossTelegraphTimer -= dt;
                bossAttackRing.visible = true;
                bossAttackRing.position.set(bx, 0.9, bz);
                const pulse = 1 + (0.85 - bossTelegraphTimer) * 1.8;
                bossAttackRing.scale.setScalar(pulse);
                if (bossTelegraphTimer <= 0) {
                  bossRingExpandTimer = 0.65;
                  bossRingOrigin.set(bx, 0.9, bz);
                  if (dist < 10.5 && playerPos.y < 3.2 && invulnTimer <= 0) {
                    if (shieldTimer > 0 || shadowTimer > 0) {
                      setBanner(`${heroPower.defenseLabel} BLOCKED BOSS ATTACK!`, 1.2);
                    } else {
                      const dmgTaken = Math.max(6, Math.round(bDef.attackDamage * (1 - heroPower.passiveDamageReduction)));
                      hp = Math.max(0, hp - dmgTaken);
                      invulnTimer = 0.9;
                      audio3d.playHurt();
                      if (hp <= 0) {
                        matchFinished = true;
                        callbacksRef.current.onPlayerDefeat(true);
                      }
                    }
                  }
                }
              } else {
                bossAttackTimer -= dt * trapSlow;
                if (bossAttackTimer <= 0 && dist < 13) {
                  bossTelegraphTimer = 0.85;
                  bossAttackTimer = bDef.attackInterval;
                } else if (bossRingExpandTimer > 0) {
                  bossRingExpandTimer -= dt;
                  bossAttackRing.visible = true;
                  bossAttackRing.position.copy(bossRingOrigin);
                  bossAttackRing.scale.setScalar(2.6 + (0.65 - bossRingExpandTimer) * 8);
                  if (bossRingExpandTimer <= 0) bossAttackRing.visible = false;
                } else {
                  bossAttackRing.visible = false;
                }
              }
            }
            activeBossRig.animate(
              elapsed,
              dt,
              bossTelegraphTimer > 0,
              bossDefeatedFlag
            );
          }

          // 1v1 PvP Duel Arena AI (Rival Hero Spider)
          if (modeRef.current === 'PVP_ARENA' && activePvpRig && pvpOpponentRef.current) {
            if (pvpFightAnim > 0) pvpFightAnim = Math.max(0, pvpFightAnim - dt);
            if (!pvpDefeatedFlag && !matchFinished) {
              const rx = activePvpRig.root.position.x;
              const rz = activePvpRig.root.position.z;
              const dx = playerPos.x - rx;
              const dz = playerPos.z - rz;
              const dist = Math.hypot(dx, dz) || 1;
              const oppSpd = pvpOpponentRef.current.isMaskedCreator ? 11.5 : 8.5;
              const trapSlow =
                trapTimer > 0 &&
                Math.hypot(trapRing.position.x - rx, trapRing.position.z - rz) < 4.5
                  ? 0.35
                  : 1.0;

              let moving = false;
              if (dist > 3.2) {
                activePvpRig.root.position.x += (dx / dist) * oppSpd * trapSlow * dt;
                activePvpRig.root.position.z += (dz / dist) * oppSpd * trapSlow * dt;
                moving = true;
              }
              activePvpRig.root.rotation.y = Math.atan2(-dx, -dz);

              pvpAttackCooldown -= dt * trapSlow;
              if (dist < 4.2 && pvpAttackCooldown <= 0) {
                pvpAttackCooldown = 1.45;
                pvpFightAnim = 0.38;
                const oppDmg = pvpOpponentRef.current.isMaskedCreator ? 24 : 15;
                if (invulnTimer <= 0) {
                  if (shieldTimer > 0 || shadowTimer > 0) {
                    setBanner(`${heroPower.defenseLabel} BLOCKED PVP STRIKE!`, 1.0);
                  } else {
                    const dmgTaken = Math.max(5, Math.round(oppDmg * (1 - heroPower.passiveDamageReduction)));
                    hp = Math.max(0, hp - dmgTaken);
                    invulnTimer = 0.65;
                    audio3d.playHurt();
                    spawnBurst(playerPos.x, playerPos.y + 1.2, playerPos.z, '#FB7185', 8);
                    if (hp <= 0) {
                      matchFinished = true;
                      callbacksRef.current.onPlayerDefeat(
                        false,
                        `${pvpOpponentRef.current.isMaskedCreator ? 'ADMIN' : pvpOpponentRef.current.name} defeated you in 1v1 PvP!`
                      );
                    }
                  }
                }
              }

              const pvpAnim: SpiderAnimState = pvpFightAnim > 0 ? 'fight' : moving ? 'sprint' : 'idle';
              activePvpRig.animate(pvpAnim, elapsed, dt, moving ? 1.0 : 0, false, false);
            } else {
              activePvpRig.animate(pvpDefeatedFlag ? 'defeat' : 'victory', elapsed, dt, 0, false, false);
            }
          }

          // Determine Hero Animation State + Aerodynamic Banking + Ant-Man Pym Scale
          const glideActiveNow = !grounded && !touchingWall && !webAttached && keys.has(kb.jump);
          const isFlyingNow =
            !grounded &&
            !touchingWall &&
            !webAttached &&
            (heroPower.freeFlight || airLaunchTimer > 0 || horizSpd > 13.5 || (glideActiveNow && horizSpd > 7));

          if (hp <= 0) animState = 'defeat';
          else if (victoryTimer > 0) animState = 'victory';
          else if (entranceTimer > 0) animState = 'entrance';
          else if (fightTimer > 0) animState = 'fight';
          else if (inCar && appliedVehicleKind === 'motorcycle') animState = 'motorcycle';
          else if (dodgeTimer > 0) animState = 'dodge';
          else if (skillAnimTimer > 0) animState = 'skill';
          else if (webAttached) animState = 'webSwing';
          else if (webFlightActive) animState = 'webShoot';
          else if (touchingWall && !grounded) animState = 'wallClimb';
          else if (isFlyingNow) animState = 'webFly';
          else if (!grounded) animState = playerVel.y > 0.5 ? (jumpsUsed > 1 ? 'doubleJump' : 'jump') : 'fall';
          else if (landTimer > 0) animState = 'land';
          else if (horizSpd > 13.5) animState = 'sprint';
          else if (horizSpd > 7.5) animState = 'run';
          else if (horizSpd > 0.8) animState = 'walk';
          else animState = 'idle';

          // Compute character turn banking during flight & high-speed swings
          const latVel = playerVel.x * Math.cos(playerYaw) - playerVel.z * Math.sin(playerYaw);
          const targetBank =
            isFlyingNow || webAttached ? THREE.MathUtils.clamp(-latVel * 0.025, -0.42, 0.42) : 0;
          playerBank = THREE.MathUtils.damp(playerBank, targetBank, 8, dt);

          spider.root.position.set(playerPos.x, playerPos.y, playerPos.z);
          spider.root.rotation.y = playerYaw;
          spider.root.rotation.z = playerBank;
          if (!portalTriggered) {
            const desiredHeroScale = shrinkTimer > 0 ? 0.48 : giantTimer > 0 ? 2.05 : 1.0;
            const curS = spider.root.scale.x;
            const nextS = THREE.MathUtils.lerp(curS, desiredHeroScale, Math.min(1, dt * 8));
            spider.root.scale.setScalar(nextS);
          }
          // Project grounded contact shadow to ground height beneath hero
          const belowFloor = curGroundYAt(playerPos.x, playerPos.z);
          const heightAboveFloor = Math.max(0, playerPos.y - belowFloor);
          spider.contactShadow.position.y = -heightAboveFloor + 0.03;
          const shScale = Math.max(0.45, 1.0 - heightAboveFloor * 0.03);
          spider.contactShadow.scale.setScalar(shScale);

          const actionFlags: HeroActionFlags3D = {
            clawExtend: clawSurgeTimer > 0 ? 1 : fightTimer > 0 ? 0.85 : 0,
            hideCapShield: capShieldTimer > 0,
            hideMjolnir: mjolnirTimer > 0,
            venomTongue: fightTimer > 0 || venomTendrilsTimer > 0 ? 1 : 0.25,
            heatVisionGlow: heatVisionTimer > 0 ? 1 : 0,
          };
          spider.animate(
            animState,
            elapsed,
            dt,
            Math.min(1.4, horizSpd / 16),
            shieldTimer > 0,
            shadowTimer > 0,
            ghostTransformed,
            actionFlags
          );

          // Third-Person Camera with Dynamic Speed FOV, Exponential Damping, Bank Tilt & Pull-In Raycast
          const targetFov = THREE.MathUtils.clamp(
            58 + Math.max(0, horizSpd - 10) * 0.72 + (inCar ? 5.5 : webAttached ? 4.5 : isFlyingNow ? 6.5 : 0),
            58,
            82
          );
          const nextFov = THREE.MathUtils.damp(camera.fov, targetFov, 5.5, dt);
          if (Math.abs(nextFov - camera.fov) > 0.05) {
            camera.fov = nextFov;
            camera.updateProjectionMatrix();
          }

          const camDist = inCar ? 11.4 : isFlyingNow || webAttached ? 10.2 : 9.2;
          const camHeight = inCar ? 4.0 : isFlyingNow ? 3.2 : 3.6;
          tmpLookAt.set(
            playerPos.x + playerVel.x * 0.045,
            playerPos.y + (inCar ? 1.55 : 1.65),
            playerPos.z + playerVel.z * 0.045
          );
          const useYaw = inCar ? carYaw + (camYaw - playerYaw) * 0.2 : camYaw;
          const offX = Math.sin(useYaw) * Math.cos(camPitch) * camDist;
          const offY = Math.sin(camPitch) * camDist + camHeight * 0.45;
          const offZ = Math.cos(useYaw) * Math.cos(camPitch) * camDist;
          tmpCamPos.set(tmpLookAt.x + offX, Math.max(0.8, tmpLookAt.y + offY), tmpLookAt.z + offZ);

          tmpOrigin.copy(tmpLookAt);
          tmpDir.copy(tmpCamPos).sub(tmpOrigin);
          const desiredDist = tmpDir.length();
          if (desiredDist > 0.1) {
            raycaster.set(tmpOrigin, tmpDir.normalize());
            raycaster.far = desiredDist;
            const camHits = raycaster.intersectObjects(curRaycastTargets, false);
            if (camHits.length > 0 && camHits[0].distance < desiredDist - 0.6) {
              const safeDist = Math.max(2.6, camHits[0].distance - 0.5);
              tmpCamPos.copy(tmpOrigin).addScaledVector(tmpDir, safeDist);
            }
          }
          camera.position.lerp(tmpCamPos, 1 - Math.exp(-10 * dt));
          camera.lookAt(tmpLookAt);
          camBank = THREE.MathUtils.damp(camBank, playerBank * 0.18, 6, dt);
          camera.rotateZ(camBank);
        }

        if (!contextLost) {
          const skip60Cap =
            !isSoftwareGl &&
            st.fpsMode === '60' &&
            nowMs - lastRenderMs < 15.8;
          if (!skip60Cap) {
            lastRenderMs = nowMs;
            const useBloom =
              !isSoftwareGl &&
              composer !== null &&
              (st.bloom ?? true) &&
              st.graphicsQuality !== 'low';
            if (useBloom && composer) {
              composer.render();
            } else {
              renderer.render(scene, camera);
            }
            fpsFrames += 1;
          }
        }

        const fpsElapsed = nowMs - fpsWindowStart;
        if (fpsElapsed >= 500) {
          measuredFps = Math.max(1, Math.round((fpsFrames * 1000) / fpsElapsed));
          fpsFrames = 0;
          fpsWindowStart = nowMs;
        }

        // Throttled HUD Snapshot (max ~12Hz)
        if (nowMs - lastHudPush > 82) {
          lastHudPush = nowMs;
          const activeLvlDef = modeRef.current === 'LEVEL_MATCH' ? levelRef.current : null;
          const portalDist = activeLvlDef
            ? Math.round(
                Math.hypot(
                  activeLvlDef.portalPos.x - playerPos.x,
                  activeLvlDef.portalPos.z - playerPos.z
                )
              )
            : null;
          const pullingNow = keys.has(curSave.settings.keyBindings?.interact || 'KeyE') || manualPullRef.current;
          const hSpeed = Math.hypot(playerVel.x, playerVel.z);
          const activeSkinDef = SKIN_BY_ID[curSave.equippedSkinId];
          const hudHeroPower = getHeroPowerProfile(curSave.equippedSkinId, activeSkinDef?.variant);
          const glideHudActive = !grounded && !touchingWall && !webAttached && keys.has(kb.jump);
          const flyingHudNow =
            !grounded &&
            !touchingWall &&
            !webAttached &&
            (hudHeroPower.freeFlight || airLaunchTimer > 0 || hSpeed > 13.5 || (glideHudActive && hSpeed > 7));
          const movementStyle = portalTriggered
            ? 'PORTAL WARP'
            : inCar
              ? appliedVehicleKind === 'motorcycle'
                ? 'HELLCYCLE MOTO'
                : 'CAR DRIVING'
              : shrinkTimer > 0
                ? 'PYM TINY (0.48x)'
                : giantTimer > 0
                  ? 'GIANT-MAN (2.05x)'
                  : webAttached && pullingNow
                    ? 'WEB PULLING'
                    : webAttached && hSpeed > 18
                      ? 'HIGH-SPEED SWING'
                      : webAttached
                        ? 'WEB SWINGING'
                        : hudHeroPower.freeFlight && !grounded
                          ? 'POWERED FLIGHT'
                          : flyingHudNow && glideHudActive
                            ? 'WEB-WINGS GLIDE'
                            : flyingHudNow
                              ? 'HERO FLIGHT'
                              : touchingWall && !grounded
                                ? 'WALL CLIMB'
                                : grounded && hSpeed > 22
                                  ? 'SPEED FORCE SPRINT'
                                  : grounded && hSpeed > 13.5
                                    ? 'SPRINTING'
                                    : 'GROUNDED';
          const eqWeapon = WEAPON_BY_ID[curSave.equippedWeaponId || WEAPON_CATALOG[0].id] || WEAPON_CATALOG[0];
          const eqWeaponLvl = curSave.weaponLevels?.[eqWeapon.id] || 1;
          const eqWeaponDmg = computeWeaponDamage(eqWeapon.baseDamage, eqWeaponLvl, curSave.level);
          const eqCar = CAR_BY_ID[appliedCarId] || CAR_CATALOG[0];
          const ghostSkinNow = isGhostRiderSkin(curSave.equippedSkinId, activeSkinDef?.variant);
          callbacksRef.current.onHudUpdate({
            hp,
            maxHp,
            shieldTimer,
            shadowTimer,
            ultTimer,
            dashCooldown,
            strikeCooldown,
            trapCooldown,
            shieldCooldown,
            shadowCooldown,
            ultCooldown,
            webAttached,
            webPulling: pullingNow,
            activeDirection: dirRef.current,
            matchScore: orbsRun + dronesRun,
            matchTarget,
            orbsRun,
            dronesRun,
            bossHp,
            bossMaxHp,
            bossTelegraph: bossTelegraphTimer > 0,
            pvpOpponentHp: pvpOppHp,
            pvpOpponentMaxHp: pvpOppMaxHp,
            pvpOpponentName: pvpOpponentRef.current
              ? pvpOpponentRef.current.isMaskedCreator
                ? 'ADMIN'
                : pvpOpponentRef.current.name
              : null,
            timePhase,
            secretFound,
            animState,
            movementStyle,
            isFlying: flyingHudNow,
            altitude: Math.max(0, Math.round(playerPos.y)),
            speedKmh: Math.round(hSpeed * 3.6),
            bannerText,
            levelId: activeLvlDef ? activeLvlDef.id : null,
            levelName: activeLvlDef ? activeLvlDef.name : null,
            portalDistance: portalDist,
            warpingPortal: portalTriggered,
            fps: measuredFps,
            carSpawned,
            inCar,
            carSpeedKmh: Math.round(Math.abs(carSpeed) * 3.6),
            carName: ghostSkinNow ? 'Hellcycle Flame Chopper' : eqCar.name,
            equippedWeaponId: eqWeapon.id,
            equippedWeaponName: eqWeapon.name,
            equippedWeaponLevel: eqWeaponLvl,
            equippedWeaponDamage: eqWeaponDmg,
            heroName:
              ghostSkinNow && !ghostTransformed
                ? 'Johnny Blaze (Human)'
                : activeSkinDef?.name || 'Spider Hero',
            heroArchetype:
              ghostSkinNow && !ghostTransformed
                ? 'HUMAN FORM · PRESS K TO MUTATE'
                : hudHeroPower.archetypeLabel,
            heroFreeFlight: hudHeroPower.freeFlight,
            heroHasBombs: hudHeroPower.hasExplosiveBomb,
            heroCanShootWeb: hudHeroPower.canShootWeb,
            heroSignatureKind: hudHeroPower.signatureKind,
            heroSpeedMult: hudHeroPower.runSpeedMult,
            heroArmorPct: Math.round(hudHeroPower.passiveDamageReduction * 100),
            heroRegenPerSec: hudHeroPower.passiveRegenPerSec,
            heroPrimaryLabel: hudHeroPower.primaryLabel,
            heroDefenseLabel: hudHeroPower.defenseLabel,
            heroUtilityLabel: hudHeroPower.utilityLabel,
            heroUltLabel: hudHeroPower.ultLabel,
            heroTransformed: ghostTransformed,
            isMotorcycle: ghostSkinNow,
          });
        }

        afterDraw(tick);
      };

      requestAnimationFrame(tick);

      return () => {
        running = false;
        renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
        renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
        window.removeEventListener('pointerdown', onPointerDown);
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
        window.removeEventListener('contextmenu', onContextMenu);
        window.removeEventListener('resize', onResize);
        if (activeLevelWorld) activeLevelWorld.dispose();
        if (activeCarRig) activeCarRig.dispose();
        boltGeo.dispose();
        weaponBolts.forEach((b) => b.mat.dispose());
        bombBlastGeo.dispose();
        bombBlastMat.dispose();
        chainLinkGeo.dispose();
        chainCoreGeo.dispose();
        chainFlameMat1.dispose();
        chainFlameMat2.dispose();
        mjolnirProjMat.dispose();
        mjolnirHandleMat.dispose();
        mjolnirGlowMat.dispose();
        thorBoltGeo.dispose();
        thorBoltMat.dispose();
        capShieldProjGeo.dispose();
        capShieldProjMat.dispose();
        beamCylGeo.dispose();
        heatLaserMat.dispose();
        mindLaserMat.dispose();
        hulkSpikeGeo.dispose();
        hulkSpikeMat.dispose();
        pantherSlashGeo.dispose();
        pantherSlashMat.dispose();
        strangePortalRingMat.dispose();
        venomSpikeGeo.dispose();
        venomSpikeMat.dispose();
        thanosSnapMat.dispose();
        world.dispose();
        textures.dispose();
        skyTex.dispose();
        skyDomeGeo.dispose();
        skyDomeMat.dispose();
        sunDiscGeo.dispose();
        sunDiscMat.dispose();
        envRT.dispose();
        webMat.dispose();
        weatherGeo.dispose();
        weatherMat.dispose();
        rainGeo.dispose();
        rainMat.dispose();
        burstGeo.dispose();
        burstMat.dispose();
        streakGeo.dispose();
        streakMat.dispose();
        sparkTex.dispose();
        venomShockGeo.dispose();
        venomShockMat.dispose();
        if (bloomPass) bloomPass.dispose();
        if (composer) composer.dispose();
        renderer.dispose();
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      };
    }, []);

    return (
      <div
        ref={mountRef}
        className="fixed inset-0 z-0 overflow-hidden bg-[#060912] select-none"
        data-testid="spider-world-3d-canvas"
      />
    );
  }
);
