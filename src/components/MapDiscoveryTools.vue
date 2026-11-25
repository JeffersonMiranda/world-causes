<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref } from "vue";
import type { GlobalCause } from "../constants/causesCatalog";
import type { CountryQuickInsight } from "../utils/countryQuickInfo";
import type { CountryFeature } from "../utils/mapGeometry";

export interface RankedCountryItem {
  country: CountryFeature;
  insight: CountryQuickInsight;
}

const props = defineProps<{
  countries: CountryFeature[];
  insightsMap: Map<string, CountryQuickInsight>;
  activeCause: GlobalCause;
}>();

const emit = defineEmits<{
  (e: "select-country", country: CountryFeature): void;
}>();

const isSearchOpen = ref(false);
const isPanoramaOpen = ref(false);
const searchQuery = ref("");
const searchInputRef = ref<HTMLInputElement | null>(null);

const searchableList = computed(() => {
  return props.countries
    .map((country) => ({
      country,
      insight: props.insightsMap.get(country.id)!,
    }))
    .filter((item) => Boolean(item.insight));
});

const filteredResults = computed(() => {
  const q = searchQuery.value.trim().toLowerCase();
  const base = searchableList.value;

  if (!q) {
    // Quando vazio, prioriza os países que possuem dados na causa ativa
    return [...base]
      .sort((a, b) => Number(b.insight.hasData) - Number(a.insight.hasData))
      .slice(0, 8);
  }

  return base
    .filter(
      ({ country, insight }) =>
        insight.displayName.toLowerCase().includes(q) ||
        country.name.toLowerCase().includes(q),
    )
    .slice(0, 8);
});

const panoramaData = computed(() => {
  const withData = searchableList.value.filter((item) => item.insight.hasData);

  const criticalTop = [...withData]
    .sort((a, b) => b.insight.level - a.insight.level)
    .slice(0, 3);

  const bestTop = [...withData]
    .sort((a, b) => a.insight.level - b.insight.level)
    .slice(0, 3);

  return {
    totalWithData: withData.length,
    criticalTop,
    bestTop,
  };
});

async function openSearch() {
  isPanoramaOpen.value = false;
  isSearchOpen.value = true;
  searchQuery.value = "";
  await nextTick();
  searchInputRef.value?.focus();
}

function togglePanorama() {
  isSearchOpen.value = false;
  isPanoramaOpen.value = !isPanoramaOpen.value;
}

function chooseCountry(country: CountryFeature) {
  isSearchOpen.value = false;
  isPanoramaOpen.value = false;
  emit("select-country", country);
}

function handleEnterFirst() {
  const first = filteredResults.value[0];
  if (first) {
    chooseCountry(first.country);
  }
}

function handleGlobalKeydown(event: KeyboardEvent) {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    if (isSearchOpen.value) {
      isSearchOpen.value = false;
    } else {
      openSearch();
    }
  } else if (event.key === "Escape") {
    if (isSearchOpen.value) isSearchOpen.value = false;
    if (isPanoramaOpen.value) isPanoramaOpen.value = false;
  }
}

onMounted(() => {
  window.addEventListener("keydown", handleGlobalKeydown);
});

onUnmounted(() => {
  window.removeEventListener("keydown", handleGlobalKeydown);
});
</script>

<template>
  <!-- Botões Compactos de Descoberta -->
  <div class="discovery-triggers">
    <button
      type="button"
      class="discovery-pill"
      aria-label="Buscar país"
      @click="openSearch"
    >
      <svg
        viewBox="0 0 24 24"
        width="14"
        height="14"
        fill="none"
        stroke="currentColor"
        stroke-width="2.3"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <circle cx="11" cy="11" r="8" />
        <path d="m21 21-4.3-4.3" />
      </svg>
      <span>Buscar</span>
      <kbd class="kbd-hint">⌘K</kbd>
    </button>

    <button
      type="button"
      class="discovery-pill"
      :class="{ active: isPanoramaOpen }"
      aria-label="Ver panorama da causa"
      @click="togglePanorama"
    >
      <svg
        viewBox="0 0 24 24"
        width="14"
        height="14"
        fill="none"
        stroke="currentColor"
        stroke-width="2.3"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="M3 3v18h18" />
        <path d="m19 9-5 5-4-4-3 3" />
      </svg>
      <span>Panorama</span>
    </button>
  </div>

  <!-- Card Flutuante de Panorama / Destaques -->
  <Transition name="pop">
    <section
      v-if="isPanoramaOpen"
      class="panorama-card"
      aria-label="Panorama da causa"
    >
      <div class="card-top">
        <div>
          <span class="card-eyebrow">Panorama • {{ activeCause.label }}</span>
          <h3>Destaques no Mapa</h3>
        </div>
        <button
          type="button"
          class="mini-close"
          aria-label="Fechar panorama"
          @click="isPanoramaOpen = false"
        >
          ✕
        </button>
      </div>

      <template v-if="panoramaData.totalWithData > 0">
        <div class="rank-group">
          <span class="rank-group-title">Maior Atenção</span>
          <button
            v-for="item in panoramaData.criticalTop"
            :key="item.country.id"
            type="button"
            class="rank-row"
            @click="chooseCountry(item.country)"
          >
            <span class="rank-flag">{{ item.insight.flag }}</span>
            <div class="rank-info">
              <strong>{{ item.insight.displayName }}</strong>
              <span>{{ item.insight.headlineMetric }}</span>
            </div>
            <span
              class="rank-dot"
              :style="{
                backgroundColor: activeCause.scale[item.insight.level],
              }"
            />
          </button>
        </div>

        <div class="rank-group">
          <span class="rank-group-title">Melhores Indicadores</span>
          <button
            v-for="item in panoramaData.bestTop"
            :key="item.country.id"
            type="button"
            class="rank-row"
            @click="chooseCountry(item.country)"
          >
            <span class="rank-flag">{{ item.insight.flag }}</span>
            <div class="rank-info">
              <strong>{{ item.insight.displayName }}</strong>
              <span>{{ item.insight.headlineMetric }}</span>
            </div>
            <span
              class="rank-dot"
              :style="{
                backgroundColor: activeCause.scale[item.insight.level],
              }"
            />
          </button>
        </div>
      </template>

      <p v-else class="panorama-empty">
        Ainda não há países ranqueados para
        <strong>{{ activeCause.label }}</strong> nesta etapa. Selecione
        <strong>Água Limpa</strong> para explorar os destaques da América do
        Sul.
      </p>
    </section>
  </Transition>

  <!-- Command Palette de Busca Rápida -->
  <Transition name="fade">
    <div
      v-if="isSearchOpen"
      class="search-backdrop"
      @click.self="isSearchOpen = false"
    >
      <div class="search-modal" role="dialog" aria-label="Buscar país">
        <div class="search-input-row">
          <svg
            viewBox="0 0 24 24"
            width="18"
            height="18"
            fill="none"
            stroke="#64748b"
            stroke-width="2.2"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </svg>
          <input
            ref="searchInputRef"
            v-model="searchQuery"
            type="text"
            class="search-input"
            placeholder="Digite o nome de um país (ex: Brasil, Peru, Chile)..."
            @keydown.enter="handleEnterFirst"
          />
          <button
            type="button"
            class="mini-close"
            aria-label="Fechar busca"
            @click="isSearchOpen = false"
          >
            ✕
          </button>
        </div>

        <div class="search-results">
          <button
            v-for="item in filteredResults"
            :key="item.country.id"
            type="button"
            class="search-item"
            @click="chooseCountry(item.country)"
          >
            <span class="search-flag">{{ item.insight.flag }}</span>
            <div class="search-item-text">
              <strong>{{ item.insight.displayName }}</strong>
              <span>{{ item.insight.headlineMetric }}</span>
            </div>
            <span
              class="search-badge"
              :style="{
                backgroundColor: item.insight.hasData
                  ? activeCause.scale[item.insight.level]
                  : '#e2e8f0',
                color: item.insight.hasData ? '#0f172a' : '#475569',
              }"
            >
              {{ item.insight.levelLabel }}
            </span>
          </button>

          <p v-if="filteredResults.length === 0" class="search-empty">
            Nenhum país encontrado para "{{ searchQuery }}".
          </p>
        </div>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.discovery-triggers {
  pointer-events: auto;
  display: flex;
  align-items: center;
  gap: 6px;
}

.discovery-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: rgba(255, 255, 255, 0.96);
  border: 1px solid rgba(255, 255, 255, 0.9);
  color: #0f172a;
  padding: 8px 14px;
  border-radius: 999px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  box-shadow: 0 8px 24px rgba(2, 6, 23, 0.35);
  transition:
    background-color 150ms ease,
    color 150ms ease,
    transform 150ms ease;
  white-space: nowrap;
}

.discovery-pill:hover {
  background: #ffffff;
  transform: translateY(-1px);
}

.discovery-pill.active {
  background: var(--accent);
  border-color: var(--accent);
  color: #ffffff;
}

.kbd-hint {
  font-family: inherit;
  font-size: 10px;
  font-weight: 700;
  padding: 2px 5px;
  border-radius: 5px;
  background: #f1f5f9;
  color: #64748b;
  border: 1px solid #cbd5e1;
}

/* Card de Panorama */
.panorama-card {
  position: fixed;
  bottom: 74px;
  left: 20px;
  width: min(340px, calc(100vw - 24px));
  background: rgba(255, 255, 255, 0.98);
  border: 1px solid #e2e8f0;
  border-radius: 20px;
  padding: 18px;
  box-shadow: 0 20px 44px rgba(2, 6, 23, 0.42);
  z-index: 25;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.card-top {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 8px;
}

.card-eyebrow {
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.4px;
  color: var(--accent);
}

.card-top h3 {
  margin: 2px 0 0;
  font-size: 16px;
  color: #0f172a;
}

.mini-close {
  border: none;
  background: #f1f5f9;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  font-weight: 700;
  color: #475569;
  cursor: pointer;
  flex-shrink: 0;
}

.mini-close:hover {
  background: #e2e8f0;
}

.rank-group {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.rank-group-title {
  font-size: 11px;
  font-weight: 700;
  color: #64748b;
  text-transform: uppercase;
  letter-spacing: 0.4px;
}

.rank-row {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  text-align: left;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 8px 10px;
  cursor: pointer;
  transition:
    border-color 150ms ease,
    background-color 150ms ease;
}

.rank-row:hover {
  background: #f1f5f9;
  border-color: var(--accent);
}

.rank-flag {
  font-size: 18px;
  line-height: 1;
}

.rank-info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.rank-info strong {
  font-size: 13px;
  color: #0f172a;
}

.rank-info span {
  font-size: 11px;
  color: #64748b;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.rank-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  border: 1px solid rgba(15, 23, 42, 0.25);
  flex-shrink: 0;
}

.panorama-empty {
  margin: 0;
  font-size: 13px;
  line-height: 1.5;
  color: #475569;
}

/* Modal de Busca Rápida */
.search-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(2, 6, 23, 0.55);
  z-index: 40;
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding: 96px 14px 14px;
}

.search-modal {
  width: min(460px, 100%);
  background: #ffffff;
  border-radius: 20px;
  border: 1px solid #e2e8f0;
  box-shadow: 0 24px 54px rgba(2, 6, 23, 0.5);
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.search-input-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 14px 16px;
  border-bottom: 1px solid #e2e8f0;
}

.search-input {
  flex: 1;
  border: none;
  outline: none;
  font-size: 14px;
  color: #0f172a;
  background: transparent;
}

.search-results {
  max-height: 320px;
  overflow-y: auto;
  padding: 8px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.search-item {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  text-align: left;
  border: none;
  background: transparent;
  padding: 9px 10px;
  border-radius: 12px;
  cursor: pointer;
  transition: background-color 140ms ease;
}

.search-item:hover {
  background: #f1f5f9;
}

.search-flag {
  font-size: 18px;
}

.search-item-text {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.search-item-text strong {
  font-size: 13.5px;
  color: #0f172a;
}

.search-item-text span {
  font-size: 11.5px;
  color: #64748b;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.search-badge {
  font-size: 11px;
  font-weight: 700;
  padding: 3px 8px;
  border-radius: 999px;
  white-space: nowrap;
}

.search-empty {
  margin: 0;
  padding: 18px;
  text-align: center;
  font-size: 13px;
  color: #64748b;
}

.pop-enter-active,
.pop-leave-active,
.fade-enter-active,
.fade-leave-active {
  transition:
    opacity 180ms ease,
    transform 180ms ease;
}

.pop-enter-from,
.pop-leave-to {
  opacity: 0;
  transform: translateY(8px);
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

@media (max-width: 767px) {
  .kbd-hint {
    display: none;
  }

  .panorama-card {
    left: 12px;
    right: 12px;
    bottom: 72px;
    width: auto;
  }

  .search-backdrop {
    padding-top: 72px;
  }
}
</style>