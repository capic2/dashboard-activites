import { definePreview } from '@storybook/react-vite';
import addonDocs from '@storybook/addon-docs';
import '../src/style.css';

const preview = definePreview({
  addons: [addonDocs()],
  parameters: {
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
    layout: 'centered',
  },
  tags: ['autodocs'],
});

export default preview;
