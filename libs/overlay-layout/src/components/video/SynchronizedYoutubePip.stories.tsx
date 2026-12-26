import { useState } from 'react';
import preview from '../../../.storybook/preview';
import {
  SynchronizedYoutubePip,
  type SynchronizedYoutubePipProps,
} from './SynchronizedYoutubePip';

function DeferredYoutubePreview(props: SynchronizedYoutubePipProps) {
  const [started, setStarted] = useState(false);

  return (
    <div className="w-full max-w-xl space-y-3">
      <p className="text-sm text-slate-600">
        Le lecteur YouTube est chargé uniquement après cette action.
      </p>
      {started ? (
        <div className="aspect-video overflow-hidden rounded-lg bg-black">
          <SynchronizedYoutubePip {...props} />
        </div>
      ) : (
        <button
          type="button"
          className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white"
          onClick={() => setStarted(true)}
        >
          Charger l’aperçu YouTube
        </button>
      )}
    </div>
  );
}

const meta = preview.meta({
  title: 'Overlay Layout/Synchronized YouTube PiP',
  component: SynchronizedYoutubePip,
  args: {
    videoId: 'M7lc1UVf-VE',
    title: 'Aperçu YouTube de démonstration',
    currentTime: 18,
    isPlaying: false,
  },
  parameters: {
    docs: {
      description: {
        component:
          'Lecteur YouTube PiP synchronisé, chargé à la demande pour éviter tout accès réseau au rendu initial.',
      },
    },
  },
});

export const DeferredPreview = meta.story({
  name: 'Aperçu chargé à la demande',
  render: (args) => <DeferredYoutubePreview {...args} />,
});
