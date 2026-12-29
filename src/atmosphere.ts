import * as THREE from "three";
import { cloneFacadeMaps } from "./facade";

export function createStarfield(count: number): THREE.Points {
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) {
    const r = 180 + Math.random() * 80;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(THREE.MathUtils.randFloatSpread(2));
    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = Math.abs(r * Math.cos(phi)) * 0.7 + 10;
    positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const material = new THREE.PointsMaterial({
    color: 0xdde7ff,
    size: 0.7,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
  });
  const stars = new THREE.Points(geometry, material);
  stars.visible = false;
  return stars;
}

function cloudTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.clearRect(0, 0, 256, 256);
    const puff = (x: number, y: number, r: number, alpha: number) => {
      const gradient = ctx.createRadialGradient(x, y, r * 0.08, x, y, r);
      gradient.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
      gradient.addColorStop(0.45, `rgba(236, 244, 252, ${alpha * 0.72})`);
      gradient.addColorStop(1, "rgba(220, 232, 244, 0)");
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    };
    puff(128, 142, 108, 0.92);
    puff(74, 154, 74, 0.7);
    puff(182, 150, 78, 0.74);
    puff(128, 104, 66, 0.62);
    puff(108, 168, 52, 0.5);
    puff(156, 118, 48, 0.48);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export type CloudSea = {
  group: THREE.Group;
  left: THREE.Group;
  right: THREE.Group;
  sea: THREE.Group;
};

function addCloud(
  parent: THREE.Group,
  map: THREE.CanvasTexture,
  x: number,
  y: number,
  z: number,
  scale: number,
  opacity: number,
): void {
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map,
      transparent: true,
      depthWrite: false,
      opacity,
      color: 0xffffff,
    }),
  );
  sprite.position.set(x, y, z);
  sprite.scale.set(scale * 1.85, scale * 0.78, 1);
  parent.add(sprite);
}

export function createCloudBank(count: number): CloudSea {
  const group = new THREE.Group();
  const left = new THREE.Group();
  const right = new THREE.Group();
  const sea = new THREE.Group();
  const map = cloudTexture();

  const seaCount = Math.floor(count * 0.62);
  for (let i = 0; i < seaCount; i += 1) {
    const radius = 18 + Math.random() * 92;
    const angle = Math.random() * Math.PI * 2;
    addCloud(
      sea,
      map,
      Math.cos(angle) * radius,
      78 + Math.random() * 8,
      Math.sin(angle) * radius,
      22 + Math.random() * 28,
      0.78 + Math.random() * 0.2,
    );
  }

  const bankCount = Math.floor(count * 0.28);
  for (let i = 0; i < bankCount; i += 1) {
    const side = i % 2 === 0 ? left : right;
    const sign = side === left ? -1 : 1;
    addCloud(
      side,
      map,
      sign * (18 + Math.random() * 46),
      80 + Math.random() * 10,
      -10 + Math.random() * 50,
      18 + Math.random() * 22,
      0.62 + Math.random() * 0.28,
    );
  }

  const driftCount = count - seaCount - bankCount;
  for (let i = 0; i < driftCount; i += 1) {
    const radius = 28 + Math.random() * 78;
    const angle = Math.random() * Math.PI * 2;
    addCloud(
      group,
      map,
      Math.cos(angle) * radius,
      76 + Math.random() * 10,
      Math.sin(angle) * radius,
      14 + Math.random() * 16,
      0.42 + Math.random() * 0.28,
    );
  }

  for (let i = 0; i < Math.floor(count * 0.35); i += 1) {
    const angle = (i / Math.floor(count * 0.35)) * Math.PI * 2;
    const radius = 68 + Math.random() * 18;
    addCloud(
      sea,
      map,
      Math.cos(angle) * radius,
      79 + Math.random() * 7,
      Math.sin(angle) * radius,
      26 + Math.random() * 18,
      0.84,
    );
  }

  group.add(sea, left, right);
  return { group, left, right, sea };
}

export function createSky(): THREE.Mesh {
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uZenith: { value: new THREE.Color(0x7eb7ef) },
      uHorizon: { value: new THREE.Color(0xf4f8fc) },
      uDusk: { value: new THREE.Color(0xd2e0f0) },
    },
    vertexShader: `
      precision highp float;
      varying vec3 vPos;
      void main() {
        vPos = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      precision highp float;
      varying vec3 vPos;
      uniform vec3 uZenith;
      uniform vec3 uHorizon;
      uniform vec3 uDusk;
      void main() {
        float h = normalize(vPos).y;
        vec3 color = mix(uDusk, uHorizon, smoothstep(-0.18, 0.16, h));
        color = mix(color, uZenith, smoothstep(0.08, 0.68, h));
        gl_FragColor = vec4(color, 1.0);
      }
    `,
  });
  return new THREE.Mesh(new THREE.SphereGeometry(280, 32, 20), material);
}

export function createGround(): THREE.Mesh {
  const material = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uLine: { value: new THREE.Color(0x8aa0b4) },
      uBase: { value: new THREE.Color(0xd5dee8) },
      uWaveColor: { value: new THREE.Color(0xd2e0f0) },
      uWave: { value: 0 },
      uWaveOn: { value: 0 },
      uRipple: { value: new THREE.Vector3() },
      uRippleOn: { value: 0 },
    },
    vertexShader: `
      precision highp float;
      varying vec3 vWorld;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        vWorld = world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: `
      precision highp float;
      varying vec3 vWorld;
      uniform float uTime;
      uniform vec3 uLine;
      uniform vec3 uBase;
      uniform vec3 uWaveColor;
      uniform float uWave;
      uniform float uWaveOn;
      uniform vec3 uRipple;
      uniform float uRippleOn;

      void main() {
        vec2 p = vWorld.xz;
        float r = length(p);
        vec2 gridUv = p * 0.18;
        vec2 gridFw = max(fwidth(gridUv), vec2(0.0008));
        vec2 gridDist = abs(fract(gridUv - 0.5) - 0.5) / gridFw;
        float grid = 1.0 - min(min(gridDist.x, gridDist.y), 1.0);
        float fade = smoothstep(78.0, 18.0, r);
        vec3 color = mix(uBase, uLine, grid * 0.28 * fade);
        float avenue = 1.0 - smoothstep(0.35, 1.4, abs(p.x));
        avenue = max(avenue, 1.0 - smoothstep(0.35, 1.4, abs(p.y)));
        color = mix(color, uLine, avenue * 0.18 * fade);

        float waveDist = abs(r - uWave);
        float waveCore = 1.0 - smoothstep(0.0, 0.7, waveDist);
        float waveGlow = 1.0 - smoothstep(0.0, 2.8, waveDist);
        color += uWaveColor * (waveCore * 1.35 + waveGlow * 0.28) * uWaveOn;

        float rippleDist = length(p - uRipple.xz);
        float rippleDelta = abs(rippleDist - uRipple.y);
        float rippleCore = 1.0 - smoothstep(0.0, 0.58, rippleDelta);
        color += vec3(0.82, 0.94, 1.0) * rippleCore * 1.2 * uRippleOn;

        float edge = smoothstep(82.0, 72.0, r);
        gl_FragColor = vec4(color, edge * 0.38);
      }
    `,
    transparent: true,
  });
  const ground = new THREE.Mesh(new THREE.CircleGeometry(82, 80), material);
  ground.rotation.x = -Math.PI / 2;
  ground.renderOrder = 1;
  return ground;
}

export function createPulseRing(color: number, width = 1.15): THREE.Mesh {
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uCenter: { value: new THREE.Vector2() },
      uRadius: { value: 0 },
      uWidth: { value: width },
      uOpacity: { value: 0 },
      uColor: { value: new THREE.Color(color) },
    },
    vertexShader: `
      precision highp float;
      varying vec3 vWorld;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        vWorld = world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: `
      precision highp float;
      varying vec3 vWorld;
      uniform vec2 uCenter;
      uniform float uRadius;
      uniform float uWidth;
      uniform float uOpacity;
      uniform vec3 uColor;
      void main() {
        float dist = abs(length(vWorld.xz - uCenter) - uRadius);
        float core = 1.0 - smoothstep(0.0, uWidth * 0.42, dist);
        float glow = 1.0 - smoothstep(0.0, uWidth * 2.15, dist);
        float alpha = (core * 0.98 + glow * 0.34) * uOpacity;
        if (alpha < 0.012) discard;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
  });
  const ring = new THREE.Mesh(new THREE.CircleGeometry(86, 80), material);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.32;
  ring.renderOrder = 3;
  return ring;
}

export type FillerCity = {
  group: THREE.Group;
  windows: THREE.MeshStandardMaterial[];
};

function fillerMaterial(color: number, repeatX: number, repeatY: number): THREE.MeshStandardMaterial {
  const maps = cloneFacadeMaps(repeatX, repeatY);
  return new THREE.MeshStandardMaterial({
    color,
    map: maps.map,
    roughnessMap: maps.roughnessMap,
    metalnessMap: maps.metalnessMap,
    emissive: 0xd2e0f0,
    emissiveMap: maps.emissiveMap,
    emissiveIntensity: 0.1,
    metalness: 0.28,
    roughness: 0.52,
  });
}

export function createFillerCity(count: number, occupied: Array<{ x: number; z: number }> = []): FillerCity {
  const group = new THREE.Group();
  const windows: THREE.MeshStandardMaterial[] = [];
  const midMat = fillerMaterial(0xc5d0da, 1.6, 3.2);
  const glassMat = fillerMaterial(0xb7c6d4, 1.8, 4.0);
  const stepMat = fillerMaterial(0xd0d6dc, 1.4, 2.4);
  windows.push(midMat, glassMat, stepMat);

  const mid = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), midMat, count);
  const glass = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), glassMat, count);
  const steps = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), stepMat, count);
  const caps = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshStandardMaterial({ color: 0xaeb8c2, metalness: 0.22, roughness: 0.6 }),
    count,
  );
  const dummy = new THREE.Object3D();
  let midCount = 0;
  let glassCount = 0;
  let stepCount = 0;
  let placed = 0;
  let guard = 0;
  const target = Math.max(150, count);

  const blocked = (x: number, z: number) => {
    if (Math.hypot(x, z) < 13) return true;
    if (z > 50) return true;
    if (occupied.some((spot) => Math.hypot(spot.x - x, spot.z - z) < 6.4)) return true;
    return false;
  };

  while (placed < target && guard < target * 28) {
    guard += 1;
    const ring = 16 + Math.random() * 56;
    const angle = Math.random() * Math.PI * 2;
    const x = Math.cos(angle) * ring + THREE.MathUtils.randFloatSpread(3.2);
    const z = Math.sin(angle) * ring + THREE.MathUtils.randFloatSpread(3.2);
    if (blocked(x, z)) continue;
    const kind = placed % 5;
    const h = kind === 1 ? 7.5 + Math.random() * 6.5 : kind === 2 ? 5.2 + Math.random() * 4.4 : 4.2 + Math.random() * 7.2;
    const w = kind === 1 ? 1.7 + Math.random() * 1.3 : 1.9 + Math.random() * 1.8;
    const d = kind === 1 ? 1.7 + Math.random() * 1.3 : 1.8 + Math.random() * 1.7;
    dummy.position.set(x, h / 2, z);
    dummy.scale.set(w, h, d);
    dummy.rotation.set(0, Math.random() * Math.PI, 0);
    dummy.updateMatrix();
    if (kind === 1 && glassCount < count) {
      glass.setMatrixAt(glassCount, dummy.matrix);
      glassCount += 1;
    } else if (kind === 2 && stepCount < count) {
      steps.setMatrixAt(stepCount, dummy.matrix);
      stepCount += 1;
      dummy.position.y = h + 1.1;
      dummy.scale.set(w * 0.72, 2.1, d * 0.72);
      dummy.updateMatrix();
      caps.setMatrixAt(stepCount - 1, dummy.matrix);
    } else if (midCount < count) {
      mid.setMatrixAt(midCount, dummy.matrix);
      midCount += 1;
    }
    placed += 1;
  }

  mid.count = midCount;
  glass.count = glassCount;
  steps.count = stepCount;
  caps.count = stepCount;
  mid.instanceMatrix.needsUpdate = true;
  glass.instanceMatrix.needsUpdate = true;
  steps.instanceMatrix.needsUpdate = true;
  caps.instanceMatrix.needsUpdate = true;
  group.add(mid, glass, steps, caps);

  const bridgeMat = new THREE.MeshStandardMaterial({ color: 0xb7c2cc, metalness: 0.35, roughness: 0.42 });
  const bridges: Array<[number, number, number, number]> = [
    [-18, -8, 10, 0.2],
    [18, -8, 10, 0.2],
    [-18, 8, 10, 0.2],
    [18, 8, 10, 0.2],
    [0, -30, 14, Math.PI / 2],
    [0, 30, 14, Math.PI / 2],
  ];
  for (const [x, z, length, rot] of bridges) {
    const deck = new THREE.Mesh(new THREE.BoxGeometry(length, 0.22, 1.3), bridgeMat);
    deck.position.set(x, 3.4, z);
    deck.rotation.y = rot;
    group.add(deck);
  }

  return { group, windows };
}

export function tickAtmosphere(objects: THREE.Object3D[], time: number): void {
  for (const object of objects) {
    const material = (object as THREE.Mesh).material as THREE.ShaderMaterial | undefined;
    if (material && "uniforms" in material && material.uniforms.uTime) {
      material.uniforms.uTime.value = time;
    }
  }
}

export function tintClouds(root: THREE.Object3D, color: number, opacityScale = 1): void {
  root.traverse((child) => {
    const sprite = child as THREE.Sprite;
    if (!sprite.isSprite) return;
    sprite.material.color.setHex(color);
    const base = (sprite.material.userData.baseOpacity as number | undefined) ?? sprite.material.opacity;
    sprite.material.userData.baseOpacity = base;
    const fade = (sprite.material.userData.fade as number | undefined) ?? 1;
    sprite.material.opacity = Math.min(1, base * opacityScale * fade);
  });
}

export function fadeClouds(root: THREE.Object3D, fade: number): void {
  root.traverse((child) => {
    const sprite = child as THREE.Sprite;
    if (!sprite.isSprite) return;
    const base = (sprite.material.userData.baseOpacity as number | undefined) ?? sprite.material.opacity;
    sprite.material.userData.baseOpacity = base;
    sprite.material.userData.fade = fade;
    sprite.material.opacity = Math.min(1, base * fade);
  });
}