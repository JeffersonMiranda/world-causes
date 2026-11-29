<script setup lang="ts">
import { onUnmounted, ref } from "vue";
import { useI18n } from "vue-i18n";
import type { GlobalCause } from "../constants/causesCatalog";
import type { CountryQuickInsight } from "../utils/countryQuickInfo";

const props = defineProps<{
  isMobile: boolean;
  isVisible: boolean;
  insight: CountryQuickInsight | null;
  activeCause: GlobalCause;
  fillColor: string;
}>();

const emit = defineEmits<{
  openDetails: [];
}>();

const { t } = useI18n();
const tooltipRef = ref<HTMLDivElement | null>(null);
let rafId = 0;

function updatePosition(clientX: number, clientY: number) {
  if (props.isMobile || !props.isVisible) return;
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

defineExpose({ updatePosition });

onUnmounted(() => {
  if (rafId) cancelAnimationFrame(rafId);
});
</script>

<template>
  <!-- Mobile Peek Card (1º toque) -->
  <Transition name="peek">
    <div v-if="isMobile && isVisible && insight" class="mobile-peek-card">
      <div class="quick-header">
        <span class="quick-country">
          <img
            v-if="insight.flagUrl"
            :src="insight.flagUrl"
            :alt="insight.displayName"
            class="rect-flag-sm"
          />
          <span v-else class="quick-flag">{{ insight.flag }}</span>
          <strong>{{ insight.displayName }}</strong>
        </span>

        <span
          class="quick-level-badge"
          :style="{
            backgroundColor: insight.hasData ? fillColor : '#475569',
            color: insight.hasData ? '#0f172a' : '#f8fafc',
          }"
        >
          {{ insight.levelLabel }}
        </span>
      </div>

      <p class="quick-metric">{{ insight.headlineMetric }}</p>

      <div class="quick-footer">
        <span class="quick-trend" :class="insight.trend">
          {{ insight.trendLabel }}
        </span>
        <div v-if="insight.hasData" class="mini-meter" aria-hidden="true">
          <span
            v-for="(color, idx) in activeCause.scale"
            :key="idx"
            class="meter-seg"
            :class="{ filled: idx <= insight.level }"
            :style="{
              backgroundColor: idx <= insight.level ? color : undefined,
            }"
          />
        </div>
        <button
          type="button"
          class="peek-detail-btn"
          @click="emit('openDetails')"
        >
          {{ t("ui.detailsBtn") }}
        </button>
      </div>
    </div>
  </Transition>

  <!-- Desktop Floating Tooltip -->
  <div
    v-show="!isMobile && isVisible && insight"
    ref="tooltipRef"
    class="tooltip"
  >
    <template v-if="insight">
      <div class="quick-header">
        <span class="quick-country">
          <img
            v-if="insight.flagUrl"
            :src="insight.flagUrl"
            :alt="insight.displayName"
            class="rect-flag-sm"
          />
          <span v-else class="quick-flag">{{ insight.flag }}</span>
          <strong>{{ insight.displayName }}</strong>
        </span>
      </div>

      <p class="quick-metric">{{ insight.headlineMetric }}</p>

      <div class="quick-footer">
        <span class="quick-trend" :class="insight.trend">
          {{ insight.trendLabel }}
        </span>
        <div v-if="insight.hasData" class="mini-meter" aria-hidden="true">
          <span
            v-for="(color, idx) in activeCause.scale"
            :key="idx"
            class="meter-seg"
            :class="{ filled: idx <= insight.level }"
            :style="{
              backgroundColor: idx <= insight.level ? color : undefined,
            }"
          />
        </div>
        <span class="level-tag">{{ insight.levelLabel }}</span>
      </div>
    </template>
  </div>
</template>

<style scoped>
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

.quick-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}

.quick-country {
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: 14px;
  line-height: 1.2;
}

.rect-flag-sm {
  width: 22px;
  height: 15px;
  object-fit: cover;
  border-radius: 3px;
  box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.22);
  flex-shrink: 0;
  display: block;
}

.quick-flag {
  font-size: 16px;
  line-height: 1;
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
  color: #fb7185;
}

.quick-trend.improving {
  color: #34d399;
}

.quick-trend.stable {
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
</style>
