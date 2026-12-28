import * as THREE from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js";
import { saintCoinTexture, saintLogoTexture } from "./saint-logo";

export type IntroHandlers = {
  onComplete: () => void;
  onChime: () => void;
  onWhoosh: () => void;
};

const STATS = [
  { value: "80%", line: "Of the world checked out on autopilot, disengaged from what they build", source: "Gallup 2026" },
  { value: "$10 Trillion", line: "Lost globally every year to disconnection", source: "Gallup 2026" },
  { value: "1 in 5", line: "Feel deeply lonely every single day", source: "Gallup 2026" },
  { value: "6h 38m / day", line: "Glued to screens—over 40% of waking life", source: "DataReportal" },
  { value: "1,200× / day", line: "Switching between scattered apps and tabs", source: "HBR" },
];

const QUOTES = [
  { name: "Steve Jobs", org: "Apple", quote: "Great things in business are never done by one person. They're done by a team of people." },
  { name: "Elon Musk", org: "Tesla & SpaceX", quote: "It's like a sports team—there's a multiplier from how those players work together." },
  { name: "Sam Altman", org: "OpenAI", quote: "We have more unity and commitment and focus than ever before. One team, one mission." },
  { name: "Jamie Dimon", org: "JPMorgan Chase", quote: "We are best when we come together with clear leadership and the will to take on difficult challenges." },
  { name: "Ginni Rometty", org: "IBM", quote: "Never protect your past, never define yourself by a single product—keep moving towards the future." },
];

const HOLD_SHATTER = 0.3;
const HOLD_LAUNCH = 0.85;

function clamp(value: number, min = 0, max = 1): number {
  return Math.min(max, Math.max(min, value));
}

function smooth(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function hash(n: number): number {
  return fract(Math.sin(n * 127.1) * 43758.5453);
}

function fract(n: number): number {
  return n - Math.floor(n);
}

const MONEY_VERT = `
precision highp float;
varying vec2 vUv;
varying float vSeed;
attribute float aSeed;
void main() {
  vUv = uv;
  vSeed = aSeed;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const MONEY_FRAG = `
precision highp float;
varying vec2 vUv;
varying float vSeed;
uniform float uBurn;
uniform float uTime;
uniform sampler2D uMap;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 5; i++) {
    v += a * noise(p);
    p *= 2.07;
    a *= 0.5;
  }
  return v;
}

void main() {
  vec2 uv = vUv;
  float edge = min(min(uv.x, 1.0 - uv.x), min(uv.y, 1.0 - uv.y));
  float interior = smoothstep(0.0, 0.22, edge);
  float n = fbm(uv * 6.4 + vSeed * 8.0 + uTime * 0.05);
  float field = interior * 0.78 + n * 0.34;
  float threshold = uBurn * 1.22;
  if (uBurn > 0.04 && field < threshold - 0.035) discard;
  vec3 paper = texture2D(uMap, uv).rgb;
  float rim = 0.0;
  if (uBurn > 0.03) {
    rim = smoothstep(threshold - 0.12, threshold - 0.015, field) * (1.0 - smoothstep(threshold, threshold + 0.16, field));
  }
  vec3 ember = vec3(1.0, 0.48, 0.12);
  vec3 charred = mix(paper, vec3(0.12, 0.06, 0.03), rim * 0.72 + uBurn * 0.08);
  vec3 color = charred + ember * rim * 2.8 + vec3(1.0, 0.82, 0.42) * rim * rim * 1.4;
  gl_FragColor = vec4(color, 1.0);
}
`;

const STRIP_VERT = `
precision highp float;
attribute float aStrip;
uniform float uShred;
uniform float uTime;
varying vec2 vUv;
varying float vStrip;
void main() {
  vUv = uv;
  vStrip = aStrip;
  vec3 pos = position;
  float t = clamp(uShred * 1.45 - aStrip * 0.055, 0.0, 1.0);
  float ang = t * (0.35 + aStrip * 0.04);
  float c = cos(ang);
  float s = sin(ang);
  pos.xy = mat2(c, -s, s, c) * pos.xy;
  pos.x += t * (0.08 + aStrip * 0.035);
  pos.y -= t * t * (0.72 + aStrip * 0.08);
  pos.z += sin(uTime * 1.6 + aStrip) * t * 0.35 + t * aStrip * 0.03;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
}
`;

const STRIP_FRAG = `
precision highp float;
varying vec2 vUv;
varying float vStrip;
uniform sampler2D uMap;
void main() {
  vec4 tex = texture2D(uMap, vUv);
  gl_FragColor = tex;
}
`;

const LOGO_VERT = `
precision highp float;
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const LOGO_FRAG = `
precision highp float;
varying vec2 vUv;
uniform sampler2D uMap;
uniform float uOpacity;
void main() {
  float a = texture2D(uMap, vUv).a;
  float ax = texture2D(uMap, vUv + vec2(0.0055, 0.0)).a;
  float ay = texture2D(uMap, vUv + vec2(0.0, 0.012)).a;
  float edge = clamp(abs(a - ax) + abs(a - ay), 0.0, 1.0);
  float glow = smoothstep(0.03, 0.32, edge);
  float body = smoothstep(0.18, 0.72, a) * 0.28;
  float alpha = max(glow, body) * uOpacity;
  if (alpha < 0.028) discard;
  vec3 ice = vec3(0.824, 0.878, 0.941);
  vec3 white = vec3(1.0);
  gl_FragColor = vec4(mix(ice, white, glow), alpha);
}
`;

type Finger = { group: THREE.Group; joints: THREE.Object3D[] };

export class GenesisIntro {
  private readonly canvas: HTMLCanvasElement;
  private readonly root: HTMLElement;
  private readonly handlers: IntroHandlers;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(42, 1, 0.1, 220);
  private readonly clock = new THREE.Clock();
  private readonly pointer = new THREE.Vector2(0.5, 0.5);
  private readonly pointerLight = new THREE.PointLight(0xe8f1fa, 5.4, 16);
  private readonly genesis = new THREE.Group();
  private readonly storm = new THREE.Group();
  private readonly chaos = new THREE.Group();
  private readonly tunnel = new THREE.Group();
  private readonly tunnelRings: THREE.Mesh[] = [];
  private readonly clouds = new THREE.Group();
  private readonly leftHand: THREE.Group;
  private readonly rightHand: THREE.Group;
  private readonly slamHand: THREE.Group;
  private readonly slamReflection: THREE.Group;
  private readonly leftFingers: Finger[] = [];
  private readonly rightFingers: Finger[] = [];
  private readonly slamFingers: Finger[] = [];
  private readonly slamReflectionFingers: Finger[] = [];
  private readonly coins: THREE.Group[] = [];
  private readonly petals: THREE.InstancedMesh;
  private readonly shards: THREE.Object3D[] = [];
  private readonly bills: THREE.Mesh[] = [];
  private readonly sparks: THREE.Points;
  private readonly lightning: THREE.Group[] = [];
  private readonly strips: THREE.Mesh[] = [];
  private readonly equations: THREE.Object3D[] = [];
  private readonly windows: THREE.Mesh[] = [];
  private readonly cloudPuffs: THREE.Mesh[] = [];
  private readonly moneyMat: THREE.ShaderMaterial;
  private readonly glass: THREE.Mesh;
  private readonly genesisWord: THREE.Mesh;
  private readonly shockwave: THREE.Mesh;
  private readonly copy: HTMLElement;
  private readonly notes: HTMLElement;
  private readonly hold: HTMLButtonElement;
  private readonly holdFill: HTMLElement;
  private target = 0;
  private progress = 0;
  private running = false;
  private finished = false;
  private shattered = false;
  private launched = false;
  private holding = false;
  private holdStarted = 0;
  private holdTimer = 0;
  private holdCharge = 0;
  private holdMode: "shatter" | "launch" | null = null;
  private lastTouchY = 0;
  private typed = "";
  private beat = "";
  private readonly mobile = window.innerWidth < 768;

  constructor(canvas: HTMLCanvasElement, root: HTMLElement, handlers: IntroHandlers) {
    this.canvas = canvas;
    this.root = root;
    this.handlers = handlers;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: !this.mobile, alpha: false });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, this.mobile ? 1 : 1.35));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.scene.background = new THREE.Color(0x121418);
    this.scene.fog = new THREE.FogExp2(0x1a222c, 0.018);

    this.leftHand = new THREE.Group();
    this.rightHand = new THREE.Group();
    this.slamHand = new THREE.Group();
    this.slamReflection = new THREE.Group();
    void this.loadRealisticHands();
    this.petals = this.createPetals();
    this.sparks = this.createSparks();
    const billMap = new THREE.CanvasTexture(this.billTexture());
    billMap.colorSpace = THREE.SRGBColorSpace;
    this.moneyMat = new THREE.ShaderMaterial({
      uniforms: { uBurn: { value: 0 }, uTime: { value: 0 }, uMap: { value: billMap } },
      vertexShader: MONEY_VERT,
      fragmentShader: MONEY_FRAG,
      side: THREE.DoubleSide,
      toneMapped: false,
    });
    this.glass = new THREE.Mesh(
      new THREE.PlaneGeometry(6.4, 3.8),
      new THREE.MeshPhysicalMaterial({
        color: 0xd2e0f0,
        metalness: 0.04,
        roughness: 0.08,
        transparent: true,
        opacity: 0.34,
        transmission: 0.15,
        thickness: 0.35,
        side: THREE.DoubleSide,
      }),
    );
    const wordMap = new THREE.CanvasTexture(this.wordTexture("GENESIS"));
    wordMap.colorSpace = THREE.SRGBColorSpace;
    this.genesisWord = new THREE.Mesh(
      new THREE.PlaneGeometry(3.6, 0.78),
      new THREE.MeshBasicMaterial({ map: wordMap, transparent: true, depthWrite: false }),
    );
    this.shockwave = new THREE.Mesh(
      new THREE.RingGeometry(0.2, 0.34, 48),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, side: THREE.DoubleSide }),
    );

    this.copy = document.createElement("div");
    this.copy.className = "intro-copy";
    this.notes = document.createElement("div");
    this.notes.className = "intro-notes hidden";
    this.hold = document.createElement("button");
    this.hold.type = "button";
    this.hold.className = "intro-hold hidden";
    const holdFill = document.createElement("span");
    holdFill.className = "intro-hold-fill";
    const holdLabel = document.createElement("span");
    holdLabel.className = "intro-hold-label";
    holdLabel.textContent = "Tap & Hold";
    this.hold.append(holdFill, holdLabel);
    this.holdFill = holdFill;
    this.root.append(this.copy, this.notes, this.hold);

    this.buildScene();
    this.bind();
    this.resize();
  }

  start(): void {
    if (this.running || this.finished) return;
    this.running = true;
    this.root.classList.remove("hidden");
    this.canvas.classList.remove("hidden");
    document.body.classList.add("intro");
    this.clock.start();
    this.renderer.setAnimationLoop(this.tick);
  }

  skip(): void {
    this.finish();
  }

  private finish(): void {
    if (this.finished) return;
    this.finished = true;
    this.running = false;
    this.renderer.setAnimationLoop(null);
    this.root.classList.add("hidden");
    this.canvas.classList.add("hidden");
    document.body.classList.remove("intro");
    this.handlers.onComplete();
  }

  private buildScene(): void {
    const hemi = new THREE.HemisphereLight(0xd2e0f0, 0x1a222c, 0.95);
    const key = new THREE.DirectionalLight(0xf4f8fc, 1.7);
    key.position.set(2.4, 6.2, 6.4);
    const rim = new THREE.DirectionalLight(0xe8f1fa, 2.35);
    rim.position.set(-4.6, 2.8, -2.2);
    const fill = new THREE.DirectionalLight(0xe8d2c4, 0.55);
    fill.position.set(0.4, 1.1, 5.2);
    const skinWarm = new THREE.PointLight(0xffd2b4, 2.4, 9, 2);
    skinWarm.position.set(0, 1.1, 4.4);
    this.scene.add(hemi, key, rim, fill, skinWarm, this.pointerLight);

    const lake = new Reflector(new THREE.CircleGeometry(70, 72), {
      clipBias: 0.003,
      textureWidth: this.mobile ? 256 : 768,
      textureHeight: this.mobile ? 256 : 768,
      color: 0x2a3846,
    });
    lake.rotation.x = -Math.PI / 2;
    lake.position.y = -1.18;
    const shore = new THREE.Mesh(
      new THREE.CircleGeometry(90, 48),
      new THREE.MeshStandardMaterial({ color: 0x243140, roughness: 0.9, metalness: 0.05 }),
    );
    shore.rotation.x = -Math.PI / 2;
    shore.position.y = -1.28;
    this.genesis.add(shore, lake);

    const pillarMat = new THREE.MeshStandardMaterial({ color: 0x4e5864, metalness: 0.48, roughness: 0.26 });
    const edgeMat = new THREE.MeshStandardMaterial({
      color: 0xd2e0f0,
      metalness: 0.22,
      roughness: 0.2,
      emissive: 0xd2e0f0,
      emissiveIntensity: 0.42,
    });
    for (const x of [-5.1, 5.1]) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.05, 16.4, 1.05), pillarMat);
      pillar.position.set(x, 6.9, -5.2);
      const edge = new THREE.Mesh(new THREE.BoxGeometry(0.07, 16.4, 1.12), edgeMat);
      edge.position.set(x + (x < 0 ? 0.54 : -0.54), 6.9, -5.2);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.16, 1.42), edgeMat);
      cap.position.set(x, 15.15, -5.2);
      this.genesis.add(pillar, edge, cap);
    }

    const mistMat = new THREE.MeshBasicMaterial({ color: 0xd2e0f0, transparent: true, opacity: 0.07, depthWrite: false });
    for (let i = 0; i < 8; i += 1) {
      const mist = new THREE.Mesh(new THREE.PlaneGeometry(12 + i * 0.6, 1.15), mistMat);
      mist.position.set((hash(i) - 0.5) * 5, -0.98 + i * 0.05, -1.2 - i * 0.35);
      this.genesis.add(mist);
    }

    const petalBloom = new THREE.MeshStandardMaterial({ color: 0xe7b7c0, roughness: 0.48 });
    const iceBloom = new THREE.MeshStandardMaterial({ color: 0xd2e0f0, roughness: 0.42 });
    const stemMat = new THREE.MeshStandardMaterial({ color: 0x3d5a44, roughness: 0.8 });
    for (let i = 0; i < (this.mobile ? 24 : 42); i += 1) {
      const flower = new THREE.Group();
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.026, 0.62, 5), stemMat);
      stem.position.y = 0.31;
      flower.add(stem);
      const bloomMat = i % 2 ? petalBloom : iceBloom;
      for (let p = 0; p < 5; p += 1) {
        const petal = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), bloomMat);
        const angle = (p / 5) * Math.PI * 2;
        petal.position.set(Math.cos(angle) * 0.07, 0.64, Math.sin(angle) * 0.07);
        petal.scale.set(1.15, 0.45, 0.8);
        flower.add(petal);
      }
      const heart = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), iceBloom);
      heart.position.y = 0.64;
      flower.add(heart);
      flower.position.set((hash(i + 2) - 0.5) * 13, -1.16, 0.4 + hash(i + 9) * 5.2);
      this.genesis.add(flower);
    }

    this.leftHand.position.set(-1.58, 0.16, 2.2);
    this.leftHand.rotation.set(0.1, 0.34, -0.46);
    this.leftHand.scale.setScalar(1.12);
    this.rightHand.position.set(1.58, 0.16, 2.2);
    this.rightHand.rotation.set(0.1, -0.34, 0.46);
    this.rightHand.scale.setScalar(1.12);
    this.poseReach(this.leftHand, 0.18);
    this.poseReach(this.rightHand, 0.18);
    this.genesisWord.position.set(0, 1.42, 2.15);
    this.genesis.add(this.leftHand, this.rightHand, this.genesisWord, this.petals);

    const coinMap = new THREE.CanvasTexture(saintCoinTexture(256));
    coinMap.colorSpace = THREE.SRGBColorSpace;
    const coinMetal = new THREE.MeshStandardMaterial({ color: 0x8d97a4, metalness: 0.82, roughness: 0.28 });
    const coinFace = new THREE.MeshBasicMaterial({ map: coinMap });
    for (let i = 0; i < (this.mobile ? 7 : 11); i += 1) {
      const coin = new THREE.Group();
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.05, 36), coinMetal);
      body.rotation.x = Math.PI / 2;
      const face = new THREE.Mesh(new THREE.CircleGeometry(0.285, 36), coinFace);
      face.position.z = 0.028;
      const back = face.clone();
      back.position.z = -0.028;
      back.rotation.y = Math.PI;
      coin.add(body, face, back);
      this.coins.push(coin);
      this.genesis.add(coin);
    }

    this.glass.position.set(0, 1.15, 2.35);
    this.storm.add(this.glass, this.shockwave);
    this.shockwave.position.set(0, 1.15, 2.4);
    this.slamHand.position.set(0.02, 3.4, 3.15);
    this.slamHand.rotation.set(2.35, 0.18, 0.08);
    this.slamHand.scale.setScalar(1.62);
    this.poseFist(this.slamHand);
    this.poseFist(this.slamReflection);
    this.slamReflection.scale.set(1.35, -1.35, 1.35);
    this.slamReflection.traverse((node) => {
      const mesh = node as THREE.Mesh;
      if (mesh.isMesh) {
        const material = (mesh.material as THREE.Material).clone();
        material.transparent = true;
        material.opacity = 0.28;
        mesh.material = material;
      }
    });
    this.storm.add(this.slamHand, this.slamReflection);

    const shardMat = new THREE.MeshPhysicalMaterial({
      color: 0xe7f1fa,
      metalness: 0.12,
      roughness: 0.02,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      clearcoat: 1,
    });
    for (let i = 0; i < (this.mobile ? 18 : 28); i += 1) {
      const shard = new THREE.Mesh(new THREE.TetrahedronGeometry(0.34 + hash(i) * 0.48), shardMat);
      shard.visible = false;
      shard.userData.spin = new THREE.Vector3(hash(i + 1) - 0.5, hash(i + 2) - 0.5, hash(i + 3) - 0.5);
      shard.userData.dir = new THREE.Vector3((hash(i + 4) - 0.5) * 1.4, (hash(i + 5) - 0.2) * 0.9, (hash(i + 6) - 0.35) * 0.8);
      this.shards.push(shard);
      this.storm.add(shard);
    }
    const statSlots = [
      [-2.7, 2.35, 1.6],
      [2.7, 2.35, 1.6],
      [-2.9, 0.55, 1.8],
      [2.9, 0.55, 1.8],
      [0, 3.15, 1.4],
    ];
    STATS.forEach((stat, index) => {
      const plate = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: this.statTexture(stat), transparent: true, depthWrite: false }),
      );
      plate.scale.set(2.35, 1.1, 1);
      plate.visible = false;
      plate.userData.spin = new THREE.Vector3(0, 0, 0);
      plate.userData.slot = new THREE.Vector3(...statSlots[index]);
      plate.userData.stat = true;
      this.shards.push(plate);
      this.storm.add(plate);
    });

    for (let i = 0; i < 6; i += 1) {
      const bolt = new THREE.Group();
      const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0 });
      for (let s = 0; s < 8; s += 1) {
        const seg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1, 0.12), mat);
        bolt.add(seg);
      }
      bolt.userData.mat = mat;
      this.lightning.push(bolt);
      this.storm.add(bolt);
    }

    const cloudMat = new THREE.MeshStandardMaterial({ color: 0x2c2422, roughness: 1, metalness: 0, transparent: true, opacity: 0.86 });
    const emberCloud = new THREE.MeshStandardMaterial({
      color: 0x5a3424,
      roughness: 1,
      metalness: 0,
      transparent: true,
      opacity: 0.72,
      emissive: 0x6a3018,
      emissiveIntensity: 0.18,
    });
    for (let i = 0; i < 16; i += 1) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(1.8 + hash(i) * 1.7, 12, 10), i % 3 === 0 ? emberCloud : cloudMat);
      puff.position.set((hash(i + 3) - 0.5) * 18, 3.4 + hash(i + 7) * 4.2, -5.5 - hash(i) * 5);
      this.storm.add(puff);
    }

    const titles = ["Inbox", "Checkout", "Feed", "Docs", "Cart", "Alerts", "Bookmarks", "Tabs"];
    for (let i = 0; i < (this.mobile ? 8 : 12); i += 1) {
      const map = new THREE.CanvasTexture(this.browserTexture(titles[i % titles.length], i));
      map.colorSpace = THREE.SRGBColorSpace;
      const win = new THREE.Mesh(
        new THREE.PlaneGeometry(2.3, 1.45),
        new THREE.MeshBasicMaterial({ map, transparent: true, side: THREE.DoubleSide }),
      );
      win.position.set((hash(i) - 0.5) * 8.5, (hash(i + 3) - 0.5) * 4.2, -1.2 - hash(i + 5) * 4);
      win.rotation.set((hash(i + 2) - 0.5) * 0.18, (hash(i + 4) - 0.5) * 0.28, (hash(i + 6) - 0.5) * 0.16);
      win.userData.base = win.position.clone();
      this.windows.push(win);
      this.chaos.add(win);
    }

    for (let i = 0; i < (this.mobile ? 12 : 20); i += 1) {
      const geo = new THREE.PlaneGeometry(2.25, 1.05);
      geo.setAttribute("aSeed", new THREE.BufferAttribute(new Float32Array(4).fill(hash(i + 11)), 1));
      const bill = new THREE.Mesh(geo, this.moneyMat);
      bill.position.set((hash(i) - 0.5) * 9, (hash(i + 2) - 0.5) * 4.4, -i * 0.28);
      bill.rotation.set((hash(i + 1) - 0.5) * 0.22, (hash(i + 4) - 0.5) * 0.28, (hash(i + 7) - 0.5) * 0.18);
      bill.userData.baseY = bill.position.y;
      bill.userData.baseX = bill.position.x;
      this.bills.push(bill);
      this.chaos.add(bill);
    }
    this.chaos.add(this.sparks);

    const cert = this.certificateTexture();
    const stripCount = 18;
    for (let i = 0; i < stripCount; i += 1) {
      const geo = new THREE.PlaneGeometry(4.2 / stripCount, 2.6);
      const uv = geo.getAttribute("uv") as THREE.BufferAttribute;
      const u0 = i / stripCount;
      const u1 = (i + 1) / stripCount;
      uv.setXY(0, u0, 1);
      uv.setXY(1, u1, 1);
      uv.setXY(2, u0, 0);
      uv.setXY(3, u1, 0);
      uv.needsUpdate = true;
      geo.setAttribute("aStrip", new THREE.BufferAttribute(new Float32Array(4).fill(i), 1));
      const strip = new THREE.Mesh(
        geo,
        new THREE.ShaderMaterial({
          uniforms: { uShred: { value: 0 }, uTime: { value: 0 }, uMap: { value: cert } },
          vertexShader: STRIP_VERT,
          fragmentShader: STRIP_FRAG,
          side: THREE.DoubleSide,
        }),
      );
      strip.position.set(-2.1 + (i + 0.5) * (4.2 / stripCount), 1.45, 0.55);
      this.strips.push(strip);
      this.chaos.add(strip);
    }

    const formulas = ["∇·E = ρ/ε0", "e^{iπ}+1=0", "F=ma", "∫ e^{-x²} dx", "λ = h/p", "A x = λ x", "∂ψ/∂t", "Σ 1/n²", "∇×B", "Δx Δp"];
    for (let i = 0; i < (this.mobile ? 12 : 18); i += 1) {
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.formulaTexture(formulas[i % formulas.length]), transparent: true }));
      sprite.scale.set(2.6, 0.82, 1);
      sprite.position.set((hash(i) - 0.5) * 7.5, (hash(i + 4) - 0.5) * 3.6, -2 - i * 1.55);
      sprite.userData.z0 = sprite.position.z;
      this.equations.push(sprite);
      this.chaos.add(sprite);
    }
    const wireMat = new THREE.LineBasicMaterial({ color: 0xd2e0f0, transparent: true, opacity: 0.78 });
    for (let i = 0; i < 10; i += 1) {
      const wire = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.15, 1.15, 1.15)), wireMat);
      wire.position.set((hash(i + 8) - 0.5) * 6.2, (hash(i + 3) - 0.5) * 2.8, -3 - i * 1.7);
      wire.userData.z0 = wire.position.z;
      this.equations.push(wire);
      this.chaos.add(wire);
    }
    for (let i = 0; i < 4; i += 1) {
      const grid = new THREE.GridHelper(4.2, 8, 0xd2e0f0, 0x8aa0b4);
      grid.position.set((i - 1.5) * 1.6, -0.4, -4 - i * 2.2);
      grid.userData.z0 = grid.position.z;
      this.equations.push(grid);
      this.chaos.add(grid);
    }

    const logoMap = new THREE.CanvasTexture(saintLogoTexture(1400, 420));
    logoMap.colorSpace = THREE.SRGBColorSpace;
    logoMap.needsUpdate = true;
    const logoMat = (opacity: number) =>
      new THREE.ShaderMaterial({
        uniforms: { uMap: { value: logoMap }, uOpacity: { value: opacity } },
        vertexShader: LOGO_VERT,
        fragmentShader: LOGO_FRAG,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      });
    const mouth = new THREE.Mesh(new THREE.PlaneGeometry(6.1, 1.84), logoMat(0.96));
    mouth.position.set(0, 1.52, 1.35);
    this.tunnel.add(mouth);
    const cavity = new THREE.Mesh(
      new THREE.PlaneGeometry(18, 8),
      new THREE.MeshBasicMaterial({ color: 0x0b0d10, transparent: true, opacity: 0.72, depthWrite: false }),
    );
    cavity.position.set(0, 1.52, -22);
    this.tunnel.add(cavity);
    const ringCount = this.mobile ? 14 : 20;
    for (let i = 0; i < ringCount; i += 1) {
      const scale = 1.08 + i * 0.075;
      const ring = new THREE.Mesh(new THREE.PlaneGeometry(6.1 * scale, 1.84 * scale), logoMat(0.62 - i * 0.018));
      ring.position.set(0, 1.52, 0.55 - i * 1.28);
      ring.userData.z0 = ring.position.z;
      this.tunnelRings.push(ring);
      this.tunnel.add(ring);
    }

    const mist = new THREE.MeshStandardMaterial({ color: 0xf4f8fc, roughness: 1, transparent: true, opacity: 0.9 });
    const shade = new THREE.MeshStandardMaterial({ color: 0xc5d4e2, roughness: 1, transparent: true, opacity: 0.82 });
    const puffCount = this.mobile ? 28 : 48;
    for (let i = 0; i < puffCount; i += 1) {
      const cluster = new THREE.Group();
      const base = new THREE.Vector3((hash(i + 1) - 0.5) * 26, -0.35 + hash(i + 2) * 1.8, 3 - hash(i + 3) * 16);
      for (let p = 0; p < 4; p += 1) {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(1.5 + hash(i + p) * 1.8, 12, 10), p % 2 ? mist : shade);
        puff.position.set((hash(i + p + 4) - 0.5) * 2.4, (hash(i + p + 8) - 0.5) * 0.9, (hash(i + p + 2) - 0.5) * 1.8);
        puff.scale.set(1.35, 0.72, 1.15);
        cluster.add(puff);
        this.cloudPuffs.push(puff);
      }
      cluster.position.copy(base);
      cluster.userData.base = base.clone();
      this.clouds.add(cluster);
    }

    this.scene.add(this.genesis, this.storm, this.chaos, this.tunnel, this.clouds);
    this.storm.visible = false;
    this.chaos.visible = false;
    this.tunnel.visible = false;
    this.clouds.visible = false;
  }

  private sculptPalm(): THREE.BufferGeometry {
    const geo = new THREE.SphereGeometry(0.4, 40, 30);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i += 1) {
      let x = pos.getX(i) * 1.32;
      let y = pos.getY(i) * 0.96;
      let z = pos.getZ(i) * 0.32;
      if (y > 0.1) {
        y *= 0.94;
        z += 0.018 * (1 - Math.min(1, Math.abs(x) / 0.46));
      }
      if (y < -0.06) {
        const taper = clamp((-y - 0.06) / 0.34);
        x *= 1 - taper * 0.4;
        z *= 1 - taper * 0.12;
      }
      if (z > 0.015) z *= 0.8;
      pos.setXYZ(i, x, y, z);
    }
    geo.computeVertexNormals();
    return geo;
  }

  private createHand(side: number, fingers: Finger[]): THREE.Group {
    const group = new THREE.Group();
    const skin = new THREE.MeshPhysicalMaterial({
      color: 0xc99678,
      roughness: 0.42,
      metalness: 0.0,
      sheen: 0.78,
      sheenColor: new THREE.Color(0xf3cbb6),
      sheenRoughness: 0.34,
      clearcoat: 0.12,
      clearcoatRoughness: 0.55,
      emissive: 0xd2e0f0,
      emissiveIntensity: 0.045,
    });
    const deep = new THREE.MeshPhysicalMaterial({
      color: 0xb57d62,
      roughness: 0.48,
      metalness: 0.0,
      sheen: 0.46,
      sheenColor: new THREE.Color(0xe8b49a),
    });
    const nailMat = new THREE.MeshPhysicalMaterial({
      color: 0xf2d5c8,
      roughness: 0.2,
      metalness: 0.02,
      clearcoat: 0.72,
      clearcoatRoughness: 0.18,
    });
    const palm = new THREE.Mesh(this.sculptPalm(), skin);
    const thenar = new THREE.Mesh(new THREE.SphereGeometry(0.16, 24, 18), skin);
    thenar.scale.set(0.78, 1.18, 0.5);
    thenar.position.set(side * 0.17, -0.03, 0.015);
    const hypothenar = new THREE.Mesh(new THREE.SphereGeometry(0.12, 20, 14), skin);
    hypothenar.scale.set(0.7, 1.05, 0.48);
    hypothenar.position.set(side * -0.18, -0.04, 0.01);
    const heel = new THREE.Mesh(new THREE.SphereGeometry(0.17, 22, 16), skin);
    heel.scale.set(1.08, 0.62, 0.42);
    heel.position.set(0, -0.2, 0.0);
    const wrist = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.28, 10, 18), skin);
    wrist.position.set(0, -0.44, -0.01);
    wrist.scale.set(1.05, 1, 0.82);
    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.118, 0.94, 10, 18), skin);
    forearm.position.set(0, -1.1, -0.03);
    forearm.scale.set(1.08, 1, 0.86);
    const web = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.42, 6, 12), skin);
    web.rotation.z = Math.PI / 2;
    web.position.set(0, 0.2, 0.01);
    web.scale.set(1, 1, 0.7);
    group.add(palm, thenar, hypothenar, heel, wrist, forearm, web);

    const lengths = [0.42, 0.52, 0.48, 0.36];
    const radii = [0.062, 0.068, 0.062, 0.054];
    const spreads = [-0.22, -0.074, 0.074, 0.21];
    for (let i = 0; i < 4; i += 1) {
      const finger = new THREE.Group();
      finger.position.set(side * spreads[i], 0.22, 0.012);
      finger.rotation.z = side * (i - 1.5) * -0.035;
      const knuckle = new THREE.Mesh(new THREE.SphereGeometry(radii[i] * 1.08, 16, 12), deep);
      knuckle.scale.set(1.02, 0.78, 0.86);
      const proximal = new THREE.Mesh(new THREE.CapsuleGeometry(radii[i], lengths[i] * 0.56, 8, 16), skin);
      proximal.position.y = lengths[i] * 0.36;
      proximal.scale.set(1.02, 1, 0.78);
      const middle = new THREE.Group();
      middle.position.y = lengths[i] * 0.68;
      const midKnuckle = new THREE.Mesh(new THREE.SphereGeometry(radii[i] * 0.9, 14, 10), skin);
      midKnuckle.scale.set(1, 0.74, 0.8);
      const midBone = new THREE.Mesh(new THREE.CapsuleGeometry(radii[i] * 0.86, lengths[i] * 0.36, 8, 14), skin);
      midBone.position.y = lengths[i] * 0.22;
      midBone.scale.set(1, 1, 0.76);
      const distal = new THREE.Group();
      distal.position.y = lengths[i] * 0.46;
      const tip = new THREE.Mesh(new THREE.CapsuleGeometry(radii[i] * 0.7, lengths[i] * 0.26, 8, 14), skin);
      tip.position.y = lengths[i] * 0.15;
      tip.scale.set(1, 1, 0.74);
      const nail = new THREE.Mesh(new THREE.SphereGeometry(radii[i] * 0.62, 12, 10), nailMat);
      nail.scale.set(1.05, 0.32, 0.62);
      nail.position.set(0, lengths[i] * 0.26, radii[i] * 0.42);
      distal.add(tip, nail);
      middle.add(midKnuckle, midBone, distal);
      finger.add(knuckle, proximal, middle);
      group.add(finger);
      fingers.push({ group: finger, joints: [finger, middle, distal] });
    }

    const thumb = new THREE.Group();
    thumb.position.set(side * 0.28, -0.02, 0.06);
    thumb.rotation.z = side * -1.02;
    thumb.rotation.y = side * 0.48;
    const thumbBase = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.22, 8, 16), skin);
    thumbBase.position.y = 0.12;
    thumbBase.scale.set(1.05, 1, 0.8);
    const thumbJoint = new THREE.Group();
    thumbJoint.position.y = 0.28;
    const thumbTip = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.16, 8, 14), skin);
    thumbTip.position.y = 0.1;
    thumbTip.scale.set(1, 1, 0.78);
    const thumbNail = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), nailMat);
    thumbNail.scale.set(1.05, 0.34, 0.62);
    thumbNail.position.set(0, 0.17, 0.026);
    thumbJoint.add(thumbTip, thumbNail);
    thumb.add(thumbBase, thumbJoint);
    group.add(thumb);
    fingers.push({ group: thumb, joints: [thumb, thumbJoint] });
    return group;
  }

  private createPetals(): THREE.InstancedMesh {
    const count = this.mobile ? 56 : 100;
    const mesh = new THREE.InstancedMesh(
      new THREE.CircleGeometry(0.085, 10),
      new THREE.MeshStandardMaterial({ color: 0xd98996, roughness: 0.48, side: THREE.DoubleSide }),
      count,
    );
    const dummy = new THREE.Object3D();
    for (let i = 0; i < count; i += 1) {
      dummy.position.set((hash(i) - 0.5) * 12, 2 + hash(i + 3) * 6, (hash(i + 5) - 0.5) * 8);
      dummy.rotation.set(hash(i + 1) * 3, hash(i + 2) * 3, hash(i + 4) * 3);
      dummy.scale.set(1, 0.62, 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    return mesh;
  }

  private createSparks(): THREE.Points {
    const count = this.mobile ? 120 : 220;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      positions[i * 3] = (hash(i) - 0.5) * 11;
      positions[i * 3 + 1] = (hash(i + 2) - 0.5) * 6.5;
      positions[i * 3 + 2] = (hash(i + 4) - 0.5) * 8;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    return new THREE.Points(
      geo,
      new THREE.PointsMaterial({
        color: 0xffc078,
        size: 0.09,
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
  }

  private wordTexture(text: string): HTMLCanvasElement {
    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = 220;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.clearRect(0, 0, 1024, 220);
      ctx.fillStyle = "#ffffff";
      ctx.font = "700 120px Avenir Next, Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.shadowColor = "#d2e0f0";
      ctx.shadowBlur = 28;
      ctx.fillText(text, 512, 110);
    }
    return canvas;
  }

  private statTexture(stat: (typeof STATS)[number]): THREE.CanvasTexture {
    const canvas = document.createElement("canvas");
    canvas.width = 640;
    canvas.height = 300;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.fillStyle = "rgba(18, 20, 24, 0.72)";
      ctx.fillRect(0, 0, 640, 300);
      ctx.strokeStyle = "#d2e0f0";
      ctx.lineWidth = 8;
      ctx.strokeRect(10, 10, 620, 280);
      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "center";
      ctx.font = "700 64px Avenir Next, Segoe UI, sans-serif";
      ctx.fillText(stat.value, 320, 100);
      ctx.fillStyle = "#d2e0f0";
      ctx.font = "26px Avenir Next, Segoe UI, sans-serif";
      this.wrapText(ctx, stat.line, 320, 168, 560, 32);
      ctx.font = "20px Avenir Next, Segoe UI, sans-serif";
      ctx.fillText(stat.source, 320, 258);
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }

  private wrapText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxWidth: number, lineHeight: number): void {
    const words = text.split(" ");
    let line = "";
    let cursor = y;
    for (const word of words) {
      const next = line ? `${line} ${word}` : word;
      if (ctx.measureText(next).width > maxWidth && line) {
        ctx.fillText(line, x, cursor);
        line = word;
        cursor += lineHeight;
      } else {
        line = next;
      }
    }
    if (line) ctx.fillText(line, x, cursor);
  }

  private certificateTexture(): THREE.CanvasTexture {
    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = 640;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.fillStyle = "#f4efe4";
      ctx.fillRect(0, 0, 1024, 640);
      ctx.strokeStyle = "#363c46";
      ctx.lineWidth = 12;
      ctx.strokeRect(28, 28, 968, 584);
      ctx.strokeStyle = "#8aa0b4";
      ctx.lineWidth = 3;
      ctx.strokeRect(48, 48, 928, 544);
      ctx.fillStyle = "#121418";
      ctx.textAlign = "center";
      ctx.font = "28px Georgia, serif";
      ctx.fillText("CERTIFICATE OF THE SCATTERED AGE", 512, 150);
      ctx.font = "italic 108px 'Snell Roundhand', 'Segoe Script', 'Apple Chancery', 'Palatino Linotype', cursive";
      ctx.fillText("Status Quo", 512, 300);
      ctx.font = "28px Georgia, serif";
      ctx.fillText("Issued to every disconnected feed", 512, 400);
      ctx.font = "22px Georgia, serif";
      ctx.fillText("Saint Industry  ·  One connected world", 512, 500);
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }

  private formulaTexture(text: string): THREE.CanvasTexture {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 160;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.clearRect(0, 0, 512, 160);
      ctx.fillStyle = "#d2e0f0";
      ctx.font = "700 54px Georgia, serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.shadowColor = "#ffffff";
      ctx.shadowBlur = 12;
      ctx.fillText(text, 256, 80);
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }

  private billTexture(): HTMLCanvasElement {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 240;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.fillStyle = "#d7e4d4";
      ctx.fillRect(0, 0, 512, 240);
      ctx.strokeStyle = "#2f4a38";
      ctx.lineWidth = 10;
      ctx.strokeRect(12, 12, 488, 216);
      ctx.strokeStyle = "#8aa0b4";
      ctx.lineWidth = 2;
      ctx.strokeRect(24, 24, 464, 192);
      ctx.fillStyle = "#1d3326";
      ctx.font = "700 42px Georgia, serif";
      ctx.fillText("SAINT", 40, 70);
      ctx.font = "700 64px Georgia, serif";
      ctx.fillText("100", 360, 78);
      ctx.beginPath();
      ctx.arc(256, 128, 42, 0, Math.PI * 2);
      ctx.strokeStyle = "#363c46";
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = "#363c46";
      ctx.font = "22px Georgia, serif";
      ctx.textAlign = "center";
      ctx.fillText("ONE WORLD", 256, 136);
      ctx.textAlign = "left";
      ctx.font = "18px Georgia, serif";
      ctx.fillText("CONNECTED RESERVE", 40, 200);
    }
    return canvas;
  }

  private browserTexture(title: string, seed: number): HTMLCanvasElement {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 320;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.fillStyle = "#1b212a";
      ctx.fillRect(0, 0, 512, 320);
      ctx.fillStyle = "#363c46";
      ctx.fillRect(0, 0, 512, 42);
      ctx.fillStyle = "#d2e0f0";
      for (let i = 0; i < 3; i += 1) {
        ctx.beginPath();
        ctx.arc(22 + i * 18, 21, 5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "#121418";
      ctx.fillRect(90, 10, 280, 22);
      ctx.fillStyle = "#d2e0f0";
      ctx.font = "16px Avenir Next, Segoe UI, sans-serif";
      ctx.fillText(title, 102, 26);
      ctx.fillStyle = "#2a3340";
      for (let i = 0; i < 4; i += 1) ctx.fillRect(16, 58 + i * 28, 70 + ((seed + i) % 3) * 18, 16);
      ctx.fillStyle = "#d2e0f0";
      ctx.fillRect(110, 64, 360, 18);
      ctx.fillStyle = "#8aa0b4";
      for (let i = 0; i < 6; i += 1) ctx.fillRect(110, 100 + i * 28, 280 + ((seed * 13 + i * 17) % 80), 12);
      if (seed % 2 === 0) {
        ctx.fillStyle = "rgba(210, 224, 240, 0.92)";
        ctx.fillRect(180, 120, 220, 110);
        ctx.fillStyle = "#121418";
        ctx.font = "18px Avenir Next, Segoe UI, sans-serif";
        ctx.fillText("Allow notifications?", 198, 160);
        ctx.fillStyle = "#363c46";
        ctx.fillRect(198, 184, 80, 26);
        ctx.fillRect(290, 184, 80, 26);
      }
    }
    return canvas;
  }

  private bind(): void {
    window.addEventListener("resize", this.resize);
    window.addEventListener("wheel", this.onWheel, { passive: false });
    window.addEventListener("pointermove", this.onPointer);
    window.addEventListener("touchstart", this.onTouchStart, { passive: false });
    window.addEventListener("touchmove", this.onTouchMove, { passive: false });
    const startHold = (event: Event) => {
      event.preventDefault();
      if (!this.holding) {
        this.holdStarted = performance.now();
        window.clearTimeout(this.holdTimer);
        this.holdTimer = window.setTimeout(() => this.completeHold(), 1100);
      }
      this.holding = true;
    };
    const endHold = () => {
      this.holding = false;
      this.holdStarted = 0;
      window.clearTimeout(this.holdTimer);
    };
    this.hold.addEventListener("pointerdown", startHold);
    this.hold.addEventListener("mousedown", startHold);
    this.hold.addEventListener("touchstart", startHold, { passive: false });
    window.addEventListener("pointerup", endHold);
    window.addEventListener("mouseup", endHold);
    window.addEventListener("touchend", endHold);
  }

  private onWheel = (event: WheelEvent): void => {
    if (!this.running) return;
    event.preventDefault();
    this.nudge(event.deltaY * 0.00062);
  };

  private onTouchStart = (event: TouchEvent): void => {
    if (!this.running) return;
    this.lastTouchY = event.touches[0]?.clientY ?? 0;
  };

  private onTouchMove = (event: TouchEvent): void => {
    if (!this.running) return;
    event.preventDefault();
    const y = event.touches[0]?.clientY ?? this.lastTouchY;
    this.nudge((this.lastTouchY - y) * 0.0022);
    this.lastTouchY = y;
  };

  private onPointer = (event: PointerEvent): void => {
    this.pointer.set(event.clientX / window.innerWidth, 1 - event.clientY / window.innerHeight);
  };

  private nudge(delta: number): void {
    const max = !this.shattered ? HOLD_SHATTER : !this.launched ? HOLD_LAUNCH : 1;
    const next = clamp(this.target + delta, 0, max);
    this.target = delta > 0 ? Math.min(next, this.progress + 0.038) : next;
  }

  private tunnelDistance(): number {
    const aspect = Math.max(0.42, this.camera.aspect);
    const halfFov = Math.tan(THREE.MathUtils.degToRad(this.camera.fov * 0.5));
    const needed = (6.1 * 1.12) / (2 * halfFov * aspect);
    return Math.max(12.2, needed + 1.7);
  }

  private resize = (): void => {
    const width = window.innerWidth;
    const height = window.innerHeight;
    this.camera.aspect = width / Math.max(1, height);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
  };

  private tick = (): void => {
    if (!this.running) return;
    const dt = Math.min(0.05, Math.max(0.001, this.clock.getDelta()));
    const time = this.clock.elapsedTime;
    this.root.dataset.progress = this.progress.toFixed(3);
    this.progress += (this.target - this.progress) * (1 - Math.exp(-dt * 7.5));
    this.updateHold(dt);
    this.updateScene(time);
    this.updateCopy();
    this.renderer.render(this.scene, this.camera);
    if (this.launched && this.progress > 0.992) this.finish();
  };

  private updateHold(dt: number): void {
    const nearShatter = !this.shattered && this.progress >= HOLD_SHATTER - 0.02;
    const nearLaunch = this.shattered && !this.launched && this.progress >= HOLD_LAUNCH - 0.012;
    this.holdMode = nearShatter ? "shatter" : nearLaunch ? "launch" : null;
    this.hold.classList.toggle("hidden", !this.holdMode);
    const label = this.hold.querySelector(".intro-hold-label");
    if (label) label.textContent = this.holdMode === "launch" ? "Click / Hold to Launch" : "Tap & Hold";
    if (this.holdMode && this.holding) {
      this.holdCharge = performance.now() - this.holdStarted >= 1100 ? 1 : clamp((performance.now() - this.holdStarted) / 1100);
    } else if (!this.holding) this.holdCharge = clamp(this.holdCharge - dt * 0.8);
    this.holdFill.style.transform = `scaleX(${this.holdCharge})`;
    this.root.dataset.charge = this.holdCharge.toFixed(2);
    this.root.dataset.holding = this.holding ? "1" : "0";
    const glassMat = this.glass.material as THREE.MeshPhysicalMaterial;
    glassMat.emissive = new THREE.Color(0xd2e0f0);
    glassMat.emissiveIntensity = this.holdMode === "shatter" ? 0.15 + this.holdCharge * 0.85 : 0.08;
    if (this.holdCharge >= 1) this.completeHold();
  }

  private completeHold(): void {
    if (this.holdMode === "shatter" && !this.shattered) {
      this.shattered = true;
      this.holdCharge = 0;
      this.holding = false;
      this.handlers.onWhoosh();
      this.poseFist(this.slamHand);
      this.poseFist(this.slamReflection);
      this.glass.visible = false;
      for (const shard of this.shards) shard.visible = true;
      this.hold.classList.add("hidden");
    }
    if (this.holdMode === "launch" && !this.launched) {
      this.launched = true;
      this.holdCharge = 0;
      this.holding = false;
      this.handlers.onWhoosh();
      this.hold.classList.add("hidden");
    }
  }

  private skinMaterial(transparent = false): THREE.MeshPhysicalMaterial {
    return new THREE.MeshPhysicalMaterial({
      color: 0xd2a07e,
      roughness: 0.38,
      metalness: 0.0,
      sheen: 0.86,
      sheenColor: new THREE.Color(0xf0c2a8),
      sheenRoughness: 0.32,
      clearcoat: 0.08,
      clearcoatRoughness: 0.48,
      emissive: 0xc98468,
      emissiveIntensity: 0.04,
      transparent,
      opacity: transparent ? 0.28 : 1,
    });
  }

  private mountHand(target: THREE.Group, source: THREE.Object3D, side: "L" | "R", ghost: boolean): void {
    const model = source;
    const material = this.skinMaterial(ghost);
    model.traverse((node) => {
      const mesh = node as THREE.SkinnedMesh;
      if (mesh.isMesh) {
        mesh.material = material;
        mesh.castShadow = false;
        mesh.frustumCulled = false;
      }
    });
    model.scale.setScalar(9.4);
    model.rotation.set(Math.PI / 2, side === "L" ? 0.18 : -0.18, side === "L" ? -0.12 : 0.12);
    model.position.set(0, 0.15, 0);
    const bones: Record<string, THREE.Object3D> = {};
    model.traverse((node) => {
      if (!node.name) return;
      bones[node.name] = node;
      node.userData.rest = node.quaternion.clone();
    });
    target.userData.bones = bones;
    target.userData.side = side;
    target.add(model);
  }

  private async loadRealisticHands(): Promise<void> {
    try {
      const loader = new GLTFLoader();
      const [left, right] = await Promise.all([
        loader.loadAsync("/hands/hand_l.gltf"),
        loader.loadAsync("/hands/hand_r.gltf"),
      ]);
      this.mountHand(this.leftHand, left.scene, "L", false);
      this.mountHand(this.rightHand, right.scene, "R", false);
      this.mountHand(this.slamHand, cloneSkinned(right.scene), "R", false);
      this.mountHand(this.slamReflection, cloneSkinned(right.scene), "R", true);
      this.poseReach(this.leftHand, 0.18);
      this.poseReach(this.rightHand, 0.18);
      this.poseFist(this.slamHand);
      this.poseFist(this.slamReflection);
    } catch {
      this.leftHand.add(this.createHand(-1, this.leftFingers));
      this.rightHand.add(this.createHand(1, this.rightFingers));
      this.slamHand.add(this.createHand(1, this.slamFingers));
      this.slamReflection.add(this.createHand(1, this.slamReflectionFingers));
      this.setReach(this.leftFingers, 0.18);
      this.setReach(this.rightFingers, 0.18);
      this.setFist(this.slamFingers, 1);
      this.setFist(this.slamReflectionFingers, 1);
    }
  }

  private curlBone(hand: THREE.Group, name: string, x: number, z = 0): void {
    const bones = hand.userData.bones as Record<string, THREE.Object3D> | undefined;
    const bone = bones?.[name];
    const rest = bone?.userData.rest as THREE.Quaternion | undefined;
    if (!bone || !rest) return;
    bone.quaternion.copy(rest);
    bone.rotateX(x);
    if (z) bone.rotateZ(z);
  }

  private poseReach(hand: THREE.Group, amount: number): void {
    const side = hand.userData.side as "L" | "R" | undefined;
    if (!side) return;
    for (const finger of ["Index", "Middle", "Ring", "Little"]) {
      this.curlBone(hand, `${finger}_Proximal_${side}`, amount * 0.28);
      this.curlBone(hand, `${finger}_Intermediate_${side}`, amount * 0.42);
      this.curlBone(hand, `${finger}_Distal_${side}`, amount * 0.3);
    }
    this.curlBone(hand, `Thumb_Proximal_${side}`, amount * 0.2, side === "L" ? 0.12 : -0.12);
    this.curlBone(hand, `Thumb_Distal_${side}`, amount * 0.22);
  }

  private poseFist(hand: THREE.Group): void {
    const side = hand.userData.side as "L" | "R" | undefined;
    if (!side) return;
    for (const finger of ["Index", "Middle", "Ring", "Little"]) {
      this.curlBone(hand, `${finger}_Proximal_${side}`, 0.15, 1.45);
      this.curlBone(hand, `${finger}_Intermediate_${side}`, 0.1, 1.55);
      this.curlBone(hand, `${finger}_Distal_${side}`, 0.1, 1.2);
    }
    this.curlBone(hand, `Thumb_Metacarpal_${side}`, 0.35, side === "L" ? 0.45 : -0.45);
    this.curlBone(hand, `Thumb_Proximal_${side}`, 0.85);
    this.curlBone(hand, `Thumb_Distal_${side}`, 0.7);
  }

  private setReach(fingers: Finger[], amount: number): void {
    fingers.forEach((finger, index) => {
      const curl = amount + (index === fingers.length - 1 ? 0.08 : 0);
      finger.joints.forEach((joint, jointIndex) => {
        joint.rotation.x = curl * (jointIndex === 0 ? 0.35 : 0.55);
      });
    });
  }

  private setFist(fingers: Finger[], amount: number): void {
    fingers.forEach((finger, index) => {
      const thumb = index === fingers.length - 1;
      finger.joints.forEach((joint, jointIndex) => {
        joint.rotation.x = amount * (thumb ? 1.05 : jointIndex === 0 ? 1.7 : 1.85);
        joint.rotation.z = amount * (thumb ? 0.55 : 0.08);
      });
    });
  }

  private updateScene(time: number): void {
    const p = this.progress;
    this.genesis.visible = p < 0.34 && !this.shattered;
    this.storm.visible = (p >= 0.28 || this.shattered) && p < 0.47;
    this.chaos.visible = p >= 0.455 && p < 0.85;
    this.tunnel.visible = p >= 0.845 && p < 0.94;
    this.clouds.visible = p >= 0.9;
    const tunnelFit = this.camera.aspect < 0.9 ? Math.max(0.46, this.camera.aspect / 0.98) : 1;
    this.tunnel.scale.setScalar(tunnelFit);

    const reach = smooth(0.02, 0.16, p);
    const handScale = this.camera.aspect < 0.82 ? 0.84 : 1.06;
    this.leftHand.scale.setScalar(handScale);
    this.rightHand.scale.setScalar(handScale);
    this.leftHand.position.y = 0.16 + Math.sin(time * 0.8) * 0.03;
    this.rightHand.position.y = 0.16 + Math.sin(time * 0.8 + 0.6) * 0.03;
    this.leftHand.position.x = (this.camera.aspect < 0.82 ? -1.15 : -1.62) + reach * 0.38;
    this.rightHand.position.x = (this.camera.aspect < 0.82 ? 1.15 : 1.62) - reach * 0.38;
    this.genesisWord.position.y = 1.42 + Math.sin(time * 1.2) * 0.04;
    this.genesisWord.scale.setScalar(this.camera.aspect < 0.82 ? Math.max(0.56, this.camera.aspect / 0.92) : 1);
    (this.genesisWord.material as THREE.MeshBasicMaterial).opacity = 0.78 + reach * 0.22;
    this.pointerLight.position.set((this.pointer.x - 0.5) * 6, 1.2 + this.pointer.y * 1.5, 3.6);

    this.coins.forEach((coin, index) => {
      const angle = time * 0.38 + (index / this.coins.length) * Math.PI * 2;
      coin.position.set(Math.cos(angle) * 2.85, 2.35 + Math.sin(time + index) * 0.12, 0.85 + Math.sin(angle) * 0.4);
      coin.rotation.y = angle + Math.PI / 2;
      coin.rotation.x = Math.sin(time * 0.6 + index) * 0.25;
    });

    const dummy = new THREE.Object3D();
    for (let i = 0; i < this.petals.count; i += 1) {
      dummy.position.set((hash(i) - 0.5) * 12, 5.5 - ((time * 0.35 + hash(i + 3) * 6) % 7), (hash(i + 5) - 0.5) * 8);
      dummy.rotation.set(time * 0.4 + i, time * 0.2, i);
      dummy.scale.set(1, 0.62, 1);
      dummy.updateMatrix();
      this.petals.setMatrixAt(i, dummy.matrix);
    }
    this.petals.instanceMatrix.needsUpdate = true;

    if (this.shattered) {
      const slam = smooth(0.3, 0.46, p);
      this.slamHand.position.y = 2.85 - slam * 1.55;
      this.poseFist(this.slamHand);
      this.poseFist(this.slamReflection);
      this.slamReflection.position.set(this.slamHand.position.x, -0.15 - this.slamHand.position.y * 0.08, this.slamHand.position.z - 0.35);
      this.slamReflection.rotation.copy(this.slamHand.rotation);
      this.shards.forEach((shard, index) => {
        if (shard.userData.stat) {
          const slot = shard.userData.slot as THREE.Vector3;
          shard.position.set(slot.x, slot.y + Math.sin(time + index) * 0.05, slot.z);
          return;
        }
        const dir = shard.userData.dir as THREE.Vector3;
        const spin = shard.userData.spin as THREE.Vector3;
        shard.position.copy(dir).multiplyScalar(1.15 + slam * (2.8 + index * 0.03));
        shard.position.y += 1.45;
        shard.rotation.x += spin.x * 0.025;
        shard.rotation.y += spin.y * 0.025;
      });
      const flashWave = slam * (0.35 + Math.max(0, Math.sin(time * 8)) * 0.65);
      (this.shockwave.material as THREE.MeshBasicMaterial).opacity = flashWave;
      this.shockwave.scale.setScalar(1 + slam * 8);
      this.lightning.forEach((bolt, index) => {
        const flash = Math.sin(time * 11 + index * 1.7) > 0.05 ? 1 : 0.28;
        const mat = bolt.userData.mat as THREE.MeshBasicMaterial;
        mat.opacity = slam * flash;
        let x = (index - 2.5) * 1.55;
        let y = 6.4;
        bolt.children.forEach((child, s) => {
          const nx = x + (hash(Math.floor(time * 14) + s + index) - 0.5) * 0.9;
          const ny = y - 0.78;
          const dx = nx - x;
          const dy = ny - y;
          const len = Math.hypot(dx, dy);
          const seg = child as THREE.Mesh;
          seg.position.set((x + nx) / 2, (y + ny) / 2, -0.6);
          seg.scale.set(1, len, 1);
          seg.rotation.z = Math.atan2(-dx, dy);
          x = nx;
          y = ny;
        });
      });
    }

    const chaosIn = smooth(0.455, 0.485, p);
    this.windows.forEach((win, index) => {
      const base = win.userData.base as THREE.Vector3;
      win.visible = p < 0.535;
      win.position.y = base.y + Math.sin(time * 0.7 + index) * 0.08;
      win.position.x = base.x + Math.sin(time * 0.35 + index) * 0.05;
      (win.material as THREE.MeshBasicMaterial).opacity = 0.35 + chaosIn * 0.65;
    });

    const sparkLead = smooth(0.515, 0.55, p);
    const burn = smooth(0.568, 0.652, p);
    this.moneyMat.uniforms.uBurn.value = burn;
    this.moneyMat.uniforms.uTime.value = time;
    const narrowBills = this.camera.aspect < 0.82;
    const billSpread = narrowBills ? 0.34 : 1;
    const billScale = narrowBills ? 0.58 : 1;
    this.bills.forEach((bill, index) => {
      bill.visible = p > 0.515 && p < 0.662;
      bill.scale.setScalar(billScale);
      bill.position.x = (bill.userData.baseX as number) * billSpread;
      bill.position.y = (bill.userData.baseY as number) * (narrowBills ? 0.72 : 1) + Math.sin(time * 0.8 + index) * 0.12 + sparkLead * 0.1;
      bill.rotation.z += 0.002;
    });
    this.sparks.visible = p > 0.51 && p < 0.662;
    (this.sparks.material as THREE.PointsMaterial).opacity = 0.42 + sparkLead * 0.5 + burn * 0.35;
    (this.sparks.material as THREE.PointsMaterial).size = 0.08 + burn * 0.05;

    const shred = smooth(0.655, 0.715, p);
    for (const strip of this.strips) {
      const mat = strip.material as THREE.ShaderMaterial;
      mat.uniforms.uShred.value = shred;
      mat.uniforms.uTime.value = time;
      strip.visible = p > 0.615 && p < 0.725;
    }

    this.equations.forEach((object, index) => {
      object.visible = p > 0.79 && p < 0.846;
      const z0 = (object.userData.z0 as number | undefined) ?? object.position.z;
      object.userData.z0 = z0;
      object.position.z = z0 + smooth(0.79, 0.848, p) * 22;
      object.rotation.y = time * 0.25 + index * 0.2;
    });

    this.tunnelRings.forEach((ring, index) => {
      const z0 = ring.userData.z0 as number;
      const drift = ((time * 1.15 + index * 0.37) % 1.28);
      ring.position.z = z0 + drift;
      const mat = ring.material as THREE.ShaderMaterial;
      mat.uniforms.uOpacity.value = 0.28 + (1 - index / Math.max(1, this.tunnelRings.length)) * 0.42;
    });

    const flight = this.launched ? smooth(0.84, 0.96, p) : 0;
    const narrow = this.camera.aspect < 0.82;
    if (p < 0.28 && !this.shattered) {
      this.camera.position.set(Math.sin(p * 3) * 0.15, 1.48, narrow ? 11.1 : 8.6);
      this.camera.lookAt(0, 0.42, 0.4);
    } else if (p < 0.79) {
      this.camera.position.set(Math.sin(p * 4) * 0.22, 1.7, (narrow ? 10.6 : 8.3) - (p - 0.28) * 1.1);
      this.camera.lookAt(0, 1.35, 0.2);
    } else if (p < 0.85) {
      const rush = smooth(0.79, 0.85, p);
      this.camera.position.set(narrow ? 0.16 : 0.42, 1.62, this.tunnelDistance() - rush * 0.4);
      this.camera.lookAt(0, 1.5, -3.4);
    } else if (p < 0.9) {
      this.camera.position.set(narrow ? 0.08 : 0.18, 1.54, this.tunnelDistance() - flight * 26);
      this.camera.lookAt(0, 1.52, this.launched ? -10 : -1.6);
    } else {
      const dive = smooth(0.9, 1, p);
      this.camera.position.set(0, 6.4 - dive * 4.6, 9 - dive * 13);
      this.camera.lookAt(0, 1.4 - dive * 2.2, -6);
    }

    if (p > 0.9) {
      const part = smooth(0.92, 0.99, p);
      this.clouds.children.forEach((cluster, index) => {
        const base = cluster.userData.base as THREE.Vector3 | undefined;
        if (!base) return;
        const side = base.x >= 0 ? 1 : -1;
        cluster.position.set(base.x + side * part * 8.5, base.y - part * 1.6, base.z + part * 2.4);
        cluster.scale.setScalar(1 + Math.sin(time * 0.4 + index) * 0.03);
      });
      this.scene.fog = new THREE.FogExp2(0xc5d6e6, 0.012);
      this.scene.background = new THREE.Color(0x9eb6cc);
    } else if (p > 0.32 && p < 0.47) {
      this.scene.fog = new THREE.FogExp2(0x1a1412, 0.03);
      this.scene.background = new THREE.Color(0x161210);
    } else {
      this.scene.fog = new THREE.FogExp2(0x1a222c, 0.018);
      this.scene.background = new THREE.Color(0x121418);
    }
  }

  private updateCopy(): void {
    const p = this.progress;
    const typedClock = Math.min(1, this.clock.elapsedTime / 2.4);
    if (p < 0.08) {
      const typed = this.typedText("GENESIS", Math.max(typedClock, smooth(0.0, 0.07, p)));
      if (typed !== this.typed) {
        this.typed = typed;
        const map = new THREE.CanvasTexture(this.wordTexture(typed));
        map.colorSpace = THREE.SRGBColorSpace;
        const material = this.genesisWord.material as THREE.MeshBasicMaterial;
        material.map?.dispose();
        material.map = map;
        material.needsUpdate = true;
      }
    }

    let beat = "genesis";
    if (p >= 0.08 && p < 0.145) beat = "one";
    else if (p >= 0.145 && p < 0.235) beat = "promise";
    else if (p >= 0.235 && p < 0.3) beat = "charge";
    else if (p >= 0.3 && p < 0.46) beat = `stat-${Math.min(STATS.length - 1, Math.floor(smooth(0.32, 0.45, p) * STATS.length))}-${p > 0.42 ? "burn" : "plain"}`;
    else if (p >= 0.46 && p < 0.515) beat = "chaos";
    else if (p >= 0.515 && p < 0.565) beat = "sparks";
    else if (p >= 0.565 && p < 0.615) beat = "money";
    else if (p >= 0.615 && p < 0.715) beat = "status";
    else if (p >= 0.715 && p < 0.79) beat = `quote-${Math.min(QUOTES.length - 1, Math.floor(smooth(0.715, 0.79, p) * QUOTES.length))}`;
    else if (p >= 0.79 && p < 0.85) beat = "equations";
    else if (p >= 0.85 && p < 0.9) beat = "launch";
    else if (p >= 0.9) beat = "finale";

    const typing = beat === "one" || beat === "promise";
    if (beat === this.beat && !typing) {
      this.notes.classList.toggle("hidden", !beat.startsWith("quote"));
      return;
    }
    this.beat = beat;
    this.copy.replaceChildren();
    this.copy.classList.toggle("high", p < 0.3);
    this.notes.classList.toggle("hidden", !beat.startsWith("quote"));

    if (beat === "genesis") return;
    if (beat === "one") this.copy.append(this.heading(this.typedText("One World.", smooth(0.08, 0.115, p)), "intro-type"));
    else if (beat === "promise") this.copy.append(this.heading(this.typedText("They promised one connected world.", smooth(0.145, 0.185, p)), "intro-type intro-promise"));
    else if (beat === "charge") this.copy.append(this.kicker("Charge the glass"), this.heading("Hold to break the promise."));
    else if (beat.startsWith("stat-")) {
      const index = Number(beat.split("-")[1]);
      const stat = STATS[index] ?? STATS[0];
      this.copy.append(this.line(stat.value, "intro-stat"), this.line(stat.line, "intro-line"), this.line(stat.source, "intro-source"));
      if (beat.endsWith("burn")) this.copy.append(this.heading("BURN IT DOWN.", "intro-burn"));
    } else if (beat === "chaos") {
      this.copy.append(this.kicker("The scattered internet"), this.heading("Tabs. Pop-ups. Tangled bookmarks."), this.chaosBoard());
    } else if (beat === "sparks") {
      this.copy.append(this.kicker("Sparks catch"), this.heading("The old economy is still in the air."));
    } else if (beat === "money") {
      this.copy.append(this.kicker("Sparks catch"), this.heading("The old economy burns away."));
    } else if (beat === "status") {
      this.copy.append(this.kicker("The old certificate"), this.heading("Status Quo"));
    } else if (beat.startsWith("quote-")) {
      const index = Number(beat.split("-")[1]);
      this.copy.append(this.heading("But together...", "intro-together"));
      this.renderNotes(index);
      const quote = QUOTES[index];
      if (quote && this.typed !== quote.name) {
        this.typed = quote.name;
        this.handlers.onChime();
      }
    } else if (beat === "equations") {
      this.copy.append(this.kicker("A new architecture"), this.heading("Equations in ice light."));
    } else if (beat === "launch") {
      this.copy.append(this.kicker("Launch gate"));
    } else {
      this.copy.append(this.kicker("Introducing"), this.heading("SAINT INDUSTRY"), this.line("The future starts now.", "intro-line"));
    }
  }

  private renderNotes(visibleCount: number): void {
    this.notes.replaceChildren();
    QUOTES.forEach((quote, index) => {
      const note = document.createElement("blockquote");
      note.className = "intro-note";
      note.style.setProperty("--note", String(index));
      note.classList.toggle("is-on", index <= visibleCount);
      const text = document.createElement("p");
      text.textContent = `“${quote.quote}”`;
      const by = document.createElement("footer");
      by.textContent = `${quote.name} · ${quote.org}`;
      note.append(text, by);
      this.notes.append(note);
    });
  }

  private heading(text: string, className = ""): HTMLHeadingElement {
    const node = document.createElement("h2");
    if (className) node.className = className;
    node.textContent = text;
    return node;
  }

  private kicker(text: string): HTMLParagraphElement {
    return this.line(text, "intro-kicker");
  }

  private line(text: string, className: string): HTMLParagraphElement {
    const node = document.createElement("p");
    if (className) node.className = className;
    node.textContent = text;
    return node;
  }

  private typedText(text: string, amount: number): string {
    const count = Math.max(1, Math.floor(text.length * amount));
    return text.slice(0, count);
  }

  private chaosBoard(): HTMLElement {
    const board = document.createElement("div");
    board.className = "intro-chaos";
    for (const label of ["Inbox (48)", "Checkout", "Feed", "Docs", "Cart", "Alerts"]) {
      const tab = document.createElement("span");
      tab.textContent = label;
      board.append(tab);
    }
    return board;
  }
}