import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import { designSystemTranslations } from '@dashboard-parapente/design-system/locales';
import { overlayLayoutTranslations } from '@dashboard-activites/overlay-layout/locales';
import { telemetrySyncTranslations } from '@dashboard-activites/telemetry-sync/locales';
import fr from './locales/fr/translation.json';
import en from './locales/en/translation.json';

type TranslationBundle = { [key: string]: string | TranslationBundle };

function mergeTranslationBundles(
  ...bundles: TranslationBundle[]
): TranslationBundle {
  const merged: TranslationBundle = {};
  for (const bundle of bundles) {
    for (const [key, value] of Object.entries(bundle)) {
      const current = merged[key];
      merged[key] =
        typeof current === 'object' && typeof value === 'object'
          ? mergeTranslationBundles(current, value)
          : value;
    }
  }
  return merged;
}

// oxlint-disable-next-line import/no-named-as-default-member
void i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      fr: {
        translation: mergeTranslationBundles(
          fr,
          designSystemTranslations.fr,
          overlayLayoutTranslations.fr,
          telemetrySyncTranslations.fr
        ),
      },
      en: {
        translation: mergeTranslationBundles(
          en,
          designSystemTranslations.en,
          overlayLayoutTranslations.en,
          telemetrySyncTranslations.en
        ),
      },
    },
    fallbackLng: 'fr',
    supportedLngs: ['fr', 'en'],
    interpolation: {
      escapeValue: false,
    },
  });

// Side-effect only — imported by main.tsx as `import './i18n'`
