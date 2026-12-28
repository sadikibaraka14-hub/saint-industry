import * as THREE from "three";

export type FacadeMaps = {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  metalnessMap: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
};

let shared: FacadeMaps | null = null;

function canvasTexture(canvas: HTMLCanvasElement, colorSpace: THREE.ColorSpace | null): THREE.CanvasTexture {
  const texture = new THREE.CanvasTexture(canvas);
  if (colorSpace) texture.colorSpace = colorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

function paintFacade(): FacadeMaps {
  const size = 256;
  const cols = 8;
  const rows = 16;
  const cellW = size / cols;
  const cellH = size / rows;

  const albedo = document.createElement("canvas");
  const rough = document.createElement("canvas");
  const metal = document.createElement("canvas");
  const emit = document.createElement("canvas");
  albedo.width = rough.width = metal.width = emit.width = size;
  albedo.height = rough.height = metal.height = emit.height = size;

  const a = albedo.getContext("2d");
  const r = rough.getContext("2d");
  const m = metal.getContext("2d");
  const e = emit.getContext("2d");
  if (!a || !r || !m || !e) {
    const blank = canvasTexture(albedo, THREE.SRGBColorSpace);
    return { map: blank, roughnessMap: blank, metalnessMap: blank, emissiveMap: blank };
  }

  a.fillStyle = "#8b97a6";
  a.fillRect(0, 0, size, size);
  r.fillStyle = "#8a8a8a";
  r.fillRect(0, 0, size, size);
  m.fillStyle = "#2a2a2a";
  m.fillRect(0, 0, size, size);
  e.fillStyle = "#000000";
  e.fillRect(0, 0, size, size);

  for (let row = 0; row < rows; row += 1) {
    const y = row * cellH;
    a.fillStyle = "#6d7886";
    a.fillRect(0, y, size, 2.2);
    r.fillStyle = "#b0b0b0";
    r.fillRect(0, y, size, 2.2);
    m.fillStyle = "#1a1a1a";
    m.fillRect(0, y, size, 2.2);

    for (let col = 0; col < cols; col += 1) {
      const x = col * cellW;
      const lit = ((col * 17 + row * 11) % 9) > 2;
      const warm = ((col * 5 + row * 3) % 7) > 2;
      a.fillStyle = lit ? (warm ? "#e8f1fa" : "#d7e6f4") : "#6f8498";
      a.fillRect(x + 2.1, y + 3.1, cellW - 4.2, cellH - 5.2);
      r.fillStyle = lit ? "#2a2a2a" : "#3a3a3a";
      r.fillRect(x + 2.1, y + 3.1, cellW - 4.2, cellH - 5.2);
      m.fillStyle = "#d8d8d8";
      m.fillRect(x + 2.1, y + 3.1, cellW - 4.2, cellH - 5.2);
      e.fillStyle = lit ? (warm ? "#d2e0f0" : "#e8f1fa") : "#121418";
      e.fillRect(x + 2.6, y + 3.6, cellW - 5.2, cellH - 6.2);

      a.fillStyle = "#9aa6b4";
      a.fillRect(x, y, 2.1, cellH);
      r.fillStyle = "#9a9a9a";
      r.fillRect(x, y, 2.1, cellH);
      m.fillStyle = "#3a3a3a";
      m.fillRect(x, y, 2.1, cellH);
    }
  }

  return {
    map: canvasTexture(albedo, THREE.SRGBColorSpace),
    roughnessMap: canvasTexture(rough, null),
    metalnessMap: canvasTexture(metal, null),
    emissiveMap: canvasTexture(emit, THREE.SRGBColorSpace),
  };
}

export function getFacadeMaps(): FacadeMaps {
  if (!shared) shared = paintFacade();
  return shared;
}

export function cloneFacadeMaps(repeatX: number, repeatY: number): FacadeMaps {
  const source = getFacadeMaps();
  const clone = (texture: THREE.CanvasTexture) => {
    const next = texture.clone();
    next.repeat.set(repeatX, repeatY);
    next.needsUpdate = true;
    return next;
  };
  return {
    map: clone(source.map),
    roughnessMap: clone(source.roughnessMap),
    metalnessMap: clone(source.metalnessMap),
    emissiveMap: clone(source.emissiveMap),
  };
}

export function curtainWall(
  color: number,
  repeatX: number,
  repeatY: number,
  metalness: number,
  roughness: number,
  emissive = 0xd2e0f0,
): THREE.MeshPhysicalMaterial {
  const maps = cloneFacadeMaps(repeatX, repeatY);
  return new THREE.MeshPhysicalMaterial({
    color,
    map: maps.map,
    roughnessMap: maps.roughnessMap,
    metalnessMap: maps.metalnessMap,
    emissive,
    emissiveMap: maps.emissiveMap,
    emissiveIntensity: 0.16,
    metalness,
    roughness,
    clearcoat: 0.55,
    clearcoatRoughness: 0.18,
    envMapIntensity: 1.15,
  });
}

export function grassTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#6f9a55";
    ctx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 900; i += 1) {
      const x = Math.random() * 128;
      const y = Math.random() * 128;
      ctx.fillStyle = Math.random() > 0.5 ? "#7eae60" : "#5d8648";
      ctx.fillRect(x, y, 1.4, 2.4);
    }
  }
  const texture = canvasTexture(canvas, THREE.SRGBColorSpace);
  texture.repeat.set(8, 8);
  return texture;
}

export function sandTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#e2d2ae";
    ctx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 700; i += 1) {
      ctx.fillStyle = Math.random() > 0.5 ? "#eadcbd" : "#d4c29a";
      ctx.fillRect(Math.random() * 128, Math.random() * 128, 2, 1.4);
    }
  }
  const texture = canvasTexture(canvas, THREE.SRGBColorSpace);
  texture.repeat.set(10, 4);
  return texture;
}

export function signTexture(text: string, bg: string, fg: string, wide = false): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = wide ? 1024 : 256;
  canvas.height = wide ? 192 : 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = fg;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    if (wide) {
      const label = text.toUpperCase();
      let size = 92;
      ctx.font = `700 ${size}px "Avenir Next", "Segoe UI", sans-serif`;
      while (size > 36 && ctx.measureText(label).width > canvas.width - 64) {
        size -= 4;
        ctx.font = `700 ${size}px "Avenir Next", "Segoe UI", sans-serif`;
      }
      ctx.fillText(label, canvas.width / 2, canvas.height / 2 + 4);
    } else {
      ctx.font = '700 118px "Avenir Next", "Segoe UI", sans-serif';
      ctx.fillText(text || "◆", 128, 136);
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}