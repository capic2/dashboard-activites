import {
  createI18nInstance,
  mergeTranslationBundles,
} from '@dashboard-activites/core';
import { telemetrySyncTranslations } from '../src/locales';
import storybookFr from './locales/fr.json';
import storybookEn from './locales/en.json';

const i18n = createI18nInstance({
  fr: {
    translation: mergeTranslationBundles(
      telemetrySyncTranslations.fr,
      storybookFr
    ),
  },
  en: {
    translation: mergeTranslationBundles(
      telemetrySyncTranslations.en,
      storybookEn
    ),
  },
});

export default i18n;
