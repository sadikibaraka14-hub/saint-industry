import { inspectCircle, type Point } from "./circle";

export type FrostGateHandlers = {
  onUnlock: () => void;
};

const VERT = `
precision highp float;
attribute vec2 aPos;
void main() {
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const FRAG = `
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform float uCrystal;
uniform float uMelt;
uniform vec2 uSeed;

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
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p *= 2.03;
    a *= 0.5;
  }
  return v;
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec2 seed = uSeed / uRes;
  float minSide = min(uRes.x, uRes.y);
  vec2 fromSeed = (gl_FragCoord.xy - uSeed) / minSide;
  float dist = length(fromSeed);

  float n = fbm(uv * 7.0 + uTime * 0.03);
  float mist = fbm(uv * 4.2 + vec2(uTime * 0.02, -uTime * 0.015));
  float condensation = fbm(uv * 13.0 + vec2(-uTime * 0.018, uTime * 0.012));
  vec2 refr = vec2(fbm(uv * 11.0 + 2.1), fbm(uv * 11.0 + 5.7)) - 0.5;
  vec3 gunmetal = vec3(0.071, 0.078, 0.094);
  vec3 steel = vec3(0.212, 0.235, 0.275);
  vec3 ice = vec3(0.824, 0.878, 0.941);
  vec3 white = vec3(1.0, 1.0, 1.0);
  vec3 glass = mix(gunmetal, steel, 0.38 + mist * 0.22);
  glass = mix(glass, ice, 0.10 + condensation * 0.14);
  glass = mix(glass, white, condensation * 0.08);
  glass += refr.xyx * 0.03;
  glass += ice * n * 0.05;

  float bloom = smoothstep(uCrystal * 1.55, uCrystal * 1.55 - 0.42, dist);
  float facets = abs(fbm(fromSeed * 18.0 + uTime * 0.08) - 0.5);
  float crystal = smoothstep(0.18, 0.02, facets) * bloom;
  vec3 frostGlow = mix(ice, white, 0.55);
  glass = mix(glass, frostGlow, crystal * 0.84);
  glass += frostGlow * crystal * 0.58;
  glass += ice * bloom * 0.12;
  glass += white * bloom * 0.08;

  float meltFront = uMelt * 1.75;
  float meltMask = smoothstep(meltFront - 0.28, meltFront + 0.04, dist + n * 0.08);
  float frost = 0.84 + 0.08 * n + condensation * 0.04;
  float alpha = frost * (1.0 - uMelt * 0.12) * meltMask;
  alpha = mix(alpha, alpha * 0.48, crystal * (1.0 - uMelt));
  if (uMelt > 0.98) alpha = 0.0;

  gl_FragColor = vec4(glass, clamp(alpha, 0.0, 0.92));
}
`;

export class FrostGate {
  private readonly canvas: HTMLCanvasElement;
  private readonly trail: HTMLCanvasElement;
  private readonly trailCtx: CanvasRenderingContext2D;
  private readonly gate: HTMLElement;
  private readonly hint: HTMLElement;
  private readonly handlers: FrostGateHandlers;
  private readonly gl: WebGLRenderingContext;
  private readonly program: WebGLProgram;
  private readonly uniforms: {
    res: WebGLUniformLocation | null;
    time: WebGLUniformLocation | null;
    crystal: WebGLUniformLocation | null;
    melt: WebGLUniformLocation | null;
    seed: WebGLUniformLocation | null;
  };
  private drawing = false;
  private unlocked = false;
  private dissolving = false;
  private points: Point[] = [];
  private holdTimer = 0;
  private pointerId: number | null = null;
  private start: Point | null = null;
  private moved = false;
  private crystal = 0;
  private melt = 0;
  private seed = { x: 0, y: 0 };
  private started = performance.now();

  constructor(
    canvas: HTMLCanvasElement,
    trail: HTMLCanvasElement,
    gate: HTMLElement,
    hint: HTMLElement,
    handlers: FrostGateHandlers,
  ) {
    this.canvas = canvas;
    this.trail = trail;
    const trailCtx = trail.getContext("2d");
    const gl = canvas.getContext("webgl", { alpha: true, antialias: false, premultipliedAlpha: true });
    if (!trailCtx || !gl) throw new Error("Frost gate failed to mount.");
    this.trailCtx = trailCtx;
    this.gl = gl;
    this.gate = gate;
    this.hint = hint;
    this.handlers = handlers;
    this.program = this.createProgram();
    this.uniforms = {
      res: gl.getUniformLocation(this.program, "uRes"),
      time: gl.getUniformLocation(this.program, "uTime"),
      crystal: gl.getUniformLocation(this.program, "uCrystal"),
      melt: gl.getUniformLocation(this.program, "uMelt"),
      seed: gl.getUniformLocation(this.program, "uSeed"),
    };
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(this.program, "aPos");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    this.resize();
    this.bind();
    window.addEventListener("resize", this.resize);
    this.tick();
  }

  playDissolve(seed?: Point): Promise<void> {
    if (this.dissolving) return Promise.resolve();
    this.dissolving = true;
    this.unlocked = true;
    this.seed = seed ?? (this.seed.x || this.seed.y ? this.seed : this.ringCenter());
    this.crystal = 0.02;
    this.melt = 0;
    this.gate.classList.add("leaving");
    return new Promise((resolve) => {
      const start = performance.now();
      const step = (now: number) => {
        const t = Math.min(1, (now - start) / 1450);
        this.crystal = Math.min(1, t / 0.42);
        this.melt = t < 0.42 ? 0 : (t - 0.42) / 0.58;
        if (t < 1) {
          requestAnimationFrame(step);
          return;
        }
        this.canvas.style.display = "none";
        this.trail.style.display = "none";
        resolve();
      };
      requestAnimationFrame(step);
    });
  }

  private ringCenter(): Point {
    const mark = this.gate.querySelector("#gate-ring");
    const rect = mark?.getBoundingClientRect();
    if (!rect) return { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  }

  private createProgram(): WebGLProgram {
    const gl = this.gl;
    const compile = (type: number, source: string) => {
      const shader = gl.createShader(type);
      if (!shader) throw new Error("Frost shader failed.");
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        throw new Error(gl.getShaderInfoLog(shader) || "Frost shader compile failed.");
      }
      return shader;
    };
    const program = gl.createProgram();
    if (!program) throw new Error("Frost program failed.");
    gl.attachShader(program, compile(gl.VERTEX_SHADER, VERT));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(program) || "Frost program link failed.");
    }
    gl.useProgram(program);
    return program;
  }

  private resize = (): void => {
    const mobile = window.innerWidth < 768;
    const dpr = Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2);
    this.canvas.width = Math.floor(window.innerWidth * dpr);
    this.canvas.height = Math.floor(window.innerHeight * dpr);
    this.canvas.style.width = `${window.innerWidth}px`;
    this.canvas.style.height = `${window.innerHeight}px`;
    this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    this.trail.width = Math.floor(window.innerWidth * dpr);
    this.trail.height = Math.floor(window.innerHeight * dpr);
    this.trail.style.width = `${window.innerWidth}px`;
    this.trail.style.height = `${window.innerHeight}px`;
    this.trailCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!this.seed.x && !this.seed.y) this.seed = this.ringCenter();
  };

  private tick = (): void => {
    const gl = this.gl;
    gl.useProgram(this.program);
    gl.uniform2f(this.uniforms.res, this.canvas.width, this.canvas.height);
    gl.uniform1f(this.uniforms.time, (performance.now() - this.started) / 1000);
    gl.uniform1f(this.uniforms.crystal, this.crystal);
    gl.uniform1f(this.uniforms.melt, this.melt);
    const dpr = this.canvas.width / window.innerWidth;
    gl.uniform2f(this.uniforms.seed, this.seed.x * dpr, (window.innerHeight - this.seed.y) * dpr);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    if (!this.dissolving || this.melt < 1) requestAnimationFrame(this.tick);
  };

  private drawTrail(): void {
    const ctx = this.trailCtx;
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    if (this.points.length < 2) return;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (let i = 1; i < this.points.length; i += 1) {
      const t = i / this.points.length;
      const prev = this.points[i - 1];
      const curr = this.points[i];
      ctx.strokeStyle = `rgba(210, 224, 240, ${0.46 + t * 0.48})`;
      ctx.shadowColor = "rgba(210, 224, 240, 0.98)";
      ctx.shadowBlur = 20;
      ctx.lineWidth = 3.6 + t * 2.4;
      ctx.beginPath();
      ctx.moveTo(prev.x + 0.8, prev.y + 0.6);
      ctx.lineTo(curr.x + 0.8, curr.y + 0.6);
      ctx.stroke();
      ctx.strokeStyle = `rgba(255, 255, 255, ${0.72 + t * 0.26})`;
      ctx.shadowColor = "rgba(210, 224, 240, 0.95)";
      ctx.lineWidth = 1.7 + t * 1.15;
      ctx.beginPath();
      ctx.moveTo(prev.x, prev.y);
      ctx.lineTo(curr.x, curr.y);
      ctx.stroke();
    }
  }

  private unlock(seed?: Point): void {
    if (this.unlocked) return;
    this.unlocked = true;
    if (seed) this.seed = seed;
    this.handlers.onUnlock();
  }

  private bind(): void {
    this.gate.addEventListener("pointerdown", (event) => {
      if (this.unlocked) return;
      if (event.target instanceof Element && event.target.closest("button, a, input")) return;
      this.pointerId = event.pointerId;
      try {
        this.gate.setPointerCapture(event.pointerId);
      } catch {
        // Synthetic or already-released pointers still drive the hold and circle checks.
      }
      this.drawing = true;
      this.moved = false;
      this.start = { x: event.clientX, y: event.clientY };
      this.points = [{ x: event.clientX, y: event.clientY }];
      window.clearTimeout(this.holdTimer);
      this.holdTimer = window.setTimeout(() => {
        if (!this.moved && this.start) this.unlock(this.start);
      }, 520);
    });

    this.gate.addEventListener("pointermove", (event) => {
      if (!this.drawing || this.unlocked) return;
      const last = this.points[this.points.length - 1];
      if (last && Math.hypot(event.clientX - last.x, event.clientY - last.y) < 2.4) return;
      if (this.start && Math.hypot(event.clientX - this.start.x, event.clientY - this.start.y) > 10) {
        this.moved = true;
        window.clearTimeout(this.holdTimer);
      }
      this.points.push({ x: event.clientX, y: event.clientY });
      this.drawTrail();
      const check = inspectCircle(this.points);
      if (check.ok) this.unlock({ x: check.cx, y: check.cy });
    });

    const end = (event: PointerEvent) => {
      if (this.pointerId !== null && event.pointerId !== this.pointerId) return;
      window.clearTimeout(this.holdTimer);
      this.drawing = false;
      this.pointerId = null;
      if (this.unlocked) return;
      const check = inspectCircle(this.points);
      if (check.ok) {
        this.unlock({ x: check.cx, y: check.cy });
        return;
      }
      this.hint.textContent = "Draw a circle to enter, or press and hold";
      window.setTimeout(() => {
        this.points = [];
        this.drawTrail();
      }, 280);
    };
    this.gate.addEventListener("pointerup", end);
    this.gate.addEventListener("pointercancel", end);
  }
}