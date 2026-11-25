<script setup lang="ts">
import { easeCubicInOut } from "d3-ease";
import { select } from "d3-selection";
import "d3-transition";
import { type D3ZoomEvent, zoom, zoomIdentity } from "d3-zoom";
import { computed, onMounted, onUnmounted, ref, watchEffect } from "vue";
import { useI18n } from "vue-i18n";
import { GLOBAL_CAUSES, type GlobalCause } from "../constants/causesCatalog";
import { MAP_SURFACE_PALETTE } from "../constants/mapPalette";
import type { SupportedLocale } from "../i18n";
import {
  type CountryQuickInsight,
  getCountryCauseInsight,
} from "../utils/countryQuickInfo";
import {
  type CountryFeature,
  MAP_HEIGHT,
  MAP_WIDTH,
  REGION_PRESETS,
  type RegionPreset,
  buildMapScene,
  detectUserRegion,
  projectGeoPoint,
} from "../utils/mapGeometry";
import CausesMenu from "./CausesMenu.vue";
import MapDiscoveryTools from "./MapDiscoveryTools.vue";
import { getShortLocalizedLabel } from "../utils/countryNames";
import {
  type CauseSummaryPayload,
  type CountryBasicProfile,
  fetchCauseSummary,
  fetchCountriesProfiles,
} from "../services/causesDataService";


const { t, locale } = useI18n();
const scene = computed(() => buildMapScene());

const hoveredCountry = ref<CountryFeature | null>(null);
const mobilePeekCountry = ref<CountryFeature | null>(null);
const selectedCountry = ref<CountryFeature | null>(null);
const hoveredLevel = ref<number | null>(null);
const activeRegionId = ref<string>("world");
const activeCause = ref<GlobalCause>(GLOBAL_CAUSES[0] as GlobalCause);
const isPanning = ref(false);
const isMobile = ref(false);
const currentZoomK = ref(1);
const showSemanticLabels = ref(false);
const isSearchModalOpen = ref(false);
const isOverlayBlockingMap = ref(false);

const svgRef = ref<SVGSVGElement | null>(null);
const mapGroupRef = ref<SVGGElement | null>(null);
const tooltipRef = ref<HTMLDivElement | null>(null);


const countryProfiles = ref<Record<string, CountryBasicProfile>>({});

let rafId = 0;

const countryInsightsMap = computed(() => {
  const currentLocale = locale.value as SupportedLocale;
  const countriesRecord = activeCausePayload.value?.countries ?? {};
  const map = new Map<string, CountryQuickInsight>();

  for (const country of scene.value.countries) {
    const paddedId = country.id.padStart(3, "0");
    map.set(
      country.id,
      getCountryCauseInsight(
        country.id,
        country.name,
        activeCause.value,
        currentLocale,
        countriesRecord[paddedId] ?? null,
      ),
    );
  }
  return map;
});

function getInsight(country: CountryFeature): CountryQuickInsight {
  return (
    countryInsightsMap.value.get(country.id) ??
    getCountryCauseInsight(
      country.id,
      country.name,
      activeCause.value,
      locale.value as SupportedLocale,
      null,
    )
  );
}

const levelCounts = computed(() => {
  const counts: [number, number, number, number, number] = [0, 0, 0, 0, 0];
  for (const insight of countryInsightsMap.value.values()) {
    if (insight.hasData && insight.level >= 0 && insight.level <= 4) {
      const idx = insight.level as 0 | 1 | 2 | 3 | 4;
      counts[idx] += 1;
    }
  }
  return counts;
});

const activeQuickCountry = computed<CountryFeature | null>(() =>
  isMobile.value ? mobilePeekCountry.value : hoveredCountry.value,
);

const activeQuickInsight = computed<CountryQuickInsight | null>(() => {
  const target = activeQuickCountry.value;
  return target ? getInsight(target) : null;
});

const selectedCountryInsight = computed<CountryQuickInsight | null>(() => {
  const target = selectedCountry.value;
  return target ? getInsight(target) : null;
});

const shellStyles = computed(() => ({
  "--accent": activeCause.value.accent,
  "--ocean-bg": MAP_SURFACE_PALETTE.oceanBg,
  "--graticule-stroke": MAP_SURFACE_PALETTE.graticuleStroke,
  "--country-stroke": MAP_SURFACE_PALETTE.countryStroke,
  "--country-hover-stroke": MAP_SURFACE_PALETTE.countryHoverStroke,
  "--country-selected-stroke": MAP_SURFACE_PALETTE.countrySelectedStroke,
}));

const activeCausePayload = ref<CauseSummaryPayload | null>(null);
const isLoadingCauseData = ref(false);

watchEffect((onCleanup) => {
  let isCancelled = false;
  const causeId = activeCause.value.id;
  const currentLocale = locale.value as SupportedLocale;

  isLoadingCauseData.value = true;

  fetchCauseSummary(causeId, currentLocale).then((payload) => {
    if (isCancelled) return;
    activeCausePayload.value = payload;
    isLoadingCauseData.value = false;
  });

  onCleanup(() => {
    isCancelled = true;
  });
});

const zoomBehavior = zoom<SVGSVGElement, unknown>()
  .scaleExtent([1, 5])
  .clickDistance(4)
  .filter((event: Event) => {
    if (event.type === "dblclick") return false;
    if (isMobile.value) return true;
    return currentZoomK.value > 1.02;
  })
  .translateExtent([
    [-120, -60],
    [MAP_WIDTH + 120, MAP_HEIGHT + 60],
  ])
  .on("zoom", (event: D3ZoomEvent<SVGSVGElement, unknown>) => {
    currentZoomK.value = event.transform.k;

    if (mapGroupRef.value) {
      mapGroupRef.value.setAttribute("transform", event.transform.toString());
    }

    if (svgRef.value) {
      const labelScale = (1 / Math.pow(event.transform.k, 0.55)).toFixed(3);
      svgRef.value.style.setProperty("--label-scale", labelScale);
    }

    const shouldShowLabels = event.transform.k >= 2.1;
    if (showSemanticLabels.value !== shouldShowLabels) {
      showSemanticLabels.value = shouldShowLabels;
    }

    if (event.sourceEvent) {
      isPanning.value = true;
      hoveredCountry.value = null;
      activeRegionId.value = "";
    }
  })
  .on("end", () => {
    isPanning.value = false;
  });

function updateViewportFlag() {
  const wasMobile = isMobile.value;
  isMobile.value = window.innerWidth < 768;

  if (wasMobile !== isMobile.value && svgRef.value) {
    resetView();
  }
}

function handleKeyDown(event: KeyboardEvent) {
  if (event.key === "Escape") {
    if (selectedCountry.value) {
      closeDrawer();
    } else if (mobilePeekCountry.value) {
      mobilePeekCountry.value = null;
    }
  }
}

function computeRegionTransform(region: RegionPreset) {
  const scale = isMobile.value ? region.mobileScale : region.desktopScale;
  if (region.id === "world" && !isMobile.value) {
    return zoomIdentity;
  }
  const [px, py] = projectGeoPoint(region.center);
  const tx = MAP_WIDTH / 2 - scale * px;
  const ty = MAP_HEIGHT / 2 - scale * py;
  return zoomIdentity.translate(tx, ty).scale(scale);
}

function getDefaultRegion(): RegionPreset {
  return isMobile.value
    ? detectUserRegion()
    : (REGION_PRESETS[0] as RegionPreset);
}

onMounted(async () => {
  isMobile.value = window.innerWidth < 768;
  window.addEventListener("resize", updateViewportFlag);
  window.addEventListener("keydown", handleKeyDown);

  if (svgRef.value) {
    const selection = select(svgRef.value);
    selection.call(zoomBehavior);

    const initialRegion = getDefaultRegion();
    activeRegionId.value = initialRegion.id;
    selection.call(
      zoomBehavior.transform,
      computeRegionTransform(initialRegion),
    );
  }

  countryProfiles.value = await fetchCountriesProfiles();
});

onUnmounted(() => {
  window.removeEventListener("resize", updateViewportFlag);
  window.removeEventListener("keydown", handleKeyDown);
  if (rafId) cancelAnimationFrame(rafId);
});

const selectedCountryProfile = computed<CountryBasicProfile | null>(() => {
  if (!selectedCountry.value) return null;
  const padded = selectedCountry.value.id.padStart(3, "0");
  return countryProfiles.value[padded] ?? null;
});

function formatPopulation(pop: number | null | undefined): string {
  if (!pop) return "—";
  const isPt = locale.value === "pt";
  if (pop >= 1_000_000_000) {
    const val = (pop / 1_000_000_000).toFixed(2);
    return isPt ? `${val.replace(".", ",")} bi` : `${val}B`;
  }
  if (pop >= 1_000_000) {
    const val = (pop / 1_000_000).toFixed(1);
    return isPt ? `${val.replace(".", ",")} mi` : `${val}M`;
  }
  const val = Math.round(pop / 1_000);
  return isPt ? `${val} mil` : `${val}K`;
}

function formatGdp(gdp: number | null | undefined): string {
  if (!gdp) return "—";
  const isPt = locale.value === "pt";
  if (gdp >= 1_000) {
    const val = (gdp / 1_000).toFixed(1);
    return isPt ? `US$ ${val.replace(".", ",")} mil` : `$${val}k`;
  }
  return isPt ? `US$ ${gdp}` : `$${gdp}`;
}

function animateTransform(transform: ReturnType<typeof zoomIdentity.scale>) {
  if (!svgRef.value) return;
  select(svgRef.value)
    .interrupt()
    .transition()
    .duration(600)
    .ease(easeCubicInOut)
    .call(zoomBehavior.transform, transform);
}

function zoomByFactor(factor: number) {
  if (!svgRef.value) return;
  activeRegionId.value = "";
  select(svgRef.value)
    .interrupt()
    .transition()
    .duration(260)
    .ease(easeCubicInOut)
    .call(zoomBehavior.scaleBy, factor);
}

function resetView() {
  selectedCountry.value = null;
  mobilePeekCountry.value = null;
  const defaultRegion = getDefaultRegion();
  activeRegionId.value = defaultRegion.id;
  animateTransform(computeRegionTransform(defaultRegion));
}

function focusRegion(region: RegionPreset) {
  activeRegionId.value = region.id;
  selectedCountry.value = null;
  mobilePeekCountry.value = null;
  animateTransform(computeRegionTransform(region));
}

function focusCountry(country: CountryFeature) {
  const [[x0, y0], [x1, y1]] = country.bounds;
  const dx = Math.max(x1 - x0, 24);
  const dy = Math.max(y1 - y0, 24);
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;

  const scale = Math.min(
    4.5,
    Math.max(1.8, 0.35 / Math.max(dx / MAP_WIDTH, dy / MAP_HEIGHT)),
  );

  const targetX = isMobile.value ? MAP_WIDTH * 0.5 : MAP_WIDTH * 0.4;
  const targetY = isMobile.value ? MAP_HEIGHT * 0.32 : MAP_HEIGHT * 0.5;

  activeRegionId.value = "";
  animateTransform(
    zoomIdentity
      .translate(targetX - scale * cx, targetY - scale * cy)
      .scale(scale),
  );
}

function handleCountryClick(country: CountryFeature) {
  if (isMobile.value && mobilePeekCountry.value?.id !== country.id) {
    mobilePeekCountry.value = country;
    selectedCountry.value = null;
    return;
  }

  if (selectedCountry.value?.id === country.id) {
    closeDrawer();
    return;
  }

  mobilePeekCountry.value = null;
  selectedCountry.value = country;
  focusCountry(country);
}

function openDrawerFromMobilePeek() {
  if (!mobilePeekCountry.value) return;
  const target = mobilePeekCountry.value;
  mobilePeekCountry.value = null;
  selectedCountry.value = target;
  focusCountry(target);
}

function closeDrawer() {
  selectedCountry.value = null;
  resetView();
}

function handleMouseMove(event: MouseEvent) {
  if (
    !hoveredCountry.value ||
    isPanning.value ||
    isMobile.value ||
    isOverlayBlockingMap.value
  ) {
    return;
  }

  const { clientX, clientY } = event;
  if (rafId) cancelAnimationFrame(rafId);

  rafId = requestAnimationFrame(() => {
    if (!tooltipRef.value) return;
    const cardWidth = 256;
    const cardHeight = 124;
    const x =
      clientX + cardWidth + 20 > window.innerWidth
        ? clientX - cardWidth - 14
        : clientX + 16;
    const y =
      clientY + cardHeight + 20 > window.innerHeight
        ? clientY - cardHeight - 12
        : clientY + 16;

    tooltipRef.value.style.transform = `translate3d(${x}px, ${y}px, 0)`;
  });
}

function getCountryFill(country: CountryFeature): string {
  const insight = getInsight(country);
  if (!insight.hasData) {
    return MAP_SURFACE_PALETTE.noDataLand;
  }
  return activeCause.value.scale[insight.level] ?? MAP_SURFACE_PALETTE.defaultLand;
}

function isCountryHighlighted(country: CountryFeature): boolean {
  const insight = getInsight(country);
  if (hoveredLevel.value !== null) {
    return insight.hasData && insight.level === hoveredLevel.value;
  }
  return (
    hoveredCountry.value?.id === country.id ||
    mobilePeekCountry.value?.id === country.id ||
    selectedCountry.value?.id === country.id
  );
}
</script>

<template>
  <div class="map-shell" :style="shellStyles" @mousemove="handleMouseMove">
    <!-- Menu Superior de Causas + Seletor de Idioma -->
    <CausesMenu v-show="!isSearchModalOpen" :active-cause="activeCause" @select="activeCause = $event" />

    <!-- Micro-card de Leitura Rápida no Mobile (1º toque) -->
    <Transition name="peek">
      <div v-if="isMobile && mobilePeekCountry && activeQuickInsight" class="mobile-peek-card">
        <div class="quick-header">
          <span class="quick-country">
            <img v-if="activeQuickInsight.flagUrl" :src="activeQuickInsight.flagUrl"
              :alt="activeQuickInsight.displayName" class="rect-flag-sm" />
            <span v-else class="quick-flag">{{ activeQuickInsight.flag }}</span>
            <strong>{{ activeQuickInsight.displayName }}</strong>
          </span>

          <span class="quick-level-badge" :style="{
            backgroundColor: activeQuickInsight.hasData
              ? getCountryFill(mobilePeekCountry)
              : '#475569',
            color: activeQuickInsight.hasData ? '#0f172a' : '#f8fafc',
          }">
            {{ activeQuickInsight.levelLabel }}
          </span>
        </div>

        <p class="quick-metric">{{ activeQuickInsight.headlineMetric }}</p>

        <div class="quick-footer">
          <span class="quick-trend" :class="activeQuickInsight.trend">
            {{ activeQuickInsight.trendLabel }}
          </span>
          <div v-if="activeQuickInsight.hasData" class="mini-meter" aria-hidden="true">
            <span v-for="(color, idx) in activeCause.scale" :key="idx" class="meter-seg"
              :class="{ filled: idx <= activeQuickInsight.level }" :style="{
                backgroundColor:
                  idx <= activeQuickInsight.level ? color : undefined,
              }" />
          </div>
          <button type="button" class="peek-detail-btn" @click="openDrawerFromMobilePeek">
            {{ t("ui.detailsBtn") }}
          </button>
        </div>
      </div>
    </Transition>

    <!-- Barra Inferior: Regiões + Legenda + Busca & Panorama -->
    <div class="bottom-controls" :class="{ 'drawer-open': Boolean(selectedCountry) }">
      <nav class="region-bar" aria-label="Zoom by region">
        <button v-for="region in REGION_PRESETS" :key="region.id" type="button" class="pill-btn"
          :class="{ active: activeRegionId === region.id }" @click="focusRegion(region)">
          {{ t(`regions.${region.id}`) }}
        </button>
      </nav>

      <div class="legend-bar" role="group">
        <span class="legend-label">{{ t("ui.better") }}</span>
        <button v-for="(color, levelIndex) in activeCause.scale" :key="levelIndex" type="button" class="legend-swatch"
          :class="{ active: hoveredLevel === levelIndex }" :style="{ backgroundColor: color }" :aria-label="t('ui.levelCount', {
            level: levelIndex + 1,
            count: levelCounts[levelIndex],
          })
            " @mouseenter="hoveredLevel = levelIndex" @mouseleave="hoveredLevel = null" @click="
              hoveredLevel = hoveredLevel === levelIndex ? null : levelIndex
              " />
        <span class="legend-label">{{ t("ui.critical") }}</span>
        <span v-if="hoveredLevel !== null" class="legend-count">
          {{
            t("ui.levelCount", {
              level: hoveredLevel + 1,
              count: levelCounts[hoveredLevel],
            })
          }}
        </span>
      </div>

      <MapDiscoveryTools :countries="scene.countries" :insights-map="countryInsightsMap" :active-cause="activeCause"
        @search-state-change="isSearchModalOpen = $event" @overlay-state-change="
          (open) => {
            isOverlayBlockingMap = open;
            if (open) hoveredCountry = null;
          }
        " @select-country="
          (country) => {
            mobilePeekCountry = null;
            selectedCountry = country;
            focusCountry(country);
          }
        " />
    </div>

    <!-- Controles Manuais de Zoom -->
    <div class="zoom-controls" :class="{ 'drawer-open': Boolean(selectedCountry) }" role="group">
      <button type="button" class="zoom-btn" :aria-label="t('ui.zoomIn')" @click="zoomByFactor(1.45)">
        +
      </button>
      <button type="button" class="zoom-btn" :aria-label="t('ui.zoomOut')" @click="zoomByFactor(0.68)">
        −
      </button>
      <button type="button" class="zoom-btn reset-btn" :aria-label="t('ui.resetView')" :title="t('ui.resetView')"
        @click="resetView">
        ⟲
      </button>
    </div>

    <!-- Mapa Vetorial 2D Contínuo -->
    <svg ref="svgRef" :viewBox="`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`"
      :preserveAspectRatio="isMobile ? 'xMidYMid slice' : 'xMidYMid meet'" class="world-svg"
      :class="{ 'is-panning': isPanning }" role="img">
      <g ref="mapGroupRef">
        <path :d="scene.graticulePath" class="graticule-lines" />

        <g class="countries-layer" :class="{
          'blocked-by-overlay': isOverlayBlockingMap,
          'has-focus':
            !isPanning &&
            !isOverlayBlockingMap &&
            Boolean(
              hoveredCountry ||
              mobilePeekCountry ||
              selectedCountry ||
              hoveredLevel !== null,
            ),
          'level-filter': hoveredLevel !== null,
        }">
          <path v-for="country in scene.countries" :key="country.id" v-memo="[
            getCountryFill(country),
            selectedCountry?.id === country.id,
            mobilePeekCountry?.id === country.id,
            hoveredCountry?.id === country.id,
            hoveredLevel,
            activeCause.id,
            locale,
          ]" :d="country.pathData" :style="{ fill: getCountryFill(country) }" class="country-path" :class="{
            'no-data': !getInsight(country).hasData,
            selected:
              selectedCountry?.id === country.id ||
              mobilePeekCountry?.id === country.id,
            hovered: hoveredCountry?.id === country.id,
            highlighted: isCountryHighlighted(country),
            critical: getInsight(country).level === 4,
          }" @mouseenter="hoveredCountry = country" @mouseleave="hoveredCountry = null"
            @click="handleCountryClick(country)" />
        </g>

        <g class="labels-layer" :class="{ visible: showSemanticLabels && !isPanning }">
          <text v-for="country in scene.labelableCountries" :key="`label-${country.id}`" :x="country.centroid[0]"
            :y="country.centroid[1]" class="country-label">
            {{
              getShortLocalizedLabel(
                country.id,
                country.name,
                locale as SupportedLocale,
              )
            }}
          </text>
        </g>

        <g v-if="selectedCountry || mobilePeekCountry"
          :transform="`translate(${(selectedCountry ?? mobilePeekCountry)!.centroid[0]}, ${(selectedCountry ?? mobilePeekCountry)!.centroid[1]})`"
          class="radar-marker">
          <circle r="4" class="radar-ring" />
          <circle r="2.2" class="radar-core" />
        </g>
      </g>
    </svg>

    <!-- Tooltip de Leitura Rápida (Desktop) -->
    <div v-show="hoveredCountry &&
      activeQuickInsight &&
      !isPanning &&
      !isMobile &&
      !isOverlayBlockingMap
      " ref="tooltipRef" class="tooltip">
      <template v-if="hoveredCountry && activeQuickInsight">
        <div class="quick-header">
          <span class="quick-country">
            <img v-if="activeQuickInsight.flagUrl" :src="activeQuickInsight.flagUrl"
              :alt="activeQuickInsight.displayName" class="rect-flag-sm" />
            <span v-else class="quick-flag">{{ activeQuickInsight.flag }}</span>
            <strong>{{ activeQuickInsight.displayName }}</strong>
          </span>
        </div>

        <p class="quick-metric">{{ activeQuickInsight.headlineMetric }}</p>

        <div class="quick-footer">
          <span class="quick-trend" :class="activeQuickInsight.trend">
            {{ activeQuickInsight.trendLabel }}
          </span>
          <div v-if="activeQuickInsight.hasData" class="mini-meter" aria-hidden="true">
            <span v-for="(color, idx) in activeCause.scale" :key="idx" class="meter-seg"
              :class="{ filled: idx <= activeQuickInsight.level }" :style="{
                backgroundColor:
                  idx <= activeQuickInsight.level ? color : undefined,
              }" />
          </div>
          <span class="level-tag">{{ activeQuickInsight.levelLabel }}</span>
        </div>
      </template>
    </div>

    <!-- Drawer lateral / Bottom Sheet Populado -->
    <Transition name="drawer">
      <aside v-if="selectedCountry && selectedCountryInsight" class="country-drawer">

        <div class="drawer-header">
          <div class="drawer-title-group">
            <img v-if="selectedCountryInsight.flagUrl" :src="selectedCountryInsight.flagUrl"
              :alt="selectedCountryInsight.displayName" class="rect-flag-lg" />
            <span v-else class="drawer-flag">{{ selectedCountryInsight.flag }}</span>

            <div class="drawer-title-text">
              <h2>{{ selectedCountryInsight.displayName }}</h2>
              <span class="drawer-cause-subtitle">
                <span class="cause-inline-dot" :style="{ backgroundColor: activeCause.accent }" />
                {{ t(`causes.${activeCause.id}.label`) }}
              </span>
            </div>
          </div>

          <button type="button" class="close-btn" :aria-label="t('ui.closePanel')" @click="closeDrawer">
            ✕
          </button>
        </div>

        <!-- 1. Faixa de Dados Básicos do País (sempre visível se existir no profile) -->
        <div v-if="selectedCountryProfile" class="country-facts-strip">
          <div class="fact-cell">
            <span class="fact-label">{{ t("ui.population") }}</span>
            <strong class="fact-value">
              {{ formatPopulation(selectedCountryProfile.population) }}
            </strong>
          </div>
          <div class="fact-cell">
            <span class="fact-label">{{ t("ui.urbanPop") }}</span>
            <strong class="fact-value">
              {{
                selectedCountryProfile.urbanPct !== null
                  ? `${selectedCountryProfile.urbanPct}%`
                  : "—"
              }}
            </strong>
          </div>
          <div class="fact-cell">
            <span class="fact-label">{{ t("ui.gdpPerCapita") }}</span>
            <strong class="fact-value">
              {{ formatGdp(selectedCountryProfile.gdpPerCapita) }}
            </strong>
          </div>
        </div>

        <!-- 2. Card de Nível + Tendência (usa hasData em vez de detailContent) -->
        <template v-if="selectedCountryInsight.hasData">
          <div class="status-scale-card">
            <div class="status-scale-header">
              <div class="status-main">
                <span class="status-caption">{{ t("ui.currentSituation") }}</span>
                <div class="status-badge-row">
                  <span class="status-dot-lg" :style="{ backgroundColor: getCountryFill(selectedCountry) }" />
                  <strong class="status-title">
                    {{ selectedCountryInsight.levelLabel }}
                  </strong>
                </div>
              </div>

              <div class="trend-box">
                <span class="status-caption">{{ t("ui.recentDirection") }}</span>
                <span class="trend-pill" :class="selectedCountryInsight.trend">
                  {{ selectedCountryInsight.trendLabel }}
                </span>
              </div>
            </div>

            <!-- Barra visual de 5 degraus da escala -->
            <div class="scale-steps" aria-hidden="true">
              <div v-for="(color, idx) in activeCause.scale" :key="idx" class="scale-step"
                :class="{ current: idx === selectedCountryInsight.level }" :style="{
                  backgroundColor: color,
                  opacity: idx === selectedCountryInsight.level ? 1 : 0.28,
                }" />
            </div>

            <div class="scale-extremes">
              <span>{{ t("ui.better") }}</span>
              <span>{{ t("ui.critical") }}</span>
            </div>
          </div>

          <div class="drawer-highlight-box">
            <strong>{{ selectedCountryInsight.headlineMetric }}</strong>
          </div>
        </template>

        <template v-else>
          <div class="empty-state-box">
            <p class="empty-title">{{ t("ui.emptyStateTitle") }}</p>
            <p class="drawer-body">{{ t("ui.emptyStateBody") }}</p>
          </div>
        </template>
      </aside>
    </Transition>
  </div>
</template>

<style scoped>
/* Faixa de dados básicos do país */
.country-facts-strip {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  padding: 10px 12px;
}

.fact-cell {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.fact-label {
  font-size: 10.5px;
  font-weight: 600;
  color: #64748b;
  text-transform: uppercase;
  letter-spacing: 0.3px;
}

.fact-value {
  font-size: 13.5px;
  font-weight: 800;
  color: #0f172a;
}

/* Novo card de Situação Atual + Tendência */
.status-scale-card {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 16px;
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.status-scale-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
}

.status-main,
.trend-box {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.trend-box {
  align-items: flex-end;
}

.status-caption {
  font-size: 10.5px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.4px;
  color: #64748b;
}

.status-badge-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.status-dot-lg {
  width: 14px;
  height: 14px;
  border-radius: 50%;
  border: 1.5px solid rgba(15, 23, 42, 0.25);
  flex-shrink: 0;
}

.status-title {
  font-size: 16px;
  font-weight: 800;
  color: #0f172a;
}

.trend-pill {
  font-size: 12px;
  font-weight: 700;
  padding: 3px 10px;
  border-radius: 999px;
  background: #e2e8f0;
  color: #334155;
}

.trend-pill.improving {
  background: #dcfce7;
  color: #166534;
}

.trend-pill.worsening {
  background: #ffe4e6;
  color: #be123c;
}

.trend-pill.stable {
  background: #f1f5f9;
  color: #475569;
}

.scale-steps {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 6px;
  align-items: center;
  height: 12px;
}

.scale-step {
  height: 7px;
  border-radius: 999px;
  transition: all 200ms ease;
}

.scale-step.current {
  height: 11px;
  box-shadow: 0 0 0 2px #0f172a;
}

.scale-extremes {
  display: flex;
  justify-content: space-between;
  font-size: 10px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.3px;
  color: #94a3b8;
}

.map-shell {
  position: fixed;
  inset: 0;
  width: 100vw;
  height: 100dvh;
  background: var(--ocean-bg);
  overflow: hidden;
  font-family: system-ui, -apple-system, sans-serif;
  cursor: default;
}

.world-svg {
  width: 100%;
  height: 100%;
  display: block;
  cursor: default;
  touch-action: none;
}

.countries-layer {
  filter: drop-shadow(0 6px 14px rgba(2, 6, 23, 0.42));
}

.countries-layer.blocked-by-overlay {
  pointer-events: none;
}

.world-svg.is-panning .countries-layer {
  pointer-events: none;
  filter: none;
}

.world-svg.is-panning .country-path.critical {
  animation: none;
}

.graticule-lines {
  fill: none;
  stroke: var(--graticule-stroke);
  stroke-width: 0.45px;
  stroke-opacity: 0.16;
  pointer-events: none;
}

.countries-layer.has-focus .country-path {
  opacity: 0.72;
}

.countries-layer.level-filter .country-path {
  opacity: 0.22;
}

.country-path {
  stroke: var(--country-stroke);
  stroke-width: 1px;
  stroke-opacity: 0.78;
  stroke-linejoin: round;
  stroke-linecap: round;
  vector-effect: non-scaling-stroke;
  transition:
    fill 280ms ease,
    opacity 180ms ease;
  cursor: pointer;
}

.country-path.no-data {
  fill-opacity: 0.62;
}

.country-path.critical {
  animation: critical-pulse 3s ease-in-out infinite;
}

@keyframes critical-pulse {

  0%,
  100% {
    fill-opacity: 1;
  }

  50% {
    fill-opacity: 0.75;
  }
}

.countries-layer.has-focus .country-path.highlighted,
.countries-layer.level-filter .country-path.highlighted {
  opacity: 1;
}

.country-path.hovered {
  stroke: var(--country-hover-stroke);
  stroke-width: 2.2px;
  stroke-opacity: 1;
}

.country-path.selected {
  stroke: var(--country-selected-stroke);
  stroke-width: 2.4px;
  stroke-opacity: 1;
}

.labels-layer {
  opacity: 0;
  pointer-events: none;
  transition: opacity 220ms ease;
}

.labels-layer.visible {
  opacity: 1;
}

.country-label {
  font-size: calc(6.5px * var(--label-scale, 1));
  font-weight: 700;
  fill: #0f172a;
  paint-order: stroke;
  stroke: rgba(255, 255, 255, 0.92);
  stroke-width: calc(1.8px * var(--label-scale, 1));
  stroke-linejoin: round;
  text-anchor: middle;
  dominant-baseline: central;
  letter-spacing: 0.1px;
  user-select: none;
}

.radar-marker {
  pointer-events: none;
}

.radar-core {
  fill: #ffffff;
  stroke: #0f172a;
  stroke-width: 1px;
}

.radar-ring {
  fill: none;
  stroke: #ffffff;
  stroke-width: 1.4px;
  transform-origin: center;
  animation: radar-ping 2s cubic-bezier(0, 0, 0.2, 1) infinite;
}

@keyframes radar-ping {
  0% {
    transform: scale(0.6);
    opacity: 0.95;
  }

  100% {
    transform: scale(3.4);
    opacity: 0;
  }
}

.bottom-controls {
  position: absolute;
  bottom: 20px;
  left: 20px;
  z-index: 10;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  max-width: calc(100vw - 92px);
  pointer-events: none;
}

.region-bar,
.legend-bar {
  pointer-events: auto;
  display: flex;
  align-items: center;
  gap: 6px;
  background: rgba(255, 255, 255, 0.96);
  padding: 6px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.9);
  box-shadow: 0 8px 24px rgba(2, 6, 23, 0.35);
  max-width: 100%;
  overflow-x: auto;
  scrollbar-width: none;
}

.region-bar::-webkit-scrollbar {
  display: none;
}

.legend-bar {
  padding: 7px 14px;
  gap: 6px;
}

.legend-label {
  font-size: 11px;
  font-weight: 700;
  color: #475569;
  text-transform: uppercase;
  letter-spacing: 0.4px;
}

.legend-count {
  margin-left: 4px;
  padding-left: 8px;
  border-left: 1px solid #cbd5e1;
  font-size: 11px;
  font-weight: 700;
  color: #0f172a;
  white-space: nowrap;
}

.legend-swatch {
  width: 22px;
  height: 14px;
  border-radius: 4px;
  border: 1.5px solid rgba(15, 23, 42, 0.25);
  cursor: pointer;
  transition:
    transform 150ms ease,
    box-shadow 150ms ease;
}

.legend-swatch:hover,
.legend-swatch.active {
  transform: scale(1.22);
  border-color: #0f172a;
  box-shadow: 0 2px 8px rgba(15, 23, 42, 0.25);
}

.zoom-controls {
  position: absolute;
  right: 20px;
  bottom: 20px;
  z-index: 10;
  display: flex;
  flex-direction: column;
  background: rgba(255, 255, 255, 0.96);
  border-radius: 16px;
  padding: 4px;
  gap: 4px;
  box-shadow: 0 8px 24px rgba(2, 6, 23, 0.35);
  transition: transform 240ms ease;
}

.zoom-controls.drawer-open {
  transform: translateX(-416px);
}

.zoom-btn {
  width: 36px;
  height: 36px;
  border: none;
  border-radius: 12px;
  background: transparent;
  color: #0f172a;
  font-size: 18px;
  font-weight: 700;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background-color 150ms ease;
}

.zoom-btn:hover {
  background: rgba(148, 163, 184, 0.22);
}

.reset-btn {
  font-size: 15px;
  border-top: 1px solid #e2e8f0;
  border-radius: 0 0 12px 12px;
}

.pill-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border: none;
  background: transparent;
  padding: 7px 14px;
  border-radius: 999px;
  font-size: 13px;
  font-weight: 600;
  color: #1e293b;
  cursor: pointer;
  transition:
    background-color 150ms ease,
    color 150ms ease;
  white-space: nowrap;
  flex-shrink: 0;
}

.pill-btn:hover {
  background: rgba(148, 163, 184, 0.2);
}

.pill-btn.active {
  background: var(--accent);
  color: #ffffff;
}

.tooltip {
  position: fixed;
  top: 0;
  left: 0;
  width: 256px;
  pointer-events: none;
  z-index: 20;
  background: rgba(15, 23, 42, 0.96);
  color: #f8fafc;
  padding: 12px 14px;
  border-radius: 14px;
  font-size: 13px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  border: 1px solid rgba(148, 163, 184, 0.28);
  box-shadow: 0 14px 32px rgba(0, 0, 0, 0.42);
  will-change: transform;
}

.quick-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}

.quick-country {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 14px;
  line-height: 1.2;
}

.quick-flag {
  font-size: 16px;
  line-height: 1;
}

.trending-pill {
  background: rgba(250, 204, 21, 0.18);
  color: #fde047;
  border: 1px solid rgba(250, 204, 21, 0.4);
  padding: 2px 7px;
  border-radius: 999px;
  font-size: 10px;
  font-weight: 700;
  white-space: nowrap;
}

.quick-metric {
  margin: 0;
  font-size: 13px;
  font-weight: 600;
  color: #e2e8f0;
  line-height: 1.35;
}

.quick-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding-top: 6px;
  border-top: 1px solid rgba(148, 163, 184, 0.18);
}

.quick-trend {
  font-size: 11px;
  font-weight: 700;
  white-space: nowrap;
}

.quick-trend.worsening {
  color: #e11d48;
}

.quick-trend.improving {
  color: #059669;
}

.quick-trend.stable {
  color: #64748b;
}

.tooltip .quick-trend.worsening,
.mobile-peek-card .quick-trend.worsening {
  color: #fb7185;
}

.tooltip .quick-trend.improving,
.mobile-peek-card .quick-trend.improving {
  color: #34d399;
}

.tooltip .quick-trend.stable,
.mobile-peek-card .quick-trend.stable {
  color: #94a3b8;
}

.mini-meter {
  display: flex;
  gap: 3px;
  flex: 1;
  max-width: 72px;
}

.meter-seg {
  height: 5px;
  flex: 1;
  border-radius: 2px;
  background: rgba(148, 163, 184, 0.25);
}

.level-tag {
  font-size: 11px;
  font-weight: 600;
  color: #cbd5e1;
}

.mobile-peek-card {
  position: fixed;
  top: 94px;
  left: 12px;
  right: 12px;
  z-index: 22;
  background: rgba(15, 23, 42, 0.96);
  color: #f8fafc;
  padding: 12px 14px;
  border-radius: 16px;
  border: 1px solid rgba(148, 163, 184, 0.3);
  box-shadow: 0 12px 28px rgba(2, 6, 23, 0.45);
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.quick-level-badge {
  font-size: 11px;
  font-weight: 800;
  padding: 2px 8px;
  border-radius: 999px;
}

.peek-detail-btn {
  border: none;
  background: var(--accent);
  color: #ffffff;
  font-size: 11px;
  font-weight: 700;
  padding: 4px 10px;
  border-radius: 999px;
  cursor: pointer;
}

.peek-enter-active,
.peek-leave-active {
  transition:
    transform 200ms ease,
    opacity 180ms ease;
}

.peek-enter-from,
.peek-leave-to {
  transform: translateY(-10px);
  opacity: 0;
}

.country-drawer {
  position: fixed;
  top: 102px;
  right: 20px;
  bottom: 20px;
  width: min(400px, calc(100vw - 40px));
  max-height: calc(100dvh - 122px);
  box-sizing: border-box;
  overflow-y: auto;
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 22px;
  padding: 22px;
  box-shadow: 0 20px 44px rgba(2, 6, 23, 0.42);
  z-index: 30;
  display: flex;
  flex-direction: column;
  gap: 16px;
}


/* Bandeiras retangulares nítidas (Tooltip e Drawer) */
.rect-flag-sm {
  width: 22px;
  height: 15px;
  object-fit: cover;
  border-radius: 3px;
  box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.22);
  flex-shrink: 0;
  display: block;
}

.rect-flag-lg {
  width: 48px;
  height: 34px;
  object-fit: cover;
  border-radius: 6px;
  box-shadow:
    0 2px 6px rgba(15, 23, 42, 0.14),
    0 0 0 1px rgba(15, 23, 42, 0.12);
  flex-shrink: 0;
  display: block;
}

.drawer-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 14px;
}

.drawer-title-group {
  display: flex;
  align-items: center;
  gap: 14px;
  min-width: 0;
}

.drawer-title-text {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 3px;
  min-width: 0;
}

.drawer-flag {
  font-size: 32px;
  line-height: 1;
  flex-shrink: 0;
}

.drawer-header h2 {
  margin: 0;
  font-size: 20px;
  font-weight: 800;
  line-height: 1.15;
  color: #0f172a;
  letter-spacing: -0.01em;
}

.drawer-cause-subtitle {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12.5px;
  font-weight: 600;
  color: #64748b;
  line-height: 1.2;
}

.cause-inline-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  flex-shrink: 0;
}

.close-btn {
  flex-shrink: 0;
  border: none;
  background: #f1f5f9;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  cursor: pointer;
  font-size: 13px;
  font-weight: 700;
  color: #475569;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition:
    background-color 150ms ease,
    color 150ms ease;
}

.close-btn:hover {
  background: #e2e8f0;
  color: #0f172a;
}

.drawer-status-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.drawer-status-pill {
  color: #0f172a;
  padding: 4px 12px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 800;
}

.drawer-highlight-box {
  background: #f8fafc;
  border-left: 4px solid var(--accent);
  padding: 10px 14px;
  border-radius: 10px;
  font-size: 14px;
  color: #0f172a;
}

.drawer-body {
  margin: 0;
  font-size: 13.5px;
  line-height: 1.6;
  color: #475569;
}

.drawer-section {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.section-title {
  margin: 0;
  font-size: 12px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  color: #64748b;
}

.metrics-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
}

.metric-card {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 10px;
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.metric-value {
  font-size: 14px;
  font-weight: 800;
  color: #0f172a;
}

.metric-label {
  font-size: 11px;
  font-weight: 600;
  color: #475569;
  line-height: 1.25;
}

.metric-source {
  font-size: 10px;
  color: #94a3b8;
  margin-top: auto;
}

.orgs-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.org-card {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 12px 14px;
  border-radius: 14px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  text-decoration: none;
  color: inherit;
  transition:
    border-color 150ms ease,
    background-color 150ms ease;
}

.org-card:hover {
  background: #f1f5f9;
  border-color: var(--accent);
}

.org-card-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 13.5px;
  color: #0f172a;
}

.org-link-arrow {
  font-weight: 700;
  color: var(--accent);
}

.org-card p {
  margin: 0;
  font-size: 12.5px;
  line-height: 1.45;
  color: #475569;
}

.empty-state-box {
  background: #f8fafc;
  border: 1px dashed #cbd5e1;
  border-radius: 16px;
  padding: 18px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.empty-title {
  margin: 0;
  font-size: 14px;
  font-weight: 700;
  color: #0f172a;
}

.drawer-enter-active,
.drawer-leave-active {
  transition:
    transform 260ms cubic-bezier(0.16, 1, 0.3, 1),
    opacity 200ms ease;
}

.drawer-enter-from,
.drawer-leave-to {
  transform: translateX(24px);
  opacity: 0;
}

/* 1. Respiração atmosférica no oceano (GPU-only via opacity) */
.map-shell::before {
  content: "";
  position: absolute;
  inset: 0;
  background: radial-gradient(circle at 50% 42%,
      rgba(56, 189, 248, 0.22) 0%,
      transparent 65%);
  pointer-events: none;
  animation: ocean-breathe 10s ease-in-out infinite alternate;
}

@keyframes ocean-breathe {
  0% {
    opacity: 0.35;
  }

  100% {
    opacity: 0.95;
  }
}

/* 2. Deriva sutil nas linhas de latitude/longitude */
.graticule-lines {
  stroke-dasharray: 4 4;
  animation: graticule-drift 28s linear infinite;
}

@keyframes graticule-drift {
  to {
    stroke-dashoffset: -48;
  }
}

/* 3. Contorno vivo no país selecionado */
.country-path.selected {
  stroke-dasharray: 5 3;
  animation: selected-outline-flow 14s linear infinite;
}

@keyframes selected-outline-flow {
  to {
    stroke-dashoffset: -48;
  }
}

/* Acessibilidade: desativa animações constantes se o usuário preferir */
@media (prefers-reduced-motion: reduce) {

  .map-shell::before,
  .graticule-lines,
  .country-path.selected,
  .country-path.critical,
  .radar-ring {
    animation: none !important;
  }
}

@media (max-width: 767px) {
  .bottom-controls {
    left: 12px;
    right: 60px;
    bottom: max(14px, env(safe-area-inset-bottom));
    max-width: none;
    transition: opacity 180ms ease;
  }

  .bottom-controls.drawer-open {
    opacity: 0;
    pointer-events: none;
  }

  .zoom-controls {
    right: 12px;
    bottom: max(14px, env(safe-area-inset-bottom));
  }

  .zoom-controls.drawer-open {
    transform: none;
    opacity: 0;
    pointer-events: none;
  }

  .country-drawer {
    top: auto;
    left: 12px;
    right: 12px;
    bottom: max(12px, env(safe-area-inset-bottom));
    width: auto;
    max-height: 58dvh;
    border-radius: 20px;
    padding: 18px;
  }

  .metrics-grid {
    grid-template-columns: 1fr;
  }

  .drawer-enter-from,
  .drawer-leave-to {
    transform: translateY(100%);
    opacity: 0;
  }
}
</style>