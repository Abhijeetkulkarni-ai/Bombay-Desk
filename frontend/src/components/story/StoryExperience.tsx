"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import StoryOverlay from "./StoryOverlay";
import { getChapterIndex } from "./ScrollTimeline";
import {
  AUDIO_CUES,
  STORY_CHAPTERS,
  STORY_VO_FILES,
  VOICEOVER_CAPTIONS,
  VOICEOVER_CUES,
  getBillingPhase,
  getChaosPhase,
  getKotPhase,
  getOwnerPhase,
  getVoiceoverCue,
  type BillingPhase,
  type ChaosPhase,
  type KotPhase,
  type OwnerPhase,
  type StoryLanguage,
} from "./story.config";

const StoryCanvas = dynamic(() => import("./StoryCanvas"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full items-center justify-center bg-[#121315] text-sm text-white/60">
      Preparing cinematic experience...
    </div>
  ),
});

/** Flip to true for continuous looping on a showroom/kiosk display. */
const AUTO_LOOP = false;

/**
 * Optional calm background music MP3 (e.g. "/audio/Amber_welcome-bgm.mp3")
 * that fades in at Chapter 02 (0.27) and ducks softly whenever the voiceover plays.
 * Set to null to use the built-in warm Web Audio ambient bed.
 */
const CALM_BGM_URL: string | null = "/audio/Amber_welcome-bgm.mp3";

const FALLBACK_DURATION_SEC = 78.04;
const CANVAS_SETTLE_MS = 750;

const SPEED_SEGMENTS = [
  { start: 0.0, end: 0.27, speed: 0.86 }, // 01 Why Chaos Happens
  { start: 0.27, end: 0.44, speed: 0.9 }, // 02 QR & Tablet
  { start: 0.44, end: 0.59, speed: 0.92 }, // 03 Kitchen KOT ring
  { start: 0.59, end: 0.74, speed: 0.96 }, // 04 Ready & served
  { start: 0.74, end: 0.85, speed: 0.95 }, // 05 Walk to front-door reception
  { start: 0.85, end: 0.948, speed: 0.54 }, // 06 Itemized bill + Cash/Card/UPI/Split
  { start: 0.948, end: 1.0, speed: 0.36 }, // 07 Happy Owner + Bombay Desk Logo finale
] as const;

const RAW_WEIGHTED_TOTAL = SPEED_SEGMENTS.reduce(
  (sum, seg) => sum + (seg.end - seg.start) / seg.speed,
  0
);

function clamp01(value: number): number {
  return value < 0 ? 0 : value > 1 ? 1 : value;
}

function getPlaybackSpeedFactor(progress: number): number {
  for (const seg of SPEED_SEGMENTS) {
    if (progress <= seg.end) return seg.speed;
  }
  return SPEED_SEGMENTS[SPEED_SEGMENTS.length - 1].speed;
}

function progressToSeconds(progress: number, totalDurationSec = FALLBACK_DURATION_SEC): number {
  const p = clamp01(progress);
  let weighted = 0;

  for (const seg of SPEED_SEGMENTS) {
    if (p <= seg.start) break;
    const span = Math.min(p, seg.end) - seg.start;
    weighted += span / seg.speed;
  }

  return (weighted / RAW_WEIGHTED_TOTAL) * totalDurationSec;
}

function secondsToProgress(seconds: number, totalDurationSec = FALLBACK_DURATION_SEC): number {
  const targetWeighted =
    (Math.max(0, seconds) / Math.max(totalDurationSec, 1)) * RAW_WEIGHTED_TOTAL;
  let accWeighted = 0;

  for (const seg of SPEED_SEGMENTS) {
    const segWeighted = (seg.end - seg.start) / seg.speed;
    if (targetWeighted <= accWeighted + segWeighted) {
      const local = clamp01((targetWeighted - accWeighted) / Math.max(segWeighted, 1e-6));
      return seg.start + local * (seg.end - seg.start);
    }
    accWeighted += segWeighted;
  }

  return 1;
}

function formatTime(seconds: number): string {
  const whole = Math.max(0, Math.floor(seconds + 0.001));
  const mins = Math.floor(whole / 60);
  const secs = whole % 60;
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

interface SoundEngine {
  ctx: AudioContext;
  noiseBuffer: AudioBuffer;
  chaosBedGain: GainNode;
  calmBedGain: GainNode;
  droneOscA: OscillatorNode;
  droneOscB: OscillatorNode;
  calmOscs: OscillatorNode[];
  sizzleSource: AudioBufferSourceNode;
  disposed: boolean;
}

type StorySoundCue =
  | "chaosClatter"
  | "chaosBellSlam"
  | "chaosPassAlarm"
  | "chaosReceptionJam"
  | "switchOn"
  | "qrScan"
  | "order"
  | "kotBell"
  | "kotBellEcho"
  | "readyBell"
  | "print"
  | "cardTap"
  | "paid"
  | "outroChord";

function createNoiseBuffer(ctx: AudioContext, durationSec = 2): AudioBuffer {
  const len = Math.floor(ctx.sampleRate * durationSec);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

function createSoundEngine(): SoundEngine | null {
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return null;

  const ctx = new AudioCtx();
  const noiseBuffer = createNoiseBuffer(ctx, 2);

  // Chapter 01 Chaos tension drone & kitchen sizzle
  const chaosBedGain = ctx.createGain();
  chaosBedGain.gain.setValueAtTime(0.0001, ctx.currentTime);
  chaosBedGain.connect(ctx.destination);

  const droneFilter = ctx.createBiquadFilter();
  droneFilter.type = "lowpass";
  droneFilter.frequency.setValueAtTime(185, ctx.currentTime);
  droneFilter.connect(chaosBedGain);

  const droneOscA = ctx.createOscillator();
  droneOscA.type = "sawtooth";
  droneOscA.frequency.setValueAtTime(65.41, ctx.currentTime);
  const droneGainA = ctx.createGain();
  droneGainA.gain.setValueAtTime(0.055, ctx.currentTime);
  droneOscA.connect(droneGainA).connect(droneFilter);

  const droneOscB = ctx.createOscillator();
  droneOscB.type = "triangle";
  droneOscB.frequency.setValueAtTime(69.3, ctx.currentTime);
  const droneGainB = ctx.createGain();
  droneGainB.gain.setValueAtTime(0.045, ctx.currentTime);
  droneOscB.connect(droneGainB).connect(droneFilter);

  const sizzleSource = ctx.createBufferSource();
  sizzleSource.buffer = noiseBuffer;
  sizzleSource.loop = true;

  const sizzleFilter = ctx.createBiquadFilter();
  sizzleFilter.type = "bandpass";
  sizzleFilter.frequency.setValueAtTime(1600, ctx.currentTime);
  sizzleFilter.Q.setValueAtTime(0.9, ctx.currentTime);

  const sizzleGain = ctx.createGain();
  sizzleGain.gain.setValueAtTime(0.038, ctx.currentTime);
  sizzleSource.connect(sizzleFilter).connect(sizzleGain).connect(chaosBedGain);

  // Chapters 02-07 Warm ambient chord bed (when no custom CALM_BGM_URL is set)
  const calmBedGain = ctx.createGain();
  calmBedGain.gain.setValueAtTime(0.0001, ctx.currentTime);
  calmBedGain.connect(ctx.destination);

  const calmFilter = ctx.createBiquadFilter();
  calmFilter.type = "lowpass";
  calmFilter.frequency.setValueAtTime(520, ctx.currentTime);
  calmFilter.connect(calmBedGain);

  const calmFreqs = [130.81, 196.0, 246.94, 293.66];
  const calmOscs: OscillatorNode[] = calmFreqs.map((freq, idx) => {
    const osc = ctx.createOscillator();
    osc.type = idx === 0 ? "sine" : "triangle";
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    const g = ctx.createGain();
    g.gain.setValueAtTime(idx === 0 ? 0.022 : 0.011, ctx.currentTime);
    osc.connect(g).connect(calmFilter);
    osc.start();
    return osc;
  });

  droneOscA.start();
  droneOscB.start();
  sizzleSource.start();

  return {
    ctx,
    noiseBuffer,
    chaosBedGain,
    calmBedGain,
    droneOscA,
    droneOscB,
    calmOscs,
    sizzleSource,
    disposed: false,
  };
}

function disposeSoundEngine(engine: SoundEngine | null) {
  if (!engine || engine.disposed) return;
  engine.disposed = true;
  try {
    engine.droneOscA.stop();
    engine.droneOscB.stop();
    engine.sizzleSource.stop();
    for (const osc of engine.calmOscs) osc.stop();
  } catch {
    // Ignore stop errors if already stopped.
  }
  engine.ctx.close().catch(() => {});
}

function playStorySound(engine: SoundEngine, cue: StorySoundCue) {
  const { ctx, noiseBuffer } = engine;
  const now = ctx.currentTime;

  const tone = (
    freq: number,
    startOffset: number,
    duration: number,
    gainPeak: number,
    type: OscillatorType = "sine",
    endFreq?: number
  ) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now + startOffset);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + startOffset + duration);
    }
    gain.gain.setValueAtTime(0.0001, now + startOffset);
    gain.gain.linearRampToValueAtTime(gainPeak, now + startOffset + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + startOffset);
    osc.stop(now + startOffset + duration + 0.03);
  };

  const noiseBurst = (
    startOffset: number,
    duration: number,
    gainPeak: number,
    filterType: BiquadFilterType,
    freq: number,
    q = 1.5,
    endFreq?: number
  ) => {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(freq, now + startOffset);
    if (endFreq !== undefined) {
      filter.frequency.exponentialRampToValueAtTime(endFreq, now + startOffset + duration);
    }
    filter.Q.setValueAtTime(q, now + startOffset);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now + startOffset);
    gain.gain.linearRampToValueAtTime(gainPeak, now + startOffset + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration);

    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start(now + startOffset, Math.random() * 0.5, duration + 0.03);
  };

  if (cue === "chaosClatter") {
    noiseBurst(0, 0.16, 0.13, "bandpass", 2500, 3.0, 1100);
    tone(780, 0, 0.2, 0.075, "triangle", 590);
    for (let i = 0; i < 3; i++) {
      noiseBurst(0.28 + i * 0.11, 0.04, 0.08, "highpass", 1900, 1.2);
    }
  } else if (cue === "chaosBellSlam") {
    tone(1090, 0, 0.65, 0.13, "sine");
    tone(1090, 0.18, 0.72, 0.14, "sine");
    noiseBurst(0.4, 0.18, 0.08, "bandpass", 3400, 1.8, 1900);
  } else if (cue === "chaosPassAlarm") {
    tone(440, 0, 0.15, 0.09, "sawtooth", 392);
    tone(392, 0.16, 0.2, 0.09, "sawtooth", 330);
    noiseBurst(0.08, 0.22, 0.12, "bandpass", 1800, 2.4, 900);
  } else if (cue === "chaosReceptionJam") {
    tone(311.13, 0, 0.16, 0.08, "triangle");
    tone(293.66, 0.18, 0.22, 0.08, "triangle");
    noiseBurst(0.06, 0.2, 0.08, "bandpass", 2800, 1.5);
  } else if (cue === "switchOn") {
    tone(130.81, 0, 0.6, 0.16, "sine", 48);
    tone(523.25, 0.1, 0.9, 0.09, "sine");
    tone(659.25, 0.18, 0.95, 0.09, "sine");
    tone(783.99, 0.26, 1.1, 0.09, "sine");
  } else if (cue === "qrScan") {
    tone(1567.98, 0, 0.075, 0.075, "sine");
    tone(2093.0, 0.085, 0.12, 0.085, "sine");
  } else if (cue === "order") {
    noiseBurst(0, 0.2, 0.065, "bandpass", 700, 2.0, 2900);
    tone(659.25, 0.04, 0.14, 0.09, "triangle");
    tone(987.77, 0.11, 0.22, 0.09, "sine");
  } else if (cue === "kotBell") {
    noiseBurst(0, 0.025, 0.12, "highpass", 4200, 1.5);
    tone(1174.66, 0, 1.5, 0.22, "sine");
    tone(2349.32, 0, 0.9, 0.11, "sine");
    tone(3520, 0, 0.45, 0.055, "triangle");
    noiseBurst(0.28, 0.025, 0.12, "highpass", 4200, 1.5);
    tone(1174.66, 0.28, 1.55, 0.2, "sine");
    tone(2349.32, 0.28, 0.9, 0.1, "sine");
  } else if (cue === "kotBellEcho") {
    noiseBurst(0, 0.025, 0.09, "highpass", 4200, 1.5);
    tone(1318.51, 0, 1.2, 0.17, "sine");
    tone(2637.02, 0, 0.72, 0.08, "sine");
  } else if (cue === "readyBell") {
    tone(1046.5, 0, 0.85, 0.13, "sine");
    tone(1567.98, 0.16, 1.0, 0.14, "sine");
    tone(2093, 0.16, 0.55, 0.055, "sine");
  } else if (cue === "print") {
    for (let i = 0; i < 7; i++) {
      tone(220 + (i % 2) * 55, i * 0.072, 0.04, 0.04, "square");
    }
    noiseBurst(0.55, 0.15, 0.09, "bandpass", 3600, 1.8, 1700);
  } else if (cue === "cardTap") {
    tone(1396.91, 0, 0.09, 0.085, "sine");
    tone(1760.0, 0.095, 0.14, 0.085, "sine");
  } else if (cue === "paid") {
    tone(659.25, 0, 0.36, 0.1, "sine");
    tone(987.77, 0.12, 0.55, 0.11, "sine");
    tone(1318.51, 0.24, 0.8, 0.11, "sine");
  } else if (cue === "outroChord") {
    tone(261.63, 0, 1.6, 0.075, "sine");
    tone(329.63, 0.08, 1.6, 0.075, "sine");
    tone(392.0, 0.16, 1.7, 0.085, "sine");
    tone(523.25, 0.26, 1.8, 0.085, "sine");
    tone(783.99, 0.36, 1.9, 0.065, "sine");
  }
}

export default function StoryExperience() {
  const sectionRef = useRef<HTMLElement>(null);
  const progressRef = useRef(0);
  const barFillRefs = useRef<Array<HTMLDivElement | null>>([]);
  const scrubberRef = useRef<HTMLInputElement | null>(null);
  const timeLabelRef = useRef<HTMLSpanElement | null>(null);

  const soundEngineRef = useRef<SoundEngine | null>(null);
  const storyVoAudioRef = useRef<HTMLAudioElement | null>(null);
  const voDurationRef = useRef<number>(FALLBACK_DURATION_SEC);
  const voReadyRef = useRef<boolean>(false);
  const calmBgmAudioRef = useRef<HTMLAudioElement | null>(null);
  const isSpeakingRef = useRef(false);

  const languageRef = useRef<StoryLanguage>("en");
  const isPlayingRef = useRef(true);
  const soundEnabledRef = useRef(true);
  const audioUnlockedRef = useRef(false);
  const inViewRef = useRef(true);
  const isScrubbingRef = useRef(false);
  const lastTimeRef = useRef<number | null>(null);
  const canvasReadyAtRef = useRef<number | null>(null);

  const [language, setLanguage] = useState<StoryLanguage>("en");
  const [chapterIndex, setChapterIndex] = useState(0);
  const [chaosPhase, setChaosPhase] = useState<ChaosPhase>(1);
  const [kotPhase, setKotPhase] = useState<KotPhase>(0);
  const [billingPhase, setBillingPhase] = useState<BillingPhase>(0);
  const [ownerPhase, setOwnerPhase] = useState<OwnerPhase>(0);
  const [caption, setCaption] = useState<string | null>(VOICEOVER_CUES[0].caption);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isEnded, setIsEnded] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [audioUnlocked, setAudioUnlocked] = useState(false);
  const [totalDurationLabel, setTotalDurationLabel] = useState(() =>
    formatTime(FALLBACK_DURATION_SEC)
  );

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  const getCaptionForProgress = useCallback(
    (progress: number, lang: StoryLanguage): string | null => {
      const cue = getVoiceoverCue(progress);
      if (!cue) return null;
      return VOICEOVER_CAPTIONS[lang][cue.id] ?? cue.caption;
    },
    []
  );

  const updateAmbience = useCallback((progress: number, activePlayback: boolean) => {
    const canPlayBed =
      activePlayback &&
      soundEnabledRef.current &&
      audioUnlockedRef.current &&
      inViewRef.current &&
      !isScrubbingRef.current;

    const speechDuck = isSpeakingRef.current ? 0.32 : 0.9;

    const engine = soundEngineRef.current;
    if (engine && !engine.disposed && engine.ctx.state === "running") {
      const chaosEdge = Math.max(0, Math.min(1, (0.27 - progress) / 0.032));
      const chaosTarget =
        canPlayBed && progress < 0.27
          ? Math.max(0.0001, chaosEdge * speechDuck)
          : 0.0001;
      engine.chaosBedGain.gain.setTargetAtTime(chaosTarget, engine.ctx.currentTime, 0.14);

      const calmEdge = Math.max(0, Math.min(1, (progress - 0.268) / 0.032));
      const outroLift = progress >= 0.948 ? 1.35 : 1.0;
      const calmTarget =
        canPlayBed && !CALM_BGM_URL && progress >= 0.268
          ? Math.max(0.0001, calmEdge * speechDuck * 0.72 * outroLift)
          : 0.0001;
      engine.calmBedGain.gain.setTargetAtTime(calmTarget, engine.ctx.currentTime, 0.28);
    }

    const bgm = calmBgmAudioRef.current;
    if (bgm) {
      if (canPlayBed && progress >= 0.268) {
        const calmEdge = Math.max(0.25, Math.min(1, (progress - 0.268) / 0.035));
        const targetVol = calmEdge * (isSpeakingRef.current ? 0.14 : 0.34);
        bgm.volume = Math.max(0, Math.min(1, targetVol));
        if (bgm.paused) bgm.play().catch(() => {});
      } else if (!bgm.paused) {
        bgm.pause();
      }
    }
  }, []);

  const syncHud = useCallback((progress: number) => {
    const dur = voDurationRef.current;
    for (let i = 0; i < STORY_CHAPTERS.length; i++) {
      const fill = barFillRefs.current[i];
      if (!fill) continue;
      const [start, end] = STORY_CHAPTERS[i].range;
      const local = clamp01((progress - start) / Math.max(end - start, 1e-6));
      fill.style.transform = `scaleX(${local})`;
    }

    if (scrubberRef.current && !isScrubbingRef.current) {
      scrubberRef.current.value = String(progress);
    }

    if (timeLabelRef.current) {
      timeLabelRef.current.textContent = `${formatTime(progressToSeconds(progress, dur))} / ${formatTime(dur)}`;
    }
  }, []);

  /** Aligns active language MP3 on seek/chapter jump without fighting playback on every frame. */
  const syncVoiceover = useCallback(
    (progress: number, shouldPlay: boolean, forceSeek = false) => {
      const audio = storyVoAudioRef.current;
      if (!audio) return;

      const dur = voDurationRef.current;
      const targetSec = progressToSeconds(progress, dur);
      if (forceSeek || Math.abs(audio.currentTime - targetSec) > 0.6) {
        if (audio.readyState >= 1) {
          audio.currentTime = Math.min(targetSec, Math.max(0, (audio.duration || dur) - 0.05));
        } else {
          audio.currentTime = targetSec;
        }
      }

      const canPlay =
        shouldPlay &&
        soundEnabledRef.current &&
        audioUnlockedRef.current &&
        inViewRef.current &&
        !isScrubbingRef.current &&
        progress < 0.998;

      if (canPlay) {
        if (audio.paused && !audio.ended) {
          audio.play().catch(() => {});
        }
      } else if (!audio.paused) {
        audio.pause();
      }
    },
    []
  );

  // Load voiceover MP3 for the selected language (only reloads when `language` changes).
  useEffect(() => {
    languageRef.current = language;
    const fileUrl = STORY_VO_FILES[language];
    const audio = new Audio(fileUrl);
    audio.preload = "auto";
    audio.volume = 1.0;

    const handleLoadedMetadata = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 1) {
        voDurationRef.current = audio.duration;
        voReadyRef.current = true;
        setTotalDurationLabel(formatTime(audio.duration));
        const targetSec = progressToSeconds(progressRef.current, audio.duration);
        if (Math.abs(audio.currentTime - targetSec) > 0.4) {
          audio.currentTime = Math.min(targetSec, Math.max(0, audio.duration - 0.05));
        }
        syncHud(progressRef.current);
      }
    };
    const handlePlay = () => {
      isSpeakingRef.current = true;
      setIsSpeaking(true);
      updateAmbience(progressRef.current, true);
    };
    const handlePause = () => {
      isSpeakingRef.current = false;
      setIsSpeaking(false);
      updateAmbience(progressRef.current, false);
    };
    const handleEnded = () => {
      isSpeakingRef.current = false;
      setIsSpeaking(false);
      if (progressRef.current >= 0.95 && !AUTO_LOOP) {
        progressRef.current = 1;
        syncHud(1);
        updateAmbience(1, false);
        setIsPlaying(false);
        setIsEnded(true);
      } else {
        updateAmbience(progressRef.current, true);
      }
    };
    const handleError = () => {
      voReadyRef.current = false;
      console.warn(`[StoryExperience] Voiceover failed to load: ${fileUrl}`);
    };

    audio.addEventListener("loadedmetadata", handleLoadedMetadata);
    audio.addEventListener("durationchange", handleLoadedMetadata);
    audio.addEventListener("play", handlePlay);
    audio.addEventListener("pause", handlePause);
    audio.addEventListener("ended", handleEnded);
    audio.addEventListener("error", handleError);

    storyVoAudioRef.current = audio;
    setCaption(getCaptionForProgress(progressRef.current, language));

    if (audioUnlockedRef.current && soundEnabledRef.current && !isScrubbingRef.current) {
      const targetSec = progressToSeconds(progressRef.current, voDurationRef.current);
      audio.currentTime = targetSec;
      if (isPlayingRef.current && progressRef.current < 0.998) {
        audio.play().catch(() => {});
      }
    }

    return () => {
      audio.removeEventListener("loadedmetadata", handleLoadedMetadata);
      audio.removeEventListener("durationchange", handleLoadedMetadata);
      audio.removeEventListener("play", handlePlay);
      audio.removeEventListener("pause", handlePause);
      audio.removeEventListener("ended", handleEnded);
      audio.removeEventListener("error", handleError);
      audio.pause();
      audio.src = "";
      if (storyVoAudioRef.current === audio) {
        storyVoAudioRef.current = null;
      }
      voReadyRef.current = false;
    };
  }, [language, syncHud, updateAmbience, getCaptionForProgress]);

  useEffect(() => {
    if (!CALM_BGM_URL) return;
    const bgm = new Audio(CALM_BGM_URL);
    bgm.loop = true;
    bgm.preload = "auto";
    bgm.volume = 0;

    const handleError = () => {
      console.warn(`[StoryExperience] BGM failed to load: ${CALM_BGM_URL}`);
    };
    bgm.addEventListener("error", handleError);

    calmBgmAudioRef.current = bgm;
    return () => {
      bgm.removeEventListener("error", handleError);
      bgm.pause();
      bgm.src = "";
      calmBgmAudioRef.current = null;
    };
  }, []);

  const ensureAudioReady = useCallback(
    (startVoiceover = false) => {
      if (!soundEngineRef.current || soundEngineRef.current.disposed) {
        soundEngineRef.current = createSoundEngine();
      }
      const engine = soundEngineRef.current;

      const onUnlocked = () => {
        audioUnlockedRef.current = true;
        setAudioUnlocked(true);
        updateAmbience(progressRef.current, isPlayingRef.current);
        if (startVoiceover && isPlayingRef.current) {
          syncVoiceover(progressRef.current, true, true);
        }
      };

      if (!engine) {
        onUnlocked();
        return;
      }

      if (engine.ctx.state === "running") {
        onUnlocked();
        return;
      }

      engine.ctx
        .resume()
        .then(() => {
          if (engine.ctx.state === "running") onUnlocked();
        })
        .catch(() => {});
    },
    [syncVoiceover, updateAmbience]
  );

  useEffect(() => {
    const unlockOnGesture = () => {
      if (!soundEnabledRef.current || audioUnlockedRef.current) return;
      ensureAudioReady(true);
    };

    window.addEventListener("pointerdown", unlockOnGesture, { passive: true });
    window.addEventListener("keydown", unlockOnGesture, { passive: true });

    return () => {
      window.removeEventListener("pointerdown", unlockOnGesture);
      window.removeEventListener("keydown", unlockOnGesture);
    };
  }, [ensureAudioReady]);

  const triggerAudioCue = useCallback((prev: number, next: number) => {
    if (!soundEnabledRef.current || next <= prev) return;
    const engine = soundEngineRef.current;
    if (!engine || engine.disposed || engine.ctx.state !== "running") return;

    if (prev < AUDIO_CUES.chaosClatterA && next >= AUDIO_CUES.chaosClatterA) {
      playStorySound(engine, "chaosClatter");
    }
    if (prev < AUDIO_CUES.chaosBellSlam && next >= AUDIO_CUES.chaosBellSlam) {
      playStorySound(engine, "chaosBellSlam");
    }
    if (prev < AUDIO_CUES.chaosPassAlarm && next >= AUDIO_CUES.chaosPassAlarm) {
      playStorySound(engine, "chaosPassAlarm");
    }
    if (prev < AUDIO_CUES.chaosReceptionJam && next >= AUDIO_CUES.chaosReceptionJam) {
      playStorySound(engine, "chaosReceptionJam");
    }
    if (prev < AUDIO_CUES.bombayDeskOn && next >= AUDIO_CUES.bombayDeskOn) {
      playStorySound(engine, "switchOn");
    }
    if (prev < AUDIO_CUES.qrScanBeep && next >= AUDIO_CUES.qrScanBeep) {
      playStorySound(engine, "qrScan");
    }
    if (prev < AUDIO_CUES.qrOrderSent && next >= AUDIO_CUES.qrOrderSent) {
      playStorySound(engine, "order");
    }
    if (prev < AUDIO_CUES.tabletOrderSent && next >= AUDIO_CUES.tabletOrderSent) {
      playStorySound(engine, "order");
    }
    if (prev < AUDIO_CUES.kotRing && next >= AUDIO_CUES.kotRing) {
      playStorySound(engine, "kotBell");
    }
    if (prev < AUDIO_CUES.kotRingRepeat && next >= AUDIO_CUES.kotRingRepeat) {
      playStorySound(engine, "kotBellEcho");
    }
    if (prev < AUDIO_CUES.readyBell && next >= AUDIO_CUES.readyBell) {
      playStorySound(engine, "readyBell");
    }
    if (prev < AUDIO_CUES.billPrintStart && next >= AUDIO_CUES.billPrintStart) {
      playStorySound(engine, "print");
    }
    if (prev < AUDIO_CUES.cardTapBeep && next >= AUDIO_CUES.cardTapBeep) {
      playStorySound(engine, "cardTap");
    }
    if (prev < AUDIO_CUES.upiScanBeep && next >= AUDIO_CUES.upiScanBeep) {
      playStorySound(engine, "qrScan");
    }
    if (prev < AUDIO_CUES.paymentComplete && next >= AUDIO_CUES.paymentComplete) {
      playStorySound(engine, "paid");
    }
    if (prev < AUDIO_CUES.ownerOutroChord && next >= AUDIO_CUES.ownerOutroChord) {
      playStorySound(engine, "outroChord");
    }
  }, []);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
    if (!soundEnabled) {
      storyVoAudioRef.current?.pause();
    } else if (isPlaying && audioUnlockedRef.current) {
      syncVoiceover(progressRef.current, true, true);
    }
    updateAmbience(progressRef.current, isPlaying);
  }, [soundEnabled, isPlaying, syncVoiceover, updateAmbience]);

  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      setIsPlaying(false);
    }
    syncHud(progressRef.current);

    return () => {
      storyVoAudioRef.current?.pause();
      disposeSoundEngine(soundEngineRef.current);
      soundEngineRef.current = null;
    };
  }, [syncHud]);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.some((entry) => entry.isIntersecting);
        inViewRef.current = visible;
        if (!visible) {
          lastTimeRef.current = null;
          storyVoAudioRef.current?.pause();
        } else if (isPlaying) {
          syncVoiceover(progressRef.current, true);
        }
        updateAmbience(progressRef.current, isPlaying);
      },
      { threshold: 0.25 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [isPlaying, syncVoiceover, updateAmbience]);

  useEffect(() => {
    if (!isPlaying) {
      lastTimeRef.current = null;
      storyVoAudioRef.current?.pause();
      updateAmbience(progressRef.current, false);
      return;
    }

    syncVoiceover(progressRef.current, true);

    let rafId = 0;

    const tick = (now: number) => {
      if (!inViewRef.current || isScrubbingRef.current) {
        lastTimeRef.current = null;
        updateAmbience(progressRef.current, false);
        rafId = window.requestAnimationFrame(tick);
        return;
      }

      const section = sectionRef.current;
      const hasCanvas = Boolean(section?.querySelector("canvas"));
      if (!hasCanvas) {
        canvasReadyAtRef.current = null;
        lastTimeRef.current = null;
        rafId = window.requestAnimationFrame(tick);
        return;
      }

      if (canvasReadyAtRef.current === null) {
        canvasReadyAtRef.current = now;
        lastTimeRef.current = null;
        rafId = window.requestAnimationFrame(tick);
        return;
      }

      if (now - canvasReadyAtRef.current < CANVAS_SETTLE_MS) {
        lastTimeRef.current = null;
        rafId = window.requestAnimationFrame(tick);
        return;
      }

      const dt =
        lastTimeRef.current === null
          ? 0
          : Math.min((now - lastTimeRef.current) / 1000, 0.05);
      lastTimeRef.current = now;

      const current = progressRef.current;
      const audio = storyVoAudioRef.current;
      const audioIsMaster =
        Boolean(audio) &&
        voReadyRef.current &&
        soundEnabledRef.current &&
        audioUnlockedRef.current &&
        !audio!.paused &&
        !audio!.ended;

      let next: number;
      if (audioIsMaster && audio) {
        const dur = voDurationRef.current;
        next = clamp01(secondsToProgress(audio.currentTime, dur));
      } else {
        const fallbackSpeed = RAW_WEIGHTED_TOTAL / voDurationRef.current;
        next = Math.min(1, current + dt * fallbackSpeed * getPlaybackSpeedFactor(current));
      }

      progressRef.current = next;
      syncHud(next);
      triggerAudioCue(current, next);
      updateAmbience(next, true);

      const nextChapter = getChapterIndex(next);
      setChapterIndex((prev) => (prev === nextChapter ? prev : nextChapter));

      const nextChaos = getChaosPhase(next);
      setChaosPhase((prev) => (prev === nextChaos ? prev : nextChaos));

      const nextKot = getKotPhase(next);
      setKotPhase((prev) => (prev === nextKot ? prev : nextKot));

      const nextBilling = getBillingPhase(next);
      setBillingPhase((prev) => (prev === nextBilling ? prev : nextBilling));

      const nextOwner = getOwnerPhase(next);
      setOwnerPhase((prev) => (prev === nextOwner ? prev : nextOwner));

      const nextCaption = getCaptionForProgress(next, languageRef.current);
      setCaption((prev) => (prev === nextCaption ? prev : nextCaption));

      const audioStillPlaying =
        Boolean(audio) &&
        voReadyRef.current &&
        soundEnabledRef.current &&
        audioUnlockedRef.current &&
        !audio!.ended;

      if (next >= 1 && !audioStillPlaying) {
        if (AUTO_LOOP) {
          progressRef.current = 0;
          setChapterIndex(0);
          setChaosPhase(1);
          setKotPhase(0);
          setBillingPhase(0);
          setOwnerPhase(0);
          setCaption(getCaptionForProgress(0, languageRef.current));
          syncHud(0);
          syncVoiceover(0, true, true);
          rafId = window.requestAnimationFrame(tick);
        } else {
          storyVoAudioRef.current?.pause();
          updateAmbience(1, false);
          setIsPlaying(false);
          setIsEnded(true);
        }
        return;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [
    isPlaying,
    syncHud,
    triggerAudioCue,
    syncVoiceover,
    updateAmbience,
    getCaptionForProgress,
  ]);

  const handleToggleSound = useCallback(() => {
    if (soundEnabled && !audioUnlocked) {
      ensureAudioReady(true);
      return;
    }

    setSoundEnabled((prev) => {
      const next = !prev;
      if (next) {
        soundEnabledRef.current = true;
        ensureAudioReady(true);
      } else {
        soundEnabledRef.current = false;
        storyVoAudioRef.current?.pause();
        updateAmbience(progressRef.current, false);
      }
      return next;
    });
  }, [soundEnabled, audioUnlocked, ensureAudioReady, updateAmbience]);

  const handleSeek = useCallback(
    (raw: number) => {
      const target = clamp01(raw);
      progressRef.current = target;
      lastTimeRef.current = null;

      const nextChapter = getChapterIndex(target);
      setChapterIndex((prev) => (prev === nextChapter ? prev : nextChapter));

      const nextChaos = getChaosPhase(target);
      setChaosPhase((prev) => (prev === nextChaos ? prev : nextChaos));

      const nextKot = getKotPhase(target);
      setKotPhase((prev) => (prev === nextKot ? prev : nextKot));

      const nextBilling = getBillingPhase(target);
      setBillingPhase((prev) => (prev === nextBilling ? prev : nextBilling));

      const nextOwner = getOwnerPhase(target);
      setOwnerPhase((prev) => (prev === nextOwner ? prev : nextOwner));

      setCaption(getCaptionForProgress(target, languageRef.current));

      syncVoiceover(target, false, true);
      setIsEnded(target >= 0.999);
      syncHud(target);
    },
    [syncHud, syncVoiceover, getCaptionForProgress]
  );

  const handleReplay = useCallback(() => {
    progressRef.current = 0;
    lastTimeRef.current = null;
    canvasReadyAtRef.current = performance.now() - CANVAS_SETTLE_MS;
    setChapterIndex(0);
    setChaosPhase(1);
    setKotPhase(0);
    setBillingPhase(0);
    setOwnerPhase(0);
    setCaption(getCaptionForProgress(0, languageRef.current));
    setIsEnded(false);
    syncHud(0);
    setIsPlaying(true);
    if (soundEnabledRef.current) {
      ensureAudioReady(true);
    }
  }, [syncHud, ensureAudioReady, getCaptionForProgress]);

  const handleTogglePlay = useCallback(() => {
    if (progressRef.current >= 0.999) {
      handleReplay();
      return;
    }
    canvasReadyAtRef.current = performance.now() - CANVAS_SETTLE_MS;
    lastTimeRef.current = null;
    setIsPlaying((prev) => !prev);
  }, [handleReplay]);

  const handleSelectChapter = useCallback(
    (index: number) => {
      const start = STORY_CHAPTERS[index]?.range[0] ?? 0;
      canvasReadyAtRef.current = performance.now() - CANVAS_SETTLE_MS;
      handleSeek(start);
      setIsPlaying(true);
      if (soundEnabledRef.current) {
        ensureAudioReady(true);
      }
    },
    [handleSeek, ensureAudioReady]
  );

  const handleSelectLanguage = useCallback(
    (nextLang: StoryLanguage) => {
      if (nextLang === languageRef.current) return;
      setLanguage(nextLang);
      if (soundEnabledRef.current && !audioUnlockedRef.current) {
        ensureAudioReady(true);
      }
    },
    [ensureAudioReady]
  );

  const handleScrubStart = useCallback(() => {
    isScrubbingRef.current = true;
    lastTimeRef.current = null;
    storyVoAudioRef.current?.pause();
    updateAmbience(progressRef.current, false);
  }, [updateAmbience]);

  const handleScrubEnd = useCallback(() => {
    isScrubbingRef.current = false;
    lastTimeRef.current = null;
    updateAmbience(progressRef.current, isPlaying);
    if (isPlaying) {
      syncVoiceover(progressRef.current, true, true);
    }
  }, [isPlaying, syncVoiceover, updateAmbience]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code !== "Space") return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "BUTTON" ||
          target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      event.preventDefault();
      handleTogglePlay();
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleTogglePlay]);

  return (
    <main className="bg-[#f5f2eb] text-[#292b25]">
      <section
        ref={sectionRef}
        className="relative h-[100dvh] min-h-[500px] w-full overflow-hidden bg-[#121315]"
        aria-label="Bombay Desk cinematic story"
      >
        <StoryCanvas progressRef={progressRef} />

        <StoryOverlay
          chapterIndex={chapterIndex}
          chaosPhase={chaosPhase}
          kotPhase={kotPhase}
          billingPhase={billingPhase}
          ownerPhase={ownerPhase}
          language={language}
          caption={caption}
          isSpeaking={isSpeaking}
          isPlaying={isPlaying}
          isEnded={isEnded}
          soundEnabled={soundEnabled}
          audioUnlocked={audioUnlocked}
          totalDurationLabel={totalDurationLabel}
          barFillRefs={barFillRefs}
          scrubberRef={scrubberRef}
          timeLabelRef={timeLabelRef}
          onTogglePlay={handleTogglePlay}
          onToggleSound={handleToggleSound}
          onReplay={handleReplay}
          onSeek={handleSeek}
          onSelectChapter={handleSelectChapter}
          onSelectLanguage={handleSelectLanguage}
          onScrubStart={handleScrubStart}
          onScrubEnd={handleScrubEnd}
        />

        <div className="pointer-events-none absolute bottom-5 right-6 z-20 hidden text-[9px] tracking-widest text-white/40 sm:right-10 sm:block">
          BOMBAY DESK · THE RESTAURANT EXPERIENCE
        </div>
      </section>

      <footer className="px-6 py-10 text-center sm:py-14">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#527642]">
          Bombay Desk
        </p>
        <p className="mt-2 text-sm text-[#77766e]">
          Built around the people behind every great restaurant.
        </p>
      </footer>
    </main>
  );
}