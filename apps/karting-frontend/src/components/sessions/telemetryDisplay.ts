import {
  formatKartingTelemetryValue,
  OVERLAY_METRICS,
} from '../../YoutubeOverlayPreview';

export function displayTelemetryValue(values: Record<string, number | string>, metricId: string) {
  const metric = OVERLAY_METRICS.find(item => item.id === metricId);
  if (!metric) return '—';
  const normalize = (name: string) => name.toLowerCase().replaceAll('_', ' ').replaceAll('-', ' ').replace(/\s+/g, ' ').trim();
  const keys = new Set(metric.keys.map(normalize));
  const key = Object.keys(values).find(name => keys.has(normalize(name)) && values[name] !== '');
  if (!key) return '—';
  const raw = values[key];
  const speedAlreadyInKmh = metricId === 'speed' && ['speed kmh', 'speed kph'].includes(normalize(key));
  const factor = metricId === 'speed' && !speedAlreadyInKmh ? 3.6 : 1;
  const formatted = metricId === 'lap_time'
    ? formatKartingTelemetryValue(metricId, raw)
    : typeof raw === 'number'
      ? (raw * factor).toLocaleString('fr-FR', { maximumFractionDigits: 0 })
      : String(raw);
  return metric.unit ? `${formatted} ${metric.unit}` : formatted;
}
