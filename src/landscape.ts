import * as THREE from "three";
import { grassTexture, sandTexture } from "./facade";

export type Landscape = {
  group: THREE.Group;
  water: THREE.Mesh;
  trees: THREE.InstancedMesh;
};

function hashish(n: number): number {
  const value = Math.sin(n * 127.1) * 43758.5453;
  return value - Math.floor(value);
}

function grassMaterial(): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    map: grassTexture(),
    color: 0x6f9d55,
    roughness: 0.92,
    metalness: 0.02,
  });
}

function addPark(group: THREE.Group, x: number, z: number, radius: number): void {
  const park = new THREE.Mesh(new THREE.CircleGeometry(radius, 28), grassMaterial());
  park.rotation.x = -Math.PI / 2;
  park.position.set(x, 0.08, z);
  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 0.92, 0.08, 8, 36),
    new THREE.MeshStandardMaterial({ color: 0xd2e0f0, roughness: 0.55, metalness: 0.12 }),
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.set(x, 0.12, z);
  group.add(park, rim);
}

export function createLandscape(mobile: boolean): Landscape {
  const group = new THREE.Group();

  const meadow = new THREE.Mesh(new THREE.CircleGeometry(78, 64), grassMaterial());
  meadow.rotation.x = -Math.PI / 2;
  meadow.position.y = 0.03;
  group.add(meadow);

  addPark(group, 0, 0, 12.5);
  addPark(group, -18, -14, 7.4);
  addPark(group, 17, -16, 7.1);
  addPark(group, -16, 18, 7.6);
  addPark(group, 19, 15, 6.8);
  addPark(group, -32, 4, 6.4);
  addPark(group, 31, -3, 6.6);
  addPark(group, 6, -30, 6.2);
  addPark(group, -8, 32, 6.4);
  addPark(group, -24, 8, 5.6);
  addPark(group, 26, 10, 5.8);
  addPark(group, 10, 24, 5.4);
  addPark(group, -12, -26, 5.6);
  addPark(group, 8, 8, 4.8);
  addPark(group, -9, -7, 4.6);
  addPark(group, 14, -6, 4.4);
  addPark(group, -15, 6, 4.5);
  addPark(group, 22, 28, 5.2);
  addPark(group, -28, -22, 5.4);
  addPark(group, 4, 40, 6.8);
  addPark(group, -6, 46, 5.6);

  const avenue = new THREE.Mesh(
    new THREE.PlaneGeometry(7.2, 92),
    new THREE.MeshStandardMaterial({ color: 0xc5ced8, roughness: 0.78, metalness: 0.08 }),
  );
  avenue.rotation.x = -Math.PI / 2;
  avenue.position.y = 0.07;
  const cross = avenue.clone();
  cross.rotation.z = Math.PI / 2;
  group.add(avenue, cross);

  const beach = new THREE.Mesh(
    new THREE.PlaneGeometry(150, 16),
    new THREE.MeshStandardMaterial({ map: sandTexture(), color: 0xd5dde6, roughness: 0.95, metalness: 0.02 }),
  );
  beach.rotation.x = -Math.PI / 2;
  beach.position.set(0, 0.06, 58);
  group.add(beach);

  const water = new THREE.Mesh(
    new THREE.PlaneGeometry(190, 70, 1, 1),
    new THREE.MeshPhysicalMaterial({
      color: 0x2f7ea3,
      metalness: 0.72,
      roughness: 0.08,
      clearcoat: 0.8,
      clearcoatRoughness: 0.12,
      envMapIntensity: 1.35,
      transparent: true,
      opacity: 0.92,
    }),
  );
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, -0.15, 96);
  group.add(water);

  const trunkGeo = new THREE.CylinderGeometry(0.14, 0.26, 4.6, 7);
  const canopyGeo = new THREE.SphereGeometry(1.42, 8, 6);
  const crownGeo = new THREE.SphereGeometry(0.98, 7, 5);
  const lobeGeo = new THREE.SphereGeometry(0.82, 7, 5);
  const tuftGeo = new THREE.ConeGeometry(0.16, 0.62, 5);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4a3424, roughness: 0.9, metalness: 0.03 });
  const canopyMat = new THREE.MeshStandardMaterial({ color: 0x2f6b32, roughness: 0.82, metalness: 0.02 });
  const crownMat = new THREE.MeshStandardMaterial({ color: 0x4c8a3c, roughness: 0.76, metalness: 0.02 });
  const tuftMat = new THREE.MeshStandardMaterial({ color: 0x5d9444, roughness: 0.88, metalness: 0.01 });
  const count = mobile ? 260 : 460;
  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, count);
  const canopies = new THREE.InstancedMesh(canopyGeo, canopyMat, count);
  const crowns = new THREE.InstancedMesh(crownGeo, crownMat, count);
  const lobes = new THREE.InstancedMesh(lobeGeo, crownMat, count);
  const tuftCount = mobile ? 520 : 1100;
  const tufts = new THREE.InstancedMesh(tuftGeo, tuftMat, tuftCount);
  const dummy = new THREE.Object3D();
  let placed = 0;
  const spots: Array<[number, number]> = [];
  for (let i = 0; i < 18; i += 1) {
    spots.push([-4.2, -42 + i * 4.6], [4.2, -42 + i * 4.6], [-42 + i * 4.6, -4.2], [-42 + i * 4.6, 4.2]);
  }
  for (const [x, z] of [
    [-18, -14], [17, -16], [-16, 18], [19, 15], [-32, 4], [31, -3], [6, -30], [-8, 32], [0, 0],
    [-24, 8], [26, 10], [10, 24], [-12, -26], [8, 8], [-9, -7], [14, -6], [-15, 6], [22, 28], [-28, -22],
    [4, 40], [-6, 46],
  ] as Array<[number, number]>) {
    for (let i = 0; i < 14; i += 1) {
      const angle = (i / 14) * Math.PI * 2;
      spots.push([x + Math.cos(angle) * 6.8, z + Math.sin(angle) * 6.8]);
    }
  }
  for (let ring = 0; ring < 4; ring += 1) {
    const radius = 20 + ring * 8;
    const n = 16 + ring * 4;
    for (let i = 0; i < n; i += 1) {
      const angle = (i / n) * Math.PI * 2 + ring * 0.2;
      spots.push([Math.cos(angle) * radius, Math.sin(angle) * radius]);
    }
  }
  for (let i = 0; i < 36; i += 1) spots.push([-72 + i * 4.1, 52.5]);
  for (let i = 0; i < 28; i += 1) spots.push([-64 + i * 4.6, 48.2]);
  for (let i = 0; i < 22; i += 1) {
    const angle = (i / 22) * Math.PI * 2;
    spots.push([Math.cos(angle) * 46, Math.sin(angle) * 46]);
  }

  for (const [x, z] of spots) {
    if (placed >= count) break;
    if (Math.hypot(x, z) < 11) continue;
    if (Math.abs(x) < 4.2 || Math.abs(z) < 4.2) continue;
    const scale = 0.88 + (placed % 6) * 0.07;
    dummy.position.set(x, 2.3 * scale, z);
    dummy.rotation.set(0, (placed * 1.7) % (Math.PI * 2), 0);
    dummy.scale.set(scale, scale, scale);
    dummy.updateMatrix();
    trunks.setMatrixAt(placed, dummy.matrix);
    dummy.position.set(x, 4.55 * scale, z);
    dummy.scale.set(scale * 1.08, scale * 0.78, scale * 1.08);
    dummy.updateMatrix();
    canopies.setMatrixAt(placed, dummy.matrix);
    dummy.position.set(x + 0.42 * scale, 5.25 * scale, z - 0.18 * scale);
    dummy.scale.set(scale * 0.92, scale * 0.72, scale * 0.92);
    dummy.updateMatrix();
    crowns.setMatrixAt(placed, dummy.matrix);
    dummy.position.set(x - 0.5 * scale, 4.95 * scale, z + 0.28 * scale);
    dummy.scale.set(scale * 0.84, scale * 0.66, scale * 0.84);
    dummy.updateMatrix();
    lobes.setMatrixAt(placed, dummy.matrix);
    placed += 1;
  }
  trunks.count = placed;
  canopies.count = placed;
  crowns.count = placed;
  lobes.count = placed;
  trunks.instanceMatrix.needsUpdate = true;
  canopies.instanceMatrix.needsUpdate = true;
  crowns.instanceMatrix.needsUpdate = true;
  lobes.instanceMatrix.needsUpdate = true;

  let tufted = 0;
  for (let i = 0; i < tuftCount; i += 1) {
    const x = (hashish(i) - 0.5) * 140;
    const z = (hashish(i + 17) - 0.5) * 120;
    if (Math.abs(x) < 4.4 || Math.abs(z) < 4.4) continue;
    if (z > 50) continue;
    dummy.position.set(x, 0.34, z);
    dummy.rotation.set(0, hashish(i + 4) * Math.PI, (hashish(i + 9) - 0.5) * 0.25);
    dummy.scale.setScalar(0.7 + hashish(i + 2) * 0.7);
    dummy.updateMatrix();
    tufts.setMatrixAt(tufted, dummy.matrix);
    tufted += 1;
  }
  tufts.count = tufted;
  tufts.instanceMatrix.needsUpdate = true;
  group.add(trunks, canopies, crowns, lobes, tufts);

  return { group, water, trees: canopies };
}

export function tintLandscape(landscape: Landscape, night: boolean): void {
  const water = landscape.water.material as THREE.MeshPhysicalMaterial;
  water.color.setHex(night ? 0x16384c : 0x2f7ea3);
  water.emissive.setHex(night ? 0x0a2230 : 0x000000);
  water.emissiveIntensity = night ? 0.18 : 0;
}