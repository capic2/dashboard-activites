import { describe, expect, it } from 'vitest';
import {
  sourceTimeAtPreviewTime,
  telemetryTimestampAtVideoTime,
} from './telemetrySync';

describe('sourceTimeAtPreviewTime', () => {
  it('maps concatenated preview time to the active source segment', () => {
    const segments = [
      {
        preview_start_seconds: 0,
        source_start_seconds: 1020,
        duration_seconds: 180,
      },
      {
        preview_start_seconds: 180,
        source_start_seconds: 2040,
        duration_seconds: 180,
      },
    ];

    expect(sourceTimeAtPreviewTime(179, segments)).toBe(1199);
    expect(sourceTimeAtPreviewTime(180, segments)).toBe(2040);
  });

  it('keeps player time when no source segments are supplied', () => {
    expect(sourceTimeAtPreviewTime(42.5, [])).toBe(42.5);
  });
});

describe('telemetryTimestampAtVideoTime', () => {
  it('applies the video offset from the telemetry timeline origin', () => {
    expect(telemetryTimestampAtVideoTime(1_000_000, 37, 6.6)).toBe(1_030_400);
  });
});
