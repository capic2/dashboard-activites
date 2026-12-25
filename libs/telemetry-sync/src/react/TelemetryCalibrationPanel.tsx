import { useState } from 'react';
import { Button } from '@dashboard-parapente/design-system/core/button';
import { Card } from '@dashboard-parapente/design-system/core/card';
import { manualOffsetForTimelinePointAtSourceTime } from '../telemetrySync';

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
  const adjust = (delta: number) => {
    if (disabled) return;
    onOffsetChange(Number((offset + delta).toFixed(1)));
  };
  const align = () => {
    if (disabled || (target === 'end' && telemetryDuration <= 0)) return;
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
      data-activity-theme={dark ? 'karting' : 'parapente'}
    >
      {metrics.length > 0 && (
        <div className="grid grid-cols-2 gap-2">
          {metrics.map((metric) => (
            <Card key={metric.id} padding="sm" className="min-w-0">
              <div className="text-xs text-fg-subtle">{metric.label}</div>
              <div className="font-mono text-lg font-semibold text-fg">
                {metric.value || labels?.unavailable || '—'}
              </div>
            </Card>
          ))}
        </div>
      )}
      <Card padding="sm" className="border-accent/30 bg-accent-soft">
        <div className="flex items-center justify-between gap-3 text-sm text-fg">
          <span>{labels?.effectiveOffset ?? 'Décalage effectif'}</span>
          <span className="font-mono font-semibold text-accent">
            {(automaticOffset + offset).toFixed(1)} s
          </span>
        </div>
        <div className="mt-1 text-xs text-fg-muted">
          {labels?.automaticOffset ??
            `Décalage automatique : ${automaticOffset.toFixed(1)} s`}
        </div>
      </Card>
      <div className="grid grid-cols-4 gap-2">
        {[-1, -0.1, 0.1, 1].map((delta) => (
          <Button
            key={delta}
            type="button"
            onClick={() => adjust(delta)}
            aria-label={labels?.adjustOffset?.(delta)}
            isDisabled={disabled}
            variant="outline"
            size="sm"
            className="w-full px-2 font-mono text-sm"
          >
            {delta > 0 ? '+' : ''}
            {delta} s
          </Button>
        ))}
      </div>
      {onAlign && (
        <>
          <fieldset className="space-y-2">
            <legend className="text-xs font-medium text-fg-muted">
              {labels?.alignTarget ?? 'Aligner la télémétrie sur'}
            </legend>
            <div className="grid grid-cols-2 gap-2">
              {(['start', 'end'] as const).map((value) => (
                <Button
                  key={value}
                  type="button"
                  onClick={() => {
                    if (
                      disabled ||
                      (value === 'end' && telemetryDuration <= 0)
                    ) {
                      return;
                    }
                    setTarget(value);
                    onTargetChange?.(value);
                  }}
                  isDisabled={
                    disabled || (value === 'end' && telemetryDuration <= 0)
                  }
                  aria-pressed={target === value}
                  variant={target === value ? 'primary' : 'outline'}
                  size="sm"
                  fullWidth
                  className="px-2 text-sm"
                >
                  {value === 'start'
                    ? (labels?.start ?? 'Début')
                    : (labels?.end ?? 'Fin')}
                </Button>
              ))}
            </div>
          </fieldset>
          <Button
            type="button"
            onClick={align}
            isDisabled={
              disabled || (target === 'end' && telemetryDuration <= 0)
            }
            variant="primary"
            size="sm"
            fullWidth
          >
            {target === 'start'
              ? (labels?.alignStart ?? 'Aligner le début')
              : (labels?.alignEnd ?? 'Aligner la fin')}
          </Button>
        </>
      )}
    </section>
  );
}
