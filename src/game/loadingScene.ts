import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function makeSkullBannerTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 384;
  const ctx = c.getContext('2d')!;
  // Distressed crimson banner
  const grad = ctx.createLinearGradient(0, 0, 256, 384);
  grad.addColorStop(0, '#b91c1c');
  grad.addColorStop(0.55, '#991b1b');
  grad.addColorStop(1, '#5f1111');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 384);

  // Subtle fabric weave
  ctx.strokeStyle = 'rgba(0,0,0,0.12)';
  ctx.lineWidth = 2;
  for (let y = 0; y < 384; y += 8) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }

  // Stylized skull emblem
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.arc(128, 152, 62, Math.PI * 0.85, Math.PI * 2.15);
  ctx.lineTo(164, 214);
  ctx.lineTo(156, 238);
  ctx.lineTo(100, 238);
  ctx.lineTo(92, 214);
  ctx.closePath();
  ctx.fill();

  // Jaw teeth slits
  ctx.fillStyle = '#7f1d1d';
  for (let i = 0; i < 4; i++) {
    ctx.fillRect(108 + i * 12, 216, 4, 22);
  }
  // Eyes
  ctx.beginPath();
  ctx.ellipse(105, 158, 16, 20, -0.15, 0, Math.PI * 2);
  ctx.ellipse(151, 158, 16, 20, 0.15, 0, Math.PI * 2);
  ctx.fill();
  // Nose
  ctx.beginPath();
  ctx.moveTo(128, 174);
  ctx.lineTo(118, 198);
  ctx.lineTo(138, 198);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeWaterfallTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 256, 0);
  grad.addColorStop(0, '#0ea5e9');
  grad.addColorStop(0.18, '#7dd3fc');
  grad.addColorStop(0.5, '#f0f9ff');
  grad.addColorStop(0.82, '#bae6fd');
  grad.addColorStop(1, '#0284c7');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 512);

  for (let i = 0; i < 90; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 512;
    const w = 3 + Math.random() * 14;
    const h = 45 + Math.random() * 120;
    ctx.fillStyle = `rgba(255,255,255,${0.25 + Math.random() * 0.55})`;
    ctx.fillRect(x, y, w, h);
    if (y + h > 512) ctx.fillRect(x, y - 512, w, h);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function makeRiverTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#0891b2';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 120; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const w = 10 + Math.random() * 34;
    const h = 4 + Math.random() * 8;
    ctx.fillStyle = Math.random() > 0.45 ? 'rgba(186,230,253,0.34)' : 'rgba(6,78,107,0.3)';
    ctx.beginPath();
    ctx.ellipse(x, y, w * 0.5, h * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 5);
  return tex;
}

function makeMistTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(128, 128, 14, 128, 128, 120);
  g.addColorStop(0, 'rgba(240,249,255,0.65)');
  g.addColorStop(0.5, 'rgba(224,242,254,0.28)');
  g.addColorStop(1, 'rgba(224,242,254,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeRockTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#475569';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 650; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const r = 3 + Math.random() * 14;
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(30,41,59,0.28)' : 'rgba(148,163,184,0.22)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Moss flecks
  for (let i = 0; i < 180; i++) {
    ctx.fillStyle = 'rgba(77,124,15,0.22)';
    ctx.beginPath();
    ctx.arc(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 7, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  return tex;
}

function makeWoodTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#6b472a';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? 'rgba(42,26,14,0.22)' : 'rgba(160,112,68,0.12)';
    ctx.fillRect(0, y, 256, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function makeGodRayTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  const gx = ctx.createLinearGradient(0, 0, 128, 0);
  gx.addColorStop(0, 'rgba(255,250,210,0)');
  gx.addColorStop(0.5, 'rgba(255,248,200,0.26)');
  gx.addColorStop(1, 'rgba(255,250,210,0)');
  ctx.fillStyle = gx;
  ctx.fillRect(0, 0, 128, 512);
  ctx.globalCompositeOperation = 'destination-in';
  const gy = ctx.createLinearGradient(0, 0, 0, 512);
  gy.addColorStop(0, 'rgba(255,255,255,0)');
  gy.addColorStop(0.2, 'rgba(255,255,255,0.9)');
  gy.addColorStop(0.85, 'rgba(255,255,255,0.35)');
  gy.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gy;
  ctx.fillRect(0, 0, 128, 512);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Self-contained real-time animated 3D Jungle Zombie Survival Loading Screen scene.
 * Mirrors the design reference: sunlit mountain gorge, cascading waterfall, flowing river,
 * suspension bridge, watchtower with waving skull flag, village cabins, patrolling helicopter,
 * rocky foreground ledge with hero survivor, creeping zombies, swaying palms/vines & mist.
 */
export class LoadingSceneController {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;
  private disposed = false;
  private frameId = 0;
  private lastTime = 0;
  private elapsed = 0;
  private targetParallaxX = 0;
  private targetParallaxY = 0;
  private curParallaxX = 0;
  private curParallaxY = 0;

  // Animated handles
  private waterfallTex: THREE.CanvasTexture;
  private waterfallTex2: THREE.CanvasTexture;
  private riverTex: THREE.CanvasTexture;
  private heliGroup = new THREE.Group();
  private mainRotor = new THREE.Group();
  private tailRotor = new THREE.Group();
  private heliBeacon!: THREE.Mesh;
  private bannerGeo!: THREE.PlaneGeometry;
  private bannerBasePos!: Float32Array;
  private swayItems: { obj: THREE.Object3D; baseZ: number; baseX: number; speed: number; amp: number; phase: number }[] = [];
  private mistSprites: { sprite: THREE.Sprite; baseX: number; baseY: number; speed: number; phase: number; amp: number }[] = [];
  private clouds: { grp: THREE.Group; speed: number }[] = [];
  private godRays: { mesh: THREE.Mesh; baseOpacity: number; phase: number }[] = [];
  private pollenPoints!: THREE.Points;
  private pollenBase!: Float32Array;
  private heroGroup = new THREE.Group();
  private heroHead = new THREE.Group();
  private heroTorso = new THREE.Group();
  private zombies: { group: THREE.Group; leftArm: THREE.Group; rightArm: THREE.Group; head: THREE.Group; phase: number; baseZ: number }[] = [];
  private texturesToDispose: THREE.Texture[] = [];
  private resizeHandler: () => void;
  private pointerHandler: (e: PointerEvent) => void;

  constructor(container: HTMLElement) {
    this.container = container;
    this.isSoftwareGl = detectSoftwareGl();

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x64b5f6);
    this.scene.fog = new THREE.FogExp2(0x8ed1f5, 0.0085);

    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(48, w / h, 0.2, 420);
    this.camera.position.set(0, 3.6, 15.5);
    this.camera.lookAt(0, 4.2, -16);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 1.8));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(this.renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.waterfallTex = makeWaterfallTexture();
    this.waterfallTex2 = makeWaterfallTexture();
    this.waterfallTex2.repeat.set(1.5, 1.8);
    this.riverTex = makeRiverTexture();
    const mistTex = makeMistTexture();
    const rockTex = makeRockTexture();
    const woodTex = makeWoodTexture();
    const skullTex = makeSkullBannerTexture();
    const rayTex = makeGodRayTexture();
    [this.waterfallTex, this.waterfallTex2, this.riverTex, mistTex, rockTex, woodTex, skullTex, rayTex].forEach((t) => {
      t.anisotropy = maxAniso;
      this.texturesToDispose.push(t);
    });

    this.buildLighting();
    this.buildSkyAndClouds();
    this.buildMountainsAndCanyon(rockTex);
    this.buildWaterfallAndRiver(mistTex);
    this.buildSuspensionBridge(woodTex);
    this.buildWatchtower(woodTex, skullTex);
    this.buildVillageCabins(woodTex);
    this.buildHelicopter();
    this.buildForegroundLedgeAndHero(rockTex);
    this.buildZombies();
    this.buildAnimatedJungleFoliage();
    this.buildGodRaysAndPollen(rayTex, mistTex);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.resizeHandler = () => this.onResize();
    this.pointerHandler = (e: PointerEvent) => {
      const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      const ny = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
      this.targetParallaxX = nx;
      this.targetParallaxY = ny;
    };
    window.addEventListener('resize', this.resizeHandler);
    window.addEventListener('pointermove', this.pointerHandler, { passive: true });

    this.lastTime = performance.now();
    this.startLoop();
  }

  private buildLighting() {
    const hemi = new THREE.HemisphereLight(0xbbe6ff, 0x2f5a2d, 1.05);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff1cc, 2.3);
    sun.position.set(18, 42, 22);
    if (!this.isSoftwareGl) {
      sun.castShadow = true;
      sun.shadow.mapSize.set(1024, 1024);
      sun.shadow.camera.near = 2;
      sun.shadow.camera.far = 110;
      sun.shadow.camera.left = -28;
      sun.shadow.camera.right = 28;
      sun.shadow.camera.top = 28;
      sun.shadow.camera.bottom = -20;
      sun.shadow.bias = -0.0005;
    }
    this.scene.add(sun);

    const rim = new THREE.DirectionalLight(0x60a5fa, 0.85);
    rim.position.set(-22, 16, -24);
    this.scene.add(rim);
  }

  private buildSkyAndClouds() {
    // Sky dome gradient matching sunny tropical reference sky
    const skyGeo = new THREE.SphereGeometry(280, 24, 16);
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTop: { value: new THREE.Color(0x0b5ed7) },
        uMid: { value: new THREE.Color(0x38bdf8) },
        uHorizon: { value: new THREE.Color(0xe0f2fe) },
        uSunDir: { value: new THREE.Vector3(0.35, 0.42, -0.84).normalize() },
      },
      vertexShader: /* glsl */ `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uTop;
        uniform vec3 uMid;
        uniform vec3 uHorizon;
        uniform vec3 uSunDir;
        varying vec3 vDir;
        void main() {
          float h = clamp(vDir.y, 0.0, 1.0);
          vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.34, h));
          col = mix(col, uTop, smoothstep(0.28, 0.92, h));
          float sunDot = max(dot(normalize(vDir), uSunDir), 0.0);
          col += vec3(1.0, 0.96, 0.84) * pow(sunDot, 22.0) * 0.42;
          col += vec3(1.0, 0.99, 0.92) * pow(sunDot, 160.0) * 0.8;
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    this.scene.add(new THREE.Mesh(skyGeo, skyMat));

    // Fluffy sunlit 3D clouds drifting across the valley sky
    const puffGeo = new THREE.IcosahedronGeometry(1, 1);
    const cloudMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.95,
      metalness: 0,
      transparent: true,
      opacity: 0.92,
    });
    for (let i = 0; i < 12; i++) {
      const grp = new THREE.Group();
      const puffs = 3 + (i % 3);
      for (let p = 0; p < puffs; p++) {
        const m = new THREE.Mesh(puffGeo, cloudMat);
        m.scale.set(5 + Math.random() * 6, 1.8 + Math.random() * 1.4, 3 + Math.random() * 3.5);
        m.position.set((p - puffs * 0.4) * 5.2, (Math.random() - 0.5) * 1.5, (Math.random() - 0.5) * 2.5);
        grp.add(m);
      }
      grp.position.set(-85 + i * 16, 26 + (i % 4) * 6.5, -75 - (i % 3) * 28);
      this.scene.add(grp);
      this.clouds.push({ grp, speed: 0.9 + (i % 4) * 0.35 });
    }
  }

  private buildMountainsAndCanyon(rockTex: THREE.CanvasTexture) {
    // Distant jagged misty mountains (right-center peak mirrors reference)
    const farPeakData = [
      { x: -48, y: -4, z: -120, r: 34, h: 48, col: 0x3f6b8a },
      { x: -16, y: -4, z: -135, r: 30, h: 44, col: 0x4b7796 },
      { x: 18, y: -4, z: -128, r: 38, h: 56, col: 0x3c6885 },
      { x: 52, y: -4, z: -115, r: 42, h: 66, col: 0x345d78 },
      { x: 84, y: -4, z: -102, r: 34, h: 46, col: 0x2e5670 },
    ];
    for (const p of farPeakData) {
      const m = new THREE.Mesh(
        new THREE.ConeGeometry(p.r, p.h, 7),
        new THREE.MeshStandardMaterial({ color: p.col, roughness: 0.96, flatShading: true }),
      );
      m.position.set(p.x, p.y + p.h * 0.42, p.z);
      m.rotation.y = p.x * 0.1;
      this.scene.add(m);
      // Snow cap hint on high peak
      if (p.h > 50) {
        const cap = new THREE.Mesh(
          new THREE.ConeGeometry(p.r * 0.34, p.h * 0.28, 7),
          new THREE.MeshStandardMaterial({ color: 0xe2eef8, roughness: 0.9, flatShading: true }),
        );
        cap.position.set(p.x, p.y + p.h * 0.78, p.z);
        cap.rotation.y = p.x * 0.1;
        this.scene.add(cap);
      }
    }

    // Lush green mid-ground canyon cliffs framing the waterfall
    const cliffMat = new THREE.MeshStandardMaterial({
      map: rockTex,
      color: 0x4b6352,
      roughness: 0.92,
      flatShading: true,
    });
    const canopyMat = new THREE.MeshStandardMaterial({
      color: 0x2d6a2e,
      roughness: 0.88,
      flatShading: true,
    });

    const cliffs = [
      { x: -34, y: 12, z: -48, sx: 26, sy: 28, sz: 22 },
      { x: -16, y: 9, z: -56, sx: 18, sy: 22, sz: 20 },
      { x: 11, y: 12.5, z: -54, sx: 22, sy: 28, sz: 18 },
      { x: 31, y: 14, z: -46, sx: 26, sy: 30, sz: 22 },
      { x: 42, y: 11, z: -24, sx: 18, sy: 24, sz: 20 },
    ];
    for (const c of cliffs) {
      const geo = new THREE.DodecahedronGeometry(1, 1);
      const mesh = new THREE.Mesh(geo, cliffMat);
      mesh.scale.set(c.sx * 0.5, c.sy * 0.5, c.sz * 0.5);
      mesh.position.set(c.x, c.y, c.z);
      mesh.receiveShadow = true;
      this.scene.add(mesh);

      // Green jungle crown tufts on cliff tops
      const cap = new THREE.Mesh(new THREE.DodecahedronGeometry(1, 0), canopyMat);
      cap.scale.set(c.sx * 0.44, c.sy * 0.2, c.sz * 0.4);
      cap.position.set(c.x, c.y + c.sy * 0.42, c.z);
      this.scene.add(cap);
    }

    // Lush ground slopes lining left and right riverbanks
    const bankMat = new THREE.MeshStandardMaterial({ color: 0x2e6426, roughness: 0.94, flatShading: true });
    const leftBank = new THREE.Mesh(new THREE.PlaneGeometry(58, 92, 16, 16), bankMat);
    leftBank.rotation.x = -Math.PI / 2;
    leftBank.rotation.z = -0.14;
    leftBank.position.set(-28, 0.2, -20);
    leftBank.receiveShadow = true;
    this.scene.add(leftBank);

    const rightBank = new THREE.Mesh(new THREE.PlaneGeometry(58, 92, 16, 16), bankMat);
    rightBank.rotation.x = -Math.PI / 2;
    rightBank.rotation.z = 0.12;
    rightBank.position.set(30, 0.4, -20);
    rightBank.receiveShadow = true;
    this.scene.add(rightBank);
  }

  private buildWaterfallAndRiver(mistTex: THREE.CanvasTexture) {
    // Tall roaring waterfall pouring down right-center cliff
    const wfGeo = new THREE.PlaneGeometry(10.5, 24, 6, 12);
    const wfMat = new THREE.MeshStandardMaterial({
      map: this.waterfallTex,
      emissive: new THREE.Color(0xbae6fd),
      emissiveIntensity: 0.32,
      roughness: 0.18,
      metalness: 0.08,
      transparent: true,
      opacity: 0.95,
    });
    const wf = new THREE.Mesh(wfGeo, wfMat);
    wf.position.set(9.5, 11.2, -43.5);
    wf.rotation.x = -0.06;
    this.scene.add(wf);

    // Secondary frothy layer scrolling slightly faster for depth
    const wf2 = new THREE.Mesh(
      new THREE.PlaneGeometry(8.2, 23.5, 4, 8),
      new THREE.MeshBasicMaterial({
        map: this.waterfallTex2,
        transparent: true,
        opacity: 0.48,
        depthWrite: false,
      }),
    );
    wf2.position.set(9.5, 11.2, -42.8);
    wf2.rotation.x = -0.06;
    this.scene.add(wf2);

    // Flowing winding turquoise river heading toward foreground
    const riverShape = new THREE.PlaneGeometry(24, 68, 12, 24);
    riverShape.rotateX(-Math.PI / 2);
    const rPos = riverShape.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < rPos.count; i++) {
      const z = rPos.getZ(i);
      const curve = Math.sin(z * 0.055) * 4.5 + (z < -10 ? 5.5 : 0);
      rPos.setX(i, rPos.getX(i) + curve);
    }
    riverShape.computeVertexNormals();
    const riverMat = new THREE.MeshStandardMaterial({
      map: this.riverTex,
      color: 0x38bdf8,
      emissive: new THREE.Color(0x0369a1),
      emissiveIntensity: 0.18,
      roughness: 0.15,
      metalness: 0.25,
    });
    const river = new THREE.Mesh(riverShape, riverMat);
    river.position.set(5.5, -0.5, -14);
    river.receiveShadow = true;
    this.scene.add(river);

    // Churning mist clouds at waterfall base + drifting valley mist
    for (let i = 0; i < 14; i++) {
      const mat = new THREE.SpriteMaterial({
        map: mistTex,
        color: i < 6 ? 0xf0f9ff : 0xe0f2fe,
        transparent: true,
        opacity: i < 6 ? 0.56 : 0.24,
        depthWrite: false,
      });
      const sp = new THREE.Sprite(mat);
      const isBase = i < 6;
      const bx = isBase ? 5.5 + (Math.random() - 0.5) * 14 : -32 + Math.random() * 68;
      const by = isBase ? 1.4 + Math.random() * 3.5 : 5 + Math.random() * 14;
      const bz = isBase ? -40 + Math.random() * 8 : -28 - Math.random() * 52;
      const sc = isBase ? 7 + Math.random() * 6 : 16 + Math.random() * 14;
      sp.position.set(bx, by, bz);
      sp.scale.set(sc * 1.4, sc * 0.8, 1);
      this.scene.add(sp);
      this.mistSprites.push({
        sprite: sp,
        baseX: bx,
        baseY: by,
        speed: isBase ? 0.9 + Math.random() * 0.5 : 0.28 + Math.random() * 0.22,
        phase: Math.random() * Math.PI * 2,
        amp: isBase ? 2.5 : 6.5,
      });
    }
  }

  private buildSuspensionBridge(woodTex: THREE.CanvasTexture) {
    const grp = new THREE.Group();
    const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.88 });
    const ropeMat = new THREE.MeshStandardMaterial({ color: 0x3b2a1a, roughness: 0.94 });

    // Wooden planks sagging gracefully across the gorge
    const plankCount = 22;
    const curvePtsLeft: THREE.Vector3[] = [];
    const curvePtsRight: THREE.Vector3[] = [];
    const deckPts: THREE.Vector3[] = [];
    for (let i = 0; i <= plankCount; i++) {
      const t = i / plankCount;
      const x = THREE.MathUtils.lerp(-4, 21, t);
      const sag = Math.sin(t * Math.PI) * 3.2;
      const y = 9.4 - sag;
      const z = -29 + Math.sin(t * Math.PI) * 1.8;
      deckPts.push(new THREE.Vector3(x, y, z));
      curvePtsLeft.push(new THREE.Vector3(x, y + 1.15, z + 0.9));
      curvePtsRight.push(new THREE.Vector3(x, y + 1.15, z - 0.9));

      if (i < plankCount) {
        const plank = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.16, 1.9), woodMat);
        plank.position.set(x, y, z);
        plank.rotation.z = Math.cos(t * Math.PI) * 0.2;
        grp.add(plank);
      }
      if (i % 4 === 0) {
        const postL = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.35, 6), ropeMat);
        postL.position.set(x, y + 0.68, z + 0.9);
        const postR = postL.clone();
        postR.position.z = z - 0.9;
        grp.add(postL, postR);
      }
    }

    const railL = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(curvePtsLeft), 24, 0.07, 5, false), ropeMat);
    const railR = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(curvePtsRight), 24, 0.07, 5, false), ropeMat);
    const underC = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(deckPts), 24, 0.09, 5, false), ropeMat);
    grp.add(railL, railR, underC);

    // Small lookout gazebo post at right bridge anchor
    const gaz = new THREE.Group();
    const gBase = new THREE.Mesh(new THREE.BoxGeometry(2.8, 2.2, 2.8), woodMat);
    gBase.position.y = 1.1;
    const gRoof = new THREE.Mesh(new THREE.ConeGeometry(2.6, 1.6, 4), new THREE.MeshStandardMaterial({ color: 0x3b2f26, roughness: 0.92 }));
    gRoof.position.y = 3.0;
    gRoof.rotation.y = Math.PI / 4;
    gaz.add(gBase, gRoof);
    gaz.position.set(21.2, 8.2, -29);
    grp.add(gaz);

    this.scene.add(grp);
  }

  private buildWatchtower(woodTex: THREE.CanvasTexture, skullTex: THREE.CanvasTexture) {
    const tower = new THREE.Group();
    const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, color: 0x855e3c, roughness: 0.9 });
    const darkWood = new THREE.MeshStandardMaterial({ color: 0x452d19, roughness: 0.94 });

    // 4 tapered stilts
    const corners = [
      [-1.5, -1.5],
      [1.5, -1.5],
      [1.5, 1.5],
      [-1.5, 1.5],
    ];
    for (const [cx, cz] of corners) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 12.2, 6), woodMat);
      leg.position.set(cx, 6.1, cz);
      leg.castShadow = true;
      tower.add(leg);
    }

    // Horizontal tier platforms & X cross-braces
    for (const h of [2.5, 5.2, 8.0]) {
      const beam1 = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.18, 0.18), darkWood);
      beam1.position.set(0, h, 1.5);
      const beam2 = beam1.clone(); beam2.position.z = -1.5;
      const beam3 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 3.2), darkWood);
      beam3.position.set(1.5, h, 0);
      const beam4 = beam3.clone(); beam4.position.x = -1.5;
      tower.add(beam1, beam2, beam3, beam4);

      const brace = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.12, 0.12), darkWood);
      brace.position.set(0, h + 1.35, 1.5);
      brace.rotation.z = 0.72;
      const brace2 = brace.clone(); brace2.rotation.z = -0.72;
      tower.add(brace, brace2);
    }

    // Observation deck, railings & pitched roof
    const deck = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.35, 4.3), woodMat);
    deck.position.y = 10.6;
    tower.add(deck);

    const railF = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.05, 0.16), darkWood);
    railF.position.set(0, 11.3, 2.0);
    const railL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.05, 4.2), darkWood);
    railL.position.set(-2.0, 11.3, 0);
    const railR = railL.clone(); railR.position.x = 2.0;
    tower.add(railF, railL, railR);

    for (const [cx, cz] of [[-1.9, -1.9], [1.9, -1.9], [1.9, 1.9], [-1.9, 1.9]]) {
      const rp = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 2.8, 6), woodMat);
      rp.position.set(cx, 12.1, cz);
      tower.add(rp);
    }
    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(3.85, 2.2, 4),
      new THREE.MeshStandardMaterial({ color: 0x3b2a1e, roughness: 0.92, flatShading: true }),
    );
    roof.position.y = 14.3;
    roof.rotation.y = Math.PI / 4;
    tower.add(roof);

    // Top small pole & fluttering red pennant
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 2.6, 5), darkWood);
    pole.position.y = 16.0;
    tower.add(pole);

    // Waving Crimson Skull Banner hanging from deck front (animated vertices!)
    this.bannerGeo = new THREE.PlaneGeometry(2.15, 3.15, 8, 12);
    this.bannerBasePos = new Float32Array(this.bannerGeo.attributes.position.array);
    const bannerMat = new THREE.MeshStandardMaterial({
      map: skullTex,
      roughness: 0.85,
      side: THREE.DoubleSide,
    });
    const banner = new THREE.Mesh(this.bannerGeo, bannerMat);
    banner.position.set(0, 8.85, 2.22);
    tower.add(banner);

    // Warm lantern glow inside watchtower
    const lnt = new THREE.PointLight(0xffb347, 1.8, 16);
    lnt.position.set(0, 12.2, 0);
    tower.add(lnt);

    tower.position.set(13.2, 0.2, -9.5);
    tower.rotation.y = -0.35;
    this.scene.add(tower);
  }

  private buildVillageCabins(woodTex: THREE.CanvasTexture) {
    const cabinDefs = [
      { x: -10.5, z: -22, s: 1.0, ry: 0.35 },
      { x: -6.2, z: -26, s: 0.82, ry: 0.15 },
      { x: 10.5, z: -18, s: 0.95, ry: -0.45 },
      { x: 15.2, z: -23, s: 0.9, ry: -0.6 },
    ];
    const wallMat = new THREE.MeshStandardMaterial({ map: woodTex, color: 0x9c724d, roughness: 0.9 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x453528, roughness: 0.92, flatShading: true });
    const winMat = new THREE.MeshBasicMaterial({ color: 0xffd275 });

    for (const c of cabinDefs) {
      const g = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.3, 2.8), wallMat);
      body.position.y = 1.15;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(2.8, 1.55, 4), roofMat);
      roof.position.y = 3.05;
      roof.rotation.y = Math.PI / 4;
      const win = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.62), winMat);
      win.position.set(0.65, 1.25, 1.42);
      const win2 = win.clone(); win2.position.x = -0.75;
      g.add(body, roof, win, win2);
      g.position.set(c.x, 0.15, c.z);
      g.rotation.y = c.ry;
      g.scale.setScalar(c.s);
      this.scene.add(g);
    }
  }

  private buildHelicopter() {
    const oliveMat = new THREE.MeshStandardMaterial({ color: 0x3f4f32, roughness: 0.56, metalness: 0.35 });
    const darkMetal = new THREE.MeshStandardMaterial({ color: 0x1e2426, roughness: 0.42, metalness: 0.65 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x93c5fd, roughness: 0.12, metalness: 0.6, transparent: true, opacity: 0.72 });

    // Fuselage hull
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.4, 4.4), oliveMat);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(1.12, 12, 10), oliveMat);
    nose.scale.set(0.95, 0.68, 1.2);
    nose.position.set(0, -0.08, 2.15);
    const canopy = new THREE.Mesh(new THREE.SphereGeometry(1.06, 12, 10), glassMat);
    canopy.scale.set(0.92, 0.55, 0.92);
    canopy.position.set(0, 0.28, 2.02);

    // Side turbine pod & engine intake
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 2.0, 10), oliveMat);
    pod.rotation.x = Math.PI / 2;
    pod.position.set(0, 0.92, 0.1);

    // Tail boom & vertical stabilizer
    const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.52, 4.4, 8), oliveMat);
    tail.rotation.x = Math.PI / 2;
    tail.position.set(0, 0.22, -4.1);
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.85, 0.95), oliveMat);
    fin.position.set(0, 0.92, -6.05);
    fin.rotation.x = -0.25;

    // Landing skids
    for (const sx of [-1.05, 1.05]) {
      const skid = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 4.2, 6), darkMetal);
      skid.rotation.x = Math.PI / 2;
      skid.position.set(sx, -1.25, 0.4);
      const st1 = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.85, 5), darkMetal);
      st1.position.set(sx, -0.82, 1.15);
      st1.rotation.z = sx > 0 ? 0.3 : -0.3;
      const st2 = st1.clone(); st2.position.z = -0.5;
      this.heliGroup.add(skid, st1, st2);
    }

    // Main rotor hub + 4 long blades
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.65, 8), darkMetal);
    mast.position.set(0, 1.38, 0.2);
    this.mainRotor.position.set(0, 1.65, 0.2);
    for (let b = 0; b < 4; b++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.06, 0.34), darkMetal);
      blade.rotation.y = (b * Math.PI) / 2;
      this.mainRotor.add(blade);
    }

    // Tail rotor spinning on side of fin
    this.tailRotor.position.set(0.24, 1.18, -6.22);
    const tb1 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.75, 0.16), darkMetal);
    const tb2 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.16, 1.75), darkMetal);
    this.tailRotor.add(tb1, tb2);

    // Blinking red nav beacon
    this.heliBeacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xff2b2b }),
    );
    this.heliBeacon.position.set(0, 1.88, -6.0);

    this.heliGroup.add(body, nose, canopy, pod, tail, fin, mast, this.mainRotor, this.tailRotor, this.heliBeacon);
    this.heliGroup.scale.setScalar(0.88);
    this.heliGroup.position.set(4, 19.5, -24);
    this.scene.add(this.heliGroup);
  }

  private buildForegroundLedgeAndHero(rockTex: THREE.CanvasTexture) {
    // Mossy boulder outcrop at bottom center where the hero stands
    const rockMat = new THREE.MeshStandardMaterial({ map: rockTex, color: 0x616c78, roughness: 0.92, flatShading: true });
    const mossMat = new THREE.MeshStandardMaterial({ color: 0x457a29, roughness: 0.95, flatShading: true });

    const ledge = new THREE.Mesh(new THREE.DodecahedronGeometry(3.8, 1), rockMat);
    ledge.scale.set(1.65, 0.62, 1.15);
    ledge.position.set(0, -1.25, 6.2);
    ledge.receiveShadow = true;
    this.scene.add(ledge);

    const moss = new THREE.Mesh(new THREE.DodecahedronGeometry(3.2, 1), mossMat);
    moss.scale.set(1.5, 0.24, 1.0);
    moss.position.set(0, 0.52, 6.1);
    moss.receiveShadow = true;
    this.scene.add(moss);

    // Composite Hero Survivor (red hoodie, olive backpack, dark pants, red sneakers, rifle)
    const hoodieMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.78 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });
    const packMat = new THREE.MeshStandardMaterial({ color: 0x4b5c34, roughness: 0.88 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xd9a07b, roughness: 0.75 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.9 });
    const shoeMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.65 });
    const gunMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.35, metalness: 0.72 });

    // Legs in heroic wide stance
    for (const sx of [-0.26, 0.26]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 1.15, 8), pantsMat);
      leg.position.set(sx, 0.62, sx > 0 ? 0.08 : -0.05);
      leg.rotation.z = sx > 0 ? -0.14 : 0.14;
      leg.castShadow = true;
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.42), shoeMat);
      shoe.position.set(sx * 1.26, 0.08, sx > 0 ? 0.02 : -0.1);
      const sole = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.05, 0.44), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 }));
      sole.position.set(shoe.position.x, 0.025, shoe.position.z);
      this.heroGroup.add(leg, shoe, sole);
    }

    this.heroTorso.position.set(0, 1.22, 0);
    const jacket = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.96, 0.44), hoodieMat);
    jacket.position.y = 0.48;
    jacket.castShadow = true;
    const hood = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.24, 0.4), hoodieMat);
    hood.position.set(0, 0.98, 0.16);

    // Tactical olive backpack
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.72, 0.34), packMat);
    pack.position.set(0, 0.5, 0.32);
    const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.28, 0.14), new THREE.MeshStandardMaterial({ color: 0x3b4a28, roughness: 0.9 }));
    pouch.position.set(0, 0.36, 0.5);

    // Left arm resting at side, right arm gripping tactical rifle angled downward
    const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.095, 0.85, 7), hoodieMat);
    armL.position.set(-0.48, 0.48, 0);
    armL.rotation.z = 0.2;
    const armR = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.095, 0.85, 7), hoodieMat);
    armR.position.set(0.48, 0.48, -0.08);
    armR.rotation.z = -0.22;
    armR.rotation.x = 0.28;

    // Rifle held in right hand
    const rifle = new THREE.Group();
    const rec = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.22, 1.05), gunMat);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.65, 6), gunMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.04, -0.78);
    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.32, 0.14), gunMat);
    mag.position.set(0, -0.22, -0.15);
    mag.rotation.x = 0.28;
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 0.34), new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.65 }));
    grip.position.set(0, 0.02, -0.42);
    rifle.add(rec, barrel, mag, grip);
    rifle.position.set(0.62, 0.12, -0.25);
    rifle.rotation.set(0.95, 0.12, 0.15);

    this.heroHead.position.set(0, 1.18, 0);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), skinMat);
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.255, 10, 8), hairMat);
    hair.position.set(0, 0.06, 0.04);
    hair.scale.set(1.0, 0.92, 1.02);
    this.heroHead.add(head, hair);

    this.heroTorso.add(jacket, hood, pack, pouch, armL, armR, rifle, this.heroHead);
    this.heroGroup.add(this.heroTorso);
    // Positioned heroically facing away toward waterfall & mountains
    this.heroGroup.position.set(-0.2, 0.98, 6.2);
    this.heroGroup.rotation.y = 0.12;
    this.heroGroup.scale.setScalar(1.38);
    this.scene.add(this.heroGroup);
  }

  private buildZombies() {
    const spots = [
      { x: -5.4, y: -0.2, z: 4.8, s: 1.25, ry: 0.72 },
      { x: -8.6, y: 0.15, z: -2.4, s: 1.05, ry: 0.48 },
    ];
    const zSkin = new THREE.MeshStandardMaterial({ color: 0x7a8b69, roughness: 0.85 });
    const shirt = new THREE.MeshStandardMaterial({ color: 0x9e9584, roughness: 0.92 });
    const pants = new THREE.MeshStandardMaterial({ color: 0x262626, roughness: 0.94 });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

    spots.forEach((sp, idx) => {
      const g = new THREE.Group();
      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.92, 0.38), shirt);
      torso.position.y = 1.48;
      torso.rotation.x = 0.38;
      const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.1, 1.05, 6), pants);
      legL.position.set(-0.2, 0.55, 0);
      const legR = legL.clone(); legR.position.x = 0.2;

      const head = new THREE.Group();
      head.position.set(0, 2.02, 0.28);
      const skull = new THREE.Mesh(new THREE.SphereGeometry(0.23, 10, 8), zSkin);
      const eye1 = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 6), eyeMat);
      eye1.position.set(-0.08, 0.04, 0.21);
      const eye2 = eye1.clone(); eye2.position.x = 0.08;
      head.add(skull, eye1, eye2);

      const leftArm = new THREE.Group();
      leftArm.position.set(-0.44, 1.8, 0.22);
      const armLM = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.9, 6), zSkin);
      armLM.position.y = -0.35;
      armLM.rotation.x = -1.15;
      leftArm.add(armLM);

      const rightArm = new THREE.Group();
      rightArm.position.set(0.44, 1.8, 0.22);
      const armRM = armLM.clone();
      rightArm.add(armRM);

      g.add(torso, legL, legR, head, leftArm, rightArm);
      g.position.set(sp.x, sp.y, sp.z);
      g.rotation.y = sp.ry;
      g.scale.setScalar(sp.s);
      this.scene.add(g);
      this.zombies.push({ group: g, leftArm, rightArm, head, phase: idx * 2.1, baseZ: sp.z });
    });
  }

  private buildAnimatedJungleFoliage() {
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4f351e, roughness: 0.94 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x2e7d32, roughness: 0.78, side: THREE.DoubleSide });
    const brightLeaf = new THREE.MeshStandardMaterial({ color: 0x4caf50, roughness: 0.74, side: THREE.DoubleSide });
    const vineMat = new THREE.MeshStandardMaterial({ color: 0x1b5e20, roughness: 0.9 });

    // Framing foreground palm trees & fern clumps (left & right edges)
    const palmSpots = [
      { x: -10.8, y: -0.6, z: 7.5, s: 1.35, tilt: -0.32 },
      { x: -14.2, y: -0.4, z: -2.0, s: 1.25, tilt: -0.22 },
      { x: 11.4, y: -0.5, z: 6.8, s: 1.25, tilt: 0.28 },
      { x: 16.5, y: 0.0, z: -4.2, s: 1.15, tilt: 0.2 },
    ];
    palmSpots.forEach((p, idx) => {
      const palm = new THREE.Group();
      const trunkCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(p.tilt * 3, 4.2, 0.2),
        new THREE.Vector3(p.tilt * 5, 8.2, -0.3),
      ]);
      const trunk = new THREE.Mesh(new THREE.TubeGeometry(trunkCurve, 8, 0.28, 6, false), trunkMat);
      palm.add(trunk);

      const crown = new THREE.Group();
      crown.position.set(p.tilt * 5, 8.2, -0.3);
      for (let f = 0; f < 7; f++) {
        const frond = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 5.4, 1, 4), f % 2 === 0 ? leafMat : brightLeaf);
        const fPos = frond.geometry.attributes.position as THREE.BufferAttribute;
        for (let vi = 0; vi < fPos.count; vi++) {
          const vy = fPos.getY(vi);
          const norm = (vy + 2.7) / 5.4;
          fPos.setZ(vi, -norm * norm * 1.45);
          fPos.setX(vi, fPos.getX(vi) * (1 - norm * 0.72));
        }
        frond.geometry.computeVertexNormals();
        frond.rotation.x = Math.PI / 2 - 0.18;
        frond.rotation.y = (f * Math.PI * 2) / 7;
        frond.position.y = 0.2;
        crown.add(frond);
      }
      palm.add(crown);
      palm.position.set(p.x, p.y, p.z);
      palm.scale.setScalar(p.s);
      this.scene.add(palm);
      this.swayItems.push({ obj: crown, baseZ: 0, baseX: 0, speed: 1.05 + idx * 0.15, amp: 0.09, phase: idx * 1.4 });
    });

    // Hanging jungle vines framing upper-left & upper-right viewport edges
    const vineSpots = [
      { x: -8.6, y: 11.2, z: 7.8, len: 5.5 },
      { x: -6.8, y: 11.5, z: 8.2, len: 4.1 },
      { x: 9.2, y: 11.2, z: 7.6, len: 5.2 },
    ];
    vineSpots.forEach((v, idx) => {
      const grp = new THREE.Group();
      grp.position.set(v.x, v.y, v.z);
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.025, v.len, 5), vineMat);
      cord.position.y = -v.len * 0.5;
      grp.add(cord);
      for (let l = 1; l <= 5; l++) {
        const leaf = new THREE.Mesh(new THREE.PlaneGeometry(0.65, 0.95), l % 2 === 0 ? brightLeaf : leafMat);
        leaf.position.set((l % 2 === 0 ? 1 : -1) * 0.28, -l * (v.len / 6), 0);
        leaf.rotation.z = l % 2 === 0 ? -0.55 : 0.55;
        grp.add(leaf);
      }
      this.scene.add(grp);
      this.swayItems.push({ obj: grp, baseZ: 0, baseX: 0, speed: 1.35 + idx * 0.22, amp: 0.12, phase: idx * 2.1 });
    });

    // Foreground swaying grass & broad fern blades lining lower edge
    for (let i = 0; i < 36; i++) {
      const side = i < 18 ? -1 : 1;
      const blade = new THREE.Mesh(
        new THREE.ConeGeometry(0.28 + Math.random() * 0.22, 1.4 + Math.random() * 1.4, 4),
        i % 3 === 0 ? brightLeaf : leafMat,
      );
      const bx = side * (2.6 + Math.random() * 9.5);
      const bz = 5.4 + Math.random() * 5.6;
      blade.position.set(bx, -0.35 + Math.random() * 0.4, bz);
      blade.rotation.z = side * (0.1 + Math.random() * 0.35);
      this.scene.add(blade);
      this.swayItems.push({
        obj: blade,
        baseZ: blade.rotation.z,
        baseX: blade.rotation.x,
        speed: 1.6 + Math.random() * 0.8,
        amp: 0.11,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  private buildGodRaysAndPollen(rayTex: THREE.CanvasTexture, _mistTex: THREE.CanvasTexture) {
    // Diagonal sunlit god-ray shafts filtering across the canyon & waterfall
    const rayDefs = [
      { x: -12, y: 15, z: -20, rz: -0.42, w: 9, h: 38, op: 0.24 },
      { x: 4, y: 18, z: -32, rz: -0.35, w: 12, h: 42, op: 0.22 },
      { x: 18, y: 16, z: -18, rz: -0.46, w: 8, h: 34, op: 0.18 },
    ];
    rayDefs.forEach((r, idx) => {
      const mat = new THREE.MeshBasicMaterial({
        map: rayTex,
        transparent: true,
        opacity: r.op,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(r.w, r.h), mat);
      mesh.position.set(r.x, r.y, r.z);
      mesh.rotation.z = r.rz;
      this.scene.add(mesh);
      this.godRays.push({ mesh, baseOpacity: r.op, phase: idx * 1.9 });
    });

    // Floating sunlit jungle pollen & moisture particles
    const count = 110;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 38;
      pos[i * 3 + 1] = Math.random() * 16;
      pos[i * 3 + 2] = -24 + Math.random() * 34;
    }
    this.pollenBase = new Float32Array(pos);
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pMat = new THREE.PointsMaterial({
      color: 0xfef3c7,
      size: 0.22,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    });
    this.pollenPoints = new THREE.Points(pGeo, pMat);
    this.scene.add(this.pollenPoints);
  }

  private update(dt: number) {
    const t = this.elapsed;

    // 1. Waterfall & river flow
    this.waterfallTex.offset.y = (t * 0.62) % 1;
    this.waterfallTex2.offset.y = (t * 0.88) % 1;
    this.riverTex.offset.y = (t * 0.28) % 1;
    this.riverTex.offset.x = Math.sin(t * 0.3) * 0.04;

    // 2. Patrolling military helicopter with spinning rotors & banking
    const heliAngle = t * 0.24;
    const hx = Math.sin(heliAngle) * 14.5 + 3.5;
    const hy = 17.8 + Math.sin(t * 0.75) * 1.25;
    const hz = -23 + Math.cos(heliAngle) * 8.0;
    this.heliGroup.position.set(hx, hy, hz);
    const vx = Math.cos(heliAngle) * 14.5;
    const vz = -Math.sin(heliAngle) * 8.0;
    this.heliGroup.rotation.y = Math.atan2(vx, vz);
    this.heliGroup.rotation.z = -Math.cos(heliAngle) * 0.16;
    this.heliGroup.rotation.x = 0.08 + Math.sin(t * 0.9) * 0.03;
    this.mainRotor.rotation.y += dt * 28.0;
    this.tailRotor.rotation.x += dt * 36.0;
    (this.heliBeacon.material as THREE.MeshBasicMaterial).color.setHex(Math.sin(t * 9) > 0.2 ? 0xff2b2b : 0x551111);

    // 3. Waving skull flag on watchtower
    if (this.bannerGeo) {
      const pos = this.bannerGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < pos.count; i++) {
        const bx = this.bannerBasePos[i * 3];
        const by = this.bannerBasePos[i * 3 + 1];
        const hangFactor = THREE.MathUtils.clamp((1.57 - by) / 3.15, 0, 1);
        const wave = Math.sin(t * 3.8 + bx * 2.2 - by * 1.6) * 0.28 * hangFactor;
        pos.setZ(i, wave);
      }
      pos.needsUpdate = true;
      this.bannerGeo.computeVertexNormals();
    }

    // 4. Swaying palms, vines & foreground grass
    for (const s of this.swayItems) {
      s.obj.rotation.z = s.baseZ + Math.sin(t * s.speed + s.phase) * s.amp;
      s.obj.rotation.x = s.baseX + Math.cos(t * s.speed * 0.7 + s.phase) * s.amp * 0.45;
    }

    // 5. Drifting clouds & canyon mist
    for (const c of this.clouds) {
      c.grp.position.x += c.speed * dt;
      if (c.grp.position.x > 105) c.grp.position.x = -105;
    }
    for (const m of this.mistSprites) {
      m.sprite.position.x = m.baseX + Math.sin(t * m.speed * 0.35 + m.phase) * m.amp;
      m.sprite.position.y = m.baseY + Math.cos(t * m.speed * 0.5 + m.phase) * 0.65;
    }

    // 6. Sun god-rays shimmering subtly
    for (const r of this.godRays) {
      (r.mesh.material as THREE.MeshBasicMaterial).opacity = r.baseOpacity * (0.76 + 0.24 * Math.sin(t * 0.8 + r.phase));
    }

    // 7. Floating sunlit jungle pollen
    const pArr = (this.pollenPoints.geometry.attributes.position as THREE.BufferAttribute).array as Float32Array;
    for (let i = 0; i < pArr.length; i += 3) {
      pArr[i] = this.pollenBase[i] + Math.sin(t * 0.5 + i) * 1.4;
      pArr[i + 1] = this.pollenBase[i + 1] + ((t * 0.45 + i * 0.13) % 14) * 0.25;
      pArr[i + 2] = this.pollenBase[i + 2] + Math.cos(t * 0.4 + i) * 0.9;
    }
    (this.pollenPoints.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;

    // 8. Hero breathing & scanning horizon
    this.heroTorso.position.y = 1.22 + Math.sin(t * 1.8) * 0.025;
    this.heroHead.rotation.y = Math.sin(t * 0.65) * 0.18;

    // 9. Zombies stalking subtly
    for (const z of this.zombies) {
      z.leftArm.rotation.x = Math.sin(t * 2.2 + z.phase) * 0.22;
      z.rightArm.rotation.x = Math.cos(t * 2.0 + z.phase) * 0.22;
      z.head.rotation.z = Math.sin(t * 1.5 + z.phase) * 0.14;
      z.group.position.z = z.baseZ + Math.sin(t * 0.55 + z.phase) * 0.35;
    }

    // 10. Smooth camera breathing & gentle pointer parallax
    this.curParallaxX = THREE.MathUtils.damp(this.curParallaxX, this.targetParallaxX, 3.2, dt);
    this.curParallaxY = THREE.MathUtils.damp(this.curParallaxY, this.targetParallaxY, 3.2, dt);
    this.camera.position.x = this.curParallaxX * 1.35 + Math.sin(t * 0.28) * 0.45;
    this.camera.position.y = 3.6 - this.curParallaxY * 0.55 + Math.sin(t * 0.42) * 0.18;
    this.camera.lookAt(this.curParallaxX * 0.6, 4.2 - this.curParallaxY * 0.3, -16);
  }

  private startLoop() {
    const tick = () => {
      if (this.disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
      this.lastTime = now;
      this.elapsed += dt;

      this.update(dt);
      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) {
        const gl = this.renderer.getContext() as WebGL2RenderingContext;
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (this.disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            this.frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            this.frameId = window.setTimeout(tick, 80);
          }
        };
        this.frameId = window.setTimeout(poll, 5);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };
    tick();
  }

  private onResize() {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    window.removeEventListener('resize', this.resizeHandler);
    window.removeEventListener('pointermove', this.pointerHandler);
    this.texturesToDispose.forEach((t) => t.dispose());
    this.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        m.geometry?.dispose();
        if (Array.isArray(m.material)) m.material.forEach((mt) => mt.dispose());
        else m.material?.dispose();
      }
    });
    this.renderer.dispose();
  }
}
