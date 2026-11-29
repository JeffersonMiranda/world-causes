import type { SupportedLocale } from "../i18n";
import type { TrendDirection } from "../utils/countryQuickInfo";

export interface LocalizedCountryContent {
  name: string;
  headlineMetric: string;
  summary: string;
  metrics: Array<{ label: string; value: string; source: string }>;
  organizations: Array<{ name: string; focus: string; url: string }>;
}

export interface CountryCauseRecord {
  isoNumeric: string;
  level: 0 | 1 | 2 | 3 | 4;
  trend: TrendDirection;
  isTrending?: boolean;
  locales: Record<SupportedLocale, LocalizedCountryContent>;
}

export const SOUTH_AMERICA_WATER_DATA: Record<string, CountryCauseRecord> = {
  "152": {
    isoNumeric: "152",
    level: 0,
    trend: "improving",
    locales: {
      pt: {
        name: "Chile",
        headlineMetric: "99% com água tratada e encanada",
        summary:
          "O Chile possui a maior cobertura de água potável gerenciada com segurança da América do Sul nas áreas urbanas, embora comunidades rurais no norte árido ainda enfrentem escassez hídrica sazonal.",
        metrics: [
          { label: "Água segura", value: "99,1%", source: "OMS / UNICEF JMP" },
          {
            label: "Saneamento básico",
            value: "97,8%",
            source: "Banco Mundial",
          },
          {
            label: "Desafio principal",
            value: "Secas rurais",
            source: "MOP Chile",
          },
        ],
        organizations: [
          {
            name: "Fundación Amulén",
            focus:
              "Soluções de acesso à água em comunidades rurais isoladas do Chile",
            url: "https://www.fundacionamulen.cl",
          },
        ],
      },
      en: {
        name: "Chile",
        headlineMetric: "99% with safely managed piped water",
        summary:
          "Chile leads South America in urban safely managed drinking water coverage, though rural communities in the arid north still face seasonal water scarcity.",
        metrics: [
          { label: "Safe water", value: "99.1%", source: "WHO / UNICEF JMP" },
          { label: "Basic sanitation", value: "97.8%", source: "World Bank" },
          {
            label: "Main challenge",
            value: "Rural droughts",
            source: "MOP Chile",
          },
        ],
        organizations: [
          {
            name: "Fundación Amulén",
            focus:
              "Clean water solutions for isolated rural communities in Chile",
            url: "https://www.fundacionamulen.cl",
          },
        ],
      },
    },
  },
  "858": {
    isoNumeric: "858",
    level: 0,
    trend: "stable",
    locales: {
      pt: {
        name: "Uruguai",
        headlineMetric: "98% da população com água potável",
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
            focus:
              "Microfinanciamento para conexões residenciais de água e saneamento",
            url: "https://water.org",
          },
        ],
      },
      en: {
        name: "Uruguay",
        headlineMetric: "98% of population with safe drinking water",
        summary:
          "Backed by strong public water infrastructure, Uruguay provides treated water to nearly all residents while focusing on watershed protection against droughts.",
        metrics: [
          { label: "Safe water", value: "98.4%", source: "WHO / UNICEF JMP" },
          { label: "Urban network", value: "99.5%", source: "OSE Uruguay" },
          { label: "Safe sanitation", value: "96.2%", source: "UN-Water" },
        ],
        organizations: [
          {
            name: "Water.org Latin America",
            focus:
              "Microfinance for household water and sanitation connections",
            url: "https://water.org",
          },
        ],
      },
    },
  },
  "032": {
    isoNumeric: "032",
    level: 1,
    trend: "improving",
    locales: {
      pt: {
        name: "Argentina",
        headlineMetric: "94% com acesso à rede de água limpa",
        summary:
          "A grande maioria da população argentina tem acesso à água tratada, mas periferias de grandes centros e áreas rurais do norte ainda dependem de poços sem tratamento contínuo.",
        metrics: [
          {
            label: "Acesso básico",
            value: "94,3%",
            source: "OMS / UNICEF JMP",
          },
          {
            label: "Sem rede encanada",
            value: "~2,6 milhões",
            source: "INDEC / Banco Mundial",
          },
          { label: "Saneamento", value: "89,1%", source: "UNICEF" },
        ],
        organizations: [
          {
            name: "Proyecto Agua Segura",
            focus:
              "Filtros microbiológicos e educação hídrica em escolas rurais",
            url: "https://aguasegura.com.ar",
          },
        ],
      },
      en: {
        name: "Argentina",
        headlineMetric: "94% connected to clean water networks",
        summary:
          "Most Argentines have access to treated water, though peri-urban neighborhoods and northern rural areas still rely on wells without continuous treatment.",
        metrics: [
          { label: "Basic access", value: "94.3%", source: "WHO / UNICEF JMP" },
          {
            label: "Without piped water",
            value: "~2.6 million",
            source: "INDEC / World Bank",
          },
          { label: "Sanitation", value: "89.1%", source: "UNICEF" },
        ],
        organizations: [
          {
            name: "Proyecto Agua Segura",
            focus:
              "Microbiological filters and water education in rural schools",
            url: "https://aguasegura.com.ar",
          },
        ],
      },
    },
  },
  "076": {
    isoNumeric: "076",
    level: 2,
    trend: "improving",
    isTrending: true,
    locales: {
      pt: {
        name: "Brasil",
        headlineMetric: "33 milhões sem acesso à água tratada",
        summary:
          "Apesar de deter cerca de 12% da água doce superficial do planeta, o Brasil enfrenta forte desigualdade regional: o acesso é quase universal no Sudeste, mas milhões no Norte e no Semiárido ainda carecem de abastecimento regular.",
        metrics: [
          { label: "Sem água tratada", value: "33 milhões", source: "SNIS" },
          { label: "Água segura", value: "87,5%", source: "OMS / UNICEF JMP" },
          {
            label: "Sem coleta de esgoto",
            value: "90 milhões",
            source: "Trata Brasil",
          },
        ],
        organizations: [
          {
            name: "ASA — Articulação Semiárido Brasileiro",
            focus:
              "Construção de cisternas de captação de água da chuva para famílias rurais",
            url: "https://www.asabrasil.org.br",
          },
          {
            name: "Instituto Trata Brasil",
            focus:
              "Monitoramento e mobilização pela universalização do saneamento",
            url: "https://tratabrasil.org.br",
          },
        ],
      },
      en: {
        name: "Brazil",
        headlineMetric: "33 million without treated drinking water",
        summary:
          "Despite holding roughly 12% of the world's surface freshwater, Brazil faces stark regional inequality: coverage is near-universal in the Southeast, while millions in the North and Semi-Arid regions still lack reliable supply.",
        metrics: [
          { label: "No treated water", value: "33 million", source: "SNIS" },
          { label: "Safe water", value: "87.5%", source: "WHO / UNICEF JMP" },
          {
            label: "No sewage network",
            value: "90 million",
            source: "Trata Brasil",
          },
        ],
        organizations: [
          {
            name: "ASA — Brazilian Semi-Arid Articulation",
            focus:
              "Rainwater harvesting cisterns for rural families in drought-prone areas",
            url: "https://www.asabrasil.org.br",
          },
          {
            name: "Instituto Trata Brasil",
            focus: "Monitoring and advocacy for universal sanitation access",
            url: "https://tratabrasil.org.br",
          },
        ],
      },
    },
  },
  "170": {
    isoNumeric: "170",
    level: 2,
    trend: "improving",
    locales: {
      pt: {
        name: "Colômbia",
        headlineMetric: "79% com água gerenciada com segurança",
        summary:
          "As grandes cidades colombianas contam com sistemas modernos de abastecimento, enquanto zonas rurais e regiões costeiras do Pacífico sofrem com infraestrutura precária.",
        metrics: [
          { label: "Água segura", value: "79,2%", source: "OMS / UNICEF JMP" },
          {
            label: "Déficit rural",
            value: "41% sem rede",
            source: "Banco Mundial",
          },
          { label: "Saneamento básico", value: "84,6%", source: "UNICEF" },
        ],
        organizations: [
          {
            name: "WaterAid Colômbia",
            focus:
              "Sistemas comunitários de água limpa em La Guajira e zonas rurais",
            url: "https://www.wateraid.org",
          },
        ],
      },
      en: {
        name: "Colombia",
        headlineMetric: "79% with safely managed drinking water",
        summary:
          "Major Colombian cities feature modern water utilities, whereas rural areas and Pacific coastal communities still struggle with fragile infrastructure.",
        metrics: [
          { label: "Safe water", value: "79.2%", source: "WHO / UNICEF JMP" },
          { label: "Rural gap", value: "41% unpiped", source: "World Bank" },
          { label: "Basic sanitation", value: "84.6%", source: "UNICEF" },
        ],
        organizations: [
          {
            name: "WaterAid Colombia",
            focus:
              "Community-led clean water systems in La Guajira and rural areas",
            url: "https://www.wateraid.org",
          },
        ],
      },
    },
  },
  "218": {
    isoNumeric: "218",
    level: 2,
    trend: "stable",
    locales: {
      pt: {
        name: "Equador",
        headlineMetric: "76% com água segura; gap na zona rural",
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
      en: {
        name: "Ecuador",
        headlineMetric: "76% safe water; rural infrastructure gap",
        summary:
          "Ecuador has expanded urban coverage, though Andean and Amazonian communities still face water quality and treatment challenges.",
        metrics: [
          { label: "Safe water", value: "76.4%", source: "WHO / UNICEF JMP" },
          { label: "Urban coverage", value: "88.9%", source: "INEC Ecuador" },
          { label: "Rural coverage", value: "54.1%", source: "UNICEF" },
        ],
        organizations: [
          {
            name: "Fundación Avina",
            focus: "Community water governance and Andean watershed protection",
            url: "https://www.avina.net",
          },
        ],
      },
    },
  },
  "600": {
    isoNumeric: "600",
    level: 2,
    trend: "improving",
    locales: {
      pt: {
        name: "Paraguai",
        headlineMetric: "74% com água tratada; expansão de redes",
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
      en: {
        name: "Paraguay",
        headlineMetric: "74% treated water; expanding rural boards",
        summary:
          "Paraguay has rapidly expanded basic access via local sanitation boards, though continuous water treatment outside Greater Asunción remains a priority.",
        metrics: [
          { label: "Safe water", value: "74.1%", source: "WHO / UNICEF JMP" },
          { label: "Basic access", value: "95.2%", source: "World Bank" },
          { label: "Safe sanitation", value: "61.8%", source: "UNICEF" },
        ],
        organizations: [
          {
            name: "Habitat for Humanity Paraguay",
            focus: "Household clean water connections and safe sanitation",
            url: "https://www.habitat.org.py",
          },
        ],
      },
    },
  },
  "604": {
    isoNumeric: "604",
    level: 3,
    trend: "worsening",
    isTrending: true,
    locales: {
      pt: {
        name: "Peru",
        headlineMetric: "57% com água segura; 3M sem rede",
        summary:
          "Mais de 3 milhões de peruanos ainda não têm acesso à rede pública de água, especialmente nas encostas áridas de Lima e em vilarejos isolados dos Andes e da Amazônia.",
        metrics: [
          { label: "Água segura", value: "57,3%", source: "OMS / UNICEF JMP" },
          {
            label: "Sem rede pública",
            value: "3,1 milhões",
            source: "INEI Peru",
          },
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
      en: {
        name: "Peru",
        headlineMetric: "57% safe water; 3M lack public network",
        summary:
          "Over 3 million Peruvians still lack piped public water, particularly on Lima's arid hillsides and in remote Andean and Amazonian villages.",
        metrics: [
          { label: "Safe water", value: "57.3%", source: "WHO / UNICEF JMP" },
          {
            label: "Without piped grid",
            value: "3.1 million",
            source: "INEI Peru",
          },
          { label: "Rural safe water", value: "26.4%", source: "UNICEF" },
        ],
        organizations: [
          {
            name: "Water.org Peru",
            focus: "Piped water and sanitation financing in peri-urban areas",
            url: "https://water.org/our-impact/where-we-work/peru/",
          },
        ],
      },
    },
  },
  "068": {
    isoNumeric: "068",
    level: 3,
    trend: "stable",
    locales: {
      pt: {
        name: "Bolívia",
        headlineMetric: "62% com água segura; pressão glacial",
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
      en: {
        name: "Bolivia",
        headlineMetric: "62% safe water; Andean glacier retreat",
        summary:
          "Retreating Andean glaciers threaten water supplies for La Paz and El Alto, compounding long-standing sanitation gaps across rural altiplano communities.",
        metrics: [
          { label: "Safe water", value: "62.1%", source: "WHO / UNICEF JMP" },
          { label: "Basic access", value: "91.4%", source: "World Bank" },
          { label: "Basic sanitation", value: "63.5%", source: "UNICEF" },
        ],
        organizations: [
          {
            name: "Agua Sustentable",
            focus: "Community water adaptation and Andean watershed protection",
            url: "https://www.aguasustentable.org",
          },
        ],
      },
    },
  },
  "328": {
    isoNumeric: "328",
    level: 2,
    trend: "stable",
    locales: {
      pt: {
        name: "Guiana",
        headlineMetric: "78% com acesso a fontes protegidas",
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
            focus:
              "Programas WASH (água, saneamento e higiene) em comunidades remotas",
            url: "https://www.unicef.org/lac",
          },
        ],
      },
      en: {
        name: "Guyana",
        headlineMetric: "78% with protected clean water sources",
        summary:
          "Most coastal residents have basic water access, while hinterland forest communities rely on rainwater harvesting and shallow wells.",
        metrics: [
          { label: "Safe water", value: "78.0%", source: "WHO / UNICEF JMP" },
          { label: "Basic access", value: "94.8%", source: "UNICEF" },
          { label: "Sanitation", value: "85.2%", source: "World Bank" },
        ],
        organizations: [
          {
            name: "UNICEF Latin America & Caribbean",
            focus:
              "WASH water, sanitation, and hygiene programs in remote communities",
            url: "https://www.unicef.org/lac",
          },
        ],
      },
    },
  },
  "740": {
    isoNumeric: "740",
    level: 2,
    trend: "stable",
    locales: {
      pt: {
        name: "Suriname",
        headlineMetric: "75% com abastecimento tratado contínuo",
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
      en: {
        name: "Suriname",
        headlineMetric: "75% with continuous treated water supply",
        summary:
          "Paramaribo and the coastal belt enjoy solid coverage, while interior river villages rely on local systems vulnerable to seasonal shifts.",
        metrics: [
          { label: "Safe water", value: "75.2%", source: "WHO / UNICEF JMP" },
          { label: "Basic access", value: "93.6%", source: "World Bank" },
          { label: "Sanitation", value: "87.4%", source: "UNICEF" },
        ],
        organizations: [
          {
            name: "UNICEF Latin America & Caribbean",
            focus: "Technical support for sustainable rural water systems",
            url: "https://www.unicef.org/lac",
          },
        ],
      },
    },
  },
  "862": {
    isoNumeric: "862",
    level: 4,
    trend: "worsening",
    isTrending: true,
    locales: {
      pt: {
        name: "Venezuela",
        headlineMetric: "Crise de abastecimento afeta >60% da rede",
        summary:
          "A deterioração da infraestrutura elétrica e de bombeamento faz com que milhões de famílias recebam água apenas alguns dias por semana, elevando o risco sanitário.",
        metrics: [
          {
            label: "Serviço intermitente",
            value: ">60% dos lares",
            source: "Observatorio Venezolano",
          },
          { label: "Água segura", value: "52,8%", source: "OMS / UNICEF JMP" },
          {
            label: "Pessoas em necessidade",
            value: "4,3 milhões",
            source: "ONU OCHA",
          },
        ],
        organizations: [
          {
            name: "UNICEF Venezuela (WASH)",
            focus:
              "Reabilitação de estações de tratamento e distribuição de água segura",
            url: "https://www.unicef.org/venezuela",
          },
        ],
      },
      en: {
        name: "Venezuela",
        headlineMetric: "Supply crisis disrupts >60% of water grid",
        summary:
          "Deteriorating power and pumping infrastructure leaves millions of households with water only a few days per week, heightening public health risks.",
        metrics: [
          {
            label: "Intermittent supply",
            value: ">60% of homes",
            source: "Venezuelan Observatory",
          },
          { label: "Safe water", value: "52.8%", source: "WHO / UNICEF JMP" },
          { label: "People in need", value: "4.3 million", source: "UN OCHA" },
        ],
        organizations: [
          {
            name: "UNICEF Venezuela (WASH)",
            focus:
              "Rehabilitating water treatment plants and safe water distribution",
            url: "https://www.unicef.org/venezuela",
          },
        ],
      },
    },
  },
};
