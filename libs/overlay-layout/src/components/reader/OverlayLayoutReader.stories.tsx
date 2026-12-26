import preview from '../../../.storybook/preview';
import { translate } from '../../../../../apps/parapente-frontend/.storybook/translate';
import { METRIC_LABELS, type MetricKey } from '../../telemetry/metrics';
import {
  OverlayLayoutReader,
  type OverlayLayoutGroupBackground,
} from './OverlayLayoutReader';
import { getTelemetryLayoutGroupBounds } from '../../layout/groups';
import { parseTelemetryLayoutXml } from '../../layout/parseXml';
import parapenteLayoutXml from '../../fixtures/parapente-layout.xml?raw';

const cards = parseTelemetryLayoutXml(parapenteLayoutXml);

const metricLabel = (metric: MetricKey) => translate(METRIC_LABELS[metric]);

const metricValues = {
  altitude: { value: '1 842', unit: 'm', label: metricLabel('altitude') },
  altitude_min: {
    value: '1 204',
    unit: 'm',
    label: metricLabel('altitude_min'),
  },
  altitude_max: {
    value: '1 978',
    unit: 'm',
    label: metricLabel('altitude_max'),
  },
  speed: {
    value: '38',
    unit: 'km/h',
    label: metricLabel('speed'),
    maximum: 100,
  },
  heart_rate: { value: '112', unit: 'bpm', label: metricLabel('heart_rate') },
  heart_rate_min: {
    value: '82',
    unit: 'bpm',
    label: metricLabel('heart_rate_min'),
  },
  heart_rate_max: {
    value: '168',
    unit: 'bpm',
    label: metricLabel('heart_rate_max'),
  },
  total_gain: { value: '684', unit: 'm', label: metricLabel('total_gain') },
  total_loss: { value: '214', unit: 'm', label: metricLabel('total_loss') },
  climb_from_takeoff: {
    value: '450',
    unit: 'm',
    label: metricLabel('climb_from_takeoff'),
  },
  descent_from_takeoff: {
    value: '120',
    unit: 'm',
    label: metricLabel('descent_from_takeoff'),
  },
  vario: { value: '2,4', unit: 'm/s', label: metricLabel('vario') },
  vario_min: { value: '-4,1', unit: 'm/s', label: metricLabel('vario_min') },
  vario_max: { value: '5,8', unit: 'm/s', label: metricLabel('vario_max') },
  distance: { value: '18,6', unit: 'km', label: metricLabel('distance') },
  datetime: {
    value: '12:42:18',
    displayValue: '12:42:18',
    label: metricLabel('datetime'),
  },
};

const parapenteGroupBackgrounds: OverlayLayoutGroupBackground[] = Array.from(
  new Set(
    [
      ...cards.map((item) => item.parentGroupId),
      ...cards.map((item) => item.groupId),
    ].filter((id): id is string => Boolean(id))
  )
).flatMap((groupId) => {
  const group = cards.find((item) => item.groupId === groupId);
  const parentGroup = cards.find((item) => item.parentGroupId === groupId);
  const bounds = getTelemetryLayoutGroupBounds(cards, groupId);
  const color =
    group?.groupBackgroundColor ?? parentGroup?.parentGroupBackgroundColor;
  if (!color || !bounds) return [];
  return [
    {
      id: groupId,
      ...bounds,
      color,
      opacity:
        group?.groupBackgroundOpacity ??
        parentGroup?.parentGroupBackgroundOpacity ??
        0.25,
      borderRadius:
        group?.groupBorderRadius ?? parentGroup?.parentGroupBorderRadius ?? 12,
    },
  ];
});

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
          metricValues={metricValues}
          className="overlay-layout-reader"
          groupBackgrounds={groupBackgrounds ?? parapenteGroupBackgrounds}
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
    metricValues,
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
  name: 'Parapente default layout',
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
