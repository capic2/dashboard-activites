import preview from '../../.storybook/preview';
import { MediaPlaybackSurface } from './MediaPlaybackSurface';

function SurfaceExample({ youtube = false }: { youtube?: boolean }) {
  return (
    <div className="w-full max-w-3xl">
      <div className="relative aspect-video overflow-hidden rounded-xl bg-slate-950 shadow-xl">
        <MediaPlaybackSurface
          media={
            youtube
              ? {
                  kind: 'youtube',
                  videoId: 'demo-video',
                  title: 'Vol de démonstration',
                }
              : {
                  kind: 'file',
                  src: '',
                  title: 'Vidéo locale de démonstration',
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
              {youtube ? 'Zone hôte YouTube' : 'Zone vidéo locale'}
            </p>
            <p className="mt-1 text-sm text-white/70">
              {youtube
                ? 'Le lecteur YouTube est fourni par le composant appelant.'
                : 'Ajoutez une source vidéo pour afficher le média.'}
            </p>
          </div>
        </div>
      </div>
      <p className="mt-2 text-sm text-slate-500">
        Surface {youtube ? 'YouTube' : 'fichier'} · ratio 16:9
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
