import { useTranslation } from 'react-i18next';
import preview from '../../.storybook/preview';
import i18n from '../../../../apps/parapente-frontend/.storybook/i18n';
import { MediaPlaybackSurface } from './MediaPlaybackSurface';

i18n.addResourceBundle(
  'fr',
  'translation',
  {
    storybook: {
      telemetrySync: {
        synchronizedFlight: 'Vol synchronisé',
        youtubeHost: 'Zone hôte YouTube',
        localVideo: 'Zone vidéo locale',
        youtubeProvided:
          'Le lecteur YouTube est fourni par le composant appelant.',
        addVideoSource: 'Ajoutez une source vidéo pour afficher le média.',
        youtubeSurface: 'Surface YouTube',
        fileSurface: 'Surface fichier',
      },
    },
  },
  true,
  true
);
i18n.addResourceBundle(
  'en',
  'translation',
  {
    storybook: {
      telemetrySync: {
        synchronizedFlight: 'Synchronized flight',
        youtubeHost: 'YouTube host area',
        localVideo: 'Local video area',
        youtubeProvided:
          'The YouTube player is provided by the calling component.',
        addVideoSource: 'Add a video source to display media.',
        youtubeSurface: 'YouTube surface',
        fileSurface: 'File surface',
      },
    },
  },
  true,
  true
);

function SurfaceExample({ youtube = false }: { youtube?: boolean }) {
  const { t } = useTranslation();
  return (
    <div className="w-full max-w-3xl">
      <div className="relative aspect-video overflow-hidden rounded-xl bg-slate-950 shadow-xl">
        <MediaPlaybackSurface
          media={
            youtube
              ? {
                  kind: 'youtube',
                  videoId: 'demo-video',
                  title: t('storybook.telemetrySync.synchronizedFlight'),
                }
              : {
                  kind: 'file',
                  src: '',
                  title: t('storybook.telemetrySync.synchronizedFlight'),
                }
          }
          className="absolute inset-0 h-full w-full"
          playsInline
          muted
          preload="none"
        />
        <div className="pointer-events-none absolute inset-0 grid place-items-center bg-gradient-to-br from-sky-900/80 via-slate-800/65 to-emerald-950/80 text-center text-white">
          <div>
            <div className="text-5xl" aria-hidden="true">
              {youtube ? '▶' : '⛰'}
            </div>
            <p className="mt-3 font-medium">
              {youtube
                ? t('storybook.telemetrySync.youtubeHost')
                : t('storybook.telemetrySync.localVideo')}
            </p>
            <p className="mt-1 text-sm text-white/70">
              {youtube
                ? t('storybook.telemetrySync.youtubeProvided')
                : t('storybook.telemetrySync.addVideoSource')}
            </p>
          </div>
        </div>
      </div>
      <p className="mt-2 text-sm text-slate-500">
        {youtube
          ? t('storybook.telemetrySync.youtubeSurface')
          : t('storybook.telemetrySync.fileSurface')}{' '}
        · ratio 16:9
      </p>
    </div>
  );
}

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
  render: () => <SurfaceExample />,
});

export const Youtube = meta.story({
  name: 'Hôte YouTube',
  render: () => <SurfaceExample youtube />,
});
