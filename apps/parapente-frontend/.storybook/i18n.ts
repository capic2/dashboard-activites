import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { telemetrySyncTranslations } from '@dashboard-activites/telemetry-sync/locales';
import fr from '../src/locales/fr/translation.json';
import en from '../src/locales/en/translation.json';
import telemetrySyncStorybookFr from '../../../libs/telemetry-sync/.storybook/locales/fr.json';
import telemetrySyncStorybookEn from '../../../libs/telemetry-sync/.storybook/locales/en.json';

// Storybook-specific i18n instance without LanguageDetector
// so that the storybook-react-i18next addon can control the language
// via the toolbar without interference.
i18n.use(initReactI18next).init({
  fallbackLng: 'fr',
  supportedLngs: ['fr', 'en'],
  interpolation: { escapeValue: false },
  resources: {
    fr: {
      translation: {
        ...fr,
        ...telemetrySyncTranslations.fr,
        ...telemetrySyncStorybookFr,
      },
    },
    en: {
      translation: {
        ...en,
        ...telemetrySyncTranslations.en,
        ...telemetrySyncStorybookEn,
      },
    },
  },
});

export default i18n;
