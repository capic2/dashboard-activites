import preview from '../../../.storybook/preview';
import i18n from '../../../../../apps/parapente-frontend/.storybook/i18n';
import { expect, fn } from 'storybook/test';
import { MediaPlaybackReader } from './MediaPlaybackReader';

const localMedia = {
  kind: 'file' as const,
  src: 'data:video/mp4;base64,',
  title: i18n.t('flights.viewer.videoSection'),
};

const meta = preview.meta({
  title: 'Overlay Layout/Media Playback Reader',
  component: MediaPlaybackReader,
  args: { media: localMedia },
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component: i18n.t('flights.viewer.playbackSection'),
      },
    },
  },
});

export const LocalVideo = meta.story({
  name: i18n.t('flights.viewer.videoSection'),
});

LocalVideo.test(
  'calls the media play method when the play button is clicked',
  async ({ canvas, userEvent }) => {
    const originalPlay = Object.getOwnPropertyDescriptor(
      HTMLMediaElement.prototype,
      'play'
    );
    const play = fn<() => Promise<void>>().mockResolvedValue(undefined);
    Object.defineProperty(HTMLMediaElement.prototype, 'play', {
      configurable: true,
      value: play,
    });

    try {
      await userEvent.click(
        canvas.getByRole('button', { name: i18n.t('flights.viewer.play') })
      );
      await expect(play).toHaveBeenCalledOnce();
    } finally {
      if (originalPlay) {
        Object.defineProperty(HTMLMediaElement.prototype, 'play', originalPlay);
      } else {
        Reflect.deleteProperty(HTMLMediaElement.prototype, 'play');
      }
    }
  }
);

export const WithTelemetryOverlay = meta.story({
  name: i18n.t('flights.overlayInteractivePreview'),
  render: (args) => (
    <MediaPlaybackReader {...args}>
      <div className="absolute right-[8%] top-[8%] rounded-lg bg-slate-950/75 px-4 py-3 font-mono text-white">
        <p>Altitude · 1 842 m</p>
        <p>Vitesse · 38 km/h</p>
      </div>
    </MediaPlaybackReader>
  ),
});
