<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { useI18n } from "vue-i18n";
import type { TouchSensitivityPreset } from "../composables/useMapViewport";
import type { GlobalCause } from "../constants/causesCatalog";
import { type SupportedLocale, setAppLocale } from "../i18n";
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
  touchSensitivity: TouchSensitivityPreset;
}>();

const emit = defineEmits<{
  focusRegion: [region: RegionPreset];
  hoverLevel: [level: number | null];
  toggleLevel: [level: number];
  searchStateChange: [isOpen: boolean];
  overlayStateChange: [isOpen: boolean];
  selectCountry: [country: CountryFeature];
  "update:touchSensitivity": [preset: TouchSensitivityPreset];
  zoomIn: [];
  zoomOut: [];
  resetView: [];
}>();

const { t, locale } = useI18n();

const isRegionsOpen = ref(false);
const isSettingsOpen = ref(false);
const mobileFooterRef = ref<HTMLElement | null>(null);
const pointerInsideSwatches = ref(false);
const pinnedLevel = ref<number | null>(null);

const touchOptions = computed<{ id: TouchSensitivityPreset; label: string }[]>(
  () =>
    locale.value === "pt"
      ? [
          { id: "low", label: "Suave" },
          { id: "medium", label: "Média" },
          { id: "high", label: "Rápida" },
        ]
      : [
          { id: "low", label: "Smooth" },
          { id: "medium", label: "Medium" },
          { id: "high", label: "Fast" },
        ],
);

function changeLocale(nextLocale: SupportedLocale) {
  setAppLocale(nextLocale);
}

function handleSwatchEnter(levelIndex: number) {
  pointerInsideSwatches.value = true;
  if (props.hoveredLevel !== levelIndex) {
    emit("hoverLevel", levelIndex);
  }
}

function handleSwatchesLeave() {
  pointerInsideSwatches.value = false;
  emit("hoverLevel", pinnedLevel.value);
}

function handleSwatchClick(levelIndex: number) {
  pinnedLevel.value = pinnedLevel.value === levelIndex ? null : levelIndex;
  emit("toggleLevel", levelIndex);
  emit("hoverLevel", pinnedLevel.value);
}

function handleSwatchFocus(levelIndex: number) {
  if (props.hoveredLevel !== levelIndex) {
    emit("hoverLevel", levelIndex);
  }
}

function handleSwatchBlur(event: FocusEvent) {
  const nextTarget = event.relatedTarget as HTMLElement | null;
  if (
    !pointerInsideSwatches.value &&
    !nextTarget?.closest(".legend-swatches")
  ) {
    emit("hoverLevel", pinnedLevel.value);
  }
}

function toggleRegionsPopover() {
  const next = !isRegionsOpen.value;
  isRegionsOpen.value = next;
  if (next) isSettingsOpen.value = false;
}

function toggleSettingsPopover() {
  const next = !isSettingsOpen.value;
  isSettingsOpen.value = next;
  if (next) isRegionsOpen.value = false;
}

function closeMobilePopovers() {
  isRegionsOpen.value = false;
  isSettingsOpen.value = false;
}

function handleMobileRegionSelect(region: RegionPreset) {
  emit("focusRegion", region);
  isRegionsOpen.value = false;
}

function handleRandomExplore() {
  closeMobilePopovers();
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
    (isRegionsOpen.value || isSettingsOpen.value) &&
    mobileFooterRef.value &&
    !mobileFooterRef.value.contains(event.target as Node)
  ) {
    closeMobilePopovers();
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
  <!-- DESKTOP CONTROLS (>= 768px) -->
  <div
    class="bottom-controls desktop-only"
    :class="{ 'drawer-open': isDrawerOpen }"
  >
    <nav class="region-bar" aria-label="Zoom by region">
      <button
        v-for="region in REGION_PRESETS"
        :key="region.id"
        type="button"
        class="pill-btn"
        :class="{ active: activeRegionId === region.id }"
        @click="emit('focusRegion', region)"
      >
        {{ t(`regions.${region.id}`) }}
      </button>
    </nav>

    <div class="legend-bar" role="group" :aria-label="t('ui.better')">
      <span class="legend-label">{{ t("ui.better") }}</span>

      <div
        class="legend-swatches"
        @mouseenter="pointerInsideSwatches = true"
        @mouseleave="handleSwatchesLeave"
      >
        <button
          v-for="(color, levelIndex) in activeCause.scale"
          :key="levelIndex"
          type="button"
          class="legend-swatch-btn"
          :class="{
            active: hoveredLevel === levelIndex || pinnedLevel === levelIndex,
            pinned: pinnedLevel === levelIndex,
          }"
          :aria-label="
            t('ui.levelCount', {
              level: levelIndex + 1,
              count: levelCounts[levelIndex],
            })
          "
          :aria-pressed="pinnedLevel === levelIndex"
          @mouseenter="handleSwatchEnter(levelIndex)"
          @focus="handleSwatchFocus(levelIndex)"
          @blur="handleSwatchBlur"
          @click="handleSwatchClick(levelIndex)"
        >
          <span
            class="legend-swatch-chip"
            :style="{ backgroundColor: color }"
          />
        </button>
      </div>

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

    <MapDiscoveryTools
      :countries="countries"
      :insights-map="insightsMap"
      :active-cause="activeCause"
      @search-state-change="emit('searchStateChange', $event)"
      @overlay-state-change="emit('overlayStateChange', $event)"
      @select-country="emit('selectCountry', $event)"
    />

    <div class="locale-bar" role="group" aria-label="Language selector">
      <button
        type="button"
        class="locale-btn"
        :class="{ active: locale === 'pt' }"
        @click="changeLocale('pt')"
      >
        PT
      </button>
      <button
        type="button"
        class="locale-btn"
        :class="{ active: locale === 'en' }"
        @click="changeLocale('en')"
      >
        EN
      </button>
    </div>
  </div>

  <div
    class="zoom-controls desktop-only"
    :class="{ 'drawer-open': isDrawerOpen }"
    role="group"
  >
    <button
      type="button"
      class="zoom-btn"
      :aria-label="t('ui.zoomIn')"
      @click="emit('zoomIn')"
    >
      +
    </button>
    <button
      type="button"
      class="zoom-btn"
      :aria-label="t('ui.zoomOut')"
      @click="emit('zoomOut')"
    >
      −
    </button>
    <button
      type="button"
      class="zoom-btn reset-btn"
      :aria-label="t('ui.resetView')"
      :title="t('ui.resetView')"
      @click="emit('resetView')"
    >
      ⟲
    </button>
  </div>

  <!-- MOBILE 2-LAYER FOOTER: MAP HUD + THUMB DOCK (<= 767px) -->
  <div
    ref="mobileFooterRef"
    class="mobile-footer-stack mobile-only"
    :class="{ 'drawer-open': isDrawerOpen }"
  >
    <!-- Popover de Regiões (abre acima do HUD) -->
    <Transition name="popover-up">
      <div v-if="isRegionsOpen" class="mobile-regions-popover" role="group">
        <button
          v-for="region in REGION_PRESETS"
          :key="region.id"
          type="button"
          class="region-chip"
          :class="{ active: activeRegionId === region.id }"
          @click="handleMobileRegionSelect(region)"
        >
          {{ t(`regions.${region.id}`) }}
        </button>
      </div>
    </Transition>

    <!-- Popover de Configurações (Idioma + Sensibilidade ao Toque) -->
    <Transition name="popover-up">
      <div
        v-if="isSettingsOpen"
        class="mobile-settings-popover"
        role="dialog"
        :aria-label="locale === 'pt' ? 'Configurações' : 'Settings'"
      >
        <div class="settings-row">
          <span class="settings-label">
            {{ locale === "pt" ? "Idioma" : "Language" }}
          </span>
          <div class="settings-segmented" role="group">
            <button
              type="button"
              class="settings-seg-btn"
              :class="{ active: locale === 'pt' }"
              @click="changeLocale('pt')"
            >
              Português
            </button>
            <button
              type="button"
              class="settings-seg-btn"
              :class="{ active: locale === 'en' }"
              @click="changeLocale('en')"
            >
              English
            </button>
          </div>
        </div>

        <div class="settings-divider" />

        <div class="settings-row">
          <span class="settings-label">
            {{
              locale === "pt" ? "Sensibilidade do toque" : "Touch sensitivity"
            }}
          </span>
          <div class="settings-segmented" role="group">
            <button
              v-for="opt in touchOptions"
              :key="opt.id"
              type="button"
              class="settings-seg-btn"
              :class="{ active: touchSensitivity === opt.id }"
              @click="emit('update:touchSensitivity', opt.id)"
            >
              {{ opt.label }}
            </button>
          </div>
        </div>
      </div>
    </Transition>

    <!-- Camada 1: HUD Contextual do Mapa (Legenda Interativa + Configurações + Reset) -->
    <div class="mobile-hud-row">
      <div class="hud-legend-pill" role="group">
        <span class="hud-legend-text">{{ t("ui.better") }}</span>
        <div class="hud-swatches">
          <button
            v-for="(color, levelIndex) in activeCause.scale"
            :key="levelIndex"
            type="button"
            class="hud-swatch"
            :class="{ active: hoveredLevel === levelIndex }"
            :style="{ backgroundColor: color }"
            :aria-label="
              t('ui.levelCount', {
                level: levelIndex + 1,
                count: levelCounts[levelIndex],
              })
            "
            @click="handleSwatchClick(levelIndex)"
          />
        </div>
        <span class="hud-legend-text">{{ t("ui.critical") }}</span>
        <span v-if="hoveredLevel !== null" class="hud-level-badge">
          {{ levelCounts[hoveredLevel] }}
        </span>
      </div>

      <div class="hud-utils-group">
        <button
          type="button"
          class="hud-settings-btn"
          :class="{ active: isSettingsOpen }"
          :aria-label="locale === 'pt' ? 'Configurações' : 'Settings'"
          :aria-expanded="isSettingsOpen"
          @click.stop="toggleSettingsPopover"
        >
          <svg
            viewBox="0 0 24 24"
            width="15"
            height="15"
            fill="none"
            stroke="currentColor"
            stroke-width="2.1"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="3" />
            <path
              d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"
            />
          </svg>
          <span>{{ locale === "pt" ? "Configurações" : "Settings" }}</span>
        </button>

        <button
          type="button"
          class="hud-reset-btn"
          :aria-label="t('ui.resetView')"
          @click="emit('resetView')"
        >
          ⟲
        </button>
      </div>
    </div>

    <!-- Camada 2: Thumb Dock Principal (4 colunas iguais) -->
    <nav class="mobile-thumb-dock" aria-label="Map navigation">
      <!-- Colunas 1 e 2: Buscar e Panorama (vindos do MapDiscoveryTools) -->
      <div class="discovery-grid-bridge">
        <MapDiscoveryTools
          :countries="countries"
          :insights-map="insightsMap"
          :active-cause="activeCause"
          @search-state-change="
            closeMobilePopovers();
            emit('searchStateChange', $event);
          "
          @overlay-state-change="
            closeMobilePopovers();
            emit('overlayStateChange', $event);
          "
          @select-country="emit('selectCountry', $event)"
        />
      </div>

      <!-- Coluna 3: Seletor de Região -->
      <button
        type="button"
        class="dock-tab-btn"
        :class="{ active: isRegionsOpen || activeRegionId !== 'world' }"
        @click.stop="toggleRegionsPopover"
      >
        <svg
          viewBox="0 0 24 24"
          width="18"
          height="18"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="10" />
          <path
            d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"
          />
        </svg>

        <span class="dock-tab-label">
          {{ t(`regions.${activeRegionId || "world"}`) }}
        </span>
      </button>

      <!-- Coluna 4: Descoberta Aleatória -->
      <button type="button" class="dock-tab-btn" @click="handleRandomExplore">
        <svg
          viewBox="0 0 24 24"
          width="18"
          height="18"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <rect width="18" height="18" x="3" y="3" rx="3" />
          <circle cx="8.5" cy="8.5" r="1" fill="currentColor" />
          <circle cx="15.5" cy="8.5" r="1" fill="currentColor" />
          <circle cx="12" cy="12" r="1" fill="currentColor" />
          <circle cx="8.5" cy="15.5" r="1" fill="currentColor" />
          <circle cx="15.5" cy="15.5" r="1" fill="currentColor" />
        </svg>
        <span class="dock-tab-label">
          {{ locale === "pt" ? "Explorar" : "Explore" }}
        </span>
      </button>
    </nav>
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
  scrollbar-width: none;
}

.region-bar,
.locale-bar {
  overflow-x: auto;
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
  padding: 5px 14px;
  gap: 6px;
  flex-shrink: 0;
  user-select: none;
}

.legend-label {
  font-size: 11px;
  font-weight: 700;
  color: #475569;
  text-transform: uppercase;
  letter-spacing: 0.4px;
  white-space: nowrap;
}

.legend-count {
  margin-left: 4px;
  padding-left: 8px;
  border-left: 1px solid #cbd5e1;
  font-size: 11px;
  font-weight: 700;
  color: #0f172a;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
  pointer-events: none;
}

.legend-swatches {
  display: inline-flex;
  align-items: center;
  gap: 0;
}

.legend-swatch-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 24px;
  padding: 0;
  margin: 0;
  border: none;
  background: transparent;
  cursor: pointer;
  outline: none;
}

.legend-swatch-chip {
  display: block;
  width: 22px;
  height: 14px;
  border-radius: 4px;
  border: 1.5px solid rgba(15, 23, 42, 0.25);
  pointer-events: none;
  transition:
    transform 150ms ease,
    border-color 150ms ease,
    box-shadow 150ms ease;
}

.legend-swatch-btn:hover .legend-swatch-chip,
.legend-swatch-btn:focus-visible .legend-swatch-chip,
.legend-swatch-btn.active .legend-swatch-chip {
  transform: scale(1.22);
  border-color: #0f172a;
  box-shadow: 0 2px 8px rgba(15, 23, 42, 0.25);
}

.legend-swatch-btn.pinned .legend-swatch-chip {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

.legend-swatch-btn:focus-visible .legend-swatch-chip {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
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
    display: flex;
  }

  .mobile-footer-stack {
    position: fixed;
    left: 12px;
    right: 12px;
    bottom: max(12px, env(safe-area-inset-bottom));
    z-index: 15;
    flex-direction: column;
    gap: 8px;
    pointer-events: none;
    transition:
      opacity 180ms ease,
      transform 180ms ease;
  }

  .mobile-footer-stack.drawer-open {
    opacity: 0;
    transform: translateY(18px);
    pointer-events: none;
  }

  /* Popover de Regiões */
  .mobile-regions-popover {
    pointer-events: auto;
    display: flex;
    align-items: center;
    gap: 6px;
    background: rgba(255, 255, 255, 0.98);
    padding: 7px 10px;
    border-radius: 999px;
    border: 1px solid rgba(255, 255, 255, 0.95);
    box-shadow: 0 10px 26px rgba(2, 6, 23, 0.36);
    overflow-x: auto;
    scrollbar-width: none;
  }

  .mobile-regions-popover::-webkit-scrollbar {
    display: none;
  }

  .region-chip {
    border: none;
    background: #f1f5f9;
    color: #1e293b;
    padding: 7px 13px;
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

  .region-chip.active {
    background: var(--accent);
    color: #ffffff;
  }

  /* Popover de Configurações */
  .mobile-settings-popover {
    pointer-events: auto;
    display: flex;
    flex-direction: column;
    gap: 10px;
    background: rgba(255, 255, 255, 0.98);
    padding: 12px 14px;
    border-radius: 20px;
    border: 1px solid rgba(255, 255, 255, 0.95);
    box-shadow: 0 12px 30px rgba(2, 6, 23, 0.38);
  }

  .settings-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
  }

  .settings-label {
    font-size: 12px;
    font-weight: 700;
    color: #1e293b;
    white-space: nowrap;
  }

  .settings-segmented {
    display: inline-flex;
    align-items: center;
    background: #f1f5f9;
    padding: 3px;
    border-radius: 999px;
    gap: 2px;
  }

  .settings-seg-btn {
    border: none;
    background: transparent;
    color: #475569;
    font-size: 11.5px;
    font-weight: 700;
    padding: 5px 10px;
    border-radius: 999px;
    cursor: pointer;
    white-space: nowrap;
    transition:
      background-color 150ms ease,
      color 150ms ease;
  }

  .settings-seg-btn.active {
    background: var(--accent);
    color: #ffffff;
    box-shadow: 0 2px 6px rgba(15, 23, 42, 0.16);
  }

  .settings-divider {
    height: 1px;
    background: #e2e8f0;
  }

  /* Camada 1: HUD Contextual */
  .mobile-hud-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    width: 100%;
  }

  .hud-legend-pill {
    pointer-events: auto;
    flex: 1;
    min-width: 0;
    height: 36px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 5px;
    background: rgba(255, 255, 255, 0.95);
    padding: 0 10px;
    border-radius: 999px;
    border: 1px solid rgba(255, 255, 255, 0.9);
    box-shadow: 0 6px 18px rgba(2, 6, 23, 0.28);
  }

  .hud-legend-text {
    font-size: 9.5px;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.3px;
    color: #475569;
    white-space: nowrap;
  }

  .hud-swatches {
    display: flex;
    align-items: center;
    gap: 3px;
  }

  .hud-swatch {
    width: 17px;
    height: 12px;
    border-radius: 3px;
    border: 1px solid rgba(15, 23, 42, 0.22);
    padding: 0;
    cursor: pointer;
    transition:
      transform 140ms ease,
      border-color 140ms ease;
  }

  .hud-swatch.active {
    transform: scale(1.22);
    border: 1.5px solid #0f172a;
    box-shadow: 0 2px 6px rgba(15, 23, 42, 0.25);
  }

  .hud-level-badge {
    padding-left: 5px;
    border-left: 1px solid #cbd5e1;
    font-size: 10.5px;
    font-weight: 800;
    color: #0f172a;
    white-space: nowrap;
  }

  .hud-utils-group {
    pointer-events: auto;
    display: flex;
    align-items: center;
    gap: 5px;
    flex-shrink: 0;
  }

  .hud-settings-btn {
    height: 36px;
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 0 11px;
    border-radius: 999px;
    border: 1px solid rgba(255, 255, 255, 0.9);
    background: rgba(255, 255, 255, 0.95);
    color: #1e293b;
    font-size: 11px;
    font-weight: 700;
    box-shadow: 0 6px 18px rgba(2, 6, 23, 0.28);
    cursor: pointer;
    white-space: nowrap;
    transition:
      background-color 150ms ease,
      color 150ms ease,
      border-color 150ms ease;
  }

  .hud-settings-btn.active {
    background: var(--accent);
    border-color: var(--accent);
    color: #ffffff;
  }

  .hud-reset-btn {
    width: 36px;
    height: 36px;
    border-radius: 999px;
    border: 1px solid rgba(255, 255, 255, 0.9);
    background: rgba(255, 255, 255, 0.95);
    color: #0f172a;
    font-size: 15px;
    font-weight: 700;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    box-shadow: 0 6px 18px rgba(2, 6, 23, 0.28);
    cursor: pointer;
  }

  /* Camada 2: Thumb Dock Principal (4 colunas iguais) */
  .mobile-thumb-dock {
    pointer-events: auto;
    position: relative;
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    align-items: stretch;
    gap: 4px;
    height: 56px;
    padding: 4px;
    border-radius: 20px;
    background: rgba(255, 255, 255, 0.97);
    border: 1px solid rgba(255, 255, 255, 0.95);
    box-shadow: 0 12px 30px rgba(2, 6, 23, 0.4);
  }

  .mobile-thumb-dock::before {
    content: "";
    position: absolute;
    inset: 0;
    border-radius: inherit;
    backdrop-filter: blur(12px);
    z-index: -1;
    pointer-events: none;
  }

  .discovery-grid-bridge,
  .discovery-grid-bridge :deep(> div) {
    display: contents;
  }

  .discovery-grid-bridge :deep(> div > button),
  .dock-tab-btn {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 3px;
    width: 100%;
    height: 100%;
    min-width: 0;
    padding: 4px 2px;
    border: none;
    border-radius: 15px;
    background: transparent;
    box-shadow: none;
    color: #334155;
    font-size: 11px;
    font-weight: 700;
    line-height: 1.1;
    cursor: pointer;
    transition:
      background-color 150ms ease,
      color 150ms ease;
  }

  .discovery-grid-bridge :deep(> div > button svg) {
    width: 18px;
    height: 18px;
    flex-shrink: 0;
  }

  .dock-tab-btn.active {
    background: color-mix(in srgb, var(--accent) 14%, transparent);
    color: var(--accent);
  }

  .dock-tab-label {
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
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
