import preview from '../../../.storybook/preview';
import type { TelemetryIconName } from '../../layout';
import { TelemetryLayoutIcon } from './TelemetryLayoutIcon';

const iconNames: TelemetryIconName[] = [
  'mountain',
  'wind',
  'heart',
  'heartbeat',
  'compass',
  'map-pin',
  'flame',
  'gauge',
  'slope',
  'slope-triangle',
];

const meta = preview.meta({
  title: 'Overlay Layout/Telemetry Layout Icon',
  component: TelemetryLayoutIcon,
  args: { name: 'mountain', className: 'h-8 w-8' },
  parameters: {
    docs: {
      description: {
        component: 'Icônes disponibles dans les layouts de télémétrie.',
      },
    },
  },
});

export const Mountain = meta.story({
  name: 'Montagne',
});

export const IconGallery = meta.story({
  name: 'Galerie des icônes',
  render: () => (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
      {iconNames.map((name) => (
        <div
          key={name}
          className="flex min-h-24 flex-col items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white p-3 text-slate-800"
        >
          <TelemetryLayoutIcon name={name} className="h-7 w-7" />
          <span className="text-xs">{name}</span>
        </div>
      ))}
    </div>
  ),
});
