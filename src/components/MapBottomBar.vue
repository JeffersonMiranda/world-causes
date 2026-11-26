<script setup lang="ts">
import { useI18n } from "vue-i18n";
import type { GlobalCause } from "../constants/causesCatalog";
import type { CountryQuickInsight } from "../utils/countryQuickInfo";
import {
  type CountryFeature,
  REGION_PRESETS,
  type RegionPreset,
} from "../utils/mapGeometry";
import MapDiscoveryTools from "./MapDiscoveryTools.vue";

defineProps<{
  activeRegionId: string;
  activeCause: GlobalCause;
  hoveredLevel: number | null;
  levelCounts: [number, number, number, number, number];
  countries: CountryFeature[];
  insightsMap: Map<string, CountryQuickInsight>;
  isDrawerOpen: boolean;
}>();

const emit = defineEmits<{
  focusRegion: [region: RegionPreset];
  hoverLevel: [level: number | null];
  toggleLevel: [level: number];
  searchStateChange: [isOpen: boolean];
  overlayStateChange: [isOpen: boolean];
  selectCountry: [country: CountryFeature];
  zoomIn: [];
  zoomOut: [];
  resetView: [];
}>();

const { t, locale } = useI18n();

function setLocale(nextLocale: "pt" | "en") {
  locale.value = nextLocale;
}
</script>

<template>
  <div class="bottom-controls" :class="{ 'drawer-open': isDrawerOpen }">
    <nav class="region-bar" aria-label="Zoom by region">
      <button v-for="region in REGION_PRESETS" :key="region.id" type="button" class="pill-btn"
        :class="{ active: activeRegionId === region.id }" @click="emit('focusRegion', region)">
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
          " @mouseenter="emit('hoverLevel', levelIndex)" @mouseleave="emit('hoverLevel', null)"
        @click="emit('toggleLevel', levelIndex)" />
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

    <MapDiscoveryTools :countries="countries" :insights-map="insightsMap" :active-cause="activeCause"
      @search-state-change="emit('searchStateChange', $event)"
      @overlay-state-change="emit('overlayStateChange', $event)" @select-country="emit('selectCountry', $event)" />

    <div class="locale-bar" role="group" aria-label="Language selector">
      <button type="button" class="locale-btn" :class="{ active: locale === 'pt' }" :aria-pressed="locale === 'pt'"
        @click="setLocale('pt')">
        PT
      </button>
      <button type="button" class="locale-btn" :class="{ active: locale === 'en' }" :aria-pressed="locale === 'en'"
        @click="setLocale('en')">
        EN
      </button>
    </div>
  </div>

  <div class="zoom-controls" :class="{ 'drawer-open': isDrawerOpen }" role="group">
    <button type="button" class="zoom-btn" :aria-label="t('ui.zoomIn')" @click="emit('zoomIn')">
      +
    </button>
    <button type="button" class="zoom-btn" :aria-label="t('ui.zoomOut')" @click="emit('zoomOut')">
      −
    </button>
    <button type="button" class="zoom-btn reset-btn" :aria-label="t('ui.resetView')" :title="t('ui.resetView')"
      @click="emit('resetView')">
      ⟲
    </button>
  </div>
</template>

<style scoped>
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
.legend-bar,
.locale-bar {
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

.region-bar::-webkit-scrollbar,
.legend-bar::-webkit-scrollbar,
.locale-bar::-webkit-scrollbar {
  display: none;
}

.locale-bar {
  gap: 2px;
  padding: 4px;
  flex-shrink: 0;
}

.locale-btn {
  border: none;
  background: transparent;
  padding: 6px 11px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.04em;
  color: #475569;
  cursor: pointer;
  transition:
    background-color 150ms ease,
    color 150ms ease;
  line-height: 1;
}

.locale-btn:hover:not(.active) {
  background: rgba(148, 163, 184, 0.2);
  color: #0f172a;
}

.locale-btn.active {
  background: var(--accent);
  color: #ffffff;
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
}
</style>