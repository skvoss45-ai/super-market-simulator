import * as THREE from 'three';

export interface ProceduralTextureSet {
  grass: THREE.CanvasTexture;
  grassBump: THREE.CanvasTexture;
  grassNormal: THREE.CanvasTexture;
  dirt: THREE.CanvasTexture;
  stone: THREE.CanvasTexture;
  stoneBump: THREE.CanvasTexture;
  stoneNormal: THREE.CanvasTexture;
  wood: THREE.CanvasTexture;
  woodBump: THREE.CanvasTexture;
  woodNormal: THREE.CanvasTexture;
  bamboo: THREE.CanvasTexture;
  sand: THREE.CanvasTexture;
  snow: THREE.CanvasTexture;
  water: THREE.CanvasTexture;
  roofTile: THREE.CanvasTexture;
  shojiWall: THREE.CanvasTexture;
  bark: THREE.CanvasTexture;
  barkNormal: THREE.CanvasTexture;
  foliage: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  footprint: THREE.CanvasTexture;
  smoke: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(size = 256): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function seededRand(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function setupTex(canvas: HTMLCanvasElement, repeatX: number, repeatY: number, isColor: boolean, maxAniso: number): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = Math.min(8, maxAniso || 4);
  tex.needsUpdate = true;
  return tex;
}

/** Convert a grayscale height canvas into a true tangent-space RGB Normal Map via Sobel filter. */
function heightToNormalCanvas(src: HTMLCanvasElement, strength = 2.2): HTMLCanvasElement {
  const w = src.width;
  const h = src.height;
  const sCtx = src.getContext('2d')!;
  const srcData = sCtx.getImageData(0, 0, w, h).data;
  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const oCtx = out.getContext('2d')!;
  const img = oCtx.createImageData(w, h);
  const dst = img.data;

  const sample = (x: number, y: number) => {
    const cx = ((x % w) + w) % w;
    const cy = ((y % h) + h) % h;
    return srcData[(cy * w + cx) * 4] / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);

      const dx = (tr + 2 * r + br) - (tl + 2 * l + bl);
      const dy = (bl + 2 * b + br) - (tl + 2 * t + tr);
      const nx = -dx * strength;
      const ny = -dy * strength;
      const nz = 1.0;
      const invLen = 1 / Math.hypot(nx, ny, nz);

      const i = (y * w + x) * 4;
      dst[i] = Math.round((nx * invLen * 0.5 + 0.5) * 255);
      dst[i + 1] = Math.round((ny * invLen * 0.5 + 0.5) * 255);
      dst[i + 2] = Math.round((nz * invLen * 0.5 + 0.5) * 255);
      dst[i + 3] = 255;
    }
  }
  oCtx.putImageData(img, 0, 0);
  return out;
}

export function createProceduralTextures(maxAniso: number): ProceduralTextureSet {
  const all: THREE.Texture[] = [];
  const reg = (t: THREE.CanvasTexture) => {
    all.push(t);
    return t;
  };

  // 1. Grass (vibrant stylized low-poly painterly blades)
  const [gC, gCtx] = makeCanvas(256);
  const gR = seededRand(101);
  gCtx.fillStyle = '#5fa343';
  gCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 420; i++) {
    const x = gR() * 256;
    const y = gR() * 256;
    const w = 6 + gR() * 18;
    const h = 6 + gR() * 18;
    gCtx.fillStyle = gR() > 0.5 ? 'rgba(128,196,74,0.34)' : 'rgba(62,118,40,0.28)';
    gCtx.beginPath();
    gCtx.moveTo(x, y);
    gCtx.lineTo(x + w, y + h * 0.4);
    gCtx.lineTo(x + w * 0.3, y + h);
    gCtx.closePath();
    gCtx.fill();
  }
  for (let i = 0; i < 650; i++) {
    const x = gR() * 256;
    const y = gR() * 256;
    gCtx.strokeStyle = gR() > 0.4 ? 'rgba(164,220,96,0.45)' : 'rgba(42,92,30,0.4)';
    gCtx.lineWidth = 1.3;
    gCtx.beginPath();
    gCtx.moveTo(x, y + 6);
    gCtx.lineTo(x + (gR() - 0.5) * 4, y);
    gCtx.stroke();
  }

  // Grass bump
  const [gbC, gbCtx] = makeCanvas(256);
  gbCtx.fillStyle = '#808080';
  gbCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 600; i++) {
    const v = Math.floor(100 + gR() * 80);
    gbCtx.fillStyle = `rgb(${v},${v},${v})`;
    gbCtx.fillRect(gR() * 256, gR() * 256, 4 + gR() * 8, 4 + gR() * 8);
  }

  // 2. Dirt / Earth path
  const [dC, dCtx] = makeCanvas(256);
  const dR = seededRand(202);
  dCtx.fillStyle = '#9e7248';
  dCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 340; i++) {
    dCtx.fillStyle = dR() > 0.5 ? 'rgba(190,145,98,0.32)' : 'rgba(110,74,42,0.32)';
    dCtx.beginPath();
    dCtx.arc(dR() * 256, dR() * 256, 3 + dR() * 14, 0, Math.PI * 2);
    dCtx.fill();
  }
  for (let i = 0; i < 180; i++) {
    dCtx.fillStyle = dR() > 0.5 ? 'rgba(130,124,116,0.45)' : 'rgba(84,56,32,0.45)';
    dCtx.fillRect(dR() * 256, dR() * 256, 2 + dR() * 4, 2 + dR() * 3);
  }

  // 3. Stone / Cliff rock (faceted low-poly blocks)
  const [sC, sCtx] = makeCanvas(256);
  const [sbC, sbCtx] = makeCanvas(256);
  const sR = seededRand(303);
  sCtx.fillStyle = '#707882';
  sCtx.fillRect(0, 0, 256, 256);
  sbCtx.fillStyle = '#787878';
  sbCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) {
    const offset = (y / 32) % 2 === 0 ? 0 : 20;
    for (let x = -20; x < 276; x += 40) {
      const shade = 92 + Math.floor(sR() * 52);
      const warm = Math.floor(sR() * 12);
      sCtx.fillStyle = `rgb(${shade + warm},${shade + 4},${shade + 10})`;
      sCtx.fillRect(x + offset + 2, y + 2, 36, 28);
      sCtx.strokeStyle = 'rgba(42,48,58,0.45)';
      sCtx.lineWidth = 2;
      sCtx.strokeRect(x + offset + 2, y + 2, 36, 28);

      const bv = Math.floor(90 + sR() * 120);
      sbCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      sbCtx.fillRect(x + offset + 3, y + 3, 34, 26);
    }
  }
  for (let i = 0; i < 40; i++) {
    sCtx.fillStyle = 'rgba(92,130,68,0.22)';
    sCtx.beginPath();
    sCtx.arc(sR() * 256, sR() * 256, 6 + sR() * 12, 0, Math.PI * 2);
    sCtx.fill();
  }

  // 4. Wood planks (warm Japanese cedar)
  const [wC, wCtx] = makeCanvas(256);
  const [wbC, wbCtx] = makeCanvas(256);
  const wR = seededRand(404);
  wCtx.fillStyle = '#8d5b34';
  wCtx.fillRect(0, 0, 256, 256);
  wbCtx.fillStyle = '#909090';
  wbCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) {
    const tone = Math.floor(wR() * 24) - 12;
    wCtx.fillStyle = `rgb(${144 + tone},${94 + Math.floor(tone * 0.7)},${52 + Math.floor(tone * 0.5)})`;
    wCtx.fillRect(0, y, 256, 30);
    // Grain streaks
    for (let g = 0; g < 16; g++) {
      wCtx.strokeStyle = wR() > 0.5 ? 'rgba(72,42,20,0.24)' : 'rgba(196,142,88,0.18)';
      wCtx.lineWidth = 1.2;
      const gy = y + 2 + wR() * 26;
      wCtx.beginPath();
      wCtx.moveTo(0, gy);
      wCtx.bezierCurveTo(85, gy + (wR() - 0.5) * 4, 170, gy + (wR() - 0.5) * 4, 256, gy);
      wCtx.stroke();
    }
    wCtx.fillStyle = '#4f3018';
    wCtx.fillRect(0, y + 30, 256, 2);
    wbCtx.fillStyle = '#303030';
    wbCtx.fillRect(0, y + 30, 256, 2);
  }

  // 5. Bamboo
  const [bmC, bmCtx] = makeCanvas(128);
  const bmR = seededRand(505);
  const bmGrad = bmCtx.createLinearGradient(0, 0, 128, 0);
  bmGrad.addColorStop(0, '#3b7d31');
  bmGrad.addColorStop(0.5, '#6cb848');
  bmGrad.addColorStop(1, '#316a29');
  bmCtx.fillStyle = bmGrad;
  bmCtx.fillRect(0, 0, 128, 128);
  for (let y = 24; y < 128; y += 36) {
    bmCtx.fillStyle = '#294f20';
    bmCtx.fillRect(0, y, 128, 3);
    bmCtx.fillStyle = '#9fe06e';
    bmCtx.fillRect(0, y + 3, 128, 2);
  }
  for (let i = 0; i < 60; i++) {
    bmCtx.fillStyle = 'rgba(255,255,255,0.06)';
    bmCtx.fillRect(bmR() * 128, 0, 1, 128);
  }

  // 6. Sand (warm beach ripples)
  const [saC, saCtx] = makeCanvas(256);
  const saR = seededRand(606);
  saCtx.fillStyle = '#e5c888';
  saCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 16) {
    saCtx.strokeStyle = 'rgba(196,158,92,0.3)';
    saCtx.lineWidth = 4;
    saCtx.beginPath();
    for (let x = 0; x <= 256; x += 16) {
      const py = y + Math.sin((x / 256) * Math.PI * 2) * 3;
      if (x === 0) saCtx.moveTo(x, py);
      else saCtx.lineTo(x, py);
    }
    saCtx.stroke();
  }
  for (let i = 0; i < 700; i++) {
    saCtx.fillStyle = saR() > 0.5 ? 'rgba(255,248,220,0.45)' : 'rgba(176,138,76,0.35)';
    saCtx.fillRect(saR() * 256, saR() * 256, 2, 2);
  }

  // 7. Snow (crisp sparkling ice drift)
  const [snC, snCtx] = makeCanvas(256);
  const snR = seededRand(707);
  snCtx.fillStyle = '#eef5fb';
  snCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 160; i++) {
    snCtx.fillStyle = snR() > 0.5 ? 'rgba(210,228,245,0.4)' : 'rgba(255,255,255,0.65)';
    snCtx.beginPath();
    snCtx.arc(snR() * 256, snR() * 256, 5 + snR() * 18, 0, Math.PI * 2);
    snCtx.fill();
  }

  // 8. Water (stylized ocean ripples & foam)
  const [waC, waCtx] = makeCanvas(256);
  const waR = seededRand(808);
  waCtx.fillStyle = '#1888d4';
  waCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 90; i++) {
    waCtx.fillStyle = waR() > 0.5 ? 'rgba(86,196,255,0.28)' : 'rgba(14,96,170,0.28)';
    waCtx.beginPath();
    waCtx.ellipse(waR() * 256, waR() * 256, 14 + waR() * 26, 4 + waR() * 8, 0, 0, Math.PI * 2);
    waCtx.fill();
  }
  for (let i = 0; i < 36; i++) {
    waCtx.strokeStyle = 'rgba(220,245,255,0.38)';
    waCtx.lineWidth = 2;
    const x = waR() * 256;
    const y = waR() * 256;
    waCtx.beginPath();
    waCtx.moveTo(x - 10, y);
    waCtx.quadraticCurveTo(x, y - 5, x + 12, y);
    waCtx.stroke();
  }

  // 9. Japanese roof tiles (indigo/slate kawara tiles)
  const [rtC, rtCtx] = makeCanvas(256);
  rtCtx.fillStyle = '#2c3d59';
  rtCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 24) {
    const off = (y / 24) % 2 === 0 ? 0 : 16;
    for (let x = -16; x < 272; x += 32) {
      const grad = rtCtx.createLinearGradient(x + off, y, x + off, y + 24);
      grad.addColorStop(0, '#445c82');
      grad.addColorStop(1, '#1e2b42');
      rtCtx.fillStyle = grad;
      rtCtx.fillRect(x + off + 1, y + 1, 30, 22);
      rtCtx.strokeStyle = 'rgba(15,23,42,0.6)';
      rtCtx.strokeRect(x + off + 1, y + 1, 30, 22);
    }
  }

  // 10. Shoji screen wall
  const [shC, shCtx] = makeCanvas(256);
  shCtx.fillStyle = '#f6eed9';
  shCtx.fillRect(0, 0, 256, 256);
  shCtx.strokeStyle = '#4e311d';
  shCtx.lineWidth = 10;
  shCtx.strokeRect(5, 5, 246, 246);
  shCtx.lineWidth = 6;
  for (let i = 64; i < 256; i += 64) {
    shCtx.beginPath();
    shCtx.moveTo(i, 0);
    shCtx.lineTo(i, 256);
    shCtx.stroke();
    shCtx.beginPath();
    shCtx.moveTo(0, i);
    shCtx.lineTo(256, i);
    shCtx.stroke();
  }

  // 11. Deep Fissured Mossy Tree Bark
  const [bkC, bkCtx] = makeCanvas(256);
  const bkR = seededRand(909);
  bkCtx.fillStyle = '#4e3523';
  bkCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 240; i++) {
    bkCtx.fillStyle = bkR() > 0.45 ? '#352214' : bkR() > 0.2 ? '#694932' : '#4a5a32';
    bkCtx.fillRect(bkR() * 256, bkR() * 256, 2 + bkR() * 6, 18 + bkR() * 48);
  }
  for (let i = 0; i < 80; i++) {
    bkCtx.strokeStyle = 'rgba(25,14,8,0.48)';
    bkCtx.lineWidth = 1.5;
    const x = bkR() * 256;
    bkCtx.beginPath();
    bkCtx.moveTo(x, bkR() * 256);
    bkCtx.lineTo(x + (bkR() - 0.5) * 10, bkR() * 256);
    bkCtx.stroke();
  }

  // 11b. Organic Leaf Cluster Foliage Texture (replaces flat plastic canopy look!)
  const [lfC, lfCtx] = makeCanvas(256);
  const lfR = seededRand(1212);
  lfCtx.fillStyle = '#2d4a26';
  lfCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 720; i++) {
    const lx = lfR() * 256;
    const ly = lfR() * 256;
    const ang = lfR() * Math.PI * 2;
    const rw = 5 + lfR() * 9;
    const rh = 2.5 + lfR() * 4.5;
    const tone = lfR();
    lfCtx.fillStyle = tone < 0.25 ? '#1f361a' : tone < 0.62 ? '#3f6e30' : tone < 0.88 ? '#5d913f' : '#85b357';
    lfCtx.save();
    lfCtx.translate(lx, ly);
    lfCtx.rotate(ang);
    lfCtx.beginPath();
    lfCtx.ellipse(0, 0, rw, rh, 0, 0, Math.PI * 2);
    lfCtx.fill();
    lfCtx.restore();
  }

  // 12. Soft radial contact shadow
  const [csC, csCtx] = makeCanvas(128);
  const csGrad = csCtx.createRadialGradient(64, 64, 6, 64, 64, 60);
  csGrad.addColorStop(0, 'rgba(0,0,0,0.52)');
  csGrad.addColorStop(0.55, 'rgba(0,0,0,0.22)');
  csGrad.addColorStop(1, 'rgba(0,0,0,0)');
  csCtx.fillStyle = csGrad;
  csCtx.fillRect(0, 0, 128, 128);
  const contactShadow = new THREE.CanvasTexture(csC);
  contactShadow.colorSpace = THREE.SRGBColorSpace;
  all.push(contactShadow);

  // 13. Soft boot footprint decal
  const [fpC, fpCtx] = makeCanvas(64);
  fpCtx.clearRect(0, 0, 64, 64);
  fpCtx.fillStyle = 'rgba(20,16,12,0.58)';
  fpCtx.beginPath();
  fpCtx.ellipse(32, 22, 13, 17, 0, 0, Math.PI * 2);
  fpCtx.fill();
  fpCtx.beginPath();
  fpCtx.ellipse(32, 48, 9, 10, 0, 0, Math.PI * 2);
  fpCtx.fill();
  const footprint = new THREE.CanvasTexture(fpC);
  footprint.colorSpace = THREE.SRGBColorSpace;
  all.push(footprint);

  // 14. Soft billowing smoke puff
  const [smC, smCtx] = makeCanvas(64);
  const smGrad = smCtx.createRadialGradient(32, 32, 2, 32, 32, 30);
  smGrad.addColorStop(0, 'rgba(235,235,235,0.68)');
  smGrad.addColorStop(0.55, 'rgba(200,205,212,0.28)');
  smGrad.addColorStop(1, 'rgba(180,185,195,0)');
  smCtx.fillStyle = smGrad;
  smCtx.fillRect(0, 0, 64, 64);
  const smoke = new THREE.CanvasTexture(smC);
  smoke.colorSpace = THREE.SRGBColorSpace;
  all.push(smoke);

  // Generate true tangent-space PBR Normal Maps via Sobel filter
  const grassNormalC = heightToNormalCanvas(gbC, 2.0);
  const stoneNormalC = heightToNormalCanvas(sbC, 3.0);
  const woodNormalC = heightToNormalCanvas(wbC, 2.4);
  const barkNormalC = heightToNormalCanvas(bkC, 3.2);

  const grass = reg(setupTex(gC, 22, 22, true, maxAniso));
  const grassBump = reg(setupTex(gbC, 22, 22, false, maxAniso));
  const grassNormal = reg(setupTex(grassNormalC, 22, 22, false, maxAniso));
  const dirt = reg(setupTex(dC, 8, 8, true, maxAniso));
  const stone = reg(setupTex(sC, 4, 4, true, maxAniso));
  const stoneBump = reg(setupTex(sbC, 4, 4, false, maxAniso));
  const stoneNormal = reg(setupTex(stoneNormalC, 4, 4, false, maxAniso));
  const wood = reg(setupTex(wC, 2, 2, true, maxAniso));
  const woodBump = reg(setupTex(wbC, 2, 2, false, maxAniso));
  const woodNormal = reg(setupTex(woodNormalC, 2, 2, false, maxAniso));
  const bamboo = reg(setupTex(bmC, 1, 2, true, maxAniso));
  const sand = reg(setupTex(saC, 12, 12, true, maxAniso));
  const snow = reg(setupTex(snC, 10, 10, true, maxAniso));
  const water = reg(setupTex(waC, 18, 18, true, maxAniso));
  const roofTile = reg(setupTex(rtC, 3, 2, true, maxAniso));
  const shojiWall = reg(setupTex(shC, 1, 1, true, maxAniso));
  const bark = reg(setupTex(bkC, 2, 3, true, maxAniso));
  const barkNormal = reg(setupTex(barkNormalC, 2, 3, false, maxAniso));
  const foliage = reg(setupTex(lfC, 2, 2, true, maxAniso));

  return {
    grass,
    grassBump,
    grassNormal,
    dirt,
    stone,
    stoneBump,
    stoneNormal,
    wood,
    woodBump,
    woodNormal,
    bamboo,
    sand,
    snow,
    water,
    roofTile,
    shojiWall,
    bark,
    barkNormal,
    foliage,
    contactShadow,
    footprint,
    smoke,
    dispose: () => {
      all.forEach((t) => t.dispose());
    },
  };
}
