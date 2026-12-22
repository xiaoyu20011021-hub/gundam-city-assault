import { Group, Quaternion, Vector3 } from 'three';
import { createZetaWeapons } from '../weapons/zeta';
import { assembleRig } from './animation';
import { GeometryResources, group } from './geometry';
import type { MechaDefinition, MechaRig } from './types';
import { buildZetaBody } from './zeta-body';
import { addZetaHead } from './zeta-head';

export function createZetaRig(compact = false): MechaRig {
  const resources = new GeometryResources(compact, true);
  const root = new Group();
  root.name = 'MSZ-006 Zeta Gundam';
  const airframe = group(root, 'zeta-airframe', [0, 2.2, 0]);
  const torso = group(airframe, 'torso');
  const head = group(torso, 'head', [0, 1.75, -0.045]);
  addZetaHead(head, resources);
  const { arms, legs, thrusters, engines, shield, pack, tail, wings, fairing } = buildZetaBody(airframe, torso, resources);
  const [leftArm, rightArm] = arms;
  const weapons = createZetaWeapons(rightArm, resources);
  const rig = assembleRig({ root, resources, weapons, legs, thrusters,
    joints: { torso, head, leftArm, rightArm, leftLeg: legs[0].hip, rightLeg: legs[1].hip } });
  const animate = rig.animate;
  const gun = weapons.ranged;
  const grip = gun.position.clone();
  const dock = new Vector3(-1.15, -0.5, 1.08);
  const wrist = shield.position.clone(), nose = new Vector3(1.15, 1.77, 0.41);
  const shieldRest = shield.quaternion.clone();
  const pitchAxis = new Vector3(1, 0, 0);
  const aim = new Quaternion();
  const shieldForward = new Quaternion().setFromAxisAngle(pitchAxis, Math.PI);
  rig.animate = pose => {
    animate(pose);
    const f = Math.min(1, Math.max(0, pose.flightBlend ?? 0));
    const stand = 1 - f, arc = Math.sin(f * Math.PI);
    const pitch = Math.PI / 2 * f;
    airframe.position.set(0, 2.2 + f * 1.01, f * 0.46);
    airframe.rotation.set(-pitch + (pose.flightPitch ?? 0) * f, 0, (pose.bank ?? 0) * f, 'ZXY');
    torso.rotation.x *= stand;
    torso.rotation.z *= stand;

    // The helmet retracts first, leaving room for the shield's nose rail.
    const fold = Math.min(1, f * 1.65);
    head.position.y -= 1.04 * fold;
    head.rotation.x = head.rotation.x * (1 - fold) - fold * 1.15;
    head.scale.setScalar(1 - 0.82 * fold);
    head.visible = fold < 1;
    fairing.scale.setScalar(0.001 + 0.999 * f);
    for (let i = 0; i < 2; i++) {
      const arm = arms[i], leg = legs[i], { wing, flap, s } = wings[i];
      arm.position.x += s * (0.21 * arc - 0.34 * f);
      arm.position.y -= f * 0.45;
      arm.rotation.x *= stand;
      arm.rotation.z = arm.rotation.z * stand + s * (0.18 * stand + 0.22 * arc);
      arm.rotation.y *= stand;
      leg.hip.position.x += s * 0.015 * f;
      leg.hip.rotation.x = leg.hip.rotation.x * stand + 0.18 * f;
      leg.hip.rotation.z *= stand;
      leg.knee.rotation.x -= f * 0.4;
      leg.ankle.rotation.x -= 1.24 * f;
      leg.ankle.rotation.z = pose.airborne ? -s * leg.hip.rotation.z : 0.025 * stand;
      wing.position.set(s * (1.02 - 0.25 * f), 0.17 + 0.9 * f, 1.05 - 0.32 * f + 0.31 * arc);
      wing.rotation.z = -s * 1.96 * f;
      wing.scale.set(s * (1 + f * 0.25), 1 + 0.18 * f, 1);
      flap.rotation.z = 0.405 * f;
      engines[i].rotation.x = -0.46 * stand;
    }
    pack.position.set(0, 1.26 - 1.28 * f, 0.88 - 0.015 * f);
    tail.position.set(0, 1.16 - 2.35 * f, 1.48 - 0.28 * f);
    tail.rotation.x = -0.34 * f;
    shield.position.lerpVectors(wrist, nose, f);
    shield.position.z -= arc * 0.92;
    shield.quaternion.slerpQuaternions(shieldRest, shieldForward, f);
    shield.scale.set(1 + 0.62 * f, 1 + 0.18 * f, 1 + 0.29 * f);
    gun.position.lerpVectors(grip, dock, f);
    gun.position.z += arc * 0.5;
    // Counter the entire kinematic chain, including bank and the travelling wrist.
    aim.setFromAxisAngle(pitchAxis, -(pose.aimPitch ?? 0) + (pose.recoil ?? 0) * 0.125);
    gun.quaternion.copy(airframe.quaternion).multiply(torso.quaternion).multiply(rightArm.quaternion).invert().multiply(aim);
  };
  return rig;
}

export const ZETA_DEFINITION: MechaDefinition = {
  id: 'zeta', name: 'MSZ-006 Z 高达', maxHealth: 300, height: 6.6, radius: 1.16,
  speed: 8.2, boostSpeed: 20, flightSpeed: 9.5, flightBoostSpeed: 25,
  rangedWeapon: 'zeta-rifle', meleeWeapon: 'beam-saber',
  weaponModels: createZetaWeapons, createRig: createZetaRig,
};
