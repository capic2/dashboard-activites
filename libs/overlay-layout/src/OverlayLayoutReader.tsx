import {
  Fragment,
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
  resolveOverlayLayoutGeometry,
  type OverlayLayoutElement,
  type OverlayLayoutSize,
} from './layoutGeometry';
import type {
  FlightTelemetryLayoutItem,
  FlightTelemetryPipLayout,
  TelemetryPipActionDefinition,
  TelemetryPipAction,
} from './layout/types';

const EMPTY_GROUP_BACKGROUNDS: readonly OverlayLayoutGroupBackground[] = [];
const EMPTY_METRIC_VALUES: Readonly<Record<string, OverlayMetricValue>> = {};
const EMPTY_CYCLE_METRICS: readonly string[] = [];
const NO_PIP_ACTIONS: readonly TelemetryPipActionDefinition[] = [];

export interface OverlayPipActionContext {
  promotedPipId: string | null;
  setPromotedPipId: (id: string | null) => void;
}

export function getPromotedMainMediaStyle(
  item: OverlayLayoutElement,
  canvas: OverlayLayoutSize = DEFAULT_OVERLAY_CANVAS
): CSSProperties {
  const bounds = resolveOverlayLayoutGeometry(item, canvas);
  return {
    position: 'absolute',
    left: `${(bounds.x / canvas.width) * 100}%`,
    top: `${(bounds.y / canvas.height) * 100}%`,
    width: `${(bounds.width / canvas.width) * 100}%`,
    height: `${(bounds.height / canvas.height) * 100}%`,
    right: 'auto',
    bottom: 'auto',
    zIndex: 20,
  };
}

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
  renderPipContent?: (item: FlightTelemetryPipLayout) => ReactNode;
  getPipLabel?: (item: FlightTelemetryPipLayout) => string;
  pipActions?: readonly TelemetryPipActionDefinition[];
  pipActionHandlers?: Partial<
    Record<
      TelemetryPipAction,
      (item: FlightTelemetryPipLayout, context: OverlayPipActionContext) => void
    >
  >;
  onPromotedPipChange?: (item: FlightTelemetryPipLayout | null) => void;
}

function itemBackground(slot: FlightTelemetryLayoutItem) {
  if (slot.transparent !== false) return undefined;
  if (!slot.backgroundColor) return 'rgba(2, 6, 23, 0.78)';
  const opacity = Math.round(
    Math.max(0, Math.min(1, slot.backgroundOpacity ?? 0.85)) * 255
  );
  return `${slot.backgroundColor}${opacity.toString(16).padStart(2, '0')}`;
}

function accessibleLabelIncludesValue(
  label: string,
  value: number | string | null | undefined,
  displayValue: string,
  unit?: string
) {
  const numericCandidates = (token: string): number[] => {
    const compact = token.replace(/−/g, '-').replace(/[\s\u00a0\u202f'’]/g, '');
    const hasComma = compact.includes(',');
    const hasPeriod = compact.includes('.');
    if (hasComma && hasPeriod) {
      const decimalSeparator =
        compact.lastIndexOf(',') > compact.lastIndexOf('.') ? ',' : '.';
      const groupingSeparator = decimalSeparator === ',' ? /\./g : /,/g;
      return [
        Number(
          compact.replace(groupingSeparator, '').replace(decimalSeparator, '.')
        ),
      ];
    }
    return [
      Number(compact.replace(',', '.')),
      /^[+-]?\d{1,3}(?:[.,]\d{3})+$/.test(compact)
        ? Number(compact.replace(/[.,]/g, ''))
        : Number.NaN,
    ];
  };
  const numericValues =
    typeof value === 'number'
      ? [value]
      : typeof value === 'string'
        ? numericCandidates(value)
        : [];
  const finiteValues = numericValues.filter(Number.isFinite);
  const displayValues = numericCandidates(displayValue).filter(Number.isFinite);
  const decimalPlaces = displayValue.match(/[.,](\d+)$/)?.[1]?.length ?? 0;
  const compactDisplayValue = displayValue
    .replace(/−/g, '-')
    .replace(/[\s\u00a0\u202f'’]/g, '');
  const isGroupedInteger = /^[+-]?\d{1,3}(?:[.,]\d{3})+$/.test(
    compactDisplayValue
  );
  const displayToleranceFor = (displayNumber: number) =>
    isGroupedInteger &&
    Number(compactDisplayValue.replace(/[.,]/g, '')) === displayNumber
      ? 0.5
      : 0.5 * 10 ** -decimalPlaces;
  const isWithinTolerance = (left: number, right: number, tolerance: number) =>
    Math.abs(left - right) <=
    tolerance +
      Number.EPSILON * Math.max(1, Math.abs(left), Math.abs(right)) * 2;
  const rawValueMatchesDisplay = displayValues.some((displayNumber) =>
    finiteValues.some((numericValue) =>
      isWithinTolerance(
        displayNumber,
        numericValue,
        displayToleranceFor(displayNumber)
      )
    )
  );
  const matchingDisplayValues = rawValueMatchesDisplay
    ? displayValues.filter((displayNumber) =>
        finiteValues.some((numericValue) =>
          isWithinTolerance(
            displayNumber,
            numericValue,
            displayToleranceFor(displayNumber)
          )
        )
      )
    : displayValues;
  if (displayValue && displayValues.length === 0) {
    const escapedDisplayValue = displayValue.replace(
      /[.*+?^${}()|[\]\\]/g,
      '\\$&'
    );
    if (
      new RegExp(
        `(?<![\\p{L}\\p{N}_])${escapedDisplayValue}(?![\\p{L}\\p{N}_])`,
        'u'
      ).test(label)
    )
      return true;
  }
  if (!finiteValues.length && !displayValues.length) {
    if (value == null) return label.includes('—');
    return false;
  }
  const escapedUnit = unit?.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const numericLabel = escapedUnit
    ? label.replace(
        new RegExp(`(?<=\\d)${escapedUnit}(?![\\p{L}\\p{N}_])`, 'giu'),
        ' '
      )
    : label;
  const numberTokens =
    numericLabel
      .replace(/−/g, '-')
      .match(
        /(?<![\p{L}\p{N}_])[-+]?(?:\d+(?:(?:[.,]\d{3})+(?:[.,]\d+)?|(?:[ \u00a0\u202f'’]\d{3})+(?:[.,]\d+)?|(?:[.,]\d+)?)|[.,]\d+)(?![\p{L}\p{N}_])/gu
      ) ?? [];
  return numberTokens.some((token) =>
    numericCandidates(token).some(
      (candidate) =>
        Number.isFinite(candidate) &&
        matchingDisplayValues.some((displayValueNumber) =>
          isWithinTolerance(
            candidate,
            displayValueNumber,
            displayToleranceFor(displayValueNumber)
          )
        )
    )
  );
}

function accessibleLabelIncludesUnit(label: string, unit: string) {
  const escapedUnit = unit.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?<!\\p{L})${escapedUnit}(?!\\p{L})`, 'iu').test(label);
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
  renderPipContent,
  getPipLabel,
  pipActions = NO_PIP_ACTIONS,
  pipActionHandlers,
  onPromotedPipChange,
}: OverlayLayoutReaderProps) {
  const [promotedPipId, setPromotedPipId] = useState<string | null>(null);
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
  const longPressTriggered = useRef<string | null>(null);
  const activeLongPress = useRef<{
    pointerId: number;
    itemId: string;
    metric: string;
  } | null>(null);
  const editableRef = useRef(editable);
  const layoutRef = useRef(layout);
  const cycleMetricsRef = useRef(cycleMetrics);
  const metricValuesRef = useRef(metricValues);
  editableRef.current = editable;
  layoutRef.current = layout;
  cycleMetricsRef.current = cycleMetrics;
  metricValuesRef.current = metricValues;
  const pipActionForItem = (item: FlightTelemetryPipLayout) =>
    editable
      ? undefined
      : pipActions.find(
          (definition) =>
            definition.action === item.action &&
            (definition.canActivate?.(item) ?? true)
        );
  const promotedPip = editable
    ? undefined
    : layout.find(
        (item): item is FlightTelemetryPipLayout =>
          item.type === 'pip' && item.id === promotedPipId && item.visible
      );
  useEffect(() => {
    if (
      promotedPipId &&
      (editable ||
        !promotedPip ||
        !pipActions.some(
          (action) =>
            action.action === promotedPip.action &&
            (action.canActivate?.(promotedPip) ?? true)
        ))
    )
      setPromotedPipId(null);
  }, [editable, pipActions, promotedPipId, promotedPip]);
  useEffect(() => {
    onPromotedPipChange?.(promotedPip ?? null);
  }, [onPromotedPipChange, promotedPip]);
  const activatePip = (item: FlightTelemetryPipLayout) => {
    if (!pipActionForItem(item)) return;
    const handler = pipActionHandlers?.[item.action];
    if (handler) {
      handler(item, { promotedPipId, setPromotedPipId });
      return;
    }
    if (item.action === 'switch_video') {
      setPromotedPipId((current) => (current === item.id ? null : item.id));
    }
  };
  const configuredMetrics = useRef(
    Object.fromEntries(
      layout
        .filter((item) => item.type === 'widget')
        .map((item) => [item.id, item.metric])
    )
  );
  useEffect(() => {
    const nextConfiguredMetrics = Object.fromEntries(
      layout
        .filter((item) => item.type === 'widget')
        .map((item) => [item.id, item.metric])
    );
    const activeHold = activeLongPress.current;
    if (activeHold) {
      const currentItem = layout.find(
        (
          candidate
        ): candidate is Extract<
          FlightTelemetryLayoutItem,
          { type: 'widget' }
        > => candidate.type === 'widget' && candidate.id === activeHold.itemId
      );
      if (
        !currentItem ||
        currentItem.visible === false ||
        currentItem.metric !== activeHold.metric ||
        currentItem.longPressAction !== 'cycle_metric' ||
        currentItem.variant === 'force_rose'
      ) {
        if (longPressTimer.current !== null)
          window.clearTimeout(longPressTimer.current);
        longPressTimer.current = null;
        activeLongPress.current = null;
        longPressTriggered.current = null;
      }
    }
    const previousConfiguredMetrics = configuredMetrics.current;
    configuredMetrics.current = nextConfiguredMetrics;
    setSelectedMetrics((current) => {
      const next = Object.fromEntries(
        Object.entries(nextConfiguredMetrics).map(([id, metric]) => [
          id,
          previousConfiguredMetrics[id] === metric
            ? (current[id] ?? metric)
            : metric,
        ])
      );
      return next;
    });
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

  const clearLongPressHold = (pointerId: number) => {
    if (activeLongPress.current?.pointerId !== pointerId) return;
    clearLongPressTimer();
    activeLongPress.current = null;
  };

  useEffect(() => {
    if (!editable) return;
    clearLongPressTimer();
    activeLongPress.current = null;
    longPressTriggered.current = null;
  }, [editable]);

  const cycleMetric = (
    item: Extract<FlightTelemetryLayoutItem, { type: 'widget' }>
  ) => {
    setSelectedMetrics((current) => {
      const availableMetrics =
        cycleMetricsRef.current.length > 0
          ? cycleMetricsRef.current
          : Object.keys(metricValuesRef.current);
      if (!availableMetrics.length) return current;
      const currentMetric = current[item.id] ?? item.metric;
      const currentIndex = availableMetrics.indexOf(currentMetric);
      const nextMetric =
        availableMetrics[
          (currentIndex + 1 + availableMetrics.length) % availableMetrics.length
        ];
      return { ...current, [item.id]: nextMetric };
    });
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
          const geometry = resolveOverlayLayoutGeometry(item, canvas);
          const itemIsClamped = geometry.x !== item.x || geometry.y !== item.y;
          const boxStyle: CSSProperties = {
            // Match the historical reader: playback uses the position saved
            // in the layout instead of clamping neighboring widgets together.
            left: `${(item.x / canvas.width) * 100}%`,
            top: `${(item.y / canvas.height) * 100}%`,
            width: `${(geometry.width / canvas.width) * 100}%`,
            height: `${(geometry.height / canvas.height) * 100}%`,
          };
          const controlBoxStyle: CSSProperties = {
            left: `${(geometry.x / canvas.width) * 100}%`,
            top: `${(geometry.y / canvas.height) * 100}%`,
            width: `${(geometry.width / canvas.width) * 100}%`,
            height: `${(geometry.height / canvas.height) * 100}%`,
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
            const pipPlaceholder =
              getPipLabel?.(item) ?? item.source ?? 'Vidéo intégrée';
            const pipContent = renderPipContent?.(item);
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
                {pipContent ?? pipPlaceholder}
                {pipActionForItem(item) && (
                  <button
                    type="button"
                    className="absolute inset-0 z-10 cursor-pointer bg-transparent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sky-400"
                    aria-label={
                      promotedPipId === item.id
                        ? 'Restaurer la vidéo principale'
                        : `${pipActionForItem(item)?.label}: ${pipPlaceholder}`
                    }
                    onClick={() => activatePip(item)}
                  />
                )}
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
            const metricLabel = item.name ?? metricValue?.label ?? metric;
            const accessibleLabel = metricValue?.accessibleLabel;
            const accessibleValue = `${item.valuePrefix ?? ''}${formattedValue}${item.showUnit === false || !metricValue?.unit ? '' : ` ${metricValue.unit}`}`;
            const accessibleLabelHasValue =
              accessibleLabel &&
              accessibleLabelIncludesValue(
                accessibleLabel,
                metricValue?.value,
                formattedValue,
                metricValue?.unit
              );
            const accessibleLabelHasUnit =
              accessibleLabel &&
              (item.showUnit === false ||
                !metricValue?.unit ||
                accessibleLabelIncludesUnit(accessibleLabel, metricValue.unit));
            const missingAccessibleValue = [
              accessibleLabelHasValue
                ? ''
                : `${item.valuePrefix ?? ''}${formattedValue}`,
              accessibleLabelHasUnit || !metricValue?.unit
                ? ''
                : metricValue.unit,
            ]
              .filter(Boolean)
              .join(' ');
            const widgetAccessibleLabel = accessibleLabel
              ? [accessibleLabel, missingAccessibleValue]
                  .filter(Boolean)
                  .join(' ')
              : `${metricLabel} ${accessibleValue}`;
            const isInteractive =
              !editable &&
              item.variant !== 'force_rose' &&
              (clickAction === 'cycle_metric' ||
                longPressAction === 'cycle_metric');
            const widgetContents = (
              <>
                {item.showLabel === false ? null : (
                  <span
                    aria-hidden="true"
                    className="block w-full min-w-0 truncate font-semibold uppercase tracking-wide text-slate-300"
                    style={{ fontSize: '0.35em' }}
                  >
                    {metricLabel}
                  </span>
                )}
                {item.variant && item.variant !== 'value' ? (
                  <div aria-hidden="true" className="min-h-0 w-full flex-1">
                    <TelemetrySpeedometer
                      metric={metric}
                      value={metricValue?.value}
                      displayValue={metricValue?.displayValue}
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
                    aria-hidden="true"
                    className="mt-0.5 block w-full min-w-0 truncate font-mono font-bold leading-none"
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
              </>
            );
            const widgetClassName = `${isValueVariant ? 'block' : 'flex flex-col'} h-full w-full min-h-0 min-w-0 overflow-hidden rounded-lg border px-[4%] py-[3%] text-left text-white ${isInteractive ? 'pointer-events-auto cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400' : 'cursor-default'} ${backgroundColor ? 'shadow-lg backdrop-blur-sm' : 'bg-transparent'} ${item.border ? 'border-white/25' : 'border-transparent'}`;
            const widgetContentClassName = isValueVariant
              ? 'grid h-full w-full min-h-0 min-w-0 grid-cols-1 content-start auto-rows-max'
              : 'flex h-full w-full min-h-0 min-w-0 flex-col';
            const widgetStyle: CSSProperties = {
              ...commonCardStyle,
              textAlign: item.valueAlign ?? 'left',
              fontSize: `${((item.fontSize ?? 32) / canvas.width) * 100}cqw`,
            };
            content =
              isInteractive || editable ? (
                <div
                  className={`${widgetClassName} relative`}
                  style={widgetStyle}
                >
                  <div aria-hidden="true" className={widgetContentClassName}>
                    {widgetContents}
                  </div>
                  <button
                    type="button"
                    tabIndex={0}
                    aria-label={`${widgetAccessibleLabel}${isInteractive ? `. ${changeMetricLabel}` : ''}`}
                    className="absolute inset-0 z-10 cursor-pointer rounded-lg border-0 bg-transparent p-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
                    onPointerDown={(event) => {
                      if (
                        activeLongPress.current &&
                        activeLongPress.current.pointerId !== event.pointerId
                      )
                        return;
                      longPressTriggered.current = null;
                      clearLongPressTimer();
                      if (!editable && longPressAction === 'cycle_metric') {
                        activeLongPress.current = {
                          pointerId: event.pointerId,
                          itemId: item.id,
                          metric: item.metric,
                        };
                        longPressTimer.current = window.setTimeout(() => {
                          if (editableRef.current) return;
                          const activeHold = activeLongPress.current;
                          if (
                            !activeHold ||
                            activeHold.pointerId !== event.pointerId ||
                            activeHold.itemId !== item.id
                          )
                            return;
                          const currentItem = layoutRef.current.find(
                            (
                              candidate
                            ): candidate is Extract<
                              FlightTelemetryLayoutItem,
                              { type: 'widget' }
                            > =>
                              candidate.type === 'widget' &&
                              candidate.id === item.id
                          );
                          if (
                            !currentItem ||
                            currentItem.visible === false ||
                            currentItem.metric !== item.metric ||
                            currentItem.longPressAction !== 'cycle_metric' ||
                            currentItem.variant === 'force_rose'
                          )
                            return;
                          longPressTriggered.current = item.id;
                          cycleMetric(currentItem);
                        }, 550);
                      }
                    }}
                    onPointerLeave={(event) =>
                      clearLongPressHold(event.pointerId)
                    }
                    onPointerUp={(event) => clearLongPressHold(event.pointerId)}
                    onPointerCancel={(event) =>
                      clearLongPressHold(event.pointerId)
                    }
                    onClick={(event) => {
                      if (
                        event.detail > 0 &&
                        activeLongPress.current &&
                        activeLongPress.current.itemId !== item.id
                      )
                        return;
                      if (event.detail > 0) clearLongPressTimer();
                      if (editable) {
                        onItemSelect?.(item.id);
                        return;
                      }
                      if (
                        event.detail > 0 &&
                        longPressTriggered.current === item.id
                      ) {
                        longPressTriggered.current = null;
                        return;
                      }
                      if (clickAction === 'cycle_metric') cycleMetric(item);
                      else if (
                        event.detail === 0 &&
                        longPressAction === 'cycle_metric'
                      )
                        cycleMetric(item);
                    }}
                  />
                </div>
              ) : (
                <figure
                  className={`m-0 ${widgetClassName}`}
                  style={widgetStyle}
                >
                  <figcaption className="sr-only">
                    {widgetAccessibleLabel}
                  </figcaption>
                  <div aria-hidden="true" className={widgetContentClassName}>
                    {widgetContents}
                  </div>
                </figure>
              );
          }

          let outline: string | undefined;
          if (editable) {
            outline =
              selectedItemId === item.id
                ? '2px solid #38bdf8'
                : '1px dashed #d8ff69a8';
          }
          const clampedControls =
            editable && itemIsClamped ? renderItemControls?.(item) : null;

          return (
            <Fragment key={item.id}>
              <div
                className={`absolute ${editable || (item.type === 'pip' && pipActionForItem(item)) ? 'pointer-events-auto' : 'pointer-events-none'}`}
                style={{
                  ...boxStyle,
                  zIndex: promotedPipId
                    ? item.id === promotedPipId
                      ? 10
                      : 30
                    : undefined,
                  outline: itemIsClamped && editable ? undefined : outline,
                }}
              >
                {content}
                {editable && !itemIsClamped ? renderItemControls?.(item) : null}
              </div>
              {editable && itemIsClamped && (
                <div
                  className="pointer-events-none absolute"
                  style={{
                    ...controlBoxStyle,
                    zIndex:
                      selectedItemId === item.id
                        ? 100
                        : promotedPipId
                          ? item.id === promotedPipId
                            ? 10
                            : 30
                          : undefined,
                    outline,
                  }}
                >
                  <div className="contents [&_*]:pointer-events-auto">
                    {clampedControls}
                  </div>
                </div>
              )}
            </Fragment>
          );
        })}
      {editable &&
        layout.some((item) => {
          if (item.visible === false) return false;
          const geometry = resolveOverlayLayoutGeometry(item, canvas);
          return geometry.x !== item.x || geometry.y !== item.y;
        }) && (
          <div className="pointer-events-auto absolute left-2 top-2 z-[100] flex max-w-[40%] flex-col gap-1 rounded bg-slate-950/85 p-1 text-xs text-white">
            {layout
              .filter((item) => {
                if (item.visible === false) return false;
                const geometry = resolveOverlayLayoutGeometry(item, canvas);
                return geometry.x !== item.x || geometry.y !== item.y;
              })
              .map((item) => (
                <button
                  key={`off-canvas-${item.id}`}
                  type="button"
                  className="truncate rounded px-2 py-1 text-left hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
                  aria-label={item.name ?? item.id}
                  onClick={() => onItemSelect?.(item.id)}
                >
                  {item.name ?? item.id}
                </button>
              ))}
          </div>
        )}
    </div>
  );
}
