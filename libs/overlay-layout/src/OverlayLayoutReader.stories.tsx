import preview from '../.storybook/preview';
import {
  OverlayLayoutReader,
  type OverlayLayoutGroupBackground,
} from './OverlayLayoutReader';
import type { FlightTelemetryLayoutItem } from './layout/types';

const cards: FlightTelemetryLayoutItem[] = [
  {
    id: 'altitude',
    type: 'widget',
    metric: 'altitude',
    variant: 'value',
    name: 'Altitude',
    fontSize: 32,
    transparent: false,
    showLabel: true,
    showUnit: true,
    color: '#a3e635',
    x: 54,
    y: 58,
    width: 300,
    height: 128,
    visible: true,
  },
  {
    id: 'speed',
    type: 'widget',
    metric: 'speed',
    variant: 'speedometer',
    name: 'Vitesse',
    fontSize: 32,
    transparent: false,
    showLabel: true,
    showUnit: true,
    color: '#38bdf8',
    x: 54,
    y: 210,
    width: 300,
    height: 128,
    visible: true,
  },
  {
    id: 'flight-time',
    type: 'widget',
    metric: 'flight_time',
    variant: 'value',
    name: 'Temps de vol',
    fontSize: 32,
    transparent: false,
    showLabel: true,
    showUnit: false,
    color: '#fbbf24',
    x: 1566,
    y: 58,
    width: 300,
    height: 128,
    visible: true,
  },
];

interface OverlayLayoutReaderStoryProps {
  groupBackgrounds?: readonly OverlayLayoutGroupBackground[];
}

function OverlayLayoutReaderStory({
  groupBackgrounds,
}: OverlayLayoutReaderStoryProps) {
  return (
    <div
      style={{
        width: '100%',
        height: '100vh',
        minHeight: 420,
        display: 'grid',
        placeItems: 'center',
        padding: 32,
        boxSizing: 'border-box',
        background: '#101820',
      }}
    >
      <div
        style={{
          width: 'min(100%, 960px)',
          aspectRatio: '16 / 9',
          position: 'relative',
          overflow: 'hidden',
          borderRadius: 16,
          background:
            'linear-gradient(145deg, #375b60 0%, #7c9a7b 48%, #d0bd88 100%)',
          boxShadow: '0 24px 80px #0008',
        }}
      >
        <div
          style={{
            position: 'absolute',
            inset: '42% -10% -30%',
            transform: 'rotate(-8deg)',
            background: 'linear-gradient(165deg, #4a6752, #172b32)',
            clipPath:
              'polygon(0 40%, 35% 0, 62% 35%, 100% 10%, 100% 100%, 0 100%)',
          }}
        />
        <OverlayLayoutReader
          layout={cards}
          metricValues={{
            altitude: { value: '1 842', unit: 'm', label: 'Altitude' },
            speed: {
              value: '38',
              unit: 'km/h',
              label: 'Vitesse',
              maximum: 100,
            },
            flight_time: { value: '00:42:18', label: 'Temps de vol' },
          }}
          className="overlay-layout-reader"
          groupBackgrounds={groupBackgrounds}
        />
      </div>
    </div>
  );
}

const meta = preview.meta({
  title: 'Overlay Layout/Reader',
  component: OverlayLayoutReader,
  args: {
    layout: cards,
    metricValues: {
      altitude: { value: '1 842', unit: 'm', label: 'Altitude' },
      speed: { value: '38', unit: 'km/h', label: 'Vitesse', maximum: 100 },
      flight_time: { value: '00:42:18', label: 'Temps de vol' },
    },
  },
  render: ({ groupBackgrounds }) => (
    <OverlayLayoutReaderStory groupBackgrounds={groupBackgrounds} />
  ),
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'Renders positioned overlay elements proportionally inside a video canvas.',
      },
    },
  },
});

export const FlightTelemetry = meta.story({
  name: 'Flight telemetry',
  args: {},
});

export const GroupBackgrounds = meta.story({
  name: 'Group backgrounds',
  args: {
    groupBackgrounds: [
      {
        id: 'left-metrics',
        x: 38,
        y: 38,
        width: 332,
        height: 326,
        color: '#06151c',
        opacity: 0.3,
        borderRadius: 24,
      },
    ],
  },
});
