export interface GlobalCause {
  id: string;
  label: string;
  tagline: string;
  accent: string;
  scale: [string, string, string, string, string];
  iconPaths: string[];
  metricsPool: [string, string, string, string, string];
}

export const GLOBAL_CAUSES: GlobalCause[] = [
  {
    id: "clean-water",
    label: "Água Limpa",
    tagline: "Acesso à água potável e saneamento básico",
    accent: "#06b6d4",
    // Ciano luminoso -> Turquesa -> Índigo -> Violeta -> Magenta crítico (alto contraste sobre o mar)
    scale: ["#a5f3fc", "#22d3ee", "#6366f1", "#9333ea", "#e11d48"],
    iconPaths: [
      "M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z",
    ],
    metricsPool: [
      "98% da população com água tratada",
      "86% de acesso à água limpa",
      "24% sem saneamento básico adequado",
      "43% sem acesso seguro à água",
      "61% em escassez hídrica severa",
    ],
  },
  {
    id: "zero-hunger",
    label: "Fim da Fome",
    tagline: "Combate à fome e segurança alimentar",
    accent: "#f97316",
    scale: ["#fef08a", "#fde047", "#fb923c", "#f97316", "#c2410c"],
    iconPaths: [
      "M3 11h18a9 9 0 0 1-18 0Z",
      "M12 3v4",
      "M8 4v3",
      "M16 4v3",
    ],
    metricsPool: [
      "Segurança alimentar consolidada",
      "5% em vulnerabilidade nutricional",
      "16% com insegurança alimentar moderada",
      "31% enfrentando escassez de alimentos",
      "49% em crise aguda de nutrição",
    ],
  },
  {
    id: "forests-nature",
    label: "Florestas Vivas",
    tagline: "Preservação de matas e combate ao desmatamento",
    accent: "#16a34a",
    scale: ["#d9f99d", "#86efac", "#22c55e", "#16a34a", "#14532d"],
    iconPaths: [
      "M12 3L5 12h4l-3 6h12l-3-6h4L12 3z",
      "M12 18v3",
    ],
    metricsPool: [
      "91% da cobertura nativa protegida",
      "73% de áreas florestais estáveis",
      "-7% de perda florestal na década",
      "-21% de matas nativas reduzidas",
      "-36% de desmatamento acelerado",
    ],
  },
  {
    id: "climate-heat",
    label: "Clima & Calor",
    tagline: "Ondas de calor, secas e eventos extremos",
    accent: "#e11d48",
    scale: ["#fef08a", "#fde047", "#ff9f1c", "#ff3b30", "#e11d48"],
    iconPaths: [
      "M12 2v2",
      "M12 20v2",
      "m4.93 4.93 1.41 1.41",
      "m17.66 17.66 1.41 1.41",
      "M2 12h2",
      "M20 12h2",
      "m6.34 17.66-1.41 1.41",
      "m19.07 4.93-1.41 1.41",
      "M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10z",
    ],
    metricsPool: [
      "+0.7°C acima da média histórica",
      "13% da população em alerta térmico",
      "29% expostos a secas sazonais",
      "44% sob ondas de calor frequentes",
      "67% em risco climático extremo",
    ],
  },
  {
    id: "clean-energy",
    label: "Energia Limpa",
    tagline: "Transição para energia solar, eólica e renovável",
    accent: "#eab308",
    scale: ["#fef9c3", "#fde047", "#facc15", "#eab308", "#a16207"],
    iconPaths: [
      "M13 2L3 14h9l-1 8 10-12h-9l1-8z",
    ],
    metricsPool: [
      "84% de energia renovável na rede",
      "61% em transição energética limpa",
      "38% de fontes limpas na matriz",
      "72% dependentes de combustíveis fósseis",
      "89% com alta emissão energética",
    ],
  },
  {
    id: "education-all",
    label: "Educação",
    tagline: "Acesso à escola e alfabetização para todos",
    accent: "#7c3aed",
    scale: ["#ede9fe", "#c4b5fd", "#a78bfa", "#7c3aed", "#4c1d95"],
    iconPaths: [
      "M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z",
      "M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z",
    ],
    metricsPool: [
      "99% de escolarização básica ativa",
      "91% de conclusão no ensino médio",
      "14% de jovens fora da escola",
      "29% com déficit de alfabetização",
      "48% sem acesso ao ensino básico",
    ],
  },
  {
    id: "health-care",
    label: "Saúde Básica",
    tagline: "Hospitais, vacinas e atendimento médico essencial",
    accent: "#ec4899",
    scale: ["#fce7f3", "#f9a8d4", "#f472b6", "#ec4899", "#9d174d"],
    iconPaths: [
      "M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z",
    ],
    metricsPool: [
      "Cobertura médica universal ativa",
      "82% com acesso a atendimento básico",
      "26% sem cobertura hospitalar próxima",
      "45% com escassez de médicos locais",
      "68% em vulnerabilidade sanitária",
    ],
  },
  {
    id: "peace-freedom",
    label: "Paz & Liberdade",
    tagline: "Segurança no dia a dia, paz e liberdade de expressão",
    accent: "#4f46e5",
    scale: ["#e0e7ff", "#a5b4fc", "#818cf8", "#4f46e5", "#312e81"],
    iconPaths: [
      "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z",
      "m9 12 2 2 4-4",
    ],
    metricsPool: [
      "País seguro e com liberdades civis garantidas",
      "Estabilidade social com alertas pontuais",
      "Restrições moderadas à liberdade de expressão",
      "Alta tensão civil e insegurança regional",
      "Conflito ativo e restrição grave de liberdades",
    ],
  },
  {
    id: "wildlife-care",
    label: "Animais & Fauna",
    tagline: "Proteção de espécies ameaçadas e habitats naturais",
    accent: "#d97706",
    scale: ["#fef3c7", "#fcd34d", "#fbbf24", "#d97706", "#78350f"],
    iconPaths: [
      "M11 4a2 2 0 1 0 0 4 2 2 0 0 0 0-4z",
      "M5 8a2 2 0 1 0 0 4 2 2 0 0 0 0-4z",
      "M17 8a2 2 0 1 0 0 4 2 2 0 0 0 0-4z",
      "M12 13c-3.5 0-6 2.5-6 5 0 1.5 1.2 2.5 3 2.5 1.5 0 2-.5 3-.5s1.5.5 3 .5c1.8 0 3-1 3-2.5 0-2.5-2.5-5-6-5z",
    ],
    metricsPool: [
      "Fauna nativa com populações estáveis",
      "Corredores ecológicos em expansão",
      "12% das espécies nativas em alerta",
      "28% da fauna sob perda de habitat",
      "46% de espécies em risco de extinção",
    ],
  },
  {
    id: "safe-shelter",
    label: "Moradia Digna",
    tagline: "Abrigo seguro, saneamento e cidades inclusivas",
    accent: "#4f46e5",
    scale: ["#e0e7ff", "#a5b4fc", "#818cf8", "#4f46e5", "#312e81"],
    iconPaths: [
      "M3 10.5L12 3l9 7.5",
      "M5 9.5V20h14V9.5",
      "M9 20v-6h6v6",
    ],
    metricsPool: [
      "96% com moradia estruturada e segura",
      "84% com acesso urbano regularizado",
      "19% em áreas de vulnerabilidade urbana",
      "35% sem infraestrutura habitacional",
      "54% em déficit habitacional severo",
    ],
  },
];