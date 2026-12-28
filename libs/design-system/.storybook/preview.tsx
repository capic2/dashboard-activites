import { definePreview } from '@storybook/react-vite';
import addonDocs from '@storybook/addon-docs';
import addonA11y from '@storybook/addon-a11y';
import { sb } from 'storybook/test';
import { useEffect } from 'react';
import i18n from './i18n';
import '../src/styles.css';

sb.mock(import('../src/utils/dateUtils.ts'), { spy: true });

const OriginalDateNow = Date.now;

type ActivityTheme = 'parapente' | 'karting';
type Appearance = 'light' | 'dark';

function ThemeDecorator({
  children,
  activityTheme,
  appearance,
}: {
  children: React.ReactNode;
  activityTheme: ActivityTheme;
  appearance: Appearance;
}) {
  useEffect(() => {
    const root = document.documentElement;
    const previousTheme = root.dataset.activityTheme;
    const previouslyDark = root.classList.contains('dark');
    const previousBodyBackground = document.body.style.backgroundColor;
    const previousBodyColor = document.body.style.color;
    const isDark = activityTheme === 'karting' || appearance === 'dark';

    root.dataset.activityTheme = activityTheme;
    root.classList.toggle('dark', isDark);
    document.body.style.backgroundColor = 'var(--ds-surface-muted)';
    document.body.style.color = 'var(--ds-text)';

    return () => {
      if (previousTheme === undefined) {
        delete root.dataset.activityTheme;
      } else {
        root.dataset.activityTheme = previousTheme;
      }
      root.classList.toggle('dark', previouslyDark);
      document.body.style.backgroundColor = previousBodyBackground;
      document.body.style.color = previousBodyColor;
    };
  }, [activityTheme, appearance]);

  return <>{children}</>;
}

export default definePreview({
  addons: [addonDocs(), addonA11y()],
  globalTypes: {
    activityTheme: {
      description: 'Palette du design system',
      toolbar: {
        title: 'Thème',
        icon: 'paintbrush',
        items: [
          { value: 'parapente', title: 'Parapente' },
          { value: 'karting', title: 'Karting' },
        ],
        dynamicTitle: true,
      },
    },
    appearance: {
      description: 'Mode clair ou sombre pour le thème parapente',
      toolbar: {
        title: 'Apparence',
        icon: 'sun',
        items: [
          { value: 'light', title: 'Clair' },
          { value: 'dark', title: 'Sombre' },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: {
    activityTheme: 'parapente',
    appearance: 'light',
  },
  decorators: [
    (Story, context) => {
      const frozenDate = context.parameters.frozenDate;
      if (frozenDate instanceof Date) {
        Date.now = () => frozenDate.getTime();
      } else {
        Date.now = OriginalDateNow;
      }
      return (
        <ThemeDecorator
          activityTheme={context.globals.activityTheme ?? 'parapente'}
          appearance={context.globals.appearance ?? 'light'}
        >
          <Story />
        </ThemeDecorator>
      );
    },
  ],
  parameters: {
    i18n,
    locale: 'fr',
    locales: {
      fr: 'Français',
      en: 'English',
    },
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
  },
});
