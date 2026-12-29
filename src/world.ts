import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { CSS2DObject, CSS2DRenderer } from "three/examples/jsm/renderers/CSS2DRenderer.js";
import gsap from "gsap";
import { DISTRICTS, SITES, type DistrictId, type Site } from "./catalog";
import {
  createCloudBank,
  createFillerCity,
  createGround,
  createPulseRing,
  createSky,
  createStarfield,
  fadeClouds,
  tickAtmosphere,
  tintClouds,
  type CloudSea,
} from "./atmosphere";
import { createDistrictPad, createHeadquarters, createSaintTower, setWindowGlow, type Headquarters } from "./buildings";
import { createLandscape, tintLandscape, type Landscape } from "./landscape";
import { citySlot } from "./city-layout";
import { THEMES, type ThemeId } from "./theme";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

export type WorldHandlers = {
  onHover: (site: Site | null, point: { x: number; y: number } | null) => void;
  onSelect: (site: Site, point: { x: number; y: number }) => void;
  onTower: () => void;
  onAmbient: () => void;
};

export class CityWorld {
  readonly renderer: THREE.WebGLRenderer;
  readonly camera: THREE.PerspectiveCamera;
  readonly scene = new THREE.Scene();
  readonly controls: OrbitControls;
  readonly headquarters: Headquarters[] = [];

  private readonly labelRenderer: CSS2DRenderer;
  private readonly clock = new THREE.Clock();
  private readonly raycaster = new THREE.Raycaster();
  private readonly pointer = new THREE.Vector2();
  private readonly lookTarget = new THREE.Vector3(0, 16, 0);
  private readonly animated: THREE.Object3D[] = [];
  private readonly saintHalo: THREE.Mesh;
  private readonly saintHaloOuter: THREE.Mesh;
  private readonly saintWindows: THREE.MeshStandardMaterial[];
  private readonly clouds: CloudSea;
  private readonly stars: THREE.Points;
  private readonly sky: THREE.Mesh;
  private readonly ground: THREE.Mesh;
  private readonly hemi: THREE.HemisphereLight;
  private readonly sun: THREE.DirectionalLight;
  private readonly cityRoot = new THREE.Group();
  private readonly sites = new Map<string, Site>();
  private readonly handlers: WorldHandlers;
  private readonly canvas: HTMLCanvasElement;
  private entered = false;
  private flying = false;
  private hoverId: string | null = null;
  private pointerDown: { x: number; y: number } | null = null;
  private pinned = new Set<string>();
  private pinnedOnly = false;
  private glowScale = 1;
  private fogDensity = 0.0034;
  private focusDistrict: DistrictId | "all" = "all";
  private readonly saintGroup: THREE.Group;
  private readonly districtPads: THREE.Mesh[] = [];
  private readonly shockwave: THREE.Mesh;
  private readonly beam: THREE.Mesh;
  private readonly burst: THREE.Points;
  private readonly tether: THREE.Mesh;
  private readonly tetherGlow: THREE.Mesh;
  private readonly star: THREE.Mesh;
  private readonly rippleRing: THREE.Mesh;
  private readonly clickRing: THREE.Mesh;
  private readonly energyLines: THREE.Mesh[] = [];
  private hoverHq: Headquarters | null = null;
  private burstLife = 0;
  private readonly burstVelocity: Float32Array;
  private labelsVisible = false;
  private readonly landscape: Landscape;
  private fillerWindows: THREE.MeshStandardMaterial[] = [];
  private zoomGoal = 0;
  private readonly pinch = { active: false, distance: 0 };
  private lastTime = 0;
  private cloudFade = 1;
  private readonly mobile = window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 768;

  constructor(canvas: HTMLCanvasElement, labelRoot: HTMLElement, sites: Site[], handlers: WorldHandlers) {
    this.canvas = canvas;
    this.handlers = handlers;
    const mobile = this.mobile;

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: !mobile,
      alpha: false,
      powerPreference: "high-performance",
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, mobile ? 1.25 : 1.85));
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
    this.renderer.setClearColor(0xeef3f8, 1);

    const startFov = window.innerWidth < 768 ? 62 : 50;
    this.camera = new THREE.PerspectiveCamera(startFov, window.innerWidth / window.innerHeight, 0.1, 680);
    this.camera.position.set(0, 34, 28);
    this.lookTarget.set(0, 18, 0);

    this.labelRenderer = new CSS2DRenderer({ element: labelRoot });
    this.labelRenderer.setSize(window.innerWidth, window.innerHeight);
    labelRoot.style.position = "fixed";
    labelRoot.style.inset = "0";
    labelRoot.style.pointerEvents = "none";
    labelRoot.style.zIndex = "3";

    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.06;
    this.controls.enablePan = true;
    this.controls.minDistance = 16;
    this.controls.maxDistance = 160;
    this.controls.enableZoom = false;
    this.controls.zoomSpeed = 0.7;
    this.controls.maxPolarAngle = Math.PI * 0.48;
    this.controls.minPolarAngle = 0.18;
    this.controls.target.set(0, 10, 0);
    this.controls.enabled = false;
    canvas.style.touchAction = "none";

    this.scene.fog = new THREE.FogExp2(0xd7e6f4, 0.0085);
    this.sky = createSky();
    this.scene.add(this.sky);
    this.hemi = new THREE.HemisphereLight(0xf7fbff, 0xc5d4e4, 1.12);
    this.scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight(0xf4f8fc, 1.55);
    this.sun.position.set(-22, 38, 16);
    this.scene.add(this.sun);
    const rim = new THREE.PointLight(0xd2e0f0, 2.4, 80, 2);
    rim.position.set(0, 34, 0);
    this.scene.add(rim);

    this.stars = createStarfield(mobile ? 700 : 1400);
    this.scene.add(this.stars);

    this.clouds = createCloudBank(mobile ? 110 : 176);
    this.scene.add(this.clouds.group);

    this.ground = createGround();
    this.cityRoot.add(this.ground);
    this.animated.push(this.ground);
    this.landscape = createLandscape(mobile);
    this.cityRoot.add(this.landscape.group);

    const island = new THREE.Mesh(
      new THREE.CylinderGeometry(86, 80, 3.2, 56),
      new THREE.MeshStandardMaterial({ color: 0xc5d0dc, metalness: 0.16, roughness: 0.78 }),
    );
    island.position.y = -1.7;
    this.cityRoot.add(island);

    for (const district of DISTRICTS) {
      const pad = createDistrictPad(district.id);
      pad.visible = false;
      this.cityRoot.add(pad);
      this.districtPads.push(pad.children[0] as THREE.Mesh);
    }

    const saint = createSaintTower();
    this.saintHalo = saint.halo;
    this.saintHaloOuter = saint.group.userData.haloOuter as THREE.Mesh;
    this.saintWindows = saint.windows;
    this.saintGroup = saint.group;
    const towerHit = new THREE.Mesh(
      new THREE.CylinderGeometry(8.2, 8.2, 52, 10),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    towerHit.position.y = 25;
    towerHit.userData.tower = true;
    this.saintGroup.add(towerHit);
    this.cityRoot.add(saint.group);
    this.attachLabel(saint.marker, "Saint Industry", true, undefined, true);

    this.shockwave = createPulseRing(0xd2e0f0, 1.2);
    this.cityRoot.add(this.shockwave);

    for (const district of DISTRICTS) {
      const line = this.createEnergyLine(district.center.x, district.center.z, district.glow);
      this.energyLines.push(line);
      this.cityRoot.add(line);
    }

    this.beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.38, 1.05, 24, 12, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xd2e0f0,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }),
    );
    this.cityRoot.add(this.beam);

    const burstCount = 40;
    const burstPositions = new Float32Array(burstCount * 3);
    this.burstVelocity = new Float32Array(burstCount * 3);
    const burstGeo = new THREE.BufferGeometry();
    burstGeo.setAttribute("position", new THREE.BufferAttribute(burstPositions, 3));
    this.burst = new THREE.Points(
      burstGeo,
      new THREE.PointsMaterial({
        color: 0xe8f1fa,
        size: 3.2,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        sizeAttenuation: true,
      }),
    );
    this.cityRoot.add(this.burst);

    this.tether = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, 1, 8),
      new THREE.MeshBasicMaterial({
        color: 0xe8f1fa,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    this.tetherGlow = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36, 0.36, 1, 8),
      new THREE.MeshBasicMaterial({
        color: 0xd2e0f0,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    this.cityRoot.add(this.tether, this.tetherGlow);

    this.star = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.42, 11, 7),
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    this.scene.add(this.star);

    this.rippleRing = createPulseRing(0xd2e0f0, 0.95);
    this.rippleRing.position.y = 0.36;
    this.cityRoot.add(this.rippleRing);

    this.clickRing = createPulseRing(0xffffff, 0.85);
    this.clickRing.position.y = 0.38;
    this.cityRoot.add(this.clickRing);

    for (const site of sites) this.addSite(site, false);
    const occupied = this.headquarters.map((hq) => ({ x: hq.group.position.x, z: hq.group.position.z }));
    const filler = createFillerCity(mobile ? 168 : 236, occupied);
    this.fillerWindows = filler.windows;
    this.cityRoot.add(filler.group);

    this.cityRoot.visible = true;
    this.scene.add(this.cityRoot);

    this.bindPointer();
    this.bindZoom();
    window.addEventListener("resize", this.onResize);
    this.renderer.render(this.scene, this.camera);
  }

  resume(): void {
    this.renderer.setAnimationLoop(this.tick);
  }

  pause(): void {
    this.renderer.setAnimationLoop(null);
  }

  addSite(site: Site, reveal = true): void {
    if (this.sites.has(site.id)) return;
    this.sites.set(site.id, site);
    const index = site.custom
      ? SITES.length + [...this.sites.values()].filter((item) => item.custom).length - 1
      : Math.max(0, SITES.findIndex((item) => item.id === site.id));
    const { x, z } = citySlot(index, site.id);
    const hq = createHeadquarters(site, x, z);
    this.headquarters.push(hq);
    this.cityRoot.add(hq.group);
    this.attachLabel(hq.marker, site.name, false, site.id);
    this.applyPin(hq);
    this.applyFilter(hq);
    this.applyDistrictFocus();
    if (reveal) this.pulse(site.id);
  }

  siteById(id: string): Site | undefined {
    return this.sites.get(id);
  }

  allSites(): Site[] {
    return [...this.sites.values()];
  }

  setPinned(ids: string[]): void {
    this.pinned = new Set(ids);
    for (const hq of this.headquarters) this.applyPin(hq);
    this.refreshFilter();
  }

  setPinnedOnly(enabled: boolean): void {
    this.pinnedOnly = enabled;
    this.refreshFilter();
  }

  setTheme(theme: ThemeId): void {
    const look = THEMES[theme];
    this.glowScale = look.glow;
    this.fogDensity = look.fogDensity;
    const fog = this.scene.fog as THREE.FogExp2;
    fog.color.setHex(look.fog);
    if (this.entered) fog.density = look.fogDensity;
    this.renderer.setClearColor(look.clear, 1);
    this.renderer.toneMappingExposure = look.exposure;
    this.hemi.color.setHex(look.hemiSky);
    this.hemi.groundColor.setHex(look.hemiGround);
    this.hemi.intensity = look.hemiIntensity;
    this.sun.color.setHex(look.sun);
    this.sun.intensity = look.sunIntensity;
    this.stars.visible = theme === "night";

    const skyMat = this.sky.material as THREE.ShaderMaterial;
    skyMat.uniforms.uZenith.value.setHex(look.skyZenith);
    skyMat.uniforms.uHorizon.value.setHex(look.skyHorizon);
    skyMat.uniforms.uDusk.value.setHex(look.skyDusk);

    const groundMat = this.ground.material as THREE.ShaderMaterial;
    groundMat.uniforms.uBase.value.setHex(look.groundBase);
    groundMat.uniforms.uLine.value.setHex(look.groundLine);
    const waveColor = theme === "day" ? 0xd2e0f0 : 0xe8f1fa;
    groundMat.uniforms.uWaveColor.value.setHex(waveColor);
    (this.shockwave.material as THREE.ShaderMaterial).uniforms.uColor.value.setHex(waveColor);
    (this.clickRing.material as THREE.ShaderMaterial).uniforms.uColor.value.setHex(theme === "day" ? 0x363c46 : 0xffffff);
    (this.rippleRing.material as THREE.ShaderMaterial).uniforms.uColor.value.setHex(theme === "day" ? 0x363c46 : 0xd2e0f0);

    tintClouds(this.clouds.group, look.cloud, (theme === "day" ? 1 : 0.82) * this.cloudFade);
    tintLandscape(this.landscape, theme === "night");
    setWindowGlow(this.saintWindows, look.windowGlow);
    setWindowGlow(this.fillerWindows, look.windowGlow * 0.72);
    for (const hq of this.headquarters) setWindowGlow(hq.windows, look.windowGlow);

    this.cityRoot.traverse((child) => {
      const material = (child as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
      if (!material || material.emissiveIntensity === undefined) return;
      if (material.emissiveMap) return;
      if (material.userData.baseEmissive === undefined) material.userData.baseEmissive = material.emissiveIntensity;
      material.emissiveIntensity = material.userData.baseEmissive * this.glowScale;
    });
  }

  fireTower(): void {
    const groundMat = this.ground.material as THREE.ShaderMaterial;
    const waveMat = this.shockwave.material as THREE.ShaderMaterial;
    gsap.killTweensOf(groundMat.uniforms.uWave);
    gsap.killTweensOf(groundMat.uniforms.uWaveOn);
    gsap.killTweensOf(waveMat.uniforms.uRadius);
    gsap.killTweensOf(waveMat.uniforms.uOpacity);
    groundMat.uniforms.uWave.value = 0;
    groundMat.uniforms.uWaveOn.value = 1;
    waveMat.uniforms.uCenter.value.set(0, 0);
    waveMat.uniforms.uRadius.value = 1.4;
    waveMat.uniforms.uOpacity.value = 1;
    gsap.to(groundMat.uniforms.uWave, { value: 78, duration: 1.45, ease: "power2.out" });
    gsap.to(waveMat.uniforms.uRadius, { value: 78, duration: 1.45, ease: "power2.out" });
    gsap.to(groundMat.uniforms.uWaveOn, { value: 0, duration: 1.45, ease: "power1.in" });
    gsap.to(waveMat.uniforms.uOpacity, {
      value: 0,
      duration: 1.45,
      ease: "power1.in",
      onComplete: () => {
        waveMat.uniforms.uOpacity.value = 0;
        groundMat.uniforms.uWaveOn.value = 0;
      },
    });
    this.energyLines.forEach((line, index) => {
      const material = line.material as THREE.MeshBasicMaterial;
      gsap.killTweensOf(material);
      gsap.fromTo(
        material,
        { opacity: 0.16 },
        { opacity: 0.9, duration: 0.24, delay: 0.18 + index * 0.16, yoyo: true, repeat: 1, ease: "power2.out" },
      );
    });
    this.districtPads.forEach((pad, index) => {
      const material = pad.material as THREE.MeshStandardMaterial;
      const base = (material.userData.baseEmissive as number | undefined) ?? material.emissiveIntensity;
      gsap.killTweensOf(material);
      gsap.fromTo(
        material,
        { emissiveIntensity: base },
        { emissiveIntensity: base * 3.4, duration: 0.28, delay: 0.2 + index * 0.18, yoyo: true, repeat: 1, ease: "power2.out" },
      );
    });
  }

  burstBuilding(siteId: string): void {
    const hq = this.headquarters.find((item) => item.site.id === siteId);
    if (!hq) return;
    const origin = hq.group.position;
    gsap.killTweensOf(this.beam.scale);
    gsap.killTweensOf(this.beam.material);
    gsap.killTweensOf(hq.group.position);
    this.beam.position.set(origin.x, 12, origin.z);
    (this.beam.material as THREE.MeshBasicMaterial).opacity = 0.9;
    gsap.fromTo(this.beam.scale, { y: 0.15 }, { y: 1, duration: 0.2, ease: "power2.out" });
    gsap.to(this.beam.material as THREE.MeshBasicMaterial, { opacity: 0, duration: 0.78, delay: 0.16 });
    gsap.fromTo(hq.group.position, { y: 0 }, { y: 1.2, duration: 0.14, yoyo: true, repeat: 1, ease: "power2.out" });

    const clickMat = this.clickRing.material as THREE.ShaderMaterial;
    gsap.killTweensOf(clickMat.uniforms.uRadius);
    gsap.killTweensOf(clickMat.uniforms.uOpacity);
    clickMat.uniforms.uCenter.value.set(origin.x, origin.z);
    clickMat.uniforms.uRadius.value = 1.1;
    clickMat.uniforms.uOpacity.value = 1;
    gsap.to(clickMat.uniforms.uRadius, { value: 8.4, duration: 0.52, ease: "power2.out" });
    gsap.to(clickMat.uniforms.uOpacity, { value: 0, duration: 0.52, ease: "power1.in" });

    const positions = this.burst.geometry.getAttribute("position") as THREE.BufferAttribute;
    for (let i = 0; i < positions.count; i += 1) {
      positions.setXYZ(i, origin.x, 2.4, origin.z);
      this.burstVelocity[i * 3] = THREE.MathUtils.randFloatSpread(11);
      this.burstVelocity[i * 3 + 1] = 6 + Math.random() * 10;
      this.burstVelocity[i * 3 + 2] = THREE.MathUtils.randFloatSpread(11);
    }
    positions.needsUpdate = true;
    (this.burst.material as THREE.PointsMaterial).opacity = 1;
    this.burstLife = 0.78;
  }

  private setHoverFx(hq: Headquarters | null): void {
    if (this.hoverHq && this.hoverHq !== hq) {
      this.hoverHq.halo.visible = false;
      this.hoverHq.halo.position.y = this.hoverHq.marker.position.y - 2.1;
      this.hoverHq.halo.scale.setScalar(1);
    }
    this.hoverHq = hq;
    const tetherMat = this.tether.material as THREE.MeshBasicMaterial;
    const glowMat = this.tetherGlow.material as THREE.MeshBasicMaterial;
    if (!hq) {
      tetherMat.opacity = 0;
      glowMat.opacity = 0;
      return;
    }
    hq.halo.visible = true;
    tetherMat.opacity = 0.9;
    glowMat.opacity = 0.34;
    this.pulse(hq.site.id);
  }

  private ambientAt(clientX: number, clientY: number): void {
    const rect = this.canvas.getBoundingClientRect();
    this.pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hit = this.raycaster.intersectObject(this.ground, false)[0];
    if (hit) {
      const groundMat = this.ground.material as THREE.ShaderMaterial;
      gsap.killTweensOf(groundMat.uniforms.uRipple.value);
      gsap.killTweensOf(groundMat.uniforms.uRippleOn);
      const rippleMat = this.rippleRing.material as THREE.ShaderMaterial;
      gsap.killTweensOf(rippleMat.uniforms.uRadius);
      gsap.killTweensOf(rippleMat.uniforms.uOpacity);
      groundMat.uniforms.uRipple.value.set(hit.point.x, 0.4, hit.point.z);
      groundMat.uniforms.uRippleOn.value = 1.2;
      gsap.to(groundMat.uniforms.uRipple.value, { y: 22, duration: 0.85, ease: "power1.out" });
      gsap.to(groundMat.uniforms.uRippleOn, { value: 0, duration: 0.85, ease: "power1.in" });
      rippleMat.uniforms.uCenter.value.set(hit.point.x, hit.point.z);
      rippleMat.uniforms.uRadius.value = 0.6;
      rippleMat.uniforms.uOpacity.value = 1;
      gsap.to(rippleMat.uniforms.uRadius, { value: 22, duration: 0.85, ease: "power1.out" });
      gsap.to(rippleMat.uniforms.uOpacity, { value: 0, duration: 0.85, ease: "power1.in" });
      return;
    }
    const start = new THREE.Vector3(-52, 54, -28);
    const end = new THREE.Vector3(48, 30, 22);
    const dir = end.clone().sub(start).normalize();
    gsap.killTweensOf(this.star.position);
    gsap.killTweensOf(this.star.material);
    this.star.position.copy(start);
    this.star.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    (this.star.material as THREE.MeshBasicMaterial).opacity = 1;
    gsap.to(this.star.position, { x: end.x, y: end.y, z: end.z, duration: 0.72, ease: "power1.in" });
    gsap.to(this.star.material as THREE.MeshBasicMaterial, { opacity: 0, duration: 0.72 });
  }

  private createEnergyLine(x: number, z: number, color: number): THREE.Mesh {
    const from = new THREE.Vector3(0, 0.48, 0);
    const to = new THREE.Vector3(x, 0.48, z);
    const dir = to.clone().sub(from);
    const length = dir.length();
    const line = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.22, length, 8),
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.16,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    line.position.copy(from).add(to).multiplyScalar(0.5);
    line.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    return line;
  }

  prepareArrival(): void {
    this.camera.position.set(0, 88, 20);
    this.lookTarget.set(0, 26, -4);
    this.clouds.left.position.x = 0;
    this.clouds.right.position.x = 0;
    this.cloudFade = 1;
    fadeClouds(this.clouds.group, 1);
  }

  enterCity(immediate = false): Promise<void> {
    if (this.entered) return Promise.resolve();
    this.entered = true;
    this.flying = true;
    const fog = this.scene.fog as THREE.FogExp2;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches || immediate;

    return new Promise((resolve) => {
      const mobile = window.innerWidth < 768;
      const settle = mobile ? { x: 0, y: 52, z: 108 } : { x: 0, y: 44, z: 96 };
      const finish = () => {
        this.flying = false;
        this.controls.enabled = true;
        this.controls.target.set(0, 10, 0);
        this.camera.position.set(settle.x, settle.y, settle.z);
        this.camera.lookAt(this.controls.target);
        this.cloudFade = 0.28;
        fadeClouds(this.clouds.group, this.cloudFade);
        resolve();
      };

      if (reduce) {
        this.camera.position.set(settle.x, settle.y, settle.z);
        this.lookTarget.set(0, 10, 0);
        fog.density = this.fogDensity;
        this.clouds.left.position.x = -46;
        this.clouds.right.position.x = 46;
        finish();
        return;
      }

      this.prepareArrival();
      let settled = false;
      const settleOnce = () => {
        if (settled) return;
        settled = true;
        finish();
      };
      window.setTimeout(settleOnce, 5200);
      const cloudState = { fade: 1 };
      const tl = gsap.timeline({ onComplete: settleOnce });
      tl.to(this.clouds.left.position, { x: -54, duration: 3.1, ease: "sine.inOut" }, 0);
      tl.to(this.clouds.right.position, { x: 54, duration: 3.1, ease: "sine.inOut" }, 0);
      tl.to(cloudState, {
        fade: 0.28,
        duration: 3.2,
        ease: "sine.inOut",
        onUpdate: () => {
          this.cloudFade = cloudState.fade;
          fadeClouds(this.clouds.group, cloudState.fade);
        },
      }, 0.2);
      tl.to(this.camera.position, { x: 0, y: 62, z: 48, duration: 1.7, ease: "sine.inOut" }, 0);
      tl.to(this.lookTarget, { x: 0, y: 18, z: 0, duration: 1.7, ease: "sine.inOut" }, 0);
      tl.to(fog, { density: 0.008, duration: 1.4, ease: "sine.out" }, 0);
      tl.to(this.camera.position, { x: settle.x, y: settle.y, z: settle.z, duration: 2.15, ease: "sine.inOut" }, 1.7);
      tl.to(this.lookTarget, { x: 0, y: 10, z: 0, duration: 2.05, ease: "sine.inOut" }, 1.7);
      tl.to(fog, { density: this.fogDensity, duration: 1.9, ease: "sine.inOut" }, 1.7);
    });
  }

  flyToDistrict(id: DistrictId | "all"): void {
    if (!this.entered) return;
    this.focusDistrict = id;
    this.applyDistrictFocus();
    if (id === "all") {
      const mobile = window.innerWidth < 768;
      gsap.to(this.controls.target, { x: 0, y: 10, z: 0, duration: 1.15, ease: "power2.inOut" });
      gsap.to(this.camera.position, {
        x: 0,
        y: mobile ? 52 : 44,
        z: mobile ? 108 : 96,
        duration: 1.15,
        ease: "power2.inOut",
      });
      return;
    }
    const towers = this.headquarters.filter((hq) => hq.site.district === id);
    const center = towers.reduce(
      (sum, hq) => ({ x: sum.x + hq.group.position.x, z: sum.z + hq.group.position.z }),
      { x: 0, z: 0 },
    );
    const count = Math.max(1, towers.length);
    const x = center.x / count;
    const z = center.z / count;
    gsap.to(this.controls.target, { x, y: 8, z, duration: 1.15, ease: "power2.inOut" });
    gsap.to(this.camera.position, {
      x: x * 0.35,
      y: 34,
      z: z * 0.35 + 62,
      duration: 1.15,
      ease: "power2.inOut",
    });
  }

  flyTo(site: Site): void {
    const hq = this.headquarters.find((item) => item.site.id === site.id);
    if (!hq || !this.entered) return;
    const target = new THREE.Vector3();
    hq.group.getWorldPosition(target);
    const offset = target.clone().setY(0);
    if (offset.lengthSq() < 0.01) offset.set(0, 0, 1);
    offset.normalize().multiplyScalar(16);
    const dest = target.clone().add(offset).setY(18);
    gsap.to(this.controls.target, { x: target.x, y: 6, z: target.z, duration: 0.9, ease: "power2.inOut" });
    gsap.to(this.camera.position, { x: dest.x, y: dest.y, z: dest.z, duration: 0.9, ease: "power2.inOut" });
    this.pulse(site.id);
    this.burstBuilding(site.id);
  }

  pulse(siteId: string): void {
    const hq = this.headquarters.find((item) => item.site.id === siteId);
    if (!hq) return;
    for (const part of hq.pulse) {
      const material = (part as THREE.Mesh).material as THREE.MeshStandardMaterial;
      if (!material || material.emissiveIntensity === undefined) continue;
      const base = (material.userData.baseEmissive as number | undefined) ?? material.emissiveIntensity;
      gsap.fromTo(
        material,
        { emissiveIntensity: base * this.glowScale * 2.2 },
        { emissiveIntensity: base * this.glowScale, duration: 0.7, ease: "power2.out" },
      );
    }
    const label = hq.marker.userData.label as HTMLElement | undefined;
    label?.classList.add("hot");
    window.setTimeout(() => label?.classList.remove("hot"), 700);
  }

  zoomBy(delta: number): void {
    const offset = this.camera.position.clone().sub(this.controls.target);
    const next = THREE.MathUtils.clamp(offset.length() + delta, this.controls.minDistance, this.controls.maxDistance);
    this.zoomGoal = next;
  }

  overview(): void {
    this.flyToDistrict("all");
  }

  setLabelsVisible(visible: boolean): void {
    this.labelsVisible = visible;
    this.labelRenderer.domElement.style.opacity = visible ? "1" : "0";
  }

  private applyDistrictFocus(): void {
    for (const hq of this.headquarters) {
      const focused = this.focusDistrict === "all" || hq.site.district === this.focusDistrict;
      hq.group.traverse((child) => {
        const material = (child as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
        if (!material || material.opacity === undefined) return;
        if (material.userData.baseOpacity === undefined) material.userData.baseOpacity = material.transparent ? material.opacity : 1;
      });
      hq.group.scale.setScalar(focused ? 1 : 0.92);
      const label = hq.marker.userData.label as HTMLElement | undefined;
      label?.classList.toggle("dim", !focused);
    }
    for (const pad of this.districtPads) {
      const material = pad.material as THREE.MeshStandardMaterial;
      const focused = this.focusDistrict === "all" || pad.userData.district === this.focusDistrict;
      material.emissiveIntensity = focused ? 0.22 : 0.05;
    }
  }

  private applyPin(hq: Headquarters): void {
    const pinned = this.pinned.has(hq.site.id);
    hq.beacon.visible = pinned;
    const label = hq.marker.userData.label as HTMLElement | undefined;
    label?.classList.toggle("pinned", pinned);
  }

  private applyFilter(hq: Headquarters): void {
    const show = !this.pinnedOnly || this.pinned.has(hq.site.id);
    hq.group.visible = show;
    const label = hq.marker.userData.label as HTMLElement | undefined;
    if (label) label.style.display = show ? "" : "none";
  }

  private refreshFilter(): void {
    for (const hq of this.headquarters) this.applyFilter(hq);
  }

  private attachLabel(anchor: THREE.Object3D, text: string, saint: boolean, siteId?: string, tower = false): void {
    const el = document.createElement("button");
    el.type = "button";
    el.className = saint ? "city-label saint" : "city-label";
    el.textContent = text;
    el.style.pointerEvents = "auto";
    if (tower) {
      el.addEventListener("click", (event) => {
        event.stopPropagation();
        if (!this.entered) return;
        this.fireTower();
        this.handlers.onTower();
      });
    }
    if (siteId) {
      el.dataset.siteId = siteId;
      el.addEventListener("pointerenter", () => {
        const hq = this.headquarters.find((item) => item.site.id === siteId) ?? null;
        this.setHoverFx(hq);
      });
      el.addEventListener("pointerleave", () => this.setHoverFx(null));
      el.addEventListener("click", (event) => {
        event.stopPropagation();
        const site = this.sites.get(siteId);
        if (!site || !this.entered) return;
        this.flyTo(site);
        this.handlers.onSelect(site, { x: event.clientX, y: event.clientY });
      });
    }
    const label = new CSS2DObject(el);
    anchor.add(label);
    anchor.userData.label = el;
  }

  private bindZoom(): void {
    this.canvas.addEventListener(
      "wheel",
      (event) => {
        if (!this.entered) return;
        event.preventDefault();
        const offset = this.camera.position.distanceTo(this.controls.target);
        this.zoomGoal = THREE.MathUtils.clamp(offset + event.deltaY * 0.045, this.controls.minDistance, this.controls.maxDistance);
      },
      { passive: false },
    );
    this.canvas.addEventListener("touchstart", (event) => {
      if (event.touches.length === 2) {
        this.pinch.active = true;
        this.pinch.distance = Math.hypot(
          event.touches[0].clientX - event.touches[1].clientX,
          event.touches[0].clientY - event.touches[1].clientY,
        );
      }
    }, { passive: true });
    this.canvas.addEventListener("touchmove", (event) => {
      if (!this.entered || event.touches.length !== 2 || !this.pinch.active) return;
      const distance = Math.hypot(
        event.touches[0].clientX - event.touches[1].clientX,
        event.touches[0].clientY - event.touches[1].clientY,
      );
      const offset = this.camera.position.distanceTo(this.controls.target);
      this.zoomGoal = THREE.MathUtils.clamp(offset + (this.pinch.distance - distance) * 0.12, this.controls.minDistance, this.controls.maxDistance);
      this.pinch.distance = distance;
    }, { passive: true });
    this.canvas.addEventListener("touchend", () => {
      this.pinch.active = false;
    });
  }

  private bindPointer(): void {
    this.canvas.addEventListener("pointerdown", (event) => {
      this.pointerDown = { x: event.clientX, y: event.clientY };
    });
    this.canvas.addEventListener("pointerup", (event) => {
      if (!this.entered || !this.pointerDown) return;
      const dx = event.clientX - this.pointerDown.x;
      const dy = event.clientY - this.pointerDown.y;
      this.pointerDown = null;
      if (Math.hypot(dx, dy) > 7) return;
      if (this.pickTower(event.clientX, event.clientY)) {
        this.fireTower();
        this.handlers.onTower();
        return;
      }
      const site = this.pick(event.clientX, event.clientY);
      if (site) {
        this.flyTo(site);
        this.handlers.onSelect(site, { x: event.clientX, y: event.clientY });
        return;
      }
      this.ambientAt(event.clientX, event.clientY);
      this.handlers.onAmbient();
    });
    this.canvas.addEventListener("pointermove", (event) => {
      if (!this.entered || event.pointerType !== "mouse") return;
      const site = this.pick(event.clientX, event.clientY);
      const id = site?.id ?? null;
      if (id !== this.hoverId) {
        this.hoverId = id;
        this.canvas.style.cursor = site || this.pickTower(event.clientX, event.clientY) ? "pointer" : "grab";
        const hq = site ? this.headquarters.find((item) => item.site.id === site.id) ?? null : null;
        this.setHoverFx(hq);
        this.handlers.onHover(site, site ? { x: event.clientX, y: event.clientY } : null);
      } else if (site) {
        this.handlers.onHover(site, { x: event.clientX, y: event.clientY });
      }
    });
  }

  private pickTower(clientX: number, clientY: number): boolean {
    const rect = this.canvas.getBoundingClientRect();
    this.pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    return this.raycaster.intersectObject(this.saintGroup, true).length > 0;
  }

  private pick(clientX: number, clientY: number): Site | null {
    const rect = this.canvas.getBoundingClientRect();
    this.pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const visible = this.headquarters.filter((item) => item.group.visible).map((item) => item.group);
    const hits = this.raycaster.intersectObjects(visible, true);
    const id = hits[0]?.object.userData.siteId as string | undefined;
    return id ? this.sites.get(id) ?? null : null;
  }

  private onResize = (): void => {
    const width = window.innerWidth;
    const height = window.innerHeight;
    this.camera.aspect = width / height;
    this.camera.fov = width < 768 ? 62 : 50;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, width < 768 || this.mobile ? 1.25 : 1.85));
    this.renderer.setSize(width, height, false);
    this.labelRenderer.setSize(width, height);
  };

  private tick = (): void => {
    const time = this.clock.getElapsedTime();
    const dt = Math.min(0.05, Math.max(0.001, time - this.lastTime || 0.016));
    this.lastTime = time;
    tickAtmosphere(this.animated, time);

    this.clouds.group.rotation.y = time * 0.01;
    this.clouds.sea.position.x = Math.sin(time * 0.08) * 1.4;
    if (!this.entered) this.camera.position.x = Math.sin(time * 0.16) * 1.8;

    this.saintHalo.rotation.z = time * 0.35;
    this.saintHaloOuter.rotation.z = -time * 0.22;
    const haloMat = this.saintHalo.material as THREE.MeshStandardMaterial;
    haloMat.emissiveIntensity = (1.8 + Math.sin(time * 2.1) * 0.5) * this.glowScale;

    if (this.burstLife > 0) {
      this.burstLife -= dt;
      const positions = this.burst.geometry.getAttribute("position") as THREE.BufferAttribute;
      for (let i = 0; i < positions.count; i += 1) {
        positions.setXYZ(
          i,
          positions.getX(i) + this.burstVelocity[i * 3] * dt,
          positions.getY(i) + this.burstVelocity[i * 3 + 1] * dt,
          positions.getZ(i) + this.burstVelocity[i * 3 + 2] * dt,
        );
        this.burstVelocity[i * 3 + 1] -= 9 * dt;
      }
      positions.needsUpdate = true;
      (this.burst.material as THREE.PointsMaterial).opacity = Math.max(0, this.burstLife / 0.7);
    }

    if (this.hoverHq) {
      this.hoverHq.halo.rotation.z = time * 2.8;
      this.hoverHq.halo.position.y = this.hoverHq.marker.position.y - 1.15 + Math.sin(time * 4.2) * 0.38;
      this.hoverHq.halo.scale.setScalar(1.08 + Math.sin(time * 5) * 0.06);
      const from = new THREE.Vector3(0, 22, 0);
      const to = new THREE.Vector3(this.hoverHq.group.position.x, 3.4, this.hoverHq.group.position.z);
      const dir = to.clone().sub(from);
      const length = dir.length();
      const mid = from.clone().add(to).multiplyScalar(0.5);
      const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
      this.tether.position.copy(mid);
      this.tether.scale.set(1, length, 1);
      this.tether.quaternion.copy(quat);
      this.tetherGlow.position.copy(mid);
      this.tetherGlow.scale.set(1, length, 1);
      this.tetherGlow.quaternion.copy(quat);
    }

    for (const hq of this.headquarters) {
      if (hq.beacon.visible) hq.beacon.rotation.z = time * 0.8;
      const label = hq.marker.userData.label as HTMLElement | undefined;
      if (!label || !hq.group.visible) continue;
      const distance = this.camera.position.distanceTo(hq.group.position);
      const focused = this.focusDistrict === "all" || hq.site.district === this.focusDistrict;
      const show = this.labelsVisible && (this.pinned.has(hq.site.id) || this.hoverId === hq.site.id || (focused && distance < 78) || this.focusDistrict === hq.site.district);
      label.style.opacity = show ? "1" : "0";
    }

    if (this.zoomGoal > 0 && this.entered && !this.flying) {
      const offset = this.camera.position.clone().sub(this.controls.target);
      const current = offset.length();
      const next = THREE.MathUtils.lerp(current, this.zoomGoal, 1 - Math.exp(-dt * 8));
      offset.setLength(next);
      this.camera.position.copy(this.controls.target).add(offset);
      if (Math.abs(next - this.zoomGoal) < 0.04) this.zoomGoal = 0;
    }

    if (this.flying || !this.entered) this.camera.lookAt(this.lookTarget);
    else this.controls.update();

    this.renderer.render(this.scene, this.camera);
    this.labelRenderer.render(this.scene, this.camera);
  };
}