import preview from '../../.storybook/preview';
import { expect, fn } from 'storybook/test';
import { MediaPlaybackControls } from './MediaPlaybackControls';

const meta = preview.meta({
  title: 'Telemetry Sync/MediaPlaybackControls',
  component: MediaPlaybackControls,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component: 'Contrôles partagés de lecture, position et plein écran.',
      },
    },
  },
});

export const Default = meta.story({
  name: 'Lecture et recherche',
  args: {
    currentTime: 127.4,
    duration: 2578,
    playing: false,
    onTogglePlayback: fn(),
    onSeek: fn(),
    fullscreen: false,
    onToggleFullscreen: fn(),
    className: 'flex items-center gap-3 rounded-lg bg-slate-950 p-4 text-white',
    playButtonClassName: 'rounded-md px-3 py-2 font-semibold hover:bg-white/15',
    timelineClassName: 'min-w-0 flex-1 accent-lime-400',
    timeClassName:
      'whitespace-nowrap font-mono text-sm tabular-nums text-white/80',
  },
});

Default.test(
  'Signaler les interactions de lecture',
  async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: /Lecture|Play/ }));
    await expect(args.onTogglePlayback).toHaveBeenCalledOnce();

    await userEvent.click(
      canvas.getByRole('button', { name: /Plein écran|Fullscreen/ })
    );
    await expect(args.onToggleFullscreen).toHaveBeenCalledOnce();
  }
);

export const Disabled = meta.story({
  name: 'Désactivés · aucun média',
  args: {
    currentTime: 0,
    duration: 0,
    playing: false,
    disabled: true,
    onTogglePlayback: fn(),
    onSeek: fn(),
    className: 'flex items-center gap-3 rounded-lg bg-slate-950 p-4 text-white',
  },
});
