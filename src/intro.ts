import * as THREE from "three";
import { saintLogoTexture } from "./saint-logo";

export type IntroHandlers = {
  onComplete: () => void;
  onChime: () => void;
  onWhoosh: () => void;
};

const EQUATIONS_END = 0.36;
const TUNNEL_END = 0.9;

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
  private readonly chaos = new THREE.Group();
  private readonly tunnel = new THREE.Group();
  private readonly tunnelRings: THREE.Mesh[] = [];
  private readonly clouds = new THREE.Group();
  private readonly equations: THREE.Object3D[] = [];
  private readonly copy: HTMLElement;
  private target = 0;
  private progress = 0;
  private running = false;
  private finished = false;
  private lastTouchY = 0;
  private beat = "";
  private tunnelWhooshed = false;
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

    this.copy = document.createElement("div");
    this.copy.className = "intro-copy";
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
    this.scene.add(hemi, key, rim, fill, this.pointerLight);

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
      }
      cluster.position.copy(base);
      cluster.userData.base = base.clone();
      this.clouds.add(cluster);
    }

    this.scene.add(this.chaos, this.tunnel, this.clouds);
    this.tunnel.visible = false;
    this.clouds.visible = false;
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
    const next = clamp(this.target + delta, 0, 1);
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
    this.updateScene(time);
    this.updateCopy();
    this.renderer.render(this.scene, this.camera);
    if (this.progress > 0.992) this.finish();
  };

  private updateScene(time: number): void {
    const p = this.progress;
    this.chaos.visible = p < EQUATIONS_END + 0.02;
    this.tunnel.visible = p >= EQUATIONS_END - 0.02 && p < 0.94;
    this.clouds.visible = p >= TUNNEL_END;
    const tunnelFit = this.camera.aspect < 0.9 ? Math.max(0.46, this.camera.aspect / 0.98) : 1;
    this.tunnel.scale.setScalar(tunnelFit);
    this.pointerLight.position.set((this.pointer.x - 0.5) * 6, 1.2 + this.pointer.y * 1.5, 3.6);

    this.equations.forEach((object, index) => {
      object.visible = p < EQUATIONS_END + 0.01;
      const z0 = (object.userData.z0 as number | undefined) ?? object.position.z;
      object.userData.z0 = z0;
      object.position.z = z0 + smooth(0, EQUATIONS_END, p) * 22;
      object.rotation.y = time * 0.25 + index * 0.2;
    });

    this.tunnelRings.forEach((ring, index) => {
      const z0 = ring.userData.z0 as number;
      const drift = (time * 1.15 + index * 0.37) % 1.28;
      ring.position.z = z0 + drift;
      const mat = ring.material as THREE.ShaderMaterial;
      mat.uniforms.uOpacity.value = 0.28 + (1 - index / Math.max(1, this.tunnelRings.length)) * 0.42;
    });

    const flight = smooth(EQUATIONS_END, TUNNEL_END, p);
    const narrow = this.camera.aspect < 0.82;
    if (p < EQUATIONS_END) {
      const rush = smooth(0, EQUATIONS_END, p);
      this.camera.position.set(narrow ? 0.16 : 0.42, 1.62, this.tunnelDistance() - rush * 0.4);
      this.camera.lookAt(0, 1.5, -3.4);
    } else if (p < TUNNEL_END) {
      this.camera.position.set(narrow ? 0.08 : 0.18, 1.54, this.tunnelDistance() - flight * 26);
      this.camera.lookAt(0, 1.52, -10);
      if (!this.tunnelWhooshed) {
        this.tunnelWhooshed = true;
        this.handlers.onWhoosh();
      }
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
    } else {
      this.scene.fog = new THREE.FogExp2(0x1a222c, 0.018);
      this.scene.background = new THREE.Color(0x121418);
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
