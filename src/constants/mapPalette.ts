export interface ColorTheme {
  id: string;
  label: string;
  accent: string;
  scale: [string, string, string, string, string];
}

export const MAP_SURFACE_PALETTE = {
  // Fundo externo escuro-azulado profundo para fazer as cores neon saltarem
  viewportBg: "radial-gradient(circle at 50% 45%, #0c2442 0%, #040d1a 100%)",
  // Oceano azul cobalto/elétrico bem saturado
  oceanStart: "#0084ff",
  oceanMid: "#0062cc",
  oceanEnd: "#172554",
  oceanStroke: "#38bdf8",
  // Grade geográfica sutil para não competir com os países vibrantes
  graticuleStroke: "#7dd3fc",
  // Fronteira escura nítida para separar países vizinhos saturados
  countryStroke: "#0f172a",
  countryHoverStroke: "#ffffff",
  countrySelectedStroke: "#ffffff",
  defaultLand: "#f8fafc",
} as const;

export const COLOR_THEMES: ColorTheme[] = [
  {
    id: "neutral",
    label: "Base Clean",
    accent: "#0084ff",
    scale: ["#ffffff", "#f1f5f9", "#e2e8f0", "#cbd5e1", "#94a3b8"],
  },
  {
    id: "solar",
    label: "Calor & Crise",
    accent: "#ff1e56",
    // Amarelo vivo -> Dourado -> Laranja elétrico -> Vermelho coral -> Magenta neon
    scale: ["#fef08a", "#fde047", "#ff9f1c", "#ff3b30", "#e11d48"],
  },
  {
    id: "emerald",
    label: "Florestas & Vida",
    accent: "#00c853",
    // Lima vibrante -> Verde menta vivo -> Verde esmeralda -> Verde bandeira -> Turquesa profundo
    scale: ["#d9f99d", "#86efac", "#22c55e", "#00b86b", "#0d9488"],
  },
  {
    id: "electric",
    label: "Energia & Clima",
    accent: "#9333ea",
    // Amarelo solar -> Rosa choque -> Magenta -> Roxo elétrico -> Índigo vibrante
    scale: ["#fde047", "#ff6bcb", "#e879f9", "#a855f7", "#6d28d9"],
  },
];