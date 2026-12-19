export type AppView = 'sessions' | 'settings' | 'global-layout';

export const appViewFromPath = (path: string): AppView => path === '/settings/telemetry-layout' ? 'global-layout' : path === '/settings' ? 'settings' : 'sessions';
export const appPathForView = (view: AppView) => view === 'settings' ? '/settings' : view === 'global-layout' ? '/settings/telemetry-layout' : '/';
