import * as THREE from 'three';
import { CityCollider, SeasonTheme } from '../types/spider3d';
import {
  createInfiniteNycStream,
  InfiniteNycStreamManager,
} from './infiniteNycChunks';
import {
  BROOKLYN_BRIDGE_SPEC,
  buildBrooklynBridge3D,
  buildNycSkyscraper3D,
  buildStatueOfLiberty3D,
  CENTRAL_PARK_SPEC,
  createNycTextures,
  NYC_SKYSCRAPER_SPECS,
  STATUE_OF_LIBERTY_SPEC,
} from './nycLandmarks';
import {
  getTrafficVehicleWorldXY,
  NYC_LANE_BY_ID,
  NYC_ROAD_CORRIDORS,
  stepNycTrafficVehicles,
  TrafficVehicleState,
} from './nycTraffic';
import { getSeasonPalette, ProceduralTextureSet } from './proceduralModels';

export interface WorldCollectible {
  id: string;
  mesh: THREE.Mesh;
  baseY: number;
  collected: boolean;
  kind: 'orb' | 'gem' | 'secret';
}

export interface CityEnemyDrone {
  id: string;
  group: THREE.Group;
  origin: THREE.Vector3;
  hp: number;
  maxHp: number;
  phaseOffset: number;
  koTimer: number;
  alive: boolean;
}

export interface CityVehicle3D {
  id: string;
  group: THREE.Group;
  state: TrafficVehicleState;
  wheels: THREE.Mesh[];
}

export interface BuiltWorld3D {
  worldGroup: THREE.Group;
  colliders: CityCollider[];
  raycastTargets: THREE.Object3D[];
  getActiveColliders: () => CityCollider[];
  getActiveRaycastTargets: () => THREE.Object3D[];
  collectibles: WorldCollectible[];
  drones: CityEnemyDrone[];
  vehicles: CityVehicle3D[];
  seasonalDecorGroup: THREE.Group;
  cloudsGroup: THREE.Group;
  fireworksAnchors: THREE.Vector3[];
  secretZoneCenter: THREE.Vector3;
  bossArenaCenter: THREE.Vector3;
  groundYAt: (x: number, z: number) => number;
  applySeason: (season: SeasonTheme) => void;
  updateWorld: (elapsed: number, dt: number, playerX?: number, playerZ?: number) => void;
  dispose: () => void;
}

export function buildCityWorld(
  textures: ProceduralTextureSet,
  initialSeason: SeasonTheme
): BuiltWorld3D {
  const worldGroup = new THREE.Group();
  const colliders: CityCollider[] = [];
  const raycastTargets: THREE.Object3D[] = [];
  const collectibles: WorldCollectible[] = [];
  const drones: CityEnemyDrone[] = [];
  const vehicles: CityVehicle3D[] = [];
  const disposableGeos: THREE.BufferGeometry[] = [];
  const disposableMats: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposableGeos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposableMats.push(m);
    return m;
  };

  const nycTex = createNycTextures(textures.roadAsphaltMap.anisotropy || 4);
  const pal = getSeasonPalette(initialSeason);
  const getManhattanConcrete = (s: SeasonTheme): string =>
    s === 'WINTER' || s === 'NEW_YEAR'
      ? '#8EA2BA'
      : s === 'AUTUMN'
        ? '#7D766D'
        : '#758294';

  // 1. Core Manhattan Island Ground (x: -41..108, z: -180..180) + North/South Harbor Shores
  const groundMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: getManhattanConcrete(initialSeason),
      map: textures.groundDetailMap,
      roughness: 0.88,
      metalness: 0.05,
    })
  );
  const manhattanGround = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(149, 360)), groundMat);
  manhattanGround.rotation.x = -Math.PI / 2;
  manhattanGround.position.set(33.5, 0, 0);
  manhattanGround.receiveShadow = true;
  worldGroup.add(manhattanGround);
  raycastTargets.push(manhattanGround);

  // North Shore (-108..-41, z: -180..-108) & South Shore (-108..-41, z: 72..180) framing NY Harbor seamlessly
  const southShore = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(67, 108)), groundMat);
  southShore.rotation.x = -Math.PI / 2;
  southShore.position.set(-74.5, 0, 126);
  southShore.receiveShadow = true;
  const northShore = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(67, 72)), groundMat);
  northShore.rotation.x = -Math.PI / 2;
  northShore.position.set(-74.5, 0, -144);
  northShore.receiveShadow = true;
  worldGroup.add(southShore, northShore);
  raycastTargets.push(southShore, northShore);

  // 2. New York Harbor & Hudson River Basin (x: -108..-41, z: -108..72)
  const seabedMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#0C4A6E', roughness: 0.92 })
  );
  const seabed = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(67, 180)), seabedMat);
  seabed.rotation.x = -Math.PI / 2;
  seabed.position.set(-74.5, -1.6, -18);
  worldGroup.add(seabed);

  const harborWaterMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: '#7DD3FC',
      map: nycTex.harborWaterMap,
      roughness: 0.14,
      metalness: 0.18,
      clearcoat: 0.9,
      transparent: true,
      opacity: 0.92,
    })
  );
  const harborWater = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(67, 180)), harborWaterMat);
  harborWater.rotation.x = -Math.PI / 2;
  harborWater.position.set(-74.5, -0.36, -18);
  harborWater.receiveShadow = true;
  worldGroup.add(harborWater);

  // East Manhattan & West Brooklyn/DUMBO Granite Seawall Embankments
  const seawallMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#FFFFFF',
      map: nycTex.graniteMap,
      bumpMap: nycTex.graniteBumpMap,
      bumpScale: 0.22,
      roughness: 0.82,
    })
  );
  const seawallEast = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.2, 2.2, 180)), seawallMat);
  seawallEast.position.set(-41, -0.9, -18);
  seawallEast.receiveShadow = true;
  const seawallWest = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.2, 2.2, 180)), seawallMat);
  seawallWest.position.set(-108, -0.9, -18);
  seawallWest.receiveShadow = true;
  worldGroup.add(seawallEast, seawallWest);

  // Battery Park / Liberty Island Walkable Granite Ferry Causeway
  const pierDeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(22, 0.7, 7.6)), seawallMat);
  pierDeck.position.set(-49, -0.05, STATUE_OF_LIBERTY_SPEC.z);
  pierDeck.receiveShadow = true;
  worldGroup.add(pierDeck);
  raycastTargets.push(pierDeck);

  // 3. Exact Manhattan Grid Paved Roads (100% aligned with NYC_ROAD_CORRIDORS!)
  const roadMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#D4DCE8',
      map: textures.roadAsphaltMap,
      roughness: 0.92,
      metalness: 0.02,
    })
  );
  const zebraMat = trackMat(new THREE.MeshBasicMaterial({ color: '#F1F5F9' }));
  const lampPoleMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#1E293B', metalness: 0.8, roughness: 0.28 })
  );
  const lampGlowMat = trackMat(new THREE.MeshBasicMaterial({ color: '#FEF08A' }));

  for (const r of NYC_ROAD_CORRIDORS) {
    const len = r.maxSpan - r.minSpan;
    const mid = (r.minSpan + r.maxSpan) * 0.5;
    const roadMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(r.width, len)), roadMat);
    if (r.axis === 'z') {
      roadMesh.rotation.set(-Math.PI / 2, 0, 0);
      roadMesh.position.set(r.center, 0.026, mid);
    } else {
      // rotation.set(-PI/2, 0, PI/2) maps local width -> Z and local len -> X strictly along cross-streets!
      roadMesh.rotation.set(-Math.PI / 2, 0, Math.PI / 2);
      roadMesh.position.set(mid, 0.032, r.center);
    }
    roadMesh.receiveShadow = true;
    worldGroup.add(roadMesh);
  }

  // White Zebra Crosswalk Stripes & Gooseneck NYC Streetlamps along 5th Ave & 42nd St
  const zebraGeo = trackGeo(new THREE.PlaneGeometry(0.65, 2.5));
  for (const iz of [0, -24, -56, 40]) {
    for (const sx of [-4.5, -2.7, -0.9, 0.9, 2.7, 4.5]) {
      const z1 = new THREE.Mesh(zebraGeo, zebraMat);
      z1.rotation.x = -Math.PI / 2;
      z1.position.set(sx, 0.04, iz - 7.5);
      const z2 = z1.clone();
      z2.position.z = iz + 7.5;
      worldGroup.add(z1, z2);
    }
  }
  const lampPostGeo = trackGeo(new THREE.CylinderGeometry(0.09, 0.14, 5.2, 8));
  const lampArmGeo = trackGeo(new THREE.BoxGeometry(1.1, 0.1, 0.1));
  const lampBulbGeo = trackGeo(new THREE.SphereGeometry(0.24, 8, 8));
  for (let lz = -72; lz <= 60; lz += 22) {
    for (const side of [-1, 1]) {
      if (Math.abs(lz) < 8 || Math.abs(lz + 24) < 8 || Math.abs(lz + 56) < 8) continue;
      const lp = new THREE.Group();
      lp.position.set(side * 7.8, 0, lz);
      const pole = new THREE.Mesh(lampPostGeo, lampPoleMat);
      pole.position.y = 2.6;
      const arm = new THREE.Mesh(lampArmGeo, lampPoleMat);
      arm.position.set(-side * 0.5, 5.15, 0);
      const bulb = new THREE.Mesh(lampBulbGeo, lampGlowMat);
      bulb.position.set(-side * 0.95, 5.05, 0);
      lp.add(pole, arm, bulb);
      worldGroup.add(lp);
    }
  }

  // NYC Subway Entrance Canopies, Open Iron Guardrails & Illuminated Green Globes
  const subwayGreenMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#10B981', emissive: '#059669', emissiveIntensity: 1.15 })
  );
  const darkIronMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.72, roughness: 0.34 })
  );
  const stairWellMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#0F172A', roughness: 0.9 })
  );
  for (const [sx, sz] of [
    [-10.4, 10.6],
    [10.4, -10.6],
    [-10.4, -33],
    [10.4, 22],
  ]) {
    const subGrp = new THREE.Group();
    subGrp.position.set(sx, 0, sz);
    const baseRim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.1, 0.18, 3.6)), stairWellMat);
    baseRim.position.y = 0.09;
    const railL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.9, 3.6)), darkIronMat);
    railL.position.set(-0.98, 0.52, 0);
    const railR = railL.clone();
    railR.position.x = 0.98;
    const railBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.08, 0.9, 0.12)), darkIronMat);
    railBack.position.set(0, 0.52, -1.75);
    const signBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.1, 0.34, 0.18)), subwayGreenMat);
    signBar.position.set(0, 2.35, 1.78);
    const postL = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.1, 2.6, 8)), darkIronMat);
    postL.position.set(-0.95, 1.3, 1.78);
    const postR = postL.clone();
    postR.position.x = 0.95;
    const globe = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.28, 10, 8)), subwayGreenMat);
    globe.position.set(0.95, 2.75, 1.78);
    subGrp.add(baseRim, railL, railR, railBack, signBar, postL, postR, globe);
    worldGroup.add(subGrp);
  }

  // 4. 1-to-1 Photorealistic Iconic NYC Skyscrapers (One WTC, Empire State, Chrysler, Flatiron, 30 Rock, 432 Park, Times Square Canyon)
  const windowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: nycTex.modernGlassMap,
      bumpMap: nycTex.facadeBumpMap,
      bumpScale: 0.18,
      roughness: 0.22,
      metalness: 0.58,
      emissive: '#0C4A6E',
      emissiveIntensity: 0.25,
    })
  );
  const concreteMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.78, metalness: 0.15 })
  );
  const beaconMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#F59E0B',
      emissive: '#F59E0B',
      emissiveIntensity: 1.2,
    })
  );

  const landmarkCtx = { trackGeo, trackMat, colliders, raycastTargets };
  for (const b of NYC_SKYSCRAPER_SPECS) {
    const skyGrp = buildNycSkyscraper3D(b, landmarkCtx, nycTex, windowMat);
    worldGroup.add(skyGrp);
  }

  // 5. 1-to-1 Proportion STATUE OF LIBERTY on Liberty Island
  const libertyResult = buildStatueOfLiberty3D(landmarkCtx, nycTex);
  worldGroup.add(libertyResult.group);

  // 6. Brooklyn Bridge spanning New York Harbor at z = 24
  const brooklynBridgeGrp = buildBrooklynBridge3D(landmarkCtx, nycTex);
  worldGroup.add(brooklynBridgeGrp);

  // 7. Central Park (East Manhattan x = 42..98, z = -90..12)
  const cpSpec = CENTRAL_PARK_SPEC;
  const parkTurfColor =
    initialSeason === 'WINTER' || initialSeason === 'NEW_YEAR'
      ? '#CBD5E1'
      : initialSeason === 'AUTUMN'
        ? '#D97706'
        : '#15803D';
  const parkLawnMat = trackMat(
    new THREE.MeshStandardMaterial({ color: parkTurfColor, roughness: 0.9, metalness: 0.02 })
  );
  const parkMinX = Math.max(cpSpec.minX, 41);
  const parkW = cpSpec.maxX - parkMinX;
  const parkD = cpSpec.maxZ - cpSpec.minZ;
  const parkLawn = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(parkW, parkD)), parkLawnMat);
  parkLawn.rotation.x = -Math.PI / 2;
  parkLawn.position.set((parkMinX + cpSpec.maxX) * 0.5, 0.03, (cpSpec.minZ + cpSpec.maxZ) * 0.5);
  parkLawn.receiveShadow = true;
  worldGroup.add(parkLawn);

  const cpLake = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(11.5, 24)),
    harborWaterMat
  );
  cpLake.rotation.x = -Math.PI / 2;
  cpLake.scale.set(1.2, 1.5, 1);
  cpLake.position.set(cpSpec.pondCenter.x, 0.05, cpSpec.pondCenter.z);
  worldGroup.add(cpLake);

  const fountainGrp = new THREE.Group();
  fountainGrp.position.set(cpSpec.fountainCenter.x, 0, cpSpec.fountainCenter.z);
  const fBasin = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(5.2, 5.6, 0.9, 18)), seawallMat);
  fBasin.position.y = 0.45;
  const fWater = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(4.6, 4.6, 0.95, 18)), harborWaterMat);
  fWater.position.y = 0.48;
  const fSpire = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.45, 0.85, 3.2, 12)), seawallMat);
  fSpire.position.y = 1.8;
  const fBowl = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.9, 0.6, 0.5, 14)), seawallMat);
  fBowl.position.y = 2.6;
  fountainGrp.add(fBasin, fWater, fSpire, fBowl);
  worldGroup.add(fountainGrp);

  // 8. Secret Hudson Vault Cavern (-72, 0, -64)
  const secretZoneCenter = new THREE.Vector3(-72, 0, -64);
  const caveMat = trackMat(new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.9 }));
  const crystalMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#2DD4BF',
      emissive: '#14B8A6',
      emissiveIntensity: 1.0,
      roughness: 0.15,
      metalness: 0.4,
    })
  );
  const caveIsland = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(11, 13, 1.2, 14)), caveMat);
  caveIsland.position.set(-72, 0.1, -64);
  const caveArchL = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(6.0, 0)), caveMat);
  caveArchL.position.set(-78, 4.2, -64);
  const caveArchR = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(6.0, 0)), caveMat);
  caveArchR.position.set(-66, 4.2, -64);
  const caveRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(13, 3.2, 11)), caveMat);
  caveRoof.position.set(-72, 8.8, -64);
  const treasureCrystal = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(1.8, 0)), crystalMat);
  treasureCrystal.position.set(-72, 2.2, -64);
  worldGroup.add(caveIsland, caveArchL, caveArchR, caveRoof, treasureCrystal);
  raycastTargets.push(caveIsland, caveRoof, caveArchL, caveArchR);

  // 9. Dedicated Boss Arena at (0, 0, 108)
  const bossArenaCenter = new THREE.Vector3(0, 0, 108);
  const arenaFloorMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.45, metalness: 0.5 })
  );
  const arenaFloor = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(30, 32, 0.8, 36)), arenaFloorMat);
  arenaFloor.position.set(0, 0.4, 108);
  arenaFloor.receiveShadow = true;
  const arenaGlowRing = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(27.5, 29.2, 48)),
    trackMat(
      new THREE.MeshBasicMaterial({
        color: '#F5C451',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.7,
      })
    )
  );
  arenaGlowRing.rotation.x = -Math.PI / 2;
  arenaGlowRing.position.set(0, 0.83, 108);
  worldGroup.add(arenaFloor, arenaGlowRing);
  raycastTargets.push(arenaFloor);

  for (let i = 0; i < 8; i++) {
    const ang = (Math.PI * 2 * i) / 8 + Math.PI / 8;
    const px = Math.cos(ang) * 26;
    const pz = 108 + Math.sin(ang) * 26;
    const pillar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.4, 1.8, 18, 10)), concreteMat);
    pillar.position.set(px, 9, pz);
    pillar.castShadow = true;
    const cap = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(1.4, 0)), beaconMat);
    cap.position.set(px, 18.8, pz);
    worldGroup.add(pillar, cap);
    raycastTargets.push(pillar);
    colliders.push({
      id: `arena_pillar_${i}`,
      x: px,
      y: 0,
      z: pz,
      w: 3.0,
      h: 18,
      d: 3.0,
      climbable: true,
      kind: 'pillar',
    });
  }

  // 10. Central Park & Liberty Island Leafy Trees
  const treeCount = 46;
  const trunkMat = trackMat(new THREE.MeshStandardMaterial({ color: '#5C3A21', roughness: 0.9 }));
  const foliageMat = trackMat(new THREE.MeshStandardMaterial({ color: pal.foliageColor, roughness: 0.72 }));
  const trunkInst = new THREE.InstancedMesh(
    trackGeo(new THREE.CylinderGeometry(0.32, 0.46, 3.0, 8)),
    trunkMat,
    treeCount
  );
  const crownInst = new THREE.InstancedMesh(
    trackGeo(new THREE.DodecahedronGeometry(2.35, 1)),
    foliageMat,
    treeCount
  );
  const dummy = new THREE.Object3D();
  const colorHelper = new THREE.Color();
  for (let i = 0; i < treeCount; i++) {
    let tx = 0;
    let tz = 0;
    if (i < 34) {
      tx = parkMinX + 4 + ((i * 17) % Math.max(8, parkW - 8));
      tz = cpSpec.minZ + 6 + ((i * 23) % (parkD - 12));
      if (Math.hypot(tx - cpSpec.pondCenter.x, tz - cpSpec.pondCenter.z) < 15) {
        tx = parkMinX + 5;
      }
    } else if (i < 40) {
      const ang = ((i - 34) / 6) * Math.PI * 2;
      tx = STATUE_OF_LIBERTY_SPEC.x + Math.cos(ang) * 15.2;
      tz = STATUE_OF_LIBERTY_SPEC.z + Math.sin(ang) * 15.2;
    } else {
      tx = -28 + (i - 40) * 6;
      tz = 72;
    }
    const sc = 0.85 + ((i * 7) % 10) * 0.035;
    dummy.position.set(tx, 1.5 * sc, tz);
    dummy.scale.setScalar(sc);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(i, dummy.matrix);
    dummy.position.set(tx, 4.1 * sc, tz);
    dummy.updateMatrix();
    crownInst.setMatrixAt(i, dummy.matrix);
    colorHelper.set(pal.foliageColor).offsetHSL(0, 0, ((i % 5) - 2) * 0.03);
    crownInst.setColorAt(i, colorHelper);
  }
  trunkInst.computeBoundingSphere();
  crownInst.computeBoundingSphere();
  worldGroup.add(trunkInst, crownInst);

  // 10b. TRUE INFINITE NYC STREAMING CHUNK ENGINE (Streets, Skyscrapers, Colliders & Traffic forever!)
  const infiniteStream: InfiniteNycStreamManager = createInfiniteNycStream(
    textures,
    nycTex,
    initialSeason
  );
  worldGroup.add(infiniteStream.streamGroup);

  // 11. Seasonal Rockefeller Center Plaza Tree / Bryant Park Pavilion
  const seasonalDecorGroup = new THREE.Group();
  const fireworksAnchors: THREE.Vector3[] = [
    new THREE.Vector3(0, 34, -46),
    new THREE.Vector3(STATUE_OF_LIBERTY_SPEC.x, 48, STATUE_OF_LIBERTY_SPEC.z),
    new THREE.Vector3(0, 42, -78),
  ];
  worldGroup.add(seasonalDecorGroup);

  const rebuildSeasonalDecor = (season: SeasonTheme) => {
    while (seasonalDecorGroup.children.length > 0) {
      seasonalDecorGroup.remove(seasonalDecorGroup.children[0]);
    }
    if (season === 'NEW_YEAR' || season === 'WINTER') {
      const treeGrp = new THREE.Group();
      treeGrp.position.set(-12, 0, -44);
      const tTrunk = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.6, 0.8, 2.4, 8)),
        trunkMat
      );
      tTrunk.position.y = 1.2;
      treeGrp.add(tTrunk);
      const tierColors = season === 'NEW_YEAR' ? '#047857' : '#BAE6FD';
      const tierMat = trackMat(new THREE.MeshStandardMaterial({ color: tierColors, roughness: 0.6 }));
      for (let t = 0; t < 3; t++) {
        const cone = new THREE.Mesh(
          trackGeo(new THREE.ConeGeometry(3.2 - t * 0.8, 3.6, 10)),
          tierMat
        );
        cone.position.y = 3.6 + t * 2.1;
        cone.castShadow = true;
        treeGrp.add(cone);
      }
      const star = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.85, 0)), beaconMat);
      star.position.y = 10.1;
      treeGrp.add(star);
      if (season === 'NEW_YEAR') {
        const colors = ['#EF4444', '#FBBF24', '#38BDF8', '#EC4899'];
        for (let o = 0; o < 12; o++) {
          const ang = (Math.PI * 2 * o) / 12;
          const tier = o % 3;
          const r = 2.4 - tier * 0.65;
          const orb = new THREE.Mesh(
            trackGeo(new THREE.SphereGeometry(0.24, 8, 8)),
            trackMat(new THREE.MeshBasicMaterial({ color: colors[o % colors.length] }))
          );
          orb.position.set(Math.cos(ang) * r, 3.2 + tier * 2.1, Math.sin(ang) * r);
          treeGrp.add(orb);
        }
      }
      seasonalDecorGroup.add(treeGrp);
    } else {
      const pavMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: season === 'SPRING' ? '#EC4899' : season === 'SUMMER' ? '#FBBF24' : '#EA580C',
          roughness: 0.45,
        })
      );
      const pav = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.5, 4.2, 0.8, 12)), pavMat);
      pav.position.set(-12, 0.4, -44);
      seasonalDecorGroup.add(pav);
    }
  };
  rebuildSeasonalDecor(initialSeason);

  // 12. Animated Sky Clouds
  const cloudsGroup = new THREE.Group();
  const cloudMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#F8FAFC',
      roughness: 0.95,
      transparent: true,
      opacity: 0.82,
    })
  );
  for (let i = 0; i < 14; i++) {
    const cg = new THREE.Group();
    const p1 = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(4.5, 10, 8)), cloudMat);
    const p2 = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(3.5, 10, 8)), cloudMat);
    p2.position.set(3.8, -0.4, 0.5);
    const p3 = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(3.2, 10, 8)), cloudMat);
    p3.position.set(-3.6, -0.5, -0.4);
    cg.add(p1, p2, p3);
    cg.position.set(((i * 37) % 220) - 110, 92 + (i % 4) * 6, ((i * 53) % 220) - 110);
    cloudsGroup.add(cg);
  }
  worldGroup.add(cloudsGroup);

  // 13. Collectible Energy Orbs & Gems
  const orbGeo = trackGeo(new THREE.OctahedronGeometry(0.65, 0));
  const orbMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#38BDF8',
      emissive: '#0284C7',
      emissiveIntensity: 0.95,
      roughness: 0.15,
    })
  );
  const gemMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#F5C451',
      emissive: '#F59E0B',
      emissiveIntensity: 1.0,
      roughness: 0.12,
    })
  );

  const orbPositions: Array<{ x: number; y: number; z: number; kind: 'orb' | 'gem' | 'secret' }> = [
    { x: 0, y: 1.4, z: -12, kind: 'orb' },
    { x: 0, y: 1.4, z: -28, kind: 'orb' },
    { x: 0, y: 1.4, z: -48, kind: 'gem' },
    { x: -20, y: 77.5, z: -40, kind: 'gem' }, // Empire State Observatory!
    { x: 20, y: 65.5, z: -40, kind: 'gem' }, // Chrysler Crown!
    { x: 0, y: 85.5, z: -98, kind: 'gem' }, // One WTC Summit!
    { x: STATUE_OF_LIBERTY_SPEC.x, y: 27.6, z: STATUE_OF_LIBERTY_SPEC.z, kind: 'gem' },
    { x: -49, y: 1.6, z: STATUE_OF_LIBERTY_SPEC.z, kind: 'orb' },
    { x: -64, y: 8.8, z: BROOKLYN_BRIDGE_SPEC.z, kind: 'orb' },
    { x: -46, y: 25.2, z: BROOKLYN_BRIDGE_SPEC.z, kind: 'gem' },
    { x: -72, y: 2.0, z: -64, kind: 'secret' },
    { x: 64, y: 4.0, z: -64, kind: 'orb' },
    { x: -14, y: 1.4, z: 0, kind: 'orb' },
    { x: 14, y: 1.4, z: 0, kind: 'orb' },
  ];

  orbPositions.forEach((op, idx) => {
    const mesh = new THREE.Mesh(orbGeo, op.kind === 'orb' ? orbMat : gemMat);
    mesh.position.set(op.x, op.y, op.z);
    worldGroup.add(mesh);
    collectibles.push({
      id: `orb_${idx}`,
      mesh,
      baseY: op.y,
      collected: false,
      kind: op.kind,
    });
  });

  // 14. Patrolling Manhattan Robo-Drones
  const droneBodyMat = trackMat(new THREE.MeshStandardMaterial({ color: '#1E293B', metalness: 0.7, roughness: 0.25 }));
  const droneEyeMat = trackMat(new THREE.MeshStandardMaterial({ color: '#FB7185', emissive: '#E11D48', emissiveIntensity: 1.1 }));
  const droneSpots = [
    new THREE.Vector3(0, 1.8, -28),
    new THREE.Vector3(-8, 1.8, -50),
    new THREE.Vector3(10, 1.8, -42),
    new THREE.Vector3(-64, 9.2, BROOKLYN_BRIDGE_SPEC.z),
    new THREE.Vector3(28, 1.8, -8),
    new THREE.Vector3(-58, 1.8, STATUE_OF_LIBERTY_SPEC.z),
  ];
  droneSpots.forEach((sp, idx) => {
    const dg = new THREE.Group();
    const core = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.75, 12, 10)), droneBodyMat);
    const eye = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.28, 8, 8)), droneEyeMat);
    eye.position.z = -0.68;
    const rotorL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.2, 0.12, 0.28)), droneEyeMat);
    rotorL.position.set(-0.9, 0.4, 0);
    const rotorR = rotorL.clone();
    rotorR.position.x = 0.9;
    dg.add(core, eye, rotorL, rotorR);
    dg.position.copy(sp);
    worldGroup.add(dg);
    drones.push({
      id: `drone_${idx}`,
      group: dg,
      origin: sp.clone(),
      hp: 60,
      maxHp: 60,
      phaseOffset: idx * 1.3,
      koTimer: 0,
      alive: true,
    });
  });

  // 15. Straight-Lane-Locked NYC Yellow Taxis, NYPD Police Cruisers & MTA Buses
  const cabinMat = trackMat(new THREE.MeshStandardMaterial({ color: '#0F172A', roughness: 0.14, metalness: 0.78 }));
  const tireMat = trackMat(new THREE.MeshStandardMaterial({ color: '#090D16', roughness: 0.85, metalness: 0.1 }));
  const rimMat = trackMat(new THREE.MeshStandardMaterial({ color: '#CBD5E1', metalness: 0.8, roughness: 0.25 }));
  const headlightMat = trackMat(new THREE.MeshBasicMaterial({ color: '#FEF08A' }));
  const taillightMat = trackMat(new THREE.MeshBasicMaterial({ color: '#EF4444' }));
  const taxiSignMat = trackMat(new THREE.MeshBasicMaterial({ color: '#FDE047' }));
  const nypdBarMat = trackMat(new THREE.MeshBasicMaterial({ color: '#38BDF8' }));
  const nypdBlueMat = trackMat(new THREE.MeshStandardMaterial({ color: '#1D4ED8', roughness: 0.3 }));
  const bumperMat = trackMat(new THREE.MeshStandardMaterial({ color: '#1E293B', metalness: 0.65, roughness: 0.35 }));
  const carShadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: textures.contactShadowMap,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    })
  );

  const chassisGeo = trackGeo(new THREE.BoxGeometry(1.9, 0.68, 4.0));
  const cabinGeo = trackGeo(new THREE.BoxGeometry(1.62, 0.56, 2.05));
  const busBodyGeo = trackGeo(new THREE.BoxGeometry(2.15, 2.05, 6.2));
  const busStripeGeo = trackGeo(new THREE.BoxGeometry(2.18, 0.42, 6.22));
  const roofSignGeo = trackGeo(new THREE.BoxGeometry(0.85, 0.2, 0.36));
  const bumperGeo = trackGeo(new THREE.BoxGeometry(1.92, 0.2, 0.16));
  const wheelGeo = trackGeo(new THREE.CylinderGeometry(0.36, 0.36, 0.24, 10));
  const lampGeo = trackGeo(new THREE.BoxGeometry(0.36, 0.16, 0.1));
  const shadowPlaneGeo = trackGeo(new THREE.CircleGeometry(2.35, 12));

  const vehicleSeed: Array<{
    laneId: string;
    startPos: number;
    speed: number;
    kind: 'taxi' | 'nypd' | 'bus' | 'sedan';
  }> = [
    { laneId: '5th_nb', startPos: -12, speed: 12.2, kind: 'taxi' },
    { laneId: '5th_nb', startPos: -52, speed: 12.8, kind: 'taxi' },
    { laneId: '5th_sb', startPos: -40, speed: 12.6, kind: 'nypd' },
    { laneId: '5th_sb', startPos: 26, speed: 11.4, kind: 'bus' },
    { laneId: '42nd_eb', startPos: -18, speed: 11.5, kind: 'taxi' },
    { laneId: '42nd_wb', startPos: 16, speed: 12.5, kind: 'nypd' },
    { laneId: '34th_eb', startPos: -14, speed: 11.8, kind: 'taxi' },
    { laneId: '34th_wb', startPos: 12, speed: 12.0, kind: 'sedan' },
    { laneId: '57th_eb', startPos: -12, speed: 12.4, kind: 'taxi' },
    { laneId: '57th_wb', startPos: 14, speed: 12.0, kind: 'nypd' },
    { laneId: 'west_nb', startPos: -20, speed: 14.5, kind: 'taxi' },
    { laneId: 'west_sb', startPos: 45, speed: 13.8, kind: 'bus' },
    { laneId: 'park_nb', startPos: -15, speed: 13.4, kind: 'taxi' },
    { laneId: 'canal_eb', startPos: 15, speed: 12.2, kind: 'nypd' },
  ];

  const trafficStates: TrafficVehicleState[] = [];

  vehicleSeed.forEach((vs, idx) => {
    const lane = NYC_LANE_BY_ID[vs.laneId];
    if (!lane) return;

    const state: TrafficVehicleState = {
      id: `car_${idx}`,
      laneId: lane.laneId,
      axis: lane.axis,
      dir: lane.dir,
      laneCoord: lane.laneCoord,
      pos: vs.startPos,
      minPos: lane.minPos,
      maxPos: lane.maxPos,
      baseSpeed: vs.speed,
      speed: vs.speed,
    };
    trafficStates.push(state);

    const carGrp = new THREE.Group();
    const isBus = vs.kind === 'bus';
    const paintColor =
      vs.kind === 'taxi'
        ? '#FACC15'
        : vs.kind === 'nypd' || vs.kind === 'bus'
          ? '#F8FAFC'
          : '#334155';
    const paintMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: paintColor,
        roughness: 0.24,
        metalness: 0.48,
        clearcoat: 0.72,
      })
    );

    const shadowDisc = new THREE.Mesh(shadowPlaneGeo, carShadowMat);
    shadowDisc.rotation.x = -Math.PI / 2;
    shadowDisc.position.y = 0.05;
    if (isBus) shadowDisc.scale.set(1.2, 1.55, 1);
    carGrp.add(shadowDisc);

    if (isBus) {
      const bBody = new THREE.Mesh(busBodyGeo, paintMat);
      bBody.position.y = 1.38;
      bBody.castShadow = true;
      const bStripe = new THREE.Mesh(busStripeGeo, nypdBlueMat);
      bStripe.position.y = 0.88;
      const bWin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.17, 0.72, 5.4)), cabinMat);
      bWin.position.y = 1.72;
      carGrp.add(bBody, bStripe, bWin);
    } else {
      const body = new THREE.Mesh(chassisGeo, paintMat);
      body.position.y = 0.62;
      body.castShadow = true;

      const cabin = new THREE.Mesh(cabinGeo, cabinMat);
      cabin.position.set(0, 1.2, -0.14);

      const frontBumper = new THREE.Mesh(bumperGeo, bumperMat);
      frontBumper.position.set(0, 0.38, 2.02);
      const rearBumper = new THREE.Mesh(bumperGeo, bumperMat);
      rearBumper.position.set(0, 0.38, -2.02);
      carGrp.add(body, cabin, frontBumper, rearBumper);

      if (vs.kind === 'taxi' || vs.kind === 'nypd') {
        const sign = new THREE.Mesh(
          roofSignGeo,
          vs.kind === 'taxi' ? taxiSignMat : nypdBarMat
        );
        sign.position.set(0, 1.55, -0.14);
        carGrp.add(sign);
      }
      if (vs.kind === 'nypd') {
        const stripe = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(1.94, 0.22, 2.8)),
          nypdBlueMat
        );
        stripe.position.set(0, 0.65, 0);
        carGrp.add(stripe);
      }
    }

    const zFront = isBus ? 3.12 : 2.02;
    const zRear = -zFront;
    const hlL = new THREE.Mesh(lampGeo, headlightMat);
    hlL.position.set(-0.56, 0.66, zFront);
    const hlR = hlL.clone();
    hlR.position.x = 0.56;
    const tlL = new THREE.Mesh(lampGeo, taillightMat);
    tlL.position.set(-0.56, 0.66, zRear);
    const tlR = tlL.clone();
    tlR.position.x = 0.56;
    carGrp.add(hlL, hlR, tlL, tlR);

    const wheels: THREE.Mesh[] = [];
    const wheelZ = isBus ? 2.0 : 1.24;
    const wheelX = isBus ? 1.08 : 0.98;
    for (const [wx, wy, wz] of [
      [-wheelX, 0.36, wheelZ],
      [wheelX, 0.36, wheelZ],
      [-wheelX, 0.36, -wheelZ],
      [wheelX, 0.36, -wheelZ],
    ]) {
      const wMesh = new THREE.Mesh(wheelGeo, tireMat);
      wMesh.rotation.z = Math.PI / 2;
      wMesh.position.set(wx, wy, wz);
      const hub = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.18, 0.26, 8)), rimMat);
      hub.rotation.z = Math.PI / 2;
      hub.position.set(wx, wy, wz);
      carGrp.add(wMesh, hub);
      wheels.push(wMesh);
    }

    const { x, z } = getTrafficVehicleWorldXY(state);
    carGrp.position.set(x, 0, z);
    carGrp.rotation.y =
      state.axis === 'z'
        ? state.dir === 1
          ? 0
          : Math.PI
        : state.dir === 1
          ? Math.PI / 2
          : -Math.PI / 2;

    worldGroup.add(carGrp);
    vehicles.push({
      id: state.id,
      group: carGrp,
      state,
      wheels,
    });
  });

  const groundYAt = (x: number, z: number): number => {
    if (
      Math.hypot(x - STATUE_OF_LIBERTY_SPEC.x, z - STATUE_OF_LIBERTY_SPEC.z) <=
      STATUE_OF_LIBERTY_SPEC.islandRadius + 0.5
    ) {
      return 0.8;
    }
    if (x >= -60 && x <= -38 && Math.abs(z - STATUE_OF_LIBERTY_SPEC.z) <= 4.0) {
      return 0.3;
    }
    if (Math.hypot(x - -72, z - -64) <= 11.5) {
      return 0.7;
    }
    // Harbor water basin bounded cleanly between West St (-41) and Brooklyn Seawall (-108)
    if (x > -108 && x < -41 && z > -108 && z < 72) {
      return -0.25;
    }
    if (Math.hypot(x - 0, z - 108) <= 31) {
      return 0.8;
    }
    return 0;
  };

  const applySeason = (season: SeasonTheme) => {
    const p = getSeasonPalette(season);
    groundMat.color.set(getManhattanConcrete(season));
    foliageMat.color.set(p.foliageColor);
    parkLawnMat.color.set(
      season === 'WINTER' || season === 'NEW_YEAR'
        ? '#CBD5E1'
        : season === 'AUTUMN'
          ? '#D97706'
          : '#15803D'
    );
    for (let i = 0; i < treeCount; i++) {
      colorHelper.set(p.foliageColor).offsetHSL(0, 0, ((i % 5) - 2) * 0.03);
      crownInst.setColorAt(i, colorHelper);
    }
    if (crownInst.instanceColor) crownInst.instanceColor.needsUpdate = true;
    infiniteStream.applySeason(season);
    rebuildSeasonalDecor(season);
  };

  let combinedColliders: CityCollider[] = [...colliders, ...infiniteStream.activeColliders];
  let combinedRaycastTargets: THREE.Object3D[] = [
    ...raycastTargets,
    ...infiniteStream.activeRaycastTargets,
  ];

  const getActiveColliders = () => combinedColliders;
  const getActiveRaycastTargets = () => combinedRaycastTargets;

  const updateWorld = (elapsed: number, dt: number, playerX = 0, playerZ = 0) => {
    treasureCrystal.rotation.y = elapsed * 1.3;
    treasureCrystal.position.y = 2.2 + Math.sin(elapsed * 2.4) * 0.35;

    const flicker = 1.0 + Math.sin(elapsed * 11) * 0.1 + Math.cos(elapsed * 17) * 0.06;
    libertyResult.torchFlame.scale.set(1, flicker, 1);

    // Update infinite streaming NYC chunks around player
    const chunksChanged = infiniteStream.updateAroundPlayer(playerX, playerZ, elapsed, dt);
    if (chunksChanged) {
      combinedColliders = [...colliders, ...infiniteStream.activeColliders];
      combinedRaycastTargets = [...raycastTargets, ...infiniteStream.activeRaycastTargets];
    }

    // Advance Core Manhattan Vehicles strictly along paved road lanes
    stepNycTrafficVehicles(trafficStates, dt);
    for (let i = 0; i < vehicles.length; i++) {
      const v = vehicles[i];
      const { x, z } = getTrafficVehicleWorldXY(v.state);
      v.group.position.set(x, 0, z);
      for (let w = 0; w < v.wheels.length; w++) {
        v.wheels[w].rotation.x += v.state.speed * dt * 1.4;
      }
    }
  };

  return {
    worldGroup,
    colliders,
    raycastTargets,
    getActiveColliders,
    getActiveRaycastTargets,
    collectibles,
    drones,
    vehicles,
    seasonalDecorGroup,
    cloudsGroup,
    fireworksAnchors,
    secretZoneCenter,
    bossArenaCenter,
    groundYAt,
    applySeason,
    updateWorld,
    dispose: () => {
      nycTex.dispose();
      infiniteStream.dispose();
      disposableGeos.forEach((g) => g.dispose());
      disposableMats.forEach((m) => m.dispose());
    },
  };
}
