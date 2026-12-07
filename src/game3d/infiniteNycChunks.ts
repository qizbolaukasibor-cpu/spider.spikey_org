import * as THREE from 'three';
import { CityCollider, SeasonTheme } from '../types/spider3d';
import { NycTextureBundle } from './nycLandmarks';
import { ProceduralTextureSet } from './proceduralModels';

export const NYC_CHUNK_SIZE = 72;
export const NYC_STREAM_RADIUS = 2; // 5x5 sliding chunk grid (~360m x 360m horizon around player)

export type ChunkBuildingStyle =
  | 'glass_supertall'
  | 'limestone_deco'
  | 'wtc_blue'
  | 'brick_loft'
  | 'park_grid';

export interface ChunkBuildingSpec {
  id: string;
  x: number;
  z: number;
  w: number;
  h: number;
  d: number;
  style: ChunkBuildingStyle;
  hasSetback: boolean;
  hasSpire: boolean;
  hasWaterTower: boolean;
}

export function getChunkIndex(coord: number): number {
  return Math.round(coord / NYC_CHUNK_SIZE);
}

/**
 * Core handcrafted Manhattan landmarks, NY Harbor, Statue of Liberty, Central Park & Boss Arena
 * occupy cx in [-1..1], cz in [-2..2]. Every coordinate outside streams infinitely!
 */
export function isCoreManhattanChunk(cx: number, cz: number): boolean {
  return cx >= -1 && cx <= 1 && cz >= -2 && cz <= 2;
}

function hash2D(cx: number, cz: number, salt: number): number {
  let h = (cx * 374761393 + cz * 668265263 + salt * 1442695041) | 0;
  h = ((h ^ (h >>> 13)) * 1274126177) | 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

const CHUNK_STYLES: ChunkBuildingStyle[] = [
  'glass_supertall',
  'limestone_deco',
  'wtc_blue',
  'brick_loft',
  'park_grid',
];

/**
 * Pure deterministic generator producing 4 architectural skyscraper plots per 72m Manhattan chunk,
 * leaving crisp 12m avenues down x = cx*72 and z = cz*72.
 */
export function getChunkBuildingSpecs(cx: number, cz: number): ChunkBuildingSpec[] {
  if (isCoreManhattanChunk(cx, cz)) return [];
  const baseX = cx * NYC_CHUNK_SIZE;
  const baseZ = cz * NYC_CHUNK_SIZE;
  const quadrants: Array<[number, number]> = [
    [-19, -19],
    [19, -19],
    [-19, 19],
    [19, 19],
  ];

  const distFromMidtown = Math.hypot(cx, cz);
  return quadrants.map(([qx, qz], qIdx) => {
    const r1 = hash2D(cx, cz, qIdx * 11 + 1);
    const r2 = hash2D(cx, cz, qIdx * 11 + 2);
    const r3 = hash2D(cx, cz, qIdx * 11 + 3);
    const r4 = hash2D(cx, cz, qIdx * 11 + 4);

    const style = CHUNK_STYLES[Math.floor(r1 * CHUNK_STYLES.length) % CHUNK_STYLES.length];
    const w = 12 + Math.floor(r2 * 5.5); // 12..17m (strictly inside 24m quadrant clear of 12m roads!)
    const d = 12 + Math.floor(r3 * 5.5);
    // Keep supertall clusters realistic across boroughs while maintaining grand NYC silhouettes
    const baseHeight = style === 'brick_loft' ? 22 + r4 * 16 : distFromMidtown < 5 ? 40 + r4 * 50 : 32 + r4 * 54;
    const h = Math.round(baseHeight);

    return {
      id: `inf_${cx}_${cz}_q${qIdx}`,
      x: baseX + qx,
      z: baseZ + qz,
      w,
      h,
      d,
      style,
      hasSetback: h >= 42 && style !== 'park_grid',
      hasSpire: h >= 68 && (style === 'glass_supertall' || style === 'wtc_blue' || style === 'limestone_deco'),
      hasWaterTower: style === 'brick_loft' || (h < 56 && r2 > 0.45),
    };
  });
}

export function getInfiniteChunkCoordsAround(
  playerX: number,
  playerZ: number,
  radius = NYC_STREAM_RADIUS
): Array<{ cx: number; cz: number }> {
  const pcx = getChunkIndex(playerX);
  const pcz = getChunkIndex(playerZ);
  const coords: Array<{ cx: number; cz: number }> = [];
  for (let dx = -radius; dx <= radius; dx++) {
    for (let dz = -radius; dz <= radius; dz++) {
      const cx = pcx + dx;
      const cz = pcz + dz;
      if (!isCoreManhattanChunk(cx, cz)) {
        coords.push({ cx, cz });
      }
    }
  }
  return coords;
}

interface BuiltChunkEntry {
  key: string;
  cx: number;
  cz: number;
  group: THREE.Group;
  colliders: CityCollider[];
  raycastTargets: THREE.Object3D[];
}

export interface InfiniteNycStreamManager {
  streamGroup: THREE.Group;
  activeColliders: CityCollider[];
  activeRaycastTargets: THREE.Object3D[];
  updateAroundPlayer: (playerX: number, playerZ: number, elapsed: number, dt: number) => boolean;
  applySeason: (season: SeasonTheme) => void;
  dispose: () => void;
}

export function createInfiniteNycStream(
  textures: ProceduralTextureSet,
  nycTex: NycTextureBundle,
  initialSeason: SeasonTheme
): InfiniteNycStreamManager {
  const streamGroup = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];

  const tGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const tMat = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };

  const getConcreteHex = (s: SeasonTheme) =>
    s === 'WINTER' || s === 'NEW_YEAR' ? '#8EA2BA' : s === 'AUTUMN' ? '#7D766D' : '#758294';

  const sidewalkMat = tMat(
    new THREE.MeshStandardMaterial({
      color: getConcreteHex(initialSeason),
      map: textures.groundDetailMap,
      roughness: 0.88,
      metalness: 0.04,
    })
  );
  const roadMat = tMat(
    new THREE.MeshStandardMaterial({
      color: '#D4DCE8',
      map: textures.roadAsphaltMap,
      roughness: 0.92,
      metalness: 0.02,
    })
  );
  const zebraMat = tMat(new THREE.MeshBasicMaterial({ color: '#F1F5F9' }));
  const graniteMat = tMat(
    new THREE.MeshStandardMaterial({
      color: '#FFFFFF',
      map: nycTex.graniteMap,
      bumpMap: nycTex.graniteBumpMap,
      bumpScale: 0.22,
      roughness: 0.8,
      metalness: 0.1,
    })
  );
  const darkSteelMat = tMat(
    new THREE.MeshStandardMaterial({ color: '#1E293B', metalness: 0.78, roughness: 0.28 })
  );
  const silverSteelMat = tMat(
    new THREE.MeshPhysicalMaterial({ color: '#E2E8F0', metalness: 0.9, roughness: 0.18, clearcoat: 0.7 })
  );
  const lobbyMat = tMat(
    new THREE.MeshStandardMaterial({
      color: '#FEF3C7',
      emissive: '#F59E0B',
      emissiveIntensity: 0.55,
      roughness: 0.22,
    })
  );
  const cedarMat = tMat(new THREE.MeshStandardMaterial({ color: '#78350F', roughness: 0.86 }));
  const lampGlowMat = tMat(new THREE.MeshBasicMaterial({ color: '#FEF08A' }));

  const styleMaterials: Record<ChunkBuildingStyle, THREE.Material> = {
    glass_supertall: tMat(
      new THREE.MeshPhysicalMaterial({
        color: '#FFFFFF',
        map: nycTex.modernGlassMap,
        bumpMap: nycTex.facadeBumpMap,
        bumpScale: 0.16,
        roughness: 0.16,
        metalness: 0.65,
        clearcoat: 0.82,
      })
    ),
    limestone_deco: tMat(
      new THREE.MeshStandardMaterial({
        color: '#FFFFFF',
        map: nycTex.limestoneFacadeMap,
        bumpMap: nycTex.facadeBumpMap,
        bumpScale: 0.24,
        roughness: 0.58,
        metalness: 0.14,
      })
    ),
    wtc_blue: tMat(
      new THREE.MeshPhysicalMaterial({
        color: '#FFFFFF',
        map: nycTex.wtcGlassMap,
        bumpMap: nycTex.facadeBumpMap,
        bumpScale: 0.14,
        roughness: 0.14,
        metalness: 0.7,
        clearcoat: 0.88,
      })
    ),
    brick_loft: tMat(
      new THREE.MeshStandardMaterial({
        color: '#FFFFFF',
        map: nycTex.brickBrownstoneMap,
        bumpMap: nycTex.facadeBumpMap,
        bumpScale: 0.2,
        roughness: 0.76,
      })
    ),
    park_grid: tMat(
      new THREE.MeshStandardMaterial({
        color: '#FFFFFF',
        map: nycTex.parkGridMap,
        roughness: 0.4,
        metalness: 0.22,
      })
    ),
  };

  // Shared unit geometries scaled per building -> minimal GPU memory even across 10,000m+ travel!
  const unitBoxGeo = tGeo(new THREE.BoxGeometry(1, 1, 1));
  const unitCylGeo = tGeo(new THREE.CylinderGeometry(0.5, 0.5, 1, 8));
  const unitConeGeo = tGeo(new THREE.ConeGeometry(0.6, 1, 8));
  const chunkTileGeo = tGeo(new THREE.PlaneGeometry(NYC_CHUNK_SIZE, NYC_CHUNK_SIZE));
  const roadStripGeo = tGeo(new THREE.PlaneGeometry(12, NYC_CHUNK_SIZE));
  const zebraGeo = tGeo(new THREE.PlaneGeometry(0.65, 2.4));
  const lampPoleGeo = tGeo(new THREE.CylinderGeometry(0.09, 0.13, 5.0, 6));
  const lampBulbGeo = tGeo(new THREE.SphereGeometry(0.26, 7, 6));

  // Sliding Horizon Ground Plane underneath the infinite city so no gap ever appears
  const horizonGround = new THREE.Mesh(tGeo(new THREE.PlaneGeometry(1400, 1400)), sidewalkMat);
  horizonGround.rotation.x = -Math.PI / 2;
  horizonGround.position.set(0, -0.04, 0);
  horizonGround.receiveShadow = true;
  streamGroup.add(horizonGround);

  // Streaming Outer-City Vehicles (Yellow Taxis & NYPD driving strictly on chunk roads around the player!)
  const streamCarsGroup = new THREE.Group();
  streamGroup.add(streamCarsGroup);
  const taxiBodyMat = tMat(
    new THREE.MeshPhysicalMaterial({ color: '#FACC15', roughness: 0.24, metalness: 0.45, clearcoat: 0.7 })
  );
  const nypdBodyMat = tMat(
    new THREE.MeshPhysicalMaterial({ color: '#F8FAFC', roughness: 0.24, metalness: 0.45, clearcoat: 0.7 })
  );
  const tireMat = tMat(new THREE.MeshStandardMaterial({ color: '#090D16', roughness: 0.85 }));
  const blueBarMat = tMat(new THREE.MeshBasicMaterial({ color: '#38BDF8' }));

  interface StreamVehicle {
    group: THREE.Group;
    axis: 'x' | 'z';
    dir: 1 | -1;
    laneOffset: number; // ±2.8m from chunk centerline
    anchorChunk: number; // chunk index along fixed axis
    pos: number;
    speed: number;
  }

  const streamVehicles: StreamVehicle[] = [];
  for (let i = 0; i < 6; i++) {
    const cg = new THREE.Group();
    const isNypd = i % 3 === 1;
    const body = new THREE.Mesh(unitBoxGeo, isNypd ? nypdBodyMat : taxiBodyMat);
    body.scale.set(1.9, 0.7, 3.9);
    body.position.y = 0.62;
    const cab = new THREE.Mesh(unitBoxGeo, darkSteelMat);
    cab.scale.set(1.56, 0.56, 1.95);
    cab.position.set(0, 1.18, -0.15);
    const roofSign = new THREE.Mesh(unitBoxGeo, isNypd ? blueBarMat : lampGlowMat);
    roofSign.scale.set(0.85, 0.18, 0.34);
    roofSign.position.set(0, 1.54, -0.15);
    cg.add(body, cab, roofSign);
    for (const [wx, wz] of [
      [-0.95, 1.2],
      [0.95, 1.2],
      [-0.95, -1.2],
      [0.95, -1.2],
    ]) {
      const w = new THREE.Mesh(unitCylGeo, tireMat);
      w.scale.set(0.72, 0.24, 0.72);
      w.rotation.z = Math.PI / 2;
      w.position.set(wx, 0.36, wz);
      cg.add(w);
    }
    cg.visible = false;
    streamCarsGroup.add(cg);
    streamVehicles.push({
      group: cg,
      axis: i % 2 === 0 ? 'z' : 'x',
      dir: i % 4 < 2 ? -1 : 1,
      laneOffset: i % 4 < 2 ? 2.8 : -2.8,
      anchorChunk: i % 2 === 0 ? 2 : -3,
      pos: (i - 3) * 42,
      speed: 12 + (i % 3) * 2.1,
    });
  }

  const loadedChunks = new Map<string, BuiltChunkEntry>();
  const activeColliders: CityCollider[] = [];
  const activeRaycastTargets: THREE.Object3D[] = [];
  let lastCenterKey = '';

  const buildChunk = (cx: number, cz: number): BuiltChunkEntry => {
    const key = `${cx},${cz}`;
    const grp = new THREE.Group();
    const baseX = cx * NYC_CHUNK_SIZE;
    const baseZ = cz * NYC_CHUNK_SIZE;
    grp.position.set(baseX, 0, baseZ);

    const colliders: CityCollider[] = [];
    const raycastTargets: THREE.Object3D[] = [];

    // 1. Concrete Sidewalk Tile
    const tile = new THREE.Mesh(chunkTileGeo, sidewalkMat);
    tile.rotation.x = -Math.PI / 2;
    tile.position.y = 0.005;
    tile.receiveShadow = true;
    grp.add(tile);

    // 2. North-South Avenue (x = baseX) & East-West Street (z = baseZ)
    const nsRoad = new THREE.Mesh(roadStripGeo, roadMat);
    nsRoad.rotation.x = -Math.PI / 2;
    nsRoad.position.y = 0.025;
    nsRoad.receiveShadow = true;

    const ewRoad = new THREE.Mesh(roadStripGeo, roadMat);
    ewRoad.rotation.x = -Math.PI / 2;
    ewRoad.rotation.z = Math.PI / 2;
    ewRoad.position.y = 0.032;
    ewRoad.receiveShadow = true;
    grp.add(nsRoad, ewRoad);

    // Crosswalk Stripes at Chunk Intersection (0, 0 local)
    for (const s of [-4, -2.4, -0.8, 0.8, 2.4, 4]) {
      const zN = new THREE.Mesh(zebraGeo, zebraMat);
      zN.rotation.x = -Math.PI / 2;
      zN.position.set(s, 0.04, -7.2);
      const zS = zN.clone();
      zS.position.z = 7.2;
      grp.add(zN, zS);
    }

    // Corner NYC Streetlamps
    for (const [lx, lz] of [
      [-7.2, -7.2],
      [7.2, -7.2],
      [-7.2, 7.2],
      [7.2, 7.2],
    ]) {
      const pole = new THREE.Mesh(lampPoleGeo, darkSteelMat);
      pole.position.set(lx, 2.5, lz);
      const bulb = new THREE.Mesh(lampBulbGeo, lampGlowMat);
      bulb.position.set(lx, 5.1, lz);
      grp.add(pole, bulb);
    }

    // 3. 4 Quadrant Realistic Architectural Skyscrapers
    const specs = getChunkBuildingSpecs(cx, cz);
    for (const bs of specs) {
      const lx = bs.x - baseX;
      const lz = bs.z - baseZ;

      const bGrp = new THREE.Group();
      bGrp.position.set(lx, 0, lz);

      // Granite Podium + Illuminated Ground-Floor Lobby + Entrance Canopy
      const podH = 4.5;
      const pod = new THREE.Mesh(unitBoxGeo, graniteMat);
      pod.scale.set(bs.w + 0.6, podH, bs.d + 0.6);
      pod.position.y = podH * 0.5;

      const lobby = new THREE.Mesh(unitBoxGeo, lobbyMat);
      lobby.scale.set(bs.w + 0.72, 2.7, bs.d + 0.72);
      lobby.position.y = 1.45;

      const canopy = new THREE.Mesh(unitBoxGeo, darkSteelMat);
      canopy.scale.set(bs.w * 0.6, 0.25, bs.d + 1.3);
      canopy.position.y = 3.1;

      const facadeMat = styleMaterials[bs.style];
      const lowerH = bs.hasSetback ? (bs.h - podH) * 0.65 : bs.h - podH;
      const lowerShaft = new THREE.Mesh(unitBoxGeo, facadeMat);
      lowerShaft.scale.set(bs.w, lowerH, bs.d);
      lowerShaft.position.y = podH + lowerH * 0.5;
      lowerShaft.castShadow = true;
      lowerShaft.receiveShadow = true;
      bGrp.add(pod, lobby, canopy, lowerShaft);
      raycastTargets.push(pod, lowerShaft);

      if (bs.hasSetback) {
        const upperH = bs.h - podH - lowerH;
        const upperShaft = new THREE.Mesh(unitBoxGeo, facadeMat);
        upperShaft.scale.set(bs.w * 0.76, upperH, bs.d * 0.76);
        upperShaft.position.y = podH + lowerH + upperH * 0.5;
        upperShaft.castShadow = true;
        bGrp.add(upperShaft);
        raycastTargets.push(upperShaft);

        const ledge = new THREE.Mesh(unitBoxGeo, graniteMat);
        ledge.scale.set(bs.w * 0.84, 0.65, bs.d * 0.84);
        ledge.position.y = podH + lowerH;
        bGrp.add(ledge);
      }

      // Rooftop Crown Cornice + Cedar Water Tower or Spire
      const cornice = new THREE.Mesh(unitBoxGeo, darkSteelMat);
      const topW = bs.hasSetback ? bs.w * 0.78 : bs.w + 0.35;
      const topD = bs.hasSetback ? bs.d * 0.78 : bs.d + 0.35;
      cornice.scale.set(topW, 0.7, topD);
      cornice.position.y = bs.h - 0.35;
      bGrp.add(cornice);

      if (bs.hasSpire) {
        const penthouse = new THREE.Mesh(unitBoxGeo, silverSteelMat);
        penthouse.scale.set(topW * 0.5, 4.2, topD * 0.5);
        penthouse.position.y = bs.h + 2.1;
        const spire = new THREE.Mesh(unitCylGeo, silverSteelMat);
        spire.scale.set(0.45, 13, 0.45);
        spire.position.y = bs.h + 10.5;
        bGrp.add(penthouse, spire);
      } else if (bs.hasWaterTower) {
        const stilts = new THREE.Mesh(unitCylGeo, darkSteelMat);
        stilts.scale.set(1.4, 1.6, 1.4);
        stilts.position.set(topW * 0.18, bs.h + 0.8, topD * 0.18);
        const barrel = new THREE.Mesh(unitCylGeo, cedarMat);
        barrel.scale.set(1.9, 2.0, 1.9);
        barrel.position.set(topW * 0.18, bs.h + 2.5, topD * 0.18);
        const cap = new THREE.Mesh(unitConeGeo, darkSteelMat);
        cap.scale.set(1.8, 0.8, 1.8);
        cap.position.set(topW * 0.18, bs.h + 3.9, topD * 0.18);
        bGrp.add(stilts, barrel, cap);
      }

      grp.add(bGrp);
      colliders.push({
        id: bs.id,
        x: bs.x,
        y: 0,
        z: bs.z,
        w: bs.w,
        h: bs.h,
        d: bs.d,
        climbable: true,
        kind: 'building',
      });
    }

    return { key, cx, cz, group: grp, colliders, raycastTargets };
  };

  const syncChunks = (playerX: number, playerZ: number): boolean => {
    const pcx = getChunkIndex(playerX);
    const pcz = getChunkIndex(playerZ);
    const centerKey = `${pcx},${pcz}`;
    horizonGround.position.set(playerX, -0.04, playerZ);
    if (centerKey === lastCenterKey) return false;
    lastCenterKey = centerKey;

    const desired = getInfiniteChunkCoordsAround(playerX, playerZ, NYC_STREAM_RADIUS);
    const desiredKeys = new Set(desired.map((c) => `${c.cx},${c.cz}`));

    for (const [key, entry] of loadedChunks.entries()) {
      if (!desiredKeys.has(key)) {
        streamGroup.remove(entry.group);
        loadedChunks.delete(key);
      }
    }

    for (const { cx, cz } of desired) {
      const key = `${cx},${cz}`;
      if (!loadedChunks.has(key)) {
        const built = buildChunk(cx, cz);
        loadedChunks.set(key, built);
        streamGroup.add(built.group);
      }
    }

    activeColliders.length = 0;
    activeRaycastTargets.length = 0;
    for (const entry of loadedChunks.values()) {
      for (const c of entry.colliders) activeColliders.push(c);
      for (const r of entry.raycastTargets) activeRaycastTargets.push(r);
    }
    return true;
  };

  // Seed initial outer horizon right away
  syncChunks(0, 0);

  const updateAroundPlayer = (playerX: number, playerZ: number, _elapsed: number, dt: number): boolean => {
    const changed = syncChunks(playerX, playerZ);

    // Keep streaming traffic vehicles cruising strictly on active outer chunk avenues near player
    const pcx = getChunkIndex(playerX);
    const pcz = getChunkIndex(playerZ);
    for (let i = 0; i < streamVehicles.length; i++) {
      const sv = streamVehicles[i];
      if (isCoreManhattanChunk(pcx, pcz) && Math.hypot(playerX, playerZ) < 120) {
        sv.group.visible = false;
        continue;
      }
      const targetAnchor = sv.axis === 'z' ? pcx + ((i % 3) - 1) : pcz + ((i % 3) - 1);
      if (sv.axis === 'z') {
        const roadX = targetAnchor * NYC_CHUNK_SIZE;
        if (isCoreManhattanChunk(targetAnchor, pcz)) {
          sv.group.visible = false;
          continue;
        }
        sv.anchorChunk = targetAnchor;
        sv.pos += sv.dir * sv.speed * dt;
        const minZ = playerZ - 140;
        const maxZ = playerZ + 140;
        if (sv.pos > maxZ) sv.pos = minZ;
        if (sv.pos < minZ) sv.pos = maxZ;
        sv.group.visible = true;
        sv.group.position.set(roadX + sv.laneOffset, 0, sv.pos);
        sv.group.rotation.y = sv.dir === 1 ? 0 : Math.PI;
      } else {
        const roadZ = targetAnchor * NYC_CHUNK_SIZE;
        if (isCoreManhattanChunk(pcx, targetAnchor)) {
          sv.group.visible = false;
          continue;
        }
        sv.anchorChunk = targetAnchor;
        sv.pos += sv.dir * sv.speed * dt;
        const minX = playerX - 140;
        const maxX = playerX + 140;
        if (sv.pos > maxX) sv.pos = minX;
        if (sv.pos < minX) sv.pos = maxX;
        sv.group.visible = true;
        sv.group.position.set(sv.pos, 0, roadZ + sv.laneOffset);
        sv.group.rotation.y = sv.dir === 1 ? Math.PI / 2 : -Math.PI / 2;
      }
    }

    return changed;
  };

  const applySeason = (season: SeasonTheme) => {
    sidewalkMat.color.set(getConcreteHex(season));
  };

  const dispose = () => {
    geos.forEach((g) => g.dispose());
    mats.forEach((m) => m.dispose());
    loadedChunks.clear();
  };

  return {
    streamGroup,
    activeColliders,
    activeRaycastTargets,
    updateAroundPlayer,
    applySeason,
    dispose,
  };
}
