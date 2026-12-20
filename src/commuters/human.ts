import * as THREE from 'three';
import { mat, rounded } from './kit';

export type RiderPalette = {
  skin: string;
  hair: string;
  shirt: string;
  pants: string;
  shoes: string;
};

export type HumanPose = {
  lean: number;
  armL: number;
  armR: number;
  armLOut: number;
  armROut: number;
  legL: number;
  legR: number;
  headTilt: number;
  headNod: number;
};

export const restPose: HumanPose = {
  lean: 0,
  armL: 0,
  armR: 0,
  armLOut: 0.06,
  armROut: 0.06,
  legL: 0,
  legR: 0,
  headTilt: 0,
  headNod: 0,
};

export type HumanUpdate = {
  /** 0..1 how fast the character is moving (drives arm/leg swing) */
  speed?: number;
  pose?: Partial<HumanPose>;
  pedaling?: boolean;
  crank?: number;
  cheer?: number;
};

export type Human = {
  group: THREE.Group;
  update: (time: number, dt: number, opts?: HumanUpdate) => void;
};

/** A small, very happy toy-sized person, facing +Z, standing on y = 0. */
export function createHuman(palette: RiderPalette): Human {
  const skinMat = mat(palette.skin, { roughness: 0.82 });
  const hairMat = mat(palette.hair, { roughness: 0.85 });
  const shirtMat = mat(palette.shirt, { roughness: 0.78 });
  const pantsMat = mat(palette.pants, { roughness: 0.82 });
  const shoeMat = mat(palette.shoes, { roughness: 0.6 });
  const darkMat = mat('#2c2b33', { roughness: 0.35 });
  const mouthMat = mat('#a34a45', { roughness: 0.6 });
  const blushMat = mat('#f4a3a0', { roughness: 0.9, transparent: true, opacity: 0.8 });

  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);

  const hips = new THREE.Group();
  body.add(hips);

  const pelvis = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 10), pantsMat);
  pelvis.scale.set(1.15, 0.85, 0.95);
  hips.add(pelvis);

  const makeLeg = (side: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.062, -0.03, 0);
    hips.add(pivot);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.22, 4, 10), pantsMat);
    leg.position.y = -0.17;
    pivot.add(leg);
    const shoe = new THREE.Mesh(rounded(0.11, 0.07, 0.2, 0.03), shoeMat);
    shoe.position.set(0, -0.36, 0.035);
    pivot.add(shoe);
    return pivot;
  };
  const legL = makeLeg(-1);
  const legR = makeLeg(1);

  const torso = new THREE.Group();
  hips.add(torso);

  const chest = new THREE.Mesh(new THREE.CapsuleGeometry(0.115, 0.19, 5, 12), shirtMat);
  chest.position.y = 0.185;
  torso.add(chest);

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.062, 0.07, 10), skinMat);
  collar.position.y = 0.355;
  torso.add(collar);

  const makeArm = (side: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.132, 0.3, 0);
    torso.add(pivot);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.043, 0.16, 4, 10), shirtMat);
    arm.position.y = -0.11;
    pivot.add(arm);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 10), skinMat);
    hand.position.y = -0.235;
    pivot.add(hand);
    return pivot;
  };
  const armL = makeArm(-1);
  const armR = makeArm(1);

  const head = new THREE.Group();
  head.position.y = 0.44;
  torso.add(head);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.128, 20, 16), skinMat);
  skull.position.y = 0.075;
  head.add(skull);

  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.134, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.44),
    hairMat,
  );
  hairCap.position.y = 0.079;
  head.add(hairCap);

  const bun = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), hairMat);
  bun.position.set(0, 0.155, -0.075);
  head.add(bun);

  const eyeGeo = new THREE.SphereGeometry(0.023, 10, 8);
  const eyeL = new THREE.Mesh(eyeGeo, darkMat);
  eyeL.position.set(-0.05, 0.085, 0.112);
  head.add(eyeL);
  const eyeR = new THREE.Mesh(eyeGeo, darkMat);
  eyeR.position.set(0.05, 0.085, 0.112);
  head.add(eyeR);

  const cheekGeo = new THREE.SphereGeometry(0.028, 10, 8);
  const cheekL = new THREE.Mesh(cheekGeo, blushMat);
  cheekL.position.set(-0.082, 0.042, 0.088);
  cheekL.scale.z = 0.4;
  head.add(cheekL);
  const cheekR = new THREE.Mesh(cheekGeo, blushMat);
  cheekR.position.set(0.082, 0.042, 0.088);
  cheekR.scale.z = 0.4;
  head.add(cheekR);

  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.011, 6, 16, Math.PI), mouthMat);
  smile.position.set(0, 0.038, 0.112);
  smile.rotation.z = Math.PI;
  head.add(smile);

  group.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) o.castShadow = true;
  });

  let blinkIn = 1.5 + Math.random() * 3;
  let blinkFor = 0;
  const pose: HumanPose = { ...restPose };

  const update: Human['update'] = (time, dt, opts = {}) => {
    const speed = THREE.MathUtils.clamp(opts.speed ?? 0, 0, 1);
    Object.assign(pose, restPose, opts.pose ?? {});

    // idle / travel motion
    const swing = Math.sin(time * 8.2) * 0.34 * speed;
    const idle = Math.sin(time * 1.7) * 0.05;

    torso.rotation.x = pose.lean;
    torso.rotation.z = Math.sin(time * 1.2) * 0.02 * (1 - speed);

    armL.rotation.x = pose.armL + swing;
    armR.rotation.x = pose.armR - swing;
    armL.rotation.z = -pose.armLOut - idle * 0.4;
    armR.rotation.z = pose.armROut + idle * 0.4;

    if (opts.pedaling) {
      const crank = opts.crank ?? 0;
      legL.rotation.x = pose.legL + Math.sin(crank) * 0.55;
      legR.rotation.x = pose.legR - Math.sin(crank) * 0.55;
    } else {
      legL.rotation.x = pose.legL + swing * 0.85;
      legR.rotation.x = pose.legR - swing * 0.85;
    }

    head.rotation.z = pose.headTilt + Math.sin(time * 1.4) * 0.05 * (1 - speed * 0.5);
    head.rotation.x = pose.headNod + Math.sin(time * 2.1) * 0.03;

    const cheer = opts.cheer ?? 0;
    body.position.y =
      Math.abs(Math.sin(time * 8.2)) * 0.012 * speed +
      Math.abs(Math.sin(time * 2.6)) * 0.014 * cheer;
    body.rotation.z = Math.sin(time * 2.6) * 0.05 * cheer;

    // blink
    blinkIn -= dt;
    if (blinkIn <= 0) {
      blinkFor = 0.11;
      blinkIn = 2 + Math.random() * 3.5;
    }
    if (blinkFor > 0) blinkFor -= dt;
    const open = blinkFor > 0 ? 0.12 : 1;
    eyeL.scale.y = open;
    eyeR.scale.y = open;
  };

  return { group, update };
}
