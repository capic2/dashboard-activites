export interface PreviewTimelineSegment {
  preview_start_seconds: number;
  source_start_seconds: number;
  duration_seconds: number;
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
