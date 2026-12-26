export interface PreviewTimelineSegment {
  preview_start_seconds: number;
  source_start_seconds: number;
  duration_seconds: number;
}

export interface TimestampedTelemetrySample<TValues> {
  timestamp: number;
  values: TValues;
}

/** Frontend supplied policy for media selection, timeline mapping, and data. */
export interface TelemetrySyncProfile<TMedia, TData, TValue> {
  selectMedia: (media: readonly TMedia[], data: TData) => TMedia | undefined;
  sourceTimeAtPlayerTime: (playerTimeSeconds: number, data: TData) => number;
  timelineStartTimestamp: (data: TData) => number | undefined;
  offsetSeconds: (data: TData) => number;
  telemetryAtTimestamp: (data: TData, timestamp: number) => TValue;
}

/** Common sync entry point. Frontends keep their own media and data policies. */
export function createTelemetrySync<TMedia, TData, TValue>(
  profile: TelemetrySyncProfile<TMedia, TData, TValue>
) {
  return {
    selectMedia: (media: readonly TMedia[], data: TData) =>
      profile.selectMedia(media, data),
    sourceTimeAtPlayerTime: (playerTimeSeconds: number, data: TData) =>
      profile.sourceTimeAtPlayerTime(playerTimeSeconds, data),
    telemetryTimestampAtPlayerTime: (
      playerTimeSeconds: number,
      data: TData
    ) => {
      const start = profile.timelineStartTimestamp(data);
      if (start === undefined) return undefined;
      return telemetryTimestampAtVideoTime(
        start,
        profile.sourceTimeAtPlayerTime(playerTimeSeconds, data),
        profile.offsetSeconds(data)
      );
    },
    telemetryAtPlayerTime: (playerTimeSeconds: number, data: TData) => {
      const timestamp = (() => {
        const start = profile.timelineStartTimestamp(data);
        return start === undefined
          ? undefined
          : telemetryTimestampAtVideoTime(
              start,
              profile.sourceTimeAtPlayerTime(playerTimeSeconds, data),
              profile.offsetSeconds(data)
            );
      })();
      return timestamp === undefined
        ? undefined
        : profile.telemetryAtTimestamp(data, timestamp);
    },
  };
}

/** Find the surrounding samples for a timestamp in an ordered timeline. */
export function telemetrySampleBracket<TValues>(
  samples: readonly TimestampedTelemetrySample<TValues>[],
  timestamp: number
) {
  if (
    samples.length === 0 ||
    timestamp < samples[0].timestamp ||
    timestamp > samples[samples.length - 1].timestamp
  ) {
    return undefined;
  }
  let low = 0;
  let high = samples.length - 1;
  while (low < high) {
    const middle = Math.floor((low + high) / 2);
    if (samples[middle].timestamp < timestamp) low = middle + 1;
    else high = middle;
  }
  return {
    before: samples[Math.max(0, low - 1)],
    after: samples[low],
  };
}

/** Interpolate record-shaped telemetry while retaining discrete string values. */
export function interpolateTelemetryRecord(
  before: TimestampedTelemetrySample<Record<string, number | string>>,
  after: TimestampedTelemetrySample<Record<string, number | string>>,
  timestamp: number
) {
  if (before === after || after.timestamp === before.timestamp) {
    return before.values;
  }
  const ratio = Math.max(
    0,
    Math.min(
      1,
      (timestamp - before.timestamp) / (after.timestamp - before.timestamp)
    )
  );
  const values: Record<string, number | string> = {};
  const keys = new Set([
    ...Object.keys(before.values),
    ...Object.keys(after.values),
  ]);
  for (const key of keys) {
    const first = before.values[key];
    const second = after.values[key];
    if (
      typeof first === 'number' &&
      typeof second === 'number' &&
      Number.isFinite(first) &&
      Number.isFinite(second)
    ) {
      values[key] = first + (second - first) * ratio;
    } else {
      values[key] =
        ratio < 0.5 ? (first ?? second ?? '') : (second ?? first ?? '');
    }
  }
  return values;
}

export function telemetryRecordAtTimestamp(
  samples: readonly TimestampedTelemetrySample<
    Record<string, number | string>
  >[],
  timestamp: number
) {
  const bracket = telemetrySampleBracket(samples, timestamp);
  return bracket
    ? interpolateTelemetryRecord(bracket.before, bracket.after, timestamp)
    : {};
}

export function sourceTimeAtPreviewTime(
  previewTime: number,
  segments: readonly PreviewTimelineSegment[]
) {
  let activeSegment: PreviewTimelineSegment | undefined;
  for (const segment of segments) {
    if (previewTime < segment.preview_start_seconds) break;
    activeSegment = segment;
  }
  if (!activeSegment) return previewTime;
  const elapsed = Math.min(
    Math.max(0, previewTime - activeSegment.preview_start_seconds),
    activeSegment.duration_seconds
  );
  return activeSegment.source_start_seconds + elapsed;
}

export function telemetryTimestampAtVideoTime(
  timelineStartTimestamp: number,
  sourceVideoTimeSeconds: number,
  offsetSeconds: number
) {
  return (
    timelineStartTimestamp + (sourceVideoTimeSeconds - offsetSeconds) * 1000
  );
}

/** Compute a manual offset that places a timeline point at a source-video time. */
export function manualOffsetForTimelinePointAtSourceTime(
  sourceVideoTimeSeconds: number,
  automaticOffsetSeconds: number,
  timelinePointSeconds: number
) {
  return sourceVideoTimeSeconds - automaticOffsetSeconds - timelinePointSeconds;
}
