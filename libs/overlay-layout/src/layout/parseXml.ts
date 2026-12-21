import {
  DEFAULT_FLIGHT_TELEMETRY_LAYOUT,
  DEFAULT_TELEMETRY_PIP_VIDEO_SOURCE,
  TELEMETRY_PIP_VIDEO_SOURCES,
  TELEMETRY_CANVAS_HEIGHT,
  TELEMETRY_CANVAS_WIDTH,
} from './types';
import type {
  FlightTelemetryLayoutItem,
  TelemetryIconName,
  TelemetryInteractionAction,
  TelemetryLayout,
  TelemetryPipAction,
  TelemetryPipVideoSource,
  TelemetryWidgetVariant,
  TelemetryValueAlignment,
} from './types';

const ICONS: TelemetryIconName[] = [
  'mountain',
  'wind',
  'heart',
  'heartbeat',
  'compass',
  'map-pin',
  'flame',
  'gauge',
  'slope',
  'slope-triangle',
];
const INTERACTION_ACTIONS: TelemetryInteractionAction[] = [
  'none',
  'cycle_metric',
];
const PIP_ACTIONS: TelemetryPipAction[] = ['switch_video'];
const WIDGET_VARIANTS: TelemetryWidgetVariant[] = [
  'value',
  'gauge',
  'speedometer',
  'arc',
  'radial',
  'digital',
  'compass',
  'bar',
  'chart',
  'asi',
  'force_rose',
];
const VALUE_ALIGNMENTS: TelemetryValueAlignment[] = ['left', 'center', 'right'];

function numberAttribute(element: Element, name: string, fallback: number) {
  const rawValue = element.getAttribute(name);
  if (rawValue === null) return fallback;
  const value = Number(rawValue);
  return Number.isFinite(value) ? value : fallback;
}

function normalizedToCanvasPixels(
  value: number,
  canvasSize: number,
  fallbackPixels: number
) {
  const pixels = value * canvasSize;
  return Number.isFinite(pixels)
    ? Number(pixels.toFixed(4))
    : fallbackPixels;
}

export function parseTelemetryLayoutXml(xml: string): TelemetryLayout {
  const document = new DOMParser().parseFromString(xml, 'application/xml');
  if (
    document.querySelector('parsererror') ||
    document.documentElement.tagName !== 'telemetry-layout'
  ) {
    return withLayoutMetadata(
      DEFAULT_FLIGHT_TELEMETRY_LAYOUT.map((widget) => ({ ...widget }))
    );
  }
  const items = Array.from(
    document.documentElement.querySelectorAll(
      ':scope > widget, :scope > icon, :scope > text, :scope > pip'
    )
  );
  const groupNames = new Map<
    string,
    {
      name?: string;
      parentId?: string;
      backgroundColor?: string;
      backgroundOpacity?: number;
      borderRadius?: number;
    }
  >();
  for (const group of document.documentElement.querySelectorAll(
    ':scope > group'
  )) {
    const id = group.getAttribute('id');
    if (!id) continue;
    const rawBackgroundColor = group.getAttribute('background-color');
    groupNames.set(id, {
      name: group.getAttribute('name') ?? undefined,
      parentId: group.getAttribute('parent') ?? undefined,
      backgroundColor:
        rawBackgroundColor && /^#[\da-f]{6}$/iu.test(rawBackgroundColor)
          ? rawBackgroundColor
          : undefined,
      backgroundOpacity: group.hasAttribute('background-opacity')
        ? Math.max(
            0,
            Math.min(1, numberAttribute(group, 'background-opacity', 1))
          )
        : undefined,
      borderRadius: group.hasAttribute('border-radius')
        ? Math.max(
            0,
            Math.min(120, numberAttribute(group, 'border-radius', 12))
          )
        : undefined,
    });
  }
  if (items.length < 1)
    return withLayoutMetadata(
      [],
      document.documentElement.getAttribute('background-image') ?? undefined,
      document.documentElement.getAttribute('main-video-source') ?? undefined
    );
  const parsedIds = new Set<string>();
  const parsed = items.map((element, index) => {
    const fallback =
      DEFAULT_FLIGHT_TELEMETRY_LAYOUT[
        index % DEFAULT_FLIGHT_TELEMETRY_LAYOUT.length
      ];
    const type = element.tagName;
    const metric = element.getAttribute('metric') ?? '';
    const requestedId = element.getAttribute('id')?.trim() || `layout-item-${index + 1}`;
    let uniqueId = requestedId;
    let duplicateIndex = 2;
    while (parsedIds.has(uniqueId)) {
      uniqueId = `${requestedId}-${duplicateIndex}`;
      duplicateIndex += 1;
    }
    parsedIds.add(uniqueId);
    const common = {
      id: uniqueId,
      x: normalizedToCanvasPixels(
        numberAttribute(element, 'x', fallback.x / TELEMETRY_CANVAS_WIDTH),
        TELEMETRY_CANVAS_WIDTH,
        fallback.x
      ),
      y: normalizedToCanvasPixels(
        numberAttribute(element, 'y', fallback.y / TELEMETRY_CANVAS_HEIGHT),
        TELEMETRY_CANVAS_HEIGHT,
        fallback.y
      ),
      width: normalizedToCanvasPixels(
        numberAttribute(
          element,
          'width',
          fallback.width / TELEMETRY_CANVAS_WIDTH
        ),
        TELEMETRY_CANVAS_WIDTH,
        fallback.width
      ),
      height: normalizedToCanvasPixels(
        numberAttribute(
          element,
          'height',
          fallback.height / TELEMETRY_CANVAS_HEIGHT
        ),
        TELEMETRY_CANVAS_HEIGHT,
        fallback.height
      ),
      visible: element.getAttribute('visible') !== 'false',
    };
    const groupId = element.getAttribute('group');
    const grouping: Record<string, unknown> = {};
    if (groupId) {
      grouping.groupId = groupId;
      const group = groupNames.get(groupId);
      if (group?.name) grouping.groupName = group.name;
      if (group?.backgroundColor)
        grouping.groupBackgroundColor = group.backgroundColor;
      if (group?.backgroundOpacity !== undefined)
        grouping.groupBackgroundOpacity = group.backgroundOpacity;
      if (group?.borderRadius !== undefined)
        grouping.groupBorderRadius = group.borderRadius;
      if (group?.parentId) {
        grouping.parentGroupId = group.parentId;
        const parent = groupNames.get(group.parentId);
        if (parent?.name) grouping.parentGroupName = parent.name;
        if (parent?.backgroundColor)
          grouping.parentGroupBackgroundColor = parent.backgroundColor;
        if (parent?.backgroundOpacity !== undefined)
          grouping.parentGroupBackgroundOpacity = parent.backgroundOpacity;
        if (parent?.borderRadius !== undefined)
          grouping.parentGroupBorderRadius = parent.borderRadius;
      }
    }
    const name = element.getAttribute('label');
    const naming = name ? { name } : {};
    const backgroundAttribute = element.getAttribute('background');
    const borderAttribute = element.getAttribute('border');
    const styling: Record<string, unknown> = {};
    const rawColor = element.getAttribute('color');
    if (rawColor && /^#[\da-f]{6}$/iu.test(rawColor)) {
      styling.color = rawColor;
    }
    if (backgroundAttribute === 'transparent') {
      styling.transparent = true;
    } else if (backgroundAttribute === 'solid') {
      styling.transparent = false;
    }
    const rawItemBackgroundColor = element.getAttribute('background-color');
    if (
      rawItemBackgroundColor &&
      /^#[\da-f]{6}$/iu.test(rawItemBackgroundColor)
    ) {
      styling.backgroundColor = rawItemBackgroundColor;
    }
    if (element.hasAttribute('background-opacity')) {
      styling.backgroundOpacity = Math.max(
        0,
        Math.min(1, numberAttribute(element, 'background-opacity', 0.85))
      );
    }
    if (borderAttribute === 'true') {
      styling.border = true;
    } else if (borderAttribute === 'false') {
      styling.border = false;
    }
    if (element.getAttribute('label-visible') === 'false') {
      styling.showLabel = false;
    }
    if (type === 'widget' && element.getAttribute('unit-visible') === 'false') {
      styling.showUnit = false;
    }
    const rawFontSize = element.getAttribute('font-size');
    if (rawFontSize !== null && Number.isFinite(Number(rawFontSize))) {
      styling.fontSize = Number(rawFontSize);
    }
    const interactions =
      type === 'widget'
        ? {
            ...(INTERACTION_ACTIONS.includes(
              element.getAttribute('click-action') as TelemetryInteractionAction
            )
              ? {
                  clickAction: element.getAttribute(
                    'click-action'
                  ) as TelemetryInteractionAction,
                }
              : {}),
            ...(INTERACTION_ACTIONS.includes(
              element.getAttribute(
                'long-press-action'
              ) as TelemetryInteractionAction
            )
              ? {
                  longPressAction: element.getAttribute(
                    'long-press-action'
                  ) as TelemetryInteractionAction,
                }
              : {}),
          }
        : {};
    const variant =
      type === 'widget' &&
      WIDGET_VARIANTS.includes(
        element.getAttribute('variant') as TelemetryWidgetVariant
      )
        ? { variant: element.getAttribute('variant') as TelemetryWidgetVariant }
        : {};
    const valuePrefix =
      type === 'widget' && element.hasAttribute('value-prefix')
        ? { valuePrefix: element.getAttribute('value-prefix') ?? '' }
        : {};
    const valueAlign =
      type === 'widget' &&
      VALUE_ALIGNMENTS.includes(
        element.getAttribute('align') as TelemetryValueAlignment
      )
        ? {
            valueAlign: element.getAttribute(
              'align'
            ) as TelemetryValueAlignment,
          }
        : {};
    const textAlign =
      type === 'text' &&
      VALUE_ALIGNMENTS.includes(
        element.getAttribute('align') as TelemetryValueAlignment
      )
        ? {
            textAlign: element.getAttribute('align') as TelemetryValueAlignment,
          }
        : {};
    const widgetTextAlign =
      type === 'widget' &&
      VALUE_ALIGNMENTS.includes(
        element.getAttribute('text-align') as TelemetryValueAlignment
      )
        ? {
            textAlign: element.getAttribute(
              'text-align'
            ) as TelemetryValueAlignment,
          }
        : {};
    if (type === 'icon') {
      return Object.assign(
        {},
        common,
        grouping,
        naming,
        styling,
        interactions,
        variant,
        valueAlign,
        {
          type: 'icon' as const,
          icon: ICONS.includes(
            element.getAttribute('name') as TelemetryIconName
          )
            ? (element.getAttribute('name') as TelemetryIconName)
            : 'gauge',
        }
      ) as FlightTelemetryLayoutItem;
    }
    if (type === 'text') {
      return Object.assign(
        {},
        common,
        grouping,
        naming,
        styling,
        interactions,
        variant,
        textAlign,
        {
          type: 'text' as const,
          content: element.getAttribute('content') ?? '',
        }
      ) as FlightTelemetryLayoutItem;
    }
    if (type === 'pip') {
      const rawSource = element.getAttribute('source');
      let source = DEFAULT_TELEMETRY_PIP_VIDEO_SOURCE;
      if (rawSource === 'camera') {
        source = 'file:face';
      } else if (rawSource === 'flight') {
        source = 'file:vol';
      } else if (
        TELEMETRY_PIP_VIDEO_SOURCES.includes(rawSource as TelemetryPipVideoSource) ||
        /^(?:file|youtube):role:[a-z0-9][a-z0-9_-]{0,47}$/u.test(rawSource ?? '') ||
        /^youtube:[A-Za-z0-9_-]{11}$/u.test(rawSource ?? '') ||
        (rawSource?.startsWith('file:') === true &&
          !rawSource.startsWith('file:role:') &&
          rawSource.length > 'file:'.length &&
          rawSource.length <= 'file:'.length + 2048 &&
          Array.from(rawSource).every((character) => character.charCodeAt(0) > 0x1f))
      ) {
        source = rawSource as TelemetryPipVideoSource;
      }
      return Object.assign({}, common, grouping, naming, styling, {
        type: 'pip' as const,
        action: PIP_ACTIONS.includes(
          element.getAttribute('action') as TelemetryPipAction
        )
          ? (element.getAttribute('action') as TelemetryPipAction)
          : 'switch_video',
        source,
        applyOffset: element.getAttribute('apply-offset') !== 'false',
      }) as FlightTelemetryLayoutItem;
    }
    return Object.assign(
      {},
      common,
      grouping,
      naming,
      styling,
      interactions,
      variant,
      valuePrefix,
      valueAlign,
      widgetTextAlign,
      {
        type: 'widget' as const,
        metric: metric || fallback.metric,
      }
    ) as FlightTelemetryLayoutItem;
  });
  return withLayoutMetadata(
    parsed,
    document.documentElement.getAttribute('background-image') ?? undefined,
    document.documentElement.getAttribute('main-video-source') ?? undefined
  );
}

function withLayoutMetadata(
  items: FlightTelemetryLayoutItem[],
  backgroundImage?: string,
  rawMainVideoSource?: string
): TelemetryLayout {
  Object.defineProperty(items, 'backgroundImage', {
    value: backgroundImage,
    enumerable: false,
    configurable: true,
    writable: true,
  });
  Object.defineProperty(items, 'mainVideoSource', {
    value: TELEMETRY_PIP_VIDEO_SOURCES.includes(
      rawMainVideoSource as TelemetryPipVideoSource
    )
      ? rawMainVideoSource
      : 'auto',
    enumerable: false,
    configurable: true,
    writable: true,
  });
  return items as TelemetryLayout;
}
