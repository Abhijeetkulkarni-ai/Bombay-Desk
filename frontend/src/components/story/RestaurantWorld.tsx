"use client";

import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { Billboard, Text, useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import {
  CatmullRomCurve3,
  DoubleSide,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  QuadraticBezierCurve3,
  TubeGeometry,
  Vector3,
  type Group,
} from "three";
import CharacterController from "./CharacterController";
import StoryActor, { type ActorBeat } from "./StoryActor";
import {
  CORRIDOR_LANES,
  ENTRANCE,
  FIXTURE_BOUNDS,
  FLOOR_Y,
  FOUR_TOP_TABLES,
  HOST_SCREEN_ANCHOR,
  KEY_ANCHORS,
  RECEPTION_COUNTER_Y,
  TABLE_TOP_Y,
  TWO_TOP_TABLES,
} from "./story.config";

interface RestaurantWorldProps {
  progressRef: RefObject<number>;
}

const FACE_TONE = "#241c17";

const RECEPTION_COLORS = {
  Vest: "#1c3325",
  Shirt: "#f3eee3",
  Pants: "#1f2220",
  Skin: "#c8946e",
  Face: FACE_TONE,
  Hair: "#2d1f18",
};

const STAFF_PRIMARY_COLORS = {
  Vest: "#233b2d",
  Shirt: "#efe9dc",
  Pants: "#222522",
  Skin: "#d9aa84",
  Face: FACE_TONE,
  Hair: "#3b281c",
};

const STAFF_RUNNER_COLORS = {
  Vest: "#1b3024",
  Shirt: "#e7e1d4",
  Pants: "#202322",
  Hat: "#1e2c23",
  Skin: "#b87f58",
  Face: FACE_TONE,
};

const STAFF_FLOOR_COLORS = {
  Vest: "#2f4736",
  Shirt: "#ece6da",
  Pants: "#252725",
  Hat: "#27372d",
  Skin: "#cfa07a",
  Face: FACE_TONE,
};

function smoothStep(v: number): number {
  const c = v < 0 ? 0 : v > 1 ? 1 : v;
  return c * c * (3 - 2 * c);
}

function windowEnvelope(p: number, from: number, to: number, fade = 0.02): number {
  const rise = smoothStep((p - from) / fade);
  const fall = 1 - smoothStep((p - (to - fade)) / fade);
  return rise * fall;
}

/** Temporary visual verification overlay — enabled only via ?debug=1 in the URL. */
function GeometryDebugOverlay() {
  const y = FLOOR_Y + 0.025;
  const lineY = FLOOR_Y + 0.04;

  return (
    <group>
      <mesh position={[ENTRANCE.centerX, y + 0.01, ENTRANCE.z]}>
        <boxGeometry args={[ENTRANCE.maxX - ENTRANCE.minX, 0.04, 0.18]} />
        <meshBasicMaterial color="#4ade80" transparent opacity={0.85} />
      </mesh>
      <Text position={[ENTRANCE.centerX, FLOOR_Y + 2.55, ENTRANCE.z]} fontSize={0.22} color="#4ade80">
        DOOR (-5.5, 5.08)
      </Text>

      {FIXTURE_BOUNDS.map((b) => (
        <group key={b.id}>
          <mesh position={[(b.minX + b.maxX) / 2, y, (b.minZ + b.maxZ) / 2]}>
            <boxGeometry args={[b.maxX - b.minX, 0.02, b.maxZ - b.minZ]} />
            <meshBasicMaterial color="#f59e0b" transparent opacity={0.28} />
          </mesh>
          {b.label && (
            <Text
              position={[(b.minX + b.maxX) / 2, b.topY + 0.35, (b.minZ + b.maxZ) / 2]}
              fontSize={0.18}
              color="#fde68a"
            >
              {b.label}
            </Text>
          )}
        </group>
      ))}

      {[...FOUR_TOP_TABLES, ...TWO_TOP_TABLES].flatMap((t) =>
        t.chairs.map(([cx, cz], i) => (
          <mesh key={`${t.id}-c${i}`} position={[cx, FLOOR_Y + 0.48, cz]}>
            <sphereGeometry args={[0.06, 8, 8]} />
            <meshBasicMaterial color="#38bdf8" />
          </mesh>
        ))
      )}

      <mesh position={[1.1, lineY, CORRIDOR_LANES.southPromenadeZ]}>
        <boxGeometry args={[11.4, 0.015, 0.14]} />
        <meshBasicMaterial color="#22d3ee" transparent opacity={0.65} />
      </mesh>
      <mesh position={[CORRIDOR_LANES.runnerHighwayX, lineY, 0.2]}>
        <boxGeometry args={[0.14, 0.015, 6.2]} />
        <meshBasicMaterial color="#a3e635" transparent opacity={0.75} />
      </mesh>
    </group>
  );
}

/** Focused WebGL editorial markers scaled by camera distance so close-ups stay unobstructed. */
function DiegeticMarker({
  position,
  label,
  tone,
  from,
  to,
  progressRef,
  width = 1.85,
}: {
  position: [number, number, number];
  label: string;
  tone: "problem" | "solution";
  from: number;
  to: number;
  progressRef: RefObject<number>;
  width?: number;
}) {
  const groupRef = useRef<Group>(null);
  const bgMatRef = useRef<MeshBasicMaterial>(null);
  const borderMatRef = useRef<MeshBasicMaterial>(null);
  const textRef = useRef<Mesh>(null);

  const palette =
    tone === "problem"
      ? { bg: "#2b120d", border: "#ff663d", text: "#ffd6c4" }
      : { bg: "#142017", border: "#76b880", text: "#c7ebb8" };

  useFrame((state) => {
    const grp = groupRef.current;
    if (!grp) return;

    const p = progressRef.current ?? 0;
    const env = windowEnvelope(p, from, to, 0.016);
    const active = env > 0.015;
    grp.visible = active;
    if (!active) return;

    const freq = tone === "problem" ? 3.2 : 1.8;
    const hover = Math.sin(state.clock.elapsedTime * freq + position[0]) * 0.018;
    grp.position.set(position[0], position[1] + hover, position[2]);

    const dist = state.camera.position.distanceTo(grp.position);
    const compactScale = Math.max(0.28, Math.min(0.68, dist * 0.095));
    grp.scale.setScalar(compactScale);

    const flash = tone === "problem" ? 0.8 + Math.sin(state.clock.elapsedTime * 6.5) * 0.2 : 1;
    if (bgMatRef.current) bgMatRef.current.opacity = env * 0.88;
    if (borderMatRef.current) borderMatRef.current.opacity = env * 0.85 * flash;

    if (textRef.current) {
      const troika = textRef.current as unknown as {
        fillOpacity?: number;
        outlineOpacity?: number;
      };
      troika.fillOpacity = env;
      troika.outlineOpacity = env * 0.55;
    }
  });

  return (
    <group ref={groupRef} position={position} visible={false}>
      <Billboard follow lockX={false} lockY={false} lockZ={false}>
        <mesh position={[0, 0, -0.012]}>
          <planeGeometry args={[width + 0.06, 0.25]} />
          <meshBasicMaterial
            ref={borderMatRef}
            color={palette.border}
            transparent
            opacity={0}
            depthWrite={false}
          />
        </mesh>
        <mesh position={[0, 0, -0.006]}>
          <planeGeometry args={[width, 0.21]} />
          <meshBasicMaterial
            ref={bgMatRef}
            color={palette.bg}
            transparent
            opacity={0}
            depthWrite={false}
          />
        </mesh>
        <Text
          ref={textRef}
          fontSize={0.09}
          letterSpacing={0.05}
          color={palette.text}
          anchorX="center"
          anchorY="middle"
          outlineWidth={0.006}
          outlineColor="#10130f"
          characters="ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789·→+#!-?: "
        >
          {label}
        </Text>
      </Billboard>
    </group>
  );
}

/** Red floor trail during Beat 1A showing wasted hand-walked order trips between Table C and Pass. */
function ChaosWastedWalkPath({ progressRef }: RestaurantWorldProps) {
  const matRef = useRef<MeshBasicMaterial>(null);
  const beadRef = useRef<Mesh>(null);
  const beadMatRef = useRef<MeshBasicMaterial>(null);

  const { curve, geom } = useMemo(() => {
    const y = FLOOR_Y + 0.022;
    const c = new CatmullRomCurve3(
      [
        new Vector3(2.8, y, 2.35),
        new Vector3(2.8, y, CORRIDOR_LANES.southPromenadeZ),
        new Vector3(CORRIDOR_LANES.runnerHighwayX, y, CORRIDOR_LANES.southPromenadeZ),
        new Vector3(CORRIDOR_LANES.runnerHighwayX, y, -3.2),
        new Vector3(3.15, y, -3.55),
      ],
      false,
      "centripetal",
      0.25
    );
    return { curve: c, geom: new TubeGeometry(c, 42, 0.028, 6, false) };
  }, []);

  const scratch = useMemo(() => new Vector3(), []);

  useEffect(() => {
    return () => {
      geom.dispose();
    };
  }, [geom]);

  useFrame((state) => {
    const p = progressRef.current ?? 0;
    const env = windowEnvelope(p, 0.005, 0.098, 0.015);
    const pulse = 0.72 + Math.sin(state.clock.elapsedTime * 6.5) * 0.28;

    if (matRef.current) matRef.current.opacity = env * 0.72 * pulse;
    if (beadMatRef.current) beadMatRef.current.opacity = env * 0.95;

    if (beadRef.current) {
      beadRef.current.visible = env > 0.02;
      if (env > 0.02) {
        const raw = (state.clock.elapsedTime * 0.55) % 2;
        const u = raw <= 1 ? raw : 2 - raw;
        curve.getPoint(u, scratch);
        beadRef.current.position.set(scratch.x, scratch.y + 0.08, scratch.z);
      }
    }
  });

  return (
    <group>
      <mesh geometry={geom}>
        <meshBasicMaterial ref={matRef} color="#ff5a36" transparent opacity={0} depthWrite={false} />
      </mesh>
      <mesh ref={beadRef} visible={false}>
        <sphereGeometry args={[0.09, 12, 12]} />
        <meshBasicMaterial ref={beadMatRef} color="#ffb399" transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  );
}

/** Chapter 01 fluttering paper slips & counter clutter, vanishing cleanly at Ch 02 (0.27). */
function ChaosPaperStorm({ progressRef }: RestaurantWorldProps) {
  const staticGroupRef = useRef<Group>(null);
  const flyingRefs = useRef<Array<Mesh | null>>([]);
  const flyingMatRefs = useRef<Array<MeshBasicMaterial | null>>([]);

  const counterSlips: ReadonlyArray<{ pos: [number, number, number]; rotY: number; tilt: number }> = [
    { pos: [2.15, 1.052, -4.76], rotY: 0.28, tilt: 0.02 },
    { pos: [2.42, 1.055, -4.8], rotY: -0.42, tilt: -0.03 },
    { pos: [2.9, 1.052, -4.75], rotY: 0.65, tilt: 0.02 },
    { pos: [3.12, 1.056, -4.79], rotY: -0.18, tilt: -0.02 },
    { pos: [3.62, 1.052, -4.77], rotY: 0.5, tilt: 0.03 },
    { pos: [4.08, 1.054, -4.76], rotY: -0.6, tilt: 0.02 },
    { pos: [-5.08, RECEPTION_COUNTER_Y + 0.008, 3.36], rotY: 0.35, tilt: 0.02 },
    { pos: [-4.95, RECEPTION_COUNTER_Y + 0.012, 3.42], rotY: -0.52, tilt: -0.02 },
    { pos: [-4.72, RECEPTION_COUNTER_Y + 0.008, 3.38], rotY: 0.18, tilt: 0.01 },
    { pos: [-4.6, RECEPTION_COUNTER_Y + 0.014, 3.28], rotY: -0.75, tilt: 0.03 },
  ];

  const flyingSeeds: ReadonlyArray<{
    baseX: number;
    baseZ: number;
    radius: number;
    speed: number;
    phase: number;
  }> = [
    { baseX: 2.5, baseZ: -4.2, radius: 0.45, speed: 0.48, phase: 0.0 },
    { baseX: 3.1, baseZ: -4.1, radius: 0.52, speed: 0.44, phase: 0.25 },
    { baseX: 3.65, baseZ: -4.3, radius: 0.42, speed: 0.52, phase: 0.52 },
    { baseX: 4.1, baseZ: -3.7, radius: 0.48, speed: 0.42, phase: 0.78 },
    { baseX: 1.9, baseZ: 1.6, radius: 0.5, speed: 0.46, phase: 0.14 },
    { baseX: 2.75, baseZ: 1.5, radius: 0.46, speed: 0.5, phase: 0.42 },
    { baseX: 4.2, baseZ: 0.4, radius: 0.42, speed: 0.44, phase: 0.7 },
    { baseX: -5.1, baseZ: 3.45, radius: 0.42, speed: 0.5, phase: 0.1 },
    { baseX: -4.65, baseZ: 3.2, radius: 0.46, speed: 0.45, phase: 0.38 },
    { baseX: -5.3, baseZ: 3.85, radius: 0.4, speed: 0.54, phase: 0.66 },
    { baseX: -4.8, baseZ: 3.8, radius: 0.44, speed: 0.43, phase: 0.88 },
  ];

  useFrame((state) => {
    const p = progressRef.current ?? 0;
    const chaosEnv = 1 - smoothStep((p - 0.258) / 0.022);
    const t = state.clock.elapsedTime;

    if (staticGroupRef.current) {
      staticGroupRef.current.visible = chaosEnv > 0.02;
      staticGroupRef.current.scale.setScalar(Math.max(0.01, chaosEnv));
    }

    for (let i = 0; i < flyingSeeds.length; i++) {
      const m = flyingRefs.current[i];
      const mat = flyingMatRefs.current[i];
      if (!m || !mat) continue;

      if (chaosEnv <= 0.02) {
        m.visible = false;
        continue;
      }

      const s = flyingSeeds[i];
      const cycle = (t * s.speed + s.phase) % 1;
      const angle = t * (1.9 + (i % 3) * 0.45) + s.phase * 6.28;

      m.visible = true;
      m.position.set(
        s.baseX + Math.cos(angle) * s.radius,
        2.38 - cycle * 1.55,
        s.baseZ + Math.sin(angle * 1.15) * s.radius
      );
      m.rotation.set(t * 2.4 + i, t * 1.9 + i * 0.7, Math.sin(t * 3.0 + i) * 0.7);
      mat.opacity = Math.sin(cycle * Math.PI) * 0.88 * chaosEnv;
    }
  });

  return (
    <group>
      <group ref={staticGroupRef}>
        {counterSlips.map((s, idx) => (
          <group key={idx} position={s.pos} rotation={[s.tilt, s.rotY, 0]}>
            <mesh castShadow>
              <boxGeometry args={[0.11, 0.006, 0.15]} />
              <meshStandardMaterial color="#f7f1e3" roughness={0.92} />
            </mesh>
            <mesh position={[0, 0.004, -0.025]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[0.075, 0.01]} />
              <meshBasicMaterial color="#b44632" />
            </mesh>
            <mesh position={[0, 0.004, 0.015]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[0.065, 0.008]} />
              <meshBasicMaterial color="#4e463e" />
            </mesh>
          </group>
        ))}
      </group>

      {flyingSeeds.map((_, idx) => (
        <mesh
          key={`fly-${idx}`}
          ref={(el) => {
            flyingRefs.current[idx] = el;
          }}
        >
          <planeGeometry args={[0.11, 0.15]} />
          <meshBasicMaterial
            ref={(el) => {
              flyingMatRefs.current[idx] = el;
            }}
            color={idx % 3 === 0 ? "#ffe7dc" : "#faf3e4"}
            side={DoubleSide}
            transparent
            opacity={0.88}
          />
        </mesh>
      ))}
    </group>
  );
}

/** Pulsing red floor spotlight rings synced strictly to each Cause -> Effect beat. */
function ChaosFloorAlerts({ progressRef }: RestaurantWorldProps) {
  const ringRefs = useRef<Array<Mesh | null>>([]);
  const matRefs = useRef<Array<MeshBasicMaterial | null>>([]);

  const hotspots: ReadonlyArray<{
    pos: [number, number];
    baseRadius: number;
    from: number;
    to: number;
  }> = [
    { pos: [2.8, 1.7], baseRadius: 0.82, from: 0.0, to: 0.11 },
    { pos: [3.15, -4.2], baseRadius: 0.9, from: 0.09, to: 0.195 },
    { pos: [-5.08, 3.8], baseRadius: 0.95, from: 0.18, to: 0.27 },
  ];

  useFrame((state) => {
    const p = progressRef.current ?? 0;
    const t = state.clock.elapsedTime;

    for (let i = 0; i < hotspots.length; i++) {
      const m = ringRefs.current[i];
      const mat = matRefs.current[i];
      if (!m || !mat) continue;

      const env = windowEnvelope(p, hotspots[i].from, hotspots[i].to, 0.018);
      if (env <= 0.02) {
        m.visible = false;
        continue;
      }

      const cycle = (t * 1.1 + i * 0.33) % 1;
      m.visible = true;
      m.scale.setScalar(0.75 + cycle * 0.95);
      mat.opacity = (1 - cycle) * 0.72 * env;
    }
  });

  return (
    <group>
      {hotspots.map((h, idx) => (
        <mesh
          key={idx}
          ref={(el) => {
            ringRefs.current[idx] = el;
          }}
          position={[h.pos[0], FLOOR_Y + 0.02, h.pos[1]]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <ringGeometry args={[h.baseRadius * 0.82, h.baseRadius, 32]} />
          <meshBasicMaterial
            ref={(el) => {
              matRefs.current[idx] = el;
            }}
            color="#ff5a36"
            side={DoubleSide}
            transparent
            opacity={0}
            depthWrite={false}
          />
        </mesh>
      ))}
    </group>
  );
}

/** Walnut + cream QR Table Tent angled toward Hero Guest 1's raised phone with laser & scan beam. */
function QRTableTent({
  x,
  z,
  rotationY = 0.42,
  progressRef,
}: {
  x: number;
  z: number;
  rotationY?: number;
  progressRef: RefObject<number>;
}) {
  const glowMatRef = useRef<MeshStandardMaterial>(null);
  const scanBeamMatRef = useRef<MeshBasicMaterial>(null);
  const scanBeamRef = useRef<Mesh>(null);
  const laserRef = useRef<Mesh>(null);
  const laserMatRef = useRef<MeshBasicMaterial>(null);
  const bracketsRef = useRef<Group>(null);

  useFrame((state) => {
    const p = progressRef.current ?? 0;
    const t = state.clock.elapsedTime;
    const env = windowEnvelope(p, 0.27, 0.44, 0.018);
    const scanEnv = windowEnvelope(p, 0.276, 0.358, 0.015);
    const lockFlash = windowEnvelope(p, 0.335, 0.362, 0.008);
    const pulse = 0.82 + Math.sin(t * 4.2) * 0.18;

    if (glowMatRef.current) {
      glowMatRef.current.emissiveIntensity = env * (1.05 + lockFlash * 1.1) * pulse;
    }

    if (scanBeamRef.current && scanBeamMatRef.current) {
      scanBeamRef.current.visible = scanEnv > 0.02;
      scanBeamMatRef.current.opacity =
        scanEnv * (0.28 + Math.sin(t * 7.0) * 0.08 + lockFlash * 0.2);
    }

    if (laserRef.current && laserMatRef.current) {
      laserRef.current.visible = scanEnv > 0.02;
      laserRef.current.position.y = 0.09 + Math.sin(t * 5.2) * 0.044;
      laserMatRef.current.opacity = scanEnv * 0.95;
    }

    if (bracketsRef.current) {
      bracketsRef.current.visible = scanEnv > 0.02;
      const s = 1 + (1 - scanEnv) * 0.18 - lockFlash * 0.06;
      bracketsRef.current.scale.setScalar(s);
    }
  });

  return (
    <group position={[x, TABLE_TOP_Y, z]} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.012, 0]} castShadow>
        <boxGeometry args={[0.145, 0.024, 0.062]} />
        <meshStandardMaterial color="#1f3428" roughness={0.45} />
      </mesh>
      <mesh position={[0, 0.092, 0]} castShadow>
        <boxGeometry args={[0.132, 0.148, 0.012]} />
        <meshStandardMaterial
          ref={glowMatRef}
          color="#f3eee3"
          emissive="#72c782"
          emissiveIntensity={0}
          roughness={0.38}
        />
      </mesh>

      {[-1, 1].map((side) => (
        <group
          key={side}
          position={[0, 0.092, side * 0.0072]}
          rotation={[0, side < 0 ? Math.PI : 0, 0]}
        >
          <mesh position={[-0.025, 0.025, 0]}>
            <planeGeometry args={[0.03, 0.03]} />
            <meshBasicMaterial color="#1d2b22" />
          </mesh>
          <mesh position={[0.025, 0.025, 0]}>
            <planeGeometry args={[0.03, 0.03]} />
            <meshBasicMaterial color="#1d2b22" />
          </mesh>
          <mesh position={[-0.025, -0.025, 0]}>
            <planeGeometry args={[0.03, 0.03]} />
            <meshBasicMaterial color="#1d2b22" />
          </mesh>
          <mesh position={[0.019, -0.019, 0]}>
            <planeGeometry args={[0.02, 0.02]} />
            <meshBasicMaterial color="#2f6a40" />
          </mesh>
          <mesh position={[0, 0, 0]}>
            <planeGeometry args={[0.018, 0.018]} />
            <meshBasicMaterial color="#1d2b22" />
          </mesh>
        </group>
      ))}

      <group ref={bracketsRef} position={[0, 0.092, 0.01]} visible={false}>
        {[
          [-0.052, 0.052],
          [0.052, 0.052],
          [-0.052, -0.052],
          [0.052, -0.052],
        ].map(([bx, by], idx) => (
          <group key={idx} position={[bx, by, 0]}>
            <mesh position={[bx > 0 ? -0.01 : 0.01, 0, 0]}>
              <planeGeometry args={[0.024, 0.005]} />
              <meshBasicMaterial color="#9ef5ad" />
            </mesh>
            <mesh position={[0, by > 0 ? -0.01 : 0.01, 0]}>
              <planeGeometry args={[0.005, 0.024]} />
              <meshBasicMaterial color="#9ef5ad" />
            </mesh>
          </group>
        ))}
      </group>

      <mesh ref={laserRef} position={[0, 0.092, 0.012]} visible={false}>
        <planeGeometry args={[0.118, 0.009]} />
        <meshBasicMaterial
          ref={laserMatRef}
          color="#a8ffba"
          transparent
          opacity={0}
          depthWrite={false}
        />
      </mesh>

      <mesh
        ref={scanBeamRef}
        position={[0, 0.12, 0.09]}
        rotation={[1.24, 0, 0]}
        visible={false}
      >
        <coneGeometry args={[0.055, 0.18, 16, 1, true]} />
        <meshBasicMaterial
          ref={scanBeamMatRef}
          color="#7be091"
          transparent
          opacity={0}
          side={DoubleSide}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

/** 6 stalled ceramic dish stacks with rising steam under red lamps (clears at 0.27). */
function PassBacklogPlates({ progressRef }: RestaurantWorldProps) {
  const stackRefs = useRef<Array<Group | null>>([]);
  const steamARefs = useRef<Array<Mesh | null>>([]);
  const steamBRefs = useRef<Array<Mesh | null>>([]);
  const steamAMats = useRef<Array<MeshBasicMaterial | null>>([]);
  const steamBMats = useRef<Array<MeshBasicMaterial | null>>([]);

  const slots: Array<{ x: number; clearAt: number; foodColor: string }> = [
    { x: 1.88, clearAt: 0.268, foodColor: "#b4693c" },
    { x: 2.28, clearAt: 0.276, foodColor: "#c28044" },
    { x: 2.68, clearAt: 0.284, foodColor: "#9c563a" },
    { x: 3.56, clearAt: 0.292, foodColor: "#b4693c" },
    { x: 3.92, clearAt: 0.3, foodColor: "#5c7849" },
    { x: 4.26, clearAt: 0.308, foodColor: "#c4753d" },
  ];

  useFrame((state) => {
    const p = progressRef.current ?? 0;
    const t = state.clock.elapsedTime;

    for (let i = 0; i < slots.length; i++) {
      const g = stackRefs.current[i];
      const exit = 1 - smoothStep((p - slots[i].clearAt) / 0.022);
      if (g) {
        g.visible = exit > 0.02;
        g.scale.setScalar(Math.max(0.01, exit));
      }

      const animatePuff = (
        puff: Mesh | null,
        mat: MeshBasicMaterial | null,
        phaseShift: number
      ) => {
        if (!puff || !mat) return;
        puff.visible = exit > 0.05;
        if (exit > 0.05) {
          const cycle = (t * 0.9 + i * 0.17 + phaseShift) % 1;
          puff.position.y = 0.12 + cycle * 0.62;
          puff.position.x = Math.sin(t * 2.5 + i + phaseShift * 5) * 0.04;
          puff.scale.setScalar(0.65 + cycle * 1.2);
          mat.opacity = Math.sin(cycle * Math.PI) * 0.32 * exit;
        }
      };

      animatePuff(steamARefs.current[i], steamAMats.current[i], 0);
      animatePuff(steamBRefs.current[i], steamBMats.current[i], 0.5);
    }
  });

  return (
    <group>
      {slots.map((slot, idx) => (
        <group
          key={slot.x}
          ref={(el) => {
            stackRefs.current[idx] = el;
          }}
          position={[slot.x, 1.055, -4.84]}
        >
          <mesh castShadow receiveShadow>
            <cylinderGeometry args={[0.145, 0.115, 0.026, 16]} />
            <meshStandardMaterial color="#f0ebe1" roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.024, 0]}>
            <cylinderGeometry args={[0.095, 0.105, 0.022, 12]} />
            <meshStandardMaterial color={slot.foodColor} roughness={0.78} />
          </mesh>
          <mesh position={[0.01, 0.056, -0.008]} castShadow receiveShadow>
            <cylinderGeometry args={[0.135, 0.108, 0.024, 16]} />
            <meshStandardMaterial color="#f5f0e7" roughness={0.34} />
          </mesh>
          <mesh position={[0.01, 0.08, -0.008]}>
            <cylinderGeometry args={[0.082, 0.092, 0.02, 12]} />
            <meshStandardMaterial
              color={slot.foodColor}
              emissive="#ff5c2b"
              emissiveIntensity={0.42}
              roughness={0.72}
            />
          </mesh>
          <mesh
            ref={(el) => {
              steamARefs.current[idx] = el;
            }}
            position={[0, 0.22, 0]}
          >
            <sphereGeometry args={[0.085, 8, 8]} />
            <meshBasicMaterial
              ref={(el) => {
                steamAMats.current[idx] = el;
              }}
              color="#ffe0d1"
              transparent
              opacity={0.26}
              depthWrite={false}
            />
          </mesh>
          <mesh
            ref={(el) => {
              steamBRefs.current[idx] = el;
            }}
            position={[0, 0.38, 0]}
          >
            <sphereGeometry args={[0.085, 8, 8]} />
            <meshBasicMaterial
              ref={(el) => {
                steamBMats.current[idx] = el;
              }}
              color="#f2e6df"
              transparent
              opacity={0.22}
              depthWrite={false}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** Kitchen pass KOT bell (animated shake + 3 acoustic ring waves) + live KDS ticket display. */
function KitchenKOTBellAndScreen({ progressRef }: RestaurantWorldProps) {
  const bellGroupRef = useRef<Group>(null);
  const ringARef = useRef<Mesh>(null);
  const ringBRef = useRef<Mesh>(null);
  const ringCRef = useRef<Mesh>(null);
  const ringAMatRef = useRef<MeshBasicMaterial>(null);
  const ringBMatRef = useRef<MeshBasicMaterial>(null);
  const ringCMatRef = useRef<MeshBasicMaterial>(null);
  const screenMatRef = useRef<MeshStandardMaterial>(null);
  const bellMatRef = useRef<MeshStandardMaterial>(null);
  const kotCardARef = useRef<Group>(null);
  const kotCardBRef = useRef<Group>(null);

  useFrame((state) => {
    const p = progressRef.current ?? 0;
    const chaosEnv = 1 - smoothStep((p - 0.258) / 0.022);
    const activeKds = windowEnvelope(p, 0.37, 0.74, 0.025);
    const ringEnv = windowEnvelope(p, 0.438, 0.592, 0.02);
    const readyEnv = windowEnvelope(p, 0.585, 0.67, 0.022);
    const t = state.clock.elapsedTime;

    if (screenMatRef.current) {
      if (chaosEnv > 0.2) {
        screenMatRef.current.emissive.set("#d43b1c");
        screenMatRef.current.emissiveIntensity = (0.45 + Math.sin(t * 10) * 0.32) * chaosEnv;
      } else {
        screenMatRef.current.emissive.set(readyEnv > 0.25 ? "#a3e67a" : "#3b7549");
        screenMatRef.current.emissiveIntensity = 0.22 + activeKds * 0.8 + ringEnv * 0.45;
      }
    }

    if (kotCardARef.current) {
      const s = smoothStep((p - 0.436) / 0.022) * (1 - smoothStep((p - 0.695) / 0.03));
      kotCardARef.current.visible = s > 0.02;
      kotCardARef.current.scale.setScalar(Math.max(0.01, s));
    }
    if (kotCardBRef.current) {
      const s = smoothStep((p - 0.452) / 0.022) * (1 - smoothStep((p - 0.695) / 0.03));
      kotCardBRef.current.visible = s > 0.02;
      kotCardBRef.current.scale.setScalar(Math.max(0.01, s));
    }

    if (bellMatRef.current) {
      bellMatRef.current.emissiveIntensity =
        chaosEnv * 0.55 + ringEnv * 1.25 + readyEnv * 0.7;
    }

    if (bellGroupRef.current) {
      const chaosBell = chaosEnv > 0.2 && Math.sin(t * 4.5) > 0.65 ? 0.14 : 0;
      const shake =
        ringEnv > 0.2 || readyEnv > 0.2 || chaosBell > 0
          ? Math.sin(t * 46) * Math.max(chaosBell, 0.09 * Math.max(ringEnv, readyEnv))
          : 0;
      bellGroupRef.current.rotation.z = shake;
    }

    const pulseActive = Math.max(ringEnv, readyEnv * 0.85, chaosEnv * 0.6);
    const updateRing = (
      mesh: Mesh | null,
      mat: MeshBasicMaterial | null,
      phaseOffset: number
    ) => {
      if (!mesh || !mat) return;
      if (pulseActive < 0.02) {
        mesh.visible = false;
        return;
      }
      mesh.visible = true;
      const cycle = (t * (chaosEnv > 0.2 ? 1.8 : 1.25) + phaseOffset) % 1;
      mesh.scale.setScalar(0.5 + cycle * 2.9);
      mat.opacity = (1 - cycle) * pulseActive * 0.92;
      mat.color.set(
        chaosEnv > 0.2 ? "#ff6842" : readyEnv > 0.25 ? "#c9f29a" : "#96ee9d"
      );
    };

    updateRing(ringARef.current, ringAMatRef.current, 0);
    updateRing(ringBRef.current, ringBMatRef.current, 0.33);
    updateRing(ringCRef.current, ringCMatRef.current, 0.66);
  });

  return (
    <group>
      <group position={[2.75, 1.56, -4.84]}>
        <mesh>
          <boxGeometry args={[0.88, 0.42, 0.045]} />
          <meshStandardMaterial color="#151f18" roughness={0.35} metalness={0.3} />
        </mesh>
        <mesh position={[0, 0, 0.025]}>
          <planeGeometry args={[0.8, 0.35]} />
          <meshStandardMaterial
            ref={screenMatRef}
            color="#15241a"
            emissive="#d43b1c"
            emissiveIntensity={0.45}
            roughness={0.25}
          />
        </mesh>

        <group ref={kotCardARef} position={[-0.19, 0, 0.032]} visible={false}>
          <mesh>
            <planeGeometry args={[0.34, 0.28]} />
            <meshBasicMaterial color="#f6f2e8" />
          </mesh>
          <mesh position={[0, 0.1, 0.002]}>
            <planeGeometry args={[0.34, 0.08]} />
            <meshBasicMaterial color="#2f7d47" />
          </mesh>
          <Text position={[0, 0.1, 0.005]} fontSize={0.038} color="#ffffff" anchorX="center" anchorY="middle">
            KOT #104 · QR
          </Text>
          <Text position={[0, 0.015, 0.005]} fontSize={0.032} color="#1e2920" anchorX="center" anchorY="middle">
            TABLE C
          </Text>
          <Text position={[0, -0.055, 0.005]} fontSize={0.026} color="#475449" anchorX="center" anchorY="middle">
            2x NAAN · 1x TIKKA
          </Text>
        </group>

        <group ref={kotCardBRef} position={[0.19, 0, 0.032]} visible={false}>
          <mesh>
            <planeGeometry args={[0.34, 0.28]} />
            <meshBasicMaterial color="#f6f2e8" />
          </mesh>
          <mesh position={[0, 0.1, 0.002]}>
            <planeGeometry args={[0.34, 0.08]} />
            <meshBasicMaterial color="#2f7d47" />
          </mesh>
          <Text position={[0, 0.1, 0.005]} fontSize={0.038} color="#ffffff" anchorX="center" anchorY="middle">
            KOT #105 · TAB
          </Text>
          <Text position={[0, 0.015, 0.005]} fontSize={0.032} color="#1e2920" anchorX="center" anchorY="middle">
            TABLE B
          </Text>
          <Text position={[0, -0.055, 0.005]} fontSize={0.026} color="#475449" anchorX="center" anchorY="middle">
            1x DAL · 2x ROTI
          </Text>
        </group>
      </group>

      <group ref={bellGroupRef} position={[3.38, 1.07, -4.77]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.1, 0.115, 0.025, 18]} />
          <meshStandardMaterial color="#2c241b" roughness={0.5} metalness={0.5} />
        </mesh>
        <mesh position={[0, 0.045, 0]} castShadow>
          <sphereGeometry args={[0.092, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial
            ref={bellMatRef}
            color="#dfba68"
            emissive="#ffd670"
            emissiveIntensity={0}
            roughness={0.22}
            metalness={0.85}
          />
        </mesh>
        <mesh position={[0, 0.15, 0]}>
          <cylinderGeometry args={[0.016, 0.016, 0.032, 8]} />
          <meshStandardMaterial color="#2a241d" roughness={0.4} />
        </mesh>
      </group>

      <mesh ref={ringARef} position={[3.38, 1.32, -4.64]} visible={false}>
        <ringGeometry args={[0.18, 0.23, 32]} />
        <meshBasicMaterial ref={ringAMatRef} color="#96ee9d" side={DoubleSide} transparent opacity={0} depthWrite={false} />
      </mesh>
      <mesh ref={ringBRef} position={[3.38, 1.32, -4.64]} visible={false}>
        <ringGeometry args={[0.18, 0.23, 32]} />
        <meshBasicMaterial ref={ringBMatRef} color="#96ee9d" side={DoubleSide} transparent opacity={0} depthWrite={false} />
      </mesh>
      <mesh ref={ringCRef} position={[3.38, 1.32, -4.64]} visible={false}>
        <ringGeometry args={[0.18, 0.23, 32]} />
        <meshBasicMaterial ref={ringCMatRef} color="#96ee9d" side={DoubleSide} transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  );
}

/** Dual curved arcs sending orders straight from QR Table (ft-c) & Waiter Tablet (ft-b) to Pass. */
function DualOrderArcs({ progressRef }: RestaurantWorldProps) {
  const qrTubeMat = useRef<MeshBasicMaterial>(null);
  const tabTubeMat = useRef<MeshBasicMaterial>(null);
  const qrBead = useRef<Mesh>(null);
  const tabBead = useRef<Mesh>(null);
  const qrBeadMat = useRef<MeshBasicMaterial>(null);
  const tabBeadMat = useRef<MeshBasicMaterial>(null);

  const { qrCurve, qrGeom, tabCurve, tabGeom } = useMemo(() => {
    const c1 = new QuadraticBezierCurve3(
      new Vector3(2.8, 1.25, 1.7),
      new Vector3(3.0, 2.95, -1.45),
      new Vector3(2.9, 1.56, -4.78)
    );
    const c2 = new QuadraticBezierCurve3(
      new Vector3(0.84, 1.2, 1.5),
      new Vector3(1.65, 3.15, -1.55),
      new Vector3(2.55, 1.56, -4.78)
    );
    return {
      qrCurve: c1,
      qrGeom: new TubeGeometry(c1, 40, 0.022, 6, false),
      tabCurve: c2,
      tabGeom: new TubeGeometry(c2, 40, 0.022, 6, false),
    };
  }, []);

  const scratch = useMemo(() => new Vector3(), []);

  useEffect(() => {
    return () => {
      qrGeom.dispose();
      tabGeom.dispose();
    };
  }, [qrGeom, tabGeom]);

  useFrame((state) => {
    const p = progressRef.current ?? 0;
    const qrEnv = windowEnvelope(p, 0.348, 0.495, 0.022);
    const tabEnv = windowEnvelope(p, 0.375, 0.495, 0.022);
    const tBase = state.clock.elapsedTime * 0.72;

    if (qrTubeMat.current) qrTubeMat.current.opacity = qrEnv * 0.68;
    if (qrBeadMat.current) qrBeadMat.current.opacity = qrEnv * 0.96;
    if (qrBead.current) {
      qrBead.current.visible = qrEnv > 0.015;
      if (qrEnv > 0.015) {
        qrCurve.getPoint(tBase % 1, scratch);
        qrBead.current.position.copy(scratch);
      }
    }

    if (tabTubeMat.current) tabTubeMat.current.opacity = tabEnv * 0.68;
    if (tabBeadMat.current) tabBeadMat.current.opacity = tabEnv * 0.96;
    if (tabBead.current) {
      tabBead.current.visible = tabEnv > 0.015;
      if (tabEnv > 0.015) {
        tabCurve.getPoint((tBase + 0.35) % 1, scratch);
        tabBead.current.position.copy(scratch);
      }
    }
  });

  return (
    <group>
      <mesh geometry={qrGeom}>
        <meshBasicMaterial ref={qrTubeMat} color="#76c786" transparent opacity={0} depthWrite={false} />
      </mesh>
      <mesh ref={qrBead} visible={false}>
        <sphereGeometry args={[0.08, 12, 12]} />
        <meshBasicMaterial ref={qrBeadMat} color="#d4f7c1" transparent opacity={0} depthWrite={false} />
      </mesh>

      <mesh geometry={tabGeom}>
        <meshBasicMaterial ref={tabTubeMat} color="#9ad68a" transparent opacity={0} depthWrite={false} />
      </mesh>
      <mesh ref={tabBead} visible={false}>
        <sphereGeometry args={[0.08, 12, 12]} />
        <meshBasicMaterial ref={tabBeadMat} color="#e2f9d2" transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  );
}

/** Dedicated Front-Door Reception & Billing Desk with itemized thermal bill, Card NFC & double-sided UPI QR. */
function FrontDoorReceptionDesk({ progressRef }: RestaurantWorldProps) {
  const billGroupRef = useRef<Group>(null);
  const paidStampFrontRef = useRef<Group>(null);
  const paidStampBackRef = useRef<Group>(null);
  const upiGlowMatRef = useRef<MeshStandardMaterial>(null);
  const upiScanBeamRef = useRef<Mesh>(null);
  const upiScanBeamMatRef = useRef<MeshBasicMaterial>(null);
  const cardGlowMatRef = useRef<MeshStandardMaterial>(null);
  const cardWaveRef = useRef<Mesh>(null);
  const cardWaveMatRef = useRef<MeshBasicMaterial>(null);
  const posScreenMatRef = useRef<MeshStandardMaterial>(null);
  const hostScreenMatRef = useRef<MeshStandardMaterial>(null);

  useFrame((state) => {
    const p = progressRef.current ?? 0;
    const problemEnv = 1 - smoothStep((p - 0.258) / 0.022);
    const t = state.clock.elapsedTime;
    const breath = 0.9 + Math.sin(t * 2.2) * 0.1;

    if (hostScreenMatRef.current) {
      if (problemEnv > 0.2) {
        hostScreenMatRef.current.emissive.set("#f24926");
        hostScreenMatRef.current.emissiveIntensity = (0.85 + Math.sin(t * 10) * 0.4) * problemEnv;
      } else {
        hostScreenMatRef.current.emissive.set("#72b87e");
        hostScreenMatRef.current.emissiveIntensity = 1.25 * breath;
      }
    }

    if (posScreenMatRef.current) {
      if (problemEnv > 0.2) {
        posScreenMatRef.current.emissive.set("#e64b26");
        posScreenMatRef.current.emissiveIntensity = (0.7 + Math.sin(t * 9) * 0.35) * problemEnv;
      } else {
        const billingActive = smoothStep((p - 0.83) / 0.03);
        posScreenMatRef.current.emissive.set("#64bd7c");
        posScreenMatRef.current.emissiveIntensity = (0.35 + billingActive * 1.15) * breath;
      }
    }

    if (billGroupRef.current) {
      const printT = smoothStep((p - 0.852) / 0.024);
      billGroupRef.current.visible = printT > 0.02;
      billGroupRef.current.scale.set(1, Math.max(0.05, printT), 1);
      billGroupRef.current.position.set(0, 0.098 + printT * 0.095, 0.024);
    }

    const isPaid = p >= 0.932;
    if (paidStampFrontRef.current) paidStampFrontRef.current.visible = isPaid;
    if (paidStampBackRef.current) paidStampBackRef.current.visible = isPaid;

    const cardActive = windowEnvelope(p, 0.893, 0.916, 0.006);
    if (cardGlowMatRef.current) {
      cardGlowMatRef.current.emissiveIntensity = 0.18 + cardActive * 1.45;
    }
    if (cardWaveRef.current && cardWaveMatRef.current) {
      cardWaveRef.current.visible = cardActive > 0.02;
      if (cardActive > 0.02) {
        const cycle = (t * 2.2) % 1;
        cardWaveRef.current.scale.setScalar(0.6 + cycle * 2.0);
        cardWaveMatRef.current.opacity = (1 - cycle) * cardActive * 0.88;
      }
    }

    const upiActive = windowEnvelope(p, 0.913, 0.946, 0.006);
    if (upiGlowMatRef.current) {
      upiGlowMatRef.current.emissiveIntensity = 0.22 + upiActive * 1.45;
    }
    if (upiScanBeamRef.current && upiScanBeamMatRef.current) {
      upiScanBeamRef.current.visible = upiActive > 0.02;
      upiScanBeamMatRef.current.opacity =
        upiActive * (0.3 + Math.sin(t * 7.0) * 0.1);
    }
  });

  return (
    <group>
      <mesh position={HOST_SCREEN_ANCHOR} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.22, 0.19]} />
        <meshStandardMaterial
          ref={hostScreenMatRef}
          color="#1c2f24"
          emissive="#f24926"
          emissiveIntensity={0.95}
          roughness={0.25}
        />
      </mesh>

      <group position={[-4.79, FLOOR_Y, 3.33]}>
        <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.78, 0.9, 0.44]} />
          <meshStandardMaterial color="#5c3e2b" roughness={0.62} metalness={0.05} />
        </mesh>
        <mesh position={[0, 0.46, 0.224]} castShadow>
          <boxGeometry args={[0.72, 0.72, 0.014]} />
          <meshStandardMaterial color="#1d3224" roughness={0.55} />
        </mesh>
        <mesh position={[0, 0.85, 0.232]}>
          <boxGeometry args={[0.72, 0.018, 0.01]} />
          <meshStandardMaterial color="#c9a55e" roughness={0.35} metalness={0.75} />
        </mesh>
        <Text
          position={[0, 0.62, 0.236]}
          fontSize={0.068}
          letterSpacing={0.14}
          color="#e4dcc8"
          anchorX="center"
          anchorY="middle"
        >
          RECEPTION
        </Text>
        <Text
          position={[0, 0.51, 0.236]}
          fontSize={0.036}
          letterSpacing={0.12}
          color="#96c993"
          anchorX="center"
          anchorY="middle"
        >
          BOMBAY DESK
        </Text>
        <mesh position={[0, 0.03, 0]}>
          <boxGeometry args={[0.76, 0.06, 0.42]} />
          <meshStandardMaterial color="#1f2220" roughness={0.55} metalness={0.35} />
        </mesh>
        <mesh position={[0, 0.92, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.84, 0.04, 0.5]} />
          <meshStandardMaterial color="#3c2a1e" roughness={0.42} metalness={0.08} />
        </mesh>
      </group>

      <group position={[-4.8, RECEPTION_COUNTER_Y, 3.34]}>
        {/* POS Terminal on the far left (-X) */}
        <group position={[-0.32, 0, -0.1]} rotation={[0, 0.35, 0]}>
          <mesh position={[0, 0.07, 0]} castShadow>
            <boxGeometry args={[0.05, 0.14, 0.05]} />
            <meshStandardMaterial color="#1a211c" roughness={0.45} metalness={0.3} />
          </mesh>
          <mesh position={[0, 0.16, 0.01]} rotation={[-0.22, 0, 0]} castShadow>
            <boxGeometry args={[0.24, 0.16, 0.022]} />
            <meshStandardMaterial color="#18201b" roughness={0.38} metalness={0.3} />
          </mesh>
          <mesh position={[0, 0.16, -0.004]} rotation={[0.22, Math.PI, 0]}>
            <planeGeometry args={[0.21, 0.13]} />
            <meshStandardMaterial
              ref={posScreenMatRef}
              color="#1c3024"
              emissive="#e64b26"
              emissiveIntensity={0.75}
              roughness={0.22}
            />
          </mesh>
        </group>

        {/* Thermal Printer + Double-Sided Itemized Bombay Desk Tax Invoice */}
        <group position={[-0.16, 0, -0.04]} rotation={[0, 1.18, 0]}>
          <mesh position={[0, 0.05, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.17, 0.1, 0.19]} />
            <meshStandardMaterial color="#1f2420" roughness={0.45} metalness={0.2} />
          </mesh>
          <mesh position={[0, 0.101, 0.024]}>
            <boxGeometry args={[0.135, 0.008, 0.02]} />
            <meshStandardMaterial color="#0d110e" roughness={0.8} />
          </mesh>

          <group ref={billGroupRef} position={[0, 0.14, 0.024]} rotation={[0.18, 0, 0]} visible={false}>
            <mesh castShadow>
              <boxGeometry args={[0.128, 0.21, 0.005]} />
              <meshStandardMaterial color="#fbf7ef" roughness={0.9} />
            </mesh>
            {[-1, 1].map((side) => (
              <group
                key={side}
                position={[0, 0, side * 0.0034]}
                rotation={[0, side < 0 ? Math.PI : 0, 0]}
              >
                <mesh position={[0, 0.084, 0]}>
                  <planeGeometry args={[0.114, 0.024]} />
                  <meshBasicMaterial color="#1d3826" />
                </mesh>
                <Text
                  position={[0, 0.084, 0.0008]}
                  fontSize={0.012}
                  letterSpacing={0.08}
                  color="#f2f7ec"
                  anchorX="center"
                  anchorY="middle"
                >
                  BOMBAY DESK
                </Text>
                <Text
                  position={[0, 0.062, 0.0008]}
                  fontSize={0.009}
                  color="#4a524b"
                  anchorX="center"
                  anchorY="middle"
                >
                  BILL #1042 · TABLE C
                </Text>
                <mesh position={[0, 0.049, 0]}>
                  <planeGeometry args={[0.108, 0.002]} />
                  <meshBasicMaterial color="#9e998f" />
                </mesh>
                <Text
                  position={[-0.052, 0.036, 0.0008]}
                  fontSize={0.0085}
                  color="#262925"
                  anchorX="left"
                  anchorY="middle"
                >
                  2x Garlic Naan
                </Text>
                <Text
                  position={[0.052, 0.036, 0.0008]}
                  fontSize={0.0085}
                  color="#262925"
                  anchorX="right"
                  anchorY="middle"
                >
                  ₹220
                </Text>
                <Text
                  position={[-0.052, 0.021, 0.0008]}
                  fontSize={0.0085}
                  color="#262925"
                  anchorX="left"
                  anchorY="middle"
                >
                  1x Paneer Tikka
                </Text>
                <Text
                  position={[0.052, 0.021, 0.0008]}
                  fontSize={0.0085}
                  color="#262925"
                  anchorX="right"
                  anchorY="middle"
                >
                  ₹580
                </Text>
                <Text
                  position={[-0.052, 0.006, 0.0008]}
                  fontSize={0.0085}
                  color="#262925"
                  anchorX="left"
                  anchorY="middle"
                >
                  1x Dal Makhani
                </Text>
                <Text
                  position={[0.052, 0.006, 0.0008]}
                  fontSize={0.0085}
                  color="#262925"
                  anchorX="right"
                  anchorY="middle"
                >
                  ₹350
                </Text>
                <mesh position={[0, -0.008, 0]}>
                  <planeGeometry args={[0.108, 0.0025]} />
                  <meshBasicMaterial color="#3c423d" />
                </mesh>
                <Text
                  position={[-0.052, -0.024, 0.0008]}
                  fontSize={0.011}
                  color="#14261a"
                  anchorX="left"
                  anchorY="middle"
                >
                  TOTAL
                </Text>
                <Text
                  position={[0.052, -0.024, 0.0008]}
                  fontSize={0.011}
                  color="#14261a"
                  anchorX="right"
                  anchorY="middle"
                >
                  ₹1,150
                </Text>
                {[-0.036, -0.024, -0.01, 0.004, 0.016, 0.03, 0.04].map((bx, i) => (
                  <mesh key={i} position={[bx, -0.072, 0]}>
                    <planeGeometry args={[i % 2 === 0 ? 0.004 : 0.0022, 0.024]} />
                    <meshBasicMaterial color="#2c2e2b" />
                  </mesh>
                ))}
                <group
                  ref={side > 0 ? paidStampFrontRef : paidStampBackRef}
                  position={[0, -0.048, 0.0012]}
                  rotation={[0, 0, -0.08]}
                  visible={false}
                >
                  <mesh>
                    <planeGeometry args={[0.076, 0.022]} />
                    <meshBasicMaterial color="#276e3b" />
                  </mesh>
                  <Text
                    position={[0, 0, 0.0006]}
                    fontSize={0.012}
                    letterSpacing={0.1}
                    color="#e6fae0"
                    anchorX="center"
                    anchorY="middle"
                  >
                    PAID ✓
                  </Text>
                </group>
              </group>
            ))}
          </group>
        </group>

        {/* Card Swipe / Contactless Tap Terminal in the open center lane */}
        <group position={[0.08, 0, 0.1]}>
          <mesh position={[0, 0.024, 0]} rotation={[0.2, 0.12, 0]} castShadow>
            <boxGeometry args={[0.095, 0.036, 0.14]} />
            <meshStandardMaterial color="#242925" roughness={0.4} metalness={0.25} />
          </mesh>
          <mesh position={[0, 0.044, 0.008]} rotation={[-Math.PI / 2 + 0.2, 0, 0.12]}>
            <planeGeometry args={[0.074, 0.078]} />
            <meshStandardMaterial
              ref={cardGlowMatRef}
              color="#2a3e33"
              emissive="#6cb8e6"
              emissiveIntensity={0.18}
              roughness={0.25}
            />
          </mesh>
          <mesh
            ref={cardWaveRef}
            position={[0, 0.075, 0.02]}
            rotation={[-Math.PI / 2, 0, 0]}
            visible={false}
          >
            <ringGeometry args={[0.045, 0.06, 24]} />
            <meshBasicMaterial
              ref={cardWaveMatRef}
              color="#78d2ff"
              side={DoubleSide}
              transparent
              opacity={0}
              depthWrite={false}
            />
          </mesh>
        </group>

        {/* Double-Sided UPI QR Standee on the front-right edge (+X) */}
        <group position={[0.28, 0, 0.08]} rotation={[0, 0.92, 0]}>
          <mesh position={[0, 0.012, 0]} castShadow>
            <boxGeometry args={[0.135, 0.024, 0.058]} />
            <meshStandardMaterial color="#203527" roughness={0.42} />
          </mesh>
          <mesh position={[0, 0.094, 0]} castShadow>
            <boxGeometry args={[0.122, 0.156, 0.012]} />
            <meshStandardMaterial
              ref={upiGlowMatRef}
              color="#f6f2e9"
              emissive="#72c782"
              emissiveIntensity={0.22}
              roughness={0.38}
            />
          </mesh>
          {[-1, 1].map((side) => (
            <group
              key={side}
              position={[0, 0.094, side * 0.0074]}
              rotation={[0, side < 0 ? Math.PI : 0, 0]}
            >
              <mesh position={[0, 0.056, 0]}>
                <planeGeometry args={[0.104, 0.022]} />
                <meshBasicMaterial color="#1f4d2e" />
              </mesh>
              <Text
                position={[0, 0.056, 0.0008]}
                fontSize={0.014}
                letterSpacing={0.12}
                color="#e4fae0"
                anchorX="center"
                anchorY="middle"
              >
                UPI PAY
              </Text>
              <mesh position={[-0.022, 0.014, 0]}>
                <planeGeometry args={[0.028, 0.028]} />
                <meshBasicMaterial color="#1d2b22" />
              </mesh>
              <mesh position={[0.022, 0.014, 0]}>
                <planeGeometry args={[0.028, 0.028]} />
                <meshBasicMaterial color="#1d2b22" />
              </mesh>
              <mesh position={[-0.022, -0.028, 0]}>
                <planeGeometry args={[0.028, 0.028]} />
                <meshBasicMaterial color="#1d2b22" />
              </mesh>
              <mesh position={[0.018, -0.024, 0]}>
                <planeGeometry args={[0.024, 0.024]} />
                <meshBasicMaterial color="#3c8a50" />
              </mesh>
              <mesh position={[0, -0.006, 0]}>
                <planeGeometry args={[0.016, 0.016]} />
                <meshBasicMaterial color="#1d2b22" />
              </mesh>
            </group>
          ))}

          <mesh
            ref={upiScanBeamRef}
            position={[0, 0.145, 0.13]}
            rotation={[1.18, 0, 0]}
            visible={false}
          >
            <coneGeometry args={[0.068, 0.25, 16, 1, true]} />
            <meshBasicMaterial
              ref={upiScanBeamMatRef}
              color="#7be091"
              transparent
              opacity={0}
              side={DoubleSide}
              depthWrite={false}
            />
          </mesh>
        </group>
      </group>
    </group>
  );
}

/** Tabletop dining settings whose food plates fade in deterministically on delivery. */
function TableSetting({
  x,
  z,
  progressRef,
  foodFrom,
  pair = false,
}: {
  x: number;
  z: number;
  progressRef: RefObject<number>;
  foodFrom: number;
  pair?: boolean;
}) {
  const platesRef = useRef<Group>(null);

  useFrame(() => {
    if (!platesRef.current) return;
    const p = progressRef.current ?? 0;
    const t = Math.max(0, Math.min(1, (p - foodFrom) / 0.028));
    const eased = t * t * (3 - 2 * t);
    platesRef.current.visible = eased > 0.01;
    platesRef.current.scale.setScalar(Math.max(0.01, eased));
  });

  return (
    <group position={[x, TABLE_TOP_Y, z]}>
      <mesh position={[0, 0.025, 0]} castShadow>
        <cylinderGeometry args={[0.032, 0.036, 0.05, 10]} />
        <meshStandardMaterial color="#3c4c3f" roughness={0.4} metalness={0.5} />
      </mesh>
      <mesh position={[0, 0.06, 0]}>
        <cylinderGeometry args={[0.014, 0.016, 0.03, 8]} />
        <meshStandardMaterial
          color="#ffe2b0"
          emissive="#ffae57"
          emissiveIntensity={1.1}
          roughness={0.3}
        />
      </mesh>

      <mesh position={[-0.14, 0.045, 0.16]}>
        <cylinderGeometry args={[0.024, 0.02, 0.09, 10]} />
        <meshStandardMaterial color="#dce8e2" roughness={0.12} transparent opacity={0.68} />
      </mesh>
      {pair && (
        <mesh position={[0.14, 0.045, -0.16]}>
          <cylinderGeometry args={[0.024, 0.02, 0.09, 10]} />
          <meshStandardMaterial color="#dce8e2" roughness={0.12} transparent opacity={0.68} />
        </mesh>
      )}

      <group ref={platesRef} visible={foodFrom <= 0}>
        <mesh position={[0, 0.012, 0.2]} castShadow receiveShadow>
          <cylinderGeometry args={[0.105, 0.085, 0.02, 16]} />
          <meshStandardMaterial color="#f2ede4" roughness={0.32} />
        </mesh>
        <mesh position={[0, 0.03, 0.2]}>
          <cylinderGeometry args={[0.062, 0.068, 0.018, 12]} />
          <meshStandardMaterial color="#b4693c" roughness={0.78} />
        </mesh>
        {pair && (
          <>
            <mesh position={[0, 0.012, -0.2]} castShadow receiveShadow>
              <cylinderGeometry args={[0.105, 0.085, 0.02, 16]} />
              <meshStandardMaterial color="#f2ede4" roughness={0.32} />
            </mesh>
            <mesh position={[0, 0.03, -0.2]}>
              <cylinderGeometry args={[0.062, 0.068, 0.018, 12]} />
              <meshStandardMaterial color="#587545" roughness={0.8} />
            </mesh>
          </>
        )}
      </group>
    </group>
  );
}

/** Subtle floor sync ribbon showing Reception Desk -> newly available table ft-d. */
function HostSyncFloorPath({ progressRef }: RestaurantWorldProps) {
  const matRef = useRef<MeshBasicMaterial>(null);
  const ringRef = useRef<MeshBasicMaterial>(null);

  const geom = useMemo(() => {
    const y = FLOOR_Y + 0.018;
    const curve = new CatmullRomCurve3(
      [
        new Vector3(-5.0, y, 3.05),
        new Vector3(-4.0, y, CORRIDOR_LANES.southPromenadeZ),
        new Vector3(5.6, y, CORRIDOR_LANES.southPromenadeZ),
        new Vector3(5.6, y, 1.7),
      ],
      false,
      "centripetal",
      0.25
    );
    return new TubeGeometry(curve, 36, 0.025, 6, false);
  }, []);

  useEffect(() => {
    return () => {
      geom.dispose();
    };
  }, [geom]);

  useFrame((state) => {
    const p = progressRef.current ?? 0;
    const env = windowEnvelope(p, 0.27, 0.41, 0.026);
    const pulse = 0.86 + Math.sin(state.clock.elapsedTime * 2.2) * 0.14;
    if (matRef.current) matRef.current.opacity = env * 0.62 * pulse;
    if (ringRef.current) ringRef.current.opacity = env * 0.82 * pulse;
  });

  return (
    <group>
      <mesh geometry={geom}>
        <meshBasicMaterial ref={matRef} color="#76b880" transparent opacity={0} depthWrite={false} />
      </mesh>
      <mesh position={[5.6, FLOOR_Y + 0.02, 1.7]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.16, 0.25, 24]} />
        <meshBasicMaterial
          ref={ringRef}
          color="#b8dfa4"
          side={DoubleSide}
          transparent
          opacity={0}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

export default function RestaurantWorld({ progressRef }: RestaurantWorldProps) {
  const { scene } = useGLTF("/models/environments/restaurant.glb");
  const [debugMode, setDebugMode] = useState(false);

  const chefTimeScaleRef = useRef(1);
  const heatLampMaterialsRef = useRef<MeshStandardMaterial[]>([]);

  useEffect(() => {
    setDebugMode(new URLSearchParams(window.location.search).has("debug"));
  }, []);

  useEffect(() => {
    const heatMats: MeshStandardMaterial[] = [];

    scene.traverse((obj) => {
      if (!(obj instanceof Mesh)) return;

      const lowerName = obj.name.toLowerCase();
      const isFloor = lowerName.includes("floor");
      const isWalls = lowerName.includes("walls");
      const isGlass = lowerName.includes("glazing") || lowerName.includes("glass");
      const isHeatLamp = lowerName.includes("heat lamps (emissive red)");

      obj.receiveShadow = !isGlass;
      obj.castShadow = !isGlass && !isFloor;

      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (!(m instanceof MeshStandardMaterial)) continue;
        if (isFloor || isWalls) m.envMapIntensity = 0.25;
        if (isHeatLamp) heatMats.push(m);
      }
    });

    heatLampMaterialsRef.current = heatMats;
  }, [scene]);

  useFrame((state) => {
    const p = progressRef.current ?? 0;

    const chaosWave = 1 - smoothStep((p - 0.245) / 0.03);
    const cookWave = windowEnvelope(p, 0.44, 0.6, 0.03);
    chefTimeScaleRef.current = 0.8 + chaosWave * 1.85 + cookWave * 0.72;

    const strobe = 1 + Math.sin(state.clock.elapsedTime * 10.0) * 0.25 * chaosWave;
    const emissive = (1.25 + chaosWave * 3.6 + cookWave * 0.75) * strobe;
    for (const mat of heatLampMaterialsRef.current) {
      mat.emissiveIntensity = emissive;
    }
  });

  // --- Full End-to-End Choreography (0.00 Chaos -> 1.00 Happy Owner & Bombay Desk Finale) ---

  // Dedicated Reception Cashier standing right behind the front-door counter across from Hero Guest 1!
  const receptionCashierBeats = useMemo<ActorBeat[]>(
    () => [
      { from: 0.0, to: 0.09, mode: "idle", path: [KEY_ANCHORS.receptionCashierSpot], facing: 0.32, torsoPitch: 0.18, headYaw: 0.24 },
      { from: 0.09, to: 0.18, mode: "idle", facing: -0.32, torsoPitch: 0.22, headYaw: -0.26 },
      { from: 0.18, to: 0.27, mode: "idle", facing: 0.44, torsoPitch: 0.24, headYaw: 0.28 },
      { from: 0.27, to: 0.85, mode: "idle", path: [KEY_ANCHORS.receptionCashierSpot], facing: 0.06, headYaw: 0.05 },
      // Faces Hero Guest 1 directly across the counter, reaching out to process Bill #1042 & receive Cash/Card/UPI
      {
        from: 0.85,
        to: 0.948,
        mode: "idle",
        path: [KEY_ANCHORS.receptionCashierSpot],
        facing: 0.0,
        torsoPitch: 0.06,
        headYaw: 0.04,
        propOverride: "hands_out",
        showProp: true,
      },
      {
        from: 0.948,
        to: 1.0,
        mode: "idle",
        path: [KEY_ANCHORS.receptionCashierSpot],
        facing: 0.18,
        showProp: false,
      },
    ],
    []
  );

  const seatedB1Beats = useMemo<ActorBeat[]>(
    () => [
      { from: 0.0, to: 0.09, mode: "seated_hold", path: [[0, FLOOR_Y, 1.13]], facing: 0, headYaw: 0.3 },
      { from: 0.09, to: 0.118, mode: "stand", facing: 0.3 },
      { from: 0.118, to: 0.255, mode: "idle", facing: 1.05, torsoPitch: 0.12, headYaw: 0.32 },
      { from: 0.255, to: 0.285, mode: "sit", facing: 0 },
      { from: 0.285, to: 1.0, mode: "seated_hold", facing: 0, headYaw: 0.06 },
    ],
    []
  );

  const seatedB2Beats = useMemo<ActorBeat[]>(
    () => [
      { from: 0.0, to: 0.13, mode: "seated_hold", path: [[0, FLOOR_Y, 2.27]], facing: Math.PI, headYaw: -0.35 },
      { from: 0.13, to: 0.27, mode: "seated_hold", facing: Math.PI, headYaw: 0.35 },
      { from: 0.27, to: 1.0, mode: "seated_hold", facing: Math.PI, headYaw: -0.06 },
    ],
    []
  );

  const seatedC4Beats = useMemo<ActorBeat[]>(
    () => [
      { from: 0.0, to: 0.085, mode: "seated_hold", path: [[1.8, FLOOR_Y, -1.14]], facing: 0, headYaw: -0.25 },
      { from: 0.085, to: 0.112, mode: "stand", facing: 0.4 },
      { from: 0.112, to: 0.255, mode: "idle", facing: 1.15, torsoPitch: 0.14, headYaw: 0.3 },
      { from: 0.255, to: 0.285, mode: "sit", facing: 0 },
      { from: 0.285, to: 1.0, mode: "seated_hold", facing: 0, headYaw: -0.06 },
    ],
    []
  );

  // Hero Guest 1: waits -> QR scan -> served hot -> walks to Front Reception -> pays Cash/Card/UPI -> exits door
  const heroGuest1Beats = useMemo<ActorBeat[]>(
    () => [
      { from: 0.0, to: 0.09, mode: "seated_hold", path: [[2.8, FLOOR_Y, 2.27]], facing: Math.PI, headYaw: 0.4, showProp: false },
      { from: 0.09, to: 0.18, mode: "seated_hold", facing: Math.PI, headYaw: -0.4, showProp: false },
      { from: 0.18, to: 0.272, mode: "seated_hold", facing: Math.PI, headYaw: 0.36, showProp: false },
      { from: 0.272, to: 0.44, mode: "seated_hold", facing: Math.PI, headYaw: 0.02, propOverride: "phone", showProp: true },
      { from: 0.44, to: 0.74, mode: "seated_hold", facing: Math.PI, headYaw: 0.05, showProp: false },
      { from: 0.74, to: 0.772, mode: "stand", facing: Math.PI, showProp: false },
      {
        from: 0.772,
        to: 0.85,
        mode: "walk",
        showProp: false,
        path: [
          [2.8, FLOOR_Y, 2.27],
          [2.8, FLOOR_Y, CORRIDOR_LANES.southPromenadeZ],
          [-3.85, FLOOR_Y, CORRIDOR_LANES.southPromenadeZ],
          [-4.22, FLOOR_Y, 3.92],
          KEY_ANCHORS.receptionGuestSpot,
        ],
      },
      { from: 0.85, to: 0.874, mode: "idle", facing: Math.PI, headYaw: 0.05, showProp: false },
      { from: 0.874, to: 0.894, mode: "idle", facing: Math.PI, propOverride: "cash", showProp: true },
      { from: 0.894, to: 0.914, mode: "idle", facing: Math.PI - 0.06, propOverride: "card", showProp: true },
      { from: 0.914, to: 0.948, mode: "idle", facing: Math.PI - 0.18, propOverride: "phone", showProp: true },
      {
        from: 0.948,
        to: 0.99,
        mode: "walk",
        showProp: false,
        path: [
          KEY_ANCHORS.receptionGuestSpot,
          KEY_ANCHORS.entranceThreshold,
          KEY_ANCHORS.entranceOutside,
        ],
      },
    ],
    []
  );

  const heroGuest2Beats = useMemo<ActorBeat[]>(
    () => [
      { from: 0.0, to: 0.12, mode: "seated_hold", path: [[2.8, FLOOR_Y, 1.13]], facing: 0, headYaw: -0.38 },
      { from: 0.12, to: 0.27, mode: "seated_hold", facing: 0, headYaw: 0.38 },
      { from: 0.27, to: 1.0, mode: "seated_hold", facing: 0, headYaw: -0.04 },
    ],
    []
  );

  const serverBeats = useMemo<ActorBeat[]>(
    () => [
      {
        from: 0.0,
        to: 0.025,
        mode: "idle",
        path: [[2.02, FLOOR_Y, 2.24]],
        facing: 1.15,
        torsoPitch: 0.14,
        propOverride: "slip",
        showProp: true,
      },
      {
        from: 0.025,
        to: 0.094,
        mode: "walk",
        propOverride: "slip",
        showProp: true,
        path: [
          [2.02, FLOOR_Y, 2.24],
          [2.02, FLOOR_Y, CORRIDOR_LANES.southPromenadeZ],
          [CORRIDOR_LANES.runnerHighwayX, FLOOR_Y, CORRIDOR_LANES.southPromenadeZ],
          [CORRIDOR_LANES.runnerHighwayX, FLOOR_Y, -3.2],
          [2.85, FLOOR_Y, -3.55],
        ],
      },
      {
        from: 0.094,
        to: 0.145,
        mode: "idle",
        facing: Math.PI,
        torsoPitch: 0.18,
        propOverride: "slip",
        showProp: true,
      },
      {
        from: 0.145,
        to: 0.205,
        mode: "walk",
        propOverride: "slip",
        showProp: true,
        path: [
          [2.85, FLOOR_Y, -3.55],
          [CORRIDOR_LANES.aisleCenterMidX, FLOOR_Y, CORRIDOR_LANES.northBarZ],
          [-4.2, FLOOR_Y, CORRIDOR_LANES.northBarZ],
          [-4.2, FLOOR_Y, 2.55],
        ],
      },
      {
        from: 0.205,
        to: 0.27,
        mode: "idle",
        facing: -1.35,
        torsoPitch: 0.18,
        propOverride: "slip",
        showProp: true,
      },
      {
        from: 0.27,
        to: 0.345,
        mode: "walk",
        propOverride: "pad",
        showProp: false,
        path: [
          [-4.2, FLOOR_Y, 2.55],
          [-4.2, FLOOR_Y, CORRIDOR_LANES.southPromenadeZ],
          [CORRIDOR_LANES.aisleCenterX, FLOOR_Y, CORRIDOR_LANES.southPromenadeZ],
          [CORRIDOR_LANES.aisleCenterX, FLOOR_Y, 1.28],
          [1.08, FLOOR_Y, 1.28],
        ],
      },
      {
        from: 0.345,
        to: 0.445,
        mode: "idle",
        facing: -0.85,
        torsoPitch: 0.06,
        propOverride: "pad",
        showProp: true,
      },
      {
        from: 0.445,
        to: 0.5,
        mode: "walk",
        propOverride: "pad",
        showProp: false,
        path: [
          [1.08, FLOOR_Y, 1.28],
          [1.4, FLOOR_Y, 0.55],
        ],
      },
      { from: 0.5, to: 1.0, mode: "idle", facing: 0.65, propOverride: "pad", showProp: true },
    ],
    []
  );

  const runnerBeats = useMemo<ActorBeat[]>(
    () => [
      {
        from: 0.0,
        to: 0.052,
        mode: "walk_carry",
        showProp: true,
        path: [
          KEY_ANCHORS.passPickupSpot,
          [CORRIDOR_LANES.runnerHighwayX, FLOOR_Y, -3.15],
          [CORRIDOR_LANES.runnerHighwayX, FLOOR_Y, CORRIDOR_LANES.southPromenadeZ],
          [2.8, FLOOR_Y, CORRIDOR_LANES.southPromenadeZ],
        ],
      },
      { from: 0.052, to: 0.072, mode: "idle", facing: Math.PI, headYaw: 0.42, showProp: true },
      {
        from: 0.072,
        to: 0.132,
        mode: "walk_carry",
        showProp: true,
        path: [
          [2.8, FLOOR_Y, CORRIDOR_LANES.southPromenadeZ],
          [CORRIDOR_LANES.runnerHighwayX, FLOOR_Y, CORRIDOR_LANES.southPromenadeZ],
          [CORRIDOR_LANES.runnerHighwayX, FLOOR_Y, -3.15],
          [3.65, FLOOR_Y, -3.52],
        ],
      },
      {
        from: 0.132,
        to: 0.195,
        mode: "walk_carry",
        showProp: true,
        path: [
          [3.65, FLOOR_Y, -3.52],
          [CORRIDOR_LANES.runnerHighwayX, FLOOR_Y, CORRIDOR_LANES.northBarZ],
          [2.0, FLOOR_Y, CORRIDOR_LANES.northBarZ],
        ],
      },
      {
        from: 0.195,
        to: 0.268,
        mode: "walk_carry",
        showProp: true,
        path: [
          [2.0, FLOOR_Y, CORRIDOR_LANES.northBarZ],
          [CORRIDOR_LANES.runnerHighwayX, FLOOR_Y, CORRIDOR_LANES.northBarZ],
          KEY_ANCHORS.passPickupSpot,
        ],
      },
      { from: 0.268, to: 0.59, mode: "idle", facing: Math.PI, showProp: false },
      { from: 0.59, to: 0.618, mode: "pickup", facing: Math.PI, showProp: true },
      {
        from: 0.618,
        to: 0.675,
        mode: "walk_carry",
        showProp: true,
        path: [
          KEY_ANCHORS.passPickupSpot,
          [CORRIDOR_LANES.runnerHighwayX, FLOOR_Y, -3.15],
          [CORRIDOR_LANES.runnerHighwayX, FLOOR_Y, 1.7],
        ],
      },
      {
        from: 0.675,
        to: 0.702,
        mode: "pickup",
        facing: -Math.PI * 0.5,
        showProp: true,
        reverseAction: true,
      },
      {
        from: 0.702,
        to: 0.755,
        mode: "walk",
        showProp: false,
        path: [
          [CORRIDOR_LANES.runnerHighwayX, FLOOR_Y, 1.7],
          [CORRIDOR_LANES.runnerHighwayX, FLOOR_Y, -3.15],
          [2.85, FLOOR_Y, -3.52],
        ],
      },
      { from: 0.755, to: 1.0, mode: "idle", facing: 0.3, showProp: false },
    ],
    []
  );

  const floorSupportBeats = useMemo<ActorBeat[]>(
    () => [
      {
        from: 0.0,
        to: 0.09,
        mode: "walk",
        propOverride: "slip",
        showProp: true,
        path: [
          KEY_ANCHORS.serviceStationSpot,
          [CORRIDOR_LANES.runnerHighwayX, FLOOR_Y, CORRIDOR_LANES.northBarZ],
          [1.6, FLOOR_Y, CORRIDOR_LANES.northBarZ],
        ],
      },
      {
        from: 0.09,
        to: 0.18,
        mode: "walk",
        propOverride: "slip",
        showProp: true,
        path: [
          [1.6, FLOOR_Y, CORRIDOR_LANES.northBarZ],
          [CORRIDOR_LANES.westAvenueX, FLOOR_Y, CORRIDOR_LANES.northBarZ],
          [CORRIDOR_LANES.westAvenueX, FLOOR_Y, 2.66],
          [-4.35, FLOOR_Y, 2.66],
        ],
      },
      {
        from: 0.18,
        to: 0.27,
        mode: "idle",
        facing: -0.75,
        torsoPitch: 0.18,
        propOverride: "slip",
        showProp: true,
      },
      {
        from: 0.27,
        to: 0.38,
        mode: "walk",
        showProp: false,
        path: [
          [-4.35, FLOOR_Y, 2.66],
          [CORRIDOR_LANES.westAvenueX, FLOOR_Y, CORRIDOR_LANES.northBarZ],
          [CORRIDOR_LANES.runnerHighwayX, FLOOR_Y, CORRIDOR_LANES.northBarZ],
          KEY_ANCHORS.serviceStationSpot,
        ],
      },
      { from: 0.38, to: 1.0, mode: "idle", facing: -0.35, showProp: false },
    ],
    []
  );

  const lateGuest1Beats = useMemo<ActorBeat[]>(
    () => [
      {
        from: 0.0,
        to: 0.07,
        mode: "walk",
        path: [
          [-5.5, FLOOR_Y, 5.8],
          KEY_ANCHORS.entranceThreshold,
          [-5.52, FLOOR_Y, 4.18],
        ],
      },
      { from: 0.07, to: 0.27, mode: "idle", facing: Math.PI, headYaw: 0.28 },
      {
        from: 0.27,
        to: 0.35,
        mode: "walk",
        path: [
          [-5.52, FLOOR_Y, 4.18],
          [-4.2, FLOOR_Y, CORRIDOR_LANES.southPromenadeZ],
          [5.6, FLOOR_Y, CORRIDOR_LANES.southPromenadeZ],
          [5.6, FLOOR_Y, 2.27],
        ],
      },
      { from: 0.35, to: 0.38, mode: "sit", facing: Math.PI },
      { from: 0.38, to: 1.0, mode: "seated_hold", facing: Math.PI },
    ],
    []
  );

  const lateGuest2Beats = useMemo<ActorBeat[]>(
    () => [
      {
        from: 0.02,
        to: 0.095,
        mode: "walk",
        path: [
          [-5.5, FLOOR_Y, 6.2],
          KEY_ANCHORS.entranceThreshold,
          [-4.82, FLOOR_Y, 4.35],
        ],
      },
      { from: 0.095, to: 0.272, mode: "idle", facing: Math.PI - 0.25, headYaw: -0.28 },
      {
        from: 0.272,
        to: 0.37,
        mode: "walk",
        path: [
          [-4.82, FLOOR_Y, 4.35],
          [-4.1, FLOOR_Y, CORRIDOR_LANES.southPromenadeZ],
          [CORRIDOR_LANES.eastPerimeterX, FLOOR_Y, CORRIDOR_LANES.southPromenadeZ],
          [CORRIDOR_LANES.eastPerimeterX, FLOOR_Y, 0.55],
          [5.6, FLOOR_Y, 0.55],
          [5.6, FLOOR_Y, 1.13],
        ],
      },
      { from: 0.37, to: 0.4, mode: "sit", facing: 0 },
      { from: 0.4, to: 1.0, mode: "seated_hold", facing: 0 },
    ],
    []
  );

  const queueGuest3Beats = useMemo<ActorBeat[]>(
    () => [
      {
        from: 0.04,
        to: 0.125,
        mode: "walk",
        path: [
          [-5.5, FLOOR_Y, 6.3],
          KEY_ANCHORS.entranceThreshold,
          [-5.45, FLOOR_Y, 4.72],
        ],
      },
      {
        from: 0.125,
        to: 0.22,
        mode: "walk",
        path: [
          [-5.45, FLOOR_Y, 4.72],
          [-5.95, FLOOR_Y, 4.55],
          [-5.18, FLOOR_Y, 4.68],
          [-5.78, FLOOR_Y, 4.58],
        ],
      },
      { from: 0.22, to: 0.272, mode: "idle", facing: Math.PI + 0.15, headYaw: 0.28 },
      {
        from: 0.272,
        to: 0.36,
        mode: "walk",
        path: [
          [-5.78, FLOOR_Y, 4.58],
          [-4.2, FLOOR_Y, CORRIDOR_LANES.southPromenadeZ],
          [CORRIDOR_LANES.westAvenueX, FLOOR_Y, CORRIDOR_LANES.southPromenadeZ],
          [CORRIDOR_LANES.westAvenueX, FLOOR_Y, 1.03],
          [-6.2, FLOOR_Y, 1.03],
        ],
      },
      { from: 0.36, to: 0.39, mode: "sit", facing: Math.PI },
      { from: 0.39, to: 1.0, mode: "seated_hold", facing: Math.PI },
    ],
    []
  );

  const ownerBeats = useMemo<ActorBeat[]>(
    () => [
      {
        from: 0.946,
        to: 1.0,
        mode: "idle",
        path: [KEY_ANCHORS.ownerHeroSpot],
        facing: 1.48,
        headYaw: 0.04,
        propOverride: "owner_phone",
        showProp: true,
      },
    ],
    []
  );

  return (
    <>
      <primitive object={scene} />

      {debugMode && <GeometryDebugOverlay />}

      {/* Props & dynamic visualizers */}
      <FrontDoorReceptionDesk progressRef={progressRef} />
      <ChaosWastedWalkPath progressRef={progressRef} />
      <ChaosPaperStorm progressRef={progressRef} />
      <ChaosFloorAlerts progressRef={progressRef} />
      <HostSyncFloorPath progressRef={progressRef} />
      <PassBacklogPlates progressRef={progressRef} />
      <KitchenKOTBellAndScreen progressRef={progressRef} />
      <DualOrderArcs progressRef={progressRef} />
      <QRTableTent x={2.68} z={1.58} rotationY={0.42} progressRef={progressRef} />

      {/* Beat 1A Markers */}
      <DiegeticMarker
        position={[2.8, 2.02, 1.7]}
        label="WHY: PAPER SLIPS → WRONG TABLE"
        tone="problem"
        from={0.005}
        to={0.095}
        width={2.55}
        progressRef={progressRef}
      />
      <DiegeticMarker
        position={[3.85, 1.85, 0.25]}
        label="WASTED WALK TO PASS"
        tone="problem"
        from={0.02}
        to={0.092}
        width={1.92}
        progressRef={progressRef}
      />

      {/* Beat 1B Markers */}
      <DiegeticMarker
        position={[3.12, 2.38, -4.82]}
        label="WHY: NO SYNC → 6 COLD PLATES"
        tone="problem"
        from={0.094}
        to={0.186}
        width={2.48}
        progressRef={progressRef}
      />
      <DiegeticMarker
        position={[1.8, 2.1, -1.14]}
        label="DINERS STANDING · NO SERVICE"
        tone="problem"
        from={0.105}
        to={0.184}
        width={2.35}
        progressRef={progressRef}
      />

      {/* Beat 1C Marker */}
      <DiegeticMarker
        position={[-4.95, 2.34, 3.65]}
        label="WHY: MANUAL BILLS → STAFF JAMMED"
        tone="problem"
        from={0.184}
        to={0.268}
        width={2.65}
        progressRef={progressRef}
      />

      {/* Chapter 02 — Dual Ordering Markers */}
      <DiegeticMarker
        position={[2.76, 2.02, 1.66]}
        label="QR SCAN · MENU ORDER"
        tone="solution"
        from={0.28}
        to={0.356}
        width={1.82}
        progressRef={progressRef}
      />
      <DiegeticMarker
        position={[0.62, 2.02, 1.38]}
        label="WAITER TABLET ORDER"
        tone="solution"
        from={0.36}
        to={0.438}
        width={1.82}
        progressRef={progressRef}
      />

      {/* Chapter 03 — NEW KOT Ring */}
      <DiegeticMarker
        position={[3.05, 2.28, -4.75]}
        label="NEW KOT #104 · DING!"
        tone="solution"
        from={0.442}
        to={0.522}
        width={1.88}
        progressRef={progressRef}
      />
      <DiegeticMarker
        position={[3.05, 2.28, -4.75]}
        label="KOT #104 · COOKING"
        tone="solution"
        from={0.522}
        to={0.588}
        width={1.68}
        progressRef={progressRef}
      />

      {/* Chapter 04 — Ready & Served */}
      <DiegeticMarker
        position={[3.25, 2.24, -4.72]}
        label="KOT #104 · READY"
        tone="solution"
        from={0.592}
        to={0.665}
        width={1.52}
        progressRef={progressRef}
      />
      <DiegeticMarker
        position={[2.8, 1.98, 1.7]}
        label="SERVED HOT"
        tone="solution"
        from={0.682}
        to={0.738}
        width={1.25}
        progressRef={progressRef}
      />

      {/* Chapter 05 — Door-Side Reception Desk */}
      <DiegeticMarker
        position={[-5.0, 2.26, 3.45]}
        label="RECEPTION · BILLING"
        tone="solution"
        from={0.775}
        to={0.852}
        width={1.72}
        progressRef={progressRef}
      />

      {/* Tabletop settings & hot plates */}
      <TableSetting x={0} z={1.7} progressRef={progressRef} foodFrom={0.0} pair />
      <TableSetting x={1.8} z={-0.6} progressRef={progressRef} foodFrom={0.36} />
      <TableSetting x={2.8} z={1.7} progressRef={progressRef} foodFrom={0.68} pair />
      <TableSetting x={5.6} z={1.7} progressRef={progressRef} foodFrom={0.54} pair />
      <TableSetting x={-6.2} z={0.5} progressRef={progressRef} foodFrom={0.58} />

      {/* Preserved existing characters */}
      <CharacterController
        model="/models/characters/waiter.glb"
        name="WAITER"
        animation="idle"
        position={KEY_ANCHORS.waiterHeroSpot}
        rotation={[0, 1.32, 0]}
        showDebugLabel={debugMode}
      />

      <CharacterController
        model="/models/characters/chef.glb"
        name="CHEF"
        animation="chop"
        position={KEY_ANCHORS.chefStation}
        rotation={[0, Math.PI, 0]}
        timeScaleRef={chefTimeScaleRef}
        showDebugLabel={debugMode}
      />

      {/* Dedicated Reception Cashier behind the front-door counter accepting Bill & Cash/Card/UPI */}
      <StoryActor
        model="/models/characters/staff/worker-female.glb"
        name="Reception Cashier"
        progressRef={progressRef}
        beats={receptionCashierBeats}
        targetHeight={1.62}
        materialColors={RECEPTION_COLORS}
        hideHat
        idlePhase={0.3}
      />

      {/* Pre-seated dining guests */}
      <StoryActor
        model="/models/characters/customers/customer-male.glb"
        name="Guest B1"
        progressRef={progressRef}
        beats={seatedB1Beats}
        targetHeight={1.66}
        materialColors={{ Shirt: "#d4c3a3", Pants: "#343734", Skin: "#dfb28c", Face: FACE_TONE }}
        idlePhase={1.1}
      />
      <StoryActor
        model="/models/characters/customers/customer-female.glb"
        name="Guest B2"
        progressRef={progressRef}
        beats={seatedB2Beats}
        targetHeight={1.58}
        materialColors={{ Shirt: "#ad6b54", Pants: "#2d302f", Skin: "#c58e67", Face: FACE_TONE }}
        idlePhase={2.4}
      />
      <StoryActor
        model="/models/characters/customers/customer-male.glb"
        name="Guest C4"
        progressRef={progressRef}
        beats={seatedC4Beats}
        targetHeight={1.67}
        materialColors={{ Shirt: "#657d68", Pants: "#2c2f2d", Skin: "#b57d57", Face: FACE_TONE }}
        idlePhase={3.2}
      />

      {/* Hero Guest 1 & 2 */}
      <StoryActor
        model="/models/characters/customers/customer-male.glb"
        name="Hero Guest 1"
        progressRef={progressRef}
        beats={heroGuest1Beats}
        targetHeight={1.68}
        materialColors={{ Shirt: "#596d7b", Pants: "#292b2c", Skin: "#d8a67f", Face: FACE_TONE }}
        prop="phone"
        idlePhase={0.7}
      />
      <StoryActor
        model="/models/characters/customers/customer-female.glb"
        name="Hero Guest 2"
        progressRef={progressRef}
        beats={heroGuest2Beats}
        targetHeight={1.6}
        materialColors={{ Shirt: "#d5b8ab", Pants: "#353330", Skin: "#e1b894", Face: FACE_TONE }}
        idlePhase={1.9}
      />

      {/* Server, Food Runner & Floor Support */}
      <StoryActor
        model="/models/characters/staff/worker-female.glb"
        name="Server"
        progressRef={progressRef}
        beats={serverBeats}
        targetHeight={1.61}
        materialColors={STAFF_PRIMARY_COLORS}
        hideHat
        prop="slip"
        idlePhase={0.9}
      />
      <StoryActor
        model="/models/characters/staff/worker-male.glb"
        name="Food Runner"
        progressRef={progressRef}
        beats={runnerBeats}
        targetHeight={1.68}
        materialColors={STAFF_RUNNER_COLORS}
        prop="tray"
        idlePhase={2.1}
      />
      <StoryActor
        model="/models/characters/staff/worker-male.glb"
        name="Floor Support"
        progressRef={progressRef}
        beats={floorSupportBeats}
        targetHeight={1.66}
        materialColors={STAFF_FLOOR_COLORS}
        prop="slip"
        idlePhase={3.7}
      />

      {/* 3 Arriving Guests */}
      <StoryActor
        model="/models/characters/customers/customer-female.glb"
        name="Late Guest 1"
        progressRef={progressRef}
        beats={lateGuest1Beats}
        targetHeight={1.6}
        materialColors={{ Shirt: "#b89b6a", Pants: "#2d2f2d", Skin: "#c9936d", Face: FACE_TONE }}
        idlePhase={1.4}
      />
      <StoryActor
        model="/models/characters/customers/customer-male.glb"
        name="Late Guest 2"
        progressRef={progressRef}
        beats={lateGuest2Beats}
        targetHeight={1.68}
        materialColors={{ Shirt: "#434d49", Pants: "#232524", Skin: "#ab7450", Face: FACE_TONE }}
        idlePhase={2.8}
      />
      <StoryActor
        model="/models/characters/customers/customer-female.glb"
        name="Queue Guest 3"
        progressRef={progressRef}
        beats={queueGuest3Beats}
        visibleFrom={0.04}
        targetHeight={1.59}
        materialColors={{ Shirt: "#8c5c4a", Pants: "#2a2d2c", Skin: "#d29e78", Face: FACE_TONE }}
        idlePhase={0.5}
      />

      {/* Happy Restaurant Owner smiling & holding Bombay Desk mobile dashboard (Ch 07) */}
      <StoryActor
        model="/models/characters/customers/customer-male.glb"
        name="Restaurant Owner"
        progressRef={progressRef}
        beats={ownerBeats}
        visibleFrom={0.946}
        targetHeight={1.68}
        materialColors={{
          Shirt: "#1a3524",
          Pants: "#1d201e",
          Hair: "#2a1c14",
          Skin: "#d49f77",
          Face: FACE_TONE,
        }}
        happyFace
        prop="owner_phone"
        idlePhase={0.4}
      />
    </>
  );
}

useGLTF.preload("/models/environments/restaurant.glb");
useGLTF.preload("/models/characters/waiter.glb");
useGLTF.preload("/models/characters/chef.glb");
useGLTF.preload("/models/characters/customers/customer-male.glb");
useGLTF.preload("/models/characters/customers/customer-female.glb");
useGLTF.preload("/models/characters/staff/worker-male.glb");
useGLTF.preload("/models/characters/staff/worker-female.glb");