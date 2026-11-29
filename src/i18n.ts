import { createI18n } from "vue-i18n";
import en from "./locales/en.json";
import pt from "./locales/pt.json";

export type SupportedLocale = "pt" | "en";

const STORAGE_KEY = "causemap-locale";

function resolveInitialLocale(): SupportedLocale {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved === "pt" || saved === "en") return saved;

  const browserLang = navigator.language.toLowerCase();
  return browserLang.startsWith("pt") ? "pt" : "en";
}

export const i18n = createI18n({
  legacy: false,
  locale: resolveInitialLocale(),
  fallbackLocale: "en",
  messages: {
    pt,
    en,
  },
});

export function setAppLocale(locale: SupportedLocale) {
  i18n.global.locale.value = locale;
  localStorage.setItem(STORAGE_KEY, locale);
  document.documentElement.lang = locale;
}
