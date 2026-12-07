import * as THREE from 'three';
import { CityCollider } from '../types/spider3d';

export interface NycSkyscraperSpec {
  id: string;
  name: string;
  kind:
    | 'one_wtc'
    | 'empire_state'
    | 'chrysler'
    | 'flatiron'
    | 'rockefeller'
    | 'park_432'
    | 'times_square'
    | 'brownstone';
  x: number;
  z: number;
  w: number;
  h: number;
  d: number;
  spireHeight: number;
}

export const STATUE_OF_LIBERTY_SPEC = {
  id: 'landmark_statue_of_liberty',
  name: 'Statue of Liberty (Liberty Island)',
  x: -72,
  z: -24,
  islandRadius: 19,
  fortHeight: 9.2,
  pedestalHeight: 16.8,
  statueHeight: 31.0, // Heel to torch tip (~57m total monument)
  crownRays: 7,
  fortPoints: 11,
} as const;

export const BROOKLYN_BRIDGE_SPEC = {
  id: 'landmark_brooklyn_bridge',
  name: 'Brooklyn Bridge',
  z: 24,
  deckY: 7.2,
  tower1X: -46,
  tower2X: -82,
  towerHeight: 24,
  spanStartX: -36,
  spanEndX: -92,
  width: 10,
} as const;

export const CENTRAL_PARK_SPEC = {
  id: 'landmark_central_park',
  name: 'Central Park',
  minX: 38,
  maxX: 94,
  minZ: -90,
  maxZ: 12,
  pondCenter: { x: 66, z: -38 },
  fountainCenter: { x: 64, z: -64 },
} as const;

export const NYC_SKYSCRAPER_SPECS: NycSkyscraperSpec[] = [
  // One World Trade Center (Freedom Tower) — Anchoring the straight -Z Manhattan vista!
  {
    id: 'nyc_one_wtc',
    name: 'One World Trade Center',
    kind: 'one_wtc',
    x: 0,
    z: -98,
    w: 16,
    h: 84,
    d: 16,
    spireHeight: 24,
  },
  // Empire State Building — Midtown West block (between 34th St z=-24 & 57th St z=-56, 5th Ave & West St)
  {
    id: 'nyc_empire_state',
    name: 'Empire State Building',
    kind: 'empire_state',
    x: -20,
    z: -40,
    w: 14,
    h: 76,
    d: 12,
    spireHeight: 20,
  },
  // Chrysler Building — Midtown East block (between 34th & 57th, 5th & Park Ave)
  {
    id: 'nyc_chrysler',
    name: 'Chrysler Building',
    kind: 'chrysler',
    x: 20,
    z: -40,
    w: 13,
    h: 64,
    d: 13,
    spireHeight: 19,
  },
  // Flatiron Building — Iconic 22-degree triangular wedge at 23rd & Broadway
  {
    id: 'nyc_flatiron',
    name: 'Flatiron Building',
    kind: 'flatiron',
    x: 18,
    z: -12,
    w: 10.5,
    h: 38,
    d: 11,
    spireHeight: 2,
  },
  // 30 Rockefeller Plaza (Top of the Rock) — North of 57th St West block
  {
    id: 'nyc_30_rock',
    name: '30 Rockefeller Plaza',
    kind: 'rockefeller',
    x: -20,
    z: -72,
    w: 13,
    h: 64,
    d: 12,
    spireHeight: 6,
  },
  // 432 Park Avenue — Slender white concrete grid supertall North of 57th St East block
  {
    id: 'nyc_432_park',
    name: '432 Park Avenue',
    kind: 'park_432',
    x: 20,
    z: -74,
    w: 9.5,
    h: 78,
    d: 9.5,
    spireHeight: 0,
  },
  // Times Square West Media Tower (North of 42nd St West block)
  {
    id: 'nyc_times_sq_west',
    name: 'Times Square Tower West',
    kind: 'times_square',
    x: -18,
    z: -12,
    w: 11,
    h: 36,
    d: 10,
    spireHeight: 8,
  },
  // Times Square East Media Tower (South of 42nd St East block, framing canyon!)
  {
    id: 'nyc_times_sq_east',
    name: 'Times Square Tower East',
    kind: 'times_square',
    x: 18,
    z: 14,
    w: 11,
    h: 38,
    d: 10,
    spireHeight: 7,
  },
  // SoHo & Lower Manhattan Skyscrapers framing South / Financial District (between 42nd St & Canal St z=40)
  {
    id: 'nyc_fidi_west',
    name: 'Woolworth Tower',
    kind: 'empire_state',
    x: -20,
    z: 22,
    w: 12,
    h: 48,
    d: 11,
    spireHeight: 10,
  },
  {
    id: 'nyc_fidi_east',
    name: '30 Hudson Yards',
    kind: 'one_wtc',
    x: 20,
    z: 28,
    w: 11.5,
    h: 54,
    d: 11.5,
    spireHeight: 11,
  },
  // Midtown Brick & Brownstone Blocks (South of Canal St z=40)
  {
    id: 'nyc_midtown_1',
    name: 'SoHo Cast-Iron Block',
    kind: 'brownstone',
    x: -20,
    z: 56,
    w: 12,
    h: 26,
    d: 11,
    spireHeight: 0,
  },
  {
    id: 'nyc_midtown_2',
    name: 'Tribeca Brownstone Block',
    kind: 'brownstone',
    x: 20,
    z: 56,
    w: 12,
    h: 28,
    d: 11,
    spireHeight: 0,
  },
];

export interface NycTextureBundle {
  copperPatinaMap: THREE.CanvasTexture;
  tabletMap: THREE.CanvasTexture;
  graniteMap: THREE.CanvasTexture;
  graniteBumpMap: THREE.CanvasTexture;
  limestoneFacadeMap: THREE.CanvasTexture;
  facadeBumpMap: THREE.CanvasTexture;
  wtcGlassMap: THREE.CanvasTexture;
  modernGlassMap: THREE.CanvasTexture;
  brickBrownstoneMap: THREE.CanvasTexture;
  parkGridMap: THREE.CanvasTexture;
  billboardMarvelMap: THREE.CanvasTexture;
  billboardBroadwayMap: THREE.CanvasTexture;
  billboardBugleMap: THREE.CanvasTexture;
  harborWaterMap: THREE.CanvasTexture;
  dispose: () => void;
}

export function createNycTextures(maxAnisotropy = 4): NycTextureBundle {
  const allTex: THREE.CanvasTexture[] = [];
  const makeTex = (
    w: number,
    h: number,
    draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
    repX = 1,
    repY = 1,
    isLinearData = false
  ) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d')!;
    draw(ctx, w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = isLinearData ? THREE.NoColorSpace : THREE.SRGBColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repX, repY);
    t.anisotropy = maxAnisotropy;
    allTex.push(t);
    return t;
  };

  // 1. Statue of Liberty Verdigris Patinated Copper
  const copperPatinaMap = makeTex(512, 512, (ctx) => {
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, '#6EE7B7');
    grad.addColorStop(0.45, '#4FB495');
    grad.addColorStop(1, '#36826A');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 820; i++) {
      const x = (i * 73) % 512;
      const y = (i * 137) % 512;
      ctx.fillStyle =
        i % 3 === 0
          ? 'rgba(167, 243, 208, 0.24)'
          : i % 3 === 1
            ? 'rgba(17, 74, 54, 0.16)'
            : 'rgba(110, 231, 183, 0.16)';
      ctx.fillRect(x, y, 8, 22);
    }
    ctx.strokeStyle = 'rgba(15, 55, 44, 0.28)';
    ctx.lineWidth = 2;
    for (let y = 32; y < 512; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }
  });

  // 2. Statue of Liberty Tablet ("JULY IV MDCCLXXVI")
  const tabletMap = makeTex(256, 320, (ctx) => {
    ctx.fillStyle = '#53B294';
    ctx.fillRect(0, 0, 256, 320);
    ctx.strokeStyle = '#2F6F5B';
    ctx.lineWidth = 14;
    ctx.strokeRect(12, 12, 232, 296);
    ctx.fillStyle = '#1E4639';
    ctx.textAlign = 'center';
    ctx.font = 'bold 34px Georgia, serif';
    ctx.fillText('JULY IV', 128, 130);
    ctx.font = 'bold 28px Georgia, serif';
    ctx.fillText('MDCCLXXVI', 128, 195);
  });

  // 3. Granite Ashlar Masonry + Linear Bump Map
  const graniteMap = makeTex(
    512,
    512,
    (ctx) => {
      ctx.fillStyle = '#9A938A';
      ctx.fillRect(0, 0, 512, 512);
      for (let row = 0; row < 24; row++) {
        const y = row * 22;
        const offset = (row % 2) * 32;
        for (let col = -1; col < 10; col++) {
          const x = col * 64 + offset;
          const shade = 140 + ((row * 19 + col * 31) % 34);
          ctx.fillStyle = `rgb(${shade}, ${shade - 4}, ${shade - 10})`;
          ctx.fillRect(x + 2, y + 2, 60, 18);
          ctx.fillStyle = 'rgba(255,255,255,0.08)';
          ctx.fillRect(x + 2, y + 2, 60, 3);
        }
      }
    },
    2,
    3
  );

  const graniteBumpMap = makeTex(
    512,
    512,
    (ctx) => {
      ctx.fillStyle = '#404040';
      ctx.fillRect(0, 0, 512, 512);
      for (let row = 0; row < 24; row++) {
        const y = row * 22;
        const offset = (row % 2) * 32;
        for (let col = -1; col < 10; col++) {
          const x = col * 64 + offset;
          ctx.fillStyle = '#D0D0D0';
          ctx.fillRect(x + 2, y + 2, 60, 18);
        }
      }
    },
    2,
    3,
    true
  );

  // 4. Photorealistic Art Deco Indiana Limestone Facade (512x1024 with multi-pane mullions, blinds & warm/cool rooms)
  const limestoneFacadeMap = makeTex(
    512,
    1024,
    (ctx) => {
      const stoneGrad = ctx.createLinearGradient(0, 0, 0, 1024);
      stoneGrad.addColorStop(0, '#DCD6CA');
      stoneGrad.addColorStop(0.5, '#D2CBC0');
      stoneGrad.addColorStop(1, '#BEB6A9');
      ctx.fillStyle = stoneGrad;
      ctx.fillRect(0, 0, 512, 1024);

      // Horizontal floor spandrel bands & vertical limestone piers
      for (let row = 0; row < 36; row++) {
        const y = 8 + row * 28;
        ctx.fillStyle = 'rgba(110, 104, 96, 0.25)';
        ctx.fillRect(0, y + 23, 512, 3);
      }

      for (let col = 0; col < 10; col++) {
        const x = 12 + col * 50;
        ctx.fillStyle = '#EAE4D8';
        ctx.fillRect(x - 6, 0, 5, 1024);
        ctx.fillStyle = '#A8A095';
        ctx.fillRect(x - 1, 0, 2, 1024);

        for (let row = 0; row < 36; row++) {
          const y = 8 + row * 28;
          const seed = (col * 13 + row * 29) % 17;
          // Recessed dark metallic frame
          ctx.fillStyle = '#1E293B';
          ctx.fillRect(x, y, 36, 21);

          // Interior reflection + warm lit offices + venetian blinds
          if (seed === 0 || seed === 5) {
            const g = ctx.createLinearGradient(x, y, x, y + 20);
            g.addColorStop(0, '#FEF08A');
            g.addColorStop(1, '#D97706');
            ctx.fillStyle = g;
            ctx.fillRect(x + 2, y + 2, 32, 17);
          } else if (seed === 3 || seed === 11) {
            const g = ctx.createLinearGradient(x, y, x, y + 20);
            g.addColorStop(0, '#BAE6FD');
            g.addColorStop(1, '#334155');
            ctx.fillStyle = g;
            ctx.fillRect(x + 2, y + 2, 32, 17);
          } else {
            const g = ctx.createLinearGradient(x, y, x, y + 20);
            g.addColorStop(0, '#334155');
            g.addColorStop(1, '#0F172A');
            ctx.fillStyle = g;
            ctx.fillRect(x + 2, y + 2, 32, 17);
          }

          // Center mullion & horizontal sill
          ctx.fillStyle = '#475569';
          ctx.fillRect(x + 17, y + 2, 2, 17);
          ctx.fillStyle = '#94A3B8';
          ctx.fillRect(x - 1, y + 21, 38, 2);
        }
      }
    },
    2,
    4
  );

  // Paired linear bump map for architectural window recesses (gives 3D shadow relief on every facade!)
  const facadeBumpMap = makeTex(
    512,
    1024,
    (ctx) => {
      ctx.fillStyle = '#E5E5E5';
      ctx.fillRect(0, 0, 512, 1024);
      for (let col = 0; col < 10; col++) {
        const x = 12 + col * 50;
        for (let row = 0; row < 36; row++) {
          const y = 8 + row * 28;
          ctx.fillStyle = '#262626';
          ctx.fillRect(x, y, 36, 21);
          ctx.fillStyle = '#909090';
          ctx.fillRect(x + 17, y, 2, 21);
        }
      }
    },
    2,
    4,
    true
  );

  // 5. One World Trade Center Blue-Silver Sky-Reflecting Curtain Wall Glass
  const wtcGlassMap = makeTex(
    512,
    1024,
    (ctx) => {
      const grad = ctx.createLinearGradient(0, 0, 512, 1024);
      grad.addColorStop(0, '#7DD3FC');
      grad.addColorStop(0.35, '#2563EB');
      grad.addColorStop(0.7, '#1E3A8A');
      grad.addColorStop(1, '#0F172A');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 512, 1024);

      for (let row = 0; row < 48; row++) {
        const y = row * 21;
        ctx.fillStyle = row % 4 === 0 ? 'rgba(226, 232, 240, 0.55)' : 'rgba(148, 163, 184, 0.28)';
        ctx.fillRect(0, y, 512, 2.5);
        for (let col = 0; col < 16; col++) {
          const x = col * 32;
          const seed = (row * 7 + col * 11) % 13;
          if (seed < 3) {
            ctx.fillStyle = 'rgba(224, 242, 254, 0.25)';
            ctx.fillRect(x + 2, y + 3, 28, 16);
          } else if (seed === 7) {
            ctx.fillStyle = 'rgba(253, 224, 71, 0.24)';
            ctx.fillRect(x + 2, y + 3, 28, 16);
          }
        }
      }
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.42)';
      ctx.lineWidth = 2;
      for (let col = 0; col <= 512; col += 32) {
        ctx.beginPath();
        ctx.moveTo(col, 0);
        ctx.lineTo(col, 1024);
        ctx.stroke();
      }
    },
    2,
    4
  );

  // 6. Modern Hudson Yards / Midtown Charcoal-Teal Curtain Wall
  const modernGlassMap = makeTex(
    512,
    1024,
    (ctx) => {
      const g = ctx.createLinearGradient(0, 0, 512, 1024);
      g.addColorStop(0, '#334155');
      g.addColorStop(0.5, '#0F172A');
      g.addColorStop(1, '#1E293B');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 512, 1024);
      for (let row = 0; row < 40; row++) {
        const y = row * 25.6;
        ctx.fillStyle = row % 5 === 0 ? '#64748B' : '#334155';
        ctx.fillRect(0, y, 512, 3);
        for (let col = 0; col < 12; col++) {
          const x = col * 42.6;
          const lit = (row * 17 + col * 5) % 11;
          ctx.fillStyle =
            lit === 0
              ? 'rgba(253, 230, 138, 0.72)'
              : lit <= 3
                ? 'rgba(125, 211, 252, 0.34)'
                : 'rgba(15, 23, 42, 0.85)';
          ctx.fillRect(x + 3, y + 4, 36, 18);
        }
      }
    },
    2,
    4
  );

  // 7. Authentic SoHo Brick & Brownstone Facade
  const brickBrownstoneMap = makeTex(
    512,
    512,
    (ctx) => {
      ctx.fillStyle = '#7C2D12';
      ctx.fillRect(0, 0, 512, 512);
      for (let r = 0; r < 64; r++) {
        ctx.fillStyle = r % 2 === 0 ? 'rgba(0,0,0,0.16)' : 'rgba(255,200,160,0.06)';
        ctx.fillRect(0, r * 8, 512, 2);
      }
      for (let row = 0; row < 8; row++) {
        const y = 14 + row * 62;
        for (let col = 0; col < 6; col++) {
          const x = 16 + col * 82;
          // Stone lintel & sill
          ctx.fillStyle = '#D6D3D1';
          ctx.fillRect(x - 4, y - 6, 54, 6);
          ctx.fillRect(x - 3, y + 42, 52, 5);
          // Window pane
          ctx.fillStyle = (row + col * 3) % 5 === 0 ? '#FDE68A' : '#0F172A';
          ctx.fillRect(x, y, 46, 42);
          ctx.fillStyle = '#CBD5E1';
          ctx.fillRect(x + 22, y, 2, 42);
          ctx.fillRect(x, y + 20, 46, 2);
        }
      }
    },
    2,
    3
  );

  // 8. 432 Park Avenue White Concrete Square Grid
  const parkGridMap = makeTex(
    512,
    1024,
    (ctx) => {
      ctx.fillStyle = '#F1F5F9';
      ctx.fillRect(0, 0, 512, 1024);
      for (let row = 0; row < 28; row++) {
        for (let col = 0; col < 6; col++) {
          const x = 18 + col * 80;
          const y = 16 + row * 36;
          ctx.fillStyle = (row * 3 + col) % 7 === 0 ? '#FEF08A' : '#0F172A';
          ctx.fillRect(x, y, 56, 24);
          ctx.fillStyle = '#475569';
          ctx.fillRect(x + 27, y, 2, 24);
        }
      }
    },
    1,
    3
  );

  // 9. Times Square Glowing Billboards
  const billboardMarvelMap = makeTex(512, 256, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 512, 256);
    g.addColorStop(0, '#991B1B');
    g.addColorStop(0.5, '#DC2626');
    g.addColorStop(1, '#F59E0B');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 256);
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 10;
    ctx.strokeRect(10, 10, 492, 236);
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.font = 'bold 56px Impact, sans-serif';
    ctx.fillText('MARVEL LEGACY', 256, 112);
    ctx.fillStyle = '#FEF08A';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText('TIMES SQUARE · NYC', 256, 176);
  });

  const billboardBroadwayMap = makeTex(512, 256, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 512, 256);
    g.addColorStop(0, '#0F172A');
    g.addColorStop(0.5, '#1D4ED8');
    g.addColorStop(1, '#06B6D4');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 256);
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 8;
    ctx.strokeRect(12, 12, 488, 232);
    ctx.fillStyle = '#F8FAFC';
    ctx.textAlign = 'center';
    ctx.font = 'bold 46px Impact, sans-serif';
    ctx.fillText('STARK TOWER EXPO', 256, 110);
    ctx.fillStyle = '#38BDF8';
    ctx.font = 'bold 28px monospace';
    ctx.fillText('42ND ST · BROADWAY', 256, 172);
  });

  const billboardBugleMap = makeTex(512, 256, (ctx) => {
    ctx.fillStyle = '#111827';
    ctx.fillRect(0, 0, 512, 256);
    ctx.fillStyle = '#B91C1C';
    ctx.fillRect(14, 14, 484, 96);
    ctx.strokeStyle = '#F8FAFC';
    ctx.lineWidth = 6;
    ctx.strokeRect(14, 14, 484, 228);
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.font = 'bold 52px Georgia, serif';
    ctx.fillText('DAILY BUGLE', 256, 80);
    ctx.fillStyle = '#FDE047';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('NEW YORK EXCLUSIVE', 256, 172);
  });

  // 10. Hudson & NY Harbor Water Texture
  const harborWaterMap = makeTex(
    512,
    512,
    (ctx) => {
      ctx.fillStyle = '#0B3B5E';
      ctx.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 360; i++) {
        const wx = (i * 59) % 512;
        const wy = (i * 89) % 512;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(56, 189, 248, 0.24)' : 'rgba(14, 116, 144, 0.34)';
        ctx.fillRect(wx, wy, 38, 4);
      }
    },
    12,
    12
  );

  return {
    copperPatinaMap,
    tabletMap,
    graniteMap,
    graniteBumpMap,
    limestoneFacadeMap,
    facadeBumpMap,
    wtcGlassMap,
    modernGlassMap,
    brickBrownstoneMap,
    parkGridMap,
    billboardMarvelMap,
    billboardBroadwayMap,
    billboardBugleMap,
    harborWaterMap,
    dispose: () => {
      allTex.forEach((t) => t.dispose());
    },
  };
}

export interface LandmarkBuildContext {
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T;
  trackMat: <T extends THREE.Material>(m: T) => T;
  colliders: CityCollider[];
  raycastTargets: THREE.Object3D[];
}

/**
 * 1-to-1 Proportion Statue of Liberty on Fort Wood Star Pedestal (Liberty Island).
 * Total height ~57m matching real ratio: 11-point star fort -> granite colonnade pedestal -> draped verdigris copper statue + 7-ray crown + blazing torch.
 */
export function buildStatueOfLiberty3D(
  ctx: LandmarkBuildContext,
  nycTex: NycTextureBundle
): { group: THREE.Group; torchFlame: THREE.Mesh; colliders: CityCollider[] } {
  const { trackGeo, trackMat, colliders, raycastTargets } = ctx;
  const spec = STATUE_OF_LIBERTY_SPEC;
  const root = new THREE.Group();
  root.position.set(spec.x, 0, spec.z);
  // Face Southeast toward Manhattan Harbor & player spawn vista!
  root.rotation.y = Math.PI * 0.28;

  const copperMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: '#FFFFFF',
      map: nycTex.copperPatinaMap,
      roughness: 0.54,
      metalness: 0.3,
      clearcoat: 0.16,
    })
  );
  const copperDarkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#347D67',
      roughness: 0.62,
      metalness: 0.28,
    })
  );
  const graniteMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#FFFFFF',
      map: nycTex.graniteMap,
      roughness: 0.84,
      metalness: 0.08,
    })
  );
  const darkRecessMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#1E293B',
      roughness: 0.85,
      metalness: 0.2,
    })
  );
  const goldTorchMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#FEF08A',
      emissive: '#F59E0B',
      emissiveIntensity: 2.35,
      roughness: 0.15,
    })
  );
  const goldTrimMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: '#F5C451',
      metalness: 0.92,
      roughness: 0.18,
      clearcoat: 0.8,
    })
  );
  const tabletMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#FFFFFF',
      map: nycTex.tabletMap,
      roughness: 0.55,
      metalness: 0.25,
    })
  );

  // 1. Liberty Island Circular Seawall Turf Base
  const islandDisk = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(spec.islandRadius, spec.islandRadius + 1.4, 1.2, 28)),
    graniteMat
  );
  islandDisk.position.y = 0.2;
  islandDisk.receiveShadow = true;
  root.add(islandDisk);
  raycastTargets.push(islandDisk);

  // 2. Fort Wood 11-Pointed Star Fortification Base (ExtrudeGeometry)
  const starShape = new THREE.Shape();
  const numPts = spec.fortPoints * 2;
  for (let i = 0; i < numPts; i++) {
    const a = (i / numPts) * Math.PI * 2;
    const r = i % 2 === 0 ? 12.2 : 8.8;
    const sx = Math.cos(a) * r;
    const sy = Math.sin(a) * r;
    if (i === 0) starShape.moveTo(sx, sy);
    else starShape.lineTo(sx, sy);
  }
  starShape.closePath();

  const fortGeo = trackGeo(
    new THREE.ExtrudeGeometry(starShape, {
      depth: spec.fortHeight - 0.8,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: 0.35,
      bevelThickness: 0.4,
    })
  );
  fortGeo.rotateX(-Math.PI / 2);
  const fortMesh = new THREE.Mesh(fortGeo, graniteMat);
  fortMesh.position.y = 0.8;
  fortMesh.castShadow = true;
  fortMesh.receiveShadow = true;
  root.add(fortMesh);
  raycastTargets.push(fortMesh);

  // 3. Neoclassical Granite Pedestal (Stepped Base + Arched Colonnade + Observation Balcony)
  const pedBaseY = spec.fortHeight + 0.4;
  const pedPlinth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(10.6, 3.2, 10.6)), graniteMat);
  pedPlinth.position.y = pedBaseY + 1.6;
  pedPlinth.castShadow = true;
  pedPlinth.receiveShadow = true;
  root.add(pedPlinth);

  const pedShaft = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(4.4, 5.2, 10.6, 4)),
    graniteMat
  );
  pedShaft.rotation.y = Math.PI / 4;
  pedShaft.position.y = pedBaseY + 3.2 + 5.3;
  pedShaft.castShadow = true;
  pedShaft.receiveShadow = true;
  root.add(pedShaft);

  // Colonnade recessed niches & pilasters on all 4 facades
  for (let side = 0; side < 4; side++) {
    const facGrp = new THREE.Group();
    facGrp.rotation.y = (side * Math.PI) / 2;
    for (let col = -1; col <= 1; col++) {
      const niche = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.15, 3.6, 0.35)), darkRecessMat);
      niche.position.set(col * 1.8, pedBaseY + 9.4, 3.4);
      facGrp.add(niche);
    }
    for (let pil = -2; pil <= 2; pil++) {
      const pillar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.48, 5.2, 0.48)), graniteMat);
      pillar.position.set(pil * 1.45, pedBaseY + 9.2, 3.55);
      facGrp.add(pillar);
    }
    root.add(facGrp);
  }

  // Balcony observation deck at top of pedestal (y ≈ 26m)
  const balconyY = pedBaseY + spec.pedestalHeight - 2.6;
  const balconyDeck = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(9.2, 1.3, 9.2)),
    graniteMat
  );
  balconyDeck.position.y = balconyY;
  balconyDeck.castShadow = true;
  balconyDeck.receiveShadow = true;
  root.add(balconyDeck);

  const upperPlinth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.6, 2.2, 6.6)), graniteMat);
  upperPlinth.position.y = balconyY + 1.75;
  root.add(upperPlinth);
  raycastTargets.push(pedPlinth, pedShaft, balconyDeck, upperPlinth);

  // 4. LADY LIBERTY VERDIGRIS COPPER STATUE (Heel y = statueBaseY ≈ 26.8m -> Torch Tip ≈ 57.5m)
  const statueBaseY = balconyY + 2.85;
  const statueGrp = new THREE.Group();
  statueGrp.position.y = statueBaseY;

  // Sculpted Draped Chiton Robe (LatheGeometry with fluted drapery folds!)
  const robeProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(3.1, 0.0),
    new THREE.Vector2(2.85, 3.0),
    new THREE.Vector2(2.45, 6.5),
    new THREE.Vector2(2.25, 10.5),
    new THREE.Vector2(1.85, 13.8),
    new THREE.Vector2(2.15, 16.4),
    new THREE.Vector2(2.35, 18.2),
    new THREE.Vector2(1.45, 19.6),
    new THREE.Vector2(0.0, 19.8),
  ];
  const robeGeo = trackGeo(new THREE.LatheGeometry(robeProfile, 36));
  const robePos = robeGeo.attributes.position;
  for (let i = 0; i < robePos.count; i++) {
    const vx = robePos.getX(i);
    const vy = robePos.getY(i);
    const vz = robePos.getZ(i);
    const r = Math.hypot(vx, vz);
    if (r > 0.2) {
      const theta = Math.atan2(vz, vx);
      const pleat = Math.sin(theta * 14 + vy * 0.25) * 0.16 * Math.min(1, r / 2.2);
      const scale = (r + pleat) / r;
      robePos.setX(i, vx * scale);
      robePos.setZ(i, vz * scale);
    }
  }
  robeGeo.computeVertexNormals();
  const robeMesh = new THREE.Mesh(robeGeo, copperMat);
  robeMesh.castShadow = true;
  robeMesh.receiveShadow = true;
  statueGrp.add(robeMesh);

  // Over-shoulder Pallium Sash Drape (TubeGeometry wrapping torso)
  const sashCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.45, 18.8, -0.35),
    new THREE.Vector3(-0.6, 16.6, 1.85),
    new THREE.Vector3(1.55, 13.4, 1.55),
    new THREE.Vector3(2.2, 8.6, 0.4),
    new THREE.Vector3(1.6, 2.5, -1.6),
  ]);
  const sashMesh = new THREE.Mesh(
    trackGeo(new THREE.TubeGeometry(sashCurve, 24, 0.56, 8, false)),
    copperMat
  );
  sashMesh.castShadow = true;
  statueGrp.add(sashMesh);

  // Broken Shackles & Stepping Foot at base of robe
  const steppingFoot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.1, 0.75, 1.9)), copperDarkMat);
  steppingFoot.position.set(1.0, 0.4, -2.55);
  const shackleRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.45, 0.11, 6, 12, Math.PI * 1.45)), copperDarkMat);
  shackleRing.rotation.x = Math.PI / 2;
  shackleRing.position.set(-1.3, 0.25, 2.9);
  statueGrp.add(steppingFoot, shackleRing);

  // Classical Neck, Sculpted Head, Roman Hair & 7-Ray Crown
  const headGrp = new THREE.Group();
  headGrp.position.set(0, 21.1, 0.15);

  const neck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.88, 1.08, 1.7, 14)), copperMat);
  neck.position.y = -1.1;
  const cranium = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(1.48, 20, 16)), copperMat);
  cranium.scale.set(0.9, 1.12, 0.96);
  cranium.castShadow = true;

  // Facial Brow, Nose Ridge & Chin
  const nose = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.62, 0.34)), copperMat);
  nose.position.set(0, 0.04, 1.38);
  nose.rotation.x = -0.18;
  const brow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 0.18, 0.22)), copperDarkMat);
  brow.position.set(0, 0.36, 1.28);
  const hairBun = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.75, 12, 10)), copperDarkMat);
  hairBun.position.set(0, -0.35, -1.25);

  // Crown Diadem Band + Recessed Crown Observation Windows + 7 Radiating Crown Spikes!
  const diadem = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.38, 0.22, 8, 24, Math.PI * 1.25)), copperMat);
  diadem.rotation.x = Math.PI * 0.42;
  diadem.rotation.z = -Math.PI * 0.125;
  diadem.position.set(0, 0.72, 0.25);
  headGrp.add(neck, cranium, nose, brow, hairBun, diadem);

  // Crown window recesses
  for (let w = -3; w <= 3; w++) {
    const ang = w * 0.22;
    const win = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 0.24, 0.12)), darkRecessMat);
    win.position.set(Math.sin(ang) * 1.44, 0.84, Math.cos(ang) * 1.44);
    win.rotation.y = ang;
    headGrp.add(win);
  }

  // 7 Authentic Crown Rays
  for (let r = 0; r < spec.crownRays; r++) {
    const frac = (r - 3) / 3; // -1..+1
    const rayAngle = frac * 1.08;
    const rayLen = 2.55 - Math.abs(frac) * 0.35;
    const ray = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.16, rayLen, 6)), copperMat);
    ray.position.set(
      Math.sin(rayAngle) * (1.35 + rayLen * 0.42),
      1.15 + Math.cos(rayAngle * 0.6) * (rayLen * 0.42),
      0.28
    );
    ray.rotation.z = -rayAngle;
    ray.rotation.x = 0.22;
    ray.castShadow = true;
    headGrp.add(ray);
  }
  statueGrp.add(headGrp);

  // Left Arm Cradling the Engraved Tablet ("JULY IV MDCCLXXVI")
  const leftShoulder = new THREE.Vector3(-2.05, 18.0, 0.2);
  const leftElbow = new THREE.Vector3(-2.75, 14.8, 0.9);
  const leftHand = new THREE.Vector3(-1.85, 15.8, 2.05);
  const leftArmGeo = trackGeo(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3([leftShoulder, leftElbow, leftHand]), 14, 0.56, 10, false)
  );
  const leftArmMesh = new THREE.Mesh(leftArmGeo, copperMat);
  leftArmMesh.castShadow = true;
  statueGrp.add(leftArmMesh);

  const tabletMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.75, 2.35, 0.42)), tabletMat);
  tabletMesh.position.set(-1.92, 16.05, 2.15);
  tabletMesh.rotation.set(-0.22, -0.35, 0.24);
  tabletMesh.castShadow = true;
  statueGrp.add(tabletMesh);

  // Right Arm Raised High Holding the Torch of Enlightenment
  const rightShoulder = new THREE.Vector3(2.05, 18.0, 0.15);
  const rightElbow = new THREE.Vector3(2.95, 21.8, 0.75);
  const rightHand = new THREE.Vector3(2.85, 25.4, 1.35);
  const rightArmGeo = trackGeo(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3([rightShoulder, rightElbow, rightHand]), 16, 0.58, 10, false)
  );
  const rightArmMesh = new THREE.Mesh(rightArmGeo, copperMat);
  rightArmMesh.castShadow = true;
  statueGrp.add(rightArmMesh);

  // Torch Handle + Observation Balcony Rim + Sculpted Blazing Golden Flame
  const torchGrp = new THREE.Group();
  torchGrp.position.copy(rightHand);
  const torchHandle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.22, 2.8, 10)), copperMat);
  torchHandle.position.y = 1.2;
  const torchRim = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.95, 0.42, 0.75, 14)), goldTrimMat);
  torchRim.position.y = 2.75;
  const torchFlame = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.55, 2.15, 10)), goldTorchMat);
  torchFlame.position.y = 4.15;
  torchGrp.add(torchHandle, torchRim, torchFlame);
  statueGrp.add(torchGrp);

  root.add(statueGrp);
  raycastTargets.push(robeMesh, tabletMesh);

  // Ground + Pedestal + Statue Colliders (climbable & web-swingable!)
  colliders.push(
    {
      id: 'liberty_fort_wood',
      x: spec.x,
      y: 0,
      z: spec.z,
      w: 20,
      h: spec.fortHeight,
      d: 20,
      climbable: true,
      kind: 'building',
    },
    {
      id: 'liberty_pedestal',
      x: spec.x,
      y: 0,
      z: spec.z,
      w: 9.6,
      h: spec.fortHeight + spec.pedestalHeight,
      d: 9.6,
      climbable: true,
      kind: 'building',
    },
    {
      id: 'liberty_statue_shaft',
      x: spec.x,
      y: 0,
      z: spec.z,
      w: 5.5,
      h: spec.fortHeight + spec.pedestalHeight + spec.statueHeight - 4,
      d: 5.5,
      climbable: true,
      kind: 'pillar',
    }
  );

  return { group: root, torchFlame, colliders };
}

/**
 * Builds an authentic 1-to-1 architectural replica of each iconic New York City skyscraper.
 */
export function buildNycSkyscraper3D(
  spec: NycSkyscraperSpec,
  ctx: LandmarkBuildContext,
  nycTex: NycTextureBundle,
  windowFallbackMat: THREE.Material
): THREE.Group {
  const { trackGeo, trackMat, colliders, raycastTargets } = ctx;
  const grp = new THREE.Group();
  grp.position.set(spec.x, 0, spec.z);

  const limestoneMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#FFFFFF',
      map: nycTex.limestoneFacadeMap,
      bumpMap: nycTex.facadeBumpMap,
      bumpScale: 0.28,
      roughness: 0.56,
      metalness: 0.16,
    })
  );
  const wtcGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: '#FFFFFF',
      map: nycTex.wtcGlassMap,
      bumpMap: nycTex.facadeBumpMap,
      bumpScale: 0.15,
      roughness: 0.12,
      metalness: 0.72,
      clearcoat: 0.9,
      emissive: '#0C4A6E',
      emissiveIntensity: 0.28,
    })
  );
  const modernGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: '#FFFFFF',
      map: nycTex.modernGlassMap,
      bumpMap: nycTex.facadeBumpMap,
      bumpScale: 0.18,
      roughness: 0.16,
      metalness: 0.65,
      clearcoat: 0.85,
    })
  );
  const silverSteelMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: '#E2E8F0',
      metalness: 0.92,
      roughness: 0.16,
      clearcoat: 0.75,
    })
  );
  const darkSteelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#1E293B',
      metalness: 0.78,
      roughness: 0.28,
    })
  );
  const graniteMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#FFFFFF',
      map: nycTex.graniteMap,
      bumpMap: nycTex.graniteBumpMap,
      bumpScale: 0.24,
      roughness: 0.78,
      metalness: 0.12,
    })
  );
  const lobbyGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#FEF3C7',
      emissive: '#F59E0B',
      emissiveIntensity: 0.65,
      roughness: 0.2,
    })
  );
  const cedarTankMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#78350F', roughness: 0.85, metalness: 0.05 })
  );
  const beaconMat = trackMat(
    new THREE.MeshBasicMaterial({ color: '#EF4444' })
  );

  // Shared Ground-Floor Storefront Glass & Entrance Marquee Canopy for Street Realism
  const addStreetLobby = (w: number, d: number) => {
    const lobbyGlass = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(w + 0.25, 3.0, d + 0.25)),
      lobbyGlowMat
    );
    lobbyGlass.position.y = 1.55;
    const bandTrim = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(w + 0.45, 0.35, d + 0.45)),
      darkSteelMat
    );
    bandTrim.position.y = 3.15;
    const canopy = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(w * 0.56, 0.26, d + 1.5)),
      darkSteelMat
    );
    canopy.position.y = 3.45;
    grp.add(lobbyGlass, bandTrim, canopy);
  };

  // Shared Authentic NYC Rooftop Cedar Water Tower + HVAC Unit
  const addRooftopMechanics = (topY: number, ox: number, oz: number) => {
    const legH = 1.8;
    const barrel = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.1, 1.15, 2.2, 12)), cedarTankMat);
    barrel.position.set(ox, topY + legH + 1.1, oz);
    const roofCone = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(1.22, 0.75, 12)), darkSteelMat);
    roofCone.position.set(ox, topY + legH + 2.55, oz);
    const stilts = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.85, 0.95, legH, 4)), darkSteelMat);
    stilts.position.set(ox, topY + legH * 0.5, oz);
    const hvac = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.4, 1.1, 1.8)), silverSteelMat);
    hvac.position.set(-ox * 0.8, topY + 0.55, -oz * 0.8);
    grp.add(barrel, roofCone, stilts, hvac);
  };

  if (spec.kind === 'one_wtc') {
    // 1. One World Trade Center (Freedom Tower): Fluted Glass/Titanium Podium + Chamfered Octagonal Glass Monolith + Spire
    const podH = 14;
    const pod = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(spec.w + 1.0, podH, spec.d + 1.0)), darkSteelMat);
    pod.position.y = podH / 2;
    pod.castShadow = true;
    pod.receiveShadow = true;
    grp.add(pod);
    // Iconic vertical fluted titanium-glass louver fins around the One WTC podium
    for (let f = -3; f <= 3; f++) {
      const finF = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, podH - 1.2, 0.45)), silverSteelMat);
      finF.position.set(f * 2.1, podH * 0.52, (spec.d + 1.0) * 0.5 + 0.16);
      const finB = finF.clone();
      finB.position.z = -(spec.d + 1.0) * 0.5 - 0.16;
      const finL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.45, podH - 1.2, 0.42)), silverSteelMat);
      finL.position.set(-(spec.w + 1.0) * 0.5 - 0.16, podH * 0.52, f * 2.1);
      const finR = finL.clone();
      finR.position.x = (spec.w + 1.0) * 0.5 + 0.16;
      grp.add(finF, finB, finL, finR);
    }
    const podCollar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(spec.w + 1.4, 0.9, spec.d + 1.4)), silverSteelMat);
    podCollar.position.y = podH;
    grp.add(podCollar);
    addStreetLobby(spec.w + 1.0, spec.d + 1.0);

    const mainH = spec.h - podH;
    const shaft = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(spec.w * 0.52, spec.w * 0.72, mainH, 8)),
      wtcGlassMat
    );
    shaft.position.y = podH + mainH / 2;
    shaft.rotation.y = Math.PI / 8;
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    grp.add(shaft);

    // Corner chamfer steel mullions accentuating the 8-triangle facets
    const innerCore = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(spec.w * 0.68, mainH + 1.5, spec.d * 0.68)),
      wtcGlassMat
    );
    innerCore.position.y = podH + mainH / 2;
    innerCore.rotation.y = Math.PI / 4;
    grp.add(innerCore);

    // Rooftop Communication Ring & 22m Spire
    const commRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(4.4, 0.45, 8, 24)), silverSteelMat);
    commRing.rotation.x = Math.PI / 2;
    commRing.position.y = spec.h + 1.2;
    const spireBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.6, 2.4, 5, 8)), silverSteelMat);
    spireBase.position.y = spec.h + 2.5;
    const spireNeedle = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.14, 0.65, spec.spireHeight, 10)),
      silverSteelMat
    );
    spireNeedle.position.y = spec.h + spec.spireHeight / 2;
    const beacon = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.65, 8, 8)), beaconMat);
    beacon.position.y = spec.h + spec.spireHeight + 0.4;
    grp.add(commRing, spireBase, spireNeedle, beacon);
    raycastTargets.push(pod, shaft, innerCore);
  } else if (spec.kind === 'empire_state') {
    // 2. Empire State Building: 5-Story Limestone Base -> Multi-Setback Art Deco Tower -> Silver Mooring Mast & Spire
    const baseH = 9;
    const lowerSetH = 22;
    const midSetH = 26;
    const topSetH = spec.h - baseH - lowerSetH - midSetH;

    const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(spec.w + 1.6, baseH, spec.d + 1.4)), graniteMat);
    base.position.y = baseH / 2;
    base.castShadow = true;
    base.receiveShadow = true;
    addStreetLobby(spec.w + 1.6, spec.d + 1.4);

    const tier1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(spec.w, lowerSetH, spec.d)), limestoneMat);
    tier1.position.y = baseH + lowerSetH / 2;
    tier1.castShadow = true;
    tier1.receiveShadow = true;

    const tier2 = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(spec.w * 0.76, midSetH, spec.d * 0.78)),
      limestoneMat
    );
    tier2.position.y = baseH + lowerSetH + midSetH / 2;
    tier2.castShadow = true;
    tier2.receiveShadow = true;

    const tier3 = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(spec.w * 0.56, Math.max(10, topSetH), spec.d * 0.58)),
      limestoneMat
    );
    tier3.position.y = baseH + lowerSetH + midSetH + Math.max(10, topSetH) / 2;
    tier3.castShadow = true;

    // Iconic Metallic Art Deco Mooring Mast + Observatory Lantern + Needle Spire
    const obsDeck = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(spec.w * 0.62, 1.4, spec.d * 0.64)),
      silverSteelMat
    );
    obsDeck.position.y = spec.h;
    const mast = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(2.1, 3.0, spec.spireHeight * 0.56, 12)),
      silverSteelMat
    );
    mast.position.y = spec.h + spec.spireHeight * 0.28;
    const spire = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.14, 0.72, spec.spireHeight * 0.55, 8)),
      silverSteelMat
    );
    spire.position.y = spec.h + spec.spireHeight * 0.72;
    const crownGlow = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.6, 8, 8)),
      trackMat(new THREE.MeshBasicMaterial({ color: '#FDE047' }))
    );
    crownGlow.position.y = spec.h + spec.spireHeight + 0.3;

    grp.add(base, tier1, tier2, tier3, obsDeck, mast, spire, crownGlow);
    raycastTargets.push(base, tier1, tier2, tier3);
  } else if (spec.kind === 'chrysler') {
    // 3. Chrysler Building: Terraced Art Deco Sunburst Stainless-Steel Arch Crown + Needle Spire
    const pod = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(spec.w + 1.2, 10, spec.d + 1.2)), graniteMat);
    pod.position.y = 5;
    pod.castShadow = true;
    addStreetLobby(spec.w + 1.2, spec.d + 1.2);

    const shaftH = spec.h - 10;
    const shaft = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(spec.w, shaftH, spec.d)), limestoneMat);
    shaft.position.y = 10 + shaftH / 2;
    shaft.castShadow = true;
    shaft.receiveShadow = true;

    // Gargoyle Eagle Corner Accents at ~48m setback
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const gargoyle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.1, 0.6, 1.8)), silverSteelMat);
        gargoyle.position.set(sx * (spec.w * 0.5 + 0.4), spec.h - 3.5, sz * (spec.d * 0.5 + 0.4));
        grp.add(gargoyle);
      }
    }

    grp.add(pod, shaft);

    // 7 Iconic Terraced Semicircular Steel Sunburst Arches
    let crownY = spec.h;
    for (let t = 0; t < 7; t++) {
      const archR = spec.w * 0.48 * Math.pow(0.84, t);
      const archH = 2.6 - t * 0.14;
      const dome = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(archR, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.46)),
        silverSteelMat
      );
      dome.scale.set(1, 0.72, 1);
      dome.position.y = crownY;
      grp.add(dome);

      // Luminous triangular sunburst windows around arch tier
      const triGlow = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(archR * 0.96, archR * 0.99, 0.42, 12)),
        trackMat(new THREE.MeshBasicMaterial({ color: '#FEF08A' }))
      );
      triGlow.position.y = crownY + 0.45;
      grp.add(triGlow);
      crownY += archH * 0.76;
    }

    const needle = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.1, 0.52, spec.spireHeight * 0.65, 8)),
      silverSteelMat
    );
    needle.position.y = crownY + spec.spireHeight * 0.32;
    grp.add(needle);
    raycastTargets.push(pod, shaft);
  } else if (spec.kind === 'flatiron') {
    // 4. Flatiron Building: Authentic 22-Degree Triangular Beaux-Arts Limestone Wedge with Normalized Facade UVs!
    const tri = new THREE.Shape();
    tri.moveTo(0, -spec.d * 0.62); // Sharp prow pointing north toward 23rd & Broadway!
    tri.lineTo(-spec.w * 0.58, spec.d * 0.42);
    tri.lineTo(spec.w * 0.58, spec.d * 0.42);
    tri.closePath();

    const wedgeGeo = trackGeo(
      new THREE.ExtrudeGeometry(tri, {
        depth: spec.h,
        bevelEnabled: true,
        bevelThickness: 0.25,
        bevelSize: 0.22,
        bevelSegments: 2,
      })
    );
    wedgeGeo.rotateX(-Math.PI / 2);
    // Remap ExtrudeGeometry world-meter UVs cleanly into [0..1] window proportions
    const posAttr = wedgeGeo.attributes.position as THREE.BufferAttribute;
    const normAttr = wedgeGeo.attributes.normal as THREE.BufferAttribute;
    const uvAttr = wedgeGeo.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < posAttr.count; i++) {
      const px = posAttr.getX(i);
      const py = posAttr.getY(i);
      const pz = posAttr.getZ(i);
      const nx = normAttr.getX(i);
      const nz = normAttr.getZ(i);
      const horiz = Math.abs(nx) > Math.abs(nz) ? pz : px;
      uvAttr.setXY(i, horiz / 13 + 0.5, py / Math.max(12, spec.h));
    }
    uvAttr.needsUpdate = true;

    const wedge = new THREE.Mesh(wedgeGeo, limestoneMat);
    wedge.castShadow = true;
    wedge.receiveShadow = true;

    const corniceGeo = trackGeo(
      new THREE.ExtrudeGeometry(tri, {
        depth: 1.4,
        bevelEnabled: true,
        bevelThickness: 0.4,
        bevelSize: 0.75,
        bevelSegments: 2,
      })
    );
    corniceGeo.rotateX(-Math.PI / 2);
    const cornice = new THREE.Mesh(corniceGeo, graniteMat);
    cornice.position.y = spec.h - 1.1;

    // Intermediate Beaux-Arts Rusticated Belt Courses & Ground Storefront Base
    const midBeltGeo = trackGeo(
      new THREE.ExtrudeGeometry(tri, {
        depth: 0.55,
        bevelEnabled: false,
      })
    );
    midBeltGeo.rotateX(-Math.PI / 2);
    const midBelt = new THREE.Mesh(midBeltGeo, graniteMat);
    midBelt.scale.set(1.04, 1, 1.04);
    midBelt.position.y = 6.2;
    const upperBelt = midBelt.clone();
    upperBelt.position.y = spec.h * 0.74;

    grp.add(wedge, cornice, midBelt, upperBelt);
    raycastTargets.push(wedge, cornice);
  } else if (spec.kind === 'rockefeller') {
    // 5. 30 Rockefeller Plaza: Slender Stepped Limestone Slabs + Top of the Rock Deck
    const wingL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(spec.w * 0.36, spec.h * 0.64, spec.d * 0.85)), limestoneMat);
    wingL.position.set(-spec.w * 0.34, spec.h * 0.32, 0);
    wingL.castShadow = true;
    const wingR = wingL.clone();
    wingR.position.x = spec.w * 0.34;

    const core = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(spec.w * 0.56, spec.h, spec.d)), limestoneMat);
    core.position.y = spec.h / 2;
    core.castShadow = true;
    core.receiveShadow = true;

    const deck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(spec.w * 0.62, 1.2, spec.d * 1.06)), silverSteelMat);
    deck.position.y = spec.h - 0.5;
    addStreetLobby(spec.w * 0.56, spec.d);
    grp.add(wingL, wingR, core, deck);
    raycastTargets.push(wingL, wingR, core);
  } else if (spec.kind === 'park_432') {
    // 6. 432 Park Avenue: Ultra-Slender Square Concrete Grid with Open Wind-Floor Cutouts
    const gridMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#FFFFFF',
        map: nycTex.parkGridMap,
        roughness: 0.38,
        metalness: 0.25,
      })
    );
    const segH = 11.5;
    const segments = Math.max(3, Math.floor(spec.h / 14));
    for (let s = 0; s < segments; s++) {
      const sy = s * 14 + segH / 2;
      const block = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(spec.w, segH, spec.d)), gridMat);
      block.position.y = sy;
      block.castShadow = true;
      block.receiveShadow = true;
      grp.add(block);
      raycastTargets.push(block);

      // Structural corner columns bridging wind-floor gap
      if (s < segments - 1) {
        for (const cx of [-1, 1]) {
          for (const cz of [-1, 1]) {
            const col = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.1, 2.6, 1.1)), gridMat);
            col.position.set(cx * (spec.w * 0.42), sy + segH / 2 + 1.25, cz * (spec.d * 0.42));
            grp.add(col);
          }
        }
      }
    }
  } else if (spec.kind === 'times_square') {
    // 7. Times Square Media Tower with Bright Multi-Level LED Screens & Structural Mullions
    const pod = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(spec.w + 0.5, 4.4, spec.d + 0.5)), darkSteelMat);
    pod.position.y = 2.2;
    const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(spec.w, spec.h - 4.4, spec.d)), modernGlassMat);
    base.position.y = 4.4 + (spec.h - 4.4) / 2;
    base.castShadow = true;
    base.receiveShadow = true;

    const screen1Mat = trackMat(new THREE.MeshBasicMaterial({ map: nycTex.billboardMarvelMap }));
    const screen2Mat = trackMat(new THREE.MeshBasicMaterial({ map: nycTex.billboardBroadwayMap }));
    const screen3Mat = trackMat(new THREE.MeshBasicMaterial({ map: nycTex.billboardBugleMap }));

    const isEast = spec.x > 0;
    const screenFront = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(spec.w * 0.94, 6.4)),
      isEast ? screen3Mat : screen1Mat
    );
    screenFront.position.set(0, 12.5, spec.d * 0.5 + 0.16);
    const screenLower = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(spec.w * 0.9, 4.6)),
      isEast ? screen1Mat : screen3Mat
    );
    screenLower.position.set(0, 6.5, spec.d * 0.5 + 0.16);

    const screenSide = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(spec.d * 0.94, 6.4)), screen2Mat);
    screenSide.rotation.y = isEast ? -Math.PI / 2 : Math.PI / 2;
    screenSide.position.set((isEast ? -1 : 1) * (spec.w * 0.5 + 0.16), 14.5, 0);

    const screenBack = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(spec.w * 0.9, 5.6)), screen2Mat);
    screenBack.rotation.y = Math.PI;
    screenBack.position.set(0, 18, -spec.d * 0.5 - 0.16);

    const spire = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.5, spec.spireHeight, 8)), silverSteelMat);
    spire.position.y = spec.h + spec.spireHeight / 2;
    addStreetLobby(spec.w, spec.d);
    addRooftopMechanics(spec.h, spec.w * 0.24, -spec.d * 0.24);
    grp.add(pod, base, screenFront, screenLower, screenSide, screenBack, spire);
    raycastTargets.push(base, pod);
  } else {
    // 8. SoHo / Tribeca Authentic Brick & Cast-Iron Brownstone Block
    const brickMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#FFFFFF',
        map: nycTex.brickBrownstoneMap,
        bumpMap: nycTex.facadeBumpMap,
        bumpScale: 0.22,
        roughness: 0.74,
      })
    );
    const pod = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(spec.w + 0.6, 3.8, spec.d + 0.6)), graniteMat);
    pod.position.y = 1.9;
    const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(spec.w, spec.h - 3.8, spec.d)), brickMat);
    body.position.y = 3.8 + (spec.h - 3.8) / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    const roofRim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(spec.w + 0.8, 0.9, spec.d + 0.8)), graniteMat);
    roofRim.position.y = spec.h - 0.45;
    addStreetLobby(spec.w, spec.d);
    addRooftopMechanics(spec.h, spec.w * 0.22, spec.d * 0.22);
    grp.add(pod, body, roofRim);
    raycastTargets.push(pod, body, roofRim);
  }

  colliders.push({
    id: spec.id,
    x: spec.x,
    y: 0,
    z: spec.z,
    w: spec.w,
    h: spec.h,
    d: spec.d,
    climbable: true,
    kind: 'building',
  });

  return grp;
}

/**
 * Authentic Brooklyn Bridge spanning New York Harbor with Twin Neo-Gothic Double-Arch Stone Towers & Suspension Cables.
 */
export function buildBrooklynBridge3D(
  ctx: LandmarkBuildContext,
  nycTex: NycTextureBundle
): THREE.Group {
  const { trackGeo, trackMat, colliders, raycastTargets } = ctx;
  const spec = BROOKLYN_BRIDGE_SPEC;
  const grp = new THREE.Group();

  const graniteMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#FFFFFF',
      map: nycTex.graniteMap,
      roughness: 0.8,
      metalness: 0.1,
    })
  );
  const deckMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.72, metalness: 0.18 })
  );
  const cableMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#CBD5E1', metalness: 0.78, roughness: 0.28 })
  );

  // Main Bridge Roadway Deck
  const spanLen = Math.abs(spec.spanStartX - spec.spanEndX);
  const centerX = (spec.spanStartX + spec.spanEndX) * 0.5;
  const deck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(spanLen, 1.1, spec.width)), deckMat);
  deck.position.set(centerX, spec.deckY, spec.z);
  deck.castShadow = true;
  deck.receiveShadow = true;
  grp.add(deck);
  raycastTargets.push(deck);

  // Approach Ramps (Manhattan East approach + Harbor West ramp)
  const rampEast = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(16.5, 0.85, spec.width)), deckMat);
  rampEast.position.set(spec.spanStartX + 7.2, spec.deckY * 0.5, spec.z);
  rampEast.rotation.z = -0.44;
  const rampWest = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(16.5, 0.85, spec.width)), deckMat);
  rampWest.position.set(spec.spanEndX - 7.2, spec.deckY * 0.5, spec.z);
  rampWest.rotation.z = 0.44;
  grp.add(rampEast, rampWest);
  raycastTargets.push(rampEast, rampWest);

  // Twin Neo-Gothic Granite Towers (3 piers + Gothic pointed arch lintels + cornice caps)
  for (const tx of [spec.tower1X, spec.tower2X]) {
    const tower = new THREE.Group();
    tower.position.set(tx, 0, spec.z);
    for (const pz of [-4.6, 0, 4.6]) {
      const pier = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, spec.towerHeight, 1.5)), graniteMat);
      pier.position.set(0, spec.towerHeight / 2, pz);
      pier.castShadow = true;
      tower.add(pier);
      raycastTargets.push(pier);
    }
    const upperHeader = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2.8, 4.6, spec.width + 1.2)),
      graniteMat
    );
    upperHeader.position.set(0, spec.towerHeight - 2.3, 0);
    const corniceCap = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(3.3, 1.1, spec.width + 1.8)),
      graniteMat
    );
    corniceCap.position.set(0, spec.towerHeight + 0.4, 0);
    tower.add(upperHeader, corniceCap);
    grp.add(tower);

    colliders.push({
      id: `brooklyn_tower_${tx}`,
      x: tx,
      y: 0,
      z: spec.z,
      w: 3.0,
      h: spec.towerHeight,
      d: spec.width + 1.4,
      climbable: true,
      kind: 'pillar',
    });
  }

  // Parabolic Main Steel Cables + Vertical Deck Suspender Hangers
  const cableZOffsets = [-4.6, 0, 4.6];
  const suspGeo = trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 1, 5));
  for (const cz of cableZOffsets) {
    const mainCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(spec.spanStartX + 2, spec.deckY + 0.5, spec.z + cz),
      new THREE.Vector3(spec.tower1X, spec.towerHeight, spec.z + cz),
      new THREE.Vector3((spec.tower1X + spec.tower2X) * 0.5, spec.deckY + 3.2, spec.z + cz),
      new THREE.Vector3(spec.tower2X, spec.towerHeight, spec.z + cz),
      new THREE.Vector3(spec.spanEndX - 2, spec.deckY + 0.5, spec.z + cz),
    ]);
    const mainCable = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(mainCurve, 32, 0.22, 6, false)),
      cableMat
    );
    grp.add(mainCable);

    for (let s = 1; s <= 11; s++) {
      const pt = mainCurve.getPoint(s / 12);
      const dropH = Math.max(0.5, pt.y - spec.deckY);
      const hanger = new THREE.Mesh(suspGeo, cableMat);
      hanger.scale.y = dropH;
      hanger.position.set(pt.x, spec.deckY + dropH * 0.5, pt.z);
      grp.add(hanger);
    }
  }

  colliders.push({
    id: 'brooklyn_bridge_deck',
    x: centerX,
    y: 0,
    z: spec.z,
    w: spanLen,
    h: spec.deckY + 0.55,
    d: spec.width,
    climbable: true,
    kind: 'bridge',
  });

  return grp;
}
