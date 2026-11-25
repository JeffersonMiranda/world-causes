import type { TrendDirection } from "../utils/countryQuickInfo";

export interface CountryMetricItem {
  label: string;
  value: string;
  source: string;
}

export interface CountryActionOrg {
  name: string;
  focus: string;
  url: string;
}

export interface CountryCauseRecord {
  isoNumeric: string;
  namePt: string;
  level: 0 | 1 | 2 | 3 | 4; // 0 = melhor acesso, 4 = maior déficit
  headlineMetric: string;
  trend: TrendDirection;
  isTrending?: boolean;
  summary: string;
  metrics: CountryMetricItem[];
  organizations: CountryActionOrg[];
}

// Códigos numéricos ISO 3166-1 presentes no world-atlas/countries-110m.json
export const SOUTH_AMERICA_WATER_DATA: Record<string, CountryCauseRecord> = {
  "152": {
    isoNumeric: "152",
    namePt: "Chile",
    level: 0,
    headlineMetric: "99% com água tratada e encanada",
    trend: "improving",
    summary:
      "O Chile possui a maior cobertura de água potável gerenciada com segurança da América do Sul nas áreas urbanas, embora comunidades rurais no norte árido ainda enfrentem escassez hídrica sazonal.",
    metrics: [
      { label: "Água segura", value: "99,1%", source: "OMS / UNICEF JMP" },
      { label: "Saneamento básico", value: "97,8%", source: "Banco Mundial" },
      { label: "Desafio principal", value: "Secas rurais", source: "MOP Chile" },
    ],
    organizations: [
      {
        name: "Fundación Amulén",
        focus: "Soluções de acesso à água em comunidades rurais isoladas do Chile",
        url: "https://www.fundacionamulen.cl",
      },
    ],
  },
  "858": {
    isoNumeric: "858",
    namePt: "Uruguai",
    level: 0,
    headlineMetric: "98% da população com água potável",
    trend: "stable",
    summary:
      "Com forte infraestrutura pública de saneamento, o Uruguai garante água tratada à quase totalidade da população, concentrando esforços na proteção de bacias hidrográficas contra estiagens.",
    metrics: [
      { label: "Água segura", value: "98,4%", source: "OMS / UNICEF JMP" },
      { label: "Rede urbana", value: "99,5%", source: "OSE Uruguai" },
      { label: "Saneamento seguro", value: "96,2%", source: "ONU Água" },
    ],
    organizations: [
      {
        name: "Water.org América Latina",
        focus: "Microfinanciamento para conexões residenciais de água e saneamento",
        url: "https://water.org",
      },
    ],
  },
  "032": {
    isoNumeric: "032",
    namePt: "Argentina",
    level: 1,
    headlineMetric: "94% com acesso à rede de água limpa",
    trend: "improving",
    summary:
      "A grande maioria da população argentina tem acesso à água tratada, mas periferias de grandes centros e áreas rurais do norte ainda dependem de poços sem tratamento contínuo.",
    metrics: [
      { label: "Acesso básico", value: "94,3%", source: "OMS / UNICEF JMP" },
      { label: "Sem rede encanada", value: "~2,6 milhões", source: "INDEC / Banco Mundial" },
      { label: "Saneamento", value: "89,1%", source: "UNICEF" },
    ],
    organizations: [
      {
        name: "Proyecto Agua Segura",
        focus: "Filtros microbiológicos e educação hídrica em escolas rurais",
        url: "https://aguasegura.com.ar",
      },
    ],
  },
  "076": {
    isoNumeric: "076",
    namePt: "Brasil",
    level: 2,
    headlineMetric: "33 milhões sem acesso à água tratada",
    trend: "improving",
    isTrending: true,
    summary:
      "Apesar de deter cerca de 12% da água doce superficial do planeta, o Brasil enfrenta forte desigualdade regional: o acesso é quase universal no Sudeste, mas milhões no Norte e no Semiárido ainda carecem de abastecimento regular.",
    metrics: [
      { label: "Sem água tratada", value: "33 milhões", source: "Sistema Nacional (SNIS)" },
      { label: "Água segura", value: "87,5%", source: "OMS / UNICEF JMP" },
      { label: "Sem coleta de esgoto", value: "90 milhões", source: "Instituto Trata Brasil" },
    ],
    organizations: [
      {
        name: "ASA — Articulação Semiárido Brasileiro",
        focus: "Construção de cisternas de captação de água da chuva para famílias rurais",
        url: "https://www.asabrasil.org.br",
      },
      {
        name: "Instituto Trata Brasil",
        focus: "Monitoramento e mobilização pela universalização do saneamento",
        url: "https://tratabrasil.org.br",
      },
    ],
  },
  "170": {
    isoNumeric: "170",
    namePt: "Colômbia",
    level: 2,
    headlineMetric: "79% com água gerenciada com segurança",
    trend: "improving",
    summary:
      "As grandes cidades colombianas contam com sistemas modernos de abastecimento, enquanto zonas rurais e regiões costeiras do Pacífico sofrem com infraestrutura precária e contaminação de rios.",
    metrics: [
      { label: "Água segura", value: "79,2%", source: "OMS / UNICEF JMP" },
      { label: "Déficit rural", value: "41% sem rede", source: "Banco Mundial" },
      { label: "Saneamento básico", value: "84,6%", source: "UNICEF" },
    ],
    organizations: [
      {
        name: "WaterAid Colômbia",
        focus: "Sistemas comunitários de água limpa em La Guajira e zonas rurais",
        url: "https://www.wateraid.org",
      },
    ],
  },
  "218": {
    isoNumeric: "218",
    namePt: "Equador",
    level: 2,
    headlineMetric: "76% com água segura; gap na zona rural",
    trend: "stable",
    summary:
      "O Equador avançou na cobertura urbana, mas comunidades andinas e amazônicas ainda enfrentam desafios de qualidade microbiológica na água distribuída.",
    metrics: [
      { label: "Água segura", value: "76,4%", source: "OMS / UNICEF JMP" },
      { label: "Cobertura urbana", value: "88,9%", source: "INEC Equador" },
      { label: "Cobertura rural", value: "54,1%", source: "UNICEF" },
    ],
    organizations: [
      {
        name: "Fundación Avina",
        focus: "Gestão comunitária de água e proteção de nascentes andinas",
        url: "https://www.avina.net",
      },
    ],
  },
  "600": {
    isoNumeric: "600",
    namePt: "Paraguai",
    level: 2,
    headlineMetric: "74% com água tratada; expansão de redes",
    trend: "improving",
    summary:
      "O Paraguai tem ampliado rapidamente o acesso básico por meio de juntas comunitárias de saneamento, mas ainda precisa expandir o tratamento contínuo fora da Grande Assunção.",
    metrics: [
      { label: "Água segura", value: "74,1%", source: "OMS / UNICEF JMP" },
      { label: "Acesso básico", value: "95,2%", source: "Banco Mundial" },
      { label: "Saneamento seguro", value: "61,8%", source: "UNICEF" },
    ],
    organizations: [
      {
        name: "Habitat para la Humanidad Paraguay",
        focus: "Conexões domiciliares de água potável e banheiros seguros",
        url: "https://www.habitat.org.py",
      },
    ],
  },
  "604": {
    isoNumeric: "604",
    namePt: "Peru",
    level: 3,
    headlineMetric: "57% com água segura; 3M sem rede",
    trend: "worsening",
    isTrending: true,
    summary:
      "Mais de 3 milhões de peruanos ainda não têm acesso à rede pública de água, especialmente nas encostas áridas de Lima e em vilarejos isolados dos Andes e da Amazônia.",
    metrics: [
      { label: "Água segura", value: "57,3%", source: "OMS / UNICEF JMP" },
      { label: "Sem rede pública", value: "3,1 milhões", source: "INEI Peru" },
      { label: "Cobertura rural", value: "26,4% segura", source: "UNICEF" },
    ],
    organizations: [
      {
        name: "Water.org Peru",
        focus: "Acesso a água encanada e saneamento em periferias urbanas",
        url: "https://water.org/our-impact/where-we-work/peru/",
      },
    ],
  },
  "068": {
    isoNumeric: "068",
    namePt: "Bolívia",
    level: 3,
    headlineMetric: "62% com água segura; pressão glacial",
    trend: "stable",
    summary:
      "O recuo das geleiras andinas ameaça o abastecimento de cidades como La Paz e El Alto, agravando o déficit histórico de saneamento nas comunidades rurais do altiplano.",
    metrics: [
      { label: "Água segura", value: "62,1%", source: "OMS / UNICEF JMP" },
      { label: "Acesso básico", value: "91,4%", source: "Banco Mundial" },
      { label: "Saneamento básico", value: "63,5%", source: "UNICEF" },
    ],
    organizations: [
      {
        name: "Agua Sustentable",
        focus: "Adaptação hídrica comunitária e proteção de bacias andinas",
        url: "https://www.aguasustentable.org",
      },
    ],
  },
  "328": {
    isoNumeric: "328",
    namePt: "Guiana",
    level: 2,
    headlineMetric: "78% com acesso a fontes protegidas",
    trend: "stable",
    summary:
      "A maior parte da população costeira possui acesso básico à água, mas comunidades no interior florestal dependem de captação pluvial e poços rasos.",
    metrics: [
      { label: "Água segura", value: "78,0%", source: "OMS / UNICEF JMP" },
      { label: "Acesso básico", value: "94,8%", source: "UNICEF" },
      { label: "Saneamento", value: "85,2%", source: "Banco Mundial" },
    ],
    organizations: [
      {
        name: "UNICEF América Latina e Caribe",
        focus: "Programas WASH (água, saneamento e higiene) em comunidades remotas",
        url: "https://www.unicef.org/lac",
      },
    ],
  },
  "740": {
    isoNumeric: "740",
    namePt: "Suriname",
    level: 2,
    headlineMetric: "75% com abastecimento tratado contínuo",
    trend: "stable",
    summary:
      "Paramaribo e a faixa litorânea têm boa cobertura, enquanto vilarejos ribeirinhos no interior dependem de sistemas locais sujeitos a variações climáticas.",
    metrics: [
      { label: "Água segura", value: "75,2%", source: "OMS / UNICEF JMP" },
      { label: "Acesso básico", value: "93,6%", source: "Banco Mundial" },
      { label: "Saneamento", value: "87,4%", source: "UNICEF" },
    ],
    organizations: [
      {
        name: "UNICEF América Latina e Caribe",
        focus: "Apoio técnico para abastecimento rural sustentável",
        url: "https://www.unicef.org/lac",
      },
    ],
  },
  "862": {
    isoNumeric: "862",
    namePt: "Venezuela",
    level: 4,
    headlineMetric: "Crise de abastecimento afeta >60% da rede",
    trend: "worsening",
    isTrending: true,
    summary:
      "A deterioração da infraestrutura elétrica e de bombeamento faz com que milhões de famílias recebam água apenas alguns dias por semana, elevando o risco sanitário.",
    metrics: [
      { label: "Serviço intermitente", value: ">60% dos lares", source: "Observatorio Venezolano" },
      { label: "Água segura", value: "52,8%", source: "OMS / UNICEF JMP" },
      { label: "Pessoas em necessidade", value: "4,3 milhões", source: "ONU OCHA" },
    ],
    organizations: [
      {
        name: "UNICEF Venezuela (WASH)",
        focus: "Reabilitação de estações de tratamento e distribuição de água segura",
        url: "https://www.unicef.org/venezuela",
      },
    ],
  },
};