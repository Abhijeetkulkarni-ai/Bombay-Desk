import { CatmullRomCurve3, Color, Vector3 } from "three";
import {
  CAMERA_KEYFRAMES,
  LIGHTING_KEYFRAMES,
  STORY_CHAPTERS,
  type CameraKeyframe,
} from "./story.config";

export interface EvaluatedLighting {
  ambientIntensity: number;
  ambientColor: Color;
  keyIntensity: number;
  keyColor: Color;
  fillIntensity: number;
  fillColor: Color;
  heatLampIntensity: number;
  fogColor: Color;
}

const cameraPositionCurve = new CatmullRomCurve3(
  CAMERA_KEYFRAMES.map((k) => new Vector3(...k.position)),
  false,
  "centripetal",
  0.5
);

const cameraTargetCurve = new CatmullRomCurve3(
  CAMERA_KEYFRAMES.map((k) => new Vector3(...k.target)),
  false,
  "centripetal",
  0.5
);

const scratchColorA = new Color();
const scratchColorB = new Color();

function clamp01(value: number): number {
  return value < 0 ? 0 : value > 1 ? 1 : value;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smoothStep(t: number): number {
  return t * t * (3 - 2 * t);
}

/** Maps scroll progress onto the uniform spline parameter u in [0, 1]. */
function mapProgressToCurveU(progress: number): { u: number; fov: number } {
  const frames = CAMERA_KEYFRAMES;
  const maxIdx = frames.length - 1;
  const p = clamp01(progress);

  for (let i = 0; i < maxIdx; i++) {
    const from = frames[i];
    const to = frames[i + 1];
    if (p >= from.progress && p <= to.progress) {
      const span = Math.max(to.progress - from.progress, 1e-6);
      const local = (p - from.progress) / span;
      return {
        u: (i + local) / maxIdx,
        fov: lerp(from.fov, to.fov, smoothStep(local)),
      };
    }
  }

  return { u: 1, fov: frames[maxIdx].fov };
}

/** Allocation-free evaluator intended for per-frame camera updates. */
export function evaluateCameraFrame(
  progress: number,
  outPosition: Vector3,
  outTarget: Vector3
): number {
  const { u, fov } = mapProgressToCurveU(progress);
  cameraPositionCurve.getPoint(u, outPosition);
  cameraTargetCurve.getPoint(u, outTarget);
  return fov;
}

export function getCameraFrame(progress: number): CameraKeyframe {
  const pos = new Vector3();
  const target = new Vector3();
  const fov = evaluateCameraFrame(progress, pos, target);
  return {
    progress: clamp01(progress),
    position: [pos.x, pos.y, pos.z],
    target: [target.x, target.y, target.z],
    fov,
  };
}

export function getChapterIndex(progress: number): number {
  const p = clamp01(progress);
  for (let i = STORY_CHAPTERS.length - 1; i >= 0; i--) {
    if (p >= STORY_CHAPTERS[i].range[0]) return i;
  }
  return 0;
}

export function getChapterProgress(progress: number, chapterIndex: number): number {
  const chapter = STORY_CHAPTERS[chapterIndex] ?? STORY_CHAPTERS[0];
  const [start, end] = chapter.range;
  return clamp01((clamp01(progress) - start) / Math.max(end - start, 1e-6));
}

export function createLightingState(): EvaluatedLighting {
  const first = LIGHTING_KEYFRAMES[0];
  return {
    ambientIntensity: first.ambientIntensity,
    ambientColor: new Color(first.ambientColor),
    keyIntensity: first.keyIntensity,
    keyColor: new Color(first.keyColor),
    fillIntensity: first.fillIntensity,
    fillColor: new Color(first.fillColor),
    heatLampIntensity: first.heatLampIntensity,
    fogColor: new Color(first.fogColor),
  };
}

export function evaluateLightingState(progress: number, out: EvaluatedLighting): void {
  const frames = LIGHTING_KEYFRAMES;
  const p = clamp01(progress);

  let idx = frames.length - 2;
  for (let i = 0; i < frames.length - 1; i++) {
    if (p >= frames[i].progress && p <= frames[i + 1].progress) {
      idx = i;
      break;
    }
  }

  const from = frames[idx];
  const to = frames[idx + 1];
  const span = Math.max(to.progress - from.progress, 1e-6);
  const t = smoothStep(clamp01((p - from.progress) / span));

  out.ambientIntensity = lerp(from.ambientIntensity, to.ambientIntensity, t);
  out.keyIntensity = lerp(from.keyIntensity, to.keyIntensity, t);
  out.fillIntensity = lerp(from.fillIntensity, to.fillIntensity, t);
  out.heatLampIntensity = lerp(from.heatLampIntensity, to.heatLampIntensity, t);

  scratchColorA.set(from.ambientColor);
  scratchColorB.set(to.ambientColor);
  out.ambientColor.copy(scratchColorA).lerp(scratchColorB, t);

  scratchColorA.set(from.keyColor);
  scratchColorB.set(to.keyColor);
  out.keyColor.copy(scratchColorA).lerp(scratchColorB, t);

  scratchColorA.set(from.fillColor);
  scratchColorB.set(to.fillColor);
  out.fillColor.copy(scratchColorA).lerp(scratchColorB, t);

  scratchColorA.set(from.fogColor);
  scratchColorB.set(to.fogColor);
  out.fogColor.copy(scratchColorA).lerp(scratchColorB, t);
}