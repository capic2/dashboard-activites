import { ArrowLeft, Flag, Gauge } from 'lucide-react';
import preview from '../../../.storybook/preview';
import { expect, fn } from 'storybook/test';
import fr from '../../../../../apps/parapente-frontend/src/locales/fr/translation.json';
import {
  DEFAULT_FLIGHT_TELEMETRY_LAYOUT,
  type TelemetryLayout,
} from '../../telemetry/layout';
import { METRIC_LABELS, type MetricKey } from '../../telemetry/metrics';
import {
  OverlayLayoutEditor,
  type OverlayLayoutEditorServices,
  type OverlayLayoutEditorTelemetryData,
} from './OverlayLayoutEditor';

const labels = fr as unknown as Record<string, unknown>;

function translate(key: string) {
  const value = key.split('.').reduce<unknown>((current, part) => {
    if (!current || typeof current !== 'object') return undefined;
    return (current as Record<string, unknown>)[part];
  }, labels);

  return typeof value === 'string' ? value : key;
}

const telemetryData: OverlayLayoutEditorTelemetryData = {
  source: 'gpx+osv',
  has_osv: true,
  enrichment_status: 'ready',
  points: Array.from({ length: 48 }, (_, index) => {
    const progress = index / 47;
    return {
      timestamp: 1_700_000_000 + index * 5,
      lat: 45.1 + progress * 0.02,
      lon: 6.1 + progress * 0.025,
      elevation: 1_420 + Math.round(Math.sin(progress * Math.PI * 2) * 380),
      segment: 0,
      speed_kmh: 28 + Math.round(Math.sin(progress * Math.PI * 4) * 14),
      vario_ms: Number((Math.sin(progress * Math.PI * 6) * 2.4).toFixed(1)),
      heading_deg: Math.round(210 + progress * 90) % 360,
      distance_km: Number((progress * 18.6).toFixed(1)),
      heart_rate: 118 + Math.round(progress * 36),
      power: 180 + Math.round(Math.sin(progress * Math.PI * 2) * 80),
      g_force: Number(
        (1 + Math.abs(Math.sin(progress * Math.PI * 3)) * 0.7).toFixed(1)
      ),
    };
  }),
};

const metricValues: Record<string, [number | string, string]> = {
  altitude: [1_842, 'm'],
  speed: [38, 'km/h'],
  vario: [1.4, 'm/s'],
  distance: [18.6, 'km'],
  heading: [248, '°'],
  heart_rate: [146, 'bpm'],
  power: [236, 'W'],
  g_force: [1.4, 'G'],
  rpm: [12_450, 'tr/min'],
  lap: [8, ''],
  lap_time: ['00:48.327', ''],
};

const parapenteMetrics = Object.keys(METRIC_LABELS).map((id) => ({
  id,
  label: translate(METRIC_LABELS[id as MetricKey]),
}));

const kartingMetrics = [
  { id: 'speed', label: 'Vitesse' },
  { id: 'rpm', label: 'Régime moteur' },
  { id: 'lap', label: 'Tour' },
  { id: 'lap_time', label: 'Temps au tour' },
];

const kartingLayout: TelemetryLayout = [
  {
    id: 'speed',
    type: 'widget',
    metric: 'speed',
    x: 38.4,
    y: 21.6,
    width: 307.2,
    height: 151.2,
    visible: true,
  },
  {
    id: 'rpm',
    type: 'widget',
    metric: 'rpm',
    x: 38.4,
    y: 194.4,
    width: 307.2,
    height: 151.2,
    visible: true,
  },
  {
    id: 'lap',
    type: 'widget',
    metric: 'lap',
    x: 1440,
    y: 21.6,
    width: 230.4,
    height: 108,
    visible: true,
  },
  {
    id: 'lap-time',
    type: 'widget',
    metric: 'lap_time',
    x: 1440,
    y: 151.2,
    width: 384,
    height: 108,
    visible: true,
  },
];

function makeServices(
  layout: TelemetryLayout,
  metricOptions: readonly { id: string; label: string }[],
  saveLayout: OverlayLayoutEditorServices['saveLayout']['mutateAsync']
) {
  const services: OverlayLayoutEditorServices = {
    layoutQuery: {
      data: { layout, is_override: false },
      isPending: false,
      isLoading: false,
    },
    telemetryData,
    saveLayout: {
      isPending: false,
      mutateAsync: saveLayout,
    },
    resetLayout: { mutateAsync: () => Promise.resolve(undefined) },
    toast: { success: () => undefined, error: () => undefined },
    parseGpxFile: () => Promise.resolve(telemetryData),
    getApiErrorMessage: (_error, fallback) => Promise.resolve(fallback),
    translate,
    language: 'fr-FR',
    metricOptions,
    getMetricValue: (_point, _data, metric) => metricValues[metric] ?? null,
  };
  return services;
}

function EditorPage({
  flightId,
  karting = false,
  layoutOverride,
  saveLayout = () => Promise.resolve(undefined),
}: {
  flightId?: string;
  karting?: boolean;
  layoutOverride?: TelemetryLayout;
  saveLayout?: OverlayLayoutEditorServices['saveLayout']['mutateAsync'];
}) {
  const layout =
    layoutOverride ??
    (karting
      ? kartingLayout
      : (DEFAULT_FLIGHT_TELEMETRY_LAYOUT.map((item) =>
          Object.assign({}, item)
        ) as TelemetryLayout));
  const metrics = karting ? kartingMetrics : parapenteMetrics;
  const services = makeServices(layout, metrics, saveLayout);
  const ThemeIcon = karting ? Flag : Gauge;

  return (
    <main
      data-activity-theme={karting ? 'karting' : 'parapente'}
      className={
        karting
          ? 'dark min-h-screen bg-slate-950 text-slate-100'
          : 'min-h-screen bg-white text-slate-900'
      }
    >
      <div className="mx-auto max-w-[1500px] space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="mb-3 flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
              <button type="button" className="inline-flex items-center gap-1">
                <ArrowLeft className="h-4 w-4" />
                {translate('telemetryLayout.back')}
              </button>
            </div>
            <div className="flex items-start gap-3">
              <span
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${karting ? 'bg-accent text-accent-contrast' : 'bg-accent-soft text-accent'}`}
              >
                <ThemeIcon className="h-5 w-5" />
              </span>
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-slate-950 dark:text-white">
                  {flightId
                    ? translate('telemetryLayout.flightTitle')
                    : karting
                      ? 'Éditeur karting'
                      : translate('telemetryLayout.title')}
                </h1>
                <p className="mt-1 max-w-2xl text-sm text-slate-600 dark:text-slate-300">
                  {flightId
                    ? translate('telemetryLayout.flightDescription')
                    : translate('telemetryLayout.description')}
                </p>
              </div>
            </div>
          </div>
        </div>
        <OverlayLayoutEditor flightId={flightId} services={services} />
      </div>
    </main>
  );
}

const meta = preview.meta({
  title: 'Overlay Layout/Editor',
  component: EditorPage,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'Démonstrations du composant OverlayLayoutEditor réellement utilisé par la page de layout télémétrique de Parapente. Les services réseau sont remplacés par des données locales.',
      },
    },
  },
});

export const Parapente = meta.story({
  name: 'Parapente · éditeur réel',
  args: { karting: false },
});

export const Karting = meta.story({
  name: 'Karting · thème course',
  args: { karting: true, saveLayout: fn() },
});

Karting.test('saves the layout when the save button is clicked', async ({
  args,
  canvas,
  userEvent,
}) => {
  const saveButton = canvas.getByRole('button', { name: /enregistrer/iu });
  await userEvent.click(saveButton);
  await expect(args.saveLayout).toHaveBeenCalledOnce();
  saveButton.focus();
  await userEvent.keyboard('{Enter}');
  await expect(args.saveLayout).toHaveBeenCalledTimes(2);
  await userEvent.keyboard(' ');
  await expect(args.saveLayout).toHaveBeenCalledTimes(3);
});

export const KartingWithLegacyNullName = meta.story({
  name: 'Karting · ancien nom nul',
  args: {
    karting: true,
    layoutOverride: kartingLayout.map((item, index) =>
      index === 0
        ? ({ ...item, name: null } as unknown as (typeof item))
        : item
    ),
    saveLayout: fn(),
  },
});

KartingWithLegacyNullName.test(
  'saves layouts containing a legacy null name',
  async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: /enregistrer/iu }));
    await expect(args.saveLayout).toHaveBeenCalledOnce();
  }
);
