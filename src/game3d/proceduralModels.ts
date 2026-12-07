import * as THREE from 'three';
import {
  AuraDef,
  BossDef,
  CarDef,
  EnemyKind,
  HeroModelVariant,
  SeasonTheme,
  SkinDef,
  SpiderAnimState,
  WeaponDef,
} from '../types/spider3d';

export interface ProceduralTextureSet {
  skyscraperWindowMap: THREE.CanvasTexture;
  roadAsphaltMap: THREE.CanvasTexture;
  contactShadowMap: THREE.CanvasTexture;
  groundDetailMap: THREE.CanvasTexture;
  dispose: () => void;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  // 1. Skyscraper Illuminated Window Grid
  const winCanvas = document.createElement('canvas');
  winCanvas.width = 256;
  winCanvas.height = 512;
  const wCtx = winCanvas.getContext('2d')!;
  wCtx.fillStyle = '#0F172A';
  wCtx.fillRect(0, 0, 256, 512);
  for (let y = 12; y < 500; y += 26) {
    for (let x = 14; x < 242; x += 28) {
      const lit = ((x * 13 + y * 7) % 11) > 2;
      wCtx.fillStyle = lit
        ? (x + y) % 5 === 0
          ? '#FDE68A'
          : '#7DD3FC'
        : '#1E293B';
      wCtx.fillRect(x, y, 16, 16);
    }
  }
  const skyscraperWindowMap = new THREE.CanvasTexture(winCanvas);
  skyscraperWindowMap.colorSpace = THREE.SRGBColorSpace;
  skyscraperWindowMap.wrapS = THREE.RepeatWrapping;
  skyscraperWindowMap.wrapT = THREE.RepeatWrapping;
  skyscraperWindowMap.anisotropy = maxAnisotropy;

  // 2. Road Asphalt + Lane Striping
  const roadCanvas = document.createElement('canvas');
  roadCanvas.width = 256;
  roadCanvas.height = 256;
  const rCtx = roadCanvas.getContext('2d')!;
  rCtx.fillStyle = '#18202C';
  rCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 650; i++) {
    const rx = (i * 73) % 256;
    const ry = (i * 139) % 256;
    rCtx.fillStyle = i % 2 === 0 ? '#1E293B' : '#111827';
    rCtx.fillRect(rx, ry, 2, 2);
  }
  rCtx.fillStyle = '#F59E0B';
  rCtx.fillRect(124, 0, 8, 256);
  rCtx.fillStyle = '#E2E8F0';
  rCtx.fillRect(10, 0, 6, 256);
  rCtx.fillRect(240, 0, 6, 256);
  const roadAsphaltMap = new THREE.CanvasTexture(roadCanvas);
  roadAsphaltMap.colorSpace = THREE.SRGBColorSpace;
  roadAsphaltMap.wrapS = THREE.RepeatWrapping;
  roadAsphaltMap.wrapT = THREE.RepeatWrapping;
  roadAsphaltMap.repeat.set(1, 16);
  roadAsphaltMap.anisotropy = maxAnisotropy;

  // 3. Soft Radial Contact Shadow Disc
  const shCanvas = document.createElement('canvas');
  shCanvas.width = 128;
  shCanvas.height = 128;
  const sCtx = shCanvas.getContext('2d')!;
  const grad = sCtx.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
  grad.addColorStop(0.6, 'rgba(0, 0, 0, 0.28)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  sCtx.fillStyle = grad;
  sCtx.fillRect(0, 0, 128, 128);
  const contactShadowMap = new THREE.CanvasTexture(shCanvas);
  contactShadowMap.colorSpace = THREE.SRGBColorSpace;

  // 4. Subtle Ground Detail Tile (balanced mid-tone so snow/turf never washes out highlights)
  const gCanvas = document.createElement('canvas');
  gCanvas.width = 256;
  gCanvas.height = 256;
  const gCtx = gCanvas.getContext('2d')!;
  gCtx.fillStyle = '#B8C4D4';
  gCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 400; i++) {
    const gx = (i * 61) % 256;
    const gy = (i * 97) % 256;
    gCtx.fillStyle = i % 3 === 0 ? '#94A3B8' : '#CBD5E1';
    gCtx.fillRect(gx, gy, 6, 6);
  }
  const groundDetailMap = new THREE.CanvasTexture(gCanvas);
  groundDetailMap.colorSpace = THREE.SRGBColorSpace;
  groundDetailMap.wrapS = THREE.RepeatWrapping;
  groundDetailMap.wrapT = THREE.RepeatWrapping;
  groundDetailMap.repeat.set(28, 28);
  groundDetailMap.anisotropy = maxAnisotropy;

  return {
    skyscraperWindowMap,
    roadAsphaltMap,
    contactShadowMap,
    groundDetailMap,
    dispose: () => {
      skyscraperWindowMap.dispose();
      roadAsphaltMap.dispose();
      contactShadowMap.dispose();
      groundDetailMap.dispose();
    },
  };
}

export function createSkyDomeTexture(
  zenithColor: THREE.ColorRepresentation = '#0B1B3B',
  midColor: THREE.ColorRepresentation = '#1E40AF',
  horizonColor: THREE.ColorRepresentation = '#F59E0B'
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, new THREE.Color(zenithColor).getStyle());
  grad.addColorStop(0.45, new THREE.Color(midColor).getStyle());
  grad.addColorStop(0.76, new THREE.Color(horizonColor).getStyle());
  grad.addColorStop(1.0, '#0F172A');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 16, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export interface HeroActionFlags3D {
  clawExtend?: number;
  hideCapShield?: boolean;
  hideMjolnir?: boolean;
  venomTongue?: number;
  heatVisionGlow?: number;
}

export interface SpiderRig3D {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  torso: THREE.Mesh;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  backSpiderLegs: THREE.Group[];
  weaponMount: THREE.Group;
  shieldMesh: THREE.Mesh;
  auraRing: THREE.Mesh;
  contactShadow: THREE.Mesh;
  updateSkin: (skin: SkinDef) => void;
  updateAura: (aura: AuraDef) => void;
  updateWeapon: (weapon: WeaponDef | null) => void;
  animate: (
    state: SpiderAnimState,
    time: number,
    dt: number,
    speedNorm: number,
    shieldActive: boolean,
    shadowCloak: boolean,
    ghostTransformed?: boolean,
    actionFlags?: HeroActionFlags3D
  ) => void;
}

interface MilesTextureBundle {
  suitMap: THREE.CanvasTexture;
  maskMap: THREE.CanvasTexture;
  limbMap: THREE.CanvasTexture;
  spiderEmblemMap: THREE.CanvasTexture;
  classicSuitMap: THREE.CanvasTexture;
  classicMaskMap: THREE.CanvasTexture;
  classicSpiderCrestMap: THREE.CanvasTexture;
  whiteSpiderCrestMap: THREE.CanvasTexture;
  capShieldMap: THREE.CanvasTexture;
  ironManSuitMap: THREE.CanvasTexture;
  capChestMap: THREE.CanvasTexture;
  supermanCrestMap: THREE.CanvasTexture;
  pantherSuitMap: THREE.CanvasTexture;
  hulkMuscleMap: THREE.CanvasTexture;
  venomSuitMap: THREE.CanvasTexture;
  visionSuitMap: THREE.CanvasTexture;
}

let cachedMilesTextures: MilesTextureBundle | null = null;

function getMilesMoralesTextures(): MilesTextureBundle {
  if (cachedMilesTextures) return cachedMilesTextures;

  // 1. Detailed carbon-weave black fabric texture (Miles)
  const suitCanvas = document.createElement('canvas');
  suitCanvas.width = 256;
  suitCanvas.height = 256;
  const sCtx = suitCanvas.getContext('2d')!;
  sCtx.fillStyle = '#0B0D14';
  sCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 8) {
    for (let x = 0; x < 256; x += 8) {
      sCtx.fillStyle = ((x + y) / 8) % 2 === 0 ? '#121622' : '#090B11';
      sCtx.fillRect(x, y, 4, 4);
    }
  }
  sCtx.strokeStyle = '#DC2626';
  sCtx.lineWidth = 5;
  sCtx.strokeRect(6, 6, 244, 244);
  sCtx.lineWidth = 2;
  for (let r = 32; r < 224; r += 36) {
    sCtx.beginPath();
    sCtx.moveTo(0, r);
    sCtx.lineTo(256, r + 14);
    sCtx.stroke();
  }
  const suitMap = new THREE.CanvasTexture(suitCanvas);
  suitMap.colorSpace = THREE.SRGBColorSpace;

  // 2. Mask texture with bright crimson web pattern (Miles)
  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = 256;
  maskCanvas.height = 256;
  const mCtx = maskCanvas.getContext('2d')!;
  mCtx.fillStyle = '#090B10';
  mCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 6) {
    for (let x = 0; x < 256; x += 6) {
      if (((x + y) / 6) % 2 === 0) {
        mCtx.fillStyle = '#111520';
        mCtx.fillRect(x, y, 3, 3);
      }
    }
  }
  mCtx.strokeStyle = '#EF4444';
  mCtx.lineWidth = 2.6;
  const cx = 128;
  const cy = 128;
  for (let a = 0; a < 14; a++) {
    const ang = (a / 14) * Math.PI * 2;
    mCtx.beginPath();
    mCtx.moveTo(cx, cy);
    mCtx.lineTo(cx + Math.cos(ang) * 140, cy + Math.sin(ang) * 140);
    mCtx.stroke();
  }
  for (let rad = 26; rad <= 122; rad += 24) {
    mCtx.beginPath();
    mCtx.arc(cx, cy, rad, 0, Math.PI * 2);
    mCtx.stroke();
  }
  const maskMap = new THREE.CanvasTexture(maskCanvas);
  maskMap.colorSpace = THREE.SRGBColorSpace;

  // 3. Arms & gloves black fabric with crimson red webbing (Miles)
  const limbCanvas = document.createElement('canvas');
  limbCanvas.width = 256;
  limbCanvas.height = 256;
  const lCtx = limbCanvas.getContext('2d')!;
  lCtx.fillStyle = '#0C0E16';
  lCtx.fillRect(0, 0, 256, 256);
  lCtx.fillStyle = '#991B1B';
  lCtx.fillRect(0, 185, 256, 71);
  lCtx.strokeStyle = '#EF4444';
  lCtx.lineWidth = 3;
  for (let x = 0; x <= 256; x += 32) {
    lCtx.beginPath();
    lCtx.moveTo(x, 0);
    lCtx.lineTo(x, 256);
    lCtx.stroke();
  }
  for (let y = 24; y <= 240; y += 36) {
    lCtx.beginPath();
    lCtx.moveTo(0, y);
    lCtx.lineTo(256, y);
    lCtx.stroke();
  }
  const limbMap = new THREE.CanvasTexture(limbCanvas);
  limbMap.colorSpace = THREE.SRGBColorSpace;

  // 4. Stylized Spray-Paint Crimson Spider Symbol (Miles)
  const drawSpiderCrest = (color: string) => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    ctx.clearRect(0, 0, 256, 256);
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    ctx.lineWidth = 13;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.ellipse(128, 140, 22, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(128, 98, 16, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    const legPairs = [
      [-22, -26, -68, -72, -88, -110],
      [-24, -12, -84, -36, -108, -78],
      [-24, 6, -86, 28, -106, 86],
      [-18, 22, -62, 62, -74, 114],
    ];
    for (const [x1, y1, x2, y2, x3, y3] of legPairs) {
      ctx.beginPath();
      ctx.moveTo(128 + x1, 120 + y1);
      ctx.lineTo(128 + x2, 120 + y2);
      ctx.lineTo(128 + x3, 120 + y3);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(128 - x1, 120 + y1);
      ctx.lineTo(128 - x2, 120 + y2);
      ctx.lineTo(128 - x3, 120 + y3);
      ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };

  const spiderEmblemMap = drawSpiderCrest('#FF2442');
  const classicSpiderCrestMap = drawSpiderCrest('#0A0D12');
  const whiteSpiderCrestMap = drawSpiderCrest('#F8FAFC');

  // 5. Realistic Micro-Hex & Black Webbing Suit Map (tintable via primaryColor)
  const cSuit = document.createElement('canvas');
  cSuit.width = 256;
  cSuit.height = 256;
  const csCtx = cSuit.getContext('2d')!;
  csCtx.fillStyle = '#FFFFFF';
  csCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 8) {
    for (let x = 0; x < 256; x += 8) {
      csCtx.fillStyle = ((x + y) / 8) % 2 === 0 ? '#F1F5F9' : '#E2E8F0';
      csCtx.fillRect(x, y, 4, 4);
    }
  }
  csCtx.strokeStyle = 'rgba(15, 23, 42, 0.72)';
  csCtx.lineWidth = 2.4;
  for (let x = 16; x < 256; x += 32) {
    csCtx.beginPath();
    csCtx.moveTo(x, 0);
    csCtx.lineTo(x, 256);
    csCtx.stroke();
  }
  for (let y = 16; y < 256; y += 28) {
    csCtx.beginPath();
    for (let x = 0; x <= 256; x += 32) {
      if (x === 0) csCtx.moveTo(x, y);
      else csCtx.quadraticCurveTo(x - 16, y + 6, x, y);
    }
    csCtx.stroke();
  }
  const classicSuitMap = new THREE.CanvasTexture(cSuit);
  classicSuitMap.colorSpace = THREE.SRGBColorSpace;

  // 6. Realistic Radial Mask Webbing Map (tintable via primaryColor)
  const cMask = document.createElement('canvas');
  cMask.width = 256;
  cMask.height = 256;
  const cmCtx = cMask.getContext('2d')!;
  cmCtx.fillStyle = '#FFFFFF';
  cmCtx.fillRect(0, 0, 256, 256);
  cmCtx.strokeStyle = 'rgba(15, 23, 42, 0.78)';
  cmCtx.lineWidth = 2.6;
  for (let a = 0; a < 14; a++) {
    const ang = (a / 14) * Math.PI * 2;
    cmCtx.beginPath();
    cmCtx.moveTo(128, 128);
    cmCtx.lineTo(128 + Math.cos(ang) * 145, 128 + Math.sin(ang) * 145);
    cmCtx.stroke();
  }
  for (let rad = 22; rad <= 122; rad += 22) {
    cmCtx.beginPath();
    cmCtx.arc(128, 128, rad, 0, Math.PI * 2);
    cmCtx.stroke();
  }
  const classicMaskMap = new THREE.CanvasTexture(cMask);
  classicMaskMap.colorSpace = THREE.SRGBColorSpace;

  // 7. Captain America Concentric Vibranium Shield Texture
  const shCanvas = document.createElement('canvas');
  shCanvas.width = 256;
  shCanvas.height = 256;
  const shCtx = shCanvas.getContext('2d')!;
  shCtx.fillStyle = '#DC2626';
  shCtx.fillRect(0, 0, 256, 256);
  const drawRing = (r: number, col: string) => {
    shCtx.fillStyle = col;
    shCtx.beginPath();
    shCtx.arc(128, 128, r, 0, Math.PI * 2);
    shCtx.fill();
  };
  drawRing(126, '#DC2626');
  drawRing(98, '#F8FAFC');
  drawRing(72, '#DC2626');
  drawRing(46, '#1D4ED8');
  shCtx.fillStyle = '#F8FAFC';
  shCtx.beginPath();
  for (let i = 0; i < 10; i++) {
    const ang = (i * Math.PI) / 5 - Math.PI / 2;
    const rad = i % 2 === 0 ? 36 : 15;
    const px = 128 + Math.cos(ang) * rad;
    const py = 128 + Math.sin(ang) * rad;
    if (i === 0) shCtx.moveTo(px, py);
    else shCtx.lineTo(px, py);
  }
  shCtx.closePath();
  shCtx.fill();
  const capShieldMap = new THREE.CanvasTexture(shCanvas);
  capShieldMap.colorSpace = THREE.SRGBColorSpace;

  // 8. Iron Man Mark LXXXV Armor Seam & Panel Map
  const imCanvas = document.createElement('canvas');
  imCanvas.width = 256;
  imCanvas.height = 256;
  const imCtx = imCanvas.getContext('2d')!;
  imCtx.fillStyle = '#E11D48';
  imCtx.fillRect(0, 0, 256, 256);
  imCtx.strokeStyle = '#450A0A';
  imCtx.lineWidth = 4;
  for (let y = 32; y < 256; y += 44) {
    imCtx.beginPath();
    imCtx.moveTo(0, y);
    imCtx.lineTo(128, y + 18);
    imCtx.lineTo(256, y);
    imCtx.stroke();
  }
  imCtx.fillStyle = '#FACC15';
  imCtx.fillRect(18, 118, 22, 92);
  imCtx.fillRect(216, 118, 22, 92);
  const ironManSuitMap = new THREE.CanvasTexture(imCanvas);
  ironManSuitMap.colorSpace = THREE.SRGBColorSpace;

  // 9. Captain America Star & Torso Stripes Emblem
  const capC = document.createElement('canvas');
  capC.width = 256;
  capC.height = 256;
  const capCtx = capC.getContext('2d')!;
  capCtx.clearRect(0, 0, 256, 256);
  // White chest star
  capCtx.fillStyle = '#F8FAFC';
  capCtx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    const rad = i % 2 === 0 ? 52 : 21;
    const px = 128 + Math.cos(a) * rad;
    const py = 74 + Math.sin(a) * rad;
    if (i === 0) capCtx.moveTo(px, py);
    else capCtx.lineTo(px, py);
  }
  capCtx.closePath();
  capCtx.fill();
  // Vertical crimson/white stripes below sternum
  const stripeW = 28;
  const cols = ['#DC2626', '#F8FAFC', '#DC2626', '#F8FAFC', '#DC2626'];
  cols.forEach((col, idx) => {
    capCtx.fillStyle = col;
    capCtx.fillRect(58 + idx * stripeW, 146, stripeW, 96);
  });
  const capChestMap = new THREE.CanvasTexture(capC);
  capChestMap.colorSpace = THREE.SRGBColorSpace;

  // 10. Superman Iconic S-Diamond Crest
  const supC = document.createElement('canvas');
  supC.width = 256;
  supC.height = 256;
  const supCtx = supC.getContext('2d')!;
  supCtx.clearRect(0, 0, 256, 256);
  supCtx.beginPath();
  supCtx.moveTo(64, 48);
  supCtx.lineTo(192, 48);
  supCtx.lineTo(226, 98);
  supCtx.lineTo(128, 224);
  supCtx.lineTo(30, 98);
  supCtx.closePath();
  supCtx.fillStyle = '#FACC15';
  supCtx.fill();
  supCtx.lineWidth = 14;
  supCtx.strokeStyle = '#DC2626';
  supCtx.stroke();
  supCtx.fillStyle = '#DC2626';
  supCtx.font = 'bold 124px Georgia, serif';
  supCtx.textAlign = 'center';
  supCtx.textBaseline = 'middle';
  supCtx.fillText('S', 128, 126);
  const supermanCrestMap = new THREE.CanvasTexture(supC);
  supermanCrestMap.colorSpace = THREE.SRGBColorSpace;

  // 11. Black Panther Kinetic Purple Vibranium Weave
  const bpC = document.createElement('canvas');
  bpC.width = 256;
  bpC.height = 256;
  const bpCtx = bpC.getContext('2d')!;
  bpCtx.fillStyle = '#0F111A';
  bpCtx.fillRect(0, 0, 256, 256);
  bpCtx.strokeStyle = '#9333EA';
  bpCtx.lineWidth = 3;
  for (let i = 0; i < 8; i++) {
    bpCtx.beginPath();
    bpCtx.moveTo(20 + i * 30, 0);
    bpCtx.lineTo(128, 110 + (i % 3) * 28);
    bpCtx.lineTo(236 - i * 30, 256);
    bpCtx.stroke();
  }
  const pantherSuitMap = new THREE.CanvasTexture(bpC);
  pantherSuitMap.colorSpace = THREE.SRGBColorSpace;

  // 12. Hulk Gamma Muscle Striations
  const hkC = document.createElement('canvas');
  hkC.width = 256;
  hkC.height = 256;
  const hkCtx = hkC.getContext('2d')!;
  hkCtx.fillStyle = '#22C55E';
  hkCtx.fillRect(0, 0, 256, 256);
  hkCtx.strokeStyle = '#15803D';
  hkCtx.lineWidth = 6;
  hkCtx.beginPath();
  hkCtx.arc(82, 86, 46, 0.2, Math.PI - 0.2);
  hkCtx.stroke();
  hkCtx.beginPath();
  hkCtx.arc(174, 86, 46, 0.2, Math.PI - 0.2);
  hkCtx.stroke();
  for (let y = 140; y <= 216; y += 36) {
    hkCtx.strokeRect(86, y, 36, 26);
    hkCtx.strokeRect(134, y, 36, 26);
  }
  const hulkMuscleMap = new THREE.CanvasTexture(hkC);
  hulkMuscleMap.colorSpace = THREE.SRGBColorSpace;

  // 13. Venom Symbiote Gloss Tendrils
  const vmC = document.createElement('canvas');
  vmC.width = 256;
  vmC.height = 256;
  const vmCtx = vmC.getContext('2d')!;
  vmCtx.fillStyle = '#09090B';
  vmCtx.fillRect(0, 0, 256, 256);
  vmCtx.strokeStyle = '#27272A';
  vmCtx.lineWidth = 5;
  for (let i = 0; i < 14; i++) {
    vmCtx.beginPath();
    vmCtx.moveTo(i * 20, 0);
    vmCtx.quadraticCurveTo(128, 128, 256 - i * 20, 256);
    vmCtx.stroke();
  }
  const venomSuitMap = new THREE.CanvasTexture(vmC);
  venomSuitMap.colorSpace = THREE.SRGBColorSpace;

  // 14. Vision Synthezoid Circuit Suit
  const vsC = document.createElement('canvas');
  vsC.width = 256;
  vsC.height = 256;
  const vsCtx = vsC.getContext('2d')!;
  vsCtx.fillStyle = '#0F766E';
  vsCtx.fillRect(0, 0, 256, 256);
  vsCtx.strokeStyle = '#FACC15';
  vsCtx.lineWidth = 4;
  vsCtx.strokeRect(24, 24, 208, 208);
  vsCtx.beginPath();
  vsCtx.moveTo(128, 24);
  vsCtx.lineTo(128, 232);
  vsCtx.moveTo(24, 128);
  vsCtx.lineTo(232, 128);
  vsCtx.stroke();
  const visionSuitMap = new THREE.CanvasTexture(vsC);
  visionSuitMap.colorSpace = THREE.SRGBColorSpace;

  cachedMilesTextures = {
    suitMap,
    maskMap,
    limbMap,
    spiderEmblemMap,
    classicSuitMap,
    classicMaskMap,
    classicSpiderCrestMap,
    whiteSpiderCrestMap,
    capShieldMap,
    ironManSuitMap,
    capChestMap,
    supermanCrestMap,
    pantherSuitMap,
    hulkMuscleMap,
    venomSuitMap,
    visionSuitMap,
  };
  return cachedMilesTextures;
}

export function buildSpiderCharacter3D(
  initialSkin: SkinDef,
  shadowMapTex: THREE.CanvasTexture
): SpiderRig3D {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);
  const milesTex = getMilesMoralesTextures();

  const primaryMat = new THREE.MeshPhysicalMaterial({
    color: initialSkin.primaryColor,
    metalness: initialSkin.metalness,
    roughness: initialSkin.roughness,
    clearcoat: 0.45,
    clearcoatRoughness: 0.24,
  });
  const secondaryMat = new THREE.MeshPhysicalMaterial({
    color: initialSkin.secondaryColor,
    metalness: Math.min(0.92, initialSkin.metalness + 0.1),
    roughness: Math.min(0.95, initialSkin.roughness + 0.16),
    clearcoat: 0.35,
    clearcoatRoughness: 0.28,
  });
  const accentMat = new THREE.MeshPhysicalMaterial({
    color: initialSkin.accentColor,
    emissive: initialSkin.emissiveColor,
    emissiveIntensity: 0.72,
    metalness: 0.68,
    roughness: 0.18,
    clearcoat: 0.8,
  });
  const milesMaskMat = new THREE.MeshPhysicalMaterial({
    color: '#FFFFFF',
    map: milesTex.maskMap,
    metalness: 0.24,
    roughness: 0.44,
    clearcoat: 0.25,
  });
  const milesLimbMat = new THREE.MeshPhysicalMaterial({
    color: '#FFFFFF',
    map: milesTex.limbMap,
    metalness: 0.26,
    roughness: 0.42,
    clearcoat: 0.25,
  });
  const classicMaskMat = new THREE.MeshPhysicalMaterial({
    color: initialSkin.primaryColor,
    map: milesTex.classicMaskMap,
    metalness: 0.22,
    roughness: 0.42,
    clearcoat: 0.25,
  });

  // Contact shadow disc grounded at y = 0.02
  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.8, 1.8),
    new THREE.MeshBasicMaterial({
      map: shadowMapTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.55,
    })
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.02;
  root.add(contactShadow);

  // Pelvis & Utility Belt
  const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.26, 0.36), secondaryMat);
  pelvis.position.y = 0.92;
  pelvis.castShadow = true;
  bodyPivot.add(pelvis);

  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.08, 0.39), accentMat);
  belt.position.y = 1.04;
  bodyPivot.add(belt);

  // Sculpted Athletic Torso (Upper Chest + Tapered Waist)
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.68, 0.42), primaryMat);
  torso.position.y = 1.38;
  torso.castShadow = true;
  bodyPivot.add(torso);

  const chestPlate = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.34, 0.45), secondaryMat);
  chestPlate.position.y = 1.48;
  bodyPivot.add(chestPlate);

  // Shoulder pauldrons / Deltoid Caps
  const lPauldron = new THREE.Mesh(new THREE.SphereGeometry(0.185, 14, 12), primaryMat);
  lPauldron.position.set(-0.4, 1.62, 0);
  bodyPivot.add(lPauldron);
  const rPauldron = new THREE.Mesh(new THREE.SphereGeometry(0.185, 14, 12), primaryMat);
  rPauldron.position.set(0.4, 1.62, 0);
  bodyPivot.add(rPauldron);

  // Chest Spider Emblem / Variant Chest Core
  const emblem = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), accentMat);
  emblem.scale.set(1, 1.25, 0.4);
  emblem.position.set(0, 1.44, -0.24);
  bodyPivot.add(emblem);

  const milesEmblemMat = new THREE.MeshBasicMaterial({
    map: milesTex.spiderEmblemMap,
    transparent: true,
    depthWrite: false,
  });
  const spiderCrestMat = new THREE.MeshBasicMaterial({
    map: milesTex.classicSpiderCrestMap,
    transparent: true,
    depthWrite: false,
  });

  const milesFrontEmblem = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.46), milesEmblemMat);
  milesFrontEmblem.position.set(0, 1.44, -0.246);
  milesFrontEmblem.rotation.y = Math.PI;
  const milesBackEmblem = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.44), milesEmblemMat);
  milesBackEmblem.position.set(0, 1.44, 0.246);
  bodyPivot.add(milesFrontEmblem, milesBackEmblem);

  const classicFrontEmblem = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.42), spiderCrestMat);
  classicFrontEmblem.position.set(0, 1.44, -0.246);
  classicFrontEmblem.rotation.y = Math.PI;
  const classicBackEmblem = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.44), spiderCrestMat);
  classicBackEmblem.position.set(0, 1.44, 0.246);
  bodyPivot.add(classicFrontEmblem, classicBackEmblem);

  // Superman S-Diamond Chest Emblem
  const supermanCrestMat = new THREE.MeshBasicMaterial({
    map: milesTex.supermanCrestMap,
    transparent: true,
    depthWrite: false,
  });
  const supermanChestEmblem = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.44), supermanCrestMat);
  supermanChestEmblem.position.set(0, 1.47, -0.246);
  supermanChestEmblem.rotation.y = Math.PI;
  supermanChestEmblem.visible = false;
  bodyPivot.add(supermanChestEmblem);

  // Captain America Star & Stripes Chest Emblem
  const capChestMat = new THREE.MeshBasicMaterial({
    map: milesTex.capChestMap,
    transparent: true,
    depthWrite: false,
  });
  const capChestEmblem = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.52), capChestMat);
  capChestEmblem.position.set(0, 1.38, -0.246);
  capChestEmblem.rotation.y = Math.PI;
  capChestEmblem.visible = false;
  bodyPivot.add(capChestEmblem);

  // Thor Asgardian 6 Silver Chest Armor Discs
  const thorChestGroup = new THREE.Group();
  const silverSteelMat = new THREE.MeshPhysicalMaterial({
    color: '#E2E8F0',
    metalness: 0.92,
    roughness: 0.14,
    clearcoat: 0.75,
  });
  for (let row = 0; row < 3; row++) {
    for (const side of [-1, 1] as const) {
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.035, 16), silverSteelMat);
      disc.rotation.x = Math.PI / 2;
      disc.position.set(side * 0.16, 1.57 - row * 0.15, -0.232);
      thorChestGroup.add(disc);
    }
  }
  thorChestGroup.visible = false;
  bodyPivot.add(thorChestGroup);

  // Black Panther Wakandan Silver Claw Collar Necklace
  const pantherNecklace = new THREE.Group();
  for (let i = -3; i <= 3; i++) {
    const clawTooth = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.095, 6), silverSteelMat);
    const angle = i * 0.22;
    clawTooth.position.set(Math.sin(angle) * 0.24, 1.66 - Math.abs(i) * 0.015, -Math.cos(angle) * 0.23);
    clawTooth.rotation.x = Math.PI;
    pantherNecklace.add(clawTooth);
  }
  pantherNecklace.visible = false;
  bodyPivot.add(pantherNecklace);

  // Doctor Strange Glowing Golden Eye of Agamotto Medallion
  const agamottoGroup = new THREE.Group();
  const agamottoRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.085, 0.018, 8, 16),
    new THREE.MeshPhysicalMaterial({ color: '#FACC15', metalness: 0.9, roughness: 0.16, clearcoat: 0.8 })
  );
  const agamottoStone = new THREE.Mesh(
    new THREE.SphereGeometry(0.042, 8, 8),
    new THREE.MeshBasicMaterial({ color: '#22C55E' })
  );
  agamottoGroup.add(agamottoRing, agamottoStone);
  agamottoGroup.position.set(0, 1.54, -0.245);
  agamottoGroup.visible = false;
  bodyPivot.add(agamottoGroup);

  // Thanos Ornate Gold War Armor Collar & Chest Trim
  const thanosArmorGroup = new THREE.Group();
  const thanosGoldMat = new THREE.MeshPhysicalMaterial({
    color: '#F5C451',
    metalness: 0.94,
    roughness: 0.14,
    clearcoat: 0.85,
  });
  const thanosCollar = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.16, 0.46), thanosGoldMat);
  thanosCollar.position.set(0, 1.66, 0);
  const thanosBuckle = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), thanosGoldMat);
  thanosBuckle.position.set(0, 1.06, -0.22);
  thanosArmorGroup.add(thanosCollar, thanosBuckle);
  thanosArmorGroup.visible = false;
  bodyPivot.add(thanosArmorGroup);

  // IRON MAN MARK LXXXV UPGRADED ARMOR: Glowing Triangular Cyan Arc Reactor + Gold Pec Plates + Back Flight Winglets
  const arcReactorMat = new THREE.MeshStandardMaterial({
    color: '#E0F2FE',
    emissive: '#38BDF8',
    emissiveIntensity: 2.35,
    metalness: 0.3,
    roughness: 0.08,
  });
  const ironGoldArmorMat = new THREE.MeshPhysicalMaterial({
    color: '#F5C451',
    metalness: 0.94,
    roughness: 0.14,
    clearcoat: 0.9,
  });
  const arcReactor = new THREE.Group();
  const arcHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.14, 0.055, 6), silverSteelMat);
  arcHousing.rotation.x = Math.PI / 2;
  const arcCore = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.068, 3), arcReactorMat);
  arcCore.rotation.x = Math.PI / 2;
  arcCore.rotation.y = Math.PI;
  const pecL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, 0.07), ironGoldArmorMat);
  pecL.position.set(-0.2, 0.04, 0);
  pecL.rotation.z = -0.18;
  const pecR = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, 0.07), ironGoldArmorMat);
  pecR.position.set(0.2, 0.04, 0);
  pecR.rotation.z = 0.18;
  arcReactor.add(arcHousing, arcCore, pecL, pecR);
  arcReactor.position.set(0, 1.49, -0.236);
  arcReactor.visible = false;
  bodyPivot.add(arcReactor);

  const ironBackWingsGroup = new THREE.Group();
  const ironWingFlaps: THREE.Mesh[] = [];
  for (const side of [-1, 1] as const) {
    const wingFlap = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, 0.04), ironGoldArmorMat);
    wingFlap.position.set(side * 0.32, 1.54, 0.26);
    wingFlap.rotation.z = side * 0.24;
    const wingThruster = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.24, 8), arcReactorMat);
    wingThruster.rotation.x = Math.PI / 2;
    wingThruster.position.set(side * 0.18, 1.32, 0.28);
    ironBackWingsGroup.add(wingFlap, wingThruster);
    ironWingFlaps.push(wingFlap);
  }
  ironBackWingsGroup.visible = false;
  bodyPivot.add(ironBackWingsGroup);

  // Hero Cape (Thor, Doctor Strange, Scarlet Witch, Vision, Superman, Spider-2099)
  const capeMat = new THREE.MeshPhysicalMaterial({
    color: '#DC2626',
    roughness: 0.68,
    metalness: 0.08,
    sheen: 0.45,
    side: THREE.DoubleSide,
  });
  const capeMesh = new THREE.Mesh(new THREE.BoxGeometry(0.82, 1.24, 0.04), capeMat);
  capeMesh.position.set(0, 1.12, 0.27);
  capeMesh.rotation.x = 0.12;
  capeMesh.visible = false;
  bodyPivot.add(capeMesh);

  // Head + Realistic Expressive Faces / Masks
  const head = new THREE.Group();
  head.position.set(0, 1.92, 0);
  const cranium = new THREE.Mesh<THREE.BufferGeometry, THREE.Material>(
    new THREE.SphereGeometry(0.275, 22, 18),
    primaryMat
  );
  cranium.scale.set(0.92, 1.06, 0.98);
  cranium.castShadow = true;
  head.add(cranium);

  const skinHeroMat = new THREE.MeshPhysicalMaterial({
    color: '#F1C29B',
    roughness: 0.56,
    metalness: 0.04,
    clearcoat: 0.12,
  });

  // Sculpted Realistic Black-Rimmed Teardrop Spider Lenses (Spider heroes, Panther, Deadpool, Wolverine, Flash)
  const standardEyesGroup = new THREE.Group();
  const blackRimMat = new THREE.MeshStandardMaterial({ color: '#090D14', roughness: 0.35, metalness: 0.3 });
  const eyeInnerMat = new THREE.MeshBasicMaterial({ color: '#FFFFFF' });
  for (const side of [-1, 1] as const) {
    const ePivot = new THREE.Group();
    ePivot.position.set(side * 0.105, 0.032, -0.235);
    ePivot.rotation.z = side * 0.32;
    ePivot.rotation.y = -side * 0.25;
    const rim = new THREE.Mesh(new THREE.BoxGeometry(0.168, 0.105, 0.042), blackRimMat);
    const lens = new THREE.Mesh(new THREE.BoxGeometry(0.132, 0.075, 0.052), eyeInnerMat);
    lens.position.z = -0.008;
    ePivot.add(rim, lens);
    standardEyesGroup.add(ePivot);
  }
  head.add(standardEyesGroup);

  // Humanoid Expressive Eyes & Brows (Superman, Thor, Hulk, Cap Jaw/Eyes, Strange, Widow, Thanos, Vision)
  const humanoidEyesGroup = new THREE.Group();
  const scleraMat = new THREE.MeshBasicMaterial({ color: '#F8FAFC' });
  const pupilMat = new THREE.MeshBasicMaterial({ color: '#1E293B' });
  const browMat = new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.7 });
  const heatVisionEyes: THREE.Mesh[] = [];
  const heatVisionGlowMat = new THREE.MeshBasicMaterial({ color: '#EF4444' });
  for (const side of [-1, 1] as const) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), scleraMat);
    eye.scale.set(1.25, 0.78, 0.6);
    eye.position.set(side * 0.092, 0.035, -0.248);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.017, 8, 8), pupilMat);
    pupil.position.set(side * 0.092, 0.035, -0.264);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.022, 0.028), browMat);
    brow.position.set(side * 0.092, 0.075, -0.252);
    brow.rotation.z = side * -0.14;
    const hv = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), heatVisionGlowMat);
    hv.position.set(side * 0.092, 0.035, -0.266);
    hv.visible = false;
    heatVisionEyes.push(hv);
    humanoidEyesGroup.add(eye, pupil, brow, hv);
  }
  humanoidEyesGroup.visible = false;
  head.add(humanoidEyesGroup);

  // Iron Man Detailed Gold Faceplate + Glowing Cyan Eye Slits + Chin Guard
  const ironFaceMat = new THREE.MeshPhysicalMaterial({
    color: '#F5C451',
    metalness: 0.94,
    roughness: 0.14,
    clearcoat: 0.92,
  });
  const ironFaceplate = new THREE.Group();
  const ironMaskCore = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 0.14), ironFaceMat);
  ironMaskCore.position.set(0, -0.02, -0.205);
  const ironJaw = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.11, 0.14), ironFaceMat);
  ironJaw.position.set(0, -0.18, -0.19);
  const ironBrow = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.07, 0.13), primaryMat);
  ironBrow.position.set(0, 0.13, -0.2);
  const ironEyeSlitMat = new THREE.MeshBasicMaterial({ color: '#7DD3FC' });
  for (const side of [-1, 1] as const) {
    const slit = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.028, 0.035), ironEyeSlitMat);
    slit.position.set(side * 0.082, 0.035, -0.268);
    slit.rotation.z = side * 0.12;
    ironFaceplate.add(slit);
  }
  ironFaceplate.add(ironMaskCore, ironJaw, ironBrow);
  ironFaceplate.visible = false;
  head.add(ironFaceplate);

  // Superman Hair + S-Curl Lock
  const supermanHairGroup = new THREE.Group();
  const darkHairMat = new THREE.MeshStandardMaterial({ color: '#0F172A', roughness: 0.58 });
  const supHairCrown = new THREE.Mesh(new THREE.SphereGeometry(0.285, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), darkHairMat);
  supHairCrown.position.set(0, 0.05, 0.015);
  const supCurl = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.015, 6, 10, Math.PI * 1.2), darkHairMat);
  supCurl.position.set(-0.02, 0.13, -0.245);
  supCurl.rotation.z = 2.4;
  supermanHairGroup.add(supHairCrown, supCurl);
  supermanHairGroup.visible = false;
  head.add(supermanHairGroup);

  // Thor Blonde Asgardian Hair & Beard
  const thorHeadGroup = new THREE.Group();
  const blondeMat = new THREE.MeshStandardMaterial({ color: '#EAB308', roughness: 0.52 });
  const thorHair = new THREE.Mesh(new THREE.BoxGeometry(0.49, 0.24, 0.48), blondeMat);
  thorHair.position.set(0, 0.21, 0.04);
  const thorBackHair = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.34, 0.16), blondeMat);
  thorBackHair.position.set(0, -0.02, 0.22);
  const thorBeard = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.13, 0.1), blondeMat);
  thorBeard.position.set(0, -0.18, -0.21);
  thorHeadGroup.add(thorHair, thorBackHair, thorBeard);
  thorHeadGroup.visible = false;
  head.add(thorHeadGroup);

  // Captain America Cowl Helmet + Lower Jaw + Silver 'A'
  const capHelmetGroup = new THREE.Group();
  const capBlueMat = new THREE.MeshPhysicalMaterial({ color: '#1D4ED8', roughness: 0.38, metalness: 0.28, clearcoat: 0.45 });
  const capCowl = new THREE.Mesh(new THREE.SphereGeometry(0.288, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), capBlueMat);
  capCowl.position.set(0, 0.04, 0.01);
  const capCrestA = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, 0.03), silverSteelMat);
  capCrestA.position.set(0, 0.16, -0.255);
  capHelmetGroup.add(capCowl, capCrestA);
  capHelmetGroup.visible = false;
  head.add(capHelmetGroup);

  // Doctor Strange Hair + Silver Temples + Neat Goatee
  const strangeHeadGroup = new THREE.Group();
  const strangeHair = new THREE.Mesh(new THREE.SphereGeometry(0.285, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), darkHairMat);
  strangeHair.position.set(0, 0.05, 0.02);
  const strangeGoatee = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.1, 0.06), darkHairMat);
  strangeGoatee.position.set(0, -0.17, -0.23);
  for (const side of [-1, 1] as const) {
    const temple = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.12, 0.14), silverSteelMat);
    temple.position.set(side * 0.255, 0.08, 0.02);
    strangeHeadGroup.add(temple);
  }
  strangeHeadGroup.add(strangeHair, strangeGoatee);
  strangeHeadGroup.visible = false;
  head.add(strangeHeadGroup);

  // Hulk Heavy Brow + Jagged Dark Hair
  const hulkHeadGroup = new THREE.Group();
  const hulkHair = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.46), darkHairMat);
  hulkHair.position.set(0, 0.24, 0.01);
  const hulkBrow = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.07, 0.09), primaryMat);
  hulkBrow.position.set(0, 0.095, -0.24);
  hulkHeadGroup.add(hulkHair, hulkBrow);
  hulkHeadGroup.visible = false;
  head.add(hulkHeadGroup);

  // Thanos Ornate Gold War Helmet
  const thanosHelmetGroup = new THREE.Group();
  const thHelmTop = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.295, 0.22, 12), thanosGoldMat);
  thHelmTop.position.set(0, 0.18, 0.02);
  const thCrest = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.46), thanosGoldMat);
  thCrest.position.set(0, 0.28, 0);
  thanosHelmetGroup.add(thHelmTop, thCrest);
  thanosHelmetGroup.visible = false;
  head.add(thanosHelmetGroup);

  // Venom Fanged Maw + Long Animated Curling Pink-Red Symbiote Tongue!
  const venomMawGroup = new THREE.Group();
  const mawMouth = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.12, 0.08),
    new THREE.MeshBasicMaterial({ color: '#450A0A' })
  );
  mawMouth.position.set(0, -0.12, -0.24);
  const toothMat = new THREE.MeshBasicMaterial({ color: '#F8FAFC' });
  for (let t = -2; t <= 2; t++) {
    const fang = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.06, 5), toothMat);
    fang.position.set(t * 0.048, -0.075, -0.27);
    fang.rotation.x = Math.PI;
    venomMawGroup.add(fang);
  }
  const venomTongueGroup = new THREE.Group();
  venomTongueGroup.position.set(0, -0.14, -0.27);
  const tongueMat = new THREE.MeshPhysicalMaterial({
    color: '#FB7185',
    roughness: 0.25,
    clearcoat: 0.85,
  });
  const tongueSegments: THREE.Mesh[] = [];
  for (let seg = 0; seg < 4; seg++) {
    const sMesh = new THREE.Mesh(new THREE.SphereGeometry(0.042 - seg * 0.006, 8, 8), tongueMat);
    sMesh.scale.set(0.9, 0.6, 1.85);
    sMesh.position.set(0, -seg * 0.04, -0.05 - seg * 0.09);
    venomTongueGroup.add(sMesh);
    tongueSegments.push(sMesh);
  }
  venomMawGroup.add(mawMouth, venomTongueGroup);
  venomMawGroup.visible = false;
  head.add(venomMawGroup);

  // Black Panther Vibranium Ears + Doctor Strange/Spider-Woman/Black Widow Hair
  const pantherEars = new THREE.Group();
  for (const side of [-1, 1] as const) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.16, 6), secondaryMat);
    ear.position.set(side * 0.16, 0.25, -0.02);
    ear.rotation.z = -side * 0.28;
    pantherEars.add(ear);
  }
  pantherEars.visible = false;
  head.add(pantherEars);

  const ponytailMat = new THREE.MeshStandardMaterial({ color: '#FDE047', roughness: 0.55 });
  const ponytail = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.46, 10), ponytailMat);
  ponytail.position.set(0, -0.02, 0.25);
  ponytail.rotation.x = 0.75;
  ponytail.visible = false;
  head.add(ponytail);

  // Flash Speedster Golden Ear Lightning Wings
  const goldAccentMat = new THREE.MeshPhysicalMaterial({
    color: '#FACC15',
    emissive: '#F59E0B',
    emissiveIntensity: 0.85,
    metalness: 0.8,
    roughness: 0.18,
    clearcoat: 0.8,
  });
  const flashWingsGroup = new THREE.Group();
  for (const side of [-1, 1] as const) {
    const wing = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.28, 4), goldAccentMat);
    wing.position.set(side * 0.27, 0.08, 0.04);
    wing.rotation.z = -side * 0.65;
    wing.rotation.x = -0.35;
    flashWingsGroup.add(wing);
  }
  flashWingsGroup.visible = false;
  head.add(flashWingsGroup);

  // Scarlet Witch Crimson Tiara Crown + Ghost Rider Flaming Crown + Vision Mind Stone Gem
  const wandaCrown = new THREE.Mesh(
    new THREE.TorusGeometry(0.24, 0.032, 6, 12, Math.PI * 1.1),
    new THREE.MeshStandardMaterial({ color: '#DC2626', emissive: '#F43F5E', emissiveIntensity: 0.9 })
  );
  wandaCrown.position.set(0, 0.16, -0.14);
  wandaCrown.rotation.x = -0.25;
  wandaCrown.visible = false;
  head.add(wandaCrown);

  const ghostFlameGroup = new THREE.Group();
  const flameMat = new THREE.MeshBasicMaterial({ color: '#F97316' });
  const flameInnerMat = new THREE.MeshBasicMaterial({ color: '#FACC15' });
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2;
    const f = new THREE.Mesh(
      new THREE.ConeGeometry(0.085, 0.34, 6),
      i % 2 === 0 ? flameMat : flameInnerMat
    );
    f.position.set(Math.sin(ang) * 0.14, 0.28, Math.cos(ang) * 0.14);
    ghostFlameGroup.add(f);
  }
  ghostFlameGroup.visible = false;
  head.add(ghostFlameGroup);

  const visionMindGem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.068, 0),
    new THREE.MeshStandardMaterial({ color: '#FEF08A', emissive: '#FACC15', emissiveIntensity: 2.3 })
  );
  visionMindGem.position.set(0, 0.12, -0.265);
  visionMindGem.visible = false;
  head.add(visionMindGem);

  // Deadpool Dual Back Katanas + Hawkeye Quiver
  const katanaGroup = new THREE.Group();
  const bladeMat = new THREE.MeshStandardMaterial({ color: '#E2E8F0', metalness: 0.92, roughness: 0.18 });
  const hiltMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.5 });
  for (const side of [-1, 1] as const) {
    const kPivot = new THREE.Group();
    kPivot.position.set(0, 1.46, 0.26);
    kPivot.rotation.z = side * 0.52;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.15, 0.02), bladeMat);
    const hilt = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.22, 0.04), hiltMat);
    hilt.position.y = 0.62;
    kPivot.add(blade, hilt);
    katanaGroup.add(kPivot);
  }
  katanaGroup.visible = false;
  bodyPivot.add(katanaGroup);

  const hawkeyeQuiver = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.07, 0.72, 10),
    new THREE.MeshStandardMaterial({ color: '#4C1D95', metalness: 0.35, roughness: 0.45 })
  );
  hawkeyeQuiver.position.set(0.16, 1.45, 0.25);
  hawkeyeQuiver.rotation.z = -0.36;
  hawkeyeQuiver.visible = false;
  bodyPivot.add(hawkeyeQuiver);

  // Ghost Rider Human Form (Johnny Blaze) vs Mutated Skull + Flaming Body + Flaming Chain
  const johnnySkinMat = new THREE.MeshStandardMaterial({
    color: '#E5B58B',
    roughness: 0.58,
    metalness: 0.05,
  });
  const skullFlameMat = new THREE.MeshStandardMaterial({
    color: '#FEF3C7',
    emissive: '#F97316',
    emissiveIntensity: 1.55,
    roughness: 0.25,
    metalness: 0.15,
  });
  const johnnyHairGroup = new THREE.Group();
  const hairMat = new THREE.MeshStandardMaterial({ color: '#451A03', roughness: 0.75 });
  const hairTop = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.44), hairMat);
  hairTop.position.set(0, 0.24, 0.02);
  const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.24, 0.14), hairMat);
  hairBack.position.set(0, 0.08, 0.22);
  johnnyHairGroup.add(hairTop, hairBack);
  johnnyHairGroup.visible = false;
  head.add(johnnyHairGroup);

  const johnnyEyesGroup = new THREE.Group();
  const shadesMat = new THREE.MeshStandardMaterial({ color: '#09090B', metalness: 0.7, roughness: 0.2 });
  const shadesBar = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.08, 0.06), shadesMat);
  shadesBar.position.set(0, 0.03, -0.25);
  johnnyEyesGroup.add(shadesBar);
  johnnyEyesGroup.visible = false;
  head.add(johnnyEyesGroup);

  const ghostBodyFlameGroup = new THREE.Group();
  const ghostBodyCones: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const side = i < 3 ? -1 : 1;
    const fc = new THREE.Mesh(
      new THREE.ConeGeometry(0.08, 0.32, 6),
      i % 2 === 0 ? flameMat : flameInnerMat
    );
    fc.position.set(side * (0.28 + (i % 3) * 0.09), 1.66 + (i % 2) * 0.1, (i % 3 - 1) * 0.1);
    ghostBodyFlameGroup.add(fc);
    ghostBodyCones.push(fc);
  }
  ghostBodyFlameGroup.visible = false;
  bodyPivot.add(ghostBodyFlameGroup);

  // Visible 3D Flaming Chain wrapped across torso
  const hellfireChainIdleGroup = new THREE.Group();
  const chainIronMat = new THREE.MeshStandardMaterial({
    color: '#1F2937',
    metalness: 0.88,
    roughness: 0.25,
  });
  const chainFireMat = new THREE.MeshStandardMaterial({
    color: '#F97316',
    emissive: '#FACC15',
    emissiveIntensity: 1.75,
    metalness: 0.4,
    roughness: 0.2,
  });
  for (let i = 0; i < 10; i++) {
    const link = new THREE.Mesh(
      new THREE.TorusGeometry(0.065, 0.022, 6, 10),
      i % 2 === 0 ? chainFireMat : chainIronMat
    );
    const t = i / 9;
    link.position.set(
      THREE.MathUtils.lerp(-0.34, 0.34, t),
      THREE.MathUtils.lerp(1.68, 1.05, t),
      i < 5 ? -0.24 : -0.23
    );
    link.rotation.y = (i % 2) * (Math.PI / 2);
    hellfireChainIdleGroup.add(link);
  }
  hellfireChainIdleGroup.visible = false;
  bodyPivot.add(hellfireChainIdleGroup);

  // Expressive oversized white Spider-Eyes with red mask rims for Miles Morales
  const milesEyesGroup = new THREE.Group();
  const whiteLensMat = new THREE.MeshBasicMaterial({ color: '#FFFFFF' });
  const redRimMat = new THREE.MeshBasicMaterial({ color: '#EF4444' });
  for (const side of [-1, 1] as const) {
    const eyePivot = new THREE.Group();
    eyePivot.position.set(side * 0.105, 0.035, -0.235);
    eyePivot.rotation.z = side * 0.34;
    eyePivot.rotation.y = -side * 0.26;
    const rim = new THREE.Mesh(new THREE.BoxGeometry(0.175, 0.125, 0.045), redRimMat);
    const lens = new THREE.Mesh(new THREE.BoxGeometry(0.142, 0.095, 0.055), whiteLensMat);
    lens.position.z = -0.008;
    eyePivot.add(rim, lens);
    milesEyesGroup.add(eyePivot);
  }
  milesEyesGroup.visible = false;
  head.add(milesEyesGroup);
  bodyPivot.add(head);

  // Arms + Web-Shooter Cuffs + Bespoke Hero Props (Mjolnir, Cap Shield, Strange Twin Mandalas, Panther Extending Claws, Widow Dual Pistols, Iron Man Repulsors)
  const armMeshList: THREE.Mesh[] = [];
  const milesHandGroups: THREE.Group[] = [];
  let capShieldMesh!: THREE.Mesh;
  let mjolnirGroup!: THREE.Group;
  const strangeMandalas: THREE.Mesh[] = [];
  let infinityGauntletGroup!: THREE.Group;
  const wolverineClawsGroups: THREE.Group[] = [];
  const pantherClawsGroups: THREE.Group[] = [];
  const widowPistolsGroups: THREE.Group[] = [];
  const ironRepulsorDiscs: THREE.Mesh[] = [];

  const pantherClawMat = new THREE.MeshStandardMaterial({
    color: '#D8B4FE',
    emissive: '#A855F7',
    emissiveIntensity: 1.9,
    metalness: 0.85,
    roughness: 0.12,
  });

  const makeArm = (side: -1 | 1) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.44, 1.62, 0);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.092, 0.42, 12), primaryMat);
    upper.position.y = -0.21;
    upper.castShadow = true;
    armMeshList.push(upper);
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.112, 0.112, 0.14, 12), accentMat);
    cuff.position.y = -0.45;
    const fist = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 10), secondaryMat);
    fist.position.y = -0.56;

    // Iron Man forearm repulsor glow pod
    const repPod = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.04, 10), arcReactorMat);
    repPod.position.set(0, -0.59, -0.05);
    repPod.visible = false;
    ironRepulsorDiscs.push(repPod);
    pivot.add(repPod);

    const handGroup = new THREE.Group();
    handGroup.position.set(0, -0.58, 0);
    const gloveRed = new THREE.MeshBasicMaterial({ color: '#EF4444' });
    const gloveBlack = new THREE.MeshStandardMaterial({ color: '#0B0D14', roughness: 0.45 });
    for (let f = 0; f < 4; f++) {
      const fx = (f - 1.5) * 0.036;
      const knuckle = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.065, 0.028), gloveBlack);
      knuckle.position.set(fx, -0.04, -0.01);
      const tip = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.045, 0.026), gloveRed);
      tip.position.set(fx, -0.088, -0.015);
      handGroup.add(knuckle, tip);
    }
    handGroup.visible = false;
    milesHandGroups.push(handGroup);

    // Wolverine Adamantium Claws
    const claws = new THREE.Group();
    for (let c = -1; c <= 1; c++) {
      const claw = new THREE.Mesh(
        new THREE.BoxGeometry(0.016, 0.34, 0.026),
        new THREE.MeshStandardMaterial({ color: '#E2E8F0', metalness: 0.95, roughness: 0.12 })
      );
      claw.position.set(c * 0.042, -0.73, -0.05);
      claws.add(claw);
    }
    claws.visible = false;
    wolverineClawsGroups.push(claws);
    pivot.add(claws);

    // Black Panther Extendable Purple Vibranium Claws
    const bpClaws = new THREE.Group();
    bpClaws.position.set(0, -0.59, -0.04);
    for (let c = -1.5; c <= 1.5; c += 1) {
      const pClaw = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.24, 5), pantherClawMat);
      pClaw.rotation.x = Math.PI;
      pClaw.position.set(c * 0.032, -0.11, 0);
      bpClaws.add(pClaw);
    }
    bpClaws.visible = false;
    pantherClawsGroups.push(bpClaws);
    pivot.add(bpClaws);

    // Black Widow Dual Tactical Pistols (both left & right hands!)
    const pistolGroup = new THREE.Group();
    pistolGroup.position.set(0, -0.58, -0.14);
    const pMat = new THREE.MeshStandardMaterial({ color: '#111827', metalness: 0.88, roughness: 0.22 });
    const pSlide = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.068, 0.24), pMat);
    const pGrip = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.11, 0.06), pMat);
    pGrip.position.set(0, -0.06, 0.07);
    const pMuzzle = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.05, 8), goldAccentMat);
    pMuzzle.rotation.x = Math.PI / 2;
    pMuzzle.position.set(0, 0.01, -0.13);
    pistolGroup.add(pSlide, pGrip, pMuzzle);
    pistolGroup.visible = false;
    widowPistolsGroups.push(pistolGroup);
    pivot.add(pistolGroup);

    // Doctor Strange Twin Golden Eldritch Mandalas on BOTH wrists
    const mandala = new THREE.Mesh(
      new THREE.TorusGeometry(0.28, 0.022, 8, 24),
      new THREE.MeshBasicMaterial({ color: '#F59E0B' })
    );
    mandala.position.set(0, -0.58, -0.14);
    mandala.visible = false;
    strangeMandalas.push(mandala);
    pivot.add(mandala);

    if (side === -1) {
      capShieldMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.42, 0.055, 24),
        new THREE.MeshPhysicalMaterial({
          map: milesTex.capShieldMap,
          metalness: 0.88,
          roughness: 0.16,
          clearcoat: 0.85,
        })
      );
      capShieldMesh.rotation.z = Math.PI / 2;
      capShieldMesh.position.set(-0.14, -0.42, 0);
      capShieldMesh.visible = false;
      pivot.add(capShieldMesh);

      // Thanos Golden Infinity Gauntlet on Left Forearm
      infinityGauntletGroup = new THREE.Group();
      infinityGauntletGroup.position.set(0, -0.46, 0);
      const gauntletShell = new THREE.Mesh(
        new THREE.CylinderGeometry(0.145, 0.135, 0.36, 12),
        thanosGoldMat
      );
      infinityGauntletGroup.add(gauntletShell);
      const stoneColors = ['#A855F7', '#3B82F6', '#EF4444', '#F97316', '#10B981', '#FDE047'];
      for (let s = 0; s < stoneColors.length; s++) {
        const gem = new THREE.Mesh(
          new THREE.SphereGeometry(0.028, 8, 8),
          new THREE.MeshBasicMaterial({ color: stoneColors[s] })
        );
        gem.position.set((s - 2.5) * 0.036, -0.09, -0.138);
        infinityGauntletGroup.add(gem);
      }
      infinityGauntletGroup.visible = false;
      pivot.add(infinityGauntletGroup);
    } else {
      // Thor's Uru Hammer MJOLNIR in Right Hand
      mjolnirGroup = new THREE.Group();
      mjolnirGroup.position.set(0, -0.58, -0.16);
      const mHandle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.032, 0.034, 0.44, 10),
        new THREE.MeshStandardMaterial({ color: '#78350F', roughness: 0.65 })
      );
      mHandle.rotation.x = Math.PI / 2;
      const mHead = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.38), silverSteelMat);
      mHead.position.set(0, 0, -0.24);
      const mGlow = new THREE.Mesh(
        new THREE.BoxGeometry(0.25, 0.04, 0.24),
        new THREE.MeshBasicMaterial({ color: '#7DD3FC' })
      );
      mGlow.position.set(0, 0, -0.24);
      mjolnirGroup.add(mHandle, mHead, mGlow);
      mjolnirGroup.visible = false;
      pivot.add(mjolnirGroup);
    }

    pivot.add(upper, cuff, fist, handGroup);
    return pivot;
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  bodyPivot.add(leftArm, rightArm);

  // Equipped 3D Weapon Mount attached to Hero's Right Fist
  const weaponMount = new THREE.Group();
  weaponMount.position.set(0, -0.56, -0.12);
  rightArm.add(weaponMount);
  const weaponDisposables: Array<{ dispose: () => void }> = [];

  const updateWeapon = (weapon: WeaponDef | null) => {
    while (weaponMount.children.length > 0) {
      weaponMount.remove(weaponMount.children[0]);
    }
    while (weaponDisposables.length > 0) {
      weaponDisposables.pop()?.dispose();
    }
    if (!weapon) {
      weaponMount.visible = false;
      return;
    }
    weaponMount.visible = true;
    const bodyMetal = new THREE.MeshStandardMaterial({
      color: '#1E293B',
      metalness: 0.82,
      roughness: 0.25,
    });
    const accentPaint = new THREE.MeshStandardMaterial({
      color: weapon.color,
      metalness: 0.55,
      roughness: 0.22,
    });
    const energyCoreMat = new THREE.MeshStandardMaterial({
      color: weapon.glowColor,
      emissive: weapon.glowColor,
      emissiveIntensity: 1.9,
      metalness: 0.2,
      roughness: 0.12,
    });
    weaponDisposables.push(bodyMetal, accentPaint, energyCoreMat);

    const addPart = (
      geo: THREE.BufferGeometry,
      mat: THREE.Material,
      x: number,
      y: number,
      z: number,
      rx = 0
    ) => {
      weaponDisposables.push(geo);
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.rotation.x = rx;
      m.castShadow = true;
      weaponMount.add(m);
      return m;
    };

    const st = weapon.modelStyle;
    if (st === 'gauntlet') {
      addPart(new THREE.BoxGeometry(0.24, 0.24, 0.52), accentPaint, 0, 0.04, -0.14);
      addPart(new THREE.CylinderGeometry(0.09, 0.11, 0.22, 10), energyCoreMat, 0, 0.05, -0.4, Math.PI / 2);
      addPart(new THREE.TorusGeometry(0.14, 0.025, 8, 18), energyCoreMat, 0, 0.05, -0.26);
    } else if (st === 'railgun' || st === 'cannon') {
      const len = st === 'railgun' ? 0.96 : 0.78;
      addPart(new THREE.BoxGeometry(0.14, 0.18, 0.42), bodyMetal, 0, 0.02, -0.06);
      addPart(new THREE.BoxGeometry(0.09, 0.11, len), accentPaint, 0, 0.06, -len * 0.48);
      addPart(new THREE.BoxGeometry(0.06, 0.05, len * 0.85), energyCoreMat, 0, 0.06, -len * 0.45);
      addPart(new THREE.CylinderGeometry(0.06, 0.07, 0.16, 10), energyCoreMat, 0, 0.06, -len * 0.92, Math.PI / 2);
    } else if (st === 'shotgun') {
      addPart(new THREE.BoxGeometry(0.14, 0.16, 0.44), bodyMetal, 0, 0.02, -0.08);
      addPart(new THREE.CylinderGeometry(0.042, 0.042, 0.56, 8), accentPaint, -0.036, 0.06, -0.34, Math.PI / 2);
      addPart(new THREE.CylinderGeometry(0.042, 0.042, 0.56, 8), accentPaint, 0.036, 0.06, -0.34, Math.PI / 2);
      addPart(new THREE.BoxGeometry(0.11, 0.07, 0.24), energyCoreMat, 0, -0.02, -0.28);
    } else if (st === 'dual_smg') {
      addPart(new THREE.BoxGeometry(0.13, 0.15, 0.36), bodyMetal, 0, 0.02, -0.06);
      addPart(new THREE.BoxGeometry(0.05, 0.18, 0.07), bodyMetal, 0, -0.1, -0.14);
      addPart(new THREE.CylinderGeometry(0.032, 0.032, 0.44, 8), accentPaint, 0, 0.06, -0.28, Math.PI / 2);
      addPart(new THREE.BoxGeometry(0.08, 0.04, 0.28), energyCoreMat, 0, 0.11, -0.18);
    } else if (st === 'rifle') {
      addPart(new THREE.BoxGeometry(0.11, 0.16, 0.46), bodyMetal, 0, 0.02, -0.08);
      addPart(new THREE.CylinderGeometry(0.035, 0.04, 0.66, 8), accentPaint, 0, 0.06, -0.44, Math.PI / 2);
      addPart(new THREE.BoxGeometry(0.06, 0.055, 0.18), energyCoreMat, 0, 0.14, -0.12);
      addPart(new THREE.BoxGeometry(0.045, 0.045, 0.38), energyCoreMat, 0, 0.06, -0.32);
    } else {
      // blaster
      addPart(new THREE.BoxGeometry(0.11, 0.14, 0.34), bodyMetal, 0, 0.02, -0.08);
      addPart(new THREE.CylinderGeometry(0.04, 0.048, 0.36, 8), accentPaint, 0, 0.06, -0.26, Math.PI / 2);
      addPart(new THREE.SphereGeometry(0.048, 8, 8), energyCoreMat, 0, 0.06, -0.44);
    }
  };

  // Legs + Knee Pads + Boots / Sneakers
  const classicBoots: THREE.Mesh[] = [];
  const sneakerGroups: THREE.Group[] = [];
  const legMeshList: THREE.Mesh[] = [];
  const makeLeg = (side: -1 | 1) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.18, 0.85, 0);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.102, 0.44, 12), secondaryMat);
    thigh.position.y = -0.22;
    thigh.castShadow = true;
    legMeshList.push(thigh);
    const knee = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), accentMat);
    knee.position.set(0, -0.44, -0.05);
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.42, 0.28), primaryMat);
    boot.position.set(0, -0.62, -0.02);
    boot.castShadow = true;
    classicBoots.push(boot);

    const sneaker = new THREE.Group();
    sneaker.position.set(0, -0.61, -0.035);
    const blackShoeMat = new THREE.MeshStandardMaterial({ color: '#0F111A', roughness: 0.45 });
    const redShoeMat = new THREE.MeshStandardMaterial({ color: '#DC2626', roughness: 0.35 });
    const whiteSoleMat = new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.28 });
    const upperHi = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.27, 0.27), blackShoeMat);
    upperHi.position.set(0, 0.02, 0.02);
    const collar = new THREE.Mesh(new THREE.BoxGeometry(0.255, 0.095, 0.285), redShoeMat);
    collar.position.set(0, 0.14, 0.02);
    const heelRed = new THREE.Mesh(new THREE.BoxGeometry(0.245, 0.14, 0.09), redShoeMat);
    heelRed.position.set(0, -0.04, 0.115);
    const toeBox = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.13, 0.16), redShoeMat);
    toeBox.position.set(0, -0.05, -0.11);
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.075, 0.38), whiteSoleMat);
    sole.position.set(0, -0.13, -0.025);
    sneaker.add(upperHi, collar, heelRed, toeBox, sole);
    sneaker.visible = false;
    sneakerGroups.push(sneaker);

    pivot.add(thigh, knee, boot, sneaker);
    return pivot;
  };
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);
  bodyPivot.add(leftLeg, rightLeg);

  // Back Spider Pack + 4 Articulated Mechanical Spider Legs (visible for Iron Spider / Cyber suits)
  const pack = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), secondaryMat);
  pack.position.set(0, 1.44, 0.25);
  pack.scale.set(1.1, 1.2, 0.65);
  bodyPivot.add(pack);

  const backSpiderLegs: THREE.Group[] = [];
  for (let i = 0; i < 4; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const upper = i < 2 ? 1 : -1;
    const legRoot = new THREE.Group();
    legRoot.position.set(side * 0.15, 1.45 + upper * 0.12, 0.25);
    const seg1 = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.03, 0.55, 8), secondaryMat);
    seg1.rotation.z = side * -0.9;
    seg1.rotation.x = upper * 0.35;
    seg1.position.set(side * 0.22, upper * 0.18, 0.14);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.48, 8), accentMat);
    tip.rotation.z = side * -2.2;
    tip.position.set(side * 0.52, upper * 0.12, 0.18);
    legRoot.add(seg1, tip);
    bodyPivot.add(legRoot);
    backSpiderLegs.push(legRoot);
  }

  // Deployable translucent Web-Wings (visible during Spider Flight / Glide)
  const webWings = new THREE.Group();
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 0.08);
  wingShape.lineTo(0.88, 0.36);
  wingShape.lineTo(0.18, -0.58);
  wingShape.closePath();
  const wingGeo = new THREE.ShapeGeometry(wingShape);
  const wingMat = new THREE.MeshBasicMaterial({
    color: '#E0F2FE',
    transparent: true,
    opacity: 0.65,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const rightWing = new THREE.Mesh(wingGeo, wingMat);
  rightWing.position.set(0.28, 1.46, 0.08);
  const leftWing = new THREE.Mesh(wingGeo, wingMat);
  leftWing.scale.x = -1;
  leftWing.position.set(-0.28, 1.46, 0.08);
  webWings.add(leftWing, rightWing);
  webWings.visible = false;
  bodyPivot.add(webWings);

  // Venom Bio-Electricity Red & Purple Lightning Arcs (Miles Morales Exclusive Aura)
  const venomArcsGroup = new THREE.Group();
  const venomRedMat = new THREE.MeshBasicMaterial({
    color: '#FF2E4D',
    transparent: true,
    opacity: 0.92,
  });
  const venomPurpleMat = new THREE.MeshBasicMaterial({
    color: '#A855F7',
    transparent: true,
    opacity: 0.92,
  });
  const venomArcs: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const arc = new THREE.Mesh(
      new THREE.TorusGeometry(0.28 + (i % 3) * 0.14, 0.016, 6, 16, Math.PI * 1.1),
      i % 2 === 0 ? venomRedMat : venomPurpleMat
    );
    arc.position.set(
      (i % 2 === 0 ? -1 : 1) * (0.28 + (i % 2) * 0.18),
      1.25 + (i % 3) * 0.22,
      i % 2 === 0 ? -0.15 : 0.15
    );
    venomArcsGroup.add(arc);
    venomArcs.push(arc);
  }
  venomArcsGroup.visible = false;
  bodyPivot.add(venomArcsGroup);

  // Purchasable Hero Aura Halo Vortex (3 orbiting 3D torus rings + ground vortex)
  const equippedAuraGroup = new THREE.Group();
  const auraRingMat1 = new THREE.MeshBasicMaterial({
    color: '#F5C451',
    transparent: true,
    opacity: 0.85,
  });
  const auraRingMat2 = new THREE.MeshBasicMaterial({
    color: '#38BDF8',
    transparent: true,
    opacity: 0.78,
  });
  const auraOrbit1 = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.024, 8, 28), auraRingMat1);
  auraOrbit1.position.y = 1.25;
  const auraOrbit2 = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.02, 8, 28), auraRingMat2);
  auraOrbit2.position.y = 1.25;
  const auraOrbit3 = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.028, 8, 32), auraRingMat1);
  auraOrbit3.rotation.x = Math.PI / 2;
  auraOrbit3.position.y = 0.22;
  equippedAuraGroup.add(auraOrbit1, auraOrbit2, auraOrbit3);
  equippedAuraGroup.visible = false;
  root.add(equippedAuraGroup);

  // Web Shield translucent dome
  const shieldMesh = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.45, 1),
    new THREE.MeshBasicMaterial({
      color: '#2DD4BF',
      wireframe: true,
      transparent: true,
      opacity: 0.42,
    })
  );
  shieldMesh.position.y = 1.25;
  shieldMesh.visible = false;
  root.add(shieldMesh);

  // Skin/Ult Aura ring on ground
  const auraRing = new THREE.Mesh(
    new THREE.RingGeometry(0.85, 1.05, 32),
    new THREE.MeshBasicMaterial({
      color: initialSkin.emissiveColor,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    })
  );
  auraRing.rotation.x = -Math.PI / 2;
  auraRing.position.y = 0.04;
  root.add(auraRing);

  let isMilesActive = initialSkin.variant === 'miles_morales';
  let activeVariant: HeroModelVariant = initialSkin.variant || 'standard';
  let activeAuraStyle: AuraDef['style'] = 'none';

  const updateAura = (aura: AuraDef) => {
    activeAuraStyle = aura.style;
    equippedAuraGroup.visible = aura.style !== 'none';
    if (aura.style !== 'none') {
      auraRingMat1.color.set(aura.primaryColor);
      auraRingMat2.color.set(aura.secondaryColor);
    }
  };

  const updateSkin = (skin: SkinDef) => {
    activeVariant = skin.variant || 'standard';
    isMilesActive = activeVariant === 'miles_morales';

    const usesWebSuit =
      activeVariant === 'peter_classic' ||
      activeVariant === 'spider_woman' ||
      activeVariant === 'iron_spider' ||
      activeVariant === 'spider_2099';
    const isHulk = activeVariant === 'hulk';
    const isVenom = activeVariant === 'venom';
    const isThanos = activeVariant === 'thanos';
    const isWoman =
      activeVariant === 'spider_woman' ||
      activeVariant === 'scarlet_witch' ||
      activeVariant === 'black_widow' ||
      activeVariant === 'captain_marvel';
    const isIronMan = activeVariant === 'iron_man';
    const isThor = activeVariant === 'thor';
    const isCap = activeVariant === 'captain_america';
    const isPanther = activeVariant === 'black_panther';
    const isWolverine = activeVariant === 'wolverine';
    const isStrange = activeVariant === 'doctor_strange';
    const isFlash = activeVariant === 'flash';
    const isWanda = activeVariant === 'scarlet_witch';
    const isVision = activeVariant === 'vision';
    const isGhostRider = activeVariant === 'ghost_rider';
    const isDeadpool = activeVariant === 'deadpool';
    const isHawkeye = activeVariant === 'hawkeye';
    const isWidow = activeVariant === 'black_widow';
    const isSuperman = activeVariant === 'superman';
    const isSymbiote = activeVariant === 'symbiote' || isVenom;
    const isAvengersHero = Boolean(skin.isAvengers) || isThanos || isSuperman;

    const usesHumanoidFace =
      isThor || isHulk || isStrange || isWidow || isSuperman || isCap || isThanos || isVision || isHawkeye;

    primaryMat.color.set(
      isIronMan
        ? '#FFFFFF'
        : isMilesActive
          ? '#FFFFFF'
          : isHulk || isPanther || isVenom || isVision
            ? '#FFFFFF'
            : skin.primaryColor
    );
    primaryMat.metalness = skin.metalness;
    primaryMat.roughness = skin.roughness;
    primaryMat.clearcoat = isIronMan ? 0.92 : isVenom ? 0.85 : isSuperman || isCap ? 0.28 : 0.45;
    primaryMat.map = isMilesActive
      ? milesTex.suitMap
      : usesWebSuit
        ? milesTex.classicSuitMap
        : isIronMan
          ? milesTex.ironManSuitMap
          : isPanther
            ? milesTex.pantherSuitMap
            : isHulk
              ? milesTex.hulkMuscleMap
              : isVenom
                ? milesTex.venomSuitMap
                : isVision
                  ? milesTex.visionSuitMap
                  : null;
    primaryMat.needsUpdate = true;

    secondaryMat.color.set(skin.secondaryColor);
    accentMat.color.set(skin.accentColor);
    accentMat.emissive.set(skin.emissiveColor);
    (shieldMesh.material as THREE.MeshBasicMaterial).color.set(skin.emissiveColor || '#2DD4BF');

    classicMaskMat.color.set(skin.primaryColor);
    classicMaskMat.needsUpdate = true;

    eyeInnerMat.color.set(
      isIronMan || isThor || isPanther || isFlash || isGhostRider || activeVariant === 'star_lord'
        ? skin.emissiveColor
        : '#FFFFFF'
    );
    (auraRing.material as THREE.MeshBasicMaterial).color.set(skin.emissiveColor);
    auraRing.visible = skin.rarity !== 'COMMON';

    // Distinct silhouette proportions
    bodyPivot.scale.set(
      isHulk ? 1.44 : isThanos ? 1.38 : isVenom ? 1.32 : isWoman ? 0.88 : isSuperman || isThor ? 1.08 : 1.0,
      isHulk ? 1.28 : isThanos ? 1.25 : isVenom ? 1.22 : isWoman ? 0.96 : isSuperman ? 1.06 : 1.0,
      isHulk ? 1.36 : isThanos ? 1.28 : isVenom ? 1.26 : isWoman ? 0.88 : isSuperman || isThor ? 1.06 : 1.0
    );

    if (isHulk) {
      skinHeroMat.color.set('#22C55E');
    } else if (isThanos) {
      skinHeroMat.color.set('#9333EA');
    } else if (isVision) {
      skinHeroMat.color.set('#BE185D');
    } else {
      skinHeroMat.color.set('#F1C29B');
    }
    ponytailMat.color.set(isWidow ? '#DC2626' : '#FDE047');

    cranium.material = isMilesActive
      ? milesMaskMat
      : usesWebSuit
        ? classicMaskMat
        : isGhostRider
          ? johnnySkinMat
          : usesHumanoidFace
            ? skinHeroMat
            : primaryMat;

    chestPlate.visible = !isIronMan && !isCap && !isSuperman;

    for (const am of armMeshList) {
      am.material = isMilesActive ? milesLimbMat : primaryMat;
    }
    for (const hg of milesHandGroups) {
      hg.visible = isMilesActive;
    }
    for (const cw of wolverineClawsGroups) {
      cw.visible = isWolverine;
    }
    for (const bpc of pantherClawsGroups) {
      bpc.visible = isPanther;
    }
    for (const wp of widowPistolsGroups) {
      wp.visible = isWidow;
    }
    for (const rep of ironRepulsorDiscs) {
      rep.visible = isIronMan;
    }
    for (const boot of classicBoots) {
      boot.visible = !isMilesActive;
    }
    for (const sn of sneakerGroups) {
      sn.visible = isMilesActive;
    }

    const showSpiderArms =
      activeVariant === 'iron_spider' ||
      (!isMilesActive &&
        !isAvengersHero &&
        !isWoman &&
        !isSymbiote &&
        activeVariant !== 'peter_classic' &&
        activeVariant !== 'spider_2099' &&
        activeVariant !== 'ghost_rider');
    for (const bl of backSpiderLegs) {
      bl.visible = showSpiderArms;
    }
    pack.visible = !isAvengersHero && !isDeadpool && !isHawkeye && !isVision && !isGhostRider && !isVenom;

    standardEyesGroup.visible = !isMilesActive && !isGhostRider && !isIronMan && !usesHumanoidFace;
    humanoidEyesGroup.visible = usesHumanoidFace;
    milesEyesGroup.visible = isMilesActive;
    johnnyHairGroup.visible = isGhostRider;
    johnnyEyesGroup.visible = isGhostRider;

    ironFaceplate.visible = isIronMan;
    arcReactor.visible = isIronMan;
    ironBackWingsGroup.visible = isIronMan;

    supermanChestEmblem.visible = isSuperman;
    supermanHairGroup.visible = isSuperman;
    thorChestGroup.visible = isThor;
    thorHeadGroup.visible = isThor;
    mjolnirGroup.visible = isThor;
    capChestEmblem.visible = isCap;
    capHelmetGroup.visible = isCap;
    strangeHeadGroup.visible = isStrange;
    agamottoGroup.visible = isStrange;
    hulkHeadGroup.visible = isHulk;
    thanosArmorGroup.visible = isThanos;
    thanosHelmetGroup.visible = isThanos;
    venomMawGroup.visible = isVenom;
    pantherEars.visible = isPanther || isWolverine;
    pantherNecklace.visible = isPanther;
    ponytail.visible = activeVariant === 'spider_woman' || isWidow || activeVariant === 'captain_marvel';
    flashWingsGroup.visible = isFlash;
    wandaCrown.visible = isWanda;
    ghostFlameGroup.visible = false;
    ghostBodyFlameGroup.visible = false;
    hellfireChainIdleGroup.visible = false;
    visionMindGem.visible = isVision;
    katanaGroup.visible = isDeadpool;
    hawkeyeQuiver.visible = isHawkeye;
    infinityGauntletGroup.visible = isThanos;

    capeMesh.visible = isThor || isStrange || isWanda || isVision || isSuperman || activeVariant === 'spider_2099';
    if (capeMesh.visible) {
      capeMat.color.set(
        isVision
          ? '#FACC15'
          : isSuperman
            ? '#DC2626'
            : activeVariant === 'spider_2099'
              ? '#EF4444'
              : isWanda
                ? '#B91C1C'
                : isThor
                  ? '#DC2626'
                  : '#991B1B'
      );
    }
    capShieldMesh.visible = isCap;
    for (const sm of strangeMandalas) {
      sm.visible = isStrange || isWanda;
    }

    // Chest/Back emblems
    milesFrontEmblem.visible = isMilesActive;
    milesBackEmblem.visible = isMilesActive;

    const showClassicCrest = usesWebSuit || isSymbiote;
    spiderCrestMat.map =
      isSymbiote || activeVariant === 'iron_spider'
        ? milesTex.whiteSpiderCrestMap
        : milesTex.classicSpiderCrestMap;
    spiderCrestMat.needsUpdate = true;
    classicFrontEmblem.visible = showClassicCrest;
    classicBackEmblem.visible = showClassicCrest;
    emblem.visible =
      !isMilesActive &&
      !showClassicCrest &&
      !isIronMan &&
      !isSuperman &&
      !isCap &&
      !isThor &&
      !isStrange &&
      !isHulk &&
      !isPanther;

    venomArcsGroup.visible = isMilesActive || isThor || isFlash || isGhostRider || activeVariant === 'captain_marvel';
    if (isFlash || activeVariant === 'captain_marvel' || isGhostRider) {
      venomRedMat.color.set(isGhostRider ? '#F97316' : '#FACC15');
      venomPurpleMat.color.set(isGhostRider ? '#EF4444' : '#38BDF8');
    } else {
      venomRedMat.color.set('#FF2E4D');
      venomPurpleMat.color.set('#A855F7');
    }
    wingMat.color.set(isMilesActive ? '#FCA5A5' : '#E0F2FE');
  };
  updateSkin(initialSkin);

  const cloakMaterials: THREE.Material[] = [
    primaryMat,
    secondaryMat,
    accentMat,
    milesMaskMat,
    milesLimbMat,
    classicMaskMat,
    whiteLensMat,
    redRimMat,
    eyeInnerMat,
    blackRimMat,
    milesEmblemMat,
    spiderCrestMat,
    skinHeroMat,
    silverSteelMat,
    ironFaceMat,
    pantherClawMat,
    capeMat,
    supermanCrestMat,
    capChestMat,
  ];
  for (const hg of milesHandGroups) {
    for (const ch of hg.children) {
      const m = (ch as THREE.Mesh).material;
      if (m && !Array.isArray(m) && !cloakMaterials.includes(m)) cloakMaterials.push(m);
    }
  }
  for (const sn of sneakerGroups) {
    for (const ch of sn.children) {
      const m = (ch as THREE.Mesh).material;
      if (m && !Array.isArray(m) && !cloakMaterials.includes(m)) cloakMaterials.push(m);
    }
  }

  const animate = (
    state: SpiderAnimState,
    time: number,
    dt: number,
    speedNorm: number,
    shieldActive: boolean,
    shadowCloak: boolean,
    ghostTransformed = false,
    actionFlags?: HeroActionFlags3D
  ) => {
    const blend = Math.min(1, dt * 12);

    let targetBodyY = 0;
    let targetBodyRotX = 0;
    let targetBodyRotZ = 0;
    let targetLArmX = 0;
    let targetRArmX = 0;
    let targetLArmZ = 0.15;
    let targetRArmZ = -0.15;
    let targetLLegX = 0;
    let targetRLegX = 0;

    if (state === 'idle') {
      targetBodyY = Math.sin(time * 2.5) * 0.035;
      targetLArmX = Math.sin(time * 2.5) * 0.06;
      targetRArmX = -Math.sin(time * 2.5) * 0.06;
    } else if (state === 'walk' || state === 'run' || state === 'sprint') {
      const freq = state === 'sprint' ? 14 : state === 'run' ? 10 : 6.5;
      const amp = state === 'sprint' ? 0.95 : state === 'run' ? 0.72 : 0.42;
      const phase = time * freq;
      targetBodyY = Math.abs(Math.sin(phase)) * (state === 'sprint' ? 0.12 : 0.06);
      targetBodyRotX = state === 'sprint' ? -0.26 : -0.12 * speedNorm;
      targetLLegX = Math.sin(phase) * amp;
      targetRLegX = -Math.sin(phase) * amp;
      targetLArmX = -Math.sin(phase) * amp * 0.85;
      targetRArmX = Math.sin(phase) * amp * 0.85;
    } else if (state === 'jump' || state === 'doubleJump') {
      targetBodyRotX = state === 'doubleJump' ? -Math.PI * 2 * ((time * 2.5) % 1) : -0.15;
      targetLArmX = -1.2;
      targetRArmX = -1.2;
      targetLLegX = 0.45;
      targetRLegX = -0.35;
    } else if (state === 'fall') {
      const fastGlide = speedNorm > 0.65;
      targetBodyRotX = fastGlide ? -0.58 : 0.14;
      targetLArmX = fastGlide ? 0.65 : 0;
      targetRArmX = fastGlide ? 0.65 : 0;
      targetLArmZ = fastGlide ? 0.45 : 0.85;
      targetRArmZ = fastGlide ? -0.45 : -0.85;
      targetLLegX = fastGlide ? 0.42 : -0.25;
      targetRLegX = fastGlide ? 0.22 : 0.25;
    } else if (state === 'land') {
      targetBodyY = -0.24;
      targetBodyRotX = -0.35;
      targetLLegX = 0.5;
      targetRLegX = 0.5;
    } else if (state === 'wallClimb' || state === 'crawl') {
      const climbPhase = time * 11;
      targetBodyRotX = state === 'crawl' ? -1.15 : -0.2;
      targetLArmX = -1.35 + Math.sin(climbPhase) * 0.5;
      targetRArmX = -1.35 - Math.sin(climbPhase) * 0.5;
      targetLLegX = Math.sin(climbPhase) * 0.5;
      targetRLegX = -Math.sin(climbPhase) * 0.5;
    } else if (state === 'webShoot') {
      targetRArmX = -1.65;
      targetLArmX = 0.4;
      targetBodyRotX = -0.22;
    } else if (state === 'webSwing') {
      targetBodyRotX = -0.52 - speedNorm * 0.22;
      targetLArmX = -2.35;
      targetRArmX = -2.35;
      targetLLegX = 0.68;
      targetRLegX = 0.32;
    } else if (state === 'webFly') {
      targetBodyRotX = -1.06 - Math.min(0.2, speedNorm * 0.12);
      targetLArmX = activeVariant === 'superman' ? -2.95 : 0.25;
      targetRArmX = activeVariant === 'superman' ? -0.35 : 0.25;
      targetLArmZ = activeVariant === 'superman' ? 0.18 : 1.32;
      targetRArmZ = activeVariant === 'superman' ? -0.18 : -1.32;
      targetLLegX = 0.42 + Math.sin(time * 7) * 0.08;
      targetRLegX = 0.18 - Math.sin(time * 7) * 0.08;
    } else if (state === 'fight') {
      targetRArmX = -1.8 + Math.sin(time * 24) * 0.6;
      targetLArmX = -0.9 + Math.cos(time * 24) * 0.5;
      targetBodyRotZ = 0.22;
    } else if (state === 'dodge') {
      targetBodyRotZ = 0.55;
      targetBodyY = -0.2;
    } else if (state === 'skill' || state === 'levelUp' || state === 'victory') {
      if (isMilesActive && state === 'victory') {
        targetBodyY = 0.22 + Math.sin(time * 6.5) * 0.1;
        targetBodyRotZ = Math.sin(time * 3.2) * 0.14;
        targetLArmZ = 1.45;
        targetRArmZ = -1.45;
        targetLArmX = -1.35;
        targetRArmX = -0.65;
        targetLLegX = 0.35;
        targetRLegX = -0.25;
      } else {
        targetBodyY = 0.15 + Math.sin(time * 6) * 0.08;
        targetLArmZ = 1.3;
        targetRArmZ = -1.3;
        targetLArmX = -0.8;
        targetRArmX = -0.8;
      }
    } else if (state === 'previewSelect') {
      targetBodyY = Math.sin(time * 3.0) * 0.045;
      targetBodyRotX = -0.14;
      targetBodyRotZ = -0.08;
      targetRArmX = -0.95 + Math.sin(time * 4.5) * 0.12;
      targetLArmX = -1.25;
      targetLArmZ = 0.35;
      targetRArmZ = -0.52;
      targetLLegX = 0.18;
      targetRLegX = -0.18;
    } else if (state === 'defeat') {
      targetBodyY = -0.65;
      targetBodyRotX = 1.25;
    } else if (state === 'entrance') {
      if (isMilesActive) {
        targetBodyY = -0.16 + Math.abs(Math.sin(time * 8)) * 0.18;
        targetBodyRotX = -0.45;
        targetLArmZ = 1.05;
        targetRArmZ = -1.05;
        targetLArmX = 0.45;
        targetRArmX = -0.95;
        targetLLegX = 0.65;
        targetRLegX = -0.5;
      } else {
        targetBodyY = 0.1;
        targetBodyRotX = -0.32;
        targetLArmZ = 0.8;
        targetRArmZ = -0.8;
      }
    } else if (state === 'motorcycle') {
      targetBodyY = -0.18 + Math.sin(time * 24) * 0.015;
      targetBodyRotX = -0.26;
      targetLArmX = -1.28;
      targetRArmX = -1.28;
      targetLArmZ = 0.24;
      targetRArmZ = -0.24;
      targetLLegX = -0.78;
      targetRLegX = -0.78;
    }

    bodyPivot.position.y = THREE.MathUtils.lerp(bodyPivot.position.y, targetBodyY, blend);
    bodyPivot.rotation.x = THREE.MathUtils.lerp(bodyPivot.rotation.x, targetBodyRotX, blend);
    bodyPivot.rotation.z = THREE.MathUtils.lerp(bodyPivot.rotation.z, targetBodyRotZ, blend);
    leftArm.rotation.x = THREE.MathUtils.lerp(leftArm.rotation.x, targetLArmX, blend);
    rightArm.rotation.x = THREE.MathUtils.lerp(rightArm.rotation.x, targetRArmX, blend);
    leftArm.rotation.z = THREE.MathUtils.lerp(leftArm.rotation.z, targetLArmZ, blend);
    rightArm.rotation.z = THREE.MathUtils.lerp(rightArm.rotation.z, targetRArmZ, blend);
    leftLeg.rotation.x = THREE.MathUtils.lerp(leftLeg.rotation.x, targetLLegX, blend);
    rightLeg.rotation.x = THREE.MathUtils.lerp(rightLeg.rotation.x, targetRLegX, blend);

    const spiderWingHero =
      activeVariant === 'standard' ||
      activeVariant === 'miles_morales' ||
      activeVariant === 'peter_classic' ||
      activeVariant === 'spider_woman' ||
      activeVariant === 'symbiote' ||
      activeVariant === 'iron_spider' ||
      activeVariant === 'spider_2099';
    webWings.visible = state === 'webFly' && spiderWingHero;
    if (webWings.visible) {
      leftWing.rotation.y = Math.sin(time * 18) * 0.08;
      rightWing.rotation.y = -Math.sin(time * 18) * 0.08;
    }

    if (ironBackWingsGroup.visible) {
      const flightOpen = state === 'webFly' || state === 'jump' || state === 'fall' ? 0.42 : 0.14;
      for (let i = 0; i < ironWingFlaps.length; i++) {
        ironWingFlaps[i].rotation.y = (i === 0 ? -1 : 1) * flightOpen;
      }
    }

    if (capeMesh.visible) {
      capeMesh.rotation.x = 0.14 + Math.min(0.45, speedNorm * 0.35) + Math.sin(time * 6) * 0.06;
    }
    for (const sm of strangeMandalas) {
      if (sm.visible) sm.rotation.z += dt * 4.2;
    }

    // Hide shield/Mjolnir on character hand while flying as a boomerang projectile
    if (activeVariant === 'captain_america') {
      capShieldMesh.visible = !actionFlags?.hideCapShield;
    }
    if (activeVariant === 'thor') {
      mjolnirGroup.visible = !actionFlags?.hideMjolnir;
    }

    // Black Panther claws extension animation
    if (activeVariant === 'black_panther') {
      const ext = actionFlags?.clawExtend ?? (state === 'fight' || state === 'skill' ? 1 : 0);
      const targetScaleY = 1 + ext * 1.45;
      for (const bpC of pantherClawsGroups) {
        bpC.scale.y = THREE.MathUtils.lerp(bpC.scale.y, targetScaleY, Math.min(1, dt * 16));
      }
      pantherClawMat.emissiveIntensity = 1.6 + ext * 1.8;
    }

    // Venom animated curling 3D tongue
    if (activeVariant === 'venom') {
      const tongueBoost = actionFlags?.venomTongue ?? (state === 'fight' || state === 'skill' ? 1 : 0.25);
      venomTongueGroup.scale.set(1, 1, 0.75 + tongueBoost * 1.15);
      for (let i = 0; i < tongueSegments.length; i++) {
        tongueSegments[i].position.x = Math.sin(time * 9 + i * 1.1) * (0.04 + i * 0.025);
        tongueSegments[i].position.y = -i * 0.04 + Math.cos(time * 8 + i * 0.9) * 0.025;
      }
    }

    // Superman glowing red Heat Vision eyes
    if (activeVariant === 'superman') {
      const hvActive = (actionFlags?.heatVisionGlow ?? 0) > 0.05;
      for (const hv of heatVisionEyes) {
        hv.visible = hvActive;
      }
    } else {
      for (const hv of heatVisionEyes) {
        hv.visible = false;
      }
    }

    for (let i = 0; i < backSpiderLegs.length; i++) {
      const wave =
        Math.sin(time * 4 + i * 1.4) *
        (state === 'webSwing' || state === 'webFly' || state === 'skill' ? 0.36 : 0.1);
      backSpiderLegs[i].rotation.y = wave;
    }

    if (activeVariant === 'ghost_rider') {
      const wantMutated = Boolean(ghostTransformed);
      const targetCraniumMat = wantMutated ? skullFlameMat : johnnySkinMat;
      if (cranium.material !== targetCraniumMat) {
        cranium.material = targetCraniumMat;
      }
      johnnyHairGroup.visible = !wantMutated;
      johnnyEyesGroup.visible = !wantMutated;
      standardEyesGroup.visible = wantMutated;
      ghostFlameGroup.visible = wantMutated && !shadowCloak;
      ghostBodyFlameGroup.visible = wantMutated && !shadowCloak;
      hellfireChainIdleGroup.visible = wantMutated && !shadowCloak;
      if (wantMutated) {
        for (let i = 0; i < ghostFlameGroup.children.length; i++) {
          const fl = ghostFlameGroup.children[i];
          fl.scale.set(
            1 + Math.sin(time * 16 + i) * 0.18,
            1.15 + Math.sin(time * 22 + i * 1.3) * 0.38,
            1
          );
        }
        for (let i = 0; i < ghostBodyCones.length; i++) {
          ghostBodyCones[i].scale.set(1, 0.9 + Math.sin(time * 19 + i) * 0.4, 1);
        }
      }
    } else {
      ghostFlameGroup.visible = false;
      ghostBodyFlameGroup.visible = false;
      hellfireChainIdleGroup.visible = false;
      johnnyHairGroup.visible = false;
      johnnyEyesGroup.visible = false;
    }

    if (
      isMilesActive ||
      activeVariant === 'thor' ||
      activeVariant === 'flash' ||
      activeVariant === 'captain_marvel' ||
      (activeVariant === 'ghost_rider' && Boolean(ghostTransformed))
    ) {
      venomArcsGroup.visible = !shadowCloak;
      const energized =
        state === 'fight' ||
        state === 'skill' ||
        state === 'victory' ||
        state === 'entrance' ||
        state === 'previewSelect' ||
        state === 'webSwing' ||
        state === 'webFly' ||
        state === 'motorcycle';
      const arcOpacity = energized ? 0.95 : 0.45 + Math.abs(Math.sin(time * 9)) * 0.35;
      venomRedMat.opacity = arcOpacity;
      venomPurpleMat.opacity = arcOpacity;
      for (let i = 0; i < venomArcs.length; i++) {
        const arc = venomArcs[i];
        arc.rotation.x = time * (5.5 + i) * (i % 2 === 0 ? 1 : -1);
        arc.rotation.y = time * (4.2 + i * 0.7);
        arc.rotation.z = Math.sin(time * 11 + i) * 0.8;
        const sc = energized
          ? 1.15 + Math.sin(time * 18 + i) * 0.25
          : 0.85 + Math.sin(time * 10 + i) * 0.12;
        arc.scale.setScalar(sc);
      }
    } else {
      venomArcsGroup.visible = false;
    }

    if (equippedAuraGroup.visible && activeAuraStyle !== 'none') {
      auraOrbit1.rotation.x = time * 2.2;
      auraOrbit1.rotation.y = time * 1.7;
      auraOrbit2.rotation.y = -time * 2.4;
      auraOrbit2.rotation.z = time * 1.4;
      auraOrbit3.rotation.z += dt * 2.8;
      auraOrbit3.position.y = 0.24 + Math.sin(time * 3.8) * 0.14;
      const pulseSc = 1 + Math.sin(time * 4.5) * 0.08;
      auraOrbit1.scale.setScalar(pulseSc);
      auraOrbit2.scale.setScalar(2 - pulseSc);
    }

    shieldMesh.visible = shieldActive;
    if (shieldActive) {
      shieldMesh.rotation.y += dt * 1.6;
    }

    const cloakOpacity = isMilesActive || activeVariant === 'black_panther' ? 0.18 : 0.42;
    for (const mat of cloakMaterials) {
      const wantTransparent =
        shadowCloak ||
        mat === milesEmblemMat ||
        mat === spiderCrestMat ||
        mat === supermanCrestMat ||
        mat === capChestMat;
      if (mat.transparent !== wantTransparent) {
        mat.transparent = wantTransparent;
        mat.needsUpdate = true;
      }
      mat.opacity = shadowCloak ? cloakOpacity : 1;
    }
    auraRing.rotation.z += dt * 0.8;
  };

  return {
    root,
    bodyPivot,
    torso,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    backSpiderLegs,
    weaponMount,
    shieldMesh,
    auraRing,
    contactShadow,
    updateSkin,
    updateAura,
    updateWeapon,
    animate,
  };
}

export interface CarRig3D {
  root: THREE.Group;
  animate: (speed: number, steerAngle: number, turbo: boolean, dt: number) => void;
  dispose: () => void;
}

export function buildDriveableCar3D(car: CarDef, shadowMapTex: THREE.CanvasTexture): CarRig3D {
  const root = new THREE.Group();
  const bodyTilt = new THREE.Group();
  root.add(bodyTilt);

  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];

  const primaryMat = new THREE.MeshStandardMaterial({
    color: car.primaryColor,
    metalness: 0.38,
    roughness: 0.36,
  });
  const secondaryMat = new THREE.MeshStandardMaterial({
    color: car.secondaryColor,
    metalness: 0.32,
    roughness: 0.48,
  });
  const cabinMat = new THREE.MeshStandardMaterial({
    color: '#0B1324',
    metalness: 0.48,
    roughness: 0.28,
  });
  const accentGlowMat = new THREE.MeshStandardMaterial({
    color: car.accentColor,
    emissive: car.accentColor,
    emissiveIntensity: 1.5,
    metalness: 0.3,
    roughness: 0.18,
  });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: '#FEF9C3',
    emissive: '#FDE047',
    emissiveIntensity: 2.0,
  });
  const taillightMat = new THREE.MeshStandardMaterial({
    color: '#EF4444',
    emissive: '#DC2626',
    emissiveIntensity: 1.8,
  });
  const tireMat = new THREE.MeshStandardMaterial({
    color: '#0F172A',
    roughness: 0.82,
    metalness: 0.12,
  });
  const turboFlameMat = new THREE.MeshBasicMaterial({
    color: car.accentColor,
    transparent: true,
    opacity: 0.88,
  });
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowMapTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.62,
  });
  mats.push(
    primaryMat,
    secondaryMat,
    cabinMat,
    accentGlowMat,
    headlightMat,
    taillightMat,
    tireMat,
    turboFlameMat,
    shadowMat
  );

  // Contact shadow disc
  const shadowGeo = new THREE.PlaneGeometry(3.4, 5.4);
  geos.push(shadowGeo);
  const shadowDisc = new THREE.Mesh(shadowGeo, shadowMat);
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.03;
  root.add(shadowDisc);

  // Lower Chassis + Aerodynamic Hood + Side Skirts
  const chassisGeo = new THREE.BoxGeometry(2.15, 0.52, 4.45);
  const hoodGeo = new THREE.BoxGeometry(1.96, 0.24, 1.65);
  const cabinGeo = new THREE.BoxGeometry(1.76, 0.56, 1.95);
  const spoilerGeo = new THREE.BoxGeometry(2.05, 0.12, 0.42);
  const trimGeo = new THREE.BoxGeometry(2.22, 0.1, 3.85);
  const lampGeo = new THREE.BoxGeometry(0.42, 0.14, 0.12);
  const exhaustGeo = new THREE.CylinderGeometry(0.09, 0.1, 0.35, 10);
  const flameGeo = new THREE.ConeGeometry(0.14, 0.72, 10);
  geos.push(chassisGeo, hoodGeo, cabinGeo, spoilerGeo, trimGeo, lampGeo, exhaustGeo, flameGeo);

  const chassis = new THREE.Mesh(chassisGeo, primaryMat);
  chassis.position.set(0, 0.58, 0);
  chassis.castShadow = true;
  chassis.receiveShadow = true;

  const hood = new THREE.Mesh(hoodGeo, primaryMat);
  hood.position.set(0, 0.86, -1.25);
  hood.rotation.x = 0.08;
  hood.castShadow = true;

  const cabin = new THREE.Mesh(cabinGeo, cabinMat);
  cabin.position.set(0, 1.06, 0.2);
  cabin.castShadow = true;

  const spoiler = new THREE.Mesh(spoilerGeo, secondaryMat);
  spoiler.position.set(0, 1.08, 1.98);
  spoiler.castShadow = true;

  const neonTrim = new THREE.Mesh(trimGeo, accentGlowMat);
  neonTrim.position.set(0, 0.36, 0);

  const hlL = new THREE.Mesh(lampGeo, headlightMat);
  hlL.position.set(-0.7, 0.64, -2.23);
  const hlR = new THREE.Mesh(lampGeo, headlightMat);
  hlR.position.set(0.7, 0.64, -2.23);

  const tlL = new THREE.Mesh(lampGeo, taillightMat);
  tlL.position.set(-0.7, 0.68, 2.23);
  const tlR = new THREE.Mesh(lampGeo, taillightMat);
  tlR.position.set(0.7, 0.68, 2.23);

  bodyTilt.add(chassis, hood, cabin, spoiler, neonTrim, hlL, hlR, tlL, tlR);

  // Police Interceptor roof beacon bar
  if (car.id === 'car_police_interceptor') {
    const sirenGeo = new THREE.BoxGeometry(0.95, 0.14, 0.28);
    geos.push(sirenGeo);
    const siren = new THREE.Mesh(sirenGeo, accentGlowMat);
    siren.position.set(0, 1.4, 0.15);
    bodyTilt.add(siren);
  }

  // Dual Exhaust & Nitro Turbo Flames
  const turboFlames: THREE.Mesh[] = [];
  for (const side of [-0.52, 0.52] as const) {
    const ex = new THREE.Mesh(exhaustGeo, secondaryMat);
    ex.rotation.x = Math.PI / 2;
    ex.position.set(side, 0.42, 2.25);
    const fl = new THREE.Mesh(flameGeo, turboFlameMat);
    fl.rotation.x = Math.PI / 2;
    fl.position.set(side, 0.42, 2.68);
    fl.visible = false;
    bodyTilt.add(ex, fl);
    turboFlames.push(fl);
  }

  // 4 Articulated Wheels (Front Steering Knuckles + Tire Spin)
  const tireGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.3, 16);
  const rimGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.32, 12);
  geos.push(tireGeo, rimGeo);

  const wheelSpinGroups: THREE.Group[] = [];
  const frontSteerPivots: THREE.Group[] = [];
  const wheelCoords: Array<{ x: number; z: number; front: boolean }> = [
    { x: -1.12, z: -1.42, front: true },
    { x: 1.12, z: -1.42, front: true },
    { x: -1.12, z: 1.42, front: false },
    { x: 1.12, z: 1.42, front: false },
  ];

  for (const wc of wheelCoords) {
    const steerPivot = new THREE.Group();
    steerPivot.position.set(wc.x, 0.42, wc.z);
    const spinPivot = new THREE.Group();
    const tire = new THREE.Mesh(tireGeo, tireMat);
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    const rim = new THREE.Mesh(rimGeo, accentGlowMat);
    rim.rotation.z = Math.PI / 2;
    spinPivot.add(tire, rim);
    steerPivot.add(spinPivot);
    root.add(steerPivot);
    wheelSpinGroups.push(spinPivot);
    if (wc.front) frontSteerPivots.push(steerPivot);
  }

  const animate = (speed: number, steerAngle: number, turbo: boolean, dt: number) => {
    const spinDelta = (speed * dt) / 0.42;
    for (let i = 0; i < wheelSpinGroups.length; i++) {
      wheelSpinGroups[i].rotation.x -= spinDelta;
    }
    for (let i = 0; i < frontSteerPivots.length; i++) {
      frontSteerPivots[i].rotation.y = THREE.MathUtils.lerp(
        frontSteerPivots[i].rotation.y,
        steerAngle,
        Math.min(1, dt * 12)
      );
    }
    const targetPitch = THREE.MathUtils.clamp(-speed * 0.0012, -0.045, 0.045);
    bodyTilt.rotation.x = THREE.MathUtils.lerp(bodyTilt.rotation.x, targetPitch, Math.min(1, dt * 8));
    bodyTilt.rotation.z = THREE.MathUtils.lerp(bodyTilt.rotation.z, steerAngle * 0.12, Math.min(1, dt * 8));
    const showTurbo = turbo && Math.abs(speed) > 4;
    for (let i = 0; i < turboFlames.length; i++) {
      turboFlames[i].visible = showTurbo;
      if (showTurbo) {
        turboFlames[i].scale.set(1, 0.8 + Math.random() * 0.55, 1);
      }
    }
  };

  return {
    root,
    animate,
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}

export function buildHellcycleMotorcycle3D(shadowMapTex: THREE.CanvasTexture): CarRig3D {
  const root = new THREE.Group();
  const bodyTilt = new THREE.Group();
  root.add(bodyTilt);

  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];

  const frameMat = new THREE.MeshStandardMaterial({
    color: '#0F172A',
    metalness: 0.84,
    roughness: 0.26,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: '#E2E8F0',
    metalness: 0.94,
    roughness: 0.14,
  });
  const tankMat = new THREE.MeshStandardMaterial({
    color: '#18181B',
    metalness: 0.65,
    roughness: 0.28,
  });
  const flameOrangeMat = new THREE.MeshStandardMaterial({
    color: '#F97316',
    emissive: '#F97316',
    emissiveIntensity: 1.9,
    roughness: 0.2,
  });
  const flameGoldMat = new THREE.MeshBasicMaterial({
    color: '#FACC15',
    transparent: true,
    opacity: 0.92,
  });
  const tireMat = new THREE.MeshStandardMaterial({
    color: '#090D16',
    roughness: 0.85,
    metalness: 0.1,
  });
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowMapTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.62,
  });
  mats.push(frameMat, chromeMat, tankMat, flameOrangeMat, flameGoldMat, tireMat, shadowMat);

  const shadowGeo = new THREE.PlaneGeometry(2.2, 5.2);
  geos.push(shadowGeo);
  const shadowDisc = new THREE.Mesh(shadowGeo, shadowMat);
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.03;
  root.add(shadowDisc);

  // Main Chopper Frame, Engine Block, Fuel Tank, Saddle Seat & Skull Headlight
  const spineGeo = new THREE.BoxGeometry(0.42, 0.34, 2.35);
  const engineGeo = new THREE.BoxGeometry(0.54, 0.56, 0.72);
  const tankGeo = new THREE.BoxGeometry(0.56, 0.32, 0.95);
  const seatGeo = new THREE.BoxGeometry(0.48, 0.16, 0.78);
  const fenderGeo = new THREE.BoxGeometry(0.36, 0.12, 0.86);
  const exhaustGeo = new THREE.CylinderGeometry(0.075, 0.085, 1.55, 10);
  const flameConeGeo = new THREE.ConeGeometry(0.14, 0.85, 8);
  const spikeGeo = new THREE.ConeGeometry(0.085, 0.34, 6);
  geos.push(spineGeo, engineGeo, tankGeo, seatGeo, fenderGeo, exhaustGeo, flameConeGeo, spikeGeo);

  const spine = new THREE.Mesh(spineGeo, frameMat);
  spine.position.set(0, 0.58, 0.05);
  spine.castShadow = true;

  const engine = new THREE.Mesh(engineGeo, chromeMat);
  engine.position.set(0, 0.62, -0.1);
  engine.castShadow = true;

  const tank = new THREE.Mesh(tankGeo, tankMat);
  tank.position.set(0, 0.95, -0.35);
  tank.rotation.x = -0.12;
  tank.castShadow = true;

  const tankEmber = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.08, 0.72), flameOrangeMat);
  tankEmber.position.set(0, 0.96, -0.35);
  geos.push(tankEmber.geometry as THREE.BufferGeometry);

  const seat = new THREE.Mesh(seatGeo, frameMat);
  seat.position.set(0, 0.82, 0.35);
  seat.castShadow = true;

  const rearFender = new THREE.Mesh(fenderGeo, frameMat);
  rearFender.position.set(0, 0.82, 1.15);
  rearFender.rotation.x = 0.25;

  bodyTilt.add(spine, engine, tank, tankEmber, seat, rearFender);

  // Twin Side Hellfire Exhausts + Continuous Blazing Exhaust Cones
  const exhaustFlames: THREE.Mesh[] = [];
  for (const side of [-0.34, 0.34] as const) {
    const pipe = new THREE.Mesh(exhaustGeo, chromeMat);
    pipe.rotation.x = Math.PI / 2 - 0.08;
    pipe.position.set(side, 0.45, 0.75);
    const fl = new THREE.Mesh(flameConeGeo, flameGoldMat);
    fl.rotation.x = Math.PI / 2;
    fl.position.set(side, 0.51, 1.88);
    bodyTilt.add(pipe, fl);
    exhaustFlames.push(fl);
  }

  // Front Steering Fork + Ape-Hanger Handlebars + Flaming Skull Shield
  const frontSteerPivot = new THREE.Group();
  frontSteerPivot.position.set(0, 0.52, -1.55);
  bodyTilt.add(frontSteerPivot);

  const forkTubeGeo = new THREE.CylinderGeometry(0.055, 0.055, 1.25, 10);
  const barGeo = new THREE.CylinderGeometry(0.035, 0.035, 1.05, 8);
  const skullShieldGeo = new THREE.OctahedronGeometry(0.28, 0);
  geos.push(forkTubeGeo, barGeo, skullShieldGeo);

  for (const side of [-0.18, 0.18] as const) {
    const fork = new THREE.Mesh(forkTubeGeo, chromeMat);
    fork.position.set(side, 0.48, 0.26);
    fork.rotation.x = -0.45;
    frontSteerPivot.add(fork);
  }

  const handlebar = new THREE.Mesh(barGeo, chromeMat);
  handlebar.rotation.z = Math.PI / 2;
  handlebar.position.set(0, 0.92, 0.62);
  const skullHeadlight = new THREE.Mesh(skullShieldGeo, flameOrangeMat);
  skullHeadlight.position.set(0, 0.58, -0.05);
  frontSteerPivot.add(handlebar, skullHeadlight);

  // Flaming Wheels (Front & Rear Torus Tires + Glowing Rims + Rotating Flame Spikes)
  const tireGeo = new THREE.TorusGeometry(0.42, 0.13, 12, 24);
  const rimGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.18, 16);
  geos.push(tireGeo, rimGeo);

  const wheelSpinGroups: THREE.Group[] = [];
  const wheelFlameSpikes: THREE.Mesh[] = [];

  const makeFlameWheel = (zPos: number, parent: THREE.Object3D) => {
    const spinPivot = new THREE.Group();
    spinPivot.position.set(0, 0, zPos);
    const tire = new THREE.Mesh(tireGeo, tireMat);
    tire.rotation.y = Math.PI / 2;
    tire.castShadow = true;
    const rim = new THREE.Mesh(rimGeo, flameOrangeMat);
    rim.rotation.z = Math.PI / 2;
    spinPivot.add(tire, rim);

    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const spike = new THREE.Mesh(spikeGeo, i % 2 === 0 ? flameOrangeMat : flameGoldMat);
      spike.position.set(0, Math.cos(ang) * 0.55, Math.sin(ang) * 0.55);
      spike.rotation.x = ang;
      spinPivot.add(spike);
      wheelFlameSpikes.push(spike);
    }

    parent.add(spinPivot);
    wheelSpinGroups.push(spinPivot);
  };

  makeFlameWheel(0, frontSteerPivot);
  const rearWheelHolder = new THREE.Group();
  rearWheelHolder.position.set(0, 0.52, 1.32);
  bodyTilt.add(rearWheelHolder);
  makeFlameWheel(0, rearWheelHolder);

  let animClock = 0;
  const animate = (speed: number, steerAngle: number, turbo: boolean, dt: number) => {
    animClock += dt;
    const spinDelta = (speed * dt) / 0.48;
    for (let i = 0; i < wheelSpinGroups.length; i++) {
      wheelSpinGroups[i].rotation.x -= spinDelta;
    }
    frontSteerPivot.rotation.y = THREE.MathUtils.lerp(
      frontSteerPivot.rotation.y,
      steerAngle,
      Math.min(1, dt * 12)
    );
    const targetPitch = THREE.MathUtils.clamp(-speed * 0.0018, -0.06, 0.06);
    bodyTilt.rotation.x = THREE.MathUtils.lerp(bodyTilt.rotation.x, targetPitch, Math.min(1, dt * 8));
    bodyTilt.rotation.z = THREE.MathUtils.lerp(bodyTilt.rotation.z, steerAngle * 0.42, Math.min(1, dt * 9));

    const moving = Math.abs(speed) > 1.5;
    for (let i = 0; i < exhaustFlames.length; i++) {
      const fl = exhaustFlames[i];
      const baseScale = turbo && moving ? 1.7 : moving ? 1.15 : 0.65;
      fl.scale.set(1, baseScale + Math.sin(animClock * 28 + i) * 0.35, 1);
    }
    for (let i = 0; i < wheelFlameSpikes.length; i++) {
      wheelFlameSpikes[i].scale.setScalar(0.85 + Math.sin(animClock * 22 + i * 1.2) * 0.25);
    }
  };

  return {
    root,
    animate,
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}

export interface BossRig3D {
  root: THREE.Group;
  legs: THREE.Group[];
  headGroup: THREE.Group;
  auraRing: THREE.Mesh;
  animate: (time: number, dt: number, telegraphing: boolean, defeated: boolean) => void;
}

export function buildBoss3D(boss: BossDef, shadowMapTex: THREE.CanvasTexture): BossRig3D {
  const root = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    color: boss.primaryColor,
    metalness: boss.modelKind === 'mecha_titan' ? 0.88 : 0.28,
    roughness: boss.modelKind === 'mecha_titan' ? 0.22 : 0.62,
  });
  const secondaryMat = new THREE.MeshStandardMaterial({
    color: '#0F172A',
    metalness: 0.45,
    roughness: 0.45,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: boss.accentColor,
    emissive: boss.emissiveColor,
    emissiveIntensity: 0.95,
    metalness: 0.5,
    roughness: 0.2,
  });

  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(5.8 * boss.scale, 5.8 * boss.scale),
    new THREE.MeshBasicMaterial({
      map: shadowMapTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.62,
    })
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.03;
  root.add(contactShadow);

  const legs: THREE.Group[] = [];
  const headGroup = new THREE.Group();
  const wings: THREE.Mesh[] = [];
  let tailGroup: THREE.Group | null = null;
  const kind = boss.modelKind;

  if (kind === 'godzilla') {
    // Upright Kaiju Body + Tail + Glowing Atomic Dorsal Spines + Reptilian Jaw
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.45, 2.7, 14), bodyMat);
    torso.position.set(0, 2.1, 0);
    torso.castShadow = true;
    root.add(torso);

    const belly = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.1, 0.7), glowMat);
    belly.position.set(0, 2.0, -0.78);
    root.add(belly);

    // Glowing nuclear dorsal plates running along back
    for (let s = 0; s < 6; s++) {
      const fin = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.9 - s * 0.08, 6), glowMat);
      fin.rotation.x = 0.65;
      fin.position.set(0, 3.2 - s * 0.35, 0.95 + s * 0.22);
      root.add(fin);
    }

    tailGroup = new THREE.Group();
    tailGroup.position.set(0, 1.1, 1.15);
    for (let t = 0; t < 4; t++) {
      const seg = new THREE.Mesh(new THREE.ConeGeometry(0.65 - t * 0.13, 1.1, 10), bodyMat);
      seg.rotation.x = Math.PI * 0.45;
      seg.position.set(0, -0.15 * t, t * 0.85);
      tailGroup.add(seg);
    }
    root.add(tailGroup);

    headGroup.position.set(0, 3.65, -0.65);
    const skull = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.85, 1.35), bodyMat);
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.45, 0.95), bodyMat);
    snout.position.set(0, -0.18, -0.82);
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), glowMat);
    eyeL.position.set(-0.42, 0.18, -0.58);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.42;
    headGroup.add(skull, snout, eyeL, eyeR);
    root.add(headGroup);

    for (const side of [-1, 1] as const) {
      const leg = new THREE.Group();
      leg.position.set(side * 0.82, 1.25, 0);
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.56, 1.3, 10), bodyMat);
      pillar.position.y = -0.62;
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.95, 0.35), bodyMat);
      arm.position.set(side * 0.5, 1.45, -0.45);
      arm.rotation.x = -0.65;
      leg.add(pillar, arm);
      root.add(leg);
      legs.push(leg);
    }
  } else if (kind === 'king_kong') {
    // Massive Gorilla Upper Body + Broad Silverback Shoulders + Long Pound Fists
    const chest = new THREE.Mesh(new THREE.BoxGeometry(2.35, 1.85, 1.45), bodyMat);
    chest.position.set(0, 2.25, 0);
    chest.castShadow = true;
    root.add(chest);

    const chestArmor = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.95, 1.52), secondaryMat);
    chestArmor.position.set(0, 2.45, -0.04);
    root.add(chestArmor);

    headGroup.position.set(0, 3.45, -0.42);
    const skull = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.95, 1.0), bodyMat);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.25, 0.42), secondaryMat);
    brow.position.set(0, 0.22, -0.45);
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), glowMat);
    eyeL.position.set(-0.28, 0.1, -0.52);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.28;
    headGroup.add(skull, brow, eyeL, eyeR);
    root.add(headGroup);

    for (const side of [-1, 1] as const) {
      const armGroup = new THREE.Group();
      armGroup.position.set(side * 1.45, 2.65, -0.15);
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.42, 2.1, 10), bodyMat);
      arm.position.y = -1.0;
      const fist = new THREE.Mesh(new THREE.SphereGeometry(0.46, 10, 10), secondaryMat);
      fist.position.set(0, -2.05, -0.15);
      armGroup.add(arm, fist);
      root.add(armGroup);
      legs.push(armGroup);

      const hindLeg = new THREE.Group();
      hindLeg.position.set(side * 0.72, 1.35, 0.1);
      const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.36, 1.35, 10), bodyMat);
      thigh.position.y = -0.68;
      hindLeg.add(thigh);
      root.add(hindLeg);
      legs.push(hindLeg);
    }
  } else if (kind === 'dinosaur') {
    // T-Rex Dinosaur: Horizontal Predator Torso + Huge Fanged Head + Tiny Claws + Long Tail
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.35, 2.45), bodyMat);
    body.position.set(0, 2.05, 0.25);
    body.rotation.x = 0.22;
    body.castShadow = true;
    root.add(body);

    tailGroup = new THREE.Group();
    tailGroup.position.set(0, 2.15, 1.45);
    for (let t = 0; t < 3; t++) {
      const seg = new THREE.Mesh(new THREE.ConeGeometry(0.56 - t * 0.15, 1.35, 8), bodyMat);
      seg.rotation.x = Math.PI * 0.5;
      seg.position.set(0, 0.12 * t, t * 1.15);
      tailGroup.add(seg);
    }
    root.add(tailGroup);

    headGroup.position.set(0, 2.85, -1.25);
    const upperJaw = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.65, 1.45), bodyMat);
    const lowerJaw = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.28, 1.25), bodyMat);
    lowerJaw.position.set(0, -0.45, -0.1);
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.65, 6), glowMat);
    horn.position.set(0, 0.55, -0.15);
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), glowMat);
    eyeL.position.set(-0.46, 0.15, -0.35);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.46;
    headGroup.add(upperJaw, lowerJaw, horn, eyeL, eyeR);
    root.add(headGroup);

    for (const side of [-1, 1] as const) {
      const leg = new THREE.Group();
      leg.position.set(side * 0.72, 1.55, 0.15);
      const femur = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.28, 1.55, 10), bodyMat);
      femur.position.y = -0.75;
      const tinyArm = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.55, 0.22), glowMat);
      tinyArm.position.set(side * 0.15, 0.15, -1.05);
      leg.add(femur, tinyArm);
      root.add(leg);
      legs.push(leg);
    }
  } else if (kind === 'frost_wyrm') {
    // Winged Ice Dragon Boss
    const hull = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 1.05, 2.8, 12), bodyMat);
    hull.rotation.x = Math.PI * 0.42;
    hull.position.set(0, 2.3, 0.2);
    root.add(hull);

    headGroup.position.set(0, 3.05, -1.35);
    const snout = new THREE.Mesh(new THREE.ConeGeometry(0.62, 1.55, 8), bodyMat);
    snout.rotation.x = -Math.PI * 0.5;
    const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), glowMat);
    crest.position.set(0, 0.48, 0.25);
    headGroup.add(snout, crest);
    root.add(headGroup);

    for (const side of [-1, 1] as const) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.12, 1.35), glowMat);
      wing.position.set(side * 1.85, 2.7, 0.2);
      wing.rotation.z = side * 0.28;
      root.add(wing);
      wings.push(wing);

      const leg = new THREE.Group();
      leg.position.set(side * 0.75, 1.45, 0);
      const talon = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.2, 1.45, 8), bodyMat);
      talon.position.y = -0.7;
      leg.add(talon);
      root.add(leg);
      legs.push(leg);
    }
  } else if (kind === 'mecha_titan' || kind === 'venom_titan') {
    // Towering Armored Mecha / Symbiote Titan
    const torso = new THREE.Mesh(new THREE.BoxGeometry(2.05, 2.0, 1.35), bodyMat);
    torso.position.set(0, 2.4, 0);
    torso.castShadow = true;
    root.add(torso);

    const reactor = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), glowMat);
    reactor.position.set(0, 2.55, -0.72);
    root.add(reactor);

    headGroup.position.set(0, 3.65, -0.2);
    const helm = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.78, 0.92), bodyMat);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.22, 0.2), glowMat);
    visor.position.set(0, 0.08, -0.45);
    headGroup.add(helm, visor);
    root.add(headGroup);

    for (const side of [-1, 1] as const) {
      const pod = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.65, 0.85), glowMat);
      pod.position.set(side * 1.35, 3.25, 0);
      root.add(pod);

      const arm = new THREE.Group();
      arm.position.set(side * 1.35, 2.6, 0);
      const limb = new THREE.Mesh(new THREE.BoxGeometry(0.48, 1.85, 0.48), bodyMat);
      limb.position.y = -0.9;
      arm.add(limb);
      root.add(arm);
      legs.push(arm);

      const leg = new THREE.Group();
      leg.position.set(side * 0.68, 1.4, 0);
      const piston = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.42, 1.4, 10), secondaryMat);
      piston.position.y = -0.7;
      leg.add(piston);
      root.add(leg);
      legs.push(leg);
    }
  } else if (kind === 'magma_colossus') {
    const chest = new THREE.Mesh(new THREE.DodecahedronGeometry(1.55, 0), bodyMat);
    chest.position.set(0, 2.55, 0);
    chest.castShadow = true;
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.75, 0), glowMat);
    core.position.set(0, 2.55, -0.85);
    root.add(chest, core);

    headGroup.position.set(0, 4.05, -0.2);
    const helm = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.78, 0.9), bodyMat);
    const crown = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.85, 6), glowMat);
    crown.position.y = 0.68;
    headGroup.add(helm, crown);
    root.add(headGroup);

    for (const side of [-1, 1] as const) {
      const boulder = new THREE.Mesh(new THREE.DodecahedronGeometry(0.65, 0), glowMat);
      boulder.position.set(side * 1.65, 3.2, 0);
      root.add(boulder);
      const leg = new THREE.Group();
      leg.position.set(side * 0.78, 1.45, 0);
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 1.45, 8), secondaryMat);
      pillar.position.y = -0.7;
      leg.add(pillar);
      root.add(leg);
      legs.push(leg);
    }
  } else if (kind === 'kraken_leviathan') {
    const mantle = new THREE.Mesh(new THREE.ConeGeometry(1.45, 2.9, 12), bodyMat);
    mantle.position.set(0, 3.25, 0.15);
    mantle.castShadow = true;
    root.add(mantle);

    headGroup.position.set(0, 2.15, -0.55);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(1.05, 14, 12), bodyMat);
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), glowMat);
    eyeL.position.set(-0.55, 0.12, -0.82);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.55;
    headGroup.add(bulb, eyeL, eyeR);
    root.add(headGroup);

    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const tent = new THREE.Group();
      tent.position.set(Math.cos(ang) * 1.15, 1.35, Math.sin(ang) * 1.15);
      const seg = new THREE.Mesh(new THREE.ConeGeometry(0.26, 2.0, 8), glowMat);
      seg.rotation.x = Math.PI * 0.85;
      seg.position.y = -0.65;
      tent.add(seg);
      root.add(tent);
      legs.push(tent);
    }
  } else if (kind === 'cyber_hydra') {
    const coreBody = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.75, 2.3), bodyMat);
    coreBody.position.set(0, 2.15, 0.15);
    coreBody.castShadow = true;
    const reactor = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.14, 8, 20), glowMat);
    reactor.position.set(0, 2.2, -1.05);
    root.add(coreBody, reactor);

    headGroup.position.set(0, 3.35, -0.85);
    for (const hOff of [-0.95, 0, 0.95]) {
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 1.1, 8), secondaryMat);
      neck.position.set(hOff, -0.2, 0.25);
      const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.45, 0.95), bodyMat);
      jaw.position.set(hOff, 0.28, -0.2);
      const crest = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.14, 0.2), glowMat);
      crest.position.set(hOff, 0.42, -0.62);
      headGroup.add(neck, jaw, crest);
    }
    root.add(headGroup);

    for (const side of [-1, 1] as const) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.14, 1.25), glowMat);
      wing.position.set(side * 1.85, 2.85, 0.2);
      wing.rotation.z = side * 0.32;
      root.add(wing);
      wings.push(wing);
      const leg = new THREE.Group();
      leg.position.set(side * 0.8, 1.35, 0);
      const boot = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.35, 0.72), secondaryMat);
      boot.position.y = -0.68;
      leg.add(boot);
      root.add(leg);
      legs.push(leg);
    }
  } else {
    // Omega Spider Emperor
    const thorax = new THREE.Mesh(new THREE.SphereGeometry(0.95, 16, 12), bodyMat);
    thorax.position.set(0, 1.5, 0);
    thorax.scale.set(1.1, 0.85, 1.25);
    thorax.castShadow = true;
    root.add(thorax);

    const abdomen = new THREE.Mesh(new THREE.SphereGeometry(1.35, 16, 12), bodyMat);
    abdomen.position.set(0, 1.95, 1.75);
    abdomen.scale.set(1.05, 0.92, 1.35);
    abdomen.castShadow = true;
    root.add(abdomen);

    const crown = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), glowMat);
    crown.position.set(0, 2.75, 1.65);
    root.add(crown);

    headGroup.position.set(0, 1.6, -1.2);
    const skull = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.85, 0.9), bodyMat);
    headGroup.add(skull);
    for (let i = 0; i < 4; i++) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), glowMat);
      eye.position.set(-0.33 + i * 0.22, 0.14 + (i === 1 || i === 2 ? 0.08 : 0), -0.46);
      headGroup.add(eye);
    }
    const fangL = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.65, 8), glowMat);
    fangL.rotation.x = Math.PI * 0.85;
    fangL.position.set(-0.32, -0.35, -0.45);
    const fangR = fangL.clone();
    fangR.position.x = 0.32;
    headGroup.add(fangL, fangR);
    root.add(headGroup);

    for (let i = 0; i < 8; i++) {
      const side = i < 4 ? -1 : 1;
      const row = i % 4;
      const legGroup = new THREE.Group();
      legGroup.position.set(side * 0.85, 1.45, -0.5 + row * 0.68);
      const femur = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 1.65, 8), bodyMat);
      femur.rotation.z = side * -0.95;
      femur.position.set(side * 0.72, 0.38, 0);
      const tibia = new THREE.Mesh(new THREE.ConeGeometry(0.12, 2.0, 8), glowMat);
      tibia.rotation.z = side * Math.PI;
      tibia.position.set(side * 1.45, -0.45, 0);
      legGroup.add(femur, tibia);
      root.add(legGroup);
      legs.push(legGroup);
    }
  }

  const auraRing = new THREE.Mesh(
    new THREE.RingGeometry(2.3, 2.65, 36),
    new THREE.MeshBasicMaterial({
      color: boss.emissiveColor,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    })
  );
  auraRing.rotation.x = -Math.PI / 2;
  auraRing.position.y = 0.05;
  root.add(auraRing);

  root.scale.setScalar(boss.scale * 0.72);

  const headBaseY = headGroup.position.y;

  const animate = (time: number, dt: number, telegraphing: boolean, defeated: boolean) => {
    if (defeated) {
      root.position.y = Math.max(-1.2, root.position.y - dt * 2.5);
      root.rotation.x += dt * 1.5;
      return;
    }
    headGroup.position.y = headBaseY + Math.sin(time * (telegraphing ? 14 : 4)) * (telegraphing ? 0.2 : 0.08);
    auraRing.rotation.z += dt * (telegraphing ? 4.5 : 1.1);
    glowMat.emissiveIntensity = telegraphing ? 1.8 + Math.sin(time * 24) * 0.6 : 0.95;
    if (tailGroup) {
      tailGroup.rotation.y = Math.sin(time * 3.5) * 0.25;
    }
    for (let i = 0; i < wings.length; i++) {
      const side = i === 0 ? -1 : 1;
      wings[i].rotation.z = side * (0.28 + Math.sin(time * 6) * 0.24);
    }
    for (let i = 0; i < legs.length; i++) {
      if (kind === 'spider_king') {
        const side = i < 4 ? -1 : 1;
        legs[i].rotation.y = Math.sin(time * 6.5 + i * 0.9) * 0.22;
        legs[i].rotation.z = telegraphing ? side * -0.25 : Math.cos(time * 6.5 + i) * 0.1;
      } else {
        legs[i].rotation.x = Math.sin(time * 5.2 + i * 1.5) * (telegraphing ? 0.55 : 0.28);
      }
    }
  };

  return { root, legs, headGroup, auraRing, animate };
}

export function getSeasonPalette(season: SeasonTheme) {
  switch (season) {
    case 'WINTER':
      return {
        skyColor: 0x091426,
        fogColor: 0x102038,
        groundColor: '#8EA2BA',
        foliageColor: '#94B8D7',
        sunColor: 0xcbd5e1,
        sunIntensity: 1.0,
        hemiSky: 0x64748b,
        hemiGround: 0x111827,
      };
    case 'NEW_YEAR':
      return {
        skyColor: 0x070b1a,
        fogColor: 0x0f172a,
        groundColor: '#7D92AC',
        foliageColor: '#059669',
        sunColor: 0xfcd34d,
        sunIntensity: 1.02,
        hemiSky: 0x6366f1,
        hemiGround: 0x111827,
      };
    case 'SPRING':
      return {
        skyColor: 0x0369a1,
        fogColor: 0x0ea5e9,
        groundColor: '#4D7C0F',
        foliageColor: '#DB2777',
        sunColor: 0xfef3c7,
        sunIntensity: 1.12,
        hemiSky: 0x7dd3fc,
        hemiGround: 0x1a2e05,
      };
    case 'SUMMER':
      return {
        skyColor: 0x075985,
        fogColor: 0x0284c7,
        groundColor: '#A16207',
        foliageColor: '#15803D',
        sunColor: 0xfde68a,
        sunIntensity: 1.18,
        hemiSky: 0x38bdf8,
        hemiGround: 0x451a03,
      };
    case 'AUTUMN':
      return {
        skyColor: 0x381504,
        fogColor: 0x5c210b,
        groundColor: '#7C2D12',
        foliageColor: '#EA580C',
        sunColor: 0xfdba74,
        sunIntensity: 1.05,
        hemiSky: 0xfb923c,
        hemiGround: 0x270e04,
      };
  }
}

export interface EnemyRig3D {
  group: THREE.Group;
  animate: (time: number, dt: number, alert: boolean) => void;
}

export function buildEnemy3D(kind: EnemyKind, shadowMapTex: THREE.CanvasTexture): EnemyRig3D {
  const group = new THREE.Group();
  const darkMetal = new THREE.MeshStandardMaterial({ color: '#1E293B', metalness: 0.72, roughness: 0.28 });
  const accentColors: Record<EnemyKind, string> = {
    small_robot: '#38BDF8',
    security_drone: '#FB7185',
    spider_hunter: '#F59E0B',
    mechanical_guard: '#F97316',
    flying_enemy: '#34D399',
    shadow_creature: '#C084FC',
  };
  const glowMat = new THREE.MeshStandardMaterial({
    color: accentColors[kind],
    emissive: accentColors[kind],
    emissiveIntensity: 1.15,
    metalness: 0.4,
    roughness: 0.2,
  });

  const shadowDisc = new THREE.Mesh(
    new THREE.PlaneGeometry(1.9, 1.9),
    new THREE.MeshBasicMaterial({ map: shadowMapTex, transparent: true, depthWrite: false, opacity: 0.5 })
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.03;
  group.add(shadowDisc);

  const spinners: THREE.Object3D[] = [];
  const limbs: THREE.Object3D[] = [];

  if (kind === 'small_robot') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.9), darkMetal);
    body.position.y = 0.85;
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.22, 0.14), glowMat);
    eye.position.set(0, 0.95, -0.46);
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.85, 10), darkMetal);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.y = 0.32;
    group.add(body, eye, wheel);
  } else if (kind === 'security_drone' || kind === 'flying_enemy') {
    const hull = new THREE.Mesh(new THREE.SphereGeometry(kind === 'flying_enemy' ? 0.65 : 0.75, 12, 10), darkMetal);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), glowMat);
    eye.position.z = -0.64;
    const wingL = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.1, 0.36), glowMat);
    wingL.position.set(-0.95, 0.2, 0);
    const wingR = wingL.clone();
    wingR.position.x = 0.95;
    group.add(hull, eye, wingL, wingR);
    spinners.push(wingL, wingR);
  } else if (kind === 'spider_hunter') {
    const thorax = new THREE.Mesh(new THREE.SphereGeometry(0.65, 12, 10), darkMetal);
    thorax.position.y = 0.95;
    const eye = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), glowMat);
    eye.position.set(0, 1.0, -0.62);
    group.add(thorax, eye);
    for (let i = 0; i < 4; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const zOff = i < 2 ? -0.35 : 0.35;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.06, 1.15, 6), glowMat);
      leg.position.set(side * 0.75, 0.6, zOff);
      leg.rotation.z = side * 0.55;
      group.add(leg);
      limbs.push(leg);
    }
  } else if (kind === 'mechanical_guard') {
    const torso = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.5, 0.95), darkMetal);
    torso.position.y = 1.45;
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.25, 0.15), glowMat);
    visor.position.set(0, 1.85, -0.48);
    const shieldArm = new THREE.Mesh(new THREE.BoxGeometry(0.35, 1.1, 0.8), glowMat);
    shieldArm.position.set(-0.85, 1.35, -0.15);
    group.add(torso, visor, shieldArm);
    limbs.push(shieldArm);
  } else {
    // shadow_creature
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.85, 0), darkMetal);
    core.position.y = 1.25;
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.08, 8, 20), glowMat);
    halo.position.y = 1.25;
    group.add(core, halo);
    spinners.push(halo, core);
  }

  const animate = (time: number, dt: number, alert: boolean) => {
    glowMat.emissiveIntensity = alert ? 1.85 : 1.05;
    for (let i = 0; i < spinners.length; i++) {
      spinners[i].rotation.y += dt * (alert ? 5.2 : 2.2);
    }
    for (let i = 0; i < limbs.length; i++) {
      limbs[i].rotation.x = Math.sin(time * (alert ? 9 : 4.5) + i) * 0.28;
    }
  };

  return { group, animate };
}

export interface PortalRig3D {
  group: THREE.Group;
  animate: (time: number, dt: number, warping: boolean) => void;
  dispose: () => void;
}

export function buildPortal3D(portalColor: string, glowColor: string): PortalRig3D {
  const group = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];

  const frameMat = new THREE.MeshStandardMaterial({
    color: '#1E293B',
    metalness: 0.85,
    roughness: 0.2,
  });
  const ringMat1 = new THREE.MeshStandardMaterial({
    color: portalColor,
    emissive: portalColor,
    emissiveIntensity: 1.5,
    metalness: 0.5,
    roughness: 0.15,
  });
  const ringMat2 = new THREE.MeshStandardMaterial({
    color: glowColor,
    emissive: glowColor,
    emissiveIntensity: 1.8,
    metalness: 0.3,
    roughness: 0.15,
  });
  const vortexMat = new THREE.MeshBasicMaterial({
    color: portalColor,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
  });
  mats.push(frameMat, ringMat1, ringMat2, vortexMat);

  // Outer Stone/Tech Gate Torus
  const outerGeo = new THREE.TorusGeometry(3.6, 0.38, 12, 36);
  const outerMesh = new THREE.Mesh(outerGeo, frameMat);
  outerMesh.position.y = 3.8;
  group.add(outerMesh);
  geos.push(outerGeo);

  // Counter-Rotating Energy Rings
  const innerGeo1 = new THREE.TorusGeometry(3.15, 0.14, 10, 32);
  const innerRing1 = new THREE.Mesh(innerGeo1, ringMat1);
  innerRing1.position.y = 3.8;
  group.add(innerRing1);
  geos.push(innerGeo1);

  const innerGeo2 = new THREE.TorusGeometry(2.55, 0.11, 10, 28);
  const innerRing2 = new THREE.Mesh(innerGeo2, ringMat2);
  innerRing2.position.y = 3.8;
  group.add(innerRing2);
  geos.push(innerGeo2);

  // Swirling Energy Core Disc
  const discGeo = new THREE.CircleGeometry(2.85, 32);
  const disc = new THREE.Mesh(discGeo, vortexMat);
  disc.position.y = 3.8;
  group.add(disc);
  geos.push(discGeo);

  // Orbiting Portal Particle Ring
  const pCount = 48;
  const pArr = new Float32Array(pCount * 3);
  for (let i = 0; i < pCount; i++) {
    const ang = (i / pCount) * Math.PI * 2;
    const rad = 2.6 + (i % 3) * 0.45;
    pArr[i * 3] = Math.cos(ang) * rad;
    pArr[i * 3 + 1] = Math.sin(ang) * rad;
    pArr[i * 3 + 2] = ((i % 5) - 2) * 0.25;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pArr, 3));
  const pMat = new THREE.PointsMaterial({
    color: glowColor,
    size: 0.38,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
  });
  const particleRing = new THREE.Points(pGeo, pMat);
  particleRing.position.y = 3.8;
  group.add(particleRing);
  geos.push(pGeo);
  mats.push(pMat);

  // Base Pedestal & Light Emission
  const pedGeo = new THREE.CylinderGeometry(4.4, 4.9, 0.55, 24);
  const ped = new THREE.Mesh(pedGeo, frameMat);
  ped.position.y = 0.28;
  group.add(ped);
  geos.push(pedGeo);

  const pLight = new THREE.PointLight(portalColor, 4.5, 26);
  pLight.position.set(0, 3.8, 1.5);
  group.add(pLight);

  const animate = (time: number, dt: number, warping: boolean) => {
    const mult = warping ? 4.5 : 1.0;
    innerRing1.rotation.z += dt * 1.6 * mult;
    innerRing1.rotation.x = Math.sin(time * 1.4) * 0.22;
    innerRing2.rotation.z -= dt * 2.2 * mult;
    innerRing2.rotation.y = Math.cos(time * 1.7) * 0.28;
    particleRing.rotation.z += dt * 1.1 * mult;
    vortexMat.opacity = 0.6 + Math.sin(time * 5.0) * 0.16;
    pLight.intensity = warping ? 9.0 : 4.2 + Math.sin(time * 4.0) * 0.8;
  };

  return {
    group,
    animate,
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}

