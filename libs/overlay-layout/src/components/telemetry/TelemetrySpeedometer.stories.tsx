import preview from '../../../.storybook/preview';
import type { TelemetryWidgetVariant } from '../../layout';
import { TelemetrySpeedometer } from './TelemetrySpeedometer';

const meta = preview.meta({
  title: 'Overlay Layout/Telemetry Speedometer',
  component: TelemetrySpeedometer,
  args: {
    metric: 'speed',
    value: 38,
    displayValue: '38',
    unit: 'km/h',
  },
  parameters: {
    docs: {
      description: {
        component:
          'Affichages de valeurs télémétriques adaptés aux widgets d’overlay.',
      },
    },
  },
});

export const Speedometer = meta.story({
  name: 'Compteur de vitesse',
  render: (args) => (
    <div className="h-64 w-64 rounded-xl bg-slate-900 p-3">
      <TelemetrySpeedometer {...args} />
    </div>
  ),
});

export const Digital = meta.story({
  name: 'Affichage numérique',
  args: { variant: 'digital' as TelemetryWidgetVariant },
  render: (args) => (
    <div className="h-40 w-[28rem] rounded-xl bg-slate-900 p-3">
      <TelemetrySpeedometer {...args} />
    </div>
  ),
});

export const ForceRose = meta.story({
  name: 'Rose des forces',
  args: {
    metric: 'g_force',
    value: 1.4,
    displayValue: '1,4',
    unit: 'G',
    variant: 'force_rose',
    accelerationX: 0.8,
    accelerationY: -1.1,
    accelerationZ: 0.3,
  },
  render: (args) => (
    <div className="h-64 w-64 rounded-xl bg-slate-900 p-3">
      <TelemetrySpeedometer {...args} />
    </div>
  ),
});
