import { useEffect, useMemo, useState } from 'react';
import {
  resolveOverlayLayoutGeometry,
  type FlightTelemetryLayoutItem,
  type TelemetryLayout,
  type TelemetryPipVideoSource,
} from '@dashboard-activites/overlay-layout/layout';
import {
  OverlayLayoutEditor,
  type OverlayLayoutEditorTelemetryData,
} from '@dashboard-activites/overlay-layout/editor';
import {
  TelemetrySpeedometer,
  formatTelemetryValue,
} from '@dashboard-activites/overlay-layout/telemetry';
import type {
  OverlayMetricWidget,
  OverlayWidget,
  TelemetryPoint,
  KartingSession,
  MediaVideo,
} from './api';
import { api } from './api';
import {
  getAccelerationAxisValue,
  normalizedMetricValue,
  OVERLAY_METRICS,
} from './YoutubeOverlayPreview';

type Props = {
  layout: OverlayWidget[];
  mainVideoSource: NonNullable<KartingSession['main_video_source']>;
  onMainVideoSourceChange: (
    source: NonNullable<KartingSession['main_video_source']>
  ) => void;
  telemetryPoints: TelemetryPoint[];
  saving: boolean;
  onSave: (
    layout: OverlayWidget[],
    source: NonNullable<KartingSession['main_video_source']>
  ) => Promise<void>;
  onBack: () => void;
  onToast?: (message: string) => void;
};

const metricOptions = OVERLAY_METRICS.map(({ id, label }) => ({ id, label }));
const legacyPipVideoSources = [
  'file:face',
  'youtube:face',
  'file:pilote',
  'youtube:pilote',
] as const;

function videoRole(name: string): string {
  const role = (name.split(/[\\/]/u).pop() ?? '')
    .replace(/\.[^.]+$/u, '')
    .normalize('NFKD')
    .split('')
    .filter((character) => character.charCodeAt(0) <= 0x7f)
    .join('')
    .toLowerCase()
    .replace(/[^a-z0-9]+/gu, '-')
    .replace(/^-|-$/gu, '');
  return /^[a-z0-9][a-z0-9_-]{0,47}$/u.test(role) ? role : '';
}

function genericPipVideoSource(
  source: string,
  mediaVideos: MediaVideo[]
): TelemetryPipVideoSource {
  const separator = source.indexOf(':');
  const kind = source.slice(0, separator);
  const value = source.slice(separator + 1);
  if (
    (kind !== 'file' && kind !== 'youtube') ||
    ['face', 'pilote'].includes(value) ||
    source.startsWith(`${kind}:role:`)
  ) {
    return source as TelemetryPipVideoSource;
  }
  if (value === 'vol') return `${kind}:role:arriere`;
  const media =
    kind === 'file'
      ? mediaVideos.find((video) => video.path === value)
      : mediaVideos.find((video) => video.upload?.video_id === value);
  let role = '';
  if (media) role = videoRole(media.name);
  else if (kind === 'file') role = videoRole(value ?? '');
  return role
    ? (`${kind}:role:${role}` as TelemetryPipVideoSource)
    : `${kind}:role:arriere`;
}

function isUnresolvedLegacyPipSource(
  source: string | null | undefined,
  mediaVideos: MediaVideo[]
): boolean {
  if (!source) return false;
  const separator = source.indexOf(':');
  const kind = source.slice(0, separator);
  const value = source.slice(separator + 1);
  if (
    (kind !== 'file' && kind !== 'youtube') ||
    ['face', 'pilote', 'vol'].includes(value) ||
    source.startsWith(`${kind}:role:`)
  ) {
    return false;
  }
  if (kind === 'youtube') {
    const media = mediaVideos.find(
      (video) => video.upload?.video_id === value
    );
    return !media || !videoRole(media.name);
  }
  const media = mediaVideos.find((video) => video.path === value);
  return !videoRole(media?.name ?? value);
}

function usesLegacyVideoIdentifier(source: string | null | undefined): boolean {
  if (!source) return false;
  return (
    ![
      'file:face',
      'youtube:face',
      'file:pilote',
      'youtube:pilote',
      'file:vol',
      'youtube:vol',
    ].includes(source) &&
    !source.startsWith('file:role:') &&
    !source.startsWith('youtube:role:')
  );
}

function normalizedVariant(
  metric: string,
  variant: OverlayMetricWidget['variant']
): NonNullable<OverlayMetricWidget['variant']> {
  if (variant !== 'gauge') return variant ?? 'value';
  if (metric === 'speed') return 'speedometer';
  return 'bar';
}

function metricMaximum(metricId: string) {
  const metric = OVERLAY_METRICS.find((item) => item.id === metricId);
  return metric && 'max' in metric ? metric.max : undefined;
}

function toEditorLayout(
  layout: OverlayWidget[],
  mediaVideos: MediaVideo[],
  mediaReady: boolean
): FlightTelemetryLayoutItem[] {
  return layout.map((widget) => {
    const { x, y, width, height } = resolveOverlayLayoutGeometry(widget);
    const base = {
      id: widget.id,
      x,
      y,
      width,
      height,
      visible: widget.visible,
      name: widget.name,
      fontSize: widget.size,
      color: widget.color,
      showLabel: widget.show_label,
      showUnit: widget.show_unit,
      textAlign: widget.text_align,
      transparent: widget.background === false,
      groupId: widget.group_name,
      groupName: widget.group_name,
      parentGroupId: widget.parent_group_name,
      parentGroupName: widget.parent_group_name,
    };
    if (widget.type === 'text')
      return {
        ...base,
        type: 'text',
        content: widget.content ?? '',
        textAlign: widget.text_align,
      } as FlightTelemetryLayoutItem;
    if (widget.type === 'icon')
      return {
        ...base,
        type: 'icon',
        icon: (widget.icon || 'mountain') as Extract<
          FlightTelemetryLayoutItem,
          { type: 'icon' }
        >['icon'],
      };
    if (widget.type === 'pip')
      return {
        ...base,
        type: 'pip',
        action: (widget.action || 'switch_video') as Extract<
          FlightTelemetryLayoutItem,
          { type: 'pip' }
        >['action'],
        source:
          !mediaReady && usesLegacyVideoIdentifier(widget.source)
            ? (widget.source as TelemetryPipVideoSource)
            : genericPipVideoSource(
                widget.source ?? 'file:role:arriere',
                mediaVideos
              ),
        applyOffset: widget.apply_offset,
      };
    return {
      ...base,
      type: 'widget',
      metric: widget.metric as Extract<
        FlightTelemetryLayoutItem,
        { type: 'widget' }
      >['metric'],
      valuePrefix: widget.value_prefix,
      valueAlign: widget.value_align ?? widget.text_align,
      clickAction: widget.click_action as Extract<
        FlightTelemetryLayoutItem,
        { type: 'widget' }
      >['clickAction'],
      longPressAction: widget.long_press_action as Extract<
        FlightTelemetryLayoutItem,
        { type: 'widget' }
      >['longPressAction'],
      variant: widget.variant as Extract<
        FlightTelemetryLayoutItem,
        { type: 'widget' }
      >['variant'],
    };
  });
}

function fromEditorLayout(
  layout: readonly FlightTelemetryLayoutItem[],
  originalLayout: readonly OverlayWidget[]
): OverlayWidget[] {
  return layout.map((item) => {
    const original = originalLayout.find(
      (candidate) => candidate.id === item.id
    );
    const base = {
      id: item.id,
      x: item.x,
      y: item.y,
      width: item.width,
      height: item.height,
      size: item.fontSize ?? 40,
      color: item.color ?? '#ffffff',
      visible: item.visible,
      background: item.transparent !== true,
      name: item.name,
      group_name: item.groupName ?? item.groupId,
      parent_group_name: item.parentGroupName ?? item.parentGroupId,
    };
    if (item.type === 'text')
      return {
        ...base,
        type: 'text',
        content: item.content,
        text_align: item.textAlign,
      };
    if (item.type === 'icon') return { ...base, type: 'icon', icon: item.icon };
    if (item.type === 'pip')
      return {
        ...base,
        type: 'pip',
        action:
          original?.type === 'pip' &&
          original.action === null &&
          item.action === 'switch_video'
            ? null
            : item.action,
        source:
          original?.type === 'pip' &&
          original.source === null &&
          item.source === 'file:role:arriere'
            ? null
            : (item.source ?? null),
        apply_offset: item.applyOffset,
      };
    return {
      ...base,
      type: 'widget',
      metric: item.metric,
      show_label: item.showLabel,
      show_unit: item.showUnit,
      variant: item.variant as OverlayMetricWidget['variant'],
      text_align: item.textAlign ?? item.valueAlign,
      value_prefix: item.valuePrefix,
      value_align: item.valueAlign,
      click_action: item.clickAction,
      long_press_action: item.longPressAction,
    };
  });
}

function toTelemetryData(
  points: TelemetryPoint[]
): OverlayLayoutEditorTelemetryData {
  return {
    points: points.map((point, index) => ({
      timestamp: point.timestamp ? Date.parse(point.timestamp) : index,
      lat: point.latitude ?? 0,
      lon: point.longitude ?? 0,
      elevation: point.elevation ?? 0,
      segment: 0,
      acceleration_x_g: getAccelerationAxisValue(point.values, 'x'),
      acceleration_y_g: getAccelerationAxisValue(point.values, 'y'),
      acceleration_z_g: getAccelerationAxisValue(point.values, 'z'),
      values: point.values,
    })),
    source: 'gpx',
    has_osv: false,
    enrichment_status: 'missing',
  };
}

function getKartingMetricValue(
  point: { values?: Record<string, number | string> } | null,
  metricId: string
) {
  const metric = OVERLAY_METRICS.find((item) => item.id === metricId);
  if (!metric || !point?.values) return null;
  const metricValue = normalizedMetricValue(point.values, metricId);
  if (metricValue.value == null) return null;
  return [metricValue.value, metric.unit] as [number | string, string];
}

const labels: Record<string, string> = {
  'telemetryLayout.addElement': 'Ajouter un élément',
  'telemetryLayout.addField': 'Ajouter une mesure',
  'telemetryLayout.addSpeedometer': 'Ajouter un compteur',
  'telemetryLayout.addIcon': 'Ajouter une icône',
  'telemetryLayout.addText': 'Ajouter un texte',
  'telemetryLayout.addPip': 'Ajouter un PiP vidéo',
  'telemetryLayout.widgetModels.compass': 'Compas',
  'telemetryLayout.widgetModels.bar': 'Barre de progression',
  'telemetryLayout.widgetModels.chart': 'Courbe historique',
  'telemetryLayout.widgetModels.asi': 'Indicateur de vitesse',
  'telemetryLayout.widgetModels.force_rose': 'Rose des forces',
  'telemetryLayout.telemetryElements': 'Éléments télémétriques',
  'telemetryLayout.visualElements': 'Éléments visuels',
  'telemetryLayout.hierarchy': 'Hiérarchie du layout',
  'telemetryLayout.properties': 'Propriétés de l’élément',
  'telemetryLayout.metric': 'Mesure',
  'telemetryLayout.name': 'Nom',
  'telemetryLayout.fontSize': 'Taille du texte',
  'telemetryLayout.valueAlignment': 'Alignement du texte',
  'telemetryLayout.visible': 'Visible',
  'telemetryLayout.showLabel': 'Libellé',
  'telemetryLayout.showUnit': 'Unité',
  'telemetryLayout.transparentBackground': 'Fond transparent',
  'telemetryLayout.group': 'Grouper',
  'telemetryLayout.ungroup': 'Dégrouper',
  'telemetryLayout.alignComponents': 'Aligner les composants',
  'telemetryLayout.save': 'Enregistrer',
  'telemetryLayout.saving': 'Enregistrement…',
  'telemetryLayout.export': 'Exporter',
  'telemetryLayout.import': 'Importer',
  'telemetryLayout.undo': 'Annuler',
  'telemetryLayout.copy': 'Copier',
  'telemetryLayout.paste': 'Coller',
  'telemetryLayout.fullscreen': 'Plein écran',
  'telemetryLayout.exitFullscreen': 'Quitter le plein écran',
  'telemetryLayout.backgroundImage': 'Image de fond',
  'telemetryLayout.removeBackground': 'Retirer l’image de fond',
  'telemetryLayout.reset': 'Réinitialiser',
  'telemetryLayout.loadGpx': 'Charger un fichier GPX',
  'telemetryLayout.playGpx': 'Lire',
  'telemetryLayout.pauseGpx': 'Pause',
  'telemetryLayout.selectedGroup': 'Groupe sélectionné',
  'telemetryLayout.groupName': 'Nom du groupe',
  'telemetryLayout.content': 'Texte',
  'telemetryLayout.icon': 'Icône',
  'telemetryLayout.pip': 'Vidéo intégrée',
  'telemetryLayout.mainVideoSource': 'Source vidéo principale',
  'telemetryLayout.appearance': 'Apparence',
  'telemetryLayout.layout': 'Position et taille',
  'telemetryLayout.videoSource': 'Source vidéo',
  'telemetryLayout.youtubeVol': 'Lien YouTube associé à la session',
  'telemetryLayout.fileVol': 'Fichier vidéo associé à la session',
  'telemetryLayout.pipAction': 'Action de la vidéo intégrée',
  'telemetryLayout.pipApplyOffset': 'Appliquer le décalage',
  'telemetryLayout.actionSwitchVideo': 'Changer de vidéo au clic',
  'telemetryLayout.invalidXml':
    'Le layout contient un caractère interdit par le format XML',
};

export function GlobalOverlayLayoutEditor({
  layout,
  mainVideoSource,
  onMainVideoSourceChange,
  telemetryPoints,
  saving,
  onSave,
  onBack,
  onToast,
}: Props) {
  const [mediaVideos, setMediaVideos] = useState<MediaVideo[]>([]);
  const [acknowledgedPipSources, setAcknowledgedPipSources] = useState<
    Map<string, TelemetryPipVideoSource>
  >(new Map());
  const [mediaStatus, setMediaStatus] = useState<'loading' | 'ready' | 'error'>(
    'loading'
  );
  const [mediaRetry, setMediaRetry] = useState(0);
  const editorLayout = useMemo(
    () => toEditorLayout(layout, mediaVideos, mediaStatus === 'ready'),
    [layout, mediaStatus, mediaVideos]
  );
  const requiresMediaResolution = useMemo(
    () =>
      layout.some(
        (widget) =>
          widget.type === 'pip' && usesLegacyVideoIdentifier(widget.source)
      ),
    [layout]
  );
  const canEditLayout =
    mediaStatus !== 'loading' || !requiresMediaResolution || mediaRetry > 0;
  const telemetryData = useMemo(
    () => toTelemetryData(telemetryPoints),
    [telemetryPoints]
  );
  useEffect(() => {
    let active = true;
    void api.mediaVideos().then((videos) => {
      if (active) {
        setMediaVideos(videos);
        setMediaStatus('ready');
      }
    }).catch(() => {
      if (active) {
        setMediaVideos([]);
        setMediaStatus('error');
      }
    });
    return () => { active = false; };
  }, [mediaRetry]);
  const { pipVideoSources, pipVideoSourceLabels } = useMemo(() => {
    const sources: string[] = [
      ...legacyPipVideoSources,
      'file:role:arriere',
    ];
    const labels: Record<string, string> = Object.fromEntries(
      legacyPipVideoSources.map((source) => {
        const [kind, role] = source.split(':');
        const sourceName = kind === 'file' ? 'Fichier du run' : 'YouTube du run';
        const detail = role === 'face' ? 'source vidéo' : 'source pilote historique';
        return [source, `${sourceName} · ${detail}`];
      })
    );
    labels['file:role:arriere'] = 'Fichier vidéo · arrière';
    const roles = new Map<string, { name: string; local: boolean; youtube: boolean }>();
    for (const media of mediaVideos) {
      const role = videoRole(media.name);
      if (!role) continue;
      const entry = roles.get(role) ?? {
        name: media.name.split(/[\\/]/u).pop() ?? role,
        local: false,
        youtube: false,
      };
      entry.local ||= media.local_exists;
      entry.youtube ||= media.upload?.status === 'uploaded' && Boolean(media.upload.video_id);
      roles.set(role, entry);
    }
    for (const [role, media] of roles) {
      if (media.local) {
        const source = `file:role:${role}`;
        if (!sources.includes(source)) sources.push(source);
        labels[source] = `Fichier vidéo · ${media.name.replace(/\.[^.]+$/u, '')}`;
      }
      if (media.youtube) {
        const source = `youtube:role:${role}`;
        if (!sources.includes(source)) sources.push(source);
        labels[source] = `YouTube · ${media.name.replace(/\.[^.]+$/u, '')}`;
      }
    }
    return { pipVideoSources: sources, pipVideoSourceLabels: labels };
  }, [mediaVideos]);
  const layoutQuery = useMemo(
    () => ({
      data: { layout: editorLayout as TelemetryLayout },
      isPending: false,
      isLoading: false,
    }),
    [editorLayout]
  );

  return (
    <div className="grid gap-4">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <button className="text-button" onClick={onBack}>
          ← Retour aux paramètres
        </button>
        <label className="grid max-w-xl flex-1 gap-1 text-sm font-semibold">
          <span>Vidéo principale</span>
          <select
            value={mainVideoSource}
            onChange={(event) =>
              onMainVideoSourceChange(
                event.target.value as Props['mainVideoSource']
              )
            }
          >
            <option value="auto">
              Automatique · vidéo locale puis YouTube
            </option>
            <option value="session">Vidéo embarquée du run</option>
            <option value="youtube">Source YouTube du run</option>
          </select>
        </label>
        <p className="basis-full text-xs font-normal text-[#92988c]">
          Le layout enregistre des rôles vidéo génériques. Au rendu, Karting cherche le rôle choisi dans le dossier média de la session.
        </p>
        {mediaStatus === 'loading' && (
          <output className="basis-full text-xs text-[#92988c]">
            {requiresMediaResolution
              ? 'Chargement des sources vidéo nécessaires au PiP…'
              : 'Chargement des sources vidéo…'}
          </output>
        )}
        {mediaStatus === 'error' && (
          <p role="alert" className="basis-full text-xs text-rose-300">
            {requiresMediaResolution
              ? 'Sources vidéo indisponibles. Remplace ou supprime tout ancien PiP avant d’enregistrer.'
              : 'Sources vidéo indisponibles. Les sources personnalisées ne sont pas proposées.'}{' '}
            <button
              className="underline"
              onClick={() => {
                setMediaStatus('loading');
                setMediaRetry((retry) => retry + 1);
              }}
            >
              Réessayer
            </button>
          </p>
        )}
      </header>
      {canEditLayout ? <OverlayLayoutEditor
        services={{
          showBackgroundImageControls: false,
          showFieldAppearanceControls: false,
          showGroupAppearanceControls: false,
          showMainVideoSourceSelector: false,
          pipVideoSources: pipVideoSources as TelemetryPipVideoSource[],
          pipActions: [
            {
              action: 'switch_video',
              label: 'Échanger avec la vidéo principale',
            },
          ],
          pipVideoSourceLabels,
          onPipVideoSourceChange: (id, source) => {
            setAcknowledgedPipSources((current) =>
              new Map(current).set(id, source)
            );
          },
          maxVisiblePips: 1,
          layoutQuery,
          telemetryData,
          saveLayout: {
            isPending: saving,
            isDisabled: false,
            mutateAsync: async ({ layout: nextLayout }) => {
              const unresolvedPips = [
                ...layout.filter(
                  (widget) =>
                    widget.type === 'pip' &&
                    (isUnresolvedLegacyPipSource(widget.source, mediaVideos) ||
                      (mediaStatus !== 'ready' &&
                        usesLegacyVideoIdentifier(widget.source)))
                ),
                ...nextLayout.filter(
                  (item) =>
                    item.type === 'pip' &&
                    (isUnresolvedLegacyPipSource(item.source, mediaVideos) ||
                      (mediaStatus !== 'ready' &&
                        usesLegacyVideoIdentifier(item.source)))
                ),
              ];
              const unresolvedPip = unresolvedPips.find((widget) => {
                const nextPip = nextLayout.find(
                  (item) => item.type === 'pip' && item.id === widget.id
                );
                if (nextPip?.type !== 'pip') return false;
                const nextSource = genericPipVideoSource(
                  nextPip.source ?? 'file:role:arriere',
                  mediaVideos
                );
                if (
                  mediaStatus !== 'ready' &&
                  widget.type === 'pip' &&
                  usesLegacyVideoIdentifier(widget.source)
                ) {
                  return acknowledgedPipSources.get(widget.id) !== nextSource;
                }
                return (
                  widget.type === 'pip' &&
                  (isUnresolvedLegacyPipSource(widget.source, mediaVideos) ||
                    (mediaStatus !== 'ready' &&
                      usesLegacyVideoIdentifier(widget.source)))
                ) && acknowledgedPipSources.get(widget.id) !== nextSource;
              });
              if (unresolvedPip) {
                throw new Error(
                  'Une source vidéo historique est introuvable. Choisissez un rôle vidéo disponible avant d’enregistrer.'
                );
              }
              const normalizedLayout = nextLayout.map((item) =>
                item.type === 'pip'
                  ? {
                      ...item,
                      source: genericPipVideoSource(
                        item.source ?? 'file:role:arriere',
                        mediaVideos
                      ),
                    }
                  : item
              );
              const next = fromEditorLayout(normalizedLayout, layout);
              await onSave(next, mainVideoSource);
            },
          },
          toast: {
            success: (message) => onToast?.(message),
            error: (message) => onToast?.(message),
          },
          onToast,
          parseGpxFile: async () => {
            throw new Error('GPX import is not available in Karting');
          },
          getApiErrorMessage: async (error, fallback) =>
            error instanceof Error ? error.message : fallback,
          translate: (key) =>
            labels[key] ??
            key
              .replace(/^telemetryLayout\./u, '')
              .replaceAll(/([A-Z])/gu, ' $1'),
          metricOptions,
          getMetricValue: (point, _data, metric) =>
            getKartingMetricValue(point, metric),
          renderMetricPreview: ({
            metric,
            name,
            value,
            unit,
            showUnit,
            showLabel,
            valuePrefix,
            variant,
            color,
            accelerationX,
            accelerationY,
            accelerationZ,
          }) => {
            const resolvedVariant = normalizedVariant(
              metric,
              variant as OverlayMetricWidget['variant']
            );
            const metricLabel =
              name ??
              OVERLAY_METRICS.find((item) => item.id === metric)?.label ??
              metric;
            if (resolvedVariant === 'value') {
              return (
                <div className="min-w-0">
                  {showLabel && (
                    <span className="block truncate text-[10px] font-semibold uppercase tracking-wide text-slate-300">
                      {metricLabel}
                    </span>
                  )}
                  <span
                    className="block truncate font-mono font-bold"
                    style={{ color }}
                  >
                    {valuePrefix ?? ''}
                    {formatTelemetryValue(value, '—')}
                    {showUnit && unit && (
                      <span className="ml-1 font-normal text-slate-300">
                        {unit}
                      </span>
                    )}
                  </span>
                </div>
              );
            }
            return (
              <div className="flex h-full w-full min-h-0 min-w-0 flex-col">
                {showLabel && (
                  <span
                    className="block truncate font-semibold uppercase tracking-wide text-slate-300"
                    style={{ fontSize: '0.35em' }}
                  >
                    {metricLabel}
                  </span>
                )}
                <div className="min-h-0 w-full flex-1">
                  <TelemetrySpeedometer
                    metric={metric}
                    value={value}
                    unit={unit}
                    showUnit={showUnit}
                    valuePrefix={valuePrefix}
                    variant={resolvedVariant}
                    maximum={metricMaximum(metric)}
                    accelerationX={accelerationX}
                    accelerationY={accelerationY}
                    accelerationZ={accelerationZ}
                  />
                </div>
              </div>
            );
          },
        }}
      /> : (
        <p role="status" className="text-sm text-[#92988c]">
          L’éditeur attend les informations de la médiathèque pour préserver la source du PiP existant.
        </p>
      )}
    </div>
  );
}
