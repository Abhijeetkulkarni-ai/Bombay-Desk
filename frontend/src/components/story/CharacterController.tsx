"use client";

import { useEffect, useMemo, useRef, type RefObject } from "react";
import { Text, useAnimations, useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import { Box3, Mesh, type Group, Vector3 } from "three";

interface CharacterControllerProps {
  model: string;
  name: string;
  animation: string;
  position: [number, number, number];
  rotation?: [number, number, number];
  timeScale?: number;
  timeScaleRef?: RefObject<number>;
  showDebugLabel?: boolean;
}

export default function CharacterController({
  model,
  name,
  animation,
  position,
  rotation = [0, 0, 0],
  timeScale = 1,
  timeScaleRef,
  showDebugLabel = false,
}: CharacterControllerProps) {
  const group = useRef<Group>(null);
  const { scene, animations } = useGLTF(model);

  const clonedScene = useMemo(() => {
    const instance = clone(scene);
    instance.updateMatrixWorld(true);

    const bounds = new Box3().setFromObject(instance);
    if (Number.isFinite(bounds.min.y)) {
      instance.position.y = -bounds.min.y;
    }

    instance.traverse((child) => {
      if (child instanceof Mesh && child.name !== "col_body") {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });

    // Ensure tiny bounding-box zero-size meshes aren't accidentally mis-grounded.
    const size = bounds.getSize(new Vector3());
    if (size.y < 0.01) {
      instance.position.y = 0;
    }

    return instance;
  }, [scene]);

  const { actions, mixer } = useAnimations(animations, group);

  useEffect(() => {
    const action = actions[animation];

    if (!action) {
      console.warn(`[Story] Animation "${animation}" not found for ${name}.`);
      return;
    }

    action.reset().setEffectiveTimeScale(timeScale).fadeIn(0.3).play();

    return () => {
      action.fadeOut(0.2);
      mixer.stopAllAction();
    };
  }, [actions, animation, mixer, name, timeScale]);

  useFrame(() => {
    if (!timeScaleRef) return;
    const action = actions[animation];
    if (action) {
      action.setEffectiveTimeScale(timeScaleRef.current ?? timeScale);
    }
  });

  return (
    <group ref={group} position={position} rotation={rotation}>
      <primitive object={clonedScene} />
      {showDebugLabel && (
        <Text
          position={[0, 2.05, 0]}
          fontSize={0.18}
          color="#233b2d"
          anchorX="center"
          anchorY="middle"
          outlineWidth={0.014}
          outlineColor="#ffffff"
        >
          {name}
        </Text>
      )}
    </group>
  );
}