export interface StoryChapter {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  range: [number, number];
}

export interface CameraKeyframe {
  progress: number;
  position: [number, number, number];
  target: [number, number, number];
  fov: number;
}

export interface LightingKeyframe {
  progress: number;
  ambientIntensity: number;
  ambientColor: string;
  keyIntensity: number;
  keyColor: string;
  fillIntensity: number;
  fillColor: string;
  heatLampIntensity: number;
  fogColor: string;
}

export interface RectBounds {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  topY: number;
  label?: string;
}

export interface TableAnchor {
  id: string;
  center: [number, number];
  tableTopY: number;
  size: number;
  chairs: ReadonlyArray<[number, number]>;
}

export type VoiceTone = "urgent" | "relief" | "confident" | "warm" | "brand";

export type StoryLanguage = "en" | "hi" | "mr";

export interface VoiceoverCue {
  id: string;
  from: number;
  to: number;
  /** Subtitle displayed on screen. */
  caption: string;
  /** MP3 voiceover clip inside public/audio/story/. */
  audioFile: string;
}

/** Discrete Cause -> Effect chaos beats rendered during Chapter 01. */
export type ChaosPhase = 0 | 1 | 2 | 3;

/** Discrete kitchen KOT alert phases rendered during Chapter 03. */
export type KotPhase = 0 | 1 | 2;

/** Discrete billing settlement phases rendered during Chapter 06. */
export type BillingPhase = 0 | 1 | 2 | 3 | 4 | 5;

/** Discrete finale phases rendered during Chapter 07 (1 = happy owner + mobile, 2 = Bombay Desk logo). */
export type OwnerPhase = 0 | 1 | 2;

/** Strict allowlist — excludes combat/hit clips on the four CharacterArmature GLBs. */
export const SAFE_CHARACTER_CLIPS = [
  "CharacterArmature|Idle",
  "CharacterArmature|Walk",
  "CharacterArmature|Walk_Carry",
  "CharacterArmature|PickUp",
  "CharacterArmature|SitDown",
  "CharacterArmature|StandUp",
] as const;

export type SafeCharacterClip = (typeof SAFE_CHARACTER_CLIPS)[number];

/** Verified oak-plank top surface from restaurant.glb binary geometry. */
export const FLOOR_Y = 0.1;

/** Verified oak chair cushion top surface (696-vertex cluster in restaurant.glb). */
export const CHAIR_SEAT_Y = 0.54;

/** Verified walnut tabletop surface (0.82..0.85m) from restaurant.glb. */
export const TABLE_TOP_Y = 0.85;

/** Counter height of the door-side Reception Desk wing beside the Host Stand. */
export const RECEPTION_COUNTER_Y = 1.04;

export const ROOM_BOUNDS = {
  minX: -7.5,
  maxX: 7.5,
  minZ: -5.2,
  maxZ: 5.08,
  wallHeight: 3.1,
} as const;

/** Exact doorway opening between the two front glazing panes at Z = 5.08. */
export const ENTRANCE = {
  centerX: -5.5,
  minX: -6.4,
  maxX: -4.6,
  z: 5.08,
  transomBottomY: 2.34,
} as const;

export const FIXTURE_BOUNDS: readonly RectBounds[] = [
  {
    id: "reception-desk",
    minX: -5.82,
    maxX: -4.4,
    minZ: 3.08,
    maxZ: 3.56,
    topY: 1.24,
    label: "RECEPTION",
  },
  {
    id: "bar-counter",
    minX: -3.58,
    maxX: 0.58,
    minZ: -4.03,
    maxZ: -3.01,
    topY: 1.2,
    label: "BAR",
  },
  {
    id: "back-bar",
    minX: -3.51,
    maxX: 0.51,
    minZ: -5.0,
    maxZ: -4.53,
    topY: 1.76,
  },
  {
    id: "bar-stools",
    minX: -3.24,
    maxX: 0.24,
    minZ: -2.83,
    maxZ: -2.45,
    topY: 0.85,
  },
  {
    id: "kitchen-pass",
    minX: 1.55,
    maxX: 4.45,
    minZ: -5.48,
    maxZ: -4.72,
    topY: 1.86,
    label: "PASS",
  },
  {
    id: "service-station",
    minX: 4.88,
    maxX: 6.32,
    minZ: -4.92,
    maxZ: -4.28,
    topY: 1.8,
    label: "SERVICE",
  },
  {
    id: "restrooms",
    minX: -7.5,
    maxX: -4.0,
    minZ: -5.0,
    maxZ: -2.15,
    topY: 2.7,
    label: "RESTROOMS",
  },
  {
    id: "booths-row",
    minX: -2.98,
    maxX: 6.98,
    minZ: 3.7,
    maxZ: 4.9,
    topY: 1.25,
    label: "BOOTHS",
  },
];

export const HOST_SCREEN_ANCHOR: [number, number, number] = [-5.5, 1.208, 3.39];

export const FOUR_TOP_TABLES: readonly TableAnchor[] = [
  {
    id: "ft-east",
    center: [5.6, -0.6],
    tableTopY: TABLE_TOP_Y,
    size: 0.8,
    chairs: [
      [5.6, -1.21],
      [4.99, -0.6],
      [6.21, -0.6],
      [5.6, 0.01],
    ],
  },
  {
    id: "ft-a",
    center: [-2.8, 1.7],
    tableTopY: TABLE_TOP_Y,
    size: 0.8,
    chairs: [
      [-2.8, 1.09],
      [-3.41, 1.7],
      [-2.19, 1.7],
      [-2.8, 2.31],
    ],
  },
  {
    id: "ft-b",
    center: [0, 1.7],
    tableTopY: TABLE_TOP_Y,
    size: 0.8,
    chairs: [
      [0, 1.09],
      [-0.61, 1.7],
      [0.61, 1.7],
      [0, 2.31],
    ],
  },
  {
    id: "ft-c",
    center: [2.8, 1.7],
    tableTopY: TABLE_TOP_Y,
    size: 0.8,
    chairs: [
      [2.8, 1.09],
      [2.19, 1.7],
      [3.41, 1.7],
      [2.8, 2.31],
    ],
  },
  {
    id: "ft-d",
    center: [5.6, 1.7],
    tableTopY: TABLE_TOP_Y,
    size: 0.8,
    chairs: [
      [5.6, 1.09],
      [4.99, 1.7],
      [6.21, 1.7],
      [5.6, 2.31],
    ],
  },
];

export const TWO_TOP_TABLES: readonly TableAnchor[] = [
  {
    id: "tt-e1",
    center: [6.6, -3.8],
    tableTopY: TABLE_TOP_Y,
    size: 0.7,
    chairs: [
      [6.6, -4.37],
      [6.6, -3.23],
    ],
  },
  {
    id: "tt-e2",
    center: [6.6, -2.2],
    tableTopY: TABLE_TOP_Y,
    size: 0.7,
    chairs: [
      [6.6, -2.77],
      [6.6, -1.63],
    ],
  },
  {
    id: "tt-w1",
    center: [-6.2, -1.2],
    tableTopY: TABLE_TOP_Y,
    size: 0.7,
    chairs: [
      [-6.2, -1.77],
      [-6.2, -0.63],
    ],
  },
  {
    id: "tt-w2",
    center: [-6.2, 0.5],
    tableTopY: TABLE_TOP_Y,
    size: 0.7,
    chairs: [
      [-6.2, -0.07],
      [-6.2, 1.07],
    ],
  },
  {
    id: "tt-w3",
    center: [-6.2, 2.2],
    tableTopY: TABLE_TOP_Y,
    size: 0.7,
    chairs: [
      [-6.2, 1.63],
      [-6.2, 2.77],
    ],
  },
  {
    id: "tt-c1",
    center: [-3.6, -0.6],
    tableTopY: TABLE_TOP_Y,
    size: 0.7,
    chairs: [
      [-3.6, -1.17],
      [-3.6, -0.03],
    ],
  },
  {
    id: "tt-c2",
    center: [-1.8, -0.6],
    tableTopY: TABLE_TOP_Y,
    size: 0.7,
    chairs: [
      [-1.8, -1.17],
      [-1.8, -0.03],
    ],
  },
  {
    id: "tt-c3",
    center: [0, -0.6],
    tableTopY: TABLE_TOP_Y,
    size: 0.7,
    chairs: [
      [0, -1.17],
      [0, -0.03],
    ],
  },
  {
    id: "tt-c4",
    center: [1.8, -0.6],
    tableTopY: TABLE_TOP_Y,
    size: 0.7,
    chairs: [
      [1.8, -1.17],
      [1.8, -0.03],
    ],
  },
  {
    id: "tt-c5",
    center: [3.6, -0.6],
    tableTopY: TABLE_TOP_Y,
    size: 0.7,
    chairs: [
      [3.6, -1.17],
      [3.6, -0.03],
    ],
  },
];

/** Clear, collision-free walking lanes verified from chair/fixture bounds. */
export const CORRIDOR_LANES = {
  southPromenadeZ: 3.11, // ~1.18m between booths (3.70) and four-top chairs (2.52)
  westAvenueX: -4.75, // ~2.2m between west two-tops (-5.85) and center rows (-3.62)
  northBarZ: -1.91, // ~1.07m between bar stools (-2.45) and two-top chairs (-1.38)
  midCrossZ: 0.55, // ~0.70m between central two-tops (0.18) and four-tops (0.88)
  aisleLeftX: -1.4, // reserved exclusively for preserved waiter.glb
  aisleCenterMidX: 0.9, // ~1.10m gap between tt-c3 (0.35) and tt-c4 (1.45)
  aisleCenterX: 1.4, // ~1.16m gap between ft-b (0.82) and ft-c (1.98)
  runnerHighwayX: 4.3, // clear vertical express lane from pass apron to south promenade
  eastPerimeterX: 6.95, // ~1.08m east perimeter aisle beside ft-d (max X = 6.42)
} as const;

export const KEY_ANCHORS = {
  entranceOutside: [-5.5, FLOOR_Y, 6.2] as [number, number, number],
  entranceThreshold: [-5.5, FLOOR_Y, ENTRANCE.z] as [number, number, number],
  receptionCashierSpot: [-4.75, FLOOR_Y, 2.66] as [number, number, number],
  receptionGuestSpot: [-4.75, FLOOR_Y, 3.88] as [number, number, number],
  ownerHeroSpot: [-2.4, FLOOR_Y, 2.95] as [number, number, number],
  waiterHeroSpot: [-1.35, FLOOR_Y, 1.72] as [number, number, number],
  chefStation: [3.2, FLOOR_Y, -4.18] as [number, number, number],
  passPickupSpot: [3.5, FLOOR_Y, -3.52] as [number, number, number],
  serviceStationSpot: [5.45, FLOOR_Y, -3.68] as [number, number, number],
};

/** Progress thresholds driving synchronized Web Audio SFX cues. */
export const AUDIO_CUES = {
  chaosClatterA: 0.014,
  chaosBellSlam: 0.072,
  chaosPassAlarm: 0.118,
  chaosReceptionJam: 0.198,
  bombayDeskOn: 0.27,
  qrScanBeep: 0.295,
  qrOrderSent: 0.355,
  tabletOrderSent: 0.382,
  kotRing: 0.442,
  kotRingRepeat: 0.495,
  readyBell: 0.592,
  billPrintStart: 0.854,
  cardTapBeep: 0.896,
  upiScanBeep: 0.916,
  paymentComplete: 0.935,
  ownerOutroChord: 0.974,
} as const;

/** Story-driven voiceover cues (MP3-only) supporting each 3D beat without narrating mechanics. */
export const VOICEOVER_CUES: readonly VoiceoverCue[] = [
  {
    id: "vo-chaos-1",
    from: 0.004,
    to: 0.092,
    audioFile: "/audio/story/vo-chaos-1.mp3",
    caption:
      "Friday night should be your proudest hour. Instead, a single lost slip turns a full house into a guessing game.",
  },
  {
    id: "vo-chaos-2",
    from: 0.094,
    to: 0.182,
    audioFile: "/audio/story/vo-chaos-2.mp3",
    caption:
      "Great food deserves to arrive hot—not forgotten under heat lamps while guests wonder if anyone noticed them.",
  },
  {
    id: "vo-chaos-3",
    from: 0.184,
    to: 0.268,
    audioFile: "/audio/story/vo-chaos-3.mp3",
    caption:
      "And when billing pulls your best people off the floor, the welcome at your front door breaks down too.",
  },
  {
    id: "vo-qr",
    from: 0.274,
    to: 0.355,
    audioFile: "/audio/story/vo-qr.mp3",
    caption:
      "Now imagine the same rush with a completely different rhythm—where guests feel cared for from the very first moment.",
  },
  {
    id: "vo-tablet",
    from: 0.357,
    to: 0.438,
    audioFile: "/audio/story/vo-tablet.mp3",
    caption:
      "Your team stays right where hospitality happens—present with people, never trapped running back and forth.",
  },
  {
    id: "vo-kot",
    from: 0.452,
    to: 0.588,
    audioFile: "/audio/story/vo-kot.mp3",
    caption:
      "Behind the pass, the noise disappears. Every order arrives in clarity, so the kitchen cooks with focus instead of panic.",
  },
  {
    id: "vo-served",
    from: 0.6,
    to: 0.736,
    audioFile: "/audio/story/vo-served.mp3",
    caption:
      "Timing clicks into place. Every dish leaves the pass at its peak—and lands exactly the way your chef imagined.",
  },
  {
    id: "vo-reception",
    from: 0.744,
    to: 0.848,
    audioFile: "/audio/story/vo-reception.mp3",
    caption:
      "Even the goodbye feels unhurried. No chasing checks, no awkward waiting—just an effortless close to a great meal.",
  },
  {
    id: "vo-billing",
    from: 0.854,
    to: 0.946,
    audioFile: "/audio/story/vo-billing.mp3",
    caption:
      "A clear bill in seconds. Cash, card, UPI, or split between friends—every guest leaves with the same warmth they walked in with.",
  },
  {
    id: "vo-owner",
    from: 0.95,
    to: 0.979,
    audioFile: "/audio/story/vo-owner.mp3",
    caption:
      "And for you? Full tables, calm staff, and every rupee accounted for—right in your pocket.",
  },
  {
    id: "vo-outro",
    from: 0.98,
    to: 1.0,
    audioFile: "/audio/story/vo-outro.mp3",
    caption: "Bombay Desk. Built for restaurants that move with heart.",
  },
];

export function getVoiceoverCue(progress: number): VoiceoverCue | null {
  for (const cue of VOICEOVER_CUES) {
    if (progress >= cue.from && progress <= cue.to) return cue;
  }
  return null;
}

export function getChaosPhase(progress: number): ChaosPhase {
  if (progress >= 0.268) return 0;
  if (progress < 0.094) return 1; // Cause #1: Paper slips & wrong-table run
  if (progress < 0.184) return 2; // Cause #2: Blind kitchen pass & standing diners
  return 3; // Cause #3: Manual billing traps staff at door reception
}

export function getKotPhase(progress: number): KotPhase {
  if (progress < 0.44 || progress >= 0.592) return 0;
  if (progress < 0.52) return 1; // NEW KOT #104 & #105 DING!
  return 2; // Chef actively firing KOT
}

export function getBillingPhase(progress: number): BillingPhase {
  if (progress < 0.85 || progress >= 0.948) return 0;
  if (progress < 0.874) return 1; // Printing itemized bill
  if (progress < 0.894) return 2; // Customer paying Cash
  if (progress < 0.914) return 3; // Customer tapping Card
  if (progress < 0.934) return 4; // Customer scanning UPI QR
  return 5; // Split (2 modes) -> Paid ✓
}

export function getOwnerPhase(progress: number): OwnerPhase {
  if (progress < 0.948) return 0;
  if (progress < 0.976) return 1; // Happy restaurant owner checking Bombay Desk mobile
  return 2; // Bombay Desk Logo finale card
}

export const STORY_CHAPTERS: StoryChapter[] = [
  {
    id: "chaos",
    eyebrow: "01 — WHY THE RUSH BREAKS DOWN",
    title: "Paper slips. Blind pass. Jammed desk.",
    description:
      "Without a connected system, hand-walked orders mix up tables, plates go cold at the pass, and manual bills pull staff off the floor.",
    range: [0.0, 0.27],
  },
  {
    id: "ordering",
    eyebrow: "02 — BOMBAY DESK: QR & TABLET",
    title: "Scan at the table. Punch on tablet.",
    description:
      "Instant calm. Guests scan the QR and scroll the menu in hand—while waiters punch orders straight from a handheld tablet.",
    range: [0.27, 0.44],
  },
  {
    id: "kot",
    eyebrow: "03 — KITCHEN KOT RING",
    title: "New KOT rings in the kitchen.",
    description:
      "Both orders chime straight at the pass with live KOT tickets—the chef fires immediately, with zero paper slips.",
    range: [0.44, 0.59],
  },
  {
    id: "service",
    eyebrow: "04 — READY & SERVED",
    title: "Ready at the pass. Served hot.",
    description:
      "When the dish is ready, the runner collects right on cue and delivers warm plates straight to the table.",
    range: [0.59, 0.74],
  },
  {
    id: "reception",
    eyebrow: "05 — FRONT RECEPTION DESK",
    title: "Finished dining. Walk to reception.",
    description:
      "Guests head straight to the dedicated reception desk by the front door while floor staff stay focused on tables.",
    range: [0.74, 0.85],
  },
  {
    id: "payment",
    eyebrow: "06 — BILL & PAYMENT",
    title: "Printed at the door. Paid your way.",
    description:
      "Itemized thermal bills print in seconds—pay smoothly by Cash, Card, UPI, or split cleanly across two modes.",
    range: [0.85, 0.948],
  },
  {
    id: "owner",
    eyebrow: "07 — BUILT FOR OWNERS",
    title: "Full house. Happy owner.",
    description:
      "Every table, kitchen ticket, and rupee synced live on mobile—so you run the floor with a smile.",
    range: [0.948, 1.0],
  },
];

export const STORY_VO_FILES: Record<StoryLanguage, string> = {
  en: "/audio/story/story-vo.mp3",
  hi: "/audio/story/story-vo-hi.mp3",
  mr: "/audio/story/story-vo-mr.mp3",
};

export const STORY_CHAPTER_TITLES: Record<
  StoryLanguage,
  ReadonlyArray<{ eyebrow: string; title: string }>
> = {
  en: STORY_CHAPTERS.map((c) => ({ eyebrow: c.eyebrow, title: c.title })),
  hi: [
    { eyebrow: "01 — भीड़ क्यों लड़खड़ाती है", title: "पर्चियां, अंधा पास, जाम काउंटर।" },
    { eyebrow: "02 — बॉम्बे डेस्क: QR और टैबलेट", title: "मेज़ पर स्कैन, टैबलेट पर ऑर्डर।" },
    { eyebrow: "03 — किचन KOT अलर्ट", title: "किचन में नया KOT बजता है।" },
    { eyebrow: "04 — तैयार और गरम सेवा", title: "पास पर तैयार, सीधे मेज़ पर।" },
    { eyebrow: "05 — फ्रंट रिसेप्शन डेस्क", title: "खाना पूरा, रिसेप्शन की ओर।" },
    { eyebrow: "06 — बिल और भुगतान", title: "दरवाज़े पर बिल, अपनी पसंद से।" },
    { eyebrow: "07 — मालिकों के लिए बना", title: "भरा रेस्टोरेंट, मुस्कुराता मालिक।" },
  ],
  mr: [
    { eyebrow: "01 — गर्दी का कोलमडते?", title: "चिठ्ठ्या, अंधा पास, जाम काउंटर." },
    { eyebrow: "02 — बॉम्बे डेस्क: QR आणि टॅबलेट", title: "टेबलवर स्कॅन, टॅबलेटवर ऑर्डर." },
    { eyebrow: "03 — किचन KOT अलर्ट", title: "किचनमध्ये नवा KOT वाजतो." },
    { eyebrow: "04 — तयार आणि गरम सेवा", title: "पासवर तयार, थेट टेबलवर." },
    { eyebrow: "05 — फ्रंट रिसेप्शन डेस्क", title: "जेवण पूर्ण, रिसेप्शनकडे." },
    { eyebrow: "06 — बिल आणि पेमेंट", title: "दाराशीच बिल, सोयीच्या पद्धतीने." },
    { eyebrow: "07 — मालकांसाठी खास", title: "हाउसफुल्ल, समाधानी मालक." },
  ],
};

export const VOICEOVER_CAPTIONS: Record<StoryLanguage, Record<string, string>> = {
  en: Object.fromEntries(VOICEOVER_CUES.map((c) => [c.id, c.caption])),
  hi: {
    "vo-chaos-1":
      "हर रेस्टोरेंट एक वादे से शुरू होता है... कि आज की शाम किसी को सच में अपनापन महसूस होगा।",
    "vo-chaos-2":
      "पर जब भीड़ टूटती है और एक पर्ची खो जाती है, तो वो वादा कांपने लगता है—मेहमानों को लगता है कोई देख नहीं रहा।",
    "vo-chaos-3":
      "सबसे ज़्यादा चुभता है वो दरवाज़ा... जिसे बरसों की मेहनत से सजाया था, वहीं से उम्मीद लेकर आए लोग उलझकर लौटें।",
    "vo-qr":
      "फिर धीरे-धीरे सांस लौटती है... एक शांत मेज़, पहली नज़र, और ये भरोसा कि आज की रात अभी भी क़ीमती है।",
    "vo-tablet":
      "आपके लोग भागदौड़ छोड़कर आंखों से आंखें मिलाते हैं... वहीं, जहां असली मेहमाननवाज़ी धड़कती है।",
    "vo-kot":
      "किचन के पीछे का शोर सुकून में बदलने लगता है... डर की जगह लय, और हड़बड़ी की जगह फ़िक्र।",
    "vo-served":
      "जब थालियां मेज़ पर पहुंचती हैं, तो एक गहरी संतुष्टि उतर आती है... कुछ छूटा नहीं, कुछ अधूरा नहीं।",
    "vo-reception":
      "विदाई भी भारी नहीं लगती... घड़ी की तरफ़ झिझकती नज़र नहीं, बस एक प्यारी शाम का ठहरा हुआ अंत।",
    "vo-billing":
      "चौखट पर साफ़, सहज विदा—कैश, कार्ड, यूपीआई या दोस्तों में बंटा हुआ—और वैसी ही इज़्ज़त।",
    "vo-owner":
      "और जिसने ये सब खड़ा किया, उसके लिए... भरी हुई मेज़ें, शांत दिल, और हर रुपये का सुकून हाथ में।",
    "vo-outro": "बॉम्बे डेस्क। शहर को प्यार से खिलाने वाले हाथों के लिए।",
  },
  mr: {
    "vo-chaos-1":
      "प्रत्येक रेस्टॉरंटची सुरुवात एका वचनाने होते... की आजच्या संध्याकाळी कुणालातरी खरंच आपलं घर वाटेल.",
    "vo-chaos-2":
      "पण गर्दी उसळते आणि एखादी चिठ्ठी हरवते, तेव्हा ते वचन थरथरू लागतं—पाहुण्यांना विसरल्यासारखं वाटतं.",
    "vo-chaos-3":
      "सगळ्यात जास्त खटकतं ते दार... ज्यासाठी वर्षानुवर्षं कष्ट केले, तिथेच आपुलकीने आलेल्यांना अडखळावं लागतं.",
    "vo-qr":
      "मग हळूहळू श्वास मोकळा होतो... एक शांत टेबल, पहिली नजर, आणि हा विश्वास की आजची रात्र अजूनही जिवंत आहे.",
    "vo-tablet":
      "तुमची माणसं धावपळ सोडून नजरेला नजर भिडवतात... तिथेच जिथे खरं आतिथ्य श्वास घेतं.",
    "vo-kot":
      "स्वयंपाकघरामागचा गोंधळ शांततेत विरघळतो... भीतीऐवजी लय, आणि घाईऐवजी काळजी.",
    "vo-served":
      "ताटं टेबलावर येतात तेव्हा एक समाधानी शांतता पसरते... काहीही हरवलेलं नाही, काहीही अपुरं नाही.",
    "vo-reception":
      "निरोपही जड वाटत नाही... घड्याळाकडे चोरून पाहणं नाही, फक्त एका सुंदर आठवणीचा निवांत विराम.",
    "vo-billing":
      "दाराशीच साधा, स्पष्ट निरोप—रोख, कार्ड, यूपीआय किंवा मित्रांत विभागलेला—आणि तितकाच सन्मान.",
    "vo-owner":
      "आणि ज्याने हे सगळं उभं केलं त्याच्यासाठी... भरलेली टेबलं, शांत मनं, आणि प्रत्येक रुपयाचा विश्वास हातात.",
    "vo-outro": "बॉम्बे डेस्क. शहराला प्रेमाने खाऊ घालणाऱ्या हातांसाठी.",
  },
};

/**
 * Arrive + Hold keyframe pairs so the camera settles BEFORE every hero action peaks
 * (QR scan, Waiter tablet, KOT ding, Hot delivery, Door Reception billing, Happy Owner & Logo).
 */
export const CAMERA_KEYFRAMES: CameraKeyframe[] = [
  // 01A — Paper slips & wrong-table wasted walk
  {
    progress: 0.0,
    position: [4.95, 3.45, 3.08],
    target: [2.55, 1.02, 1.25],
    fov: 42,
  },
  {
    progress: 0.082,
    position: [4.45, 2.75, 2.95],
    target: [2.85, 1.02, 1.45],
    fov: 41,
  },
  // 01B — Standing diners + blind kitchen pass (6 steaming plates)
  {
    progress: 0.108,
    position: [0.85, 2.38, -0.35],
    target: [2.85, 1.18, -3.95],
    fov: 43,
  },
  {
    progress: 0.172,
    position: [1.45, 2.15, -1.45],
    target: [3.15, 1.25, -4.65],
    fov: 39,
  },
  // 01C — Front reception billing jam & 3 queued guests
  {
    progress: 0.198,
    position: [-1.85, 2.65, 1.75],
    target: [-5.05, 1.04, 3.78],
    fov: 42,
  },
  {
    progress: 0.256,
    position: [-2.15, 2.48, 1.95],
    target: [-5.08, 1.04, 3.85],
    fov: 41,
  },
  // 02A — Full uncropped 3/4 view of both diners, phone in hands, scan beam & QR tent
  {
    progress: 0.282,
    position: [5.15, 2.08, 2.65],
    target: [2.78, 1.14, 1.76],
    fov: 41,
  },
  {
    progress: 0.35,
    position: [4.88, 1.98, 2.52],
    target: [2.78, 1.14, 1.74],
    fov: 40,
  },
  // 02B — Waiter tablet order at Table B (front 3/4 view of raised tablet, clear of Table C)
  {
    progress: 0.372,
    position: [1.38, 2.06, 3.26],
    target: [0.45, 1.14, 1.52],
    fov: 41,
  },
  {
    progress: 0.43,
    position: [1.18, 2.0, 3.16],
    target: [0.42, 1.14, 1.5],
    fov: 40,
  },
  // 03 — Kitchen KOT bell ding, live KDS tickets & chef firing
  {
    progress: 0.452,
    position: [2.02, 1.92, -2.05],
    target: [3.08, 1.34, -4.75],
    fov: 38,
  },
  {
    progress: 0.572,
    position: [2.52, 1.96, -2.25],
    target: [3.15, 1.28, -4.65],
    fov: 39,
  },
  // 04 — Runner pickup, clean express run & hot delivery to Table C
  {
    progress: 0.605,
    position: [5.25, 2.15, -1.75],
    target: [3.82, 1.15, -2.65],
    fov: 41,
  },
  {
    progress: 0.665,
    position: [5.12, 2.15, 0.65],
    target: [3.72, 1.1, 1.38],
    fov: 41,
  },
  {
    progress: 0.692,
    position: [4.08, 1.82, 2.78],
    target: [2.82, 1.0, 1.72],
    fov: 39,
  },
  {
    progress: 0.735,
    position: [3.85, 1.86, 2.82],
    target: [2.82, 1.0, 1.72],
    fov: 39,
  },
  // 05 — Guest stands up & walks to front-door Reception Desk
  {
    progress: 0.768,
    position: [1.15, 2.32, 1.65],
    target: [2.45, 1.05, 2.45],
    fov: 41,
  },
  {
    progress: 0.822,
    position: [-1.55, 2.42, 1.55],
    target: [-3.85, 1.05, 3.35],
    fov: 42,
  },
  // 06 — Full two-shot: Customer (left) + Bill/Cash/Card/UPI (center) + Reception Cashier (right)
  {
    progress: 0.86,
    position: [-2.18, 2.02, 3.26],
    target: [-4.78, 1.14, 3.32],
    fov: 42,
  },
  {
    progress: 0.94,
    position: [-2.12, 1.98, 3.3],
    target: [-4.78, 1.14, 3.34],
    fov: 42,
  },
  // 07A — Uncropped medium shot: smiling Owner holding unobstructed Bombay Desk mobile
  {
    progress: 0.954,
    position: [-0.42, 1.72, 2.74],
    target: [-2.4, 1.14, 2.93],
    fov: 38,
  },
  {
    progress: 0.976,
    position: [-0.52, 1.7, 2.76],
    target: [-2.4, 1.14, 2.93],
    fov: 38,
  },
  // 07B — Warm wide diorama pull-out behind the Bombay Desk Logo finale card
  {
    progress: 1.0,
    position: [11.5, 8.2, 12.6],
    target: [-1.0, 0.35, 0.45],
    fov: 38,
  },
];

export const LIGHTING_KEYFRAMES: LightingKeyframe[] = [
  {
    progress: 0.0,
    ambientIntensity: 0.16,
    ambientColor: "#bcc8d2",
    keyIntensity: 2.15,
    keyColor: "#ffb07d",
    fillIntensity: 0.54,
    fillColor: "#728ea8",
    heatLampIntensity: 4.8,
    fogColor: "#121315",
  },
  {
    progress: 0.255,
    ambientIntensity: 0.17,
    ambientColor: "#c0cad4",
    keyIntensity: 2.2,
    keyColor: "#ffb484",
    fillIntensity: 0.52,
    fillColor: "#7894ae",
    heatLampIntensity: 4.6,
    fogColor: "#131416",
  },
  {
    progress: 0.305,
    ambientIntensity: 0.35,
    ambientColor: "#e6efe7",
    keyIntensity: 2.98,
    keyColor: "#ffe4be",
    fillIntensity: 0.54,
    fillColor: "#81b58e",
    heatLampIntensity: 1.4,
    fogColor: "#1a221c",
  },
  {
    progress: 0.51,
    ambientIntensity: 0.32,
    ambientColor: "#f0e6d2",
    keyIntensity: 3.05,
    keyColor: "#ffe2b8",
    fillIntensity: 0.46,
    fillColor: "#9ec4aa",
    heatLampIntensity: 2.15,
    fogColor: "#1c221b",
  },
  {
    progress: 0.7,
    ambientIntensity: 0.36,
    ambientColor: "#f4e6cf",
    keyIntensity: 3.05,
    keyColor: "#ffe0b2",
    fillIntensity: 0.44,
    fillColor: "#b8d0bd",
    heatLampIntensity: 1.35,
    fogColor: "#1d221b",
  },
  {
    progress: 0.9,
    ambientIntensity: 0.36,
    ambientColor: "#ebe9de",
    keyIntensity: 3.0,
    keyColor: "#ffe6c4",
    fillIntensity: 0.52,
    fillColor: "#98c2a3",
    heatLampIntensity: 1.25,
    fogColor: "#1b221c",
  },
  {
    progress: 0.96,
    ambientIntensity: 0.42,
    ambientColor: "#f8ecd6",
    keyIntensity: 3.25,
    keyColor: "#ffe5bd",
    fillIntensity: 0.52,
    fillColor: "#b8d6bd",
    heatLampIntensity: 1.25,
    fogColor: "#1d241c",
  },
  {
    progress: 1.0,
    ambientIntensity: 0.4,
    ambientColor: "#f6e8d1",
    keyIntensity: 3.15,
    keyColor: "#ffe2b8",
    fillIntensity: 0.48,
    fillColor: "#bed4c1",
    heatLampIntensity: 1.25,
    fogColor: "#1d231c",
  },
];