<script setup lang="ts">
import { easeCubicInOut } from "d3-ease";
import { select } from "d3-selection";
import "d3-transition";
import { type D3ZoomEvent, zoom, zoomIdentity } from "d3-zoom";
import { computed, onMounted, onUnmounted, ref } from "vue";
import {
  COLOR_THEMES,
  type ColorTheme,
  MAP_SURFACE_PALETTE,
} from "../constants/mapPalette";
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

const scene = computed(() => buildMapScene());

const hoveredCountry = ref<CountryFeature | null>(null);
const selectedCountry = ref<CountryFeature | null>(null);
const activeRegionId = ref<string>("");
const activeTheme = ref<ColorTheme>(COLOR_THEMES[1] as ColorTheme);
const isPanning = ref(false);
const isMobile = ref(false);

const svgRef = ref<SVGSVGElement | null>(null);
const mapGroupRef = ref<SVGGElement | null>(null);
const tooltipRef = ref<HTMLDivElement | null>(null);

let rafId = 0;

const shellStyles = computed(() => ({
  "--accent": activeTheme.value.accent,
  "--viewport-bg": MAP_SURFACE_PALETTE.viewportBg,
  "--ocean-stroke": MAP_SURFACE_PALETTE.oceanStroke,
  "--graticule-stroke": MAP_SURFACE_PALETTE.graticuleStroke,
  "--country-stroke": MAP_SURFACE_PALETTE.countryStroke,
  "--country-hover-stroke": MAP_SURFACE_PALETTE.countryHoverStroke,
  "--country-selected-stroke": MAP_SURFACE_PALETTE.countrySelectedStroke,
}));

const zoomBehavior = zoom<SVGSVGElement, unknown>()
  .scaleExtent([1, 5])
  .clickDistance(4) // Ignora micro-arrastes de até 4px para não engolir o clique
  .translateExtent([
    [-120, -60],
    [MAP_WIDTH + 120, MAP_HEIGHT + 60],
  ])
  .on("zoom", (event: D3ZoomEvent<SVGSVGElement, unknown>) => {
    if (mapGroupRef.value) {
      mapGroupRef.value.setAttribute("transform", event.transform.toString());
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
  isMobile.value = window.innerWidth < 768;
}

function handleKeyDown(event: KeyboardEvent) {
  if (event.key === "Escape" && selectedCountry.value) {
    closeDrawer();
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

onMounted(() => {
  updateViewportFlag();
  window.addEventListener("resize", updateViewportFlag);
  window.addEventListener("keydown", handleKeyDown);

  if (svgRef.value) {
    const selection = select(svgRef.value);
    selection.call(zoomBehavior);

    // Inicia focado na região detectada do usuário (ou Mundo em telas largas se preferir)
    const initialRegion = isMobile.value
      ? detectUserRegion()
      : detectUserRegion();
    activeRegionId.value = initialRegion.id;
    selection.call(zoomBehavior.transform, computeRegionTransform(initialRegion));
  }
});

onUnmounted(() => {
  window.removeEventListener("resize", updateViewportFlag);
  window.removeEventListener("keydown", handleKeyDown);
  if (rafId) cancelAnimationFrame(rafId);
});

function animateTransform(transform: ReturnType<typeof zoomIdentity.scale>) {
  if (!svgRef.value) return;
  select(svgRef.value)
    .interrupt()
    .transition()
    .duration(600)
    .ease(easeCubicInOut)
    .call(zoomBehavior.transform, transform);
}

function focusRegion(region: RegionPreset) {
  activeRegionId.value = region.id;
  selectedCountry.value = null;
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

  // No mobile, centraliza na metade superior (acima do bottom sheet)
  // No desktop, desloca à esquerda (ao lado do drawer direito)
  const targetX = isMobile.value ? MAP_WIDTH * 0.5 : MAP_WIDTH * 0.42;
  const targetY = isMobile.value ? MAP_HEIGHT * 0.36 : MAP_HEIGHT * 0.5;

  activeRegionId.value = "";
  animateTransform(
    zoomIdentity.translate(targetX - scale * cx, targetY - scale * cy).scale(scale),
  );
}

function toggleSelectCountry(country: CountryFeature) {
  if (selectedCountry.value?.id === country.id) {
    closeDrawer();
    return;
  }
  selectedCountry.value = country;
  focusCountry(country);
}

function closeDrawer() {
  selectedCountry.value = null;
  const fallbackRegion = detectUserRegion();
  activeRegionId.value = fallbackRegion.id;
  animateTransform(computeRegionTransform(fallbackRegion));
}

function handleMouseMove(event: MouseEvent) {
  if (!hoveredCountry.value || isPanning.value || isMobile.value) return;

  const { clientX, clientY } = event;
  if (rafId) cancelAnimationFrame(rafId);

  rafId = requestAnimationFrame(() => {
    if (!tooltipRef.value) return;
    const padding = 180;
    const x =
      clientX + padding > window.innerWidth ? clientX - 165 : clientX + 16;
    const y =
      clientY + 70 > window.innerHeight ? clientY - 56 : clientY + 16;

    tooltipRef.value.style.transform = `translate3d(${x}px, ${y}px, 0)`;
  });
}

function getCountryFill(country: CountryFeature): string {
  return (
    activeTheme.value.scale[country.mockLevel] ??
    MAP_SURFACE_PALETTE.defaultLand
  );
}
</script>

<template>
  <div class="map-shell" :style="shellStyles" @mousemove="handleMouseMove">
    <header class="top-bar">
      <div class="theme-pills" role="group" aria-label="Paletas de teste">
        <button
          v-for="theme in COLOR_THEMES"
          :key="theme.id"
          type="button"
          class="pill-btn"
          :class="{ active: activeTheme.id === theme.id }"
          @click="activeTheme = theme"
        >
          <span
            class="theme-dot"
            :style="{ backgroundColor: theme.scale[2] }"
          />
          {{ theme.label }}
        </button>
      </div>
    </header>

    <nav class="region-bar" 
    :class="{ 'drawer-open': Boolean(selectedCountry) }"    
    aria-label="Zoom por região">
      <button
        v-for="region in REGION_PRESETS"
        :key="region.id"
        type="button"
        class="pill-btn"
        :class="{ active: activeRegionId === region.id }"
        @click="focusRegion(region)"
      >
        {{ region.label }}
      </button>
    </nav>

    <svg
      ref="svgRef"
      :viewBox="`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`"
      preserveAspectRatio="xMidYMid slice"
      class="world-svg"
      :class="{ 'is-panning': isPanning }"
      role="img"
      aria-label="Mapa-múndi interativo"
    >
      <defs>
        <radialGradient id="ocean-gradient" cx="50%" cy="45%" r="62%">
          <stop offset="0%" :stop-color="MAP_SURFACE_PALETTE.oceanStart" />
          <stop offset="60%" :stop-color="MAP_SURFACE_PALETTE.oceanMid" />
          <stop offset="100%" :stop-color="MAP_SURFACE_PALETTE.oceanEnd" />
        </radialGradient>
      </defs>

      <g ref="mapGroupRef">
        <path :d="scene.spherePath" class="ocean-sphere" />
        <path :d="scene.graticulePath" class="graticule-lines" />

        <g
          class="countries-layer"
          :class="{
            'has-focus':
              !isPanning && Boolean(hoveredCountry || selectedCountry),
          }"
        >
          <path
            v-for="country in scene.countries"
            :key="country.id"
            v-memo="[
              getCountryFill(country),
              selectedCountry?.id === country.id,
              hoveredCountry?.id === country.id,
              activeTheme.id,
            ]"
            :d="country.pathData"
            :style="{ fill: getCountryFill(country) }"
            class="country-path"
            :class="{
              selected: selectedCountry?.id === country.id,
              hovered: hoveredCountry?.id === country.id,
              critical:
                activeTheme.id !== 'neutral' && country.mockLevel === 4,
            }"
            @mouseenter="hoveredCountry = country"
            @mouseleave="hoveredCountry = null"
            @click="toggleSelectCountry(country)"
          />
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

    <div
      v-show="hoveredCountry && !isPanning && !isMobile"
      ref="tooltipRef"
      class="tooltip"
    >
      <div v-if="hoveredCountry" class="tooltip-title">
        <span
          class="tooltip-swatch"
          :style="{ backgroundColor: getCountryFill(hoveredCountry) }"
        />
        <strong>{{ hoveredCountry.name }}</strong>
      </div>
      <span class="tooltip-hint">Clique para aproximar</span>
    </div>

    <Transition name="drawer">
      <aside v-if="selectedCountry" class="country-drawer">
        <div class="drawer-header">
          <h2>{{ selectedCountry.name }}</h2>
          <button
            type="button"
            class="close-btn"
            aria-label="Fechar painel"
            @click="closeDrawer"
          >
            ✕
          </button>
        </div>
        <span class="drawer-badge">
          Nível simulado: {{ selectedCountry.mockLevel + 1 }} / 5
        </span>
        <p class="drawer-body">
          Câmera centralizada automaticamente nos limites geográficos do país.
          Pressione <strong>ESC</strong> ou toque no ✕ para voltar à sua região.
        </p>
      </aside>
    </Transition>
  </div>
</template>

<style scoped>
.map-shell {
  position: relative;
  width: 100vw;
  height: 100dvh;
  background: var(--viewport-bg);
  overflow: hidden;
  font-family: system-ui, -apple-system, sans-serif;
  cursor: default;
  touch-action: none;
}

.world-svg {
  width: 100%;
  height: 100%;
  display: block;
  cursor: default;
}

/* Desliga hover e animações durante o arraste para 60fps constantes */
.world-svg.is-panning .countries-layer {
  pointer-events: none;
}

.world-svg.is-panning .country-path.critical {
  animation: none;
}

.ocean-sphere {
  fill: url(#ocean-gradient);
  stroke: var(--ocean-stroke);
  stroke-width: 1.2px;
}

.graticule-lines {
  fill: none;
  stroke: var(--graticule-stroke);
  stroke-width: 0.4px;
  stroke-opacity: 0.2;
  pointer-events: none;
}

.countries-layer.has-focus .country-path {
  opacity: 0.78;
}

.country-path {
  stroke: var(--country-stroke);
  stroke-width: 0.9px;
  stroke-opacity: 0.65;
  stroke-linejoin: round;
  stroke-linecap: round;
  vector-effect: non-scaling-stroke;
  transition: fill 280ms ease;
  cursor: pointer;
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

.countries-layer.has-focus .country-path.hovered,
.countries-layer.has-focus .country-path.selected {
  opacity: 1;
}

.country-path.hovered {
  stroke: var(--country-hover-stroke);
  stroke-width: 1.8px;
  stroke-opacity: 1;
}

.country-path.selected {
  stroke: var(--country-selected-stroke);
  stroke-width: 2.2px;
  stroke-opacity: 1;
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

.top-bar {
  position: absolute;
  top: 16px;
  left: 0;
  right: 0;
  z-index: 10;
  display: flex;
  justify-content: center;
  padding: 0 12px;
  pointer-events: none;
}

.theme-pills,
.region-bar {
  pointer-events: auto;
  display: flex;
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

.theme-pills::-webkit-scrollbar,
.region-bar::-webkit-scrollbar {
  display: none;
}

.region-bar {
  position: absolute;
  bottom: 20px;
  left: 20px;
  z-index: 10;
  max-width: calc(100vw - 40px);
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

.theme-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  border: 1.5px solid #ffffff;
}

.tooltip {
  position: fixed;
  top: 0;
  left: 0;
  pointer-events: none;
  z-index: 20;
  background: #0f172a;
  color: #f8fafc;
  padding: 9px 13px;
  border-radius: 10px;
  font-size: 13px;
  display: flex;
  flex-direction: column;
  gap: 3px;
  border: 1px solid #334155;
  box-shadow: 0 10px 24px rgba(0, 0, 0, 0.35);
  will-change: transform;
}

.tooltip-title {
  display: flex;
  align-items: center;
  gap: 7px;
}

.tooltip-swatch {
  width: 10px;
  height: 10px;
  border-radius: 3px;
  flex-shrink: 0;
}

.tooltip-hint {
  font-size: 11px;
  color: #94a3b8;
}
.country-drawer {
  position: fixed;
  top: 84px; /* Abaixo da barra superior para nunca sobrepor nem cortar */
  right: 20px;
  bottom: 20px;
  width: min(360px, calc(100vw - 40px));
  max-height: calc(100dvh - 104px);
  box-sizing: border-box;
  overflow-y: auto;
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 20px;
  padding: 22px;
  box-shadow: 0 20px 44px rgba(2, 6, 23, 0.42);
  z-index: 30;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.drawer-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
}

.drawer-header h2 {
  margin: 0;
  font-size: 20px;
  line-height: 1.25;
  color: #0f172a;
  word-break: break-word;
}

.close-btn {
  flex-shrink: 0;
  border: none;
  background: #f1f5f9;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  cursor: pointer;
  font-weight: bold;
  color: #475569;
  transition: background-color 150ms ease;
}

.close-btn:hover {
  background: #e2e8f0;
}

.drawer-badge {
  align-self: flex-start;
  background: #f1f5f9;
  color: #334155;
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
}

.drawer-body {
  margin: 0;
  font-size: 14px;
  line-height: 1.55;
  color: #475569;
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

/* Responsividade Mobile: Bottom Sheet 100% dentro da viewport */
@media (max-width: 767px) {
  .region-bar {
    left: 12px;
    right: 12px;
    bottom: max(14px, env(safe-area-inset-bottom));
    max-width: none;
    transition: opacity 180ms ease;
  }

  .region-bar.drawer-open {
    opacity: 0;
    pointer-events: none;
  }

  .country-drawer {
    top: auto;
    left: 12px;
    right: 12px;
    bottom: max(12px, env(safe-area-inset-bottom));
    width: auto;
    max-height: 48dvh;
    border-radius: 20px;
    padding: 20px;
  }

  .drawer-enter-from,
  .drawer-leave-to {
    transform: translateY(100%);
    opacity: 0;
  }
}
</style>