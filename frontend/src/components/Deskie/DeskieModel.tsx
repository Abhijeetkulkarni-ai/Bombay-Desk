"use client";

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { useAnimations, useGLTF } from "@react-three/drei";
import { SkeletonUtils } from "three-stdlib";

type DeskieModelProps = {
  clipName?: string;
  loop?: boolean;
  reducedMotion?: boolean;
  onFinished?: () => void;
};

const MODEL_PATH = "/models/deskie_character.glb";

export function DeskieModel({
  clipName,
  loop = false,
  reducedMotion = false,
  onFinished,
}: DeskieModelProps) {
  const groupRef = useRef<THREE.Group>(null);
  const { scene, animations } = useGLTF(MODEL_PATH);

  // Clone skinned hierarchy per instance so bone bindings stay intact
const clonedScene = useMemo(() => {
  const copy = SkeletonUtils.clone(scene);
  copy.traverse((obj) => {
    const n = obj.name.toLowerCase();
    if (
      n.includes("backdrop") ||
      n.includes("background") ||
      n.includes("floor") ||
      n.includes("stage") ||
      n.includes("backdrop_plane")
    ) {
      obj.visible = false;
    }
  });
  return copy;
}, [scene]);
  const { actions, names, mixer } = useAnimations(animations, groupRef);

  // Play baked Blender clip if present (e.g. Deskie_Beat_180_Clean)
  useEffect(() => {
    if (reducedMotion || animations.length === 0) return;

    const targetName = (clipName && actions[clipName] ? clipName : names[0]) ?? "";
    const action = targetName ? actions[targetName] : undefined;
    if (!action) return;

    action.reset();
    action.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, loop ? Infinity : 1);
    action.clampWhenFinished = !loop;
    action.fadeIn(0.25).play();

    const handleFinish = (e: { action: THREE.AnimationAction }) => {
      if (e.action === action) onFinished?.();
    };
    mixer.addEventListener("finished", handleFinish);

    return () => {
      mixer.removeEventListener("finished", handleFinish);
      action.fadeOut(0.2);
    };
  }, [actions, animations.length, clipName, loop, mixer, names, onFinished, reducedMotion]);

  // Subtle runtime idle/entrance polish (no arm/hand overrides so A-pose/bind stays clean)
  useFrame((state, delta) => {
    const root = groupRef.current;
    if (!root || reducedMotion) return;

    const t = state.clock.elapsedTime;
    const dt = Math.min(delta, 0.05);

    if (animations.length === 0) {
      // Fallback breathing & gentle turn when the GLB has no baked clips
      root.position.y = THREE.MathUtils.lerp(root.position.y, Math.sin(t * 2.0) * 0.015, dt * 6);
      root.rotation.y = THREE.MathUtils.lerp(root.rotation.y, Math.sin(t * 0.7) * 0.08, dt * 4);
    }
  });

  return (
    <group ref={groupRef} dispose={null}>
      <primitive object={clonedScene} />
    </group>
  );
}

useGLTF.preload(MODEL_PATH);