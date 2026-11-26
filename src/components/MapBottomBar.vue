<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from "vue";
import { useI18n } from "vue-i18n";
import type { GlobalCause } from "../constants/causesCatalog";
import { setAppLocale, type SupportedLocale } from "../i18n";
import type { CountryQuickInsight } from "../utils/countryQuickInfo";
import {
  type CountryFeature,
  REGION_PRESETS,
  type RegionPreset,
} from "../utils/mapGeometry";
import MapDiscoveryTools from "./MapDiscoveryTools.vue";

const props = defineProps<{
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

const mobilePopover = ref<"regions" | "legend" | null>(null);
const mobileDockRef = ref<HTMLElement | null>(null);

function handleLocaleToggle() {
  const nextLocale: SupportedLocale = locale.value === "pt" ? "en" : "pt";
  setAppLocale(nextLocale);
}

function toggleMobilePopover(panel: "regions" | "legend") {
  mobilePopover.value = mobilePopover.value === panel ? null : panel;
}

function handleMobileRegionSelect(region: RegionPreset) {
  emit("focusRegion", region);
  mobilePopover.value = null;
}

function handleRandomExplore() {
  mobilePopover.value = null;
  const candidates = props.countries.filter((c) => {
    const id = String(c.id ?? "").padStart(3, "0");
    return props.insightsMap.has(id);
  });
  const pool = candidates.length > 0 ? candidates : props.countries;
  if (pool.length === 0) return;

  const randomCountry = pool[Math.floor(Math.random() * pool.length)]!;
  emit("selectCountry", randomCountry);
}

function handleClickOutside(event: MouseEvent) {
  if (
    mobilePopover.value &&
    mobileDockRef.value &&
    !mobileDockRef.value.contains(event.target as Node)
  ) {
    mobilePopover.value = null;
  }
}

onMounted(() => {
  document.addEventListener("click", handleClickOutside);
});

onBeforeUnmount(() => {
  document.removeEventListener("click", handleClickOutside);
});
</script>

<template>
  <!-- DESKTOP CONTROLS (inalterado acima de 768px) -->
  <div class="bottom-controls desktop-only" :class="{ 'drawer-open': isDrawerOpen }">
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
      <button type="button" class="locale-btn" :class="{ active: locale === 'pt' }" @click="setAppLocale('pt')">
        PT
      </button>
      <button type="button" class="locale-btn" :class="{ active: locale === 'en' }" @click="setAppLocale('en')">
        EN
      </button>
    </div>
  </div>

  <div class="zoom-controls desktop-only" :class="{ 'drawer-open': isDrawerOpen }" role="group">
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

  <!-- MOBILE THUMB DOCK (<= 767px) -->
  <div ref="mobileDockRef" class="mobile-dock-wrapper mobile-only" :class="{ 'drawer-open': isDrawerOpen }">
    <!-- Popover de Regiões -->
    <Transition name="popover-up">
      <div v-if="mobilePopover === 'regions'" class="mobile-popover regions-popover">
        <button v-for="region in REGION_PRESETS" :key="region.id" type="button" class="popover-chip"
          :class="{ active: activeRegionId === region.id }" @click="handleMobileRegionSelect(region)">
          {{ t(`regions.${region.id}`) }}
        </button>
      </div>
    </Transition>

    <!-- Popover da Escala de Cores -->
    <Transition name="popover-up">
      <div v-if="mobilePopover === 'legend'" class="mobile-popover legend-popover">
        <span class="legend-label">{{ t("ui.better") }}</span>
        <button v-for="(color, levelIndex) in activeCause.scale" :key="levelIndex" type="button"
          class="legend-swatch mobile-swatch" :class="{ active: hoveredLevel === levelIndex }"
          :style="{ backgroundColor: color }" @click="emit('toggleLevel', levelIndex)" />
        <span class="legend-label">{{ t("ui.critical") }}</span>
        <span v-if="hoveredLevel !== null" class="legend-count">
          {{ levelCounts[hoveredLevel] }}
        </span>
      </div>
    </Transition>

    <!-- Barra Principal na Zona do Polegar -->
    <div class="mobile-dock-row">
      <div class="mobile-dock">
        <MapDiscoveryTools :countries="countries" :insights-map="insightsMap" :active-cause="activeCause"
          @search-state-change="
            mobilePopover = null;
          emit('searchStateChange', $event);
          " @overlay-state-change="
            mobilePopover = null;
          emit('overlayStateChange', $event);
          " @select-country="emit('selectCountry', $event)" />

        <button type="button" class="dock-btn" :class="{
          active: mobilePopover === 'regions' || activeRegionId !== 'world',
        }" @click.stop="toggleMobilePopover('regions')">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.1">
            <circle cx="12" cy="12" r="10" />
            <path
              d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
          </svg>
          <span>{{ t(`regions.${activeRegionId}`) }}</span>
        </button>

        <button type="button" class="dock-btn" :class="{
          active: mobilePopover === 'legend' || hoveredLevel !== null,
        }" @click.stop="toggleMobilePopover('legend')">
          <span class="mini-scale-dot" :style="{
            background: `linear-gradient(90deg, ${activeCause.scale[0]}, ${activeCause.scale[2]}, ${activeCause.scale[4]})`,
          }" />
          <span>{{ locale === "pt" ? "Escala" : "Scale" }}</span>
        </button>

        <button type="button" class="dock-btn random-btn"
          :aria-label="locale === 'pt' ? 'País aleatório' : 'Random country'" @click="handleRandomExplore">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.1"
            stroke-linecap="round" stroke-linejoin="round">
            <rect width="18" height="18" x="3" y="3" rx="3" />
            <circle cx="8.5" cy="8.5" r="1" fill="currentColor" />
            <circle cx="15.5" cy="8.5" r="1" fill="currentColor" />
            <circle cx="12" cy="12" r="1" fill="currentColor" />
            <circle cx="8.5" cy="15.5" r="1" fill="currentColor" />
            <circle cx="15.5" cy="15.5" r="1" fill="currentColor" />
          </svg>
        </button>

        <button type="button" class="dock-locale-btn" @click="handleLocaleToggle">
          {{ locale.toUpperCase() }}
        </button>
      </div>

      <button type="button" class="mobile-reset-btn" :aria-label="t('ui.resetView')" @click="emit('resetView')">
        ⟲
      </button>
    </div>
  </div>
</template>

<style scoped>
.mobile-only {
  display: none;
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
  .desktop-only {
    display: none !important;
  }

  .mobile-only {
    display: block;
  }

  .mobile-dock-wrapper {
    position: fixed;
    left: 12px;
    right: 12px;
    bottom: max(14px, env(safe-area-inset-bottom));
    z-index: 15;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    pointer-events: none;
    transition:
      opacity 180ms ease,
      transform 180ms ease;
  }

  .mobile-dock-wrapper.drawer-open {
    opacity: 0;
    transform: translateY(16px);
    pointer-events: none;
  }

  .mobile-dock-row {
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    pointer-events: auto;
  }

  .mobile-dock {
    position: relative;
    display: flex;
    align-items: center;
    gap: 2px;
    background: rgba(255, 255, 255, 0.97);
    backdrop-filter: blur(12px);
    padding: 5px;
    border-radius: 999px;
    border: 1px solid rgba(255, 255, 255, 0.9);
    box-shadow: 0 10px 28px rgba(2, 6, 23, 0.42);
    max-width: calc(100vw - 74px);
    overflow: visible;
  }

  .dock-btn {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    border: none;
    background: transparent;
    color: #1e293b;
    padding: 8px 9px;
    border-radius: 999px;
    font-size: 12px;
    font-weight: 700;
    white-space: nowrap;
    cursor: pointer;
    flex-shrink: 0;
    transition:
      background-color 150ms ease,
      color 150ms ease;
  }

  .dock-btn.active {
    background: var(--accent);
    color: #ffffff;
  }

  .random-btn {
    padding: 8px 8px;
    color: #0f172a;
  }

  .mini-scale-dot {
    width: 15px;
    height: 10px;
    border-radius: 999px;
    border: 1px solid rgba(15, 23, 42, 0.25);
    flex-shrink: 0;
  }

  .dock-locale-btn {
    border: none;
    background: #f1f5f9;
    color: #0f172a;
    font-size: 11px;
    font-weight: 800;
    padding: 8px 9px;
    border-radius: 999px;
    cursor: pointer;
    flex-shrink: 0;
  }

  .mobile-reset-btn {
    width: 42px;
    height: 42px;
    border-radius: 999px;
    border: 1px solid rgba(255, 255, 255, 0.9);
    background: rgba(255, 255, 255, 0.97);
    color: #0f172a;
    font-size: 17px;
    font-weight: 700;
    display: flex;
    align-items: center;
    justify-content: center;
    box-shadow: 0 10px 28px rgba(2, 6, 23, 0.42);
    cursor: pointer;
    flex-shrink: 0;
  }

  .mobile-popover {
    pointer-events: auto;
    display: flex;
    align-items: center;
    gap: 6px;
    background: rgba(255, 255, 255, 0.98);
    padding: 8px 12px;
    border-radius: 999px;
    box-shadow: 0 10px 28px rgba(2, 6, 23, 0.38);
    max-width: 100%;
    overflow-x: auto;
    scrollbar-width: none;
  }

  .mobile-popover::-webkit-scrollbar {
    display: none;
  }

  .popover-chip {
    border: none;
    background: #f1f5f9;
    color: #1e293b;
    padding: 6px 12px;
    border-radius: 999px;
    font-size: 12px;
    font-weight: 700;
    white-space: nowrap;
    cursor: pointer;
  }

  .popover-chip.active {
    background: var(--accent);
    color: #ffffff;
  }

  .mobile-swatch {
    width: 26px;
    height: 18px;
  }

  .popover-up-enter-active,
  .popover-up-leave-active {
    transition:
      opacity 160ms ease,
      transform 160ms ease;
  }

  .popover-up-enter-from,
  .popover-up-leave-to {
    opacity: 0;
    transform: translateY(8px);
  }
}
</style>