"use client";

import { Suspense, useEffect, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { Environment, Lightformer, OrbitControls } from "@react-three/drei";
import { DeskieModel } from "./DeskieModel";

export function DeskieStage({ clipName }: { clipName?: string }) {
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  return (
    <div
      className="relative h-[460px] w-full overflow-hidden rounded-3xl border border-[#d6b37a]/20 bg-[#081510]"
      style={{
        backgroundImage: [
          "radial-gradient(circle at 72% 24%, rgba(255, 214, 153, 0.24) 0%, rgba(255, 214, 153, 0.0) 36%)",
          "radial-gradient(circle at 86% 42%, rgba(201, 226, 101, 0.12) 0%, rgba(7, 59, 45, 0.0) 42%)",
          "linear-gradient(180deg, rgba(8, 21, 16, 0.25) 0%, rgba(15, 26, 20, 0.55) 68%, rgba(42, 24, 12, 0.92) 86%, rgba(18, 11, 7, 0.98) 100%)",
          "linear-gradient(90deg, rgba(7, 20, 15, 0.94) 0%, rgba(7, 20, 15, 0.48) 45%, rgba(12, 24, 18, 0.22) 100%)",
        ].join(", "),
      }}
    >
      {/* Soft out-of-focus café lamps */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-6 right-[22%] h-24 w-24 rounded-full bg-[#ffdca8]/15 blur-2xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-14 right-[8%] h-32 w-32 rounded-full bg-[#c9e265]/10 blur-3xl"
      />

      <Canvas
        dpr={[1, 2]}
        camera={{ position: [0, 1.05, 3.1], fov: 34 }}
        gl={{ antialias: true, alpha: true, toneMappingExposure: 1.08 }}
        className="relative z-10 h-full w-full"
      >
        <ambientLight intensity={0.45} color="#fff2d6" />
        <directionalLight position={[2.2, 3.8, 3]} intensity={1.8} color="#ffdca8" />
        <directionalLight position={[-2.5, 2.5, -2]} intensity={0.75} color="#c9e265" />

        <Environment resolution={256}>
          <Lightformer
            form="circle"
            intensity={2.2}
            color="#ffdca8"
            position={[2.5, 3.5, 1.5]}
            scale={3}
          />
          <Lightformer
            form="rect"
            intensity={1.1}
            color="#073b2d"
            position={[-3, 1, -2]}
            scale={5}
          />
        </Environment>

        <Suspense fallback={null}>
          <DeskieModel clipName={clipName} loop={false} reducedMotion={reducedMotion} />
        </Suspense>

        <OrbitControls enablePan={false} enableZoom={false} target={[0, 0.9, 0]} />
      </Canvas>
    </div>
  );
}