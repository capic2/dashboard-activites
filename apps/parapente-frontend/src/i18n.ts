import i18n from 'i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import { initializeI18nInstance } from '@dashboard-activites/core';
import { coreTranslations } from '@dashboard-activites/core/locales';
import { designSystemTranslations } from '@dashboard-parapente/design-system/locales';
import { overlayLayoutTranslations } from '@dashboard-activites/overlay-layout/locales';
import { telemetrySyncTranslations } from '@dashboard-activites/telemetry-sync/locales';

initializeI18nInstance(
  i18n,
  {
    fr: { translation: coreTranslations.fr },
    en: { translation: coreTranslations.en },
  },
  [LanguageDetector]
);

i18n.addResourceBundle(
  'fr',
  'translation',
  designSystemTranslations.fr,
  true,
  true
);
i18n.addResourceBundle(
  'en',
  'translation',
  designSystemTranslations.en,
  true,
  true
);
i18n.addResourceBundle(
  'fr',
  'translation',
  overlayLayoutTranslations.fr,
  true,
  true
);
i18n.addResourceBundle(
  'en',
  'translation',
  overlayLayoutTranslations.en,
  true,
  true
);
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

// Side-effect only — imported by main.tsx as `import './i18n'`
