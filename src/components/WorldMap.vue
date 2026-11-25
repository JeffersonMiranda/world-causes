<script setup lang="ts">
import { easeCubicInOut } from "d3-ease";
import { select } from "d3-selection";
import "d3-transition";
import { type D3ZoomEvent, zoom, zoomIdentity } from "d3-zoom";
import { computed, onMounted, onUnmounted, ref } from "vue";
import {
  COLOR_THEMES,
  type ColorTheme,
  type CountryFeature,
  MAP_HEIGHT,
  MAP_WIDTH,
  REGION_PRESETS,
  type RegionPreset,
  buildMapScene,
} from "../utils/mapGeometry";

const scene = computed(() => buildMapScene());

const hoveredCountry = ref<CountryFeature | null>(null);
const selectedCountry = ref<CountryFeature | null>(null);
const activeRegionId = ref<string>("world");
const activeTheme = ref<ColorTheme>(COLOR_THEMES[1]);
const cursorPos = ref({ x: 0, y: 0 });

const svgRef = ref<SVGSVGElement | null>(null);
const mapGroupRef = ref<SVGGElement | null>(null);

const zoomBehavior = zoom<SVGSVGElement, unknown>()
  .scaleExtent([1, 5])
  .translateExtent([
    [-40, -20],
    [MAP_WIDTH + 40, MAP_HEIGHT + 20],
  ])
  .on("zoom", (event: D3ZoomEvent<SVGSVGElement, unknown>) => {
    if (mapGroupRef.value) {
      mapGroupRef.value.setAttribute("transform", event.transform.toString());
    }
    if (event.sourceEvent) {
      activeRegionId.value = "";
    }
  });

function handleKeyDown(event: KeyboardEvent) {
  if (event.key === "Escape" && selectedCountry.value) {
    closeDrawer();
  }
}

onMounted(() => {
  if (svgRef.value) {
    select(svgRef.value).call(zoomBehavior);
  }
  window.addEventListener("keydown", handleKeyDown);
});

onUnmounted(() => {
  window.removeEventListener("keydown", handleKeyDown);
});

function animateTransform(transform: ReturnType<typeof zoomIdentity.scale>) {
  if (!svgRef.value) return;
  select(svgRef.value)
    .interrupt()
    .transition()
    .duration(750)
    .ease(easeCubicInOut)
    .call(zoomBehavior.transform, transform);
}

function focusRegion(region: RegionPreset) {
  activeRegionId.value = region.id;
  selectedCountry.value = null;
  animateTransform(zoomIdentity.translate(region.x, region.y).scale(region.scale));
}

function focusCountry(country: CountryFeature) {
  const [[x0, y0], [x1, y1]] = country.bounds;
  const dx = Math.max(x1 - x0, 24);
  const dy = Math.max(y1 - y0, 24);
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;

  const scale = Math.min(4.2, Math.max(1.6, 0.35 / Math.max(dx / MAP_WIDTH, dy / MAP_HEIGHT)));
  // Desloca levemente para a esquerda para não ficar atrás do drawer direito
  const tx = MAP_WIDTH * 0.42 - scale * cx;
  const ty = MAP_HEIGHT * 0.5 - scale * cy;

  activeRegionId.value = "";
  animateTransform(zoomIdentity.translate(tx, ty).scale(scale));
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
  const worldPreset = REGION_PRESETS[0];
  if (worldPreset) {
    activeRegionId.value = worldPreset.id;
    animateTransform(zoomIdentity);
  }
}

function handleMouseMove(event: MouseEvent) {
  const padding = 180;
  const x =
    event.clientX + padding > window.innerWidth
      ? event.clientX - 165
      : event.clientX + 16;
  const y =
    event.clientY + 70 > window.innerHeight
      ? event.clientY - 56
      : event.clientY + 16;

  cursorPos.value = { x, y };
}

function getCountryFill(country: CountryFeature): string {
  return activeTheme.value.scale[country.mockLevel] ?? "#cbd5e1";
}
</script>

<template>
  <div
    class="map-shell"
    :style="{ '--accent': activeTheme.accent }"
    @mousemove="handleMouseMove"
  >
    <!-- Seletor superior de paletas visuais (PoC de cores) -->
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

    <!-- Controles rápidos de região -->
    <nav class="region-bar" aria-label="Zoom por região">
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

    <!-- Mapa Vetorial 2D Editorial -->
    <svg
      ref="svgRef"
      :viewBox="`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`"
      class="world-svg"
      role="img"
      aria-label="Mapa-múndi interativo"
    >
      <defs>
        <radialGradient id="ocean-gradient" cx="50%" cy="45%" r="60%">
          <stop offset="0%" stop-color="#ffffff" />
          <stop offset="100%" stop-color="#dbeafe" />
        </radialGradient>

        <filter id="land-shadow" x="-5%" y="-5%" width="110%" height="110%">
          <feDropShadow
            dx="0"
            dy="3"
            stdDeviation="3"
            flood-color="#0f172a"
            flood-opacity="0.12"
          />
        </filter>
      </defs>

      <g ref="mapGroupRef">
        <!-- Esfera do Oceano -->
        <path :d="scene.spherePath" class="ocean-sphere" />

        <!-- Grade de Latitude / Longitude -->
        <path :d="scene.graticulePath" class="graticule-lines" />

        <!-- Continentes e Países -->
        <g
          class="countries-layer"
          :class="{ 'has-focus': Boolean(hoveredCountry || selectedCountry) }"
          filter="url(#land-shadow)"
        >
          <path
            v-for="country in scene.countries"
            :key="country.id"
            v-memo="[
              getCountryFill(country),
              selectedCountry?.id === country.id,
              hoveredCountry?.id === country.id,
            ]"
            :d="country.pathData"
            :style="{ fill: getCountryFill(country) }"
            class="country-path"
            :class="{
              selected: selectedCountry?.id === country.id,
              hovered: hoveredCountry?.id === country.id,
            }"
            @mouseenter="hoveredCountry = country"
            @mouseleave="hoveredCountry = null"
            @click="toggleSelectCountry(country)"
          />
        </g>
      </g>
    </svg>

    <!-- Tooltip flutuante -->
    <Transition name="fade">
      <div
        v-if="hoveredCountry"
        class="tooltip"
        :style="{
          transform: `translate(${cursorPos.x}px, ${cursorPos.y}px)`,
        }"
      >
        <div class="tooltip-title">
          <span
            class="tooltip-swatch"
            :style="{ backgroundColor: getCountryFill(hoveredCountry) }"
          />
          <strong>{{ hoveredCountry.name }}</strong>
        </div>
        <span class="tooltip-hint">Clique para aproximar</span>
      </div>
    </Transition>

    <!-- Drawer lateral -->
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
          Pressione <strong>ESC</strong> ou clique no ✕ para voltar à visão global.
        </p>
      </aside>
    </Transition>
  </div>
</template>

<style scoped>
.map-shell {
  position: relative;
  width: 100vw;
  height: 100vh;
  background: radial-gradient(circle at 50% 40%, #f8fafc 0%, #e2e8f0 100%);
  overflow: hidden;
  font-family: system-ui, -apple-system, sans-serif;
}

.world-svg {
  width: 100%;
  height: 100%;
  cursor: grab;
}

.world-svg:active {
  cursor: grabbing;
}

.ocean-sphere {
  fill: url(#ocean-gradient);
  stroke: #cbd5e1;
  stroke-width: 1px;
}

.graticule-lines {
  fill: none;
  stroke: #94a3b8;
  stroke-width: 0.35px;
  stroke-opacity: 0.35;
  pointer-events: none;
}

.countries-layer.has-focus .country-path {
  opacity: 0.72;
}

.country-path {
  stroke: #ffffff;
  stroke-width: 0.5px;
  stroke-linejoin: round;
  transition:
    fill 380ms ease,
    opacity 200ms ease,
    stroke-width 150ms ease;
  cursor: pointer;
}

.countries-layer.has-focus .country-path.hovered,
.countries-layer.has-focus .country-path.selected {
  opacity: 1;
}

.country-path.hovered {
  stroke: #0f172a;
  stroke-width: 1px;
}

.country-path.selected {
  stroke: #0f172a;
  stroke-width: 1.3px;
}

.top-bar {
  position: absolute;
  top: 20px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 10;
}

.theme-pills,
.region-bar {
  display: flex;
  gap: 6px;
  background: rgba(255, 255, 255, 0.88);
  backdrop-filter: blur(12px);
  padding: 6px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.7);
  box-shadow: 0 8px 24px rgba(15, 23, 42, 0.08);
}

.region-bar {
  position: absolute;
  bottom: 24px;
  left: 24px;
  z-index: 10;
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
  color: #334155;
  cursor: pointer;
  transition: all 180ms ease;
  white-space: nowrap;
}

.pill-btn:hover {
  background: rgba(148, 163, 184, 0.16);
}

.pill-btn.active {
  background: var(--accent);
  color: #ffffff;
  box-shadow: 0 2px 10px rgba(15, 23, 42, 0.15);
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
  background: rgba(15, 23, 42, 0.94);
  backdrop-filter: blur(6px);
  color: #f8fafc;
  padding: 9px 13px;
  border-radius: 10px;
  font-size: 13px;
  display: flex;
  flex-direction: column;
  gap: 3px;
  box-shadow: 0 12px 28px rgba(0, 0, 0, 0.22);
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
  position: absolute;
  top: 24px;
  right: 24px;
  bottom: 24px;
  width: 340px;
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(12px);
  border-radius: 20px;
  padding: 24px;
  box-shadow: 0 16px 40px rgba(15, 23, 42, 0.14);
  z-index: 15;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.drawer-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.drawer-header h2 {
  margin: 0;
  font-size: 20px;
  color: #0f172a;
}

.close-btn {
  border: none;
  background: #f1f5f9;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  cursor: pointer;
  font-weight: bold;
  color: #475569;
  transition: background 150ms ease;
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
    transform 300ms cubic-bezier(0.16, 1, 0.3, 1),
    opacity 220ms ease;
}

.drawer-enter-from,
.drawer-leave-to {
  transform: translateX(28px);
  opacity: 0;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 120ms ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>