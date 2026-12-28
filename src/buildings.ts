import * as THREE from "three";
import { districtById, type Site } from "./catalog";
import { brandFor, type BrandLook } from "./brands";
import { curtainWall, signTexture } from "./facade";
import { logoTexture } from "./logos";

export type Headquarters = {
  site: Site;
  group: THREE.Group;
  marker: THREE.Object3D;
  pulse: THREE.Object3D[];
  beacon: THREE.Mesh;
  halo: THREE.Mesh;
  hit: THREE.Mesh;
  windows: THREE.MeshStandardMaterial[];
};

const solid = (color: number, metalness = 0.38, roughness = 0.42) =>
  new THREE.MeshStandardMaterial({ color, metalness, roughness });

const glowMat = (color: number, intensity = 1.6) =>
  new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: intensity,
    metalness: 0.12,
    roughness: 0.32,
  });

function mesh(
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  x = 0,
  y = 0,
  z = 0,
): THREE.Mesh {
  const item = new THREE.Mesh(geometry, material);
  item.position.set(x, y, z);
  return item;
}

function addPlaza(group: THREE.Group, radius: number, color: number): void {
  const pad = mesh(new THREE.CylinderGeometry(radius, radius + 0.25, 0.36, 18), solid(0xe8eef4, 0.18, 0.62), 0, 0.18, 0);
  const ring = mesh(new THREE.TorusGeometry(radius * 0.86, 0.05, 8, 28), glowMat(color, 1.05), 0, 0.38, 0);
  ring.rotation.x = Math.PI / 2;
  group.add(pad, ring);
}

function addWindows(windows: THREE.MeshStandardMaterial[], material: THREE.Material): void {
  if (material instanceof THREE.MeshStandardMaterial && material.emissiveMap) windows.push(material);
}

function brandFacade(brand: BrandLook, repeatX: number, repeatY: number): THREE.MeshPhysicalMaterial {
  return curtainWall(brand.body, repeatX, repeatY, brand.metalness, brand.roughness);
}

function addLedge(group: THREE.Group, width: number, y: number, color: number): void {
  group.add(mesh(new THREE.BoxGeometry(width + 0.35, 0.14, width + 0.35), solid(color, 0.45, 0.38), 0, y, 0));
}

function addRoofKit(
  group: THREE.Group,
  brand: BrandLook,
  width: number,
  y: number,
  pulse: THREE.Object3D[],
  kind: "spire" | "helipad" | "garden",
): void {
  const parapet = mesh(new THREE.BoxGeometry(width + 0.2, 0.28, width + 0.2), solid(brand.trim, 0.4, 0.4), 0, y + 0.1, 0);
  group.add(parapet);
  const skylight = mesh(
    new THREE.BoxGeometry(width * 0.28, 0.12, width * 0.28),
    new THREE.MeshPhysicalMaterial({ color: 0xd7e8f6, metalness: 0.2, roughness: 0.08, transmission: 0.35, transparent: true, opacity: 0.85 }),
    -width * 0.18,
    y + 0.28,
    -width * 0.12,
  );
  group.add(skylight);
  if (kind === "garden" || kind === "helipad") {
    const green = mesh(new THREE.BoxGeometry(width * 0.34, 0.16, width * 0.22), solid(0x4f8a45, 0.05, 0.86), width * 0.18, y + 0.26, width * 0.16);
    group.add(green);
  }
  if (kind === "helipad") {
    const pad = mesh(new THREE.CylinderGeometry(width * 0.28, width * 0.28, 0.06, 18), solid(0x2b3340, 0.3, 0.5), 0, y + 0.24, 0);
    const mark = mesh(new THREE.TorusGeometry(width * 0.18, 0.035, 8, 20), glowMat(0xf4f7fb, 0.8), 0, y + 0.3, 0);
    mark.rotation.x = Math.PI / 2;
    group.add(pad, mark);
  }
  if (kind === "spire") {
    const spire = mesh(new THREE.CylinderGeometry(0.05, 0.1, 2.8, 8), glowMat(brand.accent, 1.7), 0, y + 1.6, 0);
    group.add(spire);
    pulse.push(spire);
  }
}

function addCrownSign(group: THREE.Group, site: Site, brand: BrandLook, y: number, pulse: THREE.Object3D[]): void {
  const logo = logoTexture(site.custom ? site.id : site.id, site.name);
  const sign = mesh(
    new THREE.PlaneGeometry(2.5, 2.5),
    new THREE.MeshBasicMaterial({ map: logo, transparent: true }),
    0,
    y,
    0.12,
  );
  const back = sign.clone();
  back.rotation.y = Math.PI;
  back.position.z = -0.12;
  const nameMap = signTexture(site.name, brand.markBg, brand.markFg, true);
  const name = mesh(
    new THREE.PlaneGeometry(4.6, 0.86),
    new THREE.MeshBasicMaterial({ map: nameMap }),
    0,
    y - 1.85,
    0.14,
  );
  const nameBack = name.clone();
  nameBack.rotation.y = Math.PI;
  nameBack.position.z = -0.14;
  const crown = mesh(new THREE.BoxGeometry(2.8, 0.14, 2.8), glowMat(brand.accent, 1.45), 0, y - 1.4, 0);
  group.add(sign, back, name, nameBack, crown);
  pulse.push(crown);
}

function addFacadeName(group: THREE.Group, site: Site, brand: BrandLook, y: number, z: number): void {
  const map = signTexture(site.name, brand.markBg, brand.markFg, true);
  const plate = mesh(new THREE.PlaneGeometry(3.8, 0.72), new THREE.MeshBasicMaterial({ map }), 0, y, z);
  group.add(plate);
}

function roofKind(form: BrandLook["form"]): "spire" | "helipad" | "garden" {
  if (form === "spire" || form === "rocket" || form === "slash") return "spire";
  if (form === "monolith" || form === "twin" || form === "hall") return "helipad";
  return "garden";
}

function buildLandmark(site: Site): { group: THREE.Group; pulse: THREE.Object3D[]; height: number; windows: THREE.MeshStandardMaterial[] } {
  const group = new THREE.Group();
  const pulse: THREE.Object3D[] = [];
  const windows: THREE.MeshStandardMaterial[] = [];
  const brand = brandFor(site.id, site.accent, site.glow);
  addPlaza(group, 3.6, brand.accent);

  const body = brandFacade(brand, 2.4, 4.6);
  addWindows(windows, body);
  const trim = glowMat(brand.accent, 1.35);
  const metal = solid(brand.trim, Math.min(0.86, brand.metalness + 0.2), Math.max(0.16, brand.roughness - 0.08));
  const form = site.custom ? "hall" : brand.form;

  if (form === "monolith") {
    group.add(mesh(new THREE.BoxGeometry(5.2, 8.4, 5.2), body, 0, 4.5, 0));
    addLedge(group, 5.2, 8.8, brand.trim);
    const upper = brandFacade(brand, 2.0, 4.2);
    addWindows(windows, upper);
    group.add(mesh(new THREE.BoxGeometry(4.4, 10.2, 4.4), upper, 0, 14.1, 0));
    group.add(mesh(new THREE.BoxGeometry(4.8, 0.22, 0.16), trim, 0, 17.4, 2.25));
    addRoofKit(group, brand, 4.4, 19.3, pulse, roofKind(form));
    addFacadeName(group, site, brand, 11.2, 2.28);
    addCrownSign(group, site, brand, 21.4, pulse);
    return { group, pulse, height: 23, windows };
  }
  if (form === "spire") {
    group.add(mesh(new THREE.CylinderGeometry(1.7, 2.25, 8.2, 12), body, 0, 4.4, 0));
    addLedge(group, 3.6, 8.6, brand.trim);
    const shaft = brandFacade(brand, 1.6, 4.8);
    addWindows(windows, shaft);
    group.add(mesh(new THREE.CylinderGeometry(1.05, 1.55, 10.6, 12), shaft, 0, 14.1, 0));
    const band = mesh(new THREE.TorusGeometry(1.4, 0.08, 8, 22), trim, 0, 14.6, 0);
    band.rotation.x = Math.PI / 2;
    group.add(band, mesh(new THREE.ConeGeometry(1.15, 3.6, 10), metal, 0, 21.2, 0));
    addFacadeName(group, site, brand, 10.4, 1.7);
    addCrownSign(group, site, brand, 18.2, pulse);
    pulse.push(band);
    return { group, pulse, height: 24, windows };
  }
  if (form === "fins") {
    group.add(mesh(new THREE.BoxGeometry(3.4, 16.8, 3.4), body, 0, 8.7, 0));
    addLedge(group, 3.4, 12.4, brand.trim);
    const left = mesh(new THREE.BoxGeometry(0.16, 15.4, 2.7), glowMat(brand.accent, 1.3), -1.95, 8.3, 0);
    const right = mesh(new THREE.BoxGeometry(0.16, 15.4, 2.7), glowMat(brand.trim, 1.3), 1.95, 8.3, 0);
    group.add(left, right);
    addRoofKit(group, brand, 3.4, 17.2, pulse, "garden");
    addFacadeName(group, site, brand, 10.6, 1.78);
    addCrownSign(group, site, brand, 19.2, pulse);
    pulse.push(left, right);
    return { group, pulse, height: 21, windows };
  }
  if (form === "drum") {
    group.add(mesh(new THREE.CylinderGeometry(2.7, 3.05, 6.4, 22), body, 0, 3.5, 0));
    addLedge(group, 5.4, 6.8, brand.trim);
    const drum = brandFacade(brand, 3.2, 3.2);
    addWindows(windows, drum);
    group.add(mesh(new THREE.CylinderGeometry(2.35, 2.6, 5.6, 22), drum, 0, 9.7, 0));
    group.add(mesh(new THREE.SphereGeometry(2.2, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), solid(brand.body, brand.metalness, brand.roughness), 0, 12.5, 0));
    const ring = mesh(new THREE.TorusGeometry(2.6, 0.08, 8, 28), trim, 0, 8.4, 0);
    ring.rotation.x = Math.PI / 2;
    group.add(ring);
    addFacadeName(group, site, brand, 8.8, 2.5);
    addCrownSign(group, site, brand, 15.2, pulse);
    pulse.push(ring);
    return { group, pulse, height: 17, windows };
  }
  if (form === "twin") {
    const rightMat = brandFacade(brand, 1.5, 4.8);
    addWindows(windows, rightMat);
    group.add(mesh(new THREE.BoxGeometry(2.3, 14.6, 3.3), body, -1.45, 7.6, 0));
    group.add(mesh(new THREE.BoxGeometry(2.3, 16.8, 3.3), rightMat, 1.45, 8.7, 0));
    const bridge = mesh(new THREE.BoxGeometry(5.2, 0.28, 1.15), trim, 0, 11.4, 0);
    group.add(bridge);
    addRoofKit(group, brand, 2.3, 17.2, pulse, "helipad");
    addFacadeName(group, site, brand, 9.6, 1.72);
    addCrownSign(group, site, brand, 19.0, pulse);
    pulse.push(bridge);
    return { group, pulse, height: 21, windows };
  }
  if (form === "steps") {
    const tiers = [5.4, 4.4, 3.4, 2.4];
    let y = 0.4;
    tiers.forEach((size, index) => {
      const h = 3.15;
      const mat = brandFacade(brand, 1.8, 1.6);
      if (index % 2) mat.color.offsetHSL(0, 0, 0.04);
      addWindows(windows, mat);
      group.add(mesh(new THREE.BoxGeometry(size, h, size), mat, 0, y + h / 2, 0));
      addLedge(group, size, y + h, brand.trim);
      y += h;
    });
    addRoofKit(group, brand, 2.4, y, pulse, "garden");
    addFacadeName(group, site, brand, 6.4, 2.3);
    addCrownSign(group, site, brand, y + 2.2, pulse);
    return { group, pulse, height: y + 4, windows };
  }
  if (form === "rocket") {
    group.add(mesh(new THREE.CylinderGeometry(1.2, 1.85, 18.8, 16), metal, 0, 9.7, 0));
    group.add(mesh(new THREE.ConeGeometry(1.25, 4.6, 14), solid(0xf4f7fb, 0.7, 0.18), 0, 21.4, 0));
    group.add(mesh(new THREE.BoxGeometry(0.12, 3.4, 1.9), solid(brand.accent, 0.5, 0.3), 1.55, 2.3, 0));
    group.add(mesh(new THREE.BoxGeometry(1.9, 3.4, 0.12), solid(brand.accent, 0.5, 0.3), 0, 2.3, 1.55));
    addFacadeName(group, site, brand, 11.2, 1.45);
    addCrownSign(group, site, brand, 16.8, pulse);
    return { group, pulse, height: 24, windows };
  }
  if (form === "boutique") {
    group.add(mesh(new THREE.BoxGeometry(5.6, 7.2, 4.4), body, 0, 3.9, 0));
    addLedge(group, 5.6, 7.6, brand.trim);
    const upper = brandFacade(brand, 2.0, 2.8);
    addWindows(windows, upper);
    group.add(mesh(new THREE.BoxGeometry(4.4, 6.2, 3.6), upper, 0, 10.8, 0));
    group.add(mesh(new THREE.BoxGeometry(4.7, 0.2, 3.9), metal, 0, 14.0, 0));
    addRoofKit(group, brand, 4.4, 14.1, pulse, "garden");
    addFacadeName(group, site, brand, 8.8, 2.28);
    addCrownSign(group, site, brand, 16.2, pulse);
    return { group, pulse, height: 18, windows };
  }
  if (form === "slash") {
    group.add(mesh(new THREE.BoxGeometry(4.6, 18.0, 4.6), body, 0, 9.3, 0));
    addLedge(group, 4.6, 13.2, brand.trim);
    const slash = mesh(new THREE.BoxGeometry(0.18, 16.6, 0.18), glowMat(brand.accent, 1.6), 0.2, 9.3, 2.35);
    slash.rotation.z = -0.42;
    group.add(slash);
    addRoofKit(group, brand, 4.6, 18.4, pulse, "spire");
    addFacadeName(group, site, brand, 11.4, 2.38);
    addCrownSign(group, site, brand, 20.6, pulse);
    pulse.push(slash);
    return { group, pulse, height: 22, windows };
  }
  if (form === "wave") {
    group.add(mesh(new THREE.CylinderGeometry(2.4, 2.75, 13.8, 20), body, 0, 7.2, 0));
    for (let i = 0; i < 3; i += 1) {
      const wave = mesh(new THREE.TorusGeometry(2.65, 0.08, 8, 28, Math.PI * 1.15), glowMat(brand.accent, 1.4), 0, 4.3 + i * 2.3, 0);
      wave.rotation.x = Math.PI / 2.15;
      group.add(wave);
      pulse.push(wave);
    }
    addRoofKit(group, brand, 4.6, 14.2, pulse, "garden");
    addFacadeName(group, site, brand, 8.6, 2.55);
    addCrownSign(group, site, brand, 16.2, pulse);
    return { group, pulse, height: 18, windows };
  }
  if (form === "stripes") {
    group.add(mesh(new THREE.BoxGeometry(5.0, 15.6, 4.3), body, 0, 8.1, 0));
    for (let i = 0; i < 3; i += 1) {
      const stripe = mesh(new THREE.BoxGeometry(0.18, 13.8, 0.18), glowMat(brand.accent, 1.2), -0.7 + i * 0.7, 7.8, 2.22);
      stripe.rotation.z = -0.35;
      group.add(stripe);
      pulse.push(stripe);
    }
    addRoofKit(group, brand, 5.0, 16.0, pulse, "garden");
    addFacadeName(group, site, brand, 10.2, 2.22);
    addCrownSign(group, site, brand, 18.0, pulse);
    return { group, pulse, height: 20, windows };
  }
  if (form === "ring") {
    group.add(mesh(new THREE.BoxGeometry(4.8, 13.8, 4.8), body, 0, 7.2, 0));
    addLedge(group, 4.8, 10.4, brand.trim);
    const ring = mesh(new THREE.TorusGeometry(2.55, 0.16, 10, 28), glowMat(brand.accent, 1.5), 0, 14.6, 0);
    ring.rotation.x = Math.PI / 2;
    group.add(ring);
    addRoofKit(group, brand, 4.8, 14.2, pulse, "garden");
    addFacadeName(group, site, brand, 8.8, 2.48);
    addCrownSign(group, site, brand, 16.6, pulse);
    pulse.push(ring);
    return { group, pulse, height: 18, windows };
  }

  group.add(mesh(new THREE.BoxGeometry(6.4, 3.6, 4.8), body, 0, 2.1, 0));
  addLedge(group, 6.4, 4.0, brand.trim);
  const shaft = brandFacade(brand, 1.6, 4.0);
  addWindows(windows, shaft);
  group.add(mesh(new THREE.BoxGeometry(3.4, 11.8, 3.4), shaft, 0, 10.0, 0));
  addRoofKit(group, brand, 3.4, 16.0, pulse, roofKind(form));
  addFacadeName(group, site, brand, 9.4, 1.78);
  addCrownSign(group, site, brand, 18.0, pulse);
  return { group, pulse, height: 20, windows };
}

export function createHeadquarters(site: Site, x: number, z: number): Headquarters {
  const built = buildLandmark(site);
  const group = built.group;
  group.position.set(x, 0, z);
  group.lookAt(0, 0, 0);

  const hit = mesh(
    new THREE.CylinderGeometry(4.4, 4.4, Math.max(12, built.height), 8),
    new THREE.MeshBasicMaterial({ visible: false }),
    0,
    built.height * 0.5,
    0,
  );
  group.add(hit);

  const beacon = mesh(new THREE.TorusGeometry(1.35, 0.07, 8, 24), glowMat(0xd2e0f0, 2.1), 0, built.height - 1.1, 0);
  beacon.rotation.x = Math.PI / 2;
  beacon.visible = false;
  group.add(beacon);

  const halo = mesh(new THREE.TorusGeometry(3.05, 0.22, 10, 36), glowMat(site.glow, 3.2), 0, built.height - 1.8, 0);
  halo.rotation.x = Math.PI / 2;
  halo.visible = false;
  group.add(halo);

  const marker = new THREE.Object3D();
  marker.position.set(0, built.height + 0.6, 0);
  group.add(marker);

  group.traverse((child) => {
    child.userData.siteId = site.id;
    child.userData.district = site.district;
  });

  return { site, group, marker, pulse: built.pulse, beacon, halo, hit, windows: built.windows };
}

export function createDistrictPad(districtId: Site["district"]): THREE.Group {
  const district = districtById(districtId);
  const group = new THREE.Group();
  group.position.set(district.center.x, 0.04, district.center.z);
  const pad = mesh(
    new THREE.CircleGeometry(15.5, 36),
    new THREE.MeshStandardMaterial({
      color: 0xdfe7ef,
      emissive: district.accent,
      emissiveIntensity: 0.12,
      metalness: 0.12,
      roughness: 0.7,
    }),
  );
  pad.rotation.x = -Math.PI / 2;
  pad.userData.district = districtId;
  const ring = mesh(new THREE.TorusGeometry(15.2, 0.1, 8, 48), glowMat(district.glow, 1.05), 0, 0.16, 0);
  ring.rotation.x = Math.PI / 2;
  group.add(pad, ring);
  return group;
}

export function createSaintTower(): {
  group: THREE.Group;
  halo: THREE.Mesh;
  marker: THREE.Object3D;
  windows: THREE.MeshStandardMaterial[];
} {
  const group = new THREE.Group();
  const windows: THREE.MeshStandardMaterial[] = [];
  const gunmetal = solid(0x121418, 0.72, 0.34);
  const steel = solid(0x363c46, 0.86, 0.28);
  const iceMetal = solid(0xd2e0f0, 0.78, 0.22);
  const glass = (repeatX: number, repeatY: number, color = 0x363c46) => {
    const material = curtainWall(color, repeatX, repeatY, 0.72, 0.28, 0xd2e0f0);
    windows.push(material);
    return material;
  };

  const plaza = mesh(new THREE.CylinderGeometry(9.4, 10.2, 0.7, 32), solid(0x363c46, 0.42, 0.48), 0, 0.35, 0);
  const podium = mesh(new THREE.CylinderGeometry(7.4, 8.2, 2.2, 28), gunmetal, 0, 1.6, 0);
  const terrace = mesh(new THREE.CylinderGeometry(6.2, 6.6, 0.45, 28), steel, 0, 2.9, 0);

  const base = mesh(new THREE.BoxGeometry(8.4, 10.5, 8.4), glass(3.2, 3.6, 0x2a313a), 0, 8.3, 0);
  const mid = mesh(new THREE.BoxGeometry(6.2, 12.4, 6.2), glass(2.6, 4.4, 0x363c46), 0, 19.6, 0);
  const upper = mesh(new THREE.BoxGeometry(4.2, 11.6, 4.2), glass(2.0, 4.8, 0x3d4652), 0, 31.4, 0);
  const crownBlock = mesh(new THREE.BoxGeometry(2.8, 3.4, 2.8), glass(1.4, 1.6, 0x4a5562), 0, 38.8, 0);

  for (let i = 0; i < 8; i += 1) {
    const angle = (i / 8) * Math.PI * 2;
    const fin = mesh(
      new THREE.BoxGeometry(0.16, 28.5, 0.72),
      i % 2 === 0 ? steel : iceMetal,
      Math.cos(angle) * 4.55,
      18.6,
      Math.sin(angle) * 4.55,
    );
    fin.rotation.y = -angle;
    group.add(fin);
  }

  const belt = mesh(new THREE.TorusGeometry(4.7, 0.08, 8, 40), glowMat(0xd2e0f0, 1.5), 0, 14.2, 0);
  belt.rotation.x = Math.PI / 2;
  const crownRing = mesh(new THREE.CylinderGeometry(2.2, 2.5, 0.38, 16), steel, 0, 40.7, 0);
  const spire = mesh(new THREE.ConeGeometry(0.72, 7.4, 10), glowMat(0xffffff, 2.4), 0, 44.6, 0);
  const beacon = mesh(new THREE.SphereGeometry(0.42, 14, 14), glowMat(0xd2e0f0, 3.1), 0, 48.5, 0);
  const halo = mesh(new THREE.TorusGeometry(5.6, 0.15, 10, 64), glowMat(0xd2e0f0, 2.4), 0, 36.8, 0);
  halo.rotation.x = Math.PI / 2;
  const haloOuter = mesh(new THREE.TorusGeometry(6.8, 0.055, 8, 64), glowMat(0xffffff, 1.55), 0, 36.8, 0);
  haloOuter.rotation.x = Math.PI / 2;

  const logo = logoTexture("saint", "Saint Industry");
  const crest = mesh(new THREE.PlaneGeometry(3.2, 3.2), new THREE.MeshBasicMaterial({ map: logo, transparent: true }), 0, 36.2, 2.2);
  const nameMap = signTexture("SAINT INDUSTRY", "#121418", "#d2e0f0", true);
  const sign = mesh(new THREE.PlaneGeometry(11.6, 1.8), new THREE.MeshBasicMaterial({ map: nameMap }), 0, 27.4, 3.3);

  const helipad = mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.08, 18), solid(0x2b3340, 0.3, 0.5), 2.4, 40.9, 0);
  group.add(plaza, podium, terrace, base, mid, upper, crownBlock, belt, crownRing, spire, beacon, halo, haloOuter, crest, sign, helipad);
  const marker = new THREE.Object3D();
  marker.position.set(0, 42.5, 0);
  group.add(marker);
  group.userData.haloOuter = haloOuter;
  return { group, halo, marker, windows };
}

export function setWindowGlow(materials: THREE.MeshStandardMaterial[], intensity: number): void {
  for (const material of materials) material.emissiveIntensity = intensity;
}