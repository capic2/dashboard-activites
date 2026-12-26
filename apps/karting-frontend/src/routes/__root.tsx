import { createRootRoute } from '@tanstack/react-router';
import App from '../App';

export const Route = createRootRoute({
  validateSearch: (search: Record<string, unknown>) => ({
    tab: search.tab === 'media' ? 'media' as const : 'summary' as const,
    youtube: typeof search.youtube === 'string' ? search.youtube : undefined,
  }),
  component: App,
});
