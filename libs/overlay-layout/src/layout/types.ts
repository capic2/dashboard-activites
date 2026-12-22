import { DEFAULT_OVERLAY_CANVAS } from '../layoutGeometry';

export type TelemetryInteractionAction = 'none' | 'cycle_metric';
export type TelemetryPipAction = 'switch_video';
export interface TelemetryPipActionDefinition {
  action: TelemetryPipAction;
  label: string;
  canActivate?: (item: FlightTelemetryPipLayout) => boolean;
}
export type TelemetryPipVideoRole = 'face' | 'pilote' | 'vol';
export type TelemetryPipVideoSource =
  | `youtube:role:${string}`
  | `file:role:${string}`
  // Keep the older concrete selectors readable while existing layouts migrate.
  | `youtube:${string}`
  | `file:${string}`;
export type TelemetryMainVideoSource =
  | 'auto'
  | `youtube:${TelemetryPipVideoRole}`
  | `file:${TelemetryPipVideoRole}`;
export const TELEMETRY_PIP_VIDEO_SOURCES: TelemetryPipVideoSource[] = [
  'youtube:face',
  'youtube:pilote',
  'youtube:vol',
  'file:face',
  'file:pilote',
  'file:vol',
];
export const DEFAULT_TELEMETRY_PIP_VIDEO_SOURCE: TelemetryPipVideoSource =
  'file:vol';

export function getYoutubePipVideoRole(
  source?: TelemetryPipVideoSource
): TelemetryPipVideoRole | undefined {
  if (!source?.startsWith('youtube:')) return undefined;
  const role = source.slice('youtube:'.length);
  return role === 'face' || role === 'pilote' || role === 'vol'
    ? role
    : undefined;
}

export function getYoutubeVideoRoleFromTitle(
  title?: string | null
): TelemetryPipVideoRole | undefined {
  const match = title?.trim().match(/[-–—]\s*(face|pilote|vol)$/iu);
  return match?.[1]?.toLowerCase() as TelemetryPipVideoRole | undefined;
}
export type TelemetryWidgetVariant =
  | 'value'
  | 'gauge'
  | 'speedometer'
  | 'arc'
  | 'radial'
  | 'digital'
  | 'compass'
  | 'bar'
  | 'chart'
  | 'asi'
  | 'force_rose';
export type TelemetryValueAlignment = 'left' | 'center' | 'right';

export type TelemetryLayout = FlightTelemetryLayoutItem[] & {
  backgroundImage?: string;
  mainVideoSource?: TelemetryMainVideoSource;
};

export const TELEMETRY_CANVAS_WIDTH = DEFAULT_OVERLAY_CANVAS.width;
export const TELEMETRY_CANVAS_HEIGHT = DEFAULT_OVERLAY_CANVAS.height;

export function getTelemetryLayoutInsertionPosition(
  index: number,
  width: number,
  height: number
) {
  const column = index % 4;
  const row = Math.floor(index / 4);
  return {
    x: Math.min(38.4 + column * 460.8, TELEMETRY_CANVAS_WIDTH - width),
    y: Math.min(21.6 + row * 216, TELEMETRY_CANVAS_HEIGHT - height),
  };
}

export type TelemetryIconName =
  | 'mountain'
  | 'wind'
  | 'heart'
  | 'heartbeat'
  | 'compass'
  | 'map-pin'
  | 'flame'
  | 'gauge'
  | 'slope'
  | 'slope-triangle';

export interface FlightTelemetryLayoutItemBase {
  id: string;
  name?: string;
  /** Coordinates in the logical 1920x1080 canvas, expressed in pixels. */
  x: number;
  y: number;
  width: number;
  height: number;
  visible: boolean;
  color?: string;
  transparent?: boolean;
  backgroundColor?: string;
  backgroundOpacity?: number;
  border?: boolean;
  showLabel?: boolean;
  showUnit?: boolean;
  fontSize?: number;
  groupId?: string;
  groupName?: string;
  parentGroupId?: string;
  parentGroupName?: string;
  parentGroupBackgroundColor?: string;
  parentGroupBackgroundOpacity?: number;
  parentGroupBorderRadius?: number;
  groupBackgroundColor?: string;
  groupBackgroundOpacity?: number;
  groupBorderRadius?: number;
}

export interface FlightTelemetryWidgetLayout extends FlightTelemetryLayoutItemBase {
  type: 'widget';
  metric: string;
  textAlign?: TelemetryValueAlignment;
  valuePrefix?: string;
  variant?: TelemetryWidgetVariant;
  valueAlign?: TelemetryValueAlignment;
  clickAction?: TelemetryInteractionAction;
  longPressAction?: TelemetryInteractionAction;
}

export interface FlightTelemetryIconLayout extends FlightTelemetryLayoutItemBase {
  type: 'icon';
  icon: TelemetryIconName;
}

export interface FlightTelemetryTextLayout extends FlightTelemetryLayoutItemBase {
  type: 'text';
  content: string;
  textAlign?: TelemetryValueAlignment;
}

export interface FlightTelemetryPipLayout extends FlightTelemetryLayoutItemBase {
  type: 'pip';
  action: TelemetryPipAction;
  source?: TelemetryPipVideoSource;
  applyOffset?: boolean;
}

export function createTelemetryPipLayout(
  id: string,
  position: Pick<FlightTelemetryLayoutItemBase, 'x' | 'y'>,
  options: {
    action?: TelemetryPipAction;
    source?: TelemetryPipVideoSource;
    applyOffset?: boolean;
  } = {}
): FlightTelemetryPipLayout {
  return {
    id,
    type: 'pip',
    name: 'PiP vidéo',
    action: options.action ?? 'switch_video',
    source: options.source ?? DEFAULT_TELEMETRY_PIP_VIDEO_SOURCE,
    applyOffset: options.applyOffset ?? true,
    ...position,
    width: 345.6,
    height: 194.4,
    visible: true,
  };
}

export type FlightTelemetryLayoutItem =
  | FlightTelemetryWidgetLayout
  | FlightTelemetryIconLayout
  | FlightTelemetryTextLayout
  | FlightTelemetryPipLayout;

export interface TelemetryLayoutGroupBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export const DEFAULT_FLIGHT_TELEMETRY_LAYOUT = [
  {
    id: 'top-left',
    type: 'widget',
    metric: 'altitude',
    x: 38.4,
    y: 21.6,
    width: 307.2,
    height: 108,
    visible: true,
  },
  {
    id: 'top-right',
    type: 'widget',
    metric: 'speed',
    x: 1574.4,
    y: 21.6,
    width: 307.2,
    height: 108,
    visible: true,
  },
  {
    id: 'heart-rate',
    type: 'widget',
    metric: 'heart_rate',
    x: 38.4,
    y: 151.2,
    width: 307.2,
    height: 108,
    visible: true,
  },
  {
    id: 'total-gain',
    type: 'widget',
    metric: 'climb_from_takeoff',
    x: 1574.4,
    y: 151.2,
    width: 307.2,
    height: 108,
    visible: true,
  },
  {
    id: 'total-loss',
    type: 'widget',
    metric: 'descent_from_takeoff',
    x: 1574.4,
    y: 280.8,
    width: 307.2,
    height: 108,
    visible: true,
  },
  {
    id: 'bottom-left',
    type: 'widget',
    metric: 'vario',
    x: 38.4,
    y: 885.6,
    width: 307.2,
    height: 108,
    visible: true,
  },
  {
    id: 'bottom-right',
    type: 'widget',
    metric: 'distance',
    x: 1574.4,
    y: 885.6,
    width: 307.2,
    height: 108,
    visible: true,
  },
] satisfies readonly FlightTelemetryWidgetLayout[];
