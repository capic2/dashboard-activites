import i18n from 'i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import {
  initializeI18nInstance,
  mergeTranslationBundles,
} from '@dashboard-activites/core';
import { coreTranslations } from '@dashboard-activites/core/locales';
import { designSystemTranslations } from '@dashboard-parapente/design-system/locales';
import { overlayLayoutTranslations } from '@dashboard-activites/overlay-layout/locales';
import { telemetrySyncTranslations } from '@dashboard-activites/telemetry-sync/locales';

initializeI18nInstance(
  i18n,
  {
    fr: {
      translation: mergeTranslationBundles(
        coreTranslations.fr,
        designSystemTranslations.fr,
        overlayLayoutTranslations.fr,
        telemetrySyncTranslations.fr
      ),
    },
    en: {
      translation: mergeTranslationBundles(
        coreTranslations.en,
        designSystemTranslations.en,
        overlayLayoutTranslations.en,
        telemetrySyncTranslations.en
      ),
    },
  },
  [LanguageDetector]
);

// Side-effect only — imported by main.tsx as `import './i18n'`
