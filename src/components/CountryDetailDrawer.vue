<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import type { GlobalCause } from "../constants/causesCatalog";
import type { CountryBasicProfile } from "../services/causesDataService";
import type {
  CountryQuickInsight,
  MetricBenchmark,
} from "../utils/countryQuickInfo";

const props = defineProps<{
  isOpen: boolean;
  insight: CountryQuickInsight | null;
  profile: CountryBasicProfile | null;
  activeCause: GlobalCause;
  benchmarks?: Record<string, MetricBenchmark>;
  fillColor: string;
}>();

const emit = defineEmits<{
  close: [];
  prevCountry: [];
  nextCountry: [];
  selectCountryId: [countryId: string];
}>();

const { t, locale, tm } = useI18n();
const previewStepIndex = ref<number | null>(null);

const sheetState = ref<"peek" | "full">("peek");
const dragOffsetY = ref(0);
const isDragging = ref(false);
const drawerRef = ref<HTMLElement | null>(null);
let touchStartY = 0;
let touchStartX = 0;

watch(
  () => props.isOpen,
  (open) => {
    if (open) {
      sheetState.value = "peek";
      dragOffsetY.value = 0;
      window.addEventListener("keydown", handleDrawerKeydown);
    } else {
      window.removeEventListener("keydown", handleDrawerKeydown);
    }
  },
  { immediate: true },
);

watch(
  () => props.insight?.displayName,
  () => {
    previewStepIndex.value = null;
    if (drawerRef.value) {
      drawerRef.value.scrollTop = 0;
    }
  },
);

function toggleSheetExpand() {
  sheetState.value = sheetState.value === "peek" ? "full" : "peek";
  if (sheetState.value === "peek" && drawerRef.value) {
    drawerRef.value.scrollTop = 0;
  }
}

function handleTouchStart(event: TouchEvent) {
  const touch = event.touches[0];
  if (!touch) return;

  const scrollTop = drawerRef.value?.scrollTop ?? 0;
  if (scrollTop > 4) return;

  touchStartY = touch.clientY;
  touchStartX = touch.clientX;
  isDragging.value = true;
  dragOffsetY.value = 0;
}

function handleTouchMove(event: TouchEvent) {
  if (!isDragging.value) return;
  const touch = event.touches[0];
  if (!touch) return;

  const deltaY = touch.clientY - touchStartY;
  const deltaX = touch.clientX - touchStartX;

  if (Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(dragOffsetY.value) < 6) {
    return;
  }

  dragOffsetY.value = Math.max(-120, deltaY);
}

function handleTouchEnd() {
  if (!isDragging.value) return;
  const delta = dragOffsetY.value;
  isDragging.value = false;
  dragOffsetY.value = 0;

  if (delta <= -45) {
    sheetState.value = "full";
  } else if (delta >= 55) {
    if (sheetState.value === "full") {
      sheetState.value = "peek";
      if (drawerRef.value) drawerRef.value.scrollTop = 0;
    } else {
      emit("close");
    }
  }
}

const sheetDynamicStyle = computed(() => {
  if (!isDragging.value || dragOffsetY.value === 0) return undefined;
  return {
    transform: `translateY(${dragOffsetY.value}px)`,
    transition: "none",
  };
});

const levelLabels = computed(() => (tm("levels") as string[]) ?? []);

const activeStepLabel = computed(() => {
  if (previewStepIndex.value !== null) {
    return levelLabels.value[previewStepIndex.value] ?? "";
  }
  return props.insight?.levelLabel ?? "";
});

const radialPercentage = computed<number | null>(() => {
  const metric = props.insight?.headlineMetric ?? "";
  const match = metric.match(/(\d+(?:[.,]\d+)?)\s*%/);
  if (!match?.[1]) return null;
  const parsed = Number.parseFloat(match[1].replace(",", "."));
  if (Number.isNaN(parsed)) return null;
  return Math.min(100, Math.max(0, parsed));
});

const RING_RADIUS = 23;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

const ringDashOffset = computed(() => {
  if (radialPercentage.value === null) return RING_CIRCUMFERENCE;
  return RING_CIRCUMFERENCE * (1 - radialPercentage.value / 100);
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

function extractSinglePct(value: string): number | null {
  if (value.includes("/")) return null;
  const match = value.match(/(\d+(?:[.,]\d+)?)\s*%/);
  if (!match?.[1]) return null;
  const num = Number.parseFloat(match[1].replace(",", "."));
  return Number.isNaN(num) ? null : Math.min(100, Math.max(0, num));
}

function getMetricBenchmark(label: string): MetricBenchmark | null {
  return props.benchmarks?.[label] ?? null;
}

function getMetricIconType(
  label: string,
):
  | "rural"
  | "sanitation"
  | "stress"
  | "food"
  | "energy"
  | "nature"
  | "education"
  | "health"
  | "governance"
  | "default" {
  const lower = label.toLowerCase();

  if (
    lower.includes("higiene") ||
    lower.includes("hygiene") ||
    lower.includes("rural") ||
    lower.includes("urban")
  ) {
    return "rural";
  }

  if (lower.includes("saneamento") || lower.includes("sanitation")) {
    return "sanitation";
  }

  if (
    lower.includes("óbito") ||
    lower.includes("deaths") ||
    lower.includes("estresse") ||
    lower.includes("stress") ||
    lower.includes("poluído") ||
    lower.includes("polluted") ||
    lower.includes("fora da escola") ||
    lower.includes("out of school") ||
    lower.includes("mortalidade") ||
    lower.includes("mortality")
  ) {
    return "stress";
  }

  if (
    lower.includes("vacina") ||
    lower.includes("immunization") ||
    lower.includes("médico") ||
    lower.includes("physician")
  ) {
    return "health";
  }

  if (
    lower.includes("alfabetiza") ||
    lower.includes("literacy") ||
    lower.includes("superior") ||
    lower.includes("higher education")
  ) {
    return "education";
  }

  if (
    lower.includes("aliment") ||
    lower.includes("food") ||
    lower.includes("fome") ||
    lower.includes("hunger") ||
    lower.includes("infantil") ||
    lower.includes("stunting") ||
    lower.includes("anemia")
  ) {
    return "food";
  }

  if (
    lower.includes("eletricidade") ||
    lower.includes("electricity") ||
    lower.includes("cozinha") ||
    lower.includes("cooking") ||
    lower.includes("co₂") ||
    lower.includes("metano") ||
    lower.includes("methane")
  ) {
    return "energy";
  }

  if (
    lower.includes("protegid") ||
    lower.includes("protected") ||
    lower.includes("florest") ||
    lower.includes("forest") ||
    lower.includes("agríc") ||
    lower.includes("agricult")
  ) {
    return "nature";
  }

  if (lower.includes("homicídio") || lower.includes("homicide")) {
    return "stress";
  }
  if (
    lower.includes("regime") ||
    lower.includes("democracia") ||
    lower.includes("democracy")
  ) {
    return "governance";
  }

  return "default";
}

function handleDrawerKeydown(event: KeyboardEvent) {
  if (!props.isOpen) return;

  const target = event.target as HTMLElement | null;
  if (
    target &&
    (target.tagName === "INPUT" ||
      target.tagName === "TEXTAREA" ||
      target.tagName === "SELECT" ||
      target.isContentEditable)
  ) {
    return;
  }

  if (event.key === "ArrowLeft") {
    event.preventDefault();
    emit("prevCountry");
  } else if (event.key === "ArrowRight") {
    event.preventDefault();
    emit("nextCountry");
  }
}

onUnmounted(() => {
  window.removeEventListener("keydown", handleDrawerKeydown);
});
</script>

<template>
  <Transition name="drawer">
    <aside
      v-if="isOpen && insight"
      ref="drawerRef"
      class="country-drawer"
      :class="`sheet-${sheetState}`"
      :style="sheetDynamicStyle"
      @touchstart.passive="handleTouchStart"
      @touchmove.passive="handleTouchMove"
      @touchend="handleTouchEnd"
    >
      <button
        type="button"
        class="mobile-drag-handle"
        :aria-label="
          sheetState === 'peek'
            ? locale === 'pt'
              ? 'Expandir detalhes'
              : 'Expand details'
            : locale === 'pt'
              ? 'Recolher detalhes'
              : 'Collapse details'
        "
        @click="toggleSheetExpand"
      >
        <span class="drag-pill" />
      </button>

      <header class="drawer-header">
        <div class="drawer-title-group">
          <img
            v-if="insight.flagUrl"
            :src="insight.flagUrl"
            :alt="insight.displayName"
            class="rect-flag-lg"
          />
          <span v-else class="drawer-flag">{{ insight.flag }}</span>

          <div class="drawer-title-row">
            <h2>{{ insight.displayName }}</h2>
            <span
              v-if="insight.hasData"
              class="mobile-peek-badge"
              :style="{ backgroundColor: fillColor }"
            >
              {{ insight.levelLabel }}
            </span>
          </div>
        </div>

        <div class="header-actions">
          <button
            type="button"
            class="tour-nav-btn mobile-only-flex"
            :aria-label="locale === 'pt' ? 'País anterior' : 'Previous country'"
            @click="emit('prevCountry')"
          >
            ‹
          </button>
          <button
            type="button"
            class="tour-nav-btn mobile-only-flex"
            :aria-label="locale === 'pt' ? 'Próximo país' : 'Next country'"
            @click="emit('nextCountry')"
          >
            ›
          </button>

          <button
            type="button"
            class="close-btn"
            :aria-label="t('ui.closePanel')"
            @click="emit('close')"
          >
            <svg
              viewBox="0 0 24 24"
              width="15"
              height="15"
              fill="none"
              stroke="currentColor"
              stroke-width="2.6"
              stroke-linecap="round"
            >
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
      </header>

      <template v-if="insight.hasData">
        <section
          class="hero-metric-card"
          :style="{
            '--level-color': fillColor,
            '--cause-color': activeCause.accent,
          }"
        >
          <div
            v-if="radialPercentage !== null"
            class="radial-gauge"
            aria-hidden="true"
          >
            <svg viewBox="0 0 56 56" class="radial-svg">
              <circle cx="28" cy="28" :r="RING_RADIUS" class="radial-track" />
              <circle
                cx="28"
                cy="28"
                :r="RING_RADIUS"
                class="radial-progress"
                :style="{
                  strokeDasharray: RING_CIRCUMFERENCE,
                  strokeDashoffset: ringDashOffset,
                }"
              />
            </svg>
            <span class="radial-value">{{ radialPercentage.toFixed(0) }}%</span>
          </div>

          <div class="hero-metric-copy">
            <strong class="hero-headline">{{ insight.headlineMetric }}</strong>
            <div class="mobile-peek-footer">
              <span class="trend-pill compact" :class="insight.trend">
                {{ insight.trendLabel }}
              </span>
              <button
                type="button"
                class="expand-sheet-btn"
                @click="toggleSheetExpand"
              >
                {{
                  sheetState === "peek"
                    ? locale === "pt"
                      ? "Detalhes ▲"
                      : "Details ▲"
                    : locale === "pt"
                      ? "Recolher ▼"
                      : "Collapse ▼"
                }}
              </button>
            </div>
          </div>
        </section>

        <div class="expandable-content">
          <!-- Subcards Empilhados com Extremos Globais (Melhor e Pior País) -->
          <section v-if="insight.metrics?.length" class="metrics-section">
            <div class="metrics-list">
              <article
                v-for="metric in insight.metrics"
                :key="metric.label"
                class="metric-card"
              >
                <div class="metric-header-row">
                  <span
                    class="metric-icon-badge"
                    :class="getMetricIconType(metric.label)"
                  >
                    <svg
                      v-if="getMetricIconType(metric.label) === 'rural'"
                      viewBox="0 0 24 24"
                      width="14"
                      height="14"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2.2"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    >
                      <path
                        d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"
                      />
                    </svg>

                    <svg
                      v-else-if="
                        getMetricIconType(metric.label) === 'sanitation'
                      "
                      viewBox="0 0 24 24"
                      width="14"
                      height="14"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2.2"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    >
                      <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
                    </svg>

                    <svg
                      v-else-if="getMetricIconType(metric.label) === 'nature'"
                      viewBox="0 0 24 24"
                      width="14"
                      height="14"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2.2"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    >
                      <path
                        d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"
                      />
                      <path
                        d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"
                      />
                    </svg>

                    <svg
                      v-else-if="getMetricIconType(metric.label) === 'stress'"
                      viewBox="0 0 24 24"
                      width="14"
                      height="14"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2.2"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    >
                      <path
                        d="M14 14.76V3.5a2.5 2.5 0 0 0-5 0v11.26a4.5 4.5 0 1 0 5 0z"
                      />
                    </svg>

                    <svg
                      v-else-if="
                        getMetricIconType(metric.label) === 'education'
                      "
                      viewBox="0 0 24 24"
                      width="14"
                      height="14"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2.2"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    >
                      <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
                      <path d="M6 12v5c3 3 9 3 12 0v-5" />
                    </svg>

                    <svg
                      v-else-if="getMetricIconType(metric.label) === 'food'"
                      viewBox="0 0 24 24"
                      width="14"
                      height="14"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2.2"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    >
                      <path
                        d="M12 20.94c1.5 0 2.75 1.06 4 1.06 3 0 6-8 6-12.22A4.91 4.91 0 0 0 17 5c-2.22 0-4 1.44-5 2-1-.56-2.78-2-5-2a4.91 4.91 0 0 0-5 4.78C2 14 5 22 8 22c1.25 0 2.5-1.06 4-1.06Z"
                      />
                      <path d="M10 2c1 .5 2 2 2 5" />
                    </svg>

                    <svg
                      v-else-if="getMetricIconType(metric.label) === 'health'"
                      viewBox="0 0 24 24"
                      width="14"
                      height="14"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2.2"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    >
                      <path
                        d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"
                      />
                    </svg>

                    <svg
                      v-else-if="getMetricIconType(metric.label) === 'energy'"
                      viewBox="0 0 24 24"
                      width="14"
                      height="14"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2.2"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    >
                      <path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z" />
                    </svg>

                    <svg
                      v-else
                      viewBox="0 0 24 24"
                      width="14"
                      height="14"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2.2"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    >
                      <path d="M3 3v18h18M7 16l4-4 4 4 5-6" />
                    </svg>
                  </span>

                  <div class="metric-title-wrap">
                    <span class="metric-label">{{ metric.label }}</span>
                    <span class="metric-source">{{ metric.source }}</span>
                  </div>

                  <strong class="metric-value">{{ metric.value }}</strong>
                </div>

                <!-- Barra de Posição Relativa (0 = pior global, 100 = melhor global) -->
                <div
                  v-if="
                    getMetricBenchmark(metric.label)?.positionPct !== null &&
                    getMetricBenchmark(metric.label)?.positionPct !== undefined
                  "
                  class="benchmark-track-wrap"
                  aria-hidden="true"
                >
                  <div class="benchmark-track">
                    <div
                      class="benchmark-fill"
                      :style="{
                        width: `${getMetricBenchmark(metric.label)!.positionPct}%`,
                        backgroundColor: activeCause.accent,
                      }"
                    />
                    <span
                      class="benchmark-marker"
                      :style="{
                        left: `${getMetricBenchmark(metric.label)!.positionPct}%`,
                        borderColor: activeCause.accent,
                      }"
                    />
                  </div>
                </div>
                <div
                  v-else-if="extractSinglePct(metric.value) !== null"
                  class="benchmark-track-wrap"
                  aria-hidden="true"
                >
                  <div class="benchmark-track">
                    <div
                      class="benchmark-fill"
                      :style="{
                        width: `${extractSinglePct(metric.value)}%`,
                        backgroundColor: activeCause.accent,
                      }"
                    />
                  </div>
                </div>

                <!-- Extremos: Melhor e Pior país do mundo neste indicador -->
                <div
                  v-if="getMetricBenchmark(metric.label)"
                  class="metric-extremes-row"
                >
                  <button
                    type="button"
                    class="extreme-chip best"
                    :title="`${locale === 'pt' ? 'Melhor' : 'Best'}: ${getMetricBenchmark(metric.label)!.best.name} (${getMetricBenchmark(metric.label)!.best.formattedValue})`"
                    @click="
                      emit(
                        'selectCountryId',
                        getMetricBenchmark(metric.label)!.best.countryId,
                      )
                    "
                  >
                    <span class="extreme-arrow">▲</span>
                    <img
                      v-if="getMetricBenchmark(metric.label)!.best.flagUrl"
                      :src="getMetricBenchmark(metric.label)!.best.flagUrl"
                      :alt="getMetricBenchmark(metric.label)!.best.name"
                      class="extreme-flag-img"
                    />
                    <span v-else class="extreme-flag-emoji">
                      {{ getMetricBenchmark(metric.label)!.best.flag }}
                    </span>
                    <span class="extreme-name">
                      {{ getMetricBenchmark(metric.label)!.best.name }}
                    </span>
                    <strong class="extreme-val">
                      {{
                        getMetricBenchmark(metric.label)!.best.formattedValue
                      }}
                    </strong>
                  </button>

                  <button
                    type="button"
                    class="extreme-chip worst"
                    :title="`${locale === 'pt' ? 'Pior' : 'Worst'}: ${getMetricBenchmark(metric.label)!.worst.name} (${getMetricBenchmark(metric.label)!.worst.formattedValue})`"
                    @click="
                      emit(
                        'selectCountryId',
                        getMetricBenchmark(metric.label)!.worst.countryId,
                      )
                    "
                  >
                    <span class="extreme-arrow">▼</span>
                    <img
                      v-if="getMetricBenchmark(metric.label)!.worst.flagUrl"
                      :src="getMetricBenchmark(metric.label)!.worst.flagUrl"
                      :alt="getMetricBenchmark(metric.label)!.worst.name"
                      class="extreme-flag-img"
                    />
                    <span v-else class="extreme-flag-emoji">
                      {{ getMetricBenchmark(metric.label)!.worst.flag }}
                    </span>
                    <span class="extreme-name">
                      {{ getMetricBenchmark(metric.label)!.worst.name }}
                    </span>
                    <strong class="extreme-val">
                      {{
                        getMetricBenchmark(metric.label)!.worst.formattedValue
                      }}
                    </strong>
                  </button>
                </div>
              </article>
            </div>
          </section>

          <!-- Subcard de Situação Atual + Escala Interativa -->
          <section class="status-scale-card">
            <div class="status-scale-header">
              <div class="status-main">
                <span class="status-caption">{{
                  t("ui.currentSituation")
                }}</span>
                <div class="status-badge-row">
                  <span
                    class="status-dot-lg"
                    :style="{
                      backgroundColor:
                        previewStepIndex !== null
                          ? activeCause.scale[previewStepIndex]
                          : fillColor,
                    }"
                  />
                  <strong class="status-title">
                    {{ activeStepLabel }}
                  </strong>
                </div>
              </div>

              <div class="trend-box">
                <span class="status-caption">{{
                  t("ui.recentDirection")
                }}</span>
                <span class="trend-pill" :class="insight.trend">
                  <svg
                    v-if="insight.trend === 'improving'"
                    viewBox="0 0 24 24"
                    width="12"
                    height="12"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2.6"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  >
                    <path d="M7 17 17 7M7 7h10v10" />
                  </svg>
                  <svg
                    v-else-if="insight.trend === 'worsening'"
                    viewBox="0 0 24 24"
                    width="12"
                    height="12"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2.6"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  >
                    <path d="m7 7 10 10M17 7v10H7" />
                  </svg>
                  <svg
                    v-else
                    viewBox="0 0 24 24"
                    width="12"
                    height="12"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2.6"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  >
                    <path d="M5 12h14m-5-5 5 5-5 5" />
                  </svg>
                  {{ insight.trendLabel.replace(/^[↗↘→]\s*/, "") }}
                </span>
              </div>
            </div>

            <div
              class="scale-steps"
              role="group"
              :aria-label="t('ui.currentSituation')"
            >
              <button
                v-for="(color, idx) in activeCause.scale"
                :key="idx"
                type="button"
                class="scale-step-btn"
                :class="{
                  current: idx === insight.level,
                  previewing: previewStepIndex === idx,
                }"
                :title="levelLabels[idx]"
                :style="{
                  backgroundColor: color,
                  opacity:
                    idx === insight.level || previewStepIndex === idx ? 1 : 0.3,
                }"
                @mouseenter="previewStepIndex = idx"
                @mouseleave="previewStepIndex = null"
                @click="
                  previewStepIndex = previewStepIndex === idx ? null : idx
                "
              />
            </div>

            <div class="scale-extremes">
              <span>{{ t("ui.better") }}</span>
              <span>{{ t("ui.critical") }}</span>
            </div>
          </section>

          <!-- Faixa de Perfil Básico -->
          <section v-if="profile" class="country-facts-strip">
            <div class="fact-cell">
              <div class="fact-top">
                <span class="fact-icon" aria-hidden="true">
                  <svg
                    viewBox="0 0 24 24"
                    width="13"
                    height="13"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2.2"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  >
                    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                    <circle cx="9" cy="7" r="4" />
                    <path
                      d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"
                    />
                  </svg>
                </span>
                <span class="fact-label">{{ t("ui.population") }}</span>
              </div>
              <strong class="fact-value">
                {{ formatPopulation(profile.population) }}
              </strong>
            </div>

            <div class="fact-cell">
              <div class="fact-top">
                <span class="fact-icon" aria-hidden="true">
                  <svg
                    viewBox="0 0 24 24"
                    width="13"
                    height="13"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2.2"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  >
                    <path
                      d="M3 21h18M5 21V7l8-4v18M19 21V11l-6-4M9 9v.01M9 13v.01M9 17v.01"
                    />
                  </svg>
                </span>
                <span class="fact-label">{{ t("ui.urbanPop") }}</span>
              </div>
              <strong class="fact-value">
                {{ profile.urbanPct !== null ? `${profile.urbanPct}%` : "—" }}
              </strong>
            </div>

            <div class="fact-cell">
              <div class="fact-top">
                <span class="fact-icon" aria-hidden="true">
                  <svg
                    viewBox="0 0 24 24"
                    width="13"
                    height="13"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2.2"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  >
                    <circle cx="12" cy="12" r="9" />
                    <path
                      d="M14.5 9.5a2.5 2.5 0 0 0-5 0c0 2.5 5 2 5 4.5a2.5 2.5 0 0 1-5 0M12 6.5v11"
                    />
                  </svg>
                </span>
                <span class="fact-label">{{ t("ui.gdpPerCapita") }}</span>
              </div>
              <strong class="fact-value">
                {{ formatGdp(profile.gdpPerCapita) }}
              </strong>
            </div>
          </section>
        </div>
      </template>

      <template v-else>
        <div class="empty-state-box">
          <div class="empty-icon">
            <svg
              viewBox="0 0 24 24"
              width="19"
              height="19"
              fill="none"
              stroke="currentColor"
              stroke-width="2.2"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <circle cx="12" cy="12" r="10" />
              <path d="M12 16v-4M12 8h.01" />
            </svg>
          </div>
          <p class="empty-title">{{ t("ui.emptyStateTitle") }}</p>
          <p class="drawer-body">{{ t("ui.emptyStateBody") }}</p>
        </div>
      </template>
    </aside>
  </Transition>
</template>

<style scoped>
.country-drawer {
  position: fixed;
  top: 102px;
  right: 20px;
  bottom: 20px;
  width: min(412px, calc(100vw - 40px));
  max-height: calc(100dvh - 122px);
  box-sizing: border-box;
  overflow-y: auto;
  background: #f1f5f9;
  border: 1px solid #cbd5e1;
  border-radius: 24px;
  padding: 20px;
  box-shadow:
    0 24px 48px -12px rgba(2, 6, 23, 0.5),
    0 0 0 1px rgba(255, 255, 255, 0.7) inset;
  z-index: 30;
  display: flex;
  flex-direction: column;
  gap: 12px;
  scrollbar-width: thin;
}

.mobile-drag-handle,
.mobile-only-flex,
.mobile-peek-badge,
.mobile-peek-footer {
  display: none;
}

.expandable-content {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.drawer-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  padding-bottom: 2px;
}

.drawer-title-group {
  display: flex;
  align-items: center;
  gap: 14px;
  min-width: 0;
  flex: 1;
}

.rect-flag-lg {
  width: 54px;
  height: 38px;
  object-fit: cover;
  border-radius: 7px;
  box-shadow:
    0 3px 8px rgba(15, 23, 42, 0.16),
    0 0 0 1px rgba(15, 23, 42, 0.14);
  flex-shrink: 0;
  display: block;
}

.drawer-flag {
  font-size: 38px;
  line-height: 1;
  flex-shrink: 0;
}

.drawer-title-row {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  flex: 1;
}

.drawer-header h2 {
  margin: 0;
  text-align: left;
  font-size: 20px;
  font-weight: 800;
  line-height: 1.2;
  color: #0f172a;
  letter-spacing: -0.02em;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}

.close-btn {
  flex-shrink: 0;
  border: 1px solid #cbd5e1;
  background: #e2e8f0;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  cursor: pointer;
  color: #1e293b;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.08);
  transition:
    background-color 160ms ease,
    border-color 160ms ease,
    color 160ms ease,
    transform 160ms ease;
}

.close-btn:hover {
  background: #0f172a;
  border-color: #0f172a;
  color: #ffffff;
  transform: rotate(90deg);
}

/* Hero Card */
.hero-metric-card {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px 16px;
  border-radius: 16px;
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-left: 4px solid var(--cause-color);
  box-shadow: 0 3px 10px rgba(15, 23, 42, 0.05);
}

.radial-gauge {
  position: relative;
  width: 54px;
  height: 54px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
}

.radial-svg {
  width: 54px;
  height: 54px;
  transform: rotate(-90deg);
}

.radial-track {
  fill: none;
  stroke: #e2e8f0;
  stroke-width: 5.5;
}

.radial-progress {
  fill: none;
  stroke: var(--level-color);
  stroke-width: 5.5;
  stroke-linecap: round;
  transition: stroke-dashoffset 450ms cubic-bezier(0.22, 1, 0.36, 1);
}

.radial-value {
  position: absolute;
  font-size: 12px;
  font-weight: 800;
  color: #0f172a;
  letter-spacing: -0.02em;
}

.hero-metric-copy {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
  flex: 1;
}

.hero-headline {
  font-size: 14.5px;
  font-weight: 800;
  line-height: 1.35;
  color: #0f172a;
  text-align: left;
}

/* Subcards Empilhados de Indicadores Complementares */
.metrics-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.metric-card {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 15px;
  padding: 11px 13px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  box-shadow: 0 3px 10px rgba(15, 23, 42, 0.05);
  transition:
    border-color 160ms ease,
    box-shadow 160ms ease;
}

.metric-card:hover {
  border-color: #94a3b8;
  box-shadow: 0 6px 16px rgba(15, 23, 42, 0.08);
}

.metric-header-row {
  display: flex;
  align-items: center;
  gap: 10px;
}

.metric-icon-badge {
  width: 28px;
  height: 28px;
  border-radius: 9px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: #f1f5f9;
  color: #334155;
  flex-shrink: 0;
}

.metric-icon-badge.food {
  background: #ffedd5;
  color: #c2410c;
}

.metric-icon-badge.nature {
  background: #dcfce7;
  color: #15803d;
}

.metric-icon-badge.energy {
  background: #fef9c3;
  color: #a16207;
}

.metric-icon-badge.health {
  background: #ffe4e6;
  color: #e11d48;
}

.metric-icon-badge.rural {
  background: #e0f2fe;
  color: #0369a1;
}

.metric-icon-badge.education {
  background: #e0e7ff;
  color: #4338ca;
}

.metric-icon-badge.sanitation {
  background: #dcfce7;
  color: #15803d;
}

.metric-icon-badge.stress {
  background: #fef3c7;
  color: #b45309;
}

.metric-title-wrap {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  text-align: left;
  gap: 1px;
  min-width: 0;
  flex: 1;
}

.metric-label {
  font-size: 12px;
  font-weight: 700;
  color: #1e293b;
  line-height: 1.25;
}

.metric-source {
  font-size: 10px;
  font-weight: 600;
  color: #64748b;
}

.metric-value {
  font-size: 15px;
  font-weight: 800;
  color: #0f172a;
  line-height: 1.1;
  flex-shrink: 0;
  font-variant-numeric: tabular-nums;
}

/* Barra de amplitude global com marcador de posição */
.benchmark-track-wrap {
  padding: 2px 0;
}

.benchmark-track {
  position: relative;
  width: 100%;
  height: 5px;
  border-radius: 999px;
  background: #e2e8f0;
}

.benchmark-fill {
  height: 100%;
  border-radius: 999px;
  opacity: 0.75;
  transition: width 320ms ease;
}

.benchmark-marker {
  position: absolute;
  top: 50%;
  width: 11px;
  height: 11px;
  border-radius: 50%;
  background: #ffffff;
  border: 2.5px solid #0f172a;
  transform: translate(-50%, -50%);
  box-shadow: 0 1px 4px rgba(15, 23, 42, 0.25);
  transition: left 320ms ease;
}

/* Linha de Extremos (Melhor e Pior país) */
.metric-extremes-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
}

.extreme-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
  padding: 5px 8px;
  border-radius: 9px;
  border: 1px solid #e2e8f0;
  background: #f8fafc;
  color: #334155;
  font-size: 11px;
  cursor: pointer;
  text-align: left;
  transition:
    background-color 140ms ease,
    border-color 140ms ease,
    transform 140ms ease;
}

.extreme-chip:hover {
  background: #f1f5f9;
  border-color: #94a3b8;
  transform: translateY(-1px);
}

.extreme-arrow {
  font-size: 9px;
  line-height: 1;
  flex-shrink: 0;
}

.extreme-chip.best .extreme-arrow {
  color: #16a34a;
}

.extreme-chip.worst .extreme-arrow {
  color: #e11d48;
}

.extreme-flag-img {
  width: 15px;
  height: 11px;
  object-fit: cover;
  border-radius: 2px;
  box-shadow: 0 0 0 1px rgba(15, 23, 42, 0.14);
  flex-shrink: 0;
}

.extreme-flag-emoji {
  font-size: 12px;
  line-height: 1;
  flex-shrink: 0;
}

.extreme-name {
  font-weight: 600;
  color: #334155;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  min-width: 0;
  flex: 1;
}

.extreme-val {
  font-weight: 800;
  color: #0f172a;
  white-space: nowrap;
  flex-shrink: 0;
  font-variant-numeric: tabular-nums;
}

/* Subcard de Situação Atual + Degraus Interativos */
.status-scale-card {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 16px;
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  box-shadow: 0 3px 10px rgba(15, 23, 42, 0.05);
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
  font-size: 10px;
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
  width: 13px;
  height: 13px;
  border-radius: 50%;
  border: 1.5px solid rgba(15, 23, 42, 0.25);
  flex-shrink: 0;
  transition: background-color 180ms ease;
}

.status-title {
  font-size: 15.5px;
  font-weight: 800;
  color: #0f172a;
}

.trend-pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 11.5px;
  font-weight: 700;
  padding: 4px 10px;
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
  height: 14px;
}

.scale-step-btn {
  border: none;
  padding: 0;
  height: 7px;
  border-radius: 999px;
  cursor: pointer;
  transition:
    height 160ms ease,
    opacity 160ms ease,
    transform 160ms ease,
    box-shadow 160ms ease;
}

.scale-step-btn:hover,
.scale-step-btn.previewing {
  height: 11px;
  transform: scaleY(1.05);
}

.scale-step-btn.current {
  height: 11px;
  box-shadow: 0 0 0 2px #0f172a;
}

.scale-extremes {
  display: flex;
  justify-content: space-between;
  font-size: 10px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.35px;
  color: #64748b;
}

/* Subcards de Perfil Básico */
.country-facts-strip {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
}

.fact-cell {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  padding: 10px 11px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  box-shadow: 0 2px 6px rgba(15, 23, 42, 0.04);
}

.fact-top {
  display: flex;
  align-items: center;
  gap: 5px;
}

.fact-icon {
  color: #64748b;
  display: inline-flex;
  align-items: center;
}

.fact-label {
  font-size: 10px;
  font-weight: 700;
  color: #64748b;
  text-transform: uppercase;
  letter-spacing: 0.35px;
}

.fact-value {
  font-size: 13.5px;
  font-weight: 800;
  color: #0f172a;
}

/* Estado Vazio */
.empty-state-box {
  background: #ffffff;
  border: 1px dashed #94a3b8;
  border-radius: 16px;
  padding: 20px;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
  box-shadow: 0 2px 6px rgba(15, 23, 42, 0.04);
}

.empty-icon {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  background: #f1f5f9;
  color: #334155;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.empty-title {
  margin: 0;
  font-size: 14.5px;
  font-weight: 800;
  color: #0f172a;
}

.drawer-body {
  margin: 0;
  font-size: 13px;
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

@media (max-width: 767px) {
  .country-drawer {
    top: auto;
    left: 10px;
    right: 10px;
    bottom: max(10px, env(safe-area-inset-bottom));
    width: auto;
    border-radius: 24px;
    padding: 8px 16px 14px;
    gap: 10px;
    transition:
      max-height 280ms cubic-bezier(0.16, 1, 0.3, 1),
      transform 260ms cubic-bezier(0.16, 1, 0.3, 1);
  }

  .country-drawer.sheet-peek {
    max-height: 35dvh;
    overflow: hidden;
  }

  .country-drawer.sheet-full {
    max-height: 82dvh;
    overflow-y: auto;
  }

  .mobile-drag-handle {
    display: flex;
    justify-content: center;
    align-items: center;
    width: 100%;
    padding: 4px 0 2px;
    border: none;
    background: transparent;
    cursor: grab;
  }

  .drag-pill {
    width: 38px;
    height: 4px;
    border-radius: 999px;
    background: #cbd5e1;
  }

  .mobile-only-flex {
    display: inline-flex;
  }

  .tour-nav-btn {
    border: 1px solid #cbd5e1;
    background: #ffffff;
    width: 32px;
    height: 32px;
    border-radius: 50%;
    font-size: 18px;
    font-weight: 700;
    line-height: 1;
    color: #0f172a;
    align-items: center;
    justify-content: center;
    cursor: pointer;
  }

  .close-btn {
    width: 32px;
    height: 32px;
  }

  .drawer-header h2 {
    font-size: 18px;
  }

  .mobile-peek-badge {
    display: inline-block;
    flex-shrink: 0;
    padding: 2px 7px;
    border-radius: 999px;
    font-size: 10px;
    font-weight: 800;
    color: #0f172a;
    border: 1px solid rgba(15, 23, 42, 0.15);
  }

  .mobile-peek-footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }

  .trend-pill.compact {
    font-size: 11px;
    padding: 3px 8px;
  }

  .expand-sheet-btn {
    border: none;
    background: #0f172a;
    color: #ffffff;
    font-size: 11px;
    font-weight: 700;
    padding: 5px 11px;
    border-radius: 999px;
    cursor: pointer;
    white-space: nowrap;
  }

  .country-drawer.sheet-peek .expandable-content {
    display: none;
  }

  .drawer-enter-from,
  .drawer-leave-to {
    transform: translateY(100%);
    opacity: 0;
  }
}
</style>
