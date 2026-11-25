<script setup lang="ts">
import { ref } from "vue";
import { useI18n } from "vue-i18n";
import { GLOBAL_CAUSES, type GlobalCause } from "../constants/causesCatalog";
import { setAppLocale, type SupportedLocale } from "../i18n";

const props = defineProps<{
  activeCause: GlobalCause;
}>();

const emit = defineEmits<{
  (e: "select", cause: GlobalCause): void;
}>();

const { t, locale } = useI18n();
const scrollContainerRef = ref<HTMLDivElement | null>(null);

function handleSelectCause(cause: GlobalCause, event: MouseEvent) {
  emit("select", cause);

  const target = event.currentTarget as HTMLElement | null;
  target?.scrollIntoView({
    behavior: "smooth",
    inline: "center",
    block: "nearest",
  });
}

function scrollMenu(direction: -1 | 1) {
  if (!scrollContainerRef.value) return;
  scrollContainerRef.value.scrollBy({
    left: direction * 240,
    behavior: "smooth",
  });
}

function toggleLocale(next: SupportedLocale) {
  setAppLocale(next);
}
</script>

<template>
  <header class="causes-dock-wrapper">
    <div class="causes-dock">
      <button
        type="button"
        class="nav-arrow left"
        aria-label="Scroll left"
        @click="scrollMenu(-1)"
      >
        ‹
      </button>

      <div
        ref="scrollContainerRef"
        class="causes-track"
        role="tablist"
      >
        <button
          v-for="cause in GLOBAL_CAUSES"
          :key="cause.id"
          type="button"
          role="tab"
          :aria-selected="props.activeCause.id === cause.id"
          class="cause-chip"
          :class="{ active: props.activeCause.id === cause.id }"
          :style="{ '--chip-accent': cause.accent }"
          @click="handleSelectCause(cause, $event)"
        >
          <span class="icon-badge">
            <svg
              viewBox="0 0 24 24"
              width="16"
              height="16"
              fill="none"
              stroke="currentColor"
              stroke-width="2.1"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path
                v-for="(d, idx) in cause.iconPaths"
                :key="idx"
                :d="d"
              />
            </svg>
          </span>
          <span class="cause-label">{{ t(`causes.${cause.id}.label`) }}</span>
        </button>
      </div>

      <button
        type="button"
        class="nav-arrow right"
        aria-label="Scroll right"
        @click="scrollMenu(1)"
      >
        ›
      </button>

      <div
        class="lang-switcher"
        role="group"
        :aria-label="t('ui.switchLanguage')"
      >
        <button
          type="button"
          class="lang-btn"
          :class="{ active: locale === 'pt' }"
          @click="toggleLocale('pt')"
        >
          PT
        </button>
        <button
          type="button"
          class="lang-btn"
          :class="{ active: locale === 'en' }"
          @click="toggleLocale('en')"
        >
          EN
        </button>
      </div>
    </div>

    <div class="cause-subtitle-pill">
      <span
        class="subtitle-dot"
        :style="{ backgroundColor: props.activeCause.accent }"
      />
      <span>{{ t(`causes.${props.activeCause.id}.tagline`) }}</span>
    </div>
  </header>
</template>

<style scoped>
.causes-dock-wrapper {
  position: fixed;
  top: 14px;
  left: 0;
  right: 0;
  z-index: 20;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 0 14px;
  pointer-events: none;
  font-family: system-ui, -apple-system, sans-serif;
}

.causes-dock {
  pointer-events: auto;
  position: relative;
  display: flex;
  align-items: center;
  max-width: min(1160px, 100%);
  background: rgba(15, 23, 42, 0.88);
  border: 1px solid rgba(255, 255, 255, 0.16);
  border-radius: 999px;
  padding: 5px 8px;
  box-shadow: 0 12px 32px rgba(2, 6, 23, 0.45);
}

.causes-track {
  display: flex;
  align-items: center;
  gap: 6px;
  overflow-x: auto;
  scroll-behavior: smooth;
  scrollbar-width: none;
  padding: 2px 4px;
}

.causes-track::-webkit-scrollbar {
  display: none;
}

.cause-chip {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  border: 1px solid transparent;
  background: rgba(255, 255, 255, 0.06);
  color: #e2e8f0;
  padding: 6px 14px 6px 8px;
  border-radius: 999px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
  flex-shrink: 0;
  transition:
    background-color 180ms ease,
    color 180ms ease,
    transform 150ms ease,
    border-color 180ms ease;
}

.cause-chip:hover {
  background: rgba(255, 255, 255, 0.14);
  color: #ffffff;
}

.cause-chip.active {
  background: #ffffff;
  color: #0f172a;
  border-color: #ffffff;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.25);
}

.icon-badge {
  width: 26px;
  height: 26px;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: rgba(255, 255, 255, 0.1);
  color: var(--chip-accent);
  transition:
    background-color 180ms ease,
    color 180ms ease;
}

.cause-chip.active .icon-badge {
  background: var(--chip-accent);
  color: #ffffff;
}

.nav-arrow {
  width: 28px;
  height: 28px;
  border: none;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.1);
  color: #f8fafc;
  font-size: 18px;
  line-height: 1;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  transition: background-color 150ms ease;
}

.nav-arrow:hover {
  background: rgba(255, 255, 255, 0.22);
}

.lang-switcher {
  display: inline-flex;
  align-items: center;
  background: rgba(255, 255, 255, 0.08);
  border-radius: 999px;
  padding: 2px;
  margin-left: 8px;
  border-left: 1px solid rgba(255, 255, 255, 0.12);
  flex-shrink: 0;
}

.lang-btn {
  border: none;
  background: transparent;
  color: #cbd5e1;
  font-size: 11px;
  font-weight: 800;
  padding: 5px 9px;
  border-radius: 999px;
  cursor: pointer;
  transition:
    background-color 150ms ease,
    color 150ms ease;
}

.lang-btn:hover {
  color: #ffffff;
}

.lang-btn.active {
  background: #ffffff;
  color: #0f172a;
}

.cause-subtitle-pill {
  pointer-events: auto;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  background: rgba(15, 23, 42, 0.82);
  border: 1px solid rgba(255, 255, 255, 0.14);
  color: #f1f5f9;
  padding: 5px 14px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 500;
  box-shadow: 0 6px 18px rgba(2, 6, 23, 0.3);
}

.subtitle-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
}

@media (max-width: 767px) {
  .causes-dock-wrapper {
    top: 10px;
    padding: 0 10px;
    gap: 6px;
  }

  .nav-arrow {
    display: none;
  }

  .cause-chip {
    padding: 5px 12px 5px 6px;
    font-size: 12px;
  }

  .icon-badge {
    width: 24px;
    height: 24px;
  }

  .cause-subtitle-pill {
    font-size: 11px;
    padding: 4px 12px;
    max-width: 94vw;
    text-align: center;
  }
}
</style>