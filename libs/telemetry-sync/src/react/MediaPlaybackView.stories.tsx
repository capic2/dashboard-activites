import { fn } from 'storybook/test';
import preview from '../../.storybook/preview';
import {
  MediaPlaybackView,
  type MediaPlaybackViewProps,
} from './MediaPlaybackView';

const meta = preview.meta({
  title: 'Telemetry Sync/MediaPlaybackView',
  component: MediaPlaybackView,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component: 'Composition partagée de surface média et de contrôles.',
      },
    },
  },
});

const fileArgs: MediaPlaybackViewProps = {
  media: {
    kind: 'file',
    src: '',
    title: 'Vol synchronisé',
  },
  surfaceClassName:
    'relative aspect-video overflow-hidden rounded-lg bg-gradient-to-br from-sky-900 via-slate-800 to-emerald-950',
  surfaceProps: { playsInline: true, muted: true, preload: 'none' },
  controlsContainerClassName: 'mt-3 rounded-lg bg-slate-950 p-3 text-white',
  controls: {
    currentTime: 127.4,
    duration: 2578,
    playing: false,
    onTogglePlayback: fn(),
    onSeek: fn(),
    className: 'flex items-center gap-3',
    playButtonClassName: 'rounded-md px-3 py-2 font-semibold hover:bg-white/15',
    timelineClassName: 'min-w-0 flex-1 accent-lime-400',
    timeClassName:
      'whitespace-nowrap font-mono text-sm tabular-nums text-white/80',
  },
};

export const File = meta.story({
  name: 'Composition · fichier local',
  args: fileArgs,
});

export const Youtube = meta.story({
  name: 'Composition · YouTube',
  args: {
    media: {
      kind: 'youtube',
      videoId: 'demo-video',
      title: 'Vol synchronisé',
    },
    surfaceClassName:
      'relative aspect-video overflow-hidden rounded-lg bg-gradient-to-br from-sky-900 via-slate-800 to-emerald-950',
    surfaceProps: { playsInline: true, muted: true, preload: 'none' },
    controlsContainerClassName: 'mt-3 rounded-lg bg-slate-950 p-3 text-white',
    controls: {
      currentTime: 127.4,
      duration: 2578,
      playing: false,
      onTogglePlayback: fn(),
      onSeek: fn(),
      className: 'flex items-center gap-3',
      playButtonClassName:
        'rounded-md px-3 py-2 font-semibold hover:bg-white/15',
      timelineClassName: 'min-w-0 flex-1 accent-lime-400',
      timeClassName:
        'whitespace-nowrap font-mono text-sm tabular-nums text-white/80',
    },
  },
});
