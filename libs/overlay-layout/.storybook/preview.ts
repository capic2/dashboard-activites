/// <reference types="vite/client" />

import { definePreview } from '@storybook/react-vite';
import addonDocs from '@storybook/addon-docs';
import addonA11y from '@storybook/addon-a11y';
import i18nAddon from 'storybook-react-i18next';
import i18n from '../../../apps/parapente-frontend/.storybook/i18n';
// oxlint-disable-next-line import/no-unassigned-import
import './preview.css';

export default definePreview({
  addons: [addonDocs(), addonA11y(), i18nAddon()],
  initialGlobals: {
    locale: 'fr',
    locales: { fr: 'Français', en: 'English' },
  },
  parameters: { i18n },
});
