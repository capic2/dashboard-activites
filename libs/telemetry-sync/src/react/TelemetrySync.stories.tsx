import { useState } from 'react';
import preview from '../../.storybook/preview';
import { expect } from 'storybook/test';
import {
  MediaPlaybackControls,
  MediaPlaybackSurface,
  MediaPlaybackView,
  TelemetryCalibrationPanel,
} from './index';

function CalibrationExample({
  variant = 'default',
}: {
  variant?: 'default' | 'dark';
}) {
  const [offset, setOffset] = useState(-2.4);
  const [alignedTo, setAlignedTo] = useState('');

  return (
    <section
      className={`w-full max-w-md rounded-xl p-5 ${variant === 'dark' ? 'dark bg-[#11130f] text-[#e8ecdf]' : 'bg-slate-50 text-slate-950'}`}
    >
      <header className="mb-4">
        <h2 className="text-lg font-semibold">Calage de la télémétrie</h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Vol des Aiguilles · vidéo 00:42:18
        </p>
      </header>
      <TelemetryCalibrationPanel
        variant={variant}
        metrics={[
          { id: 'altitude', label: 'Altitude', value: '1 842 m' },
          { id: 'speed', label: 'Vitesse', value: '38 km/h' },
        ]}
        sourceTime={2538}
        telemetryDuration={3912}
        automaticOffset={12.6}
        offset={offset}
        onOffsetChange={setOffset}
        onAlign={(nextOffset) => setAlignedTo(`${nextOffset.toFixed(1)} s`)}
      />
      <p
        className="mt-3 min-h-5 text-xs text-slate-500 dark:text-slate-400"
        aria-live="polite"
      >
        {alignedTo
          ? `Alignement appliqué : ${alignedTo}`
          : `Décalage manuel : ${offset.toFixed(1)} s`}
      </p>
    </section>
  );
}

function PlaybackExample() {
  const [currentTime, setCurrentTime] = useState(127.4);
  const [playing, setPlaying] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);

  return (
    <section className="w-full max-w-3xl overflow-hidden rounded-xl bg-slate-950 text-white shadow-xl">
      <div className="grid aspect-video place-items-center bg-gradient-to-br from-sky-900 via-slate-800 to-emerald-950">
        <div className="text-center">
          <div className="text-5xl" aria-hidden="true">
            ⛰
          </div>
          <p className="mt-3 font-medium">Lecture de la vidéo de vol</p>
          <p className="mt-1 text-sm text-white/65">
            Surface média de démonstration
          </p>
        </div>
      </div>
      <div className="p-4">
        <MediaPlaybackControls
          className="flex items-center gap-3"
          playButtonClassName="rounded-md px-3 py-2 font-semibold hover:bg-white/15"
          timelineClassName="min-w-0 flex-1 accent-lime-400"
          timeClassName="whitespace-nowrap font-mono text-sm tabular-nums text-white/80"
          currentTime={currentTime}
          duration={2578}
          playing={playing}
          onTogglePlayback={() => setPlaying((value) => !value)}
          onSeek={setCurrentTime}
          playLabel="Lire"
          pauseLabel="Mettre en pause"
          positionLabel="Position de lecture"
          fullscreen={fullscreen}
          onToggleFullscreen={() => setFullscreen((value) => !value)}
        />
      </div>
    </section>
  );
}

function EmptyCalibrationExample() {
  const [offset, setOffset] = useState(0);

  return (
    <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-5 text-slate-950 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100">
      <h2 className="mb-4 text-lg font-semibold">Télémétrie indisponible</h2>
      <TelemetryCalibrationPanel
        metrics={[]}
        sourceTime={0}
        telemetryDuration={0}
        disabled
        offset={offset}
        onOffsetChange={setOffset}
        labels={{
          sectionLabel: 'Calage désactivé',
          effectiveOffset: 'Décalage total',
          automaticOffset: 'Aucun décalage automatique',
        }}
      />
      <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
        Les contrôles se réactivent lorsque la télémétrie est chargée.
      </p>
    </div>
  );
}

function MediaSurfaceExample({ youtube = false }: { youtube?: boolean }) {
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

function MediaViewExample({ youtube = false }: { youtube?: boolean }) {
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
                title: 'Vol synchronisé',
              }
            : { kind: 'file', src: '', title: 'Vol synchronisé' }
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
          playLabel: 'Lire',
          pauseLabel: 'Mettre en pause',
          positionLabel: 'Position de lecture',
          className: 'flex items-center gap-3',
          playButtonClassName:
            'rounded-md px-3 py-2 font-semibold hover:bg-white/15',
          timelineClassName: 'min-w-0 flex-1 accent-lime-400',
          timeClassName:
            'whitespace-nowrap font-mono text-sm tabular-nums text-white/80',
        }}
      >
        <p className="py-2 text-center text-sm text-white/75">
          {youtube ? 'Composition YouTube' : 'Composition fichier vidéo'}
        </p>
      </MediaPlaybackView>
    </div>
  );
}

const meta = preview.meta({
  title: 'Telemetry Sync',
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'Composants React partagés pour les contrôles média et le calage de la télémétrie.',
      },
    },
  },
});

export const Calibration = meta.story({
  name: 'Panneau de calage',
  render: () => <CalibrationExample />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: '+0.1 s' }));
    await expect(
      canvas.getByText('Décalage manuel : -2.3 s')
    ).toBeInTheDocument();
  },
});

export const CalibrationKarting = meta.story({
  name: 'Panneau de calage · thème karting',
  render: () => <CalibrationExample variant="dark" />,
});

export const CalibrationUnavailable = meta.story({
  name: 'Panneau désactivé · aucune télémétrie',
  render: () => <EmptyCalibrationExample />,
});

export const PlaybackControls = meta.story({
  name: 'Contrôles de lecture',
  render: () => <PlaybackExample />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Lire' }));
    await expect(
      canvas.getByRole('button', { name: 'Mettre en pause' })
    ).toBeInTheDocument();
    await userEvent.click(canvas.getByRole('button', { name: 'Plein écran' }));
    await expect(
      canvas.getByRole('button', { name: 'Quitter le plein écran' })
    ).toBeInTheDocument();
  },
});

export const PlaybackControlsDisabled = meta.story({
  name: 'Contrôles désactivés',
  render: () => (
    <div className="w-full max-w-3xl rounded-xl bg-slate-950 p-4 text-white">
      <MediaPlaybackControls
        currentTime={0}
        duration={0}
        playing={false}
        disabled
        onTogglePlayback={() => undefined}
        onSeek={() => undefined}
        playLabel="Lire"
        pauseLabel="Mettre en pause"
        positionLabel="Position de lecture"
      />
      <p className="mt-3 text-sm text-white/60">Aucun média chargé</p>
    </div>
  ),
});

export const MediaSurfaceFile = meta.story({
  name: 'Surface · fichier local',
  render: () => <MediaSurfaceExample />,
});

export const MediaSurfaceYoutube = meta.story({
  name: 'Surface · hôte YouTube',
  render: () => <MediaSurfaceExample youtube />,
});

export const MediaViewFile = meta.story({
  name: 'Vue complète · fichier local',
  render: () => <MediaViewExample />,
});

export const MediaViewYoutube = meta.story({
  name: 'Vue complète · YouTube',
  render: () => <MediaViewExample youtube />,
});
