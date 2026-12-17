export interface FlightTelemetryPoint {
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
}

export interface FlightTelemetryData {
  points: FlightTelemetryPoint[];
  source: 'gpx' | 'gpx+osv';
  has_osv: boolean;
  enrichment_status: 'missing' | 'ready' | 'pending' | 'failed';
  enrichment_progress?: number | null;
  enrichment_error?: string | null;
}

export type MetricKey =
  | 'altitude'
  | 'altitude_min'
  | 'altitude_max'
  | 'start_altitude'
  | 'speed'
  | 'vario'
  | 'vario_min'
  | 'vario_max'
  | 'distance'
  | 'heading'
  | 'heart_rate'
  | 'heart_rate_min'
  | 'heart_rate_max'
  | 'power'
  | 'g_force'
  | 'total_gain'
  | 'total_loss'
  | 'climb_from_takeoff'
  | 'descent_from_takeoff'
  | 'datetime';

export const METRIC_KEYS: MetricKey[] = [
  'altitude',
  'altitude_min',
  'altitude_max',
  'start_altitude',
  'speed',
  'vario',
  'vario_min',
  'vario_max',
  'distance',
  'heading',
  'heart_rate',
  'heart_rate_min',
  'heart_rate_max',
  'power',
  'g_force',
  'total_gain',
  'total_loss',
  'climb_from_takeoff',
  'descent_from_takeoff',
  'datetime',
];

export const METRIC_LABELS: Record<MetricKey, string> = {
  altitude: 'telemetryAltitude',
  altitude_min: 'telemetryAltitudeMin',
  altitude_max: 'telemetryAltitudeMax',
  start_altitude: 'telemetryStartAltitude',
  speed: 'telemetrySpeed',
  vario: 'telemetryVario',
  vario_min: 'telemetryVarioMin',
  vario_max: 'telemetryVarioMax',
  distance: 'telemetryDistance',
  heading: 'telemetryHeading',
  heart_rate: 'telemetryHeartRate',
  heart_rate_min: 'telemetryHeartRateMin',
  heart_rate_max: 'telemetryHeartRateMax',
  power: 'telemetryPower',
  g_force: 'telemetryGForce',
  total_gain: 'telemetryTotalGain',
  total_loss: 'telemetryTotalLoss',
  climb_from_takeoff: 'telemetryClimbFromTakeoff',
  descent_from_takeoff: 'telemetryDescentFromTakeoff',
  datetime: 'telemetryDateTime',
};

type DisplayValue = number | string | null | undefined;

const POINT_INDEPENDENT_METRICS = new Set<MetricKey>([
  'altitude_min',
  'altitude_max',
  'start_altitude',
  'vario_min',
  'vario_max',
  'heart_rate_min',
  'heart_rate_max',
  'total_gain',
  'total_loss',
  'climb_from_takeoff',
  'descent_from_takeoff',
]);

function numericValues(
  data: FlightTelemetryData | undefined,
  read: (point: FlightTelemetryPoint) => number | null | undefined
) {
  return (data?.points ?? [])
    .map(read)
    .filter(
      (value): value is number => value != null && Number.isFinite(value)
    );
}

function minimum(values: readonly number[]) {
  if (!values.length) return null;
  let result = Infinity;
  for (const value of values) result = Math.min(result, value);
  return result;
}

function maximum(values: readonly number[]) {
  if (!values.length) return null;
  let result = -Infinity;
  for (const value of values) result = Math.max(result, value);
  return result;
}

function elevationChange(
  data: FlightTelemetryData | undefined,
  positive: boolean
) {
  let total = 0;
  const points = data?.points ?? [];
  for (let index = 1; index < points.length; index += 1) {
    const delta = points[index].elevation - points[index - 1].elevation;
    if (positive ? delta > 0 : delta < 0) total += Math.abs(delta);
  }
  return total;
}

function elevationFromTakeoff(
  data: FlightTelemetryData | undefined,
  altitudes: readonly number[],
  positive: boolean
) {
  const takeoffElevation = data?.points[0]?.elevation;
  const extremeElevation = positive ? maximum(altitudes) : minimum(altitudes);
  if (
    takeoffElevation == null ||
    !Number.isFinite(takeoffElevation) ||
    extremeElevation == null
  ) {
    return null;
  }
  const difference = positive
    ? extremeElevation - takeoffElevation
    : takeoffElevation - extremeElevation;
  return Math.max(0, difference);
}

export function getTelemetryMetricValue(
  point: FlightTelemetryPoint | null,
  data: FlightTelemetryData | undefined,
  metric: string,
  locale?: string
): [DisplayValue, string] | null {
  if (!point && !POINT_INDEPENDENT_METRICS.has(metric as MetricKey)) {
    return null;
  }
  switch (metric) {
    case 'altitude':
      return [point?.elevation, 'm'];
    case 'altitude_min':
      return [minimum(numericValues(data, (item) => item.elevation)), 'm'];
    case 'altitude_max':
      return [maximum(numericValues(data, (item) => item.elevation)), 'm'];
    case 'start_altitude':
      return [data?.points[0]?.elevation, 'm'];
    case 'speed':
      return [point?.speed_kmh, 'km/h'];
    case 'vario':
      return [point?.vario_ms, 'm/s'];
    case 'vario_min':
      return [minimum(numericValues(data, (item) => item.vario_ms)), 'm/s'];
    case 'vario_max':
      return [maximum(numericValues(data, (item) => item.vario_ms)), 'm/s'];
    case 'distance':
      return [point?.distance_km, 'km'];
    case 'heading':
      return [point?.heading_deg, '°'];
    case 'heart_rate':
      return [point?.heart_rate, 'bpm'];
    case 'heart_rate_min':
      return [minimum(numericValues(data, (item) => item.heart_rate)), 'bpm'];
    case 'heart_rate_max':
      return [maximum(numericValues(data, (item) => item.heart_rate)), 'bpm'];
    case 'power':
      return [point?.power, 'W'];
    case 'g_force':
      return [point?.g_force, 'G'];
    case 'total_gain':
      return [elevationChange(data, true), 'm'];
    case 'total_loss':
      return [elevationChange(data, false), 'm'];
    case 'climb_from_takeoff':
      return [
        elevationFromTakeoff(
          data,
          numericValues(data, (item) => item.elevation),
          true
        ),
        'm',
      ];
    case 'descent_from_takeoff':
      return [
        elevationFromTakeoff(
          data,
          numericValues(data, (item) => item.elevation),
          false
        ),
        'm',
      ];
    case 'datetime': {
      if (!point) return null;
      const timestamp =
        point.timestamp < 1_000_000_000_000
          ? point.timestamp * 1000
          : point.timestamp;
      return [new Date(timestamp).toLocaleString(locale), ''];
    }
  }
  return null;
}

export function formatTelemetryValue(
  value: DisplayValue,
  emptyValue = '—',
  roundToInteger = false
) {
  if (typeof value === 'string') return value;
  if (value == null || !Number.isFinite(value)) return emptyValue;
  if (roundToInteger) return Math.round(value).toString();
  return Math.abs(value) >= 100
    ? Math.round(value).toString()
    : value.toFixed(1);
}
