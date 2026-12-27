import { createInstance, type i18n as I18n, type Resource } from 'i18next';
import { initReactI18next } from 'react-i18next';

export type TranslationBundle = {
  [key: string]: string | TranslationBundle;
};

export function mergeTranslationBundles(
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

type I18nPlugin = Parameters<I18n['use']>[0];

export function createI18nInstance(
  resources: Resource,
  plugins: I18nPlugin[] = []
): I18n {
  return initializeI18nInstance(createInstance(), resources, plugins);
}

export function initializeI18nInstance(
  instance: I18n,
  resources: Resource,
  plugins: I18nPlugin[] = []
): I18n {
  for (const plugin of plugins) {
    instance.use(plugin);
  }
  instance.use(initReactI18next);

  void instance.init({
    resources,
    fallbackLng: 'fr',
    supportedLngs: ['fr', 'en'],
    interpolation: { escapeValue: false },
  });

  return instance;
}
