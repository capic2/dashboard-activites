import { useState } from 'react';
import preview from '../../.storybook/preview';
import { translate } from '../../../../apps/parapente-frontend/.storybook/translate';
import { expect } from 'storybook/test';
import { MediaPlaybackControls } from './MediaPlaybackControls';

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
          <p className="mt-3 font-medium">{translate('viewer.videoSection')}</p>
          <p className="mt-1 text-sm text-white/65">
            {translate('overlayInteractivePreview')}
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
          playLabel={translate('viewer.play')}
          pauseLabel={translate('viewer.pause')}
          positionLabel={translate('viewer.position')}
          fullscreen={fullscreen}
          onToggleFullscreen={() => setFullscreen((value) => !value)}
        />
      </div>
    </section>
  );
}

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
  render: () => <PlaybackExample />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole('button', { name: translate('viewer.play') })
    );
    await expect(
      canvas.getByRole('button', { name: translate('viewer.pause') })
    ).toBeInTheDocument();
    await userEvent.click(
      canvas.getByRole('button', { name: translate('viewer.fullscreen') })
    );
    await expect(
      canvas.getByRole('button', { name: translate('viewer.exitFullscreen') })
    ).toBeInTheDocument();
  },
});

export const Disabled = meta.story({
  name: 'Désactivés · aucun média',
  render: () => (
    <div className="w-full max-w-3xl rounded-xl bg-slate-950 p-4 text-white">
      <MediaPlaybackControls
        currentTime={0}
        duration={0}
        playing={false}
        disabled
        onTogglePlayback={() => undefined}
        onSeek={() => undefined}
        playLabel={translate('viewer.play')}
        pauseLabel={translate('viewer.pause')}
        positionLabel={translate('viewer.position')}
      />
      <p className="mt-3 text-sm text-white/60">
        {translate('overlayInteractivePreviewUnavailable')}
      </p>
    </div>
  ),
});
