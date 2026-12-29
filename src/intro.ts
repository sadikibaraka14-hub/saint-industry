import * as THREE from "three";
import { saintLogoTexture } from "./saint-logo";

export type IntroHandlers = {
  onComplete: () => void;
  onChime: () => void;
  onWhoosh: () => void;
};

const EQUATIONS_END = 0.36;
const TUNNEL_END = 0.88;
const SAINT_FADE_START = 0.28;
const SAINT_FADE_END = 0.5;

function clamp(value: number, min = 0, max = 1): number {
  return Math.min(max, Math.max(min, value));
}

function smoother(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0));
  return t * t * t * (t * (t * 6 - 15) + 10);
}

function hash(n: number): number {
  return fract(Math.sin(n * 127.1) * 43758.5453);
}

function fract(n: number): number {
  return n - Math.floor(n);
}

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
uniform float uBlur;
void main() {
  float a = texture2D(uMap, vUv).a;
  float blur = uBlur;
  float a2 = texture2D(uMap, vUv + vec2(0.014 * blur, 0.0)).a;
  float a3 = texture2D(uMap, vUv - vec2(0.014 * blur, 0.0)).a;
  float a4 = texture2D(uMap, vUv + vec2(0.0, 0.03 * blur)).a;
  float a5 = texture2D(uMap, vUv - vec2(0.0, 0.03 * blur)).a;
  a = mix(a, (a + a2 + a3 + a4 + a5) * 0.2, clamp(blur, 0.0, 1.0));
  float ax = texture2D(uMap, vUv + vec2(0.0055, 0.0)).a;
  float ay = texture2D(uMap, vUv + vec2(0.0, 0.012)).a;
  float edge = clamp(abs(a - ax) + abs(a - ay), 0.0, 1.0);
  float glow = smoothstep(0.03, 0.32, edge);
  float body = smoothstep(0.18, 0.72, a) * 0.28;
  float alpha = max(glow, body) * uOpacity;
  if (alpha < 0.02) discard;
  vec3 ice = vec3(0.824, 0.878, 0.941);
  vec3 white = vec3(1.0);
  gl_FragColor = vec4(mix(ice, white, glow), alpha);
}
`;

type CamKey = {
  t: number;
  px: number;
  py: number;
  pz: number;
  lx: number;
  ly: number;
  lz: number;
};

type FadeSprite = THREE.Sprite & { userData: { z0: number; baseOpacity: number; spin: number } };

export class GenesisIntro {
  private readonly canvas: HTMLCanvasElement;
  private readonly root: HTMLElement;
  private readonly handlers: IntroHandlers;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(42, 1, 0.1, 260);
  private readonly clock = new THREE.Clock();
  private readonly pointer = new THREE.Vector2(0.5, 0.5);
  private readonly pointerLight = new THREE.PointLight(0xe8f1fa, 5.4, 16);
  private readonly chaos = new THREE.Group();
  private readonly tunnel = new THREE.Group();
  private readonly tunnelRings: THREE.Mesh[] = [];
  private readonly clouds = new THREE.Group();
  private readonly equations: FadeSprite[] = [];
  private readonly copy: HTMLElement;
  private readonly camPos = new THREE.Vector3();
  private readonly camLook = new THREE.Vector3();
  private readonly lookSmooth = new THREE.Vector3(0, 1.5, -4);
  private readonly fogDark = new THREE.Color(0x1a222c);
  private readonly fogCloud = new THREE.Color(0xc5d6e6);
  private readonly bgDark = new THREE.Color(0x121418);
  private readonly bgCloud = new THREE.Color(0x9eb6cc);
  private readonly clearColor = new THREE.Color(0x121418);
  private readonly fog = new THREE.FogExp2(0x1a222c, 0.018);
  private mouth: THREE.Mesh | null = null;
  private panels: THREE.InstancedMesh | null = null;
  private panelDummy = new THREE.Object3D();
  private panelBases: Array<{ x: number; y: number; z: number; sx: number; sy: number; rx: number; ry: number; rz: number; spin: number }> = [];
  private target = 0;
  private progress = 0;
  private running = false;
  private finished = false;
  private lastTouchY = 0;
  private beat = "";
  private tunnelWhooshed = false;
  private lookReady = false;
  private readonly mobile = window.innerWidth < 768;
  private readonly textureCache = new Map<string, THREE.CanvasTexture>();

  constructor(canvas: HTMLCanvasElement, root: HTMLElement, handlers: IntroHandlers) {
    this.canvas = canvas;
    this.root = root;
    this.handlers = handlers;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: !this.mobile, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, this.mobile ? 1 : 1.35));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.setClearColor(0x000000, 0);
    this.scene.background = null;
    this.scene.fog = this.fog;

    this.copy = document.createElement("div");
    this.copy.className = "intro-copy swap";
    this.root.append(this.copy);

    this.buildScene();
    this.bind();
    this.resize();
  }

  start(): void {
    if (this.running || this.finished) return;
    this.running = true;
    this.root.classList.remove("hidden");
    this.canvas.classList.remove("hidden");
    this.root.style.opacity = "1";
    this.canvas.style.opacity = "1";
    document.body.classList.add("intro");
    this.clock.start();
    this.renderer.setAnimationLoop(this.tick);
  }

  skip(): void {
    this.finish(true);
  }

  private finish(immediate = false): void {
    if (this.finished) return;
    this.finished = true;
    this.running = false;
    this.renderer.setAnimationLoop(null);
    const hide = () => {
      this.root.classList.add("hidden");
      this.canvas.classList.add("hidden");
      document.body.classList.remove("intro");
      this.handlers.onComplete();
    };
    if (immediate) {
      hide();
      return;
    }
    this.root.style.opacity = "0";
    this.canvas.style.opacity = "0";
    window.setTimeout(hide, 520);
  }

  private buildScene(): void {
    const hemi = new THREE.HemisphereLight(0xd2e0f0, 0x1a222c, 0.95);
    const key = new THREE.DirectionalLight(0xf4f8fc, 1.7);
    key.position.set(2.4, 6.2, 6.4);
    const rim = new THREE.DirectionalLight(0xe8f1fa, 2.35);
    rim.position.set(-4.6, 2.8, -2.2);
    const fill = new THREE.DirectionalLight(0xe8d2c4, 0.55);
    fill.position.set(0.4, 1.1, 5.2);
    this.scene.add(hemi, key, rim, fill, this.pointerLight);

    const formulas = [
      "∇·E = ρ/ε0",
      "e^{iπ}+1=0",
      "F=ma",
      "∫ e^{-x²} dx",
      "λ = h/p",
      "A x = λ x",
      "∂ψ/∂t",
      "Σ 1/n²",
      "∇×B",
      "Δx Δp",
      "E = mc²",
      "iħ ∂ψ/∂t",
      "∇²φ = 0",
      "S = k log W",
      "∇·B = 0",
      "ΔS ≥ 0",
      "ζ(s)=Σ n^{-s}",
      "F=q(E+v×B)",
      "ds²=−c²dt²",
      "∮ B·dl",
    ];
    const symbols = ["∑", "∫", "π", "√", "∞", "Δ", "∇", "λ", "±", "≈", "∂", "ℏ", "θ", "φ", "ω", "μ", "σ", "Ω", "∮", "≠", "≤", "≥"];

    const eqCount = this.mobile ? 28 : 64;
    const symbolCount = this.mobile ? 20 : 48;
    const camZ = 12.4;
    const aspect = Math.max(0.46, window.innerWidth / Math.max(1, window.innerHeight));
    const placeInView = (i: number, z: number, inset = 1.18) => {
      const dist = Math.max(2.2, camZ - z);
      const halfH = Math.tan(THREE.MathUtils.degToRad(this.camera.fov * 0.5)) * dist;
      const halfW = halfH * aspect;
      return {
        x: (hash(i) - 0.5) * 2 * halfW * inset,
        y: 1.52 + (hash(i + 4) - 0.5) * 2 * halfH * inset,
      };
    };

    for (let i = 0; i < eqCount; i += 1) {
      const text = formulas[i % formulas.length]!;
      const depth = hash(i + 11);
      const sprite = this.makeSprite(text, 512, 160, 54, 0.42 + hash(i + 2) * 0.5);
      const scale = 1.15 + hash(i + 7) * (depth < 0.35 ? 2.1 : 1.35);
      sprite.scale.set(scale * 2.15, scale * 0.68, 1);
      const z = 5.4 - (i / Math.max(1, eqCount - 1)) * 26 - depth * 3.5;
      const point = placeInView(i, z, 1.22);
      sprite.position.set(point.x, point.y, z);
      sprite.userData.z0 = sprite.position.z;
      sprite.userData.spin = (hash(i + 19) - 0.5) * 0.18;
      this.equations.push(sprite);
      this.chaos.add(sprite);
    }

    for (let i = 0; i < symbolCount; i += 1) {
      const text = symbols[i % symbols.length]!;
      const sprite = this.makeSprite(text, 256, 256, 148, 0.22 + hash(i + 21) * 0.55);
      const scale = 0.7 + hash(i + 5) * 2.05;
      sprite.scale.set(scale, scale, 1);
      const z = 6.1 - (i / Math.max(1, symbolCount - 1)) * 24 - hash(i + 9) * 2.8;
      const point = placeInView(i + 30, z, 1.28);
      sprite.position.set(point.x, point.y, z);
      sprite.userData.z0 = sprite.position.z;
      sprite.userData.spin = (hash(i + 27) - 0.5) * 0.35;
      this.equations.push(sprite);
      this.chaos.add(sprite);
    }

    const panelCount = this.mobile ? 16 : 40;
    const panelMat = new THREE.MeshBasicMaterial({
      color: 0xd2e0f0,
      transparent: true,
      opacity: 0.2,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.panels = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), panelMat, panelCount);
    this.panels.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.panels.frustumCulled = false;
    for (let i = 0; i < panelCount; i += 1) {
      const z = 4.6 - i * (this.mobile ? 1.45 : 0.72) - hash(i + 8) * 3.2;
      const point = placeInView(i + 41, z, 1.2);
      this.panelBases.push({
        x: point.x,
        y: point.y,
        z,
        sx: 0.7 + hash(i + 3) * 1.8,
        sy: 0.45 + hash(i + 6) * 1.35,
        rx: (hash(i + 14) - 0.5) * 0.7,
        ry: (hash(i + 15) - 0.5) * 0.9,
        rz: (hash(i + 16) - 0.5) * 0.5,
        spin: 0.12 + hash(i + 18) * 0.28,
      });
    }
    this.chaos.add(this.panels);

    const wireMat = new THREE.LineBasicMaterial({ color: 0xd2e0f0, transparent: true, opacity: 0.42 });
    const wireCount = this.mobile ? 6 : 12;
    for (let i = 0; i < wireCount; i += 1) {
      const wire = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.05, 1.05, 1.05)), wireMat.clone());
      const z = 2.2 - i * 1.7;
      const point = placeInView(i + 8, z, 1.05);
      wire.position.set(point.x, point.y, z);
      wire.userData.z0 = wire.position.z;
      this.chaos.add(wire);
    }

    const logoMap = new THREE.CanvasTexture(saintLogoTexture(1400, 420));
    logoMap.colorSpace = THREE.SRGBColorSpace;
    logoMap.needsUpdate = true;
    const logoMat = (opacity: number) =>
      new THREE.ShaderMaterial({
        uniforms: { uMap: { value: logoMap }, uOpacity: { value: opacity }, uBlur: { value: 0 } },
        vertexShader: LOGO_VERT,
        fragmentShader: LOGO_FRAG,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      });
    const mouth = new THREE.Mesh(new THREE.PlaneGeometry(6.1, 1.84), logoMat(0));
    mouth.position.set(0, 1.52, 1.35);
    mouth.scale.setScalar(0.9);
    this.mouth = mouth;
    this.tunnel.add(mouth);
    const cavity = new THREE.Mesh(
      new THREE.PlaneGeometry(18, 8),
      new THREE.MeshBasicMaterial({ color: 0x0b0d10, transparent: true, opacity: 0, depthWrite: false }),
    );
    cavity.position.set(0, 1.52, -22);
    cavity.userData.cavity = true;
    this.tunnel.add(cavity);
    const ringCount = this.mobile ? 14 : 20;
    for (let i = 0; i < ringCount; i += 1) {
      const scale = 1.08 + i * 0.075;
      const ring = new THREE.Mesh(new THREE.PlaneGeometry(6.1 * scale, 1.84 * scale), logoMat(0));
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
      const base = new THREE.Vector3((hash(i + 1) - 0.5) * 28, 0.2 + hash(i + 2) * 5.4, -20 - hash(i + 3) * 22);
      for (let p = 0; p < 4; p += 1) {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(1.5 + hash(i + p) * 1.8, 12, 10), p % 2 ? mist : shade);
        puff.position.set((hash(i + p + 4) - 0.5) * 2.4, (hash(i + p + 8) - 0.5) * 0.9, (hash(i + p + 2) - 0.5) * 1.8);
        puff.scale.set(1.35, 0.72, 1.15);
        cluster.add(puff);
      }
      cluster.position.copy(base);
      cluster.userData.base = base.clone();
      this.clouds.add(cluster);
    }

    this.scene.add(this.chaos, this.tunnel, this.clouds);
    this.tunnel.visible = false;
    this.clouds.visible = false;
  }

  private makeSprite(text: string, width: number, height: number, fontSize: number, opacity: number): FadeSprite {
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: this.glyphTexture(text, width, height, fontSize), transparent: true, opacity, depthWrite: false }),
    ) as FadeSprite;
    sprite.userData.baseOpacity = opacity;
    return sprite;
  }

  private glyphTexture(text: string, width: number, height: number, fontSize: number): THREE.CanvasTexture {
    const cached = this.textureCache.get(`${text}:${width}x${height}:${fontSize}`);
    if (cached) return cached;
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = "#d2e0f0";
      ctx.font = `700 ${fontSize}px Georgia, serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.shadowColor = "#ffffff";
      ctx.shadowBlur = 12;
      ctx.fillText(text, width / 2, height / 2);
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    this.textureCache.set(`${text}:${width}x${height}:${fontSize}`, texture);
    return texture;
  }

  private bind(): void {
    window.addEventListener("resize", this.resize);
    window.addEventListener("wheel", this.onWheel, { passive: false });
    window.addEventListener("pointermove", this.onPointer);
    window.addEventListener("touchstart", this.onTouchStart, { passive: false });
    window.addEventListener("touchmove", this.onTouchMove, { passive: false });
  }

  private onWheel = (event: WheelEvent): void => {
    if (!this.running) return;
    event.preventDefault();
    const dy = THREE.MathUtils.clamp(event.deltaY, -90, 90);
    this.nudge(dy * 0.00058);
  };

  private onTouchStart = (event: TouchEvent): void => {
    if (!this.running) return;
    this.lastTouchY = event.touches[0]?.clientY ?? 0;
  };

  private onTouchMove = (event: TouchEvent): void => {
    if (!this.running) return;
    event.preventDefault();
    const y = event.touches[0]?.clientY ?? this.lastTouchY;
    this.nudge((this.lastTouchY - y) * 0.002);
    this.lastTouchY = y;
  };

  private onPointer = (event: PointerEvent): void => {
    this.pointer.set(event.clientX / window.innerWidth, 1 - event.clientY / window.innerHeight);
  };

  private nudge(delta: number): void {
    this.target = clamp(this.target + delta, 0, 1);
  }

  private tunnelDistance(): number {
    const aspect = Math.max(0.42, this.camera.aspect);
    const halfFov = Math.tan(THREE.MathUtils.degToRad(this.camera.fov * 0.5));
    const needed = (6.1 * 1.12) / (2 * halfFov * aspect);
    return Math.max(12.2, needed + 1.7);
  }

  private cameraKeys(): CamKey[] {
    const d = this.tunnelDistance();
    const narrow = this.camera.aspect < 0.82;
    const x0 = narrow ? 0.08 : 0.2;
    return [
      { t: 0, px: x0, py: 1.62, pz: d, lx: 0, ly: 1.5, lz: -5 },
      { t: 0.22, px: x0 * 0.45, py: 1.58, pz: d - 1.8, lx: 0, ly: 1.51, lz: -7.2 },
      { t: 0.38, px: 0.04, py: 1.54, pz: d - 4.4, lx: 0, ly: 1.52, lz: -10.4 },
      { t: 0.56, px: 0, py: 1.52, pz: d - 11.2, lx: 0, ly: 1.52, lz: -18 },
      { t: 0.74, px: 0, py: 1.54, pz: d - 18.4, lx: 0, ly: 1.58, lz: -26 },
      { t: 0.86, px: 0, py: 1.78, pz: d - 23.2, lx: 0, ly: 1.92, lz: -30 },
      { t: 0.93, px: 0, py: 3.6, pz: d - 27.2, lx: 0, ly: 2.8, lz: -36 },
      { t: 1, px: 0, py: 8.1, pz: d - 31.4, lx: 0, ly: 4.2, lz: -42 },
    ];
  }

  private sampleCamera(p: number): void {
    const keys = this.cameraKeys();
    let i = 0;
    while (i < keys.length - 2 && p > keys[i + 1]!.t) i += 1;
    const a = keys[i]!;
    const b = keys[i + 1]!;
    const u = smoother(a.t, b.t, p);
    this.camPos.set(a.px + (b.px - a.px) * u, a.py + (b.py - a.py) * u, a.pz + (b.pz - a.pz) * u);
    this.camLook.set(a.lx + (b.lx - a.lx) * u, a.ly + (b.ly - a.ly) * u, a.lz + (b.lz - a.lz) * u);
  }

  private resize = (): void => {
    const width = window.innerWidth;
    const height = window.innerHeight;
    this.camera.aspect = width / Math.max(1, height);
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, this.mobile ? 1 : 1.35));
    this.renderer.setSize(width, height, false);
  };

  private tick = (): void => {
    if (!this.running) return;
    const dt = Math.min(0.05, Math.max(0.001, this.clock.getDelta()));
    const time = this.clock.elapsedTime;
    this.root.dataset.progress = this.progress.toFixed(3);
    this.progress += (this.target - this.progress) * (1 - Math.exp(-dt * 5.4));
    this.updateScene(time, dt);
    this.updateCopy();
    this.renderer.render(this.scene, this.camera);
    if (this.progress > 0.992) this.finish(false);
  };

  private updateScene(time: number, dt: number): void {
    const p = this.progress;
    const eqFade = 1 - smoother(0.3, 0.48, p);
    const saintIn = smoother(SAINT_FADE_START, SAINT_FADE_END, p);
    const cloudIn = smoother(0.8, 0.9, p);
    const part = smoother(0.9, 0.995, p);

    this.chaos.visible = eqFade > 0.01;
    this.tunnel.visible = saintIn > 0.01 && cloudIn < 0.92;
    this.clouds.visible = cloudIn > 0.01;
    const tunnelFit = this.camera.aspect < 0.9 ? Math.max(0.46, this.camera.aspect / 0.98) : 1;
    this.tunnel.scale.setScalar(tunnelFit);
    this.pointerLight.position.set((this.pointer.x - 0.5) * 6, 1.2 + this.pointer.y * 1.5, 3.6);

    const rush = smoother(0, EQUATIONS_END, p) * 22;
    this.equations.forEach((sprite) => {
      const z0 = sprite.userData.z0;
      sprite.position.z = z0 + rush;
      sprite.material.rotation = time * sprite.userData.spin;
      sprite.material.opacity = sprite.userData.baseOpacity * eqFade;
    });

    this.chaos.children.forEach((child) => {
      if (child instanceof THREE.LineSegments) {
        const z0 = (child.userData.z0 as number | undefined) ?? child.position.z;
        child.userData.z0 = z0;
        child.position.z = z0 + rush;
        child.rotation.y = time * 0.22;
        (child.material as THREE.LineBasicMaterial).opacity = 0.42 * eqFade;
      }
    });

    if (this.panels) {
      const mat = this.panels.material as THREE.MeshBasicMaterial;
      mat.opacity = 0.2 * eqFade;
      this.panelBases.forEach((base, index) => {
        this.panelDummy.position.set(base.x, base.y + Math.sin(time * 0.4 + index) * 0.08, base.z + rush);
        this.panelDummy.rotation.set(base.rx, base.ry + time * base.spin, base.rz);
        this.panelDummy.scale.set(base.sx, base.sy, 1);
        this.panelDummy.updateMatrix();
        this.panels!.setMatrixAt(index, this.panelDummy.matrix);
      });
      this.panels.instanceMatrix.needsUpdate = true;
    }

    if (this.mouth) {
      const mat = this.mouth.material as THREE.ShaderMaterial;
      mat.uniforms.uOpacity.value = 0.96 * saintIn;
      mat.uniforms.uBlur.value = 1 - saintIn;
      this.mouth.scale.setScalar(0.9 + 0.1 * saintIn);
    }

    this.tunnel.children.forEach((child) => {
      if (child.userData.cavity) {
        ((child as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = 0.72 * saintIn;
      }
    });

    this.tunnelRings.forEach((ring, index) => {
      const z0 = ring.userData.z0 as number;
      const drift = (time * 1.15 + index * 0.37) % 1.28;
      ring.position.z = z0 + drift;
      const mat = ring.material as THREE.ShaderMaterial;
      const ringIn = smoother(0.36, 0.54, p);
      mat.uniforms.uOpacity.value = (0.28 + (1 - index / Math.max(1, this.tunnelRings.length)) * 0.42) * ringIn * (1 - cloudIn);
      mat.uniforms.uBlur.value = (1 - ringIn) * 0.65;
    });

    if (p >= EQUATIONS_END && !this.tunnelWhooshed) {
      this.tunnelWhooshed = true;
      this.handlers.onWhoosh();
    }

    this.sampleCamera(p);
    this.camera.position.copy(this.camPos);
    if (!this.lookReady) {
      this.lookSmooth.copy(this.camLook);
      this.lookReady = true;
    } else {
      this.lookSmooth.lerp(this.camLook, 1 - Math.exp(-dt * 6.2));
    }
    this.camera.lookAt(this.lookSmooth);

    this.clouds.children.forEach((cluster, index) => {
      const base = cluster.userData.base as THREE.Vector3 | undefined;
      if (!base) return;
      const side = base.x >= 0 ? 1 : -1;
      cluster.position.set(base.x + side * part * 9.2, base.y + part * 1.15, base.z + part * 1.6);
      cluster.scale.setScalar((0.72 + cloudIn * 0.28) * (1 + Math.sin(time * 0.4 + index) * 0.03) * (1 - part * 0.18));
      cluster.traverse((child) => {
        const mesh = child as THREE.Mesh;
        const material = mesh.material as THREE.MeshStandardMaterial | undefined;
        if (!material || material.opacity === undefined) return;
        if (material.userData.baseOpacity === undefined) material.userData.baseOpacity = material.opacity;
        material.opacity = (material.userData.baseOpacity as number) * cloudIn * (1 - part * 0.92);
      });
    });

    const skyMix = smoother(0.82, 0.98, p);
    this.fog.color.copy(this.fogDark).lerp(this.fogCloud, skyMix);
    this.fog.density = 0.018 + (0.01 - 0.018) * skyMix;
    if (skyMix <= 0.001) {
      this.scene.background = null;
      this.renderer.setClearColor(0x000000, 0);
    } else {
      this.clearColor.copy(this.bgDark).lerp(this.bgCloud, skyMix);
      this.scene.background = this.clearColor;
      this.renderer.setClearColor(this.clearColor, skyMix);
    }
  }

  private updateCopy(): void {
    const p = this.progress;
    let beat = "equations";
    if (p >= EQUATIONS_END && p < TUNNEL_END) beat = "tunnel";
    else if (p >= TUNNEL_END) beat = "finale";

    if (beat === this.beat) return;
    this.beat = beat;
    this.copy.replaceChildren();
    this.copy.classList.remove("high");
    this.copy.classList.remove("swap");
    requestAnimationFrame(() => this.copy.classList.add("swap"));

    if (beat === "equations") {
      this.copy.append(this.kicker("A new architecture"), this.heading("Equations in ice light."));
    } else if (beat === "tunnel") {
      this.copy.append(this.kicker("Saint Industry"));
    } else {
      this.copy.append(this.kicker("Introducing"), this.heading("SAINT INDUSTRY"), this.line("The future starts now.", "intro-line"));
    }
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
}
