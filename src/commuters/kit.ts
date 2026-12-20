import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export type MatOptions = {
  roughness?: number;
  metalness?: number;
  emissive?: THREE.ColorRepresentation;
  emissiveIntensity?: number;
  transparent?: boolean;
  opacity?: number;
  flatShading?: boolean;
  side?: THREE.Side;
};

export function mat(color: THREE.ColorRepresentation, opts: MatOptions = {}) {
  const { roughness = 0.62, metalness = 0.04, ...rest } = opts;
  return new THREE.MeshStandardMaterial({ color, roughness, metalness, ...rest });
}

export function rounded(w: number, h: number, d: number, radius = 0.08, segments = 2) {
  return new RoundedBoxGeometry(w, h, d, segments, radius);
}

type Vec = [number, number, number] | THREE.Vector3;

export function addMesh(
  parent: THREE.Object3D,
  geo: THREE.BufferGeometry,
  material: THREE.Material,
  position?: [number, number, number],
  rotation?: [number, number, number],
) {
  const mesh = new THREE.Mesh(geo, material);
  if (position) mesh.position.set(position[0], position[1], position[2]);
  if (rotation) mesh.rotation.set(rotation[0], rotation[1], rotation[2]);
  parent.add(mesh);
  return mesh;
}

export function tube(a: Vec, b: Vec, radius: number, material: THREE.Material, radialSegments = 8) {
  const start = a instanceof THREE.Vector3 ? a.clone() : new THREE.Vector3(a[0], a[1], a[2]);
  const end = b instanceof THREE.Vector3 ? b.clone() : new THREE.Vector3(b[0], b[1], b[2]);
  const dir = new THREE.Vector3().subVectors(end, start);
  const len = Math.max(dir.length(), 0.0001);
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, len, radialSegments), material);
  mesh.position.copy(start).addScaledVector(dir, 0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  return mesh;
}

export type WheelSpec = {
  radius: number;
  tire?: THREE.Material;
  rim?: THREE.Material;
  hub?: THREE.Material;
  style?: 'torus' | 'cylinder';
  tube?: number;
  width?: number;
  spokes?: number;
  side?: 1 | -1;
};

/**
 * A wheel pivot. The pivot spins around its local X axis (the axle), so the
 * wheel lives in the YZ plane — perfect for vehicles that drive along +Z.
 */
export function createWheel(spec: WheelSpec) {
  const pivot = new THREE.Group();
  const tireMat = spec.tire ?? mat('#2f3138', { roughness: 0.9 });
  const rimMat = spec.rim ?? mat('#e7ebf0', { roughness: 0.35, metalness: 0.6 });
  const hubMat = spec.hub ?? mat('#4a4e57', { roughness: 0.5, metalness: 0.3 });
  const r = spec.radius;

  if (spec.style === 'cylinder') {
    const width = spec.width ?? 0.2;
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(r, r, width, 22), tireMat);
    tire.rotation.z = Math.PI / 2;
    pivot.add(tire);

    const rim = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.63, r * 0.63, width + 0.02, 20), rimMat);
    rim.rotation.z = Math.PI / 2;
    pivot.add(rim);

    const hub = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.17, r * 0.17, width + 0.06, 10), hubMat);
    hub.rotation.z = Math.PI / 2;
    pivot.add(hub);

    const spokeCount = spec.spokes ?? 5;
    const faceX = (spec.side ?? 1) * (width / 2 + 0.018);
    for (let i = 0; i < spokeCount; i++) {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.016, r * 1.18, 0.045), hubMat);
      spoke.position.x = faceX;
      spoke.rotation.x = (i / spokeCount) * Math.PI;
      pivot.add(spoke);
    }
  } else {
    const tubeRadius = spec.tube ?? 0.052;
    const tire = new THREE.Mesh(new THREE.TorusGeometry(r, tubeRadius, 10, 26), tireMat);
    tire.rotation.y = Math.PI / 2;
    pivot.add(tire);

    const spokeCount = spec.spokes ?? 6;
    for (let i = 0; i < spokeCount; i++) {
      const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, r * 1.9, 4), rimMat);
      spoke.rotation.x = (i / spokeCount) * Math.PI;
      pivot.add(spoke);
    }

    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.1, 10), hubMat);
    hub.rotation.z = Math.PI / 2;
    pivot.add(hub);
  }

  pivot.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) o.castShadow = true;
  });

  return pivot;
}

export function enableShadows(root: THREE.Object3D) {
  root.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      o.castShadow = true;
      o.receiveShadow = false;
    }
  });
}

export function clamp(v: number, min: number, max: number) {
  return Math.min(max, Math.max(min, v));
}

export function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

export function wrapAngle(a: number) {
  let x = a;
  while (x > Math.PI) x -= Math.PI * 2;
  while (x < -Math.PI) x += Math.PI * 2;
  return x;
}
