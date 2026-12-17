import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { TelemetryLayoutIcon } from './TelemetryLayoutIcon';
import { TelemetrySpeedometer } from './TelemetrySpeedometer';
import { formatTelemetryValue } from './telemetryMetrics';
import {
  DEFAULT_OVERLAY_CANVAS,
  type OverlayLayoutSize,
} from './layoutGeometry';
import type { FlightTelemetryLayoutItem } from './layout/types';

const EMPTY_GROUP_BACKGROUNDS: readonly OverlayLayoutGroupBackground[] = [];
const EMPTY_METRIC_VALUES: Readonly<Record<string, OverlayMetricValue>> = {};
const EMPTY_CYCLE_METRICS: readonly string[] = [];

export interface OverlayLayoutGroupBackground {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
  opacity?: number;
  borderRadius?: number;
}

export interface OverlayMetricValue {
  value: number | string | null | undefined;
  displayValue?: string;
  label?: string;
  unit?: string;
  maximum?: number;
  accelerationX?: number | null;
  accelerationY?: number | null;
  accelerationZ?: number | null;
  accessibleLabel?: string;
}

export interface OverlayLayoutReaderProps {
  layout: readonly FlightTelemetryLayoutItem[];
  metricValues?: Readonly<Record<string, OverlayMetricValue>>;
  cycleMetrics?: readonly string[];
  changeMetricLabel?: string;
  canvas?: OverlayLayoutSize;
  backgroundImage?: string;
  groupBackgrounds?: readonly OverlayLayoutGroupBackground[];
  className?: string;
  style?: CSSProperties;
  editable?: boolean;
  selectedItemId?: string;
  onItemSelect?: (itemId: string) => void;
  renderItemControls?: (item: FlightTelemetryLayoutItem) => ReactNode;
}

function itemBackground(slot: FlightTelemetryLayoutItem) {
  if (slot.transparent !== false) return undefined;
  if (!slot.backgroundColor) return 'rgba(2, 6, 23, 0.78)';
  const opacity = Math.round(
    Math.max(0, Math.min(1, slot.backgroundOpacity ?? 0.85)) * 255
  );
  return `${slot.backgroundColor}${opacity.toString(16).padStart(2, '0')}`;
}

export function OverlayLayoutReader({
  layout,
  metricValues = EMPTY_METRIC_VALUES,
  cycleMetrics = EMPTY_CYCLE_METRICS,
  changeMetricLabel = 'Change metric',
  canvas = DEFAULT_OVERLAY_CANVAS,
  backgroundImage,
  groupBackgrounds = EMPTY_GROUP_BACKGROUNDS,
  className = 'pointer-events-none absolute inset-0',
  style,
  editable = false,
  selectedItemId,
  onItemSelect,
  renderItemControls,
}: OverlayLayoutReaderProps) {
  const [selectedMetrics, setSelectedMetrics] = useState<
    Record<string, string>
  >(() =>
    Object.fromEntries(
      layout
        .filter((item) => item.type === 'widget')
        .map((item) => [item.id, item.metric])
    )
  );
  const longPressTimer = useRef<number | null>(null);
  const longPressTriggered = useRef(false);
  useEffect(() => {
    setSelectedMetrics(
      Object.fromEntries(
        layout
          .filter((item) => item.type === 'widget')
          .map((item) => [item.id, item.metric])
      )
    );
  }, [layout]);

  useEffect(
    () => () => {
      if (longPressTimer.current !== null)
        window.clearTimeout(longPressTimer.current);
    },
    []
  );

  const clearLongPressTimer = () => {
    if (longPressTimer.current !== null) {
      window.clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }
  };

  const cycleMetric = (
    item: Extract<FlightTelemetryLayoutItem, { type: 'widget' }>
  ) => {
    if (!cycleMetrics.length) return;
    const currentMetric = selectedMetrics[item.id] ?? item.metric;
    const currentIndex = cycleMetrics.indexOf(currentMetric);
    const nextMetric =
      cycleMetrics[
        (currentIndex + 1 + cycleMetrics.length) % cycleMetrics.length
      ];
    setSelectedMetrics((current) => ({ ...current, [item.id]: nextMetric }));
  };

  return (
    <div
      className={className}
      style={{
        containerType: 'inline-size',
        backgroundImage: backgroundImage
          ? `url(${JSON.stringify(backgroundImage)})`
          : undefined,
        backgroundSize: backgroundImage ? 'cover' : undefined,
        backgroundPosition: backgroundImage ? 'center' : undefined,
        ...style,
      }}
    >
      {groupBackgrounds.map((group) => (
        <div
          key={`group-background-${group.id}`}
          aria-hidden="true"
          className="pointer-events-none absolute"
          style={{
            left: `${(group.x / canvas.width) * 100}%`,
            top: `${(group.y / canvas.height) * 100}%`,
            width: `${(group.width / canvas.width) * 100}%`,
            height: `${(group.height / canvas.height) * 100}%`,
            borderRadius: `${((group.borderRadius ?? 12) / canvas.width) * 100}cqw`,
            backgroundColor: group.color,
            opacity: group.opacity ?? 0.25,
          }}
        />
      ))}
      {layout
        .filter((item) => item.visible !== false)
        .map((item) => {
          const boxStyle: CSSProperties = {
            left: `${(item.x / canvas.width) * 100}%`,
            top: `${(item.y / canvas.height) * 100}%`,
            width: `${((item.width ?? 0) / canvas.width) * 100}%`,
            height: `${((item.height ?? 0) / canvas.height) * 100}%`,
          };
          const backgroundColor = itemBackground(item);
          const commonCardStyle: CSSProperties = {
            width: '100%',
            height: '100%',
            color: item.color ?? '#fff',
            backgroundColor,
            border: item.border ? '1px solid rgba(255,255,255,.25)' : undefined,
            borderRadius: '0.55em',
            boxSizing: 'border-box',
            fontSize: `${((item.fontSize ?? 32) / canvas.width) * 100}cqw`,
          };

          let content: ReactNode = null;
          if (item.type === 'icon') {
            const icon = (
              <TelemetryLayoutIcon name={item.icon} className="h-full w-full" />
            );
            content = editable ? (
              <button
                type="button"
                tabIndex={0}
                aria-label={item.name ?? item.icon}
                className="flex h-full w-full items-center justify-center p-[12%]"
                style={commonCardStyle}
                onClick={() => onItemSelect?.(item.id)}
              >
                {icon}
              </button>
            ) : (
              <figure
                className="m-0 flex h-full w-full items-center justify-center p-[12%]"
                style={commonCardStyle}
              >
                {icon}
                <figcaption className="sr-only">
                  {item.name ?? item.icon}
                </figcaption>
              </figure>
            );
          } else if (item.type === 'text') {
            const text = (
              <span className="block w-full truncate">{item.content}</span>
            );
            content = editable ? (
              <button
                type="button"
                tabIndex={0}
                aria-label={item.content}
                className="flex h-full w-full items-center overflow-hidden px-[8%] py-[4%] font-semibold"
                style={{
                  ...commonCardStyle,
                  textAlign: item.textAlign ?? 'left',
                }}
                onClick={() => onItemSelect?.(item.id)}
              >
                {text}
              </button>
            ) : (
              <div
                className="flex h-full w-full items-center overflow-hidden px-[8%] py-[4%] font-semibold"
                style={{
                  ...commonCardStyle,
                  textAlign: item.textAlign ?? 'left',
                }}
              >
                {text}
              </div>
            );
          } else if (item.type === 'pip') {
            const pipPlaceholder = item.source ?? 'Vidéo intégrée';
            content = editable ? (
              <button
                type="button"
                tabIndex={0}
                aria-label={pipPlaceholder}
                className="flex h-full w-full items-center justify-center overflow-hidden rounded-lg border border-current px-[6%] text-center"
                style={{
                  ...commonCardStyle,
                  backgroundColor: backgroundColor ?? 'rgba(2, 6, 23, 0.78)',
                }}
                onClick={() => onItemSelect?.(item.id)}
              >
                {pipPlaceholder}
              </button>
            ) : (
              <div
                className="flex h-full w-full items-center justify-center overflow-hidden rounded-lg border border-current px-[6%] text-center"
                style={{
                  ...commonCardStyle,
                  backgroundColor: backgroundColor ?? 'rgba(2, 6, 23, 0.78)',
                }}
              >
                {pipPlaceholder}
              </div>
            );
          } else if (item.type === 'widget') {
            const metric = selectedMetrics[item.id] ?? item.metric;
            const metricValue = metricValues[metric];
            const isValueVariant = !item.variant || item.variant === 'value';
            const clickAction = item.clickAction ?? 'cycle_metric';
            const longPressAction = item.longPressAction ?? 'none';
            const formattedValue =
              metricValue?.displayValue ??
              formatTelemetryValue(metricValue?.value, '—', metric === 'speed');
            const isInteractive =
              !editable &&
              item.variant !== 'force_rose' &&
              (clickAction === 'cycle_metric' ||
                longPressAction === 'cycle_metric');
            content = (
              <button
                type="button"
                tabIndex={isInteractive || editable ? 0 : -1}
                aria-label={
                  metricValue?.accessibleLabel ??
                  `${metricValue?.label ?? metric} ${item.valuePrefix ?? ''}${formattedValue}${item.showUnit === false || !metricValue?.unit ? '' : ` ${metricValue.unit}`}${isInteractive ? `. ${changeMetricLabel}` : ''}`
                }
                className={`flex h-full w-full min-h-0 min-w-0 flex-col overflow-hidden rounded-lg border px-[4%] py-[3%] text-left text-white ${isInteractive ? 'pointer-events-auto' : ''} ${backgroundColor ? 'shadow-lg backdrop-blur-sm' : 'bg-transparent'} ${isInteractive ? 'cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400' : 'cursor-default'} ${item.border ? 'border-white/25' : 'border-transparent'}`}
                style={{
                  ...commonCardStyle,
                  textAlign: item.valueAlign ?? 'left',
                  fontSize: `${((item.fontSize ?? 32) / canvas.width) * 100}cqw`,
                }}
                onPointerDown={() => {
                  longPressTriggered.current = false;
                  clearLongPressTimer();
                  if (!editable && longPressAction === 'cycle_metric') {
                    longPressTimer.current = window.setTimeout(() => {
                      longPressTriggered.current = true;
                      cycleMetric(item);
                    }, 550);
                  }
                }}
                onPointerLeave={clearLongPressTimer}
                onPointerUp={clearLongPressTimer}
                onPointerCancel={clearLongPressTimer}
                onClick={() => {
                  clearLongPressTimer();
                  if (editable) {
                    onItemSelect?.(item.id);
                    return;
                  }
                  if (longPressTriggered.current) {
                    longPressTriggered.current = false;
                    return;
                  }
                  if (clickAction === 'cycle_metric') cycleMetric(item);
                }}
              >
                {item.showLabel === true ||
                (isValueVariant && item.showLabel !== false) ? (
                  <span
                    className="block truncate font-semibold uppercase tracking-wide text-slate-300"
                    style={{ fontSize: '0.35em' }}
                  >
                    {metricValue?.label ?? item.name ?? metric}
                  </span>
                ) : null}
                {item.variant && item.variant !== 'value' ? (
                  <div className="min-h-0 w-full flex-1">
                    <TelemetrySpeedometer
                      metric={metric}
                      value={metricValue?.value}
                      unit={
                        item.showUnit === false ? '' : (metricValue?.unit ?? '')
                      }
                      showUnit={item.showUnit !== false}
                      valuePrefix={item.valuePrefix}
                      variant={item.variant}
                      maximum={metricValue?.maximum}
                      accelerationX={metricValue?.accelerationX}
                      accelerationY={metricValue?.accelerationY}
                      accelerationZ={metricValue?.accelerationZ}
                    />
                  </div>
                ) : null}
                {isValueVariant ? (
                  <span
                    className="mt-0.5 block truncate font-mono font-bold leading-none"
                    style={{ fontSize: '1em' }}
                  >
                    {item.valuePrefix ?? ''}
                    {formattedValue}
                    {item.showUnit !== false && metricValue?.unit ? (
                      <span
                        className="ml-1 font-normal text-slate-300"
                        style={{ fontSize: '0.45em' }}
                      >
                        {metricValue.unit}
                      </span>
                    ) : null}
                  </span>
                ) : null}
              </button>
            );
          }

          let outline: string | undefined;
          if (editable) {
            outline =
              selectedItemId === item.id
                ? '2px solid #38bdf8'
                : '1px dashed #d8ff69a8';
          }

          return (
            <div
              key={item.id}
              className={`absolute ${editable ? 'pointer-events-auto' : 'pointer-events-none'}`}
              style={{
                ...boxStyle,
                outline,
              }}
            >
              {content}
              {editable ? renderItemControls?.(item) : null}
            </div>
          );
        })}
    </div>
  );
}
