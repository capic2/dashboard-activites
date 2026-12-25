import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import {
  OverlayLayoutReader,
  type OverlayMetricValue,
} from '@dashboard-activites/overlay-layout/reader';
import {
  interpolateTelemetryAtVideoTime,
  type FlightTelemetryData,
} from '../../../hooks/flights/useFlightTelemetry';
import {
  DEFAULT_FLIGHT_TELEMETRY_LAYOUT,
  getTelemetryLayoutGroupBounds,
  TELEMETRY_CANVAS_HEIGHT,
  TELEMETRY_CANVAS_WIDTH,
  type TelemetryLayout,
  type FlightTelemetryLayoutItem,
} from './flightTelemetryLayout';
import {
  METRIC_LABELS,
  getTelemetryMetricValue,
  type MetricKey,
} from './telemetryMetrics';
import { getForceRoseAccessibleLabel } from '@dashboard-activites/overlay-layout/telemetry';

const CYCLE_METRICS: MetricKey[] = [
  'altitude',
  'speed',
  'vario',
  'distance',
  'heading',
  'heart_rate',
  'power',
  'g_force',
];

interface FlightTelemetryOverlayProps {
  data?: FlightTelemetryData;
  videoTimeSeconds: number;
  offsetSeconds: number;
  timelineStartTimestamp?: number;
  layout?: readonly FlightTelemetryLayoutItem[];
}

export function FlightTelemetryOverlay({
  data,
  videoTimeSeconds,
  offsetSeconds,
  timelineStartTimestamp,
  layout = DEFAULT_FLIGHT_TELEMETRY_LAYOUT,
}: FlightTelemetryOverlayProps) {
  const { t, i18n } = useTranslation();
  const backgroundImage = (layout as TelemetryLayout).backgroundImage;
  const readerLayout = useMemo(
    () => layout.filter((item) => item.type !== 'pip'),
    [layout]
  );
  const point = useMemo(
    () =>
      interpolateTelemetryAtVideoTime(
        data,
        videoTimeSeconds,
        offsetSeconds,
        timelineStartTimestamp
      ),
    [data, offsetSeconds, timelineStartTimestamp, videoTimeSeconds]
  );

  const metrics = useMemo(() => {
    const metricKeys = Array.from(
      new Set([
        ...CYCLE_METRICS,
        ...layout
          .filter(
            (
              slot
            ): slot is Extract<FlightTelemetryLayoutItem, { type: 'widget' }> =>
              slot.type === 'widget'
          )
          .map((slot) => slot.metric as MetricKey),
      ])
    );
    return Object.fromEntries(
      metricKeys.map((metric): [string, OverlayMetricValue] => {
        const [rawValue, unit] = getTelemetryMetricValue(
          point,
          data,
          metric,
          i18n?.resolvedLanguage ?? i18n?.language
        ) ?? [null, ''];
        return [
          metric,
          {
            value: rawValue,
            unit,
            label: t(`flights.${METRIC_LABELS[metric]}`),
            maximum: metric === 'speed' ? 100 : undefined,
            accelerationX: point?.acceleration_x_g,
            accelerationY: point?.acceleration_y_g,
            accelerationZ: point?.acceleration_z_g,
            accessibleLabel:
              metric === 'g_force'
                ? getForceRoseAccessibleLabel(
                    point?.acceleration_x_g,
                    point?.acceleration_y_g,
                    point?.acceleration_z_g,
                    rawValue
                  )
                : undefined,
          },
        ];
      })
    );
  }, [data, i18n?.language, i18n?.resolvedLanguage, layout, point, t]);

  const groupBackgrounds = Array.from(
    new Set(
      [
        ...layout.map((slot) => slot.parentGroupId),
        ...layout.map((slot) => slot.groupId),
      ].filter((id): id is string => Boolean(id))
    )
  ).flatMap((groupId) => {
    const group = layout.find((slot) => slot.groupId === groupId);
    const parentGroup = layout.find((slot) => slot.parentGroupId === groupId);
    const bounds = getTelemetryLayoutGroupBounds(layout, groupId);
    const color =
      group?.groupBackgroundColor ?? parentGroup?.parentGroupBackgroundColor;
    if (!color || !bounds) return [];
    return [
      {
        id: groupId,
        ...bounds,
        color,
        opacity: Math.max(
          0,
          Math.min(
            1,
            group?.groupBackgroundOpacity ??
              parentGroup?.parentGroupBackgroundOpacity ??
              0.25
          )
        ),
        borderRadius: Math.max(
          0,
          Math.min(
            120,
            group?.groupBorderRadius ??
              parentGroup?.parentGroupBorderRadius ??
              12
          )
        ),
      },
    ];
  });

  return (
    <OverlayLayoutReader
      layout={readerLayout}
      metricValues={metrics}
      cycleMetrics={CYCLE_METRICS}
      changeMetricLabel={t('flights.telemetryChangeMetric')}
      canvas={{
        width: TELEMETRY_CANVAS_WIDTH,
        height: TELEMETRY_CANVAS_HEIGHT,
      }}
      backgroundImage={backgroundImage}
      groupBackgrounds={groupBackgrounds}
    />
  );
}
