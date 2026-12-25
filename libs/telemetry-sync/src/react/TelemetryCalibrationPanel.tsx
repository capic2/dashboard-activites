import { useState } from 'react';
import { tv } from 'tailwind-variants';
import { manualOffsetForTimelinePointAtSourceTime } from '../telemetrySync';

const calibrationPanel = tv({
  slots: {
    root: 'space-y-3',
    metricGrid: 'grid grid-cols-2 gap-2',
    metricCard: 'rounded-lg border p-3',
    metricLabel: 'text-xs',
    metricValue: 'font-mono text-lg font-semibold',
    effectiveCard: 'rounded-lg border p-3',
    effectiveRow: 'flex items-center justify-between gap-3 text-sm',
    effectiveValue: 'font-mono font-semibold',
    automaticOffset: 'mt-1 text-xs',
    adjustGrid: 'grid grid-cols-4 gap-2',
    adjustButton:
      'min-h-10 rounded-lg border px-2 font-mono text-sm font-medium disabled:cursor-not-allowed',
    alignFieldset: 'space-y-2',
    alignLegend: 'text-xs font-medium',
    targetGroup: 'grid grid-cols-2 overflow-hidden rounded-lg border',
    targetButton: 'min-h-10 px-2 text-sm font-medium disabled:opacity-50',
    alignButton:
      'min-h-10 w-full rounded-lg border px-3 py-2 text-sm font-medium disabled:opacity-50',
  },
  variants: {
    variant: {
      default: {
        metricCard:
          'border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-900',
        metricLabel: 'text-gray-500 dark:text-gray-400',
        effectiveCard:
          'border-sky-200 bg-sky-50 dark:border-sky-900 dark:bg-sky-950/30',
        automaticOffset: 'text-gray-600 dark:text-gray-300',
        adjustButton:
          'border-gray-300 bg-white hover:bg-gray-100 dark:border-gray-600 dark:bg-gray-900 dark:hover:bg-gray-800',
        alignLegend: 'text-gray-500 dark:text-gray-400',
        targetGroup: 'border-gray-300 dark:border-gray-600',
        alignButton:
          'border-sky-300 bg-sky-50 text-sky-800 hover:bg-sky-100 dark:border-sky-800 dark:bg-sky-950/30 dark:text-sky-200',
      },
      dark: {
        metricCard: 'border-[#343a31] bg-[#171a17]',
        metricLabel: 'text-[#a6ac9c]',
        metricValue: 'text-[#e8ecdf]',
        effectiveCard: 'border-[#3e4930] bg-[#1b1e1a]',
        effectiveRow: 'text-[#e8ecdf]',
        effectiveValue: 'text-[#c8f05a]',
        automaticOffset: 'text-[#a6ac9c]',
        adjustButton:
          'border-[#343a31] bg-[#171a17] text-[#e8ecdf] hover:border-[#4b6331] hover:bg-[#20241e] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c8f05a]',
        alignLegend: 'text-[#a6ac9c]',
        targetGroup: 'border-[#343a31]',
        alignButton:
          'border-[#c8f05a] bg-[#c8f05a] text-[#18210e] hover:bg-[#d7ff70] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c8f05a]',
      },
    },
    selected: {
      true: '',
      false: '',
    },
  },
  compoundVariants: [
    {
      variant: 'dark',
      selected: true,
      class: { targetButton: 'bg-[#252b1f] text-[#c8f05a]' },
    },
    {
      variant: 'dark',
      selected: false,
      class: { targetButton: 'bg-[#171a17] text-[#a6ac9c] hover:bg-[#20241e]' },
    },
  ],
  defaultVariants: {
    variant: 'default',
    selected: false,
  },
});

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
  const [target, setTarget] = useState<'start' | 'end'>('start');
  const styles = calibrationPanel({ variant });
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
      className={`${styles.root()} ${className ?? ''}`}
      aria-label={labels?.sectionLabel ?? 'Calage télémétrie'}
    >
      {metrics.length > 0 && (
        <div className={styles.metricGrid()}>
          {metrics.map((metric) => (
            <div key={metric.id} className={styles.metricCard()}>
              <div className={styles.metricLabel()}>{metric.label}</div>
              <div className={styles.metricValue()}>
                {metric.value || labels?.unavailable || '—'}
              </div>
            </div>
          ))}
        </div>
      )}
      <div className={styles.effectiveCard()}>
        <div className={styles.effectiveRow()}>
          <span>{labels?.effectiveOffset ?? 'Décalage effectif'}</span>
          <span className={styles.effectiveValue()}>
            {(automaticOffset + offset).toFixed(1)} s
          </span>
        </div>
        <div className={styles.automaticOffset()}>
          {labels?.automaticOffset ??
            `Décalage automatique : ${automaticOffset.toFixed(1)} s`}
        </div>
      </div>
      <div className={styles.adjustGrid()}>
        {[-1, -0.1, 0.1, 1].map((delta) => (
          <button
            key={delta}
            type="button"
            onClick={() => adjust(delta)}
            disabled={disabled}
            aria-label={labels?.adjustOffset?.(delta)}
            className={styles.adjustButton()}
          >
            {delta > 0 ? '+' : ''}
            {delta} s
          </button>
        ))}
      </div>
      {onAlign && (
        <>
          <fieldset className={styles.alignFieldset()}>
            <legend className={styles.alignLegend()}>
              {labels?.alignTarget ?? 'Aligner la télémétrie sur'}
            </legend>
            <div className={styles.targetGroup()}>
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
                  className={styles.targetButton({
                    selected: target === value,
                  })}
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
            className={styles.alignButton()}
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
