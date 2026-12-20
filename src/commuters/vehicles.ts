import * as THREE from 'three';
import { addMesh, createWheel, mat, rounded, tube, enableShadows } from './kit';
import { createHuman, type Human, type HumanPose, type RiderPalette } from './human';

export type VehicleKind = 'bike' | 'scooter' | 'car' | 'van';

export type VehicleOptions = {
  body: string;
  accent: string;
  rider: RiderPalette;
  passenger?: RiderPalette;
};

export type VehicleInstance = {
  kind: VehicleKind;
  group: THREE.Group;
  radius: number;
  update: (time: number, dt: number, speed: number, bank: number, cheer: number) => void;
};

const tireMat = () => mat('#2f3138', { roughness: 0.92 });
const rimMat = () => mat('#dfe5ec', { roughness: 0.3, metalness: 0.65 });
const darkMat = () => mat('#3a3d46', { roughness: 0.7 });
const chromeMat = () => mat('#c9d2db', { roughness: 0.25, metalness: 0.8 });

function makeGlass(opacity = 0.34) {
  return new THREE.MeshStandardMaterial({
    color: '#a9d2e8',
    roughness: 0.06,
    metalness: 0.4,
    transparent: true,
    opacity,
    depthWrite: false,
  });
}

/* ------------------------------------------------------------------ bike */

export function createBike(opts: VehicleOptions): VehicleInstance {
  const group = new THREE.Group();
  const chassis = new THREE.Group();
  group.add(chassis);

  const frameMat = mat(opts.body, { roughness: 0.38, metalness: 0.3 });
  const accentMat = mat(opts.accent, { roughness: 0.5, metalness: 0.15 });
  const tire = tireMat();
  const rim = rimMat();
  const dark = darkMat();
  const chrome = chromeMat();

  const R = 0.36;
  const rearWheel = createWheel({ radius: R, tire, rim, hub: dark, style: 'torus', spokes: 6 });
  rearWheel.position.set(0, R, -0.5);
  group.add(rearWheel);

  const steer = new THREE.Group();
  steer.position.set(0, 0.78, 0.28);
  group.add(steer);

  const frontWheel = createWheel({ radius: R, tire, rim, hub: dark, style: 'torus', spokes: 6 });
  frontWheel.position.set(0, -0.42, 0.22);
  steer.add(frontWheel);

  steer.add(tube([-0.05, 0, 0], [-0.05, -0.42, 0.22], 0.016, frameMat));
  steer.add(tube([0.05, 0, 0], [0.05, -0.42, 0.22], 0.016, frameMat));
  steer.add(tube([0, 0, 0], [0, 0.14, -0.02], 0.022, chrome));

  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.44, 10), chrome);
  bar.rotation.z = Math.PI / 2;
  bar.position.set(0, 0.14, -0.02);
  steer.add(bar);
  const gripGeo = new THREE.CylinderGeometry(0.028, 0.028, 0.11, 8);
  const gripL = new THREE.Mesh(gripGeo, dark);
  gripL.rotation.z = Math.PI / 2;
  gripL.position.set(-0.175, 0.14, -0.02);
  steer.add(gripL);
  const gripR = gripL.clone();
  gripR.position.x = 0.175;
  steer.add(gripR);

  const rearHub: [number, number, number] = [0, R, -0.5];
  const bb: [number, number, number] = [0, 0.3, -0.04];
  const seatTop: [number, number, number] = [0, 0.66, -0.22];
  const headBottom: [number, number, number] = [0, 0.5, 0.4];
  const headTop: [number, number, number] = [0, 0.78, 0.28];

  chassis.add(tube(rearHub, seatTop, 0.021, frameMat));
  chassis.add(tube(rearHub, bb, 0.019, frameMat));
  chassis.add(tube(bb, seatTop, 0.024, frameMat));
  chassis.add(tube(bb, headBottom, 0.026, frameMat));
  chassis.add(tube(seatTop, headTop, 0.022, frameMat));
  chassis.add(tube(headBottom, headTop, 0.026, frameMat));

  const seat = addMesh(chassis, rounded(0.14, 0.07, 0.3, 0.032), dark, [0, 0.7, -0.24]);
  seat.rotation.x = -0.06;
  addMesh(chassis, rounded(0.11, 0.05, 0.12, 0.02), accentMat, [0, 0.66, 0.4]);

  const crank = new THREE.Group();
  crank.position.set(0, 0.3, -0.04);
  chassis.add(crank);
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.02, 18), chrome);
  ring.rotation.z = Math.PI / 2;
  crank.add(ring);
  const pedalGeo = rounded(0.09, 0.03, 0.055, 0.012);
  const armGeo = new THREE.BoxGeometry(0.018, 0.15, 0.03);
  const crankL = new THREE.Group();
  crankL.position.x = -0.075;
  crank.add(crankL);
  const armL = new THREE.Mesh(armGeo, chrome);
  armL.position.y = 0.0375;
  crankL.add(armL);
  const pedalL = new THREE.Mesh(pedalGeo, dark);
  pedalL.position.y = 0.075;
  crankL.add(pedalL);
  const crankR = new THREE.Group();
  crankR.position.x = 0.075;
  crank.add(crankR);
  const armR = new THREE.Mesh(armGeo, chrome);
  armR.position.y = -0.0375;
  crankR.add(armR);
  const pedalR = new THREE.Mesh(pedalGeo, dark);
  pedalR.position.y = -0.075;
  crankR.add(pedalR);

  const rider = createHuman(opts.rider);
  rider.group.position.set(0, 0.74, -0.1);
  rider.group.scale.setScalar(0.95);
  chassis.add(rider.group);

  const riderPose: HumanPose = {
    lean: 0.4,
    armL: -1.35,
    armR: -1.35,
    armLOut: 0.16,
    armROut: 0.16,
    legL: -0.2,
    legR: -0.2,
    headTilt: 0,
    headNod: -0.12,
  };

  let spin = 0;
  let crankPhase = 0;

  enableShadows(group);

  return {
    kind: 'bike',
    group,
    radius: 0.8,
    update: (time, dt, speed, bank, cheer) => {
      const norm = THREE.MathUtils.clamp(speed / 3.4, 0, 1);
      spin += (speed * dt) / R;
      rearWheel.rotation.x = spin;
      frontWheel.rotation.x = spin;
      crankPhase += speed * dt * 3.4;
      crank.rotation.x = crankPhase;
      steer.rotation.y = -bank * 1.5 + Math.sin(time * 0.9) * 0.03;
      chassis.position.y = Math.sin(time * 3.1) * 0.008 * norm;
      rider.update(time, dt, {
        speed: norm,
        pose: riderPose,
        pedaling: true,
        crank: crankPhase,
        cheer,
      });
    },
  };
}

/* --------------------------------------------------------------- scooter */

export function createScooter(opts: VehicleOptions): VehicleInstance {
  const group = new THREE.Group();
  const chassis = new THREE.Group();
  group.add(chassis);

  const bodyMat = mat(opts.body, { roughness: 0.42, metalness: 0.2 });
  const accentMat = mat(opts.accent, { roughness: 0.5, metalness: 0.1 });
  const tire = tireMat();
  const rim = rimMat();
  const dark = darkMat();
  const chrome = chromeMat();

  const R = 0.17;
  const rearWheel = createWheel({ radius: R, tire, rim, hub: dark, style: 'cylinder', width: 0.1, side: 1, spokes: 4 });
  rearWheel.position.set(0, R, -0.38);
  group.add(rearWheel);

  const steer = new THREE.Group();
  steer.position.set(0, 0.3, 0.38);
  group.add(steer);

  const frontWheel = createWheel({ radius: R, tire, rim, hub: dark, style: 'cylinder', width: 0.1, side: 1, spokes: 4 });
  frontWheel.position.set(0, -0.13, 0);
  steer.add(frontWheel);

  const fender = addMesh(steer, rounded(0.19, 0.08, 0.32, 0.035), bodyMat, [0, 0.09, 0]);
  fender.rotation.x = 0.05;

  steer.add(tube([0, 0, 0], [0, 0.64, -0.02], 0.028, chrome));
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.46, 10), chrome);
  bar.rotation.z = Math.PI / 2;
  bar.position.set(0, 0.66, -0.02);
  steer.add(bar);
  const gripGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.12, 8);
  const gripL = new THREE.Mesh(gripGeo, dark);
  gripL.rotation.z = Math.PI / 2;
  gripL.position.set(-0.185, 0.66, -0.02);
  steer.add(gripL);
  const gripR = gripL.clone();
  gripR.position.x = 0.185;
  steer.add(gripR);

  // deck + body
  const deck = addMesh(chassis, rounded(0.3, 0.09, 0.68, 0.04), dark, [0, 0.235, -0.05]);
  deck.rotation.x = 0.015;
  addMesh(chassis, rounded(0.26, 0.05, 0.5, 0.024), accentMat, [0, 0.29, -0.06]);
  const shield = addMesh(chassis, rounded(0.31, 0.44, 0.2, 0.08), bodyMat, [0, 0.5, 0.29], [-0.12, 0, 0]);
  shield.rotation.z = 0;
  addMesh(chassis, rounded(0.27, 0.16, 0.44, 0.06), bodyMat, [0, 0.32, 0.04]);
  addMesh(chassis, rounded(0.28, 0.1, 0.32, 0.045), dark, [0, 0.42, -0.3]);

  const headlight = new THREE.Mesh(
    new THREE.SphereGeometry(0.062, 14, 10),
    mat('#fff4d6', { emissive: '#ffdf9e', emissiveIntensity: 0.9, roughness: 0.3 }),
  );
  headlight.position.set(0, 0.68, 0.4);
  headlight.scale.set(1, 0.9, 0.7);
  chassis.add(headlight);

  const rider = createHuman(opts.rider);
  rider.group.position.set(0, 0.66, 0.08);
  chassis.add(rider.group);

  const riderPose: HumanPose = {
    lean: 0.1,
    armL: -1.45,
    armR: -1.45,
    armLOut: 0.14,
    armROut: 0.14,
    legL: -0.05,
    legR: 0.06,
    headTilt: 0,
    headNod: 0.04,
  };

  let spin = 0;
  enableShadows(group);

  return {
    kind: 'scooter',
    group,
    radius: 0.8,
    update: (time, dt, speed, bank, cheer) => {
      const norm = THREE.MathUtils.clamp(speed / 3.6, 0, 1);
      spin += (speed * dt) / R;
      rearWheel.rotation.x = spin;
      frontWheel.rotation.x = spin;
      steer.rotation.y = -bank * 1.3;
      chassis.position.y = Math.sin(time * 3.4) * 0.01 * norm;
      chassis.rotation.z = Math.sin(time * 2.2) * 0.01;
      rider.update(time, dt, { speed: norm, pose: riderPose, cheer });
    },
  };
}

/* ------------------------------------------------------------------- car */

export function createCar(opts: VehicleOptions): VehicleInstance {
  const group = new THREE.Group();
  const chassis = new THREE.Group();
  group.add(chassis);

  const bodyMat = mat(opts.body, { roughness: 0.34, metalness: 0.22 });
  const accentMat = mat(opts.accent, { roughness: 0.45, metalness: 0.15 });
  const tire = tireMat();
  const rim = rimMat();
  const dark = darkMat();
  const glass = makeGlass();

  const R = 0.3;
  const wheels: THREE.Group[] = [];
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const wheel = createWheel({
        radius: R,
        tire,
        rim,
        hub: dark,
        style: 'cylinder',
        width: 0.2,
        side: sx as 1 | -1,
        spokes: 5,
      });
      wheel.position.set(sx * 0.6, R, sz * 0.82);
      group.add(wheel);
      wheels.push(wheel);
    }
  }

  addMesh(chassis, rounded(1.04, 0.18, 2.3, 0.06), dark, [0, 0.36, 0]);
  addMesh(chassis, rounded(1.22, 0.46, 2.55, 0.14), bodyMat, [0, 0.56, 0]);
  addMesh(chassis, rounded(1.1, 0.08, 0.9, 0.04), accentMat, [0, 0.79, 0.72]);

  // open-top cabin: two seats, a low windscreen and a very visible driver
  for (const sx of [-1, 1]) {
    addMesh(chassis, rounded(0.28, 0.1, 0.36, 0.05), dark, [sx * 0.27, 0.82, -0.3]);
    addMesh(chassis, rounded(0.28, 0.3, 0.1, 0.04), dark, [sx * 0.27, 0.98, -0.49]);
  }
  addMesh(chassis, rounded(1.0, 0.12, 0.3, 0.04), accentMat, [0, 0.86, 0.2]);
  const windscreen = addMesh(chassis, rounded(1.0, 0.36, 0.05, 0.02), glass, [0, 1.02, 0.4], [-0.22, 0, 0]);
  windscreen.castShadow = false;
  addMesh(chassis, rounded(1.04, 0.07, 0.07, 0.025), bodyMat, [0, 1.2, 0.44], [-0.22, 0, 0]);
  for (const sx of [-1, 1]) {
    addMesh(chassis, rounded(0.06, 0.38, 0.07, 0.02), bodyMat, [sx * 0.5, 1.02, 0.42], [-0.22, 0, 0]);
  }

  for (const sz of [-1, 1]) {
    addMesh(chassis, rounded(1.26, 0.16, 0.16, 0.05), dark, [0, 0.44, sz * 1.28]);
  }
  const headlightGeo = new THREE.SphereGeometry(0.095, 14, 10);
  const lightMat = mat('#fff6dc', { emissive: '#ffe6a8', emissiveIntensity: 1.1, roughness: 0.25 });
  const tailMat = mat('#e8604f', { emissive: '#ff4d3d', emissiveIntensity: 0.8, roughness: 0.35 });
  for (const sx of [-1, 1]) {
    const hl = new THREE.Mesh(headlightGeo, lightMat);
    hl.position.set(sx * 0.4, 0.62, 1.28);
    hl.scale.set(1, 0.82, 0.55);
    chassis.add(hl);
    addMesh(chassis, rounded(0.24, 0.09, 0.05, 0.02), tailMat, [sx * 0.42, 0.66, -1.29]);
    addMesh(chassis, rounded(0.1, 0.07, 0.12, 0.03), accentMat, [sx * 0.69, 0.92, 0.45]);
  }

  // steering wheel + driver
  const wheelRim = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.017, 8, 20), dark);
  wheelRim.position.set(-0.27, 1.0, 0.04);
  wheelRim.rotation.x = -0.55;
  chassis.add(wheelRim);

  const driver = createHuman(opts.rider);
  driver.group.position.set(-0.27, 0.88, -0.3);
  driver.group.scale.setScalar(0.66);
  chassis.add(driver.group);
  const driverPose: HumanPose = {
    lean: 0.1,
    armL: -1.1,
    armR: -1.1,
    armLOut: 0.08,
    armROut: 0.08,
    legL: -1.3,
    legR: -1.3,
    headTilt: 0,
    headNod: 0,
  };

  let passenger: Human | null = null;
  let passengerPose: HumanPose | null = null;
  if (opts.passenger) {
    passenger = createHuman(opts.passenger);
    passenger.group.position.set(0.27, 0.88, -0.3);
    passenger.group.scale.setScalar(0.66);
    chassis.add(passenger.group);
    passengerPose = { ...driverPose, armL: -0.45, armR: -0.45, armLOut: 0.16, armROut: 0.16 };
  }

  let spin = 0;
  enableShadows(group);

  return {
    kind: 'car',
    group,
    radius: 1.15,
    update: (time, dt, speed, _bank, cheer) => {
      const norm = THREE.MathUtils.clamp(speed / 5, 0, 1);
      spin += (speed * dt) / R;
      for (const w of wheels) w.rotation.x = spin;
      chassis.position.y = Math.sin(time * 5.2) * 0.012 * norm;
      chassis.rotation.z = Math.sin(time * 4.1) * 0.006 * norm;
      driver.update(time, dt, { speed: norm * 0.35, pose: driverPose, cheer });
      passenger?.update(time, dt, { speed: norm * 0.2, pose: passengerPose ?? undefined, cheer });
    },
  };
}

/* ------------------------------------------------------------------- van */

export function createVan(opts: VehicleOptions): VehicleInstance {
  const group = new THREE.Group();
  const chassis = new THREE.Group();
  group.add(chassis);

  const bodyMat = mat(opts.body, { roughness: 0.36, metalness: 0.18 });
  const accentMat = mat(opts.accent, { roughness: 0.48, metalness: 0.12 });
  const tire = tireMat();
  const rim = rimMat();
  const dark = darkMat();
  const glass = makeGlass();

  const R = 0.32;
  const wheels: THREE.Group[] = [];
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const wheel = createWheel({
        radius: R,
        tire,
        rim,
        hub: dark,
        style: 'cylinder',
        width: 0.22,
        side: sx as 1 | -1,
        spokes: 5,
      });
      wheel.position.set(sx * 0.66, R, sz * 0.95);
      group.add(wheel);
      wheels.push(wheel);
    }
  }

  addMesh(chassis, rounded(1.36, 0.62, 2.9, 0.18), bodyMat, [0, 0.75, -0.1]);
  addMesh(chassis, rounded(1.3, 0.4, 2.72, 0.1), glass, [0, 1.26, -0.1]);
  addMesh(chassis, rounded(1.34, 0.13, 2.82, 0.05), bodyMat, [0, 1.5, -0.1]);
  addMesh(chassis, rounded(1.3, 0.36, 0.5, 0.12), bodyMat, [0, 0.58, 1.5]);
  addMesh(chassis, rounded(1.28, 0.06, 2.6, 0.03), accentMat, [0, 1.08, -0.1]);

  // pillars
  for (const sx of [-1, 1]) {
    for (const z of [-1.28, 0.15, 1.24]) {
      addMesh(chassis, rounded(0.1, 0.44, 0.14, 0.03), bodyMat, [sx * 0.63, 1.26, z]);
    }
  }

  for (const sz of [-1, 1]) {
    addMesh(chassis, rounded(1.4, 0.2, 0.16, 0.06), dark, [0, 0.48, sz * 1.62]);
  }
  const lightMat = mat('#fff6dc', { emissive: '#ffe6a8', emissiveIntensity: 1.1, roughness: 0.25 });
  const tailMat = mat('#e8604f', { emissive: '#ff4d3d', emissiveIntensity: 0.8, roughness: 0.35 });
  for (const sx of [-1, 1]) {
    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 10), lightMat);
    hl.position.set(sx * 0.45, 0.66, 1.6);
    hl.scale.set(1, 0.82, 0.5);
    chassis.add(hl);
    addMesh(chassis, rounded(0.26, 0.1, 0.05, 0.02), tailMat, [sx * 0.5, 0.9, -1.58]);
  }

  addMesh(chassis, rounded(1.2, 0.22, 0.5, 0.06), accentMat, [0, 0.94, 0.9]);
  const wheelRim = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.02, 8, 20), dark);
  wheelRim.position.set(0, 1.1, 0.62);
  wheelRim.rotation.x = -0.5;
  chassis.add(wheelRim);

  const driver = createHuman(opts.rider);
  driver.group.position.set(0, 0.8, -0.5);
  driver.group.scale.setScalar(0.86);
  chassis.add(driver.group);
  const driverPose: HumanPose = {
    lean: 0.14,
    armL: -1.15,
    armR: -1.15,
    armLOut: 0.1,
    armROut: 0.1,
    legL: -1.2,
    legR: -1.2,
    headTilt: 0,
    headNod: 0,
  };

  let spin = 0;
  enableShadows(group);

  return {
    kind: 'van',
    group,
    radius: 1.35,
    update: (time, dt, speed, _bank, cheer) => {
      const norm = THREE.MathUtils.clamp(speed / 4.2, 0, 1);
      spin += (speed * dt) / R;
      for (const w of wheels) w.rotation.x = spin;
      chassis.position.y = Math.sin(time * 4.4) * 0.013 * norm;
      chassis.rotation.z = Math.sin(time * 3.3) * 0.007 * norm;
      driver.update(time, dt, { speed: norm * 0.4, pose: driverPose, cheer });
    },
  };
}
