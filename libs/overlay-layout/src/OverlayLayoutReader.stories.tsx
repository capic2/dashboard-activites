import preview from '../.storybook/preview';
import {
  OverlayLayoutReader,
  type OverlayLayoutGroupBackground,
} from './OverlayLayoutReader';
import type { OverlayLayoutElement } from './layoutGeometry';

interface OverlayCard extends OverlayLayoutElement {
  label: string;
  value: string;
  accent: string;
}

const cards: OverlayCard[] = [
  {
    id: 'altitude',
    label: 'Altitude',
    value: '1 842 m',
    accent: '#a3e635',
    x: 54,
    y: 58,
    width: 300,
    height: 128,
  },
  {
    id: 'speed',
    label: 'Vitesse',
    value: '38 km/h',
    accent: '#38bdf8',
    x: 54,
    y: 210,
    width: 300,
    height: 128,
  },
  {
    id: 'flight-time',
    label: 'Temps de vol',
    value: '00:42:18',
    accent: '#fbbf24',
    x: 1566,
    y: 58,
    width: 300,
    height: 128,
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
          className="overlay-layout-reader"
          groupBackgrounds={groupBackgrounds}
          renderItem={(item) => (
            <div
              style={{
                height: '100%',
                boxSizing: 'border-box',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                gap: 8,
                padding: '1.2cqw 1.4cqw',
                border: `1px solid ${item.accent}88`,
                borderLeft: `5px solid ${item.accent}`,
                borderRadius: 12,
                color: 'white',
                background: '#07151dcc',
                fontFamily: 'ui-sans-serif, system-ui, sans-serif',
                textShadow: '0 1px 2px #0008',
              }}
            >
              <span
                style={{
                  color: item.accent,
                  fontSize: 'clamp(10px, 1.4cqw, 18px)',
                  fontWeight: 700,
                  letterSpacing: '0.12em',
                  textTransform: 'uppercase',
                }}
              >
                {item.label}
              </span>
              <strong style={{ fontSize: 'clamp(20px, 3cqw, 38px)' }}>
                {item.value}
              </strong>
            </div>
          )}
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
    renderItem: () => null,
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
