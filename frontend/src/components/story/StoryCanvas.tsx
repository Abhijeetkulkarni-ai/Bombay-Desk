"use client";

import { Suspense, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Lightformer, PerformanceMonitor } from "@react-three/drei";
import * as THREE from "three";
import RestaurantWorld from "./RestaurantWorld";
import StoryCamera from "./StoryCamera";
import { createLightingState, evaluateLightingState } from "./ScrollTimeline";
import { CAMERA_KEYFRAMES } from "./story.config";

interface StoryCanvasProps {
  progressRef: RefObject<number>;
}

function DynamicLightingRig({ progressRef }: StoryCanvasProps) {
  const ambientRef = useRef<THREE.AmbientLight>(null);
  const keyRef = useRef<THREE.DirectionalLight>(null);
  const fillRef = useRef<THREE.DirectionalLight>(null);
  const heatLampRef = useRef<THREE.PointLight>(null);
  const receptionAlertLightRef = useRef<THREE.PointLight>(null);
  const diningBounceRef = useRef<THREE.PointLight>(null);
  const fogRef = useRef<THREE.Fog>(null);
  const bgRef = useRef<THREE.Color>(null);

  const lightingState = useMemo(() => createLightingState(), []);
  const shadowSize = useMemo<[number, number]>(() => {
    if (typeof window === "undefined") return [1024, 1024];
    const coarse = window.matchMedia?.("(pointer: coarse)").matches;
    return coarse ? [1024, 1024] : [2048, 2048];
  }, []);

  useFrame((state) => {
    const p = progressRef.current ?? 0;
    const t = state.clock.elapsedTime;
    const chaosWeight = Math.max(0, Math.min(1, (0.27 - p) / 0.032));

    evaluateLightingState(p, lightingState);

    if (ambientRef.current) {
      ambientRef.current.intensity = lightingState.ambientIntensity;
      ambientRef.current.color.copy(lightingState.ambientColor);
    }
    if (keyRef.current) {
      keyRef.current.intensity = lightingState.keyIntensity;
      keyRef.current.color.copy(lightingState.keyColor);
    }
    if (fillRef.current) {
      fillRef.current.intensity = lightingState.fillIntensity;
      fillRef.current.color.copy(lightingState.fillColor);
    }
    if (heatLampRef.current) {
      const flicker =
        1 +
        (Math.sin(t * 10.5) * 0.2 + Math.cos(t * 17.5) * 0.1) * chaosWeight;
      heatLampRef.current.intensity = lightingState.heatLampIntensity * flicker;
      heatLampRef.current.color.set(chaosWeight > 0.2 ? "#ff4628" : "#ff7e4d");
    }
    if (receptionAlertLightRef.current) {
      // Intensifies right when Beat 1C spotlights the front reception bottleneck (0.18..0.27)
      const beat3Focus = Math.max(0, Math.min(1, (p - 0.16) / 0.04));
      const pulse = 0.68 + Math.sin(t * 8.0) * 0.32;
      receptionAlertLightRef.current.intensity = chaosWeight * (1.2 + beat3Focus * 2.4) * pulse;
    }
    if (diningBounceRef.current) {
      diningBounceRef.current.intensity = 1.55 - chaosWeight * 0.65;
    }
    if (fogRef.current) {
      fogRef.current.color.copy(lightingState.fogColor);
    }
    if (bgRef.current) {
      bgRef.current.copy(lightingState.fogColor);
    }
  });

  return (
    <>
      <color ref={bgRef} attach="background" args={["#121315"]} />
      <fog ref={fogRef} attach="fog" args={["#121315", 24, 56]} />

      <ambientLight ref={ambientRef} intensity={0.16} color="#bcc8d2" />

      <directionalLight
        ref={keyRef}
        position={[7.5, 11.5, 6.5]}
        intensity={2.15}
        color="#ffb07d"
        castShadow
        shadow-mapSize={shadowSize}
        shadow-camera-left={-9.5}
        shadow-camera-right={9.5}
        shadow-camera-top={7.5}
        shadow-camera-bottom={-7.5}
        shadow-camera-near={1}
        shadow-camera-far={30}
        shadow-bias={-0.0003}
        shadow-normalBias={0.025}
        shadow-radius={3}
      />

      <directionalLight
        ref={fillRef}
        position={[-8, 6, -6]}
        intensity={0.54}
        color="#728ea8"
      />

      <pointLight
        ref={diningBounceRef}
        position={[0.8, 3.0, 0.8]}
        color="#ffdcb0"
        intensity={0.9}
        distance={14}
        decay={2}
      />

      <pointLight
        ref={heatLampRef}
        position={[3.15, 1.66, -4.58]}
        color="#ff4628"
        intensity={4.8}
        distance={6.8}
        decay={2}
      />

      <pointLight
        ref={receptionAlertLightRef}
        position={[-5.05, 2.25, 3.7]}
        color="#ff4d2e"
        intensity={1.2}
        distance={5.6}
        decay={2}
      />
    </>
  );
}

function DioramaPlinth() {
  return (
    <mesh position={[-0.1, -0.11, 0]} receiveShadow>
      <boxGeometry args={[15.55, 0.22, 10.75]} />
      <meshStandardMaterial color="#171b15" roughness={0.92} metalness={0.05} />
    </mesh>
  );
}

function LoadingFallback() {
  return (
    <mesh position={[0, 1, 0]}>
      <boxGeometry args={[0.8, 0.8, 0.8]} />
      <meshStandardMaterial color="#8fa57e" wireframe />
    </mesh>
  );
}

export default function StoryCanvas({ progressRef }: StoryCanvasProps) {
  const [dpr, setDpr] = useState(1.25);
  const [contextLost, setContextLost] = useState(false);
  const cleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      cleanupRef.current?.();
    };
  }, []);

  if (contextLost) {
    return (
      <div className="flex h-full items-center justify-center bg-[#1d221b] px-6 text-center text-sm text-white/70">
        3D graphics context paused. Reload the page to resume the restaurant story.
      </div>
    );
  }

  const opening = CAMERA_KEYFRAMES[0];

  return (
    <Canvas
      shadows="percentage"
      camera={{
        position: opening.position,
        fov: opening.fov,
        near: 0.1,
        far: 95,
      }}
      dpr={dpr}
      gl={{
        antialias: true,
        powerPreference: "high-performance",
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 0.98,
        outputColorSpace: THREE.SRGBColorSpace,
      }}
      onCreated={({ gl }) => {
        const canvas = gl.domElement;
        const onLost = (e: Event) => {
          e.preventDefault();
          setContextLost(true);
        };
        const onRestored = () => {
          setContextLost(false);
        };
        canvas.addEventListener("webglcontextlost", onLost);
        canvas.addEventListener("webglcontextrestored", onRestored);
        cleanupRef.current = () => {
          canvas.removeEventListener("webglcontextlost", onLost);
          canvas.removeEventListener("webglcontextrestored", onRestored);
        };
      }}
    >
      <PerformanceMonitor
        onIncline={() => setDpr(1.5)}
        onDecline={() => setDpr(1)}
        onFallback={() => setDpr(1)}
      />

      <Environment resolution={256} frames={1} environmentIntensity={0.44}>
        <Lightformer
          form="rect"
          intensity={1.1}
          color="#ffe6c2"
          position={[0, 7, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[14, 9, 1]}
        />
        <Lightformer
          form="rect"
          intensity={0.78}
          color="#cdded2"
          position={[0, 2.5, 10]}
          rotation={[0, Math.PI, 0]}
          scale={[15, 4, 1]}
        />
        <Lightformer
          form="rect"
          intensity={0.7}
          color="#ff9f6d"
          position={[3.5, 2.0, -7]}
          rotation={[0, 0, 0]}
          scale={[6, 2.5, 1]}
        />
      </Environment>

      <DynamicLightingRig progressRef={progressRef} />

      <Suspense fallback={<LoadingFallback />}>
        <DioramaPlinth />
        <RestaurantWorld progressRef={progressRef} />
      </Suspense>

      <StoryCamera progressRef={progressRef} />
    </Canvas>
  );
}