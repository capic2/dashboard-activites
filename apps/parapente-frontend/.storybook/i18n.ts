import {
  initializeI18nInstance,
  mergeTranslationBundles,
} from '@dashboard-activites/core';
import i18n from 'i18next';
import { coreTranslations } from '@dashboard-activites/core/locales';
import { telemetrySyncTranslations } from '@dashboard-activites/telemetry-sync/locales';
import telemetrySyncStorybookFr from '../../../libs/telemetry-sync/.storybook/locales/fr.json';
import telemetrySyncStorybookEn from '../../../libs/telemetry-sync/.storybook/locales/en.json';

// Storybook-specific i18n instance without LanguageDetector
// so that the storybook-react-i18next addon can control the language
// via the toolbar without interference.
initializeI18nInstance(i18n, {
  fr: {
    translation: mergeTranslationBundles(
      coreTranslations.fr,
      telemetrySyncTranslations.fr,
      telemetrySyncStorybookFr
    ),
  },
  en: {
    translation: mergeTranslationBundles(
      coreTranslations.en,
      telemetrySyncTranslations.en,
      telemetrySyncStorybookEn
    ),
  },
});

export default i18n;
