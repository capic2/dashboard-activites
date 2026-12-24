import { useEffect, useMemo, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import {
  DEFAULT_OVERLAY_CANVAS,
  getPromotedMainMediaStyle,
  loadYoutubeIframeApi,
  resolveOverlayLayoutGeometry,
  SynchronizedYoutubePip,
} from '@dashboard-activites/overlay-layout';
import type { YoutubeIframePlayer } from '@dashboard-activites/overlay-layout';
import { OverlayLayoutReader } from '@dashboard-activites/overlay-layout/reader';
import { telemetryTimestampAtVideoTime } from '@dashboard-activites/telemetry-sync';
import type {
  FlightTelemetryIconLayout,
  FlightTelemetryLayoutItem,
  FlightTelemetryPipLayout,
  OverlayMetricValue,
  TelemetryWidgetVariant,
} from '@dashboard-activites/overlay-layout';
import {
  api,
  type MediaVideo,
  type OverlayWidget,
  type TelemetryPoint,
} from './api';

export const DEFAULT_OVERLAY_LAYOUT: OverlayWidget[] = [
  {
    id: 'speed',
    metric: 'speed',
    x: 42,
    y: 840,
    width: 310,
    height: 190,
    size: 70,
    color: '#ffffff',
    visible: true,
    show_label: true,
    show_unit: true,
    background: true,
    variant: 'speedometer',
  },
  {
    id: 'rpm',
    metric: 'rpm',
    x: 370,
    y: 870,
    width: 330,
    height: 150,
    size: 52,
    color: '#d8ff69',
    visible: true,
    show_label: true,
    show_unit: true,
    background: true,
    variant: 'bar',
  },
  {
    id: 'gear',
    metric: 'gear',
    x: 700,
    y: 890,
    width: 150,
    height: 110,
    size: 56,
    color: '#ffffff',
    visible: true,
    show_label: true,
    show_unit: false,
    background: true,
    variant: 'value',
  },
  {
    id: 'lap',
    metric: 'lap',
    x: 1510,
    y: 60,
    width: 220,
    height: 100,
    size: 42,
    color: '#ffffff',
    visible: true,
    show_label: true,
    show_unit: false,
    background: true,
    variant: 'value',
  },
  {
    id: 'lap_time',
    metric: 'lap_time',
    x: 1510,
    y: 175,
    width: 300,
    height: 105,
    size: 40,
    color: '#d8ff69',
    visible: true,
    show_label: true,
    show_unit: true,
    background: true,
    variant: 'value',
  },
];

export const OVERLAY_METRICS = [
  {
    id: 'speed',
    label: 'Vitesse',
    keys: [
      'speed',
      'gps speed',
      'speed_kmh',
      'speed_kph',
      'speed kmh',
      'speed kph',
    ],
    factor: 3.6,
    unit: 'km/h',
    max: 240,
  },
  {
    id: 'rpm',
    label: 'Régime moteur',
    keys: ['cad', 'cadence', 'rpm', 'engine rpm', 'engine speed'],
    factor: 1,
    unit: 'tr/min',
    max: 16000,
  },
  {
    id: 'gear',
    label: 'Rapport',
    keys: ['calculated gear', 'gear'],
    factor: 1,
    unit: '',
  },
  {
    id: 'lap',
    label: 'Tour',
    keys: ['lap', 'lap number', 'lap_num'],
    factor: 1,
    unit: '',
  },
  {
    id: 'lap_time',
    label: 'Temps au tour',
    keys: ['laptime str', 'lap time', 'laptime'],
    factor: 1,
    unit: '',
  },
  {
    id: 'engine_temp',
    label: 'Température moteur',
    keys: ['atemp', 'temp', 'engine temp', 'temperature'],
    factor: 1,
    unit: '°C',
    max: 150,
  },
  {
    id: 'exhaust_temp',
    label: 'Température échappement',
    keys: ['exhaust temp', 'exhaust temperature'],
    factor: 1,
    unit: '°C',
  },
  {
    id: 'heart_rate',
    label: 'Fréquence cardiaque',
    keys: ['hr', 'heart rate'],
    factor: 1,
    unit: 'bpm',
  },
  {
    id: 'g_force',
    label: 'Force G',
    keys: ['g force'],
    factor: 1,
    unit: 'G',
    max: 3,
  },
] as const;

export function formatKartingTelemetryValue(
  metricId: string,
  raw: number | string
) {
  if (metricId !== 'lap_time') return String(raw);
  if (typeof raw === 'string' && raw.includes(':')) return raw;

  const seconds =
    typeof raw === 'number'
      ? raw
      : /^\d+(?:[.,]\d+)?$/u.test(raw.trim())
        ? Number(raw.trim().replace(',', '.'))
        : Number.NaN;
  if (!Number.isFinite(seconds) || seconds < 0) return String(raw);

  const totalMilliseconds = Math.round(seconds * 1000);
  const minutes = Math.floor(totalMilliseconds / 60_000);
  const wholeSeconds = Math.floor(totalMilliseconds / 1000) % 60;
  const milliseconds = totalMilliseconds % 1000;
  return `${String(minutes).padStart(2, '0')}:${String(wholeSeconds).padStart(2, '0')}.${String(milliseconds).padStart(3, '0')}`;
}

function videoId(url: string): string | null {
  try {
    const parsed = new URL(url);
    const pathParts = parsed.pathname.split('/').filter(Boolean);
    const id = parsed.hostname.includes('youtu.be')
      ? pathParts[0]
      : (parsed.searchParams.get('v') ?? pathParts[pathParts.length - 1]);
    return id && /^[\w-]{11}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}

function videoRole(name: string): string {
  return (name.split(/[\\/]/u).pop() ?? '')
    .replace(/\.[^.]+$/u, '')
    .normalize('NFKD')
    .split('')
    .filter((character) => character.charCodeAt(0) <= 0x7f)
    .join('')
    .toLowerCase()
    .replace(/[^a-z0-9]+/gu, '-')
    .replace(/^-|-$/gu, '');
}

function pipSourceLabel(source: string | undefined): string {
  if (!source) return 'Vidéo intégrée';
  const [kind, ...parts] = source.split(':');
  const rawRole = parts[parts.length - 1];
  const role = rawRole === 'arriere' ? 'arrière' : rawRole;
  const sourceName = kind === 'youtube' ? 'YouTube' : 'Fichier vidéo';
  return role ? `${sourceName} · ${role}` : sourceName;
}

function mediaParent(path: string): string {
  return path.replace(/\\/gu, '/').split('/').slice(0, -1).join('/');
}

function interpolateValues(
  points: TelemetryPoint[],
  videoSeconds: number,
  offsetSeconds: number
) {
  const samples = points.flatMap((point) => {
    const time = point.timestamp ? Date.parse(point.timestamp) : NaN;
    return Number.isFinite(time) ? [{ time, values: point.values }] : [];
  });
  if (!samples.length) return {} as Record<string, number | string>;
  const target = telemetryTimestampAtVideoTime(
    samples[0].time,
    videoSeconds,
    offsetSeconds
  );
  if (target < samples[0].time || target > samples[samples.length - 1].time)
    return {};
  let low = 0;
  let high = samples.length - 1;
  while (low < high) {
    const middle = Math.floor((low + high) / 2);
    if (samples[middle].time < target) low = middle + 1;
    else high = middle;
  }
  const after = samples[low];
  const before = samples[Math.max(0, low - 1)];
  if (before === after || after.time === before.time) return after.values;
  const ratio = Math.max(
    0,
    Math.min(1, (target - before.time) / (after.time - before.time))
  );
  const values: Record<string, number | string> = {};
  const keys = new Set([
    ...Object.keys(before.values),
    ...Object.keys(after.values),
  ]);
  for (const key of keys) {
    const first = before.values[key];
    const second = after.values[key];
    if (
      typeof first === 'number' &&
      typeof second === 'number' &&
      Number.isFinite(first) &&
      Number.isFinite(second)
    ) {
      values[key] = first + (second - first) * ratio;
    } else {
      values[key] =
        ratio < 0.5 ? (first ?? second ?? '') : (second ?? first ?? '');
    }
  }
  return values;
}

export function normalizedMetricValue(
  values: Record<string, number | string>,
  metricId: string
): OverlayMetricValue {
  const metric = OVERLAY_METRICS.find((item) => item.id === metricId);
  if (!metric) return { value: null, label: metricId };
  const normalize = (name: string) =>
    name.toLowerCase().replace(/[_-]/g, ' ').replace(/\s+/g, ' ').trim();
  const acceleration = (axis: 'x' | 'y' | 'z') =>
    getAccelerationAxisValue(values, axis);
  const accelerationX = acceleration('x');
  const accelerationY = acceleration('y');
  const accelerationZ = acceleration('z');
  if (metricId === 'g_force') {
    const hasPlanarAxes = accelerationX !== null && accelerationY !== null;
    const magnitude = hasPlanarAxes
      ? Math.hypot(accelerationX, accelerationY)
      : null;
    return {
      value: magnitude,
      displayValue:
        magnitude === null ? '—' : magnitude.toLocaleString('fr-FR', { maximumFractionDigits: 1 }),
      label: metric.label,
      unit: metric.unit,
      maximum: 'max' in metric ? metric.max : undefined,
      accelerationX,
      accelerationY,
      accelerationZ,
    };
  }
  const metricKeys = new Set<string>(metric.keys.map(normalize));
  const key = Object.keys(values).find(
    (name) => metricKeys.has(normalize(name)) && values[name] !== ''
  );
  if (!key)
    return {
      value: null,
      label: metric.label,
      unit: metric.unit,
      maximum: 'max' in metric ? metric.max : undefined,
      accelerationX,
      accelerationY,
      accelerationZ,
    };
  const raw = values[key];
  const isKartingSpeed =
    metricId === 'speed' &&
    ['speed_kmh', 'speed_kph', 'speed kmh', 'speed kph'].includes(
      normalize(key)
    );
  const factor = metricId === 'speed' && !isKartingSpeed ? 3.6 : 1;
  const value = typeof raw === 'number' ? raw * factor : raw;
  return {
    value,
    displayValue:
      typeof raw === 'number'
        ? metricId === 'lap_time'
          ? formatKartingTelemetryValue(metricId, raw)
          : (raw * factor).toLocaleString('fr-FR', { maximumFractionDigits: 0 })
        : formatKartingTelemetryValue(metricId, raw),
    label: metric.label,
    unit: metric.unit,
    maximum: 'max' in metric ? metric.max : undefined,
    accelerationX,
    accelerationY,
    accelerationZ,
  };
}

export function getAccelerationAxisValue(
  values: Record<string, number | string>,
  axis: 'x' | 'y' | 'z'
): number | null {
  const normalize = (name: string) =>
    name.toLowerCase().replace(/[_-]/g, ' ').replace(/\s+/g, ' ').trim();
  const aliases = new Set([axis, `acceleration ${axis}`, `accel ${axis}`]);
  const key = Object.keys(values).find((name) => aliases.has(normalize(name)));
  const raw = key ? values[key] : undefined;
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : null;
  if (typeof raw !== 'string' || raw.trim() === '') return null;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : null;
}

function normalizedVariant(
  variant: TelemetryWidgetVariant | undefined,
  metric: string
): TelemetryWidgetVariant | undefined {
  if (variant !== 'gauge') return variant;
  if (metric === 'speed') return 'speedometer';
  return 'bar';
}

interface DragState {
  id: string;
  pointerId: number;
  mode: 'move' | 'resize';
  startX: number;
  startY: number;
  x: number;
  y: number;
  width: number;
  height: number;
  canvasWidth: number;
  canvasHeight: number;
}

export function YoutubeOverlayPreview({
  url,
  videoSrc,
  sessionVideoPath,
  sessionYoutubeSourceUrl,
  points,
  offsetSeconds,
  layout,
  editable = false,
  showOverlay = true,
  selectedWidgetId,
  onWidgetSelect,
  onLayoutChange,
  onTelemetryValues,
}: {
  url?: string;
  videoSrc?: string;
  sessionVideoPath?: string | null;
  sessionYoutubeSourceUrl?: string | null;
  points: TelemetryPoint[];
  offsetSeconds: number;
  layout: OverlayWidget[];
  editable?: boolean;
  showOverlay?: boolean;
  selectedWidgetId?: string;
  onWidgetSelect?: (widgetId: string) => void;
  onLayoutChange?: (layout: OverlayWidget[]) => void;
  onTelemetryValues?: (
    values: Record<string, number | string>,
    videoSeconds: number
  ) => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const preview = useRef<HTMLDivElement>(null);
  const localVideo = useRef<HTMLVideoElement>(null);
  const player = useRef<YoutubeIframePlayer | null>(null);
  const drag = useRef<DragState | null>(null);
  const [videoSeconds, setVideoSeconds] = useState(0);
  const [videoDuration, setVideoDuration] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [mediaVideos, setMediaVideos] = useState<MediaVideo[]>([]);
  const [activePipId, setActivePipId] = useState<string | null>(null);
  const id = url ? videoId(url) : null;
  useEffect(() => {
    let active = true;
    void api
      .mediaVideos()
      .then((videos) => {
        if (active) setMediaVideos(videos);
      })
      .catch(() => {
        if (active) setMediaVideos([]);
      });
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    let active = true;
    if (!host.current || !id) return;
    void loadYoutubeIframeApi()
      .then((YT) => {
        if (!active || !host.current) return;
        player.current = new YT.Player(host.current, {
          videoId: id,
          width: '100%',
          height: '100%',
          playerVars: {
            rel: 0,
            modestbranding: 1,
            controls: 0,
            fs: 0,
            disablekb: 1,
          },
          events: {
            onReady: () => {
              if (player.current) {
                setVideoSeconds(player.current.getCurrentTime());
                setVideoDuration(player.current.getDuration());
              }
            },
          },
        });
      })
      .catch(() => undefined);
    const timer = window.setInterval(() => {
      if (!player.current) return;
      setVideoSeconds(player.current.getCurrentTime());
      setVideoDuration(player.current.getDuration());
      setIsPlaying(player.current.getPlayerState() === 1);
    }, 250);
    return () => {
      active = false;
      window.clearInterval(timer);
      player.current?.destroy();
      player.current = null;
    };
  }, [id]);

  const values = useMemo(
    () => interpolateValues(points, videoSeconds, offsetSeconds),
    [points, videoSeconds, offsetSeconds]
  );
  useEffect(
    () => onTelemetryValues?.(values, videoSeconds),
    [onTelemetryValues, values, videoSeconds]
  );
  useEffect(() => {
    const handleFullscreenChange = () =>
      setIsFullscreen(document.fullscreenElement === preview.current);
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () =>
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);
  const toggleFullscreen = () => {
    if (document.fullscreenElement === preview.current)
      void document.exitFullscreen();
    else if (preview.current?.requestFullscreen)
      void preview.current.requestFullscreen();
  };
  const togglePlayback = () => {
    if (player.current?.getPlayerState() === 1) player.current.pauseVideo();
    else player.current?.playVideo();
  };
  const seekTo = (seconds: number) => {
    const clamped = Math.max(0, Math.min(videoDuration, seconds));
    setVideoSeconds(clamped);
    player.current?.seekTo(clamped, true);
  };
  const updatePosition = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const active = drag.current;
    if (!active || active.pointerId !== event.pointerId) return;
    const dx =
      ((event.clientX - active.startX) / active.canvasWidth) *
      DEFAULT_OVERLAY_CANVAS.width;
    const dy =
      ((event.clientY - active.startY) / active.canvasHeight) *
      DEFAULT_OVERLAY_CANVAS.height;
    onLayoutChange?.(
      layout.map((widget) => {
        if (widget.id !== active.id) return widget;
        if (active.mode === 'resize') {
          const geometry = resolveOverlayLayoutGeometry(
            {
              ...widget,
              x: active.x,
              y: active.y,
              width: Math.round(Math.max(80, Math.min(900, active.width + dx))),
              height: Math.round(
                Math.max(40, Math.min(360, active.height + dy))
              ),
            },
            DEFAULT_OVERLAY_CANVAS
          );
          return {
            ...widget,
            x: geometry.x,
            y: geometry.y,
            width: geometry.width,
            height: geometry.height,
          };
        }
        const geometry = resolveOverlayLayoutGeometry(
          { ...widget, x: active.x + dx, y: active.y + dy },
          DEFAULT_OVERLAY_CANVAS
        );
        return {
          ...widget,
          x: Math.round(geometry.x),
          y: Math.round(geometry.y),
        };
      })
    );
  };
  const stopDrag = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (drag.current?.pointerId === event.pointerId) drag.current = null;
  };
  const resolveYoutubePipVideo = (
    item: { source?: string | null }
  ) => {
    const roleMatch = /^(file|youtube):role:(.+)$/u.exec(item.source ?? '');
    const role = roleMatch?.[2];
    const mainYoutubeId = videoId(sessionYoutubeSourceUrl ?? url ?? '');
    const anchorPath =
      sessionVideoPath ??
      mediaVideos.find((media) => media.upload?.video_id === mainYoutubeId)
        ?.path;
    const anchorParent = anchorPath ? mediaParent(anchorPath) : null;
    const youtubeVideo =
      roleMatch?.[1] === 'youtube' && role && anchorParent !== null
        ? mediaVideos.find(
            (media) =>
              videoRole(media.name) === role &&
              mediaParent(media.path) === anchorParent &&
              media.upload?.status === 'uploaded' &&
              Boolean(media.upload.video_id)
          )
        : undefined;
    return roleMatch?.[1] === 'youtube'
      ? youtubeVideo?.upload?.video_id
      : undefined;
  };
  const selectedPipWidget = activePipId
    ? layout.find(
        (widget): widget is Extract<OverlayWidget, { type: 'pip' }> =>
          widget.id === activePipId && widget.type === 'pip'
      )
    : undefined;
  const selectedPipVideoId =
    !editable && showOverlay && selectedPipWidget?.visible
      ? resolveYoutubePipVideo(selectedPipWidget)
      : undefined;
  const activePipWidget = selectedPipVideoId ? selectedPipWidget : undefined;
  const effectiveActivePipId = activePipWidget?.id ?? null;
  const readerLayout = useMemo(
    (): FlightTelemetryLayoutItem[] =>
      layout.map((widget) => {
        const { x, y, width, height } = resolveOverlayLayoutGeometry(
          widget,
          DEFAULT_OVERLAY_CANVAS
        );
        const isActivePip =
          widget.type === 'pip' && widget.id === effectiveActivePipId;
        const base = {
          id: widget.id,
          name: widget.name,
          x: isActivePip ? 0 : x,
          y: isActivePip ? 0 : y,
          width: isActivePip ? DEFAULT_OVERLAY_CANVAS.width : width,
          height: isActivePip ? DEFAULT_OVERLAY_CANVAS.height : height,
          visible: widget.visible,
          color: widget.color,
          transparent: widget.background === false,
          fontSize: widget.size,
          showLabel: widget.show_label,
          showUnit: widget.show_unit,
          groupName: widget.group_name,
          parentGroupName: widget.parent_group_name,
        };
        if (widget.type === 'text')
          return {
            ...base,
            type: 'text',
            content: widget.content,
            textAlign: widget.text_align,
          };
        if (widget.type === 'icon')
          return {
            ...base,
            type: 'icon',
            icon: widget.icon as FlightTelemetryIconLayout['icon'],
          };
        if (widget.type === 'pip')
          return {
            ...base,
            type: 'pip',
            action: 'switch_video',
            source: widget.source as FlightTelemetryPipLayout['source'],
          };
        return {
          ...base,
          type: 'widget',
          metric: widget.metric,
          variant: normalizedVariant(widget.variant, widget.metric),
          valuePrefix: widget.value_prefix,
          valueAlign: widget.value_align,
          textAlign: widget.text_align,
          clickAction:
            widget.click_action === 'cycle_metric' ? 'cycle_metric' : 'none',
          longPressAction:
            widget.long_press_action === 'cycle_metric'
              ? 'cycle_metric'
              : 'none',
        };
      }),
    [effectiveActivePipId, layout]
  );
  const metricValues = useMemo(
    () =>
      Object.fromEntries(
        OVERLAY_METRICS.map((metric) => [
          metric.id,
          normalizedMetricValue(values, metric.id),
        ])
      ),
    [values]
  );
  const renderPipContent = (item: FlightTelemetryPipLayout) => {
    const pipYoutubeVideoId = resolveYoutubePipVideo(item);
    if (pipYoutubeVideoId)
      return (
        <SynchronizedYoutubePip
          videoId={pipYoutubeVideoId}
          title={pipSourceLabel(item.source)}
          currentTime={videoSeconds}
          isPlaying={isPlaying}
          applyOffset={item.applyOffset}
          offsetSeconds={0}
        />
      );
    const title = pipSourceLabel(item.source);
    return <span aria-label={title}>{title}</span>;
  };
  const mainMediaStyle = activePipWidget
    ? getPromotedMainMediaStyle(activePipWidget, DEFAULT_OVERLAY_CANVAS)
    : undefined;
  const renderItemControls = (item: FlightTelemetryLayoutItem) => {
    if (!editable) return null;
    const widget = layout.find((candidate) => candidate.id === item.id);
    if (!widget) return null;
    const { width: boxWidth, height: boxHeight } = resolveOverlayLayoutGeometry(
      item,
      DEFAULT_OVERLAY_CANVAS
    );
    const label =
      widget.type === 'widget'
        ? (OVERLAY_METRICS.find((metric) => metric.id === widget.metric)
            ?.label ?? widget.metric)
        : (widget.name ?? widget.id);
    return (
      <>
        <button
          type="button"
          className="widget-drag-handle"
          aria-label={`Déplacer ${label}`}
          onPointerDown={(event) => {
            const bounds = event.currentTarget
              .closest('.youtube-overlay-stage')
              ?.getBoundingClientRect();
            if (!bounds) return;
            drag.current = {
              id: widget.id,
              mode: 'move',
              pointerId: event.pointerId,
              startX: event.clientX,
              startY: event.clientY,
              x: item.x,
              y: item.y,
              width: boxWidth,
              height: boxHeight,
              canvasWidth: bounds.width,
              canvasHeight: bounds.height,
            };
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerMove={updatePosition}
          onPointerUp={stopDrag}
          onPointerCancel={stopDrag}
        >
          ⠿
        </button>
        <button
          type="button"
          className="widget-resize-handle"
          aria-label={`Redimensionner ${label}`}
          onPointerDown={(event) => {
            const bounds = event.currentTarget
              .closest('.youtube-overlay-stage')
              ?.getBoundingClientRect();
            if (!bounds) return;
            drag.current = {
              id: widget.id,
              mode: 'resize',
              pointerId: event.pointerId,
              startX: event.clientX,
              startY: event.clientY,
              x: item.x,
              y: item.y,
              width: boxWidth,
              height: boxHeight,
              canvasWidth: bounds.width,
              canvasHeight: bounds.height,
            };
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerMove={updatePosition}
          onPointerUp={stopDrag}
          onPointerCancel={stopDrag}
        >
          ↘
        </button>
      </>
    );
  };
  if (!id && !videoSrc)
    return (
      <div className="video-empty">
        <b>URL YouTube invalide</b>
        <span>
          Colle le lien complet d’une vidéo publique, non répertoriée ou
          accessible avec tes cookies.
        </span>
      </div>
    );
  return (
    <div
      ref={preview}
      className={`youtube-overlay-preview ${editable ? 'layout-editing' : ''}`}
      style={
        isFullscreen
          ? {
              position: 'fixed',
              zIndex: 10000,
              inset: 0,
              width: '100vw',
              height: '100dvh',
              maxWidth: 'none',
              maxHeight: 'none',
              aspectRatio: 'auto',
              display: 'grid',
              placeItems: 'center',
              overflow: 'visible',
              background: '#050606',
            }
          : {
              maxWidth: 'min(100%, 764.44px)',
              maxHeight: 'none',
              marginInline: 'auto',
            }
      }
    >
      <div
        className="youtube-overlay-stage absolute inset-0"
        style={{
          ...(isFullscreen
            ? {
                position: 'relative',
                inset: 'auto',
                width: 'min(100vw, 177.7778dvh)',
                height: 'min(100dvh, 56.25vw)',
              }
            : {}),
          containerType: 'inline-size',
        }}
      >
        {id ? (
          <div
            className="youtube-iframe-host pointer-events-none"
            style={mainMediaStyle}
          >
            <div ref={host} className="youtube-iframe-mount h-full w-full" />
          </div>
        ) : (
          <video
            ref={localVideo}
            className="youtube-local-video absolute inset-0 h-full w-full object-contain"
            style={mainMediaStyle}
            controls
            controlsList="nofullscreen"
            preload="metadata"
            src={videoSrc}
            onTimeUpdate={(event) =>
              setVideoSeconds(event.currentTarget.currentTime)
            }
            onSeeked={(event) =>
              setVideoSeconds(event.currentTarget.currentTime)
            }
            onPlaying={() => setIsPlaying(true)}
            onWaiting={() => setIsPlaying(false)}
            onPause={() => setIsPlaying(false)}
            onEnded={() => setIsPlaying(false)}
          />
        )}
        {(showOverlay || editable) && (
          <OverlayLayoutReader
            layout={readerLayout}
            metricValues={metricValues}
            canvas={DEFAULT_OVERLAY_CANVAS}
            editable={editable}
            selectedItemId={selectedWidgetId}
            onItemSelect={onWidgetSelect}
            renderItemControls={renderItemControls}
            renderPipContent={editable ? undefined : renderPipContent}
            getPipLabel={(item) => pipSourceLabel(item.source)}
            pipActions={[
              {
                action: 'switch_video',
                label: 'Basculer la vidéo principale',
                canActivate: (item) =>
                  Boolean(resolveYoutubePipVideo(item)),
              },
            ]}
            onPromotedPipChange={(item) =>
              setActivePipId(item?.id ?? null)
            }
          />
        )}
      </div>
      {id && (
        <div
          className="absolute bottom-3 left-3 z-10 flex max-w-[calc(100%-5rem)] items-center gap-3 rounded-lg border border-white/20 bg-black/75 px-3 py-2 text-xs text-white shadow-lg"
          onPointerDown={(event) => event.stopPropagation()}
        >
          <button
            type="button"
            className="min-w-12 rounded px-1 py-1 font-semibold hover:bg-white/15"
            onClick={togglePlayback}
            aria-label={isPlaying ? 'Mettre en pause' : 'Lire la vidéo'}
          >
            {isPlaying ? 'Ⅱ Pause' : '▶ Lecture'}
          </button>
          <input
            className="w-[min(34vw,420px)] accent-[#c8f05a]"
            type="range"
            min="0"
            max="1000"
            value={
              videoDuration
                ? Math.round((videoSeconds / videoDuration) * 1000)
                : 0
            }
            onChange={(event) =>
              seekTo((videoDuration * Number(event.target.value)) / 1000)
            }
            aria-label="Position de la vidéo"
          />
          <span className="whitespace-nowrap font-mono tabular-nums">
            {Math.floor(videoSeconds / 60)}:
            {String(Math.floor(videoSeconds % 60)).padStart(2, '0')} /{' '}
            {Math.floor(videoDuration / 60)}:
            {String(Math.floor(videoDuration % 60)).padStart(2, '0')}
          </span>
        </div>
      )}
      <button
        type="button"
        className="absolute bottom-3 right-3 z-10 grid h-9 w-9 place-items-center rounded-md bg-black/70 text-lg text-white shadow hover:bg-black/90"
        onClick={toggleFullscreen}
        aria-label={isFullscreen ? 'Quitter le plein écran' : 'Plein écran'}
        title={isFullscreen ? 'Quitter le plein écran' : 'Plein écran'}
      >
        {isFullscreen ? '⤢' : '⛶'}
      </button>
    </div>
  );
}
