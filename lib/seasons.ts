/**
 * Temporadas visuales de las pantallas de acceso (login, registro y recuperación).
 *
 * Este archivo es "puro": solo contiene datos y una función que decide la temporada
 * según una fecha. No usa APIs de servidor ni de navegador, así que puede importarse
 * desde cualquier componente.
 */

export type SeasonId =
  | "christmas"
  | "newyear"
  | "valentine"
  | "friendship"
  | "halloween"
  | "winter"
  | "spring"
  | "summer"
  | "autumn";

export type ParticleShape =
  | "snow"
  | "confetti"
  | "heart"
  | "leaf"
  | "petal"
  | "sparkle"
  | "star"
  | "orb"
  | "bat";

/** Cómo se mueven las partículas de fondo: caen, suben o flotan de lado a lado. */
export type ParticleMotion = "fall" | "rise" | "drift";

export type ParticleKind = {
  shape: ParticleShape;
  colors: string[];
  /** Peso relativo: un peso 4 aparece cuatro veces más que un peso 1. */
  weight: number;
};

export type MascotShape = "blob" | "snowman" | "pumpkin";

export type MascotAccessory =
  | "santa-hat"
  | "party-hat"
  | "heart-antennae"
  | "bow"
  | "witch-hat"
  | "beanie"
  | "flower"
  | "sunhat"
  | "leaf";

export type MascotLook = {
  shape: MascotShape;
  accessory: MascotAccessory | null;
  body: string;
  shade: string;
  cheek: string;
  hands: string;
  accent: string;
};

export type SeasonTheme = {
  id: SeasonId;
  label: string;
  emoji: string;
  greeting: string;
  /** Tres colores translúcidos para las manchas de luz del fondo. */
  backdrop: [string, string, string];
  accentFrom: string;
  accentTo: string;
  /** Versión suave del color principal para sombras y anillos de foco. */
  accentSoft: string;
  particles: {
    motion: ParticleMotion;
    density: number;
    kinds: ParticleKind[];
  };
  celebration: ParticleKind[];
  mascot: MascotLook;
};

export const SEASON_THEMES: Record<SeasonId, SeasonTheme> = {
  christmas: {
    id: "christmas",
    label: "Temporada navideña",
    emoji: "🎄",
    greeting: "¡Felices fiestas!",
    backdrop: [
      "rgba(220, 38, 38, 0.14)",
      "rgba(22, 163, 74, 0.14)",
      "rgba(250, 204, 21, 0.10)",
    ],
    accentFrom: "#dc2626",
    accentTo: "#15803d",
    accentSoft: "rgba(220, 38, 38, 0.24)",
    particles: {
      motion: "fall",
      density: 1.15,
      kinds: [
        { shape: "snow", colors: ["#ffffff", "#f1f5f9", "#e0f2fe"], weight: 8 },
        { shape: "sparkle", colors: ["#facc15", "#fde047"], weight: 1 },
      ],
    },
    celebration: [
      { shape: "confetti", colors: ["#dc2626", "#16a34a", "#facc15", "#ffffff"], weight: 5 },
      { shape: "star", colors: ["#facc15"], weight: 2 },
      { shape: "snow", colors: ["#ffffff"], weight: 2 },
    ],
    mascot: {
      shape: "snowman",
      accessory: "santa-hat",
      body: "#ffffff",
      shade: "#cbd5e1",
      cheek: "#fda4af",
      hands: "#dc2626",
      accent: "#dc2626",
    },
  },
  newyear: {
    id: "newyear",
    label: "Año Nuevo",
    emoji: "🎆",
    greeting: "¡Feliz Año Nuevo!",
    backdrop: [
      "rgba(234, 179, 8, 0.15)",
      "rgba(124, 58, 237, 0.15)",
      "rgba(14, 165, 233, 0.10)",
    ],
    accentFrom: "#ca8a04",
    accentTo: "#7c3aed",
    accentSoft: "rgba(124, 58, 237, 0.24)",
    particles: {
      motion: "fall",
      density: 0.95,
      kinds: [
        { shape: "confetti", colors: ["#facc15", "#a78bfa", "#38bdf8", "#f472b6"], weight: 4 },
        { shape: "sparkle", colors: ["#fde047", "#fef08a"], weight: 2 },
      ],
    },
    celebration: [
      { shape: "confetti", colors: ["#facc15", "#a78bfa", "#38bdf8", "#f472b6"], weight: 5 },
      { shape: "sparkle", colors: ["#fde047"], weight: 3 },
    ],
    mascot: {
      shape: "blob",
      accessory: "party-hat",
      body: "#ddd6fe",
      shade: "#a78bfa",
      cheek: "#f9a8d4",
      hands: "#c4b5fd",
      accent: "#7c3aed",
    },
  },
  valentine: {
    id: "valentine",
    label: "San Valentín",
    emoji: "💘",
    greeting: "Hecho con cariño para ti",
    backdrop: [
      "rgba(244, 63, 94, 0.15)",
      "rgba(236, 72, 153, 0.13)",
      "rgba(251, 113, 133, 0.10)",
    ],
    accentFrom: "#e11d48",
    accentTo: "#db2777",
    accentSoft: "rgba(225, 29, 72, 0.24)",
    particles: {
      motion: "rise",
      density: 0.8,
      kinds: [
        { shape: "heart", colors: ["#fb7185", "#f43f5e", "#f9a8d4"], weight: 5 },
        { shape: "sparkle", colors: ["#fda4af"], weight: 1 },
      ],
    },
    celebration: [
      { shape: "heart", colors: ["#f43f5e", "#fb7185", "#f9a8d4"], weight: 5 },
      { shape: "confetti", colors: ["#fda4af", "#ffffff"], weight: 2 },
    ],
    mascot: {
      shape: "blob",
      accessory: "heart-antennae",
      body: "#fbcfe8",
      shade: "#f472b6",
      cheek: "#fb7185",
      hands: "#f9a8d4",
      accent: "#e11d48",
    },
  },
  friendship: {
    id: "friendship",
    label: "Amor y Amistad",
    emoji: "💛",
    greeting: "¡Feliz mes del Amor y la Amistad!",
    backdrop: [
      "rgba(245, 158, 11, 0.16)",
      "rgba(251, 113, 133, 0.13)",
      "rgba(45, 212, 191, 0.10)",
    ],
    accentFrom: "#f59e0b",
    accentTo: "#f43f5e",
    accentSoft: "rgba(245, 158, 11, 0.26)",
    particles: {
      motion: "rise",
      density: 0.85,
      kinds: [
        { shape: "heart", colors: ["#fbbf24", "#fb7185", "#f97316"], weight: 3 },
        { shape: "star", colors: ["#facc15", "#2dd4bf"], weight: 2 },
      ],
    },
    celebration: [
      { shape: "heart", colors: ["#fbbf24", "#fb7185"], weight: 3 },
      { shape: "star", colors: ["#facc15", "#2dd4bf"], weight: 2 },
      { shape: "confetti", colors: ["#f97316", "#fde68a", "#5eead4"], weight: 3 },
    ],
    mascot: {
      shape: "blob",
      accessory: "bow",
      body: "#fde68a",
      shade: "#f59e0b",
      cheek: "#fb7185",
      hands: "#fcd34d",
      accent: "#f43f5e",
    },
  },
  halloween: {
    id: "halloween",
    label: "Halloween",
    emoji: "🎃",
    greeting: "¿Truco o trato?",
    backdrop: [
      "rgba(249, 115, 22, 0.17)",
      "rgba(126, 34, 206, 0.17)",
      "rgba(34, 197, 94, 0.08)",
    ],
    accentFrom: "#ea580c",
    accentTo: "#7e22ce",
    accentSoft: "rgba(234, 88, 12, 0.26)",
    particles: {
      motion: "drift",
      density: 0.75,
      kinds: [
        { shape: "bat", colors: ["#3b0764", "#1e1b4b"], weight: 2 },
        { shape: "orb", colors: ["#fb923c", "#facc15", "#a855f7"], weight: 3 },
      ],
    },
    celebration: [
      { shape: "confetti", colors: ["#f97316", "#a855f7", "#22c55e"], weight: 4 },
      { shape: "orb", colors: ["#fb923c", "#facc15"], weight: 2 },
      { shape: "bat", colors: ["#3b0764"], weight: 1 },
    ],
    mascot: {
      shape: "pumpkin",
      accessory: "witch-hat",
      body: "#fb923c",
      shade: "#c2410c",
      cheek: "#fde68a",
      hands: "#fdba74",
      accent: "#6b21a8",
    },
  },
  winter: {
    id: "winter",
    label: "Invierno",
    emoji: "❄️",
    greeting: "Abrígate y entra calientito",
    backdrop: [
      "rgba(56, 189, 248, 0.15)",
      "rgba(99, 102, 241, 0.13)",
      "rgba(148, 163, 184, 0.12)",
    ],
    accentFrom: "#0284c7",
    accentTo: "#4f46e5",
    accentSoft: "rgba(2, 132, 199, 0.24)",
    particles: {
      motion: "fall",
      density: 1,
      kinds: [
        { shape: "snow", colors: ["#ffffff", "#e0f2fe", "#f1f5f9"], weight: 6 },
        { shape: "sparkle", colors: ["#7dd3fc"], weight: 1 },
      ],
    },
    celebration: [
      { shape: "snow", colors: ["#ffffff", "#e0f2fe"], weight: 3 },
      { shape: "confetti", colors: ["#38bdf8", "#818cf8", "#ffffff"], weight: 4 },
      { shape: "sparkle", colors: ["#7dd3fc"], weight: 2 },
    ],
    mascot: {
      shape: "blob",
      accessory: "beanie",
      body: "#e0f2fe",
      shade: "#7dd3fc",
      cheek: "#fda4af",
      hands: "#bae6fd",
      accent: "#4f46e5",
    },
  },
  spring: {
    id: "spring",
    label: "Primavera",
    emoji: "🌸",
    greeting: "Hoy todo florece",
    backdrop: [
      "rgba(74, 222, 128, 0.14)",
      "rgba(244, 114, 182, 0.13)",
      "rgba(250, 204, 21, 0.08)",
    ],
    accentFrom: "#059669",
    accentTo: "#db2777",
    accentSoft: "rgba(5, 150, 105, 0.22)",
    particles: {
      motion: "fall",
      density: 0.85,
      kinds: [
        { shape: "petal", colors: ["#f9a8d4", "#fbcfe8", "#fda4af"], weight: 5 },
        { shape: "leaf", colors: ["#86efac", "#4ade80"], weight: 1 },
      ],
    },
    celebration: [
      { shape: "petal", colors: ["#f9a8d4", "#fbcfe8"], weight: 4 },
      { shape: "confetti", colors: ["#34d399", "#f472b6", "#fde047"], weight: 4 },
    ],
    mascot: {
      shape: "blob",
      accessory: "flower",
      body: "#bbf7d0",
      shade: "#4ade80",
      cheek: "#f9a8d4",
      hands: "#86efac",
      accent: "#db2777",
    },
  },
  summer: {
    id: "summer",
    label: "Verano",
    emoji: "☀️",
    greeting: "Días brillantes por delante",
    backdrop: [
      "rgba(250, 204, 21, 0.17)",
      "rgba(6, 182, 212, 0.13)",
      "rgba(251, 146, 60, 0.10)",
    ],
    accentFrom: "#f59e0b",
    accentTo: "#0891b2",
    accentSoft: "rgba(8, 145, 178, 0.24)",
    particles: {
      motion: "drift",
      density: 0.8,
      kinds: [
        { shape: "sparkle", colors: ["#fde047", "#fbbf24"], weight: 3 },
        { shape: "orb", colors: ["#67e8f9", "#fdba74"], weight: 2 },
      ],
    },
    celebration: [
      { shape: "confetti", colors: ["#fbbf24", "#22d3ee", "#fb923c"], weight: 5 },
      { shape: "sparkle", colors: ["#fde047"], weight: 3 },
    ],
    mascot: {
      shape: "blob",
      accessory: "sunhat",
      body: "#fef08a",
      shade: "#facc15",
      cheek: "#fb923c",
      hands: "#fde047",
      accent: "#0891b2",
    },
  },
  autumn: {
    id: "autumn",
    label: "Otoño",
    emoji: "🍂",
    greeting: "Una temporada para renovarse",
    backdrop: [
      "rgba(234, 88, 12, 0.15)",
      "rgba(180, 83, 9, 0.13)",
      "rgba(250, 204, 21, 0.10)",
    ],
    accentFrom: "#c2410c",
    accentTo: "#b45309",
    accentSoft: "rgba(194, 65, 12, 0.24)",
    particles: {
      motion: "fall",
      density: 0.85,
      kinds: [
        { shape: "leaf", colors: ["#ea580c", "#d97706", "#b45309", "#facc15"], weight: 6 },
      ],
    },
    celebration: [
      { shape: "leaf", colors: ["#ea580c", "#d97706", "#facc15"], weight: 4 },
      { shape: "confetti", colors: ["#fb923c", "#fde047", "#a16207"], weight: 4 },
    ],
    mascot: {
      shape: "blob",
      accessory: "leaf",
      body: "#fed7aa",
      shade: "#fb923c",
      cheek: "#fca5a5",
      hands: "#fdba74",
      accent: "#b45309",
    },
  },
};

/** Apariencia neutra de la mascota mientras el navegador calcula la temporada. */
export const NEUTRAL_MASCOT: MascotLook = {
  shape: "blob",
  accessory: null,
  body: "#ede9fe",
  shade: "#c4b5fd",
  cheek: "#f9a8d4",
  hands: "#ddd6fe",
  accent: "#7c3aed",
};

/**
 * Decide la temporada para una fecha (calendario del hemisferio norte para las estaciones).
 * Las fechas festivas tienen prioridad sobre las estaciones:
 *  - Navidad: 1 al 26 de diciembre
 *  - Año Nuevo: 27 de diciembre al 6 de enero
 *  - San Valentín: todo febrero
 *  - Amor y Amistad: todo septiembre
 *  - Halloween: todo octubre
 *  - Invierno: 7 al 31 de enero y 1 al 19 de marzo
 *  - Primavera: 20 de marzo al 20 de junio
 *  - Verano: 21 de junio al 31 de agosto
 *  - Otoño: noviembre
 */
export function getSeasonForDate(date: Date): SeasonId {
  const month = date.getMonth() + 1;
  const day = date.getDate();

  if (month === 12 && day <= 26) return "christmas";
  if ((month === 12 && day >= 27) || (month === 1 && day <= 6)) return "newyear";
  if (month === 2) return "valentine";
  if (month === 9) return "friendship";
  if (month === 10) return "halloween";
  if (month === 1 || (month === 3 && day < 20)) return "winter";
  if (month === 3 || month === 4 || month === 5 || (month === 6 && day < 21)) {
    return "spring";
  }
  if (month === 6 || month === 7 || month === 8) return "summer";
  return "autumn";
}
