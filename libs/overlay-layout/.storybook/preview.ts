import { definePreview } from '@storybook/react-vite';
import addonA11y from '@storybook/addon-a11y';

export default definePreview({ addons: [addonA11y()] });
