/// <reference types="vite/client" />

import { definePreview } from '@storybook/react-vite';
import addonA11y from '@storybook/addon-a11y';
// oxlint-disable-next-line import/no-unassigned-import
import './preview.css';

export default definePreview({ addons: [addonA11y()] });
