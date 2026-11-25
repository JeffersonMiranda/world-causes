<script setup lang="ts">
import { useI18n } from "vue-i18n";
import type { GlobalCause } from "../constants/causesCatalog";
import type { CountryBasicProfile } from "../services/causesDataService";
import type { CountryQuickInsight } from "../utils/countryQuickInfo";

defineProps<{
  isOpen: boolean;
  insight: CountryQuickInsight | null;
  profile: CountryBasicProfile | null;
  activeCause: GlobalCause;
  fillColor: string;
}>();

const emit = defineEmits<{
  close: [];
}>();

const { t, locale } = useI18n();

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
</script>

<template>
  <Transition name="drawer">
    <aside v-if="isOpen && insight" class="country-drawer">
      <div class="drawer-header">
        <div class="drawer-title-group">
          <img v-if="insight.flagUrl" :src="insight.flagUrl" :alt="insight.displayName" class="rect-flag-lg" />
          <span v-else class="drawer-flag">{{ insight.flag }}</span>

          <div class="drawer-title-text">
            <h2>{{ insight.displayName }}</h2>
            <span class="drawer-cause-subtitle">
              <span class="cause-inline-dot" :style="{ backgroundColor: activeCause.accent }" />
              {{ t(`causes.${activeCause.id}.label`) }}
            </span>
          </div>
        </div>

        <button type="button" class="close-btn" :aria-label="t('ui.closePanel')" @click="emit('close')">
          ✕
        </button>
      </div>

      <!-- Faixa de Dados Básicos do País -->
      <div v-if="profile" class="country-facts-strip">
        <div class="fact-cell">
          <span class="fact-label">{{ t("ui.population") }}</span>
          <strong class="fact-value">
            {{ formatPopulation(profile.population) }}
          </strong>
        </div>
        <div class="fact-cell">
          <span class="fact-label">{{ t("ui.urbanPop") }}</span>
          <strong class="fact-value">
            {{ profile.urbanPct !== null ? `${profile.urbanPct}%` : "—" }}
          </strong>
        </div>
        <div class="fact-cell">
          <span class="fact-label">{{ t("ui.gdpPerCapita") }}</span>
          <strong class="fact-value">
            {{ formatGdp(profile.gdpPerCapita) }}
          </strong>
        </div>
      </div>

      <!-- Card de Situação Atual + Tendência -->
      <template v-if="insight.hasData">
        <div class="status-scale-card">
          <div class="status-scale-header">
            <div class="status-main">
              <span class="status-caption">{{ t("ui.currentSituation") }}</span>
              <div class="status-badge-row">
                <span class="status-dot-lg" :style="{ backgroundColor: fillColor }" />
                <strong class="status-title">
                  {{ insight.levelLabel }}
                </strong>
              </div>
            </div>

            <div class="trend-box">
              <span class="status-caption">{{ t("ui.recentDirection") }}</span>
              <span class="trend-pill" :class="insight.trend">
                {{ insight.trendLabel }}
              </span>
            </div>
          </div>

          <div class="scale-steps" aria-hidden="true">
            <div v-for="(color, idx) in activeCause.scale" :key="idx" class="scale-step"
              :class="{ current: idx === insight.level }" :style="{
                backgroundColor: color,
                opacity: idx === insight.level ? 1 : 0.28,
              }" />
          </div>

          <div class="scale-extremes">
            <span>{{ t("ui.better") }}</span>
            <span>{{ t("ui.critical") }}</span>
          </div>
        </div>

        <div class="drawer-highlight-box">
          <strong>{{ insight.headlineMetric }}</strong>
        </div>

        <div v-if="insight.metrics?.length" class="metrics-grid">
          <div v-for="metric in insight.metrics" :key="metric.label" class="metric-card">
            <span class="metric-value">{{ metric.value }}</span>
            <span class="metric-label">{{ metric.label }}</span>
            <span class="metric-source">{{ metric.source }}</span>
          </div>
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
</template>

<style scoped>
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
  font-size: 13px;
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

@media (max-width: 767px) {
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

  .drawer-enter-from,
  .drawer-leave-to {
    transform: translateY(100%);
    opacity: 0;
  }
}
</style>