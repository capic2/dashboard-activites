import preview from '../../../.storybook/preview';
import { translate } from '../../../../../apps/parapente-frontend/.storybook/translate';
import type { FlightTelemetryLayoutItem } from '../../layout/types';
import { TelemetryReader } from './TelemetryReader';

interface StoryTelemetry {
  altitude: number;
  speed: number;
  vario: number;
}

const layout: readonly FlightTelemetryLayoutItem[] = [
  {
    id: 'altitude',
    type: 'widget',
    metric: 'altitude',
    x: 48,
    y: 48,
    width: 300,
    height: 110,
    visible: true,
  },
  {
    id: 'speed',
    type: 'widget',
    metric: 'speed',
    x: 1572,
    y: 48,
    width: 300,
    height: 110,
    visible: true,
  },
  {
    id: 'vario',
    type: 'widget',
    metric: 'vario',
    x: 48,
    y: 900,
    width: 300,
    height: 110,
    visible: true,
  },
];

const media = {
  kind: 'file' as const,
  src: 'data:video/mp4;base64,',
  title: translate('overlayInteractivePreview'),
};

const telemetryAtPlayerTime = (seconds: number): StoryTelemetry => ({
  altitude: 1_420 + Math.round(seconds * 1.8),
  speed: 28 + Math.round(Math.sin(seconds / 4) * 12),
  vario: Number((Math.sin(seconds / 3) * 2.4).toFixed(1)),
});

const metricValues = (telemetry: StoryTelemetry) => ({
  altitude: {
    value: telemetry.altitude,
    unit: 'm',
    label: translate('telemetryAltitude'),
  },
  speed: {
    value: telemetry.speed,
    unit: 'km/h',
    label: translate('telemetrySpeed'),
  },
  vario: {
    value: telemetry.vario,
    unit: 'm/s',
    label: translate('telemetryVario'),
  },
});

const meta = preview.meta({
  title: 'Overlay Layout/Telemetry Reader',
  component: TelemetryReader<StoryTelemetry>,
  args: {
    media,
    layout,
    canvas: { width: 1920, height: 1080 },
    telemetryAtPlayerTime,
    metricValues,
  },
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component: translate('overlayInteractiveSectionDescription'),
      },
    },
  },
});

export const FlightTelemetry = meta.story({
  name: translate('telemetryVideoFilter'),
});
