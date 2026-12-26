import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@dashboard-parapente/design-system/core/button';
import { Card } from '@dashboard-parapente/design-system/core/card';
import { tv } from 'tailwind-variants';
import { manualOffsetForTimelinePointAtSourceTime } from '../telemetrySync';

const calibrationPanel = tv({
  slots: {
    root: 'space-y-3',
    metricGrid: 'grid grid-cols-2 gap-2',
    metricLabel: 'text-xs text-fg-subtle',
    metricValue: 'font-mono text-lg font-semibold text-fg',
    effectiveCard: 'border-accent/30 bg-accent-soft',
    effectiveRow: 'flex items-center justify-between gap-3 text-sm text-fg',
    effectiveValue: 'font-mono font-semibold text-accent',
    automaticOffset: 'mt-1 text-xs text-fg-muted',
    adjustGrid: 'grid grid-cols-4 gap-2',
    adjustButton: 'w-full px-2 font-mono text-sm',
    alignFieldset: 'space-y-2',
    alignLegend: 'text-xs font-medium text-fg-muted',
    targetGroup: 'grid grid-cols-2 gap-2',
    targetButton: 'px-2 text-sm',
    alignButton: 'w-full',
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
  const { t } = useTranslation();
  const [target, setTarget] = useState<'start' | 'end'>('start');
  const effectiveOffsetLabelId = useId();
  const styles = calibrationPanel();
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
      className={`${styles.root()} ${className ?? ''}`}
      aria-label={
        labels?.sectionLabel ??
        t('telemetrySync.calibrationSection', 'Calage télémétrie')
      }
      data-activity-theme={variant === 'dark' ? 'karting' : 'parapente'}
    >
      {metrics.length > 0 && (
        <div className={styles.metricGrid()}>
          {metrics.map((metric) => (
            <Card key={metric.id} padding="sm" className="min-w-0">
              <div className={styles.metricLabel()}>{metric.label}</div>
              <div className={styles.metricValue()}>
                {metric.value ||
                  labels?.unavailable ||
                  t('telemetrySync.unavailable', 'Indisponible')}
              </div>
            </Card>
          ))}
        </div>
      )}
      <Card padding="sm" className={styles.effectiveCard()}>
        <div className={styles.effectiveRow()}>
          <span id={effectiveOffsetLabelId}>
            {labels?.effectiveOffset ??
              t('telemetrySync.effectiveOffset', 'Décalage effectif')}
          </span>
          <output
            aria-labelledby={effectiveOffsetLabelId}
            className={styles.effectiveValue()}
          >
            {(automaticOffset + offset).toFixed(1)} s
          </output>
        </div>
        <div className={styles.automaticOffset()}>
          {labels?.automaticOffset ??
            t(
              'telemetrySync.automaticOffset',
              'Décalage automatique : {{offset}} s',
              {
                offset: automaticOffset.toFixed(1),
              }
            )}
        </div>
      </Card>
      <div className={styles.adjustGrid()}>
        {[-1, -0.1, 0.1, 1].map((delta) => (
          <Button
            key={delta}
            type="button"
            onPress={() => adjust(delta)}
            aria-label={
              labels?.adjustOffset?.(delta) ??
              t(
                'telemetrySync.adjustOffset',
                'Ajuster le décalage de {{delta}} s',
                {
                  delta,
                }
              )
            }
            isDisabled={disabled}
            variant="outline"
            size="sm"
            className={styles.adjustButton()}
          >
            {delta > 0 ? '+' : ''}
            {delta} s
          </Button>
        ))}
      </div>
      {onAlign && (
        <>
          <fieldset className={styles.alignFieldset()}>
            <legend className={styles.alignLegend()}>
              {labels?.alignTarget ??
                t('telemetrySync.alignTarget', 'Aligner la télémétrie sur')}
            </legend>
            <div className={styles.targetGroup()}>
              {(['start', 'end'] as const).map((value) => (
                <Button
                  key={value}
                  type="button"
                  onPress={() => {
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
                  className={styles.targetButton()}
                >
                  {value === 'start'
                    ? (labels?.start ?? t('telemetrySync.start', 'Début'))
                    : (labels?.end ?? t('telemetrySync.end', 'Fin'))}
                </Button>
              ))}
            </div>
          </fieldset>
          <Button
            type="button"
            onPress={align}
            isDisabled={
              disabled || (target === 'end' && telemetryDuration <= 0)
            }
            variant="primary"
            size="sm"
            fullWidth
            className={styles.alignButton()}
          >
            {target === 'start'
              ? (labels?.alignStart ??
                t('telemetrySync.alignStart', 'Aligner le début'))
              : (labels?.alignEnd ??
                t('telemetrySync.alignEnd', 'Aligner la fin'))}
          </Button>
        </>
      )}
    </section>
  );
}
