import { useState } from 'react';
import { manualOffsetForTimelinePointAtSourceTime } from '@dashboard-activites/telemetry-sync';

export interface TelemetryCalibrationMetric {
  id: string;
  label: string;
  value: string;
}

export interface TelemetryCalibrationPanelProps {
  metrics: readonly TelemetryCalibrationMetric[];
  sourceTime: number;
  getSourceTime?: () => number;
  telemetryDuration: number;
  disabled?: boolean;
  automaticOffset?: number;
  offset: number;
  onOffsetChange: (offset: number) => void;
  onAlign?: (offset: number) => void | Promise<void>;
  onTargetChange?: (target: 'start' | 'end') => void;
  labels?: Partial<{
    effectiveOffset: string;
    automaticOffset: string;
    alignTarget: string;
    start: string;
    end: string;
    alignStart: string;
    alignEnd: string;
    unavailable: string;
    adjustOffset: (delta: number) => string;
    sectionLabel: string;
  }>;
  className?: string;
  variant?: 'default' | 'dark';
}

/** Shared telemetry readouts and video-to-telemetry calibration controls. */
export function TelemetryCalibrationPanel({
  metrics,
  sourceTime,
  getSourceTime,
  telemetryDuration,
  disabled = false,
  automaticOffset = 0,
  offset,
  onOffsetChange,
  onAlign,
  onTargetChange,
  labels,
  className,
  variant = 'default',
}: TelemetryCalibrationPanelProps) {
  const dark = variant === 'dark';
  const [target, setTarget] = useState<'start' | 'end'>('start');
  const adjust = (delta: number) =>
    onOffsetChange(Number((offset + delta).toFixed(1)));
  const align = () => {
    const next = manualOffsetForTimelinePointAtSourceTime(
      getSourceTime?.() ?? sourceTime,
      automaticOffset,
      target === 'start' ? 0 : telemetryDuration
    );
    onOffsetChange(Number(next.toFixed(1)));
    void onAlign?.(Number(next.toFixed(1)));
  };

  return (
    <section
      className={`space-y-3 ${className ?? ''}`}
      aria-label={labels?.sectionLabel ?? 'Calage télémétrie'}
    >
      {metrics.length > 0 && (
        <div className="grid grid-cols-2 gap-2">
          {metrics.map((metric) => (
            <div
              key={metric.id}
              className={`rounded-lg border p-3 ${dark ? 'border-[#343a31] bg-[#171a17]' : 'border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-900'}`}
            >
              <div
                className={`text-xs ${dark ? 'text-[#a6ac9c]' : 'text-gray-500 dark:text-gray-400'}`}
              >
                {metric.label}
              </div>
              <div
                className={`font-mono text-lg font-semibold ${dark ? 'text-[#e8ecdf]' : ''}`}
              >
                {metric.value || labels?.unavailable || '—'}
              </div>
            </div>
          ))}
        </div>
      )}
      <div
        className={`rounded-lg border p-3 ${dark ? 'border-[#3e4930] bg-[#1b1e1a]' : 'border-sky-200 bg-sky-50 dark:border-sky-900 dark:bg-sky-950/30'}`}
      >
        <div
          className={`flex items-center justify-between gap-3 text-sm ${dark ? 'text-[#e8ecdf]' : ''}`}
        >
          <span>{labels?.effectiveOffset ?? 'Décalage effectif'}</span>
          <span
            className={`font-mono font-semibold ${dark ? 'text-[#c8f05a]' : ''}`}
          >
            {(automaticOffset + offset).toFixed(1)} s
          </span>
        </div>
        <div
          className={`mt-1 text-xs ${dark ? 'text-[#a6ac9c]' : 'text-gray-600 dark:text-gray-300'}`}
        >
          {labels?.automaticOffset ??
            `Décalage automatique : ${automaticOffset.toFixed(1)} s`}
        </div>
      </div>
      <div className="grid grid-cols-4 gap-2">
        {[-1, -0.1, 0.1, 1].map((delta) => (
          <button
            key={delta}
            type="button"
            onClick={() => adjust(delta)}
            disabled={disabled}
            aria-label={labels?.adjustOffset?.(delta)}
            className={`min-h-10 rounded-lg border px-2 font-mono text-sm font-medium disabled:cursor-not-allowed ${dark ? 'border-[#343a31] bg-[#171a17] text-[#e8ecdf] hover:border-[#4b6331] hover:bg-[#20241e] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c8f05a]' : 'border-gray-300 bg-white hover:bg-gray-100 dark:border-gray-600 dark:bg-gray-900 dark:hover:bg-gray-800'}`}
          >
            {delta > 0 ? '+' : ''}
            {delta} s
          </button>
        ))}
      </div>
      {onAlign && (
        <>
          <fieldset className="space-y-2">
            <legend
              className={`text-xs font-medium ${dark ? 'text-[#a6ac9c]' : 'text-gray-500 dark:text-gray-400'}`}
            >
              {labels?.alignTarget ?? 'Aligner la télémétrie sur'}
            </legend>
            <div
              className={`grid grid-cols-2 overflow-hidden rounded-lg border ${dark ? 'border-[#343a31]' : 'border-gray-300 dark:border-gray-600'}`}
            >
              {(['start', 'end'] as const).map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => {
                    setTarget(value);
                    onTargetChange?.(value);
                  }}
                  disabled={
                    disabled || (value === 'end' && telemetryDuration <= 0)
                  }
                  aria-pressed={target === value}
                  className={`min-h-10 px-2 text-sm font-medium disabled:opacity-50 ${dark ? (target === value ? 'bg-[#252b1f] text-[#c8f05a]' : 'bg-[#171a17] text-[#a6ac9c] hover:bg-[#20241e]') : ''}`}
                >
                  {value === 'start'
                    ? (labels?.start ?? 'Début')
                    : (labels?.end ?? 'Fin')}
                </button>
              ))}
            </div>
          </fieldset>
          <button
            type="button"
            onClick={align}
            disabled={disabled || (target === 'end' && telemetryDuration <= 0)}
            className={`min-h-10 w-full rounded-lg border px-3 py-2 text-sm font-medium disabled:opacity-50 ${dark ? 'border-[#c8f05a] bg-[#c8f05a] text-[#18210e] hover:bg-[#d7ff70] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c8f05a]' : 'border-sky-300 bg-sky-50 text-sky-800 hover:bg-sky-100 dark:border-sky-800 dark:bg-sky-950/30 dark:text-sky-200'}`}
          >
            {target === 'start'
              ? (labels?.alignStart ?? 'Aligner le début')
              : (labels?.alignEnd ?? 'Aligner la fin')}
          </button>
        </>
      )}
    </section>
  );
}
