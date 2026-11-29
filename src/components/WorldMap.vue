<script setup lang="ts">
import { computed, onMounted, ref, watchEffect } from "vue";
import { useI18n } from "vue-i18n";
import { useMapViewport } from "./../composables/useMapViewport";
import { GLOBAL_CAUSES, type GlobalCause } from "../constants/causesCatalog";
import { MAP_SURFACE_PALETTE } from "../constants/mapPalette";
import type { SupportedLocale } from "../i18n";
import {
  type CauseSummaryPayload,
  type CountryBasicProfile,
  fetchCauseSummary,
  fetchCountriesProfiles,
} from "../services/causesDataService";
import { getShortLocalizedLabel } from "../utils/countryNames";
import {
  type CountryQuickInsight,
  getCountryCauseInsight,
} from "../utils/countryQuickInfo";
import {
  buildGeoTourOrder,
  buildMapScene,
  type CountryFeature,
  MAP_HEIGHT,
  MAP_WIDTH,
  type RegionPreset,
} from "../utils/mapGeometry";
import CausesMenu from "./CausesMenu.vue";
import CountryDetailDrawer from "./CountryDetailDrawer.vue";
import CountryQuickTooltip from "./CountryQuickTooltip.vue";
import MapBottomBar from "./MapBottomBar.vue";

const { locale } = useI18n();
const scene = computed(() => buildMapScene());

const hoveredCountry = ref<CountryFeature | null>(null);
const selectedCountry = ref<CountryFeature | null>(null);
const hoveredLevel = ref<number | null>(null);
const activeCause = ref<GlobalCause>(GLOBAL_CAUSES[0] as GlobalCause);
const isSearchModalOpen = ref(false);
const isOverlayBlockingMap = ref(false);

const svgRef = ref<SVGSVGElement | null>(null);
const mapGroupRef = ref<SVGGElement | null>(null);
const tooltipComponentRef = ref<InstanceType<
  typeof CountryQuickTooltip
> | null>(null);

const countryProfiles = ref<Record<string, CountryBasicProfile>>({});
const activeCausePayload = ref<CauseSummaryPayload | null>(null);
const geoTourList = ref<CountryFeature[]>([]);

const {
  activeRegionId,
  isPanning,
  isMobile,
  showSemanticLabels,
  zoomByFactor,
  resetToDefaultRegion,
  focusRegion,
  focusCountry,
} = useMapViewport({
  svgRef,
  mapGroupRef,
  onClearHover: () => {
    hoveredCountry.value = null;
  },
  onEscapeKey: () => {
    if (selectedCountry.value) {
      closeDrawer();
    }
  },
});

watchEffect((onCleanup) => {
  let isCancelled = false;
  fetchCauseSummary(activeCause.value.id, locale.value as SupportedLocale).then(
    (payload) => {
      if (!isCancelled) {
        activeCausePayload.value = payload;
      }
    },
  );
  onCleanup(() => {
    isCancelled = true;
  });
});

onMounted(async () => {
  countryProfiles.value = await fetchCountriesProfiles();
});

const validDataCountryIds = computed(() => {
  const ids = new Set<string>();
  for (const [id, insight] of countryInsightsMap.value.entries()) {
    if (insight.hasData) ids.add(id);
  }
  return ids;
});

const currentTourIndex = computed(() => {
  if (!selectedCountry.value) return -1;
  return geoTourList.value.findIndex((c) => c.id === selectedCountry.value?.id);
});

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
      counts[insight.level as 0 | 1 | 2 | 3 | 4] += 1;
    }
  }
  return counts;
});

const desktopHoveredInsight = computed<CountryQuickInsight | null>(() =>
  !isMobile.value && hoveredCountry.value
    ? getInsight(hoveredCountry.value)
    : null,
);

const selectedCountryInsight = computed<CountryQuickInsight | null>(() =>
  selectedCountry.value ? getInsight(selectedCountry.value) : null,
);

const selectedCountryProfile = computed<CountryBasicProfile | null>(() => {
  if (!selectedCountry.value) return null;
  const padded = selectedCountry.value.id.padStart(3, "0");
  return countryProfiles.value[padded] ?? null;
});

const shellStyles = computed(() => ({
  "--accent": activeCause.value.accent,
  "--ocean-bg": MAP_SURFACE_PALETTE.oceanBg,
  "--graticule-stroke": MAP_SURFACE_PALETTE.graticuleStroke,
  "--country-stroke": MAP_SURFACE_PALETTE.countryStroke,
  "--country-hover-stroke": MAP_SURFACE_PALETTE.countryHoverStroke,
  "--country-selected-stroke": MAP_SURFACE_PALETTE.countrySelectedStroke,
}));

function getCountryFill(country: CountryFeature): string {
  const insight = getInsight(country);
  if (!insight.hasData) return MAP_SURFACE_PALETTE.noDataLand;
  return (
    activeCause.value.scale[insight.level] ?? MAP_SURFACE_PALETTE.defaultLand
  );
}

function isCountryHighlighted(country: CountryFeature): boolean {
  const insight = getInsight(country);
  if (hoveredLevel.value !== null) {
    return insight.hasData && insight.level === hoveredLevel.value;
  }
  return (
    hoveredCountry.value?.id === country.id ||
    selectedCountry.value?.id === country.id
  );
}

function resetView() {
  selectedCountry.value = null;
  resetToDefaultRegion();
}

function handleFocusRegion(region: RegionPreset) {
  selectedCountry.value = null;
  focusRegion(region);
}

function selectAndFocusCountry(country: CountryFeature, rebuildTour = true) {
  hoveredCountry.value = null;
  selectedCountry.value = country;

  if (rebuildTour || !geoTourList.value.some((c) => c.id === country.id)) {
    geoTourList.value = buildGeoTourOrder(
      country.id,
      scene.value.countries,
      validDataCountryIds.value,
    );
  }

  focusCountry(country);
}

function stepGeoTour(direction: -1 | 1) {
  const list = geoTourList.value;
  if (list.length <= 1 || currentTourIndex.value === -1) return;
  const nextIndex =
    (currentTourIndex.value + direction + list.length) % list.length;
  const target = list[nextIndex];
  if (target) {
    selectAndFocusCountry(target, false);
  }
}

function handleCountryClick(country: CountryFeature) {
  if (selectedCountry.value?.id === country.id) {
    closeDrawer();
    return;
  }

  selectAndFocusCountry(country);
}

function closeDrawer() {
  selectedCountry.value = null;
  resetToDefaultRegion();
}

function handleMouseMove(event: MouseEvent) {
  if (isMobile.value) return;
  tooltipComponentRef.value?.updatePosition(event.clientX, event.clientY);
}

function selectRandomCountry() {
  const candidates = scene.value.countries.filter((c) => {
    return (
      countryInsightsMap.value.get(c.id)?.hasData &&
      c.id !== selectedCountry.value?.id
    );
  });
  const pool = candidates.length > 0 ? candidates : scene.value.countries;
  if (pool.length === 0) return;

  const next = pool[Math.floor(Math.random() * pool.length)]!;
  selectAndFocusCountry(next);
}
</script>

<template>
  <div class="map-shell" :style="shellStyles" @mousemove="handleMouseMove">
    <CausesMenu
      v-show="!isSearchModalOpen"
      :active-cause="activeCause"
      @select="activeCause = $event"
    />

    <!-- Tooltip apenas no Desktop; no Mobile o toque abre direto o Bottom Sheet -->
    <CountryQuickTooltip
      v-if="!isMobile"
      ref="tooltipComponentRef"
      :is-mobile="false"
      :is-visible="
        Boolean(hoveredCountry) && !isPanning && !isOverlayBlockingMap
      "
      :insight="desktopHoveredInsight"
      :active-cause="activeCause"
      :fill-color="hoveredCountry ? getCountryFill(hoveredCountry) : '#475569'"
    />

    <MapBottomBar
      :active-region-id="activeRegionId"
      :active-cause="activeCause"
      :hovered-level="hoveredLevel"
      :level-counts="levelCounts"
      :countries="scene.countries"
      :insights-map="countryInsightsMap"
      :is-drawer-open="Boolean(selectedCountry)"
      @focus-region="handleFocusRegion"
      @hover-level="hoveredLevel = $event"
      @toggle-level="hoveredLevel = hoveredLevel === $event ? null : $event"
      @search-state-change="isSearchModalOpen = $event"
      @overlay-state-change="
        (open) => {
          isOverlayBlockingMap = open;
          if (open) hoveredCountry = null;
        }
      "
      @select-country="selectAndFocusCountry"
      @zoom-in="zoomByFactor(1.45)"
      @zoom-out="zoomByFactor(0.68)"
      @reset-view="resetView"
    />

    <svg
      ref="svgRef"
      :viewBox="`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`"
      :preserveAspectRatio="isMobile ? 'xMidYMid slice' : 'xMidYMid meet'"
      class="world-svg"
      :class="{ 'is-panning': isPanning }"
      role="img"
    >
      <g ref="mapGroupRef">
        <path :d="scene.graticulePath" class="graticule-lines" />

        <g
          class="countries-layer"
          :class="{
            'blocked-by-overlay': isOverlayBlockingMap,
            'has-focus':
              !isPanning &&
              !isOverlayBlockingMap &&
              Boolean(
                hoveredCountry || selectedCountry || hoveredLevel !== null,
              ),
            'level-filter': hoveredLevel !== null,
          }"
        >
          <path
            v-for="country in scene.countries"
            :key="country.id"
            v-memo="[
              getCountryFill(country),
              selectedCountry?.id === country.id,
              hoveredCountry?.id === country.id,
              hoveredLevel,
              activeCause.id,
              locale,
            ]"
            :d="country.pathData"
            :style="{ fill: getCountryFill(country) }"
            class="country-path"
            :class="{
              'no-data': !getInsight(country).hasData,
              selected: selectedCountry?.id === country.id,
              hovered: hoveredCountry?.id === country.id,
              highlighted: isCountryHighlighted(country),
              critical: getInsight(country).level === 4,
            }"
            @mouseenter="!isMobile && (hoveredCountry = country)"
            @mouseleave="!isMobile && (hoveredCountry = null)"
            @click="handleCountryClick(country)"
          />
        </g>

        <g
          class="labels-layer"
          :class="{ visible: showSemanticLabels && !isPanning }"
        >
          <text
            v-for="country in scene.labelableCountries"
            :key="`label-${country.id}`"
            :x="country.centroid[0]"
            :y="country.centroid[1]"
            class="country-label"
          >
            {{
              getShortLocalizedLabel(
                country.id,
                country.name,
                locale as SupportedLocale,
              )
            }}
          </text>
        </g>

        <g
          v-if="selectedCountry"
          :transform="`translate(${selectedCountry.centroid[0]}, ${selectedCountry.centroid[1]})`"
          class="radar-marker"
        >
          <circle r="4" class="radar-ring" />
          <circle r="2.2" class="radar-core" />
        </g>
      </g>
    </svg>

    <CountryDetailDrawer
      :is-open="Boolean(selectedCountry)"
      :insight="selectedCountryInsight"
      :profile="selectedCountryProfile"
      :active-cause="activeCause"
      :fill-color="
        selectedCountry ? getCountryFill(selectedCountry) : '#475569'
      "
      @prev-country="stepGeoTour(-1)"
      @next-country="stepGeoTour(1)"
      @random-country="selectRandomCountry"
      @close="closeDrawer"
    />
  </div>
</template>

<style scoped>
.map-shell {
  inset: 0;
  width: 100vw;
  height: 100vh;
  height: 100dvh;
  position: relative;
  background: var(--ocean-bg);
  overflow: hidden;
  font-family:
    system-ui,
    -apple-system,
    sans-serif;
  cursor: default;
}

.map-shell::before {
  content: "";
  position: absolute;
  inset: 0;
  background: radial-gradient(
    circle at 50% 42%,
    rgba(56, 189, 248, 0.22) 0%,
    transparent 65%
  );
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
  stroke-dasharray: 4 4;
  animation: graticule-drift 28s linear infinite;
}

@keyframes graticule-drift {
  to {
    stroke-dashoffset: -48;
  }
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
  stroke-dasharray: 5 3;
  animation: selected-outline-flow 14s linear infinite;
}

@keyframes selected-outline-flow {
  to {
    stroke-dashoffset: -48;
  }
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

@media (prefers-reduced-motion: reduce) {
  .map-shell::before,
  .graticule-lines,
  .country-path.selected,
  .country-path.critical,
  .radar-ring {
    animation: none !important;
  }
}
</style>
