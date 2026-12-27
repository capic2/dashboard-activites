import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import preview from '../../.storybook/preview';
import { MediaPlaybackView } from './MediaPlaybackView';

const storyCopy = {
  fr: {
    synchronizedFlight: 'Vol synchronisé',
    fileComposition: 'Composition fichier vidéo',
    youtubeComposition: 'Composition YouTube',
  },
  en: {
    synchronizedFlight: 'Synchronized flight',
    fileComposition: 'File video composition',
    youtubeComposition: 'YouTube composition',
  },
} as const;

function PlaybackViewExample({ youtube = false }: { youtube?: boolean }) {
  const { i18n } = useTranslation();
  const copy =
    storyCopy[
      (i18n.resolvedLanguage ?? i18n.language).startsWith('en') ? 'en' : 'fr'
    ];
  const [currentTime, setCurrentTime] = useState(127.4);
  const [playing, setPlaying] = useState(false);

  return (
    <div className="w-full max-w-3xl overflow-hidden rounded-xl bg-slate-950 p-3 text-white shadow-xl">
      <MediaPlaybackView
        media={
          youtube
            ? {
                kind: 'youtube',
                videoId: 'demo-video',
                title: copy.synchronizedFlight,
              }
            : {
                kind: 'file',
                src: '',
                title: copy.synchronizedFlight,
              }
        }
        surfaceClassName="relative aspect-video overflow-hidden rounded-lg bg-gradient-to-br from-sky-900 via-slate-800 to-emerald-950"
        surfaceProps={{ playsInline: true, muted: true, preload: 'none' }}
        controlsContainerClassName="mt-3 rounded-lg bg-white/5 p-3"
        controls={{
          currentTime,
          duration: 2578,
          playing,
          onTogglePlayback: () => setPlaying((value) => !value),
          onSeek: setCurrentTime,
          className: 'flex items-center gap-3',
          playButtonClassName:
            'rounded-md px-3 py-2 font-semibold hover:bg-white/15',
          timelineClassName: 'min-w-0 flex-1 accent-lime-400',
          timeClassName:
            'whitespace-nowrap font-mono text-sm tabular-nums text-white/80',
        }}
      >
        <p className="py-2 text-center text-sm text-white/75">
          {youtube ? copy.youtubeComposition : copy.fileComposition}
        </p>
      </MediaPlaybackView>
    </div>
  );
}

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

export const File = meta.story({
  name: 'Composition · fichier local',
  render: () => <PlaybackViewExample />,
});

export const Youtube = meta.story({
  name: 'Composition · YouTube',
  render: () => <PlaybackViewExample youtube />,
});
