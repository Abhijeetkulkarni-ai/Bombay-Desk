"use client";

import { useMemo, useRef, type RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { PerspectiveCamera, Vector3 } from "three";
import { evaluateCameraFrame } from "./ScrollTimeline";

interface StoryCameraProps {
  progressRef: RefObject<number>;
}

export default function StoryCamera({ progressRef }: StoryCameraProps) {
  const { camera, size } = useThree();
  const initialized = useRef(false);

  const currentTarget = useMemo(() => new Vector3(0, 1, 0), []);
  const nextPosition = useMemo(() => new Vector3(), []);
  const nextTarget = useMemo(() => new Vector3(), []);
  const viewOffset = useMemo(() => new Vector3(), []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const progress = progressRef.current ?? 0;

    let desiredFov = evaluateCameraFrame(progress, nextPosition, nextTarget);

    // Responsive portrait framing so mobile screens keep dining room width in view.
    const aspect = size.width / Math.max(size.height, 1);
    if (aspect < 1) {
      const portraitFactor = Math.min(1, (1 - aspect) * 1.4);
      viewOffset.subVectors(nextPosition, nextTarget);
      viewOffset.multiplyScalar(1 + portraitFactor * 0.34);
      nextPosition.copy(nextTarget).add(viewOffset);
      nextPosition.y += portraitFactor * 0.9;
      desiredFov = Math.min(54, desiredFov + portraitFactor * 8);
    }

    // Controlled documentary tension in Ch 01, snapping dead-level when Bombay Desk activates at 0.27.
    const t = state.clock.elapsedTime;
    const chaosWeight = Math.max(0, Math.min(1, (0.27 - progress) / 0.032));

    const calmX = Math.sin(t * 0.35) * 0.032;
    const calmY = Math.cos(t * 0.28) * 0.024;

    const rushX =
      (Math.sin(t * 3.8) * 0.034 + Math.cos(t * 6.5) * 0.014) * chaosWeight;
    const rushY =
      (Math.cos(t * 4.2) * 0.024 + Math.sin(t * 7.1) * 0.01) * chaosWeight;
    const dutchRoll = Math.sin(t * 1.65) * 0.014 * chaosWeight;

    nextPosition.x += calmX + rushX;
    nextPosition.y += calmY + rushY;

    if (!initialized.current) {
      camera.position.copy(nextPosition);
      currentTarget.copy(nextTarget);
      if (camera instanceof PerspectiveCamera) {
        camera.fov = desiredFov;
        camera.updateProjectionMatrix();
      }
      camera.lookAt(currentTarget);
      if (dutchRoll !== 0) camera.rotateZ(dutchRoll);
      initialized.current = true;
      return;
    }

    const damping = 1 - Math.exp(-(7.2 + chaosWeight * 1.2) * dt);
    camera.position.lerp(nextPosition, damping);
    currentTarget.lerp(nextTarget, damping);

    if (camera instanceof PerspectiveCamera && Math.abs(camera.fov - desiredFov) > 0.02) {
      camera.fov += (desiredFov - camera.fov) * damping;
      camera.updateProjectionMatrix();
    }

    camera.lookAt(currentTarget);
    if (dutchRoll !== 0) camera.rotateZ(dutchRoll);
  });

  return null;
}