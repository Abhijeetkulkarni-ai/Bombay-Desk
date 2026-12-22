"use client";

import { useEffect, useMemo, useRef, type RefObject } from "react";
import { Text, useAnimations, useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import {
  AnimationAction,
  Box3,
  Color,
  Group,
  LoopOnce,
  LoopRepeat,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  Quaternion,
  Vector3,
} from "three";
import { CHAIR_SEAT_Y, FLOOR_Y, type SafeCharacterClip } from "./story.config";

export type ActorPropType =
  | "none"
  | "tray"
  | "pad"
  | "slip"
  | "phone"
  | "cash"
  | "card"
  | "owner_phone"
  | "hands_out";

export type ActorBeatMode =
  | "idle"
  | "walk"
  | "walk_carry"
  | "pickup"
  | "sit"
  | "stand"
  | "seated_hold";

export interface ActorBeat {
  from: number;
  to: number;
  mode: ActorBeatMode;
  path?: ReadonlyArray<[number, number, number]>;
  facing?: number;
  headYaw?: number;
  torsoPitch?: number;
  seatOffsetY?: number;
  seatForwardZ?: number;
  showProp?: boolean;
  propOverride?: ActorPropType;
  reverseAction?: boolean;
}

export interface StoryActorProps {
  model: string;
  name: string;
  progressRef: RefObject<number>;
  beats: ReadonlyArray<ActorBeat>;
  visibleFrom?: number;
  visibleTo?: number;
  targetHeight?: number;
  materialColors?: Record<string, string>;
  materialRoughness?: Record<string, number>;
  hideHat?: boolean;
  happyFace?: boolean;
  prop?: ActorPropType;
  idlePhase?: number;
}

interface ArmChain {
  upper: Object3D | null;
  lower: Object3D | null;
  fist: Object3D | null;
  upperRestQuat: Quaternion;
  lowerRestQuat: Quaternion;
}

interface CharacterRig {
  head: Object3D | null;
  torso: Object3D | null;
  hips: Object3D | null;
  headRestQuat: Quaternion;
  torsoRestQuat: Quaternion;
  headBindWorldQuatInv: Quaternion;
  mouthOffsetFromHead: Vector3;
  armL: ArmChain;
  armR: ArmChain;
}

interface ArmPoseProfile {
  upperInward: number;
  upperUp: number;
  upperForward: number;
  lowerInward: number;
  lowerUp: number;
  lowerForward: number;
  propOffsetY: number;
  propOffsetZ: number;
}

/** Raised chest/tabletop-level arm targets in actor-local space (+Y up, +Z forward). */
const ARM_POSE_BY_PROP: Record<Exclude<ActorPropType, "none">, ArmPoseProfile> = {
  tray: {
    upperInward: 0.04,
    upperUp: 0.06,
    upperForward: 0.99,
    lowerInward: 0.1,
    lowerUp: 0.24,
    lowerForward: 0.96,
    propOffsetY: 0.085,
    propOffsetZ: 0.11,
  },
  pad: {
    upperInward: 0.14,
    upperUp: 0.08,
    upperForward: 0.98,
    lowerInward: 0.34,
    lowerUp: 0.26,
    lowerForward: 0.88,
    propOffsetY: 0.075,
    propOffsetZ: 0.095,
  },
  slip: {
    upperInward: 0.14,
    upperUp: 0.08,
    upperForward: 0.98,
    lowerInward: 0.34,
    lowerUp: 0.24,
    lowerForward: 0.89,
    propOffsetY: 0.075,
    propOffsetZ: 0.095,
  },
  phone: {
    upperInward: 0.14,
    upperUp: 0.02,
    upperForward: 0.99,
    lowerInward: 0.3,
    lowerUp: 0.12,
    lowerForward: 0.94,
    propOffsetY: 0.07,
    propOffsetZ: 0.09,
  },
  cash: {
    upperInward: 0.12,
    upperUp: 0.14,
    upperForward: 0.98,
    lowerInward: 0.24,
    lowerUp: 0.24,
    lowerForward: 0.94,
    propOffsetY: 0.095,
    propOffsetZ: 0.12,
  },
  card: {
    upperInward: 0.14,
    upperUp: 0.12,
    upperForward: 0.98,
    lowerInward: 0.26,
    lowerUp: 0.2,
    lowerForward: 0.94,
    propOffsetY: 0.085,
    propOffsetZ: 0.13,
  },
  owner_phone: {
    upperInward: 0.08,
    upperUp: -0.12,
    upperForward: 0.99,
    lowerInward: 0.16,
    lowerUp: -0.02,
    lowerForward: 0.98,
    propOffsetY: 0.125,
    propOffsetZ: 0.165,
  },
  hands_out: {
    upperInward: 0.12,
    upperUp: 0.04,
    upperForward: 0.99,
    lowerInward: 0.24,
    lowerUp: 0.12,
    lowerForward: 0.96,
    propOffsetY: 0.04,
    propOffsetZ: 0.08,
  },
};

// Reusable module-level scratch math objects (zero per-frame GC allocations).
const _pos = new Vector3();
const _vecA = new Vector3();
const _vecB = new Vector3();
const _bonePos = new Vector3();
const _childPos = new Vector3();
const _curDir = new Vector3();
const _desLocalDir = new Vector3();
const _desWorldDir = new Vector3();
const _groupWorldQuat = new Quaternion();
const _groupWorldQuatInv = new Quaternion();
const _deltaWorldQuat = new Quaternion();
const _boneWorldQuat = new Quaternion();
const _parentWorldQuat = new Quaternion();
const _targetLocalQuat = new Quaternion();
const _yawHolder = { value: 0 };

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function clampRange(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function smoothStep(t: number): number {
  return t * t * (3 - 2 * t);
}

function shortestAngleDiff(from: number, to: number): number {
  let diff = (to - from + Math.PI) % (Math.PI * 2);
  if (diff < 0) diff += Math.PI * 2;
  return diff - Math.PI;
}

function getBeatClip(mode: ActorBeatMode): SafeCharacterClip {
  switch (mode) {
    case "walk":
      return "CharacterArmature|Walk";
    case "walk_carry":
      return "CharacterArmature|Walk_Carry";
    case "pickup":
      return "CharacterArmature|PickUp";
    case "sit":
    case "seated_hold":
      return "CharacterArmature|SitDown";
    case "stand":
      return "CharacterArmature|StandUp";
    case "idle":
    default:
      return "CharacterArmature|Idle";
  }
}

function computePathLengths(path: ReadonlyArray<[number, number, number]>): number[] {
  const cum: number[] = [0];
  let total = 0;
  for (let i = 1; i < path.length; i++) {
    const dx = path[i][0] - path[i - 1][0];
    const dy = path[i][1] - path[i - 1][1];
    const dz = path[i][2] - path[i - 1][2];
    total += Math.hypot(dx, dy, dz);
    cum.push(total);
  }
  return cum;
}

function samplePath(
  path: ReadonlyArray<[number, number, number]>,
  cum: number[],
  t: number,
  outPos: Vector3,
  outYawRef: { value: number },
  fallbackYaw: number
): number {
  if (path.length === 0) {
    outPos.set(0, FLOOR_Y, 0);
    outYawRef.value = fallbackYaw;
    return 0;
  }
  if (path.length === 1) {
    outPos.set(path[0][0], path[0][1], path[0][2]);
    outYawRef.value = fallbackYaw;
    return 0;
  }

  const total = cum[cum.length - 1];
  const dist = clamp01(t) * total;

  let seg = 0;
  while (seg < cum.length - 2 && dist > cum[seg + 1]) {
    seg += 1;
  }

  const segStart = cum[seg];
  const segLen = Math.max(cum[seg + 1] - segStart, 1e-5);
  const local = clamp01((dist - segStart) / segLen);

  const a = path[seg];
  const b = path[seg + 1];

  outPos.set(
    a[0] + (b[0] - a[0]) * local,
    a[1] + (b[1] - a[1]) * local,
    a[2] + (b[2] - a[2]) * local
  );

  const dx = b[0] - a[0];
  const dz = b[2] - a[2];
  if (Math.hypot(dx, dz) > 0.005) {
    outYawRef.value = Math.atan2(dx, dz);
  } else {
    outYawRef.value = fallbackYaw;
  }

  return dist;
}

function aimBoneToward(
  bone: Object3D,
  child: Object3D,
  desiredLocalDir: Vector3,
  groupWorldQuat: Quaternion,
  weight: number
) {
  bone.getWorldPosition(_bonePos);
  child.getWorldPosition(_childPos);
  _curDir.subVectors(_childPos, _bonePos);
  if (_curDir.lengthSq() < 1e-8) return;
  _curDir.normalize();

  _desWorldDir.copy(desiredLocalDir).normalize().applyQuaternion(groupWorldQuat);
  _deltaWorldQuat.setFromUnitVectors(_curDir, _desWorldDir);

  bone.getWorldQuaternion(_boneWorldQuat);
  _boneWorldQuat.premultiply(_deltaWorldQuat);

  if (bone.parent) {
    bone.parent.getWorldQuaternion(_parentWorldQuat);
    _targetLocalQuat.copy(_parentWorldQuat).invert().multiply(_boneWorldQuat);
  } else {
    _targetLocalQuat.copy(_boneWorldQuat);
  }

  bone.quaternion.slerp(_targetLocalQuat, weight);
  bone.updateMatrixWorld(true);
}

function raiseArmChain(
  group: Group,
  chain: ArmChain,
  fallbackSideSign: number,
  profile: ArmPoseProfile,
  groupWorldQuat: Quaternion,
  weight: number
) {
  const { upper, lower, fist } = chain;
  if (!upper || !lower || !fist || weight <= 0.005) return;

  upper.getWorldPosition(_bonePos);
  group.worldToLocal(_bonePos);
  const sideSign = Math.abs(_bonePos.x) > 0.01 ? Math.sign(_bonePos.x) : fallbackSideSign;
  const inwardX = -sideSign;

  _desLocalDir.set(inwardX * profile.upperInward, profile.upperUp, profile.upperForward);
  aimBoneToward(upper, lower, _desLocalDir, groupWorldQuat, weight);

  _desLocalDir.set(inwardX * profile.lowerInward, profile.lowerUp, profile.lowerForward);
  aimBoneToward(lower, fist, _desLocalDir, groupWorldQuat, weight);
}

/** Warm low-poly smiling mouth + soft rosy cheeks mounted cleanly below the Owner's eyes. */
function HappyFaceExpression() {
  return (
    <group>
      {/* Upward smile arc — torus center lifted by radius so bottom sits cleanly at mouthY */}
      <mesh position={[0, 0.044, 0.006]} rotation={[0, 0, Math.PI * 1.15]}>
        <torusGeometry args={[0.046, 0.0095, 8, 18, Math.PI * 0.7]} />
        <meshBasicMaterial color="#241712" />
      </mesh>
      {/* Subtle warm rosy cheeks flanking the smile */}
      <mesh position={[-0.088, 0.022, -0.004]} rotation={[0, -0.26, 0]}>
        <circleGeometry args={[0.024, 12]} />
        <meshBasicMaterial color="#d97459" transparent opacity={0.46} />
      </mesh>
      <mesh position={[0.088, 0.022, -0.004]} rotation={[0, 0.26, 0]}>
        <circleGeometry args={[0.024, 12]} />
        <meshBasicMaterial color="#d97459" transparent opacity={0.46} />
      </mesh>
    </group>
  );
}

function ServingTrayProp() {
  return (
    <group>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[0.46, 0.022, 0.34]} />
        <meshStandardMaterial color="#4a3122" roughness={0.55} metalness={0.08} />
      </mesh>
      <mesh position={[0, 0.019, 0.165]}>
        <boxGeometry args={[0.46, 0.022, 0.012]} />
        <meshStandardMaterial color="#233b2d" roughness={0.45} />
      </mesh>
      <mesh position={[0, 0.019, -0.165]}>
        <boxGeometry args={[0.46, 0.022, 0.012]} />
        <meshStandardMaterial color="#233b2d" roughness={0.45} />
      </mesh>
      <mesh position={[-0.105, 0.028, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.092, 0.072, 0.022, 16]} />
        <meshStandardMaterial color="#f0ece3" roughness={0.35} />
      </mesh>
      <mesh position={[-0.105, 0.045, 0]}>
        <cylinderGeometry args={[0.056, 0.062, 0.02, 12]} />
        <meshStandardMaterial color="#b96d3c" roughness={0.75} />
      </mesh>
      <mesh position={[0.105, 0.028, -0.02]} castShadow receiveShadow>
        <cylinderGeometry args={[0.092, 0.072, 0.022, 16]} />
        <meshStandardMaterial color="#f0ece3" roughness={0.35} />
      </mesh>
      <mesh position={[0.105, 0.045, -0.02]}>
        <cylinderGeometry args={[0.052, 0.058, 0.02, 12]} />
        <meshStandardMaterial color="#5c7849" roughness={0.78} />
      </mesh>
      <mesh position={[0.12, 0.064, 0.105]}>
        <cylinderGeometry args={[0.023, 0.019, 0.098, 10]} />
        <meshStandardMaterial color="#dbe8e3" roughness={0.12} transparent opacity={0.72} />
      </mesh>
    </group>
  );
}

/** Manual white paper order pad held in both raised hands during Chapter 01 chaos. */
function PaperSlipProp() {
  return (
    <group rotation={[-0.52, 0, 0]}>
      <mesh castShadow>
        <boxGeometry args={[0.17, 0.014, 0.22]} />
        <meshStandardMaterial color="#c2b198" roughness={0.82} />
      </mesh>
      <mesh position={[0, 0.009, 0]} castShadow>
        <boxGeometry args={[0.148, 0.006, 0.195]} />
        <meshStandardMaterial color="#f7f2e8" roughness={0.92} />
      </mesh>
      <mesh position={[0, 0.013, -0.042]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.1, 0.012]} />
        <meshBasicMaterial color="#4a443c" />
      </mesh>
      <mesh position={[-0.01, 0.013, -0.008]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.085, 0.01]} />
        <meshBasicMaterial color="#6e655a" />
      </mesh>
      <mesh position={[0.006, 0.013, 0.028]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.095, 0.01]} />
        <meshBasicMaterial color="#b44d38" />
      </mesh>
    </group>
  );
}

/** Bombay Desk waiter tablet held cleanly at chest height in both raised hands. */
function OrderPadProp() {
  const pulseBarRef = useRef<Mesh>(null);

  useFrame((state) => {
    if (!pulseBarRef.current) return;
    pulseBarRef.current.position.z = Math.sin(state.clock.elapsedTime * 3.0) * 0.038;
  });

  return (
    <group rotation={[-0.58, 0, 0]}>
      <mesh castShadow>
        <boxGeometry args={[0.22, 0.016, 0.27]} />
        <meshStandardMaterial color="#1a2c22" roughness={0.35} metalness={0.28} />
      </mesh>
      <mesh position={[0, 0.0095, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.186, 0.232]} />
        <meshStandardMaterial
          color="#284734"
          emissive="#64bd7c"
          emissiveIntensity={0.92}
          roughness={0.2}
        />
      </mesh>
      <mesh ref={pulseBarRef} position={[0, 0.011, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.15, 0.032]} />
        <meshBasicMaterial color="#d9f7cb" />
      </mesh>
    </group>
  );
}

/** Customer smartphone for QR menu scanning & Reception UPI payment. */
function PhoneScanProp() {
  const scrollBarRef = useRef<Mesh>(null);

  useFrame((state) => {
    if (!scrollBarRef.current) return;
    scrollBarRef.current.position.z = Math.sin(state.clock.elapsedTime * 2.8) * 0.048;
  });

  return (
    <group rotation={[-0.78, 0, 0]}>
      <mesh castShadow>
        <boxGeometry args={[0.145, 0.02, 0.24]} />
        <meshStandardMaterial color="#161b18" roughness={0.28} metalness={0.5} />
      </mesh>
      <mesh position={[0, 0.0115, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.122, 0.212]} />
        <meshStandardMaterial
          color="#f7f3ea"
          emissive="#8fe09d"
          emissiveIntensity={1.15}
          roughness={0.2}
        />
      </mesh>
      <mesh position={[0, 0.0128, -0.078]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.105, 0.026]} />
        <meshBasicMaterial color="#1f4d2e" />
      </mesh>
      <mesh ref={scrollBarRef} position={[0, 0.0128, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.096, 0.044]} />
        <meshBasicMaterial color="#2f6e42" />
      </mesh>
      <mesh position={[0, -0.0115, -0.068]} castShadow>
        <boxGeometry args={[0.046, 0.008, 0.046]} />
        <meshStandardMaterial color="#0d110e" roughness={0.25} metalness={0.6} />
      </mesh>
      <mesh position={[0, -0.0165, -0.068]} rotation={[Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.016, 12]} />
        <meshBasicMaterial color="#8aff9f" />
      </mesh>
    </group>
  );
}

/** Fanned crisp Indian ₹500 cash notes extended by customer during Cash payment beat. */
function CashNotesProp() {
  return (
    <group rotation={[-0.25, 0, 0]}>
      {[
        { y: 0, rotY: -0.18, color: "#7f9476" },
        { y: 0.007, rotY: 0.02, color: "#8ba180" },
        { y: 0.014, rotY: 0.2, color: "#9cb38e" },
      ].map((note, idx) => (
        <group key={idx} position={[0, note.y, 0]} rotation={[0, note.rotY, 0]}>
          <mesh castShadow>
            <boxGeometry args={[0.21, 0.004, 0.115]} />
            <meshStandardMaterial
              color={note.color}
              emissive="#588a5b"
              emissiveIntensity={0.22}
              roughness={0.78}
            />
          </mesh>
          <mesh position={[-0.055, 0.003, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.022, 12]} />
            <meshBasicMaterial color="#e9f2df" />
          </mesh>
          <mesh position={[0.045, 0.003, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.06, 0.026]} />
            <meshBasicMaterial color="#254229" />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** Contactless payment card with metallic EMV chip extended toward Reception card terminal. */
function PaymentCardProp() {
  const pulseRef = useRef<Mesh>(null);

  useFrame((state) => {
    if (!pulseRef.current) return;
    const s = 0.85 + Math.sin(state.clock.elapsedTime * 6.5) * 0.25;
    pulseRef.current.scale.setScalar(s);
  });

  return (
    <group rotation={[-0.28, 0.12, 0]}>
      <mesh castShadow>
        <boxGeometry args={[0.17, 0.008, 0.11]} />
        <meshStandardMaterial
          color="#1d3d5c"
          emissive="#3b82b8"
          emissiveIntensity={0.48}
          roughness={0.25}
          metalness={0.45}
        />
      </mesh>
      {/* Gold EMV chip */}
      <mesh position={[-0.042, 0.0055, 0.005]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.032, 0.026]} />
        <meshStandardMaterial color="#e6c36e" roughness={0.25} metalness={0.85} />
      </mesh>
      {/* Card number stripe */}
      <mesh position={[0.015, 0.0055, 0.028]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.11, 0.012]} />
        <meshBasicMaterial color="#cce8ff" />
      </mesh>
      {/* Glowing contactless wave dot */}
      <mesh ref={pulseRef} position={[0.052, 0.006, -0.022]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.012, 0.019, 16]} />
        <meshBasicMaterial color="#96ddff" />
      </mesh>
    </group>
  );
}

/** Smartphone held by the bottom bezel so the full glowing Bombay Desk UI sits clear of the Owner's smile. */
function OwnerDashboardPhoneProp() {
  const pulseRef = useRef<Mesh>(null);

  useFrame((state) => {
    if (!pulseRef.current) return;
    const s = 0.92 + Math.sin(state.clock.elapsedTime * 3.2) * 0.08;
    pulseRef.current.scale.set(1, s, 1);
  });

  return (
    <group position={[-0.03, -0.015, 0.02]} rotation={[-0.14, 0.14, 0]}>
      <mesh castShadow>
        <boxGeometry args={[0.175, 0.285, 0.022]} />
        <meshStandardMaterial color="#131915" roughness={0.25} metalness={0.55} />
      </mesh>
      <mesh position={[0, 0, 0.0125]}>
        <planeGeometry args={[0.152, 0.256]} />
        <meshStandardMaterial
          color="#16281c"
          emissive="#4da864"
          emissiveIntensity={0.85}
          roughness={0.2}
        />
      </mesh>
      <mesh position={[0, 0.096, 0.014]}>
        <planeGeometry args={[0.132, 0.034]} />
        <meshBasicMaterial color="#275434" />
      </mesh>
      <Text
        position={[0, 0.096, 0.0155]}
        fontSize={0.0175}
        letterSpacing={0.08}
        color="#d9f5ce"
        anchorX="center"
        anchorY="middle"
      >
        BOMBAY DESK
      </Text>
      <Text
        position={[0, 0.044, 0.0155]}
        fontSize={0.028}
        color="#ffffff"
        anchorX="center"
        anchorY="middle"
      >
        ₹48,250
      </Text>
      <Text
        position={[0, 0.014, 0.0155]}
        fontSize={0.0125}
        color="#9fe3a0"
        anchorX="center"
        anchorY="middle"
      >
        ALL TABLES SYNCED
      </Text>
      {[
        { x: -0.044, h: 0.042, c: "#6dc47c" },
        { x: -0.015, h: 0.058, c: "#82d48e" },
        { x: 0.015, h: 0.074, c: "#9be3a0" },
        { x: 0.044, h: 0.09, c: "#c7f7be" },
      ].map((bar, idx) => (
        <mesh
          key={idx}
          ref={idx === 3 ? pulseRef : undefined}
          position={[bar.x, -0.098 + bar.h * 0.5, 0.0145]}
        >
          <planeGeometry args={[0.021, bar.h]} />
          <meshBasicMaterial color={bar.c} />
        </mesh>
      ))}
    </group>
  );
}

const DEFAULT_ROUGHNESS_BY_MAT: Record<string, number> = {
  Skin: 0.78,
  Face: 0.72,
  Hair: 0.82,
  Hat: 0.88,
  Shirt: 0.84,
  Vest: 0.78,
  Pants: 0.86,
};

export default function StoryActor({
  model,
  name,
  progressRef,
  beats,
  visibleFrom = 0,
  visibleTo = 1,
  targetHeight = 1.65,
  materialColors,
  materialRoughness,
  hideHat = false,
  happyFace = false,
  prop = "none",
  idlePhase = 0,
}: StoryActorProps) {
  const rootRef = useRef<Group>(null);
  const propGroupRef = useRef<Group>(null);
  const smileGroupRef = useRef<Group>(null);
  const traySlotRef = useRef<Group>(null);
  const padSlotRef = useRef<Group>(null);
  const slipSlotRef = useRef<Group>(null);
  const phoneSlotRef = useRef<Group>(null);
  const cashSlotRef = useRef<Group>(null);
  const cardSlotRef = useRef<Group>(null);
  const ownerPhoneSlotRef = useRef<Group>(null);

  const initializedRef = useRef(false);
  const smoothedYawRef = useRef(0);
  const smoothedHeadYawRef = useRef(0);
  const smoothedHeadPitchRef = useRef(0);
  const smoothedTorsoPitchRef = useRef(0);
  const armRaiseWeightRef = useRef(0);
  const lastPropTypeRef = useRef<Exclude<ActorPropType, "none">>("tray");
  const clipWeightsRef = useRef(new Map<string, number>());
  const calibRef = useRef({ done: false, dropY: -0.18, slideZ: 0.06 });

  const hasAnyProp = useMemo(
    () => prop !== "none" || beats.some((b) => b.propOverride && b.propOverride !== "none"),
    [prop, beats]
  );

  const beatLengths = useMemo(
    () => beats.map((b) => (b.path ? computePathLengths(b.path) : [])),
    [beats]
  );

  const { scene, animations } = useGLTF(model);

  const { character, clonedMaterials, rig } = useMemo(() => {
    const instance = clone(scene);
    const disposables: MeshStandardMaterial[] = [];

    let head: Object3D | null = null;
    let torso: Object3D | null = null;
    let hips: Object3D | null = null;
    let upperArmL: Object3D | null = null;
    let lowerArmL: Object3D | null = null;
    let fistL: Object3D | null = null;
    let upperArmR: Object3D | null = null;
    let lowerArmR: Object3D | null = null;
    let fistR: Object3D | null = null;

    instance.updateMatrixWorld(true);
    const bounds = new Box3().setFromObject(instance);
    const size = bounds.getSize(new Vector3());
    const scale = targetHeight / Math.max(size.y, 0.001);

    instance.scale.setScalar(scale);
    instance.position.y = -bounds.min.y * scale;
    instance.updateMatrixWorld(true);

    let faceSurfaceZ = -Infinity;
    const tmpV = new Vector3();
    const faceBandMinY = targetHeight * 0.68;
    const faceBandMaxY = targetHeight * 0.76;

    instance.traverse((obj) => {
      const norm = obj.name.replace(/[^a-zA-Z0-9]/g, "").toLowerCase();
      if (norm === "head") head = obj;
      else if (norm === "torso") torso = obj;
      else if (norm === "hips") hips = obj;
      else if (norm === "upperarml") upperArmL = obj;
      else if (norm === "lowerarml") lowerArmL = obj;
      else if (norm === "fistl") fistL = obj;
      else if (norm === "upperarmr") upperArmR = obj;
      else if (norm === "lowerarmr") lowerArmR = obj;
      else if (norm === "fistr") fistR = obj;

      if (!(obj instanceof Mesh)) return;

      if (
        hideHat &&
        !Array.isArray(obj.material) &&
        obj.material instanceof MeshStandardMaterial &&
        obj.material.name === "Hat"
      ) {
        obj.visible = false;
        return;
      }

      if (happyFace && obj.geometry?.attributes?.position) {
        const posAttr = obj.geometry.attributes.position;
        for (let i = 0; i < posAttr.count; i++) {
          tmpV.fromBufferAttribute(posAttr, i).applyMatrix4(obj.matrixWorld);
          if (Math.abs(tmpV.x) < 0.09 && tmpV.y >= faceBandMinY && tmpV.y <= faceBandMaxY) {
            if (tmpV.z > faceSurfaceZ) faceSurfaceZ = tmpV.z;
          }
        }
      }

      obj.castShadow = true;
      obj.receiveShadow = true;

      const remap = (mat: unknown) => {
        if (!(mat instanceof MeshStandardMaterial)) return mat;
        const hex = materialColors?.[mat.name];
        const targetRoughness =
          materialRoughness?.[mat.name] ?? DEFAULT_ROUGHNESS_BY_MAT[mat.name];
        if (!hex && targetRoughness === undefined) return mat;

        const next = mat.clone();
        if (hex) next.color = new Color(hex);
        if (targetRoughness !== undefined) next.roughness = targetRoughness;
        next.metalness = 0;
        next.envMapIntensity = mat.name === "Skin" || mat.name === "Face" ? 0.3 : 0.4;
        disposables.push(next);
        return next;
      };

      obj.material = Array.isArray(obj.material)
        ? obj.material.map(remap)
        : remap(obj.material);
    });

    const cloneQuat = (o: Object3D | null) => (o ? o.quaternion.clone() : new Quaternion());

    const headBindPos = new Vector3(0, targetHeight * 0.56, 0);
    const headBindQuat = new Quaternion();
    if (head) {
      (head as Object3D).getWorldPosition(headBindPos);
      (head as Object3D).getWorldQuaternion(headBindQuat);
    }

    const mouthActorPos = new Vector3(
      0,
      targetHeight * 0.688,
      Number.isFinite(faceSurfaceZ) ? faceSurfaceZ + 0.016 : 0.285
    );

    const discoveredRig: CharacterRig = {
      head,
      torso,
      hips,
      headRestQuat: cloneQuat(head),
      torsoRestQuat: cloneQuat(torso),
      headBindWorldQuatInv: headBindQuat.clone().invert(),
      mouthOffsetFromHead: mouthActorPos.sub(headBindPos),
      armL: {
        upper: upperArmL,
        lower: lowerArmL,
        fist: fistL,
        upperRestQuat: cloneQuat(upperArmL),
        lowerRestQuat: cloneQuat(lowerArmL),
      },
      armR: {
        upper: upperArmR,
        lower: lowerArmR,
        fist: fistR,
        upperRestQuat: cloneQuat(upperArmR),
        lowerRestQuat: cloneQuat(lowerArmR),
      },
    };

    return { character: instance, clonedMaterials: disposables, rig: discoveredRig };
  }, [scene, targetHeight, materialColors, materialRoughness, hideHat, happyFace]);

  useEffect(() => {
    calibRef.current.done = false;
    return () => {
      for (const m of clonedMaterials) m.dispose();
    };
  }, [character, clonedMaterials]);

  const { actions, mixer } = useAnimations(animations, rootRef);

  useEffect(() => {
    const initialized: AnimationAction[] = [];

    for (const [key, action] of Object.entries(actions)) {
      if (!action) continue;
      if (key.includes("Idle") || key.includes("Walk")) {
        action.setLoop(LoopRepeat, Infinity);
        action.clampWhenFinished = false;
      } else {
        action.setLoop(LoopOnce, 1);
        action.clampWhenFinished = true;
      }
      action.enabled = true;
      action.setEffectiveWeight(0);
      action.play();
      initialized.push(action);
    }

    return () => {
      for (const action of initialized) action.stop();
      mixer.stopAllAction();
    };
  }, [actions, mixer]);

  useFrame((state, delta) => {
    const group = rootRef.current;
    if (!group || beats.length === 0) return;

    if (!calibRef.current.done) {
      const sitAction = actions["CharacterArmature|SitDown"];
      if (sitAction && rig.hips) {
        const dur = Math.max(sitAction.getClip().duration, 0.01);
        for (const [key, act] of Object.entries(actions)) {
          if (!act) continue;
          act.setEffectiveWeight(key === "CharacterArmature|SitDown" ? 1 : 0);
        }
        sitAction.paused = true;
        sitAction.time = dur - 0.004;

        group.position.set(0, 0, 0);
        group.rotation.set(0, 0, 0);
        mixer.update(0);
        group.updateMatrixWorld(true);

        rig.hips.getWorldPosition(_vecA);
        const targetPelvisAboveFloor = CHAIR_SEAT_Y - FLOOR_Y + 0.07;
        const dropY = clampRange(targetPelvisAboveFloor - _vecA.y, -0.34, 0.04);
        const slideZ = clampRange(-_vecA.z, -0.22, 0.24);

        calibRef.current = { done: true, dropY, slideZ };
      } else {
        calibRef.current.done = true;
      }

      for (const act of Object.values(actions)) {
        if (act) act.setEffectiveWeight(0);
      }
    }

    const dt = Math.min(delta, 0.05);
    const p = progressRef.current ?? 0;

    if (p < visibleFrom || p > visibleTo) {
      group.visible = false;
      return;
    }

    group.visible = true;

    let beatIdx = beats.length - 1;
    if (p <= beats[0].from) {
      beatIdx = 0;
    } else {
      for (let i = 0; i < beats.length; i++) {
        if (p >= beats[i].from && p <= beats[i].to) {
          beatIdx = i;
          break;
        }
        if (p < beats[i].from) {
          beatIdx = Math.max(0, i - 1);
          break;
        }
      }
    }

    const beat = beats[beatIdx];
    const span = Math.max(beat.to - beat.from, 1e-6);
    const localT = clamp01((p - beat.from) / span);

    let distMoved = 0;
    const fallbackYaw = beat.facing ?? smoothedYawRef.current;

    if (beat.path && beat.path.length >= 2) {
      distMoved = samplePath(
        beat.path,
        beatLengths[beatIdx],
        localT,
        _pos,
        _yawHolder,
        fallbackYaw
      );
    } else if (beat.path && beat.path.length === 1) {
      _pos.set(beat.path[0][0], beat.path[0][1], beat.path[0][2]);
      _yawHolder.value = fallbackYaw;
    } else {
      let found = false;
      for (let j = beatIdx - 1; j >= 0; j--) {
        const prev = beats[j].path;
        if (prev && prev.length > 0) {
          const last = prev[prev.length - 1];
          _pos.set(last[0], last[1], last[2]);
          found = true;
          break;
        }
      }
      if (!found) _pos.set(0, FLOOR_Y, 0);
      _yawHolder.value = fallbackYaw;
    }

    if (!initializedRef.current) {
      smoothedYawRef.current = _yawHolder.value;
      initializedRef.current = true;
    } else {
      const turnRate = 1 - Math.exp(-6.5 * dt);
      smoothedYawRef.current +=
        shortestAngleDiff(smoothedYawRef.current, _yawHolder.value) * turnRate;
    }

    let sitFactor = 0;
    if (beat.mode === "sit") {
      sitFactor = smoothStep(localT);
    } else if (beat.mode === "stand") {
      sitFactor = 1 - smoothStep(localT);
    } else if (beat.mode === "seated_hold") {
      sitFactor = 1;
    }

    if (sitFactor > 0) {
      const totalDropY = calibRef.current.dropY + (beat.seatOffsetY ?? 0);
      const totalSlideZ = calibRef.current.slideZ + (beat.seatForwardZ ?? 0);
      const yaw = smoothedYawRef.current;

      _pos.y += totalDropY * sitFactor;
      _pos.x += Math.sin(yaw) * totalSlideZ * sitFactor;
      _pos.z += Math.cos(yaw) * totalSlideZ * sitFactor;
    }

    group.position.copy(_pos);
    group.rotation.y = smoothedYawRef.current;

    const activeProp: ActorPropType = beat.propOverride ?? prop;
    const visibleProp = Boolean(beat.showProp) && activeProp !== "none";
    const desiredClip = getBeatClip(beat.mode);

    const blendAlpha = 1 - Math.exp(-10.0 * dt);

    for (const [key, action] of Object.entries(actions)) {
      if (!action) continue;
      const isTarget = key === desiredClip;
      const currentW = clipWeightsRef.current.get(key) ?? (isTarget ? 1 : 0);
      const nextW = isTarget
        ? currentW + (1 - currentW) * blendAlpha
        : currentW * (1 - blendAlpha);

      clipWeightsRef.current.set(key, nextW);
      action.setEffectiveWeight(nextW < 0.004 ? 0 : nextW);

      if (!isTarget) continue;

      const dur = Math.max(action.getClip().duration, 0.01);

      if (beat.mode === "idle") {
        action.paused = false;
        action.setEffectiveTimeScale(0.92);
        if (currentW < 0.01) {
          action.time = (idlePhase * 1.37) % dur;
        }
      } else if (beat.mode === "walk" || beat.mode === "walk_carry") {
        action.paused = true;
        const strideMeters = 1.65;
        action.time = ((distMoved / strideMeters) * dur) % dur;
      } else if (beat.mode === "sit") {
        action.paused = true;
        action.time = Math.min(dur - 0.004, smoothStep(localT) * (dur - 0.004));
      } else if (beat.mode === "seated_hold") {
        action.paused = true;
        action.time = dur - 0.004;
      } else if (beat.mode === "stand") {
        action.paused = true;
        action.time = Math.min(dur - 0.004, smoothStep(localT) * (dur - 0.004));
      } else if (beat.mode === "pickup") {
        action.paused = true;
        const tAct = beat.reverseAction ? 1 - localT : localT;
        action.time = Math.min(dur - 0.004, smoothStep(tAct) * (dur - 0.004));
      }
    }

    // Reset procedural bones to bind pose BEFORE mixer.update(0) so rotations never accumulate.
    if (rig.head) rig.head.quaternion.copy(rig.headRestQuat);
    if (rig.torso) rig.torso.quaternion.copy(rig.torsoRestQuat);
    if (rig.armL.upper) rig.armL.upper.quaternion.copy(rig.armL.upperRestQuat);
    if (rig.armL.lower) rig.armL.lower.quaternion.copy(rig.armL.lowerRestQuat);
    if (rig.armR.upper) rig.armR.upper.quaternion.copy(rig.armR.upperRestQuat);
    if (rig.armR.lower) rig.armR.lower.quaternion.copy(rig.armR.lowerRestQuat);

    mixer.update(0);

    const tClock = state.clock.elapsedTime + idlePhase;
    const breath = Math.sin(tClock * 1.55) * 0.012;

    if (rig.head) {
      const targetHeadYaw =
        clampRange(beat.headYaw ?? 0, -0.32, 0.32) + Math.sin(tClock * 0.45) * 0.028;
      const targetHeadPitch =
        (visibleProp &&
          (activeProp === "phone" || activeProp === "pad" || activeProp === "owner_phone")
          ? 0.1
          : 0) +
        (happyFace ? Math.sin(tClock * 2.2) * 0.032 : 0) +
        (beat.mode === "idle" && beat.torsoPitch ? Math.sin(tClock * 1.4) * 0.02 : 0);

      const headRate = 1 - Math.exp(-3.2 * dt);
      smoothedHeadYawRef.current += (targetHeadYaw - smoothedHeadYawRef.current) * headRate;
      smoothedHeadPitchRef.current += (targetHeadPitch - smoothedHeadPitchRef.current) * headRate;

      rig.head.rotation.y += smoothedHeadYawRef.current;
      rig.head.rotation.x += smoothedHeadPitchRef.current;
    }

    if (rig.torso) {
      const targetTorsoPitch = clampRange((beat.torsoPitch ?? 0) * 0.32, -0.14, 0.14) + breath;
      const torsoRate = 1 - Math.exp(-3.5 * dt);
      smoothedTorsoPitchRef.current +=
        (targetTorsoPitch - smoothedTorsoPitchRef.current) * torsoRate;
      rig.torso.rotation.x += smoothedTorsoPitchRef.current;
    }

    // Raise both arm chains cleanly above chest/tabletop for any handheld prop.
    let targetArmW = 0;
    if (visibleProp) {
      lastPropTypeRef.current = activeProp;
      if (beat.mode === "pickup") {
        const liftT = beat.reverseAction ? 1 - smoothStep(localT) : smoothStep(localT);
        targetArmW = 0.45 + liftT * 0.55;
      } else {
        targetArmW = 1;
      }
    }

    const armRate = 1 - Math.exp(-9.0 * dt);
    armRaiseWeightRef.current += (targetArmW - armRaiseWeightRef.current) * armRate;

    if (armRaiseWeightRef.current > 0.005) {
      group.updateMatrixWorld(true);
      group.getWorldQuaternion(_groupWorldQuat);
      const profile = ARM_POSE_BY_PROP[lastPropTypeRef.current];

      raiseArmChain(group, rig.armL, 1, profile, _groupWorldQuat, armRaiseWeightRef.current);
      raiseArmChain(group, rig.armR, -1, profile, _groupWorldQuat, armRaiseWeightRef.current);
    }

    // Track smiling expression tightly to the live Head bone transform.
    if (happyFace && smileGroupRef.current && rig.head) {
      group.updateMatrixWorld(true);
      group.getWorldQuaternion(_groupWorldQuat);
      _groupWorldQuatInv.copy(_groupWorldQuat).invert();

      rig.head.getWorldPosition(_vecA);
      group.worldToLocal(_vecA);

      rig.head.getWorldQuaternion(_boneWorldQuat);
      _deltaWorldQuat
        .copy(_groupWorldQuatInv)
        .multiply(_boneWorldQuat)
        .multiply(rig.headBindWorldQuatInv);

      _vecB.copy(rig.mouthOffsetFromHead).applyQuaternion(_deltaWorldQuat).add(_vecA);
      smileGroupRef.current.position.copy(_vecB);
      smileGroupRef.current.quaternion.copy(_deltaWorldQuat);
    }

    // Lock prop directly between the live raised FistL & FistR positions.
    if (propGroupRef.current && hasAnyProp) {
      propGroupRef.current.visible = visibleProp;

      if (traySlotRef.current) traySlotRef.current.visible = activeProp === "tray";
      if (padSlotRef.current) padSlotRef.current.visible = activeProp === "pad";
      if (slipSlotRef.current) slipSlotRef.current.visible = activeProp === "slip";
      if (phoneSlotRef.current) phoneSlotRef.current.visible = activeProp === "phone";
      if (cashSlotRef.current) cashSlotRef.current.visible = activeProp === "cash";
      if (cardSlotRef.current) cardSlotRef.current.visible = activeProp === "card";
      if (ownerPhoneSlotRef.current) {
        ownerPhoneSlotRef.current.visible = activeProp === "owner_phone";
      }

      if (visibleProp && rig.armL.fist && rig.armR.fist) {
        group.updateMatrixWorld(true);
        rig.armL.fist.getWorldPosition(_vecA);
        rig.armR.fist.getWorldPosition(_vecB);
        _vecA.add(_vecB).multiplyScalar(0.5);
        group.worldToLocal(_vecA);

        const profile = ARM_POSE_BY_PROP[activeProp];
        const gentleBob =
          activeProp === "phone" || activeProp === "owner_phone"
            ? Math.sin(tClock * 2.4) * 0.008
            : activeProp === "card"
              ? Math.sin(tClock * 5.2) * 0.012
              : activeProp === "tray" && beat.mode === "walk_carry"
                ? Math.sin((distMoved / 1.65) * Math.PI * 2) * 0.012
                : 0;

        propGroupRef.current.position.set(
          _vecA.x,
          _vecA.y + profile.propOffsetY + gentleBob,
          _vecA.z + profile.propOffsetZ
        );
        propGroupRef.current.rotation.set(
          0,
          0,
          activeProp === "tray" ? Math.sin(tClock * 1.8) * 0.01 : 0
        );
      }
    }

    void name;
  });

  return (
    <group ref={rootRef} visible={false}>
      <primitive object={character} />
      {happyFace && (
        <group ref={smileGroupRef}>
          <HappyFaceExpression />
        </group>
      )}
      {hasAnyProp && (
        <group ref={propGroupRef} visible={false}>
          <group ref={traySlotRef} visible={false}>
            <ServingTrayProp />
          </group>
          <group ref={padSlotRef} visible={false}>
            <OrderPadProp />
          </group>
          <group ref={slipSlotRef} visible={false}>
            <PaperSlipProp />
          </group>
          <group ref={phoneSlotRef} visible={false}>
            <PhoneScanProp />
          </group>
          <group ref={cashSlotRef} visible={false}>
            <CashNotesProp />
          </group>
          <group ref={cardSlotRef} visible={false}>
            <PaymentCardProp />
          </group>
          <group ref={ownerPhoneSlotRef} visible={false}>
            <OwnerDashboardPhoneProp />
          </group>
        </group>
      )}
    </group>
  );
}