import { createI18nInstance } from '@dashboard-activites/core';
import { telemetrySyncTranslations } from '../src/locales';
import storybookFr from './locales/fr/translation.json';
import storybookEn from './locales/en/translation.json';

const i18n = createI18nInstance({
  fr: { translation: telemetrySyncTranslations.fr },
  en: { translation: telemetrySyncTranslations.en },
});

i18n.addResourceBundle('fr', 'translation', storybookFr, true, true);
i18n.addResourceBundle('en', 'translation', storybookEn, true, true);

export default i18n;
