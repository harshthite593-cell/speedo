import * as THREE from 'three';
import { createBike, createCar, createScooter, createVan, type VehicleInstance, type VehicleOptions } from './vehicles';
import type { RiderPalette } from './human';
import { clamp, lerp, mat, wrapAngle } from './kit';

type Entity = {
  vehicle: VehicleInstance;
  pos: THREE.Vector3;
  heading: number;
  speed: number;
  baseSpeed: number;
  slot: number;
  bank: number;
  wander: number;
};

const RIDERS: RiderPalette[] = [
  { skin: '#f3c9a4', hair: '#5a3d2b', shirt: '#5fb59a', pants: '#3f4a63', shoes: '#f7f2e8' },
  { skin: '#8d5a3b', hair: '#241d1a', shirt: '#f2856d', pants: '#4a4257', shoes: '#fdf6ea' },
  { skin: '#f6d5b5', hair: '#b06a3f', shirt: '#6fa8dc', pants: '#37415c', shoes: '#ffffff' },
  { skin: '#c98a63', hair: '#2f2a33', shirt: '#f0c26a', pants: '#4b3f5c', shoes: '#f6efe3' },
  { skin: '#f0bd96', hair: '#6b4a35', shirt: '#6fc3a5', pants: '#3d4a5c', shoes: '#fbf5ea' },
];

const FLEET: Array<{ make: (o: VehicleOptions) => VehicleInstance; body: string; accent: string }> = [
  { make: createBike, body: '#f0836a', accent: '#fdf1e2' },
  { make: createScooter, body: '#6fc3a5', accent: '#fdf6e9' },
  { make: createCar, body: '#f0c26a', accent: '#fdf1d8' },
  { make: createCar, body: '#7fb3e0', accent: '#e9f2fb' },
  { make: createVan, body: '#a99be0', accent: '#f2eefc' },
];

const BASE_SPEED: Record<VehicleInstance['kind'], number> = {
  bike: 3.4,
  scooter: 3.8,
  car: 5.2,
  van: 4.4,
};

const PLAY_RADIUS = 8.6;
const HOME = new THREE.Vector3(0, 7.4, 13);
const HOME_TARGET = new THREE.Vector3(0, 0.7, 0);

function makeGroundTexture() {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(size / 2, size / 2, size * 0.04, size / 2, size / 2, size * 0.52);
  grad.addColorStop(0, '#fdf9f0');
  grad.addColorStop(0.55, '#f4eee0');
  grad.addColorStop(0.86, '#e9e1cf');
  grad.addColorStop(1, '#ded5c0');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(126, 118, 104, 0.12)';
  for (let i = 1; i <= 10; i++) {
    ctx.lineWidth = size * 0.0016;
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, (size * 0.46 * i) / 10, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(126, 138, 148, 0.055)';
  ctx.lineWidth = size * 0.0013;
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(size / 2 + Math.cos(a) * size * 0.05, size / 2 + Math.sin(a) * size * 0.05);
    ctx.lineTo(size / 2 + Math.cos(a) * size * 0.46, size / 2 + Math.sin(a) * size * 0.46);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function makeTree(scale: number, foliage: string) {
  const group = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.17, 1.15, 7),
    mat('#a9835e', { roughness: 0.9, flatShading: true }),
  );
  trunk.position.y = 0.57;
  group.add(trunk);

  const leafMat = mat(foliage, { roughness: 0.85, flatShading: true });
  const lower = new THREE.Mesh(new THREE.ConeGeometry(0.92, 1.5, 9), leafMat);
  lower.position.y = 1.55;
  group.add(lower);
  const upper = new THREE.Mesh(new THREE.ConeGeometry(0.66, 1.25, 9), leafMat);
  upper.position.y = 2.35;
  group.add(upper);

  group.scale.setScalar(scale);
  group.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      o.castShadow = true;
      o.receiveShadow = false;
    }
  });
  return group;
}

function makeCloud(scale: number) {
  const group = new THREE.Group();
  const cloudMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    roughness: 1,
    metalness: 0,
    transparent: true,
    opacity: 0.94,
  });
  const blobs: Array<[number, number, number, number]> = [
    [0, 0, 0, 1.05],
    [1.05, 0.05, 0.18, 0.7],
    [-1.0, -0.05, 0.1, 0.65],
    [0.35, 0.5, -0.15, 0.62],
    [-0.45, 0.32, 0.2, 0.55],
  ];
  for (const [x, y, z, r] of blobs) {
    const blob = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), cloudMat);
    blob.position.set(x, y, z);
    blob.scale.y = 0.78;
    group.add(blob);
  }
  group.scale.setScalar(scale);
  return group;
}

export class Playground {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private lastTime = 0;
  private raf = 0;
  private time = 0;

  private entities: Entity[] = [];
  private visible = true;
  private pace = 0.4;
  private target = new THREE.Vector3(0, 0, 0);
  private desiredTarget = new THREE.Vector3(2.5, 0, 1.5);
  private clouds: Array<{ group: THREE.Group; radius: number; angle: number; speed: number; y: number }> = [];
  private raycaster = new THREE.Raycaster();
  private groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

  private resizeObserver: ResizeObserver;

  constructor(container: HTMLElement) {
    this.container = container;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'default' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
    this.renderer.setSize(width, height, false);
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    const canvas = this.renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.pointerEvents = 'none';
    container.appendChild(canvas);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 400);
    const scale = width / height < 0.9 ? 1.3 : 1;
    this.camera.position.copy(HOME).multiplyScalar(scale);
    this.camera.lookAt(HOME_TARGET);
    this.camera.updateMatrixWorld();

    this.buildLights();
    this.buildGround();
    this.buildScenery();
    this.buildFleet();

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(container);

    this.lastTime = performance.now();
    this.tick();
  }

  /* ---------------------------------------------------------------- setup */

  private buildLights() {
    const hemi = new THREE.HemisphereLight('#eaf4ff', '#e0d3b8', 0.9);
    this.scene.add(hemi);

    const key = new THREE.DirectionalLight('#fff3de', 1.4);
    key.position.set(8, 20, 7);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.left = -19;
    key.shadow.camera.right = 19;
    key.shadow.camera.top = 19;
    key.shadow.camera.bottom = -19;
    key.shadow.camera.near = 1;
    key.shadow.camera.far = 60;
    key.shadow.bias = -0.0006;
    key.shadow.normalBias = 0.02;
    this.scene.add(key);

    const fill = new THREE.DirectionalLight('#d7e8ff', 0.28);
    fill.position.set(-10, 8, -9);
    this.scene.add(fill);

    const rim = new THREE.DirectionalLight('#ffe2c8', 0.2);
    rim.position.set(2, 5, -14);
    this.scene.add(rim);

    this.scene.add(new THREE.AmbientLight('#ffffff', 0.2));
  }

  private buildGround() {
    const ground = new THREE.Mesh(
      new THREE.CircleGeometry(24, 96),
      new THREE.MeshStandardMaterial({ map: makeGroundTexture(), roughness: 0.96, metalness: 0 }),
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.scene.add(ground);

    const plazaRing = new THREE.Mesh(
      new THREE.RingGeometry(8.9, 9.3, 128),
      new THREE.MeshStandardMaterial({ color: '#ded8c9', roughness: 0.9, side: THREE.DoubleSide }),
    );
    plazaRing.rotation.x = -Math.PI / 2;
    plazaRing.position.y = 0.012;
    plazaRing.receiveShadow = true;
    this.scene.add(plazaRing);

    const stoneMat = mat('#eae4d6', { roughness: 0.9 });
    const stoneGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.03, 12);
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      const stone = new THREE.Mesh(stoneGeo, stoneMat);
      stone.position.set(Math.cos(a) * 9.65, 0.015, Math.sin(a) * 9.65);
      stone.receiveShadow = true;
      this.scene.add(stone);
    }
  }

  private buildScenery() {
    const greens = ['#8fbf8f', '#7cb089', '#a3c98f', '#6fa887', '#9cc4a0'];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + 0.35;
      const r = 12.2 + ((i * 5) % 4) * 1.2;
      const tree = makeTree(0.95 + ((i * 3) % 4) * 0.16, greens[i % greens.length]);
      tree.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
      tree.rotation.y = a * 1.7;
      this.scene.add(tree);
    }

    const bushMat = mat('#8dbb92', { roughness: 0.9, flatShading: true });
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 1.1;
      const r = 10.4 + (i % 3) * 0.45;
      const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(0.4 + (i % 3) * 0.12, 0), bushMat);
      bush.position.set(Math.cos(a) * r, 0.32, Math.sin(a) * r);
      bush.castShadow = true;
      this.scene.add(bush);
    }

    for (let i = 0; i < 5; i++) {
      const cloud = makeCloud(1.1 + (i % 3) * 0.35);
      const angle = (i / 5) * Math.PI * 2 + 0.6;
      const radius = 15 + (i % 3) * 3.2;
      const y = 6.4 + (i % 3) * 1.7;
      cloud.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
      this.scene.add(cloud);
      this.clouds.push({ group: cloud, radius, angle, speed: 0.012 + i * 0.003, y });
    }
  }

  private buildFleet() {
    const start = [
      { angle: 0.55, radius: 5.4 },
      { angle: 1.85, radius: 6.6 },
      { angle: 3.1, radius: 4.9 },
      { angle: 4.35, radius: 6.2 },
      { angle: 5.5, radius: 5.2 },
    ];

    FLEET.forEach((cfg, i) => {
      const vehicle = cfg.make({ body: cfg.body, accent: cfg.accent, rider: RIDERS[i % RIDERS.length] });
      const { angle, radius } = start[i % start.length];
      const pos = new THREE.Vector3(Math.cos(angle) * radius, 0, Math.sin(angle) * radius);
      const heading = Math.atan2(-pos.x, -pos.z);
      vehicle.group.position.copy(pos);
      vehicle.group.rotation.y = heading;
      this.scene.add(vehicle.group);
      this.entities.push({
        vehicle,
        pos,
        heading,
        speed: 0,
        baseSpeed: BASE_SPEED[vehicle.kind],
        slot: i,
        bank: 0,
        wander: Math.random() * Math.PI * 2,
      });
    });

    this.target.set(0, 0, 0);
  }

  /* -------------------------------------------------------------- handlers */

  private resize() {
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = width / height;
    this.camera.position.copy(HOME).multiplyScalar(width / height < 0.9 ? 1.3 : 1);
    this.camera.lookAt(HOME_TARGET);
    this.camera.updateMatrixWorld();
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
  }

  private limitToPlayArea(point: THREE.Vector3) {
    const radial = Math.hypot(point.x, point.z);
    if (radial > PLAY_RADIUS) {
      point.x *= PLAY_RADIUS / radial;
      point.z *= PLAY_RADIUS / radial;
    }
    point.y = 0;
    return point;
  }

  // Coordinates only: page labels, inputs and destination data are never inspected.
  pointAt(clientX: number, clientY: number) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const ndc = new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1,
    );
    this.raycaster.setFromCamera(ndc, this.camera);
    const hit = new THREE.Vector3();
    if (this.raycaster.ray.intersectPlane(this.groundPlane, hit)) {
      this.desiredTarget.copy(this.limitToPlayArea(hit));
    } else {
      this.desiredTarget.set(clamp(ndc.x, -1, 1) * 6, 0, -clamp(ndc.y, -1, 1) * 6);
    }
  }

  scrollBy(delta: number) {
    if (!Number.isFinite(delta) || !delta) return;
    // The camera faces the ground from +z, so +z is down on the screen.
    this.desiredTarget.set(0, 0, delta > 0 ? 6 : -6);
  }

  setVisible(visible: boolean) {
    if (this.visible === visible) return;
    this.visible = visible;
    if (!visible) cancelAnimationFrame(this.raf);
    else {
      this.lastTime = performance.now();
      this.tick();
    }
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    this.resizeObserver.disconnect();
    const geometries = new Set<THREE.BufferGeometry>();
    const materials = new Set<THREE.Material>();
    this.scene.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (mesh.geometry) geometries.add(mesh.geometry);
      const material = mesh.material as THREE.Material | THREE.Material[] | undefined;
      if (Array.isArray(material)) material.forEach((m) => materials.add(m));
      else if (material) materials.add(material);
    });
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => {
      const material = m as THREE.MeshStandardMaterial;
      if (material.map) material.map.dispose();
      m.dispose();
    });
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }

  /* ------------------------------------------------------------------ loop */

  private tick = () => {
    if (!this.visible) return;
    this.raf = requestAnimationFrame(this.tick);
    const now = performance.now();
    // A decorative background does not need to render at the display's full frame rate.
    if (now - this.lastTime < 1000 / 30) return;
    const dt = Math.min((now - this.lastTime) / 1000, 0.05);
    this.lastTime = now;
    const simDt = dt * this.pace;
    this.time += simDt;
    this.target.lerp(this.desiredTarget, 1 - Math.exp(-6 * simDt));
    this.updateEntities(simDt, simDt);

    for (const cloud of this.clouds) {
      cloud.angle += simDt * cloud.speed;
      cloud.group.position.set(Math.cos(cloud.angle) * cloud.radius, cloud.y + Math.sin(this.time * 0.4 + cloud.radius) * 0.25, Math.sin(cloud.angle) * cloud.radius);
    }

    this.renderer.render(this.scene, this.camera);
  };

  private updateEntities(dt: number, simDt: number) {
    const dest = this.target;
    const entities = this.entities;

    for (const e of entities) {
      const slotAngle = e.slot * 2.39996;
      const ringRadius = 2.5 + (e.slot % 3) * 1.15;
      let gx = dest.x + Math.cos(slotAngle) * ringRadius;
      let gz = dest.z + Math.sin(slotAngle) * ringRadius;

      if (Math.hypot(gx - e.pos.x, gz - e.pos.z) < 1.2) {
        e.wander += simDt * 0.6;
        gx = dest.x + Math.cos(e.wander + slotAngle) * (ringRadius + 0.35);
        gz = dest.z + Math.sin(e.wander + slotAngle) * (ringRadius + 0.35);
      }

      let vx = gx - e.pos.x;
      let vz = gz - e.pos.z;
      const goalDist = Math.hypot(vx, vz);
      const vlen = goalDist || 1;
      vx /= vlen;
      vz /= vlen;

      for (const other of entities) {
        if (other === e) continue;
        const ox = e.pos.x - other.pos.x;
        const oz = e.pos.z - other.pos.z;
        const od = Math.hypot(ox, oz);
        const minDist = (e.vehicle.radius + other.vehicle.radius) * 1.9;
        if (od < minDist && od > 0.0001) {
          const push = (minDist - od) / minDist;
          vx += (ox / od) * push * 3.2;
          vz += (oz / od) * push * 3.2;
        }
      }

      const desiredHeading = Math.atan2(vx, vz);
      const diff = wrapAngle(desiredHeading - e.heading);
      const maxTurn = (2.6 + e.baseSpeed * 0.2) * simDt;
      e.heading += clamp(diff, -maxTurn, maxTurn);

      const align = Math.max(0, Math.cos(diff));
      let targetSpeed = e.baseSpeed * clamp(goalDist / 2.6, 0.14, 1) * (0.22 + 0.78 * align);
      if (Math.abs(diff) > 1.7) targetSpeed *= 0.2;
      e.speed = lerp(e.speed, targetSpeed, 1 - Math.exp(-3.4 * simDt));

      e.pos.x += Math.sin(e.heading) * e.speed * simDt;
      e.pos.z += Math.cos(e.heading) * e.speed * simDt;

      // gentle positional separation so nobody overlaps
      for (const other of entities) {
        if (other === e) continue;
        const ox = e.pos.x - other.pos.x;
        const oz = e.pos.z - other.pos.z;
        const od = Math.hypot(ox, oz);
        const minDist = (e.vehicle.radius + other.vehicle.radius) * 1.3;
        if (od < minDist && od > 0.0001) {
          const push = (minDist - od) * 0.35;
          e.pos.x += (ox / od) * push;
          e.pos.z += (oz / od) * push;
        }
      }

      const radial = Math.hypot(e.pos.x, e.pos.z);
      if (radial > PLAY_RADIUS) {
        e.pos.x *= PLAY_RADIUS / radial;
        e.pos.z *= PLAY_RADIUS / radial;
      }

      const dist = Math.hypot(e.pos.x - dest.x, e.pos.z - dest.z);

      const bankTarget = clamp(-diff * 0.5, -0.26, 0.26) * clamp(e.speed / e.baseSpeed, 0, 1);
      e.bank = lerp(e.bank, bankTarget, 1 - Math.exp(-6 * (simDt > 0 ? simDt : dt)));

      e.vehicle.group.position.set(e.pos.x, 0, e.pos.z);
      e.vehicle.group.rotation.y = e.heading;
      e.vehicle.group.rotation.z = e.bank;

      const norm = clamp(e.speed / e.baseSpeed, 0, 1);
      const cheer = clamp(1 - norm * 2.4, 0, 1) * (dist < 3.2 ? 1 : 0.25);
      e.vehicle.update(this.time, dt, simDt > 0 ? e.speed : 0, e.bank, cheer);
    }
  }
}
