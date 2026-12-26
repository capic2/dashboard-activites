import fr from '../src/locales/fr/translation.json';

const translations = fr as unknown as Record<string, unknown>;

export function translate(key: string) {
  const resolve = (root: unknown) =>
    key.split('.').reduce<unknown>((current, part) => {
      if (!current || typeof current !== 'object') return undefined;
      return (current as Record<string, unknown>)[part];
    }, root);

  const value = resolve(translations) ?? resolve(translations.flights);

  return typeof value === 'string' ? value : key;
}
