import preview from '../../.storybook/preview';
import { MediaPlaybackSurface } from './MediaPlaybackSurface';

const meta = preview.meta({
  title: 'Telemetry Sync/MediaPlaybackSurface',
  component: MediaPlaybackSurface,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component: 'Surface média partagée pour une vidéo locale ou YouTube.',
      },
    },
  },
});

export const File = meta.story({
  name: 'Fichier local',
  args: {
    media: {
      kind: 'file',
      src: '',
      title: 'Vol synchronisé',
    },
    className: 'aspect-video w-full rounded-lg bg-slate-950',
    playsInline: true,
    muted: true,
    preload: 'none',
  },
});

export const Youtube = meta.story({
  name: 'Hôte YouTube',
  args: {
    media: {
      kind: 'youtube',
      videoId: 'demo-video',
      title: 'Vol synchronisé',
    },
    className: 'aspect-video w-full rounded-lg bg-slate-950',
  },
});
