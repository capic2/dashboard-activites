import preview from '../../../.storybook/preview';
import WorkspaceHeader from './WorkspaceHeader';

const meta = preview.meta({
  title: 'Components/WorkspaceHeader',
  component: WorkspaceHeader,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'WorkspaceHeader component with navigation using Tanstack Router. Demonstrates router integration in Storybook with loaders.',
      },
    },
  },
  tags: ['autodocs'],
});

/**
 * Default header with title
 * Router is initialized at root path '/'
 */
export const Default = meta.story({
  name: 'Default',
  args: {},
});
