import preview from '../../../.storybook/preview';
import i18n from '../../../../../apps/parapente-frontend/.storybook/i18n';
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
  title: i18n.t('flights.overlayInteractivePreview'),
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
    label: i18n.t('flights.telemetryAltitude'),
  },
  speed: {
    value: telemetry.speed,
    unit: 'km/h',
    label: i18n.t('flights.telemetrySpeed'),
  },
  vario: {
    value: telemetry.vario,
    unit: 'm/s',
    label: i18n.t('flights.telemetryVario'),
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
        component: i18n.t('flights.overlayInteractiveSectionDescription'),
      },
    },
  },
});

export const FlightTelemetry = meta.story({
  name: i18n.t('flights.telemetryVideoFilter'),
});
