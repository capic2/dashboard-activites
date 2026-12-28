import { initializeI18nInstance } from '@dashboard-activites/core';
import i18n from 'i18next';
import { coreTranslations } from '@dashboard-activites/core/locales';
import { telemetrySyncTranslations } from '@dashboard-activites/telemetry-sync/locales';
import telemetrySyncStorybookFr from '../../../libs/telemetry-sync/.storybook/locales/fr/translation.json';
import telemetrySyncStorybookEn from '../../../libs/telemetry-sync/.storybook/locales/en/translation.json';

// Storybook-specific i18n instance without LanguageDetector
// so that the storybook-react-i18next addon can control the language
// via the toolbar without interference.
initializeI18nInstance(i18n, {
  fr: { translation: coreTranslations.fr },
  en: { translation: coreTranslations.en },
});

i18n.addResourceBundle(
  'fr',
  'translation',
  telemetrySyncTranslations.fr,
  true,
  true
);
i18n.addResourceBundle(
  'en',
  'translation',
  telemetrySyncTranslations.en,
  true,
  true
);
i18n.addResourceBundle(
  'fr',
  'translation',
  telemetrySyncStorybookFr,
  true,
  true
);
i18n.addResourceBundle(
  'en',
  'translation',
  telemetrySyncStorybookEn,
  true,
  true
);

export default i18n;
