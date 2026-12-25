import { useMemo, useState } from 'react';
import {
  OverlayLayoutReader,
  type OverlayMetricValue,
} from './OverlayLayoutReader';
import type { FlightTelemetryLayoutItem } from '../../layout/types';
import type { OverlayLayoutSize } from '../../layout/geometry';
import {
  MediaPlaybackReader,
  type MediaPlaybackSource,
} from '@dashboard-activites/telemetry-sync/react';

export type TelemetryReaderMedia = MediaPlaybackSource;

export interface TelemetryReaderProps<TTelemetry> {
  media: TelemetryReaderMedia;
  layout: readonly FlightTelemetryLayoutItem[];
  canvas: OverlayLayoutSize;
  telemetryAtPlayerTime: (seconds: number) => TTelemetry;
  metricValues: (
    telemetry: TTelemetry
  ) => Readonly<Record<string, OverlayMetricValue>>;
  className?: string;
  onTimeChange?: (seconds: number) => void;
}

/** A configurable media player with a telemetry layout over the current media time. */
export function TelemetryReader<TTelemetry>({
  media,
  layout,
  canvas,
  telemetryAtPlayerTime,
  metricValues: toMetricValues,
  className,
  onTimeChange,
}: TelemetryReaderProps<TTelemetry>) {
  const [time, setTime] = useState(0);
  const values = useMemo(
    () => toMetricValues(telemetryAtPlayerTime(time)),
    [telemetryAtPlayerTime, time, toMetricValues]
  );

  return (
    <MediaPlaybackReader
      media={media}
      className={className}
      onTimeChange={(seconds) => {
        setTime(seconds);
        onTimeChange?.(seconds);
      }}
    >
      <OverlayLayoutReader
        layout={layout}
        metricValues={values}
        canvas={canvas}
      />
    </MediaPlaybackReader>
  );
}
