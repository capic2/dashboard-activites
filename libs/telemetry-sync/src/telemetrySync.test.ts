import { describe, expect, it } from 'vitest';
import {
  createTelemetrySync,
  manualOffsetForTimelinePointAtSourceTime,
  telemetryRecordAtTimestamp,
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

describe('manualOffsetForTimelinePointAtSourceTime', () => {
  it('preserves legacy start and end alignment math with automatic offsets', () => {
    expect(manualOffsetForTimelinePointAtSourceTime(42.5, -156, 0)).toBe(198.5);
    expect(manualOffsetForTimelinePointAtSourceTime(642.5, -156, 600)).toBe(
      198.5
    );
  });
});

describe('telemetryRecordAtTimestamp', () => {
  it('interpolates numeric data and switches discrete values at the midpoint', () => {
    const samples = [
      { timestamp: 1000, values: { speed: 10, gear: '2' } },
      { timestamp: 2000, values: { speed: 30, gear: '3' } },
    ];
    expect(telemetryRecordAtTimestamp(samples, 1250)).toEqual({
      speed: 15,
      gear: '2',
    });
    expect(telemetryRecordAtTimestamp(samples, 1750)).toEqual({
      speed: 25,
      gear: '3',
    });
    expect(telemetryRecordAtTimestamp(samples, 999)).toEqual({});
  });
});

describe('createTelemetrySync', () => {
  it('keeps media selection, data shape, and time mapping frontend-configurable', () => {
    const flightSync = createTelemetrySync({
      selectMedia: (media: readonly string[]) =>
        media.find((item) => item === 'flight-youtube'),
      sourceTimeAtPlayerTime: (time: number) =>
        sourceTimeAtPreviewTime(time, [
          {
            preview_start_seconds: 0,
            source_start_seconds: 100,
            duration_seconds: 20,
          },
          {
            preview_start_seconds: 20,
            source_start_seconds: 500,
            duration_seconds: 20,
          },
        ]),
      timelineStartTimestamp: (data: { start: number }) => data.start,
      offsetSeconds: (_data: { start: number }) => 2,
      telemetryAtTimestamp: (_data: { start: number }, timestamp: number) =>
        timestamp,
    });

    expect(
      flightSync.selectMedia(['camera-youtube', 'flight-youtube'], {
        start: 1000,
      })
    ).toBe('flight-youtube');
    expect(flightSync.sourceTimeAtPlayerTime(21, { start: 1000 })).toBe(501);
    expect(flightSync.telemetryTimestampAtPlayerTime(21, { start: 1000 })).toBe(
      500_000
    );
    expect(flightSync.telemetryAtPlayerTime(21, { start: 1000 })).toBe(500_000);
  });
});
