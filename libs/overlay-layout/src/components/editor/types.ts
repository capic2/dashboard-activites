import type { ReactNode } from 'react';
import type {
  FlightTelemetryLayoutItem,
  TelemetryLayout,
  TelemetryMainVideoSource,
  TelemetryPipVideoSource,
  TelemetryPipActionDefinition,
  TelemetryWidgetVariant,
} from '../../telemetry/layout';

export interface OverlayLayoutEditorTelemetryPoint {
  timestamp: number;
  lat: number;
  lon: number;
  elevation: number;
  segment: number;
  speed_kmh?: number | null;
  vario_ms?: number | null;
  heading_deg?: number | null;
  distance_km?: number | null;
  altitude_relative_m?: number | null;
  heart_rate?: number | null;
  power?: number | null;
  acceleration_x_g?: number | null;
  acceleration_y_g?: number | null;
  acceleration_z_g?: number | null;
  g_force?: number | null;
  values?: Record<string, number | string>;
}

export interface OverlayLayoutEditorTelemetryData {
  points: OverlayLayoutEditorTelemetryPoint[];
  source: 'gpx' | 'gpx+osv';
  has_osv: boolean;
  enrichment_status: 'missing' | 'ready' | 'pending' | 'failed';
  enrichment_progress?: number | null;
  enrichment_error?: string | null;
}

export interface OverlayLayoutEditorServices {
  layoutQuery: {
    data?: { layout: TelemetryLayout; is_override?: boolean };
    isPending: boolean;
    isLoading: boolean;
    isError?: boolean;
    refetch?: () => Promise<unknown>;
  };
  telemetryData?: OverlayLayoutEditorTelemetryData;
  saveLayout: {
    isPending: boolean;
    isDisabled?: boolean;
    mutateAsync: (document: {
      layout: readonly FlightTelemetryLayoutItem[];
      backgroundImage?: string;
      mainVideoSource?: TelemetryMainVideoSource;
    }) => Promise<unknown>;
  };
  resetLayout?: { mutateAsync: () => Promise<unknown> };
  toast: {
    success: (message: string) => void;
    error: (message: string) => void;
  };
  parseGpxFile: (file: File) => Promise<OverlayLayoutEditorTelemetryData>;
  getApiErrorMessage: (error: unknown, fallback: string) => Promise<string>;
  translate: (key: string) => string;
  language?: string;
  showBackgroundImageControls?: boolean;
  showFieldAppearanceControls?: boolean;
  showGroupAppearanceControls?: boolean;
  showMainVideoSourceSelector?: boolean;
  pipVideoSources?: readonly TelemetryPipVideoSource[];
  pipActions?: readonly TelemetryPipActionDefinition[];
  pipVideoSourceLabels?: Partial<Record<TelemetryPipVideoSource, string>>;
  onPipVideoSourceChange?: (
    id: string,
    source: TelemetryPipVideoSource
  ) => void;
  maxVisiblePips?: number;
  metricOptions?: readonly { id: string; label: string }[];
  getMetricValue?: (
    point: OverlayLayoutEditorTelemetryPoint | null,
    data: OverlayLayoutEditorTelemetryData | undefined,
    metric: string
  ) => [number | string | null | undefined, string] | null;
  onToast?: (message: string) => void;
  renderMetricPreview?: (args: {
    metric: string;
    name?: string;
    value: number | string | null | undefined;
    unit: string;
    showUnit: boolean;
    showLabel: boolean;
    valuePrefix?: string;
    variant: TelemetryWidgetVariant;
    color: string;
    accelerationX?: number | null;
    accelerationY?: number | null;
    accelerationZ?: number | null;
  }) => ReactNode;
}
