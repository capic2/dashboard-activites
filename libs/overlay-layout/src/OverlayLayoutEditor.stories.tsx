import preview from '../.storybook/preview';
import { OverlayLayoutReader } from './OverlayLayoutReader';
import type { OverlayLayoutElement } from './layoutGeometry';

interface EditorMetric extends OverlayLayoutElement {
  label: string;
  value: string;
  unit?: string;
  color: string;
}

interface OverlayEditorStoryProps {
  activity: 'parapente' | 'karting';
  title: string;
  subtitle: string;
  accent: string;
  metrics: readonly EditorMetric[];
  scenery: string;
}

const parapenteMetrics: EditorMetric[] = [
  {
    id: 'altitude',
    label: 'Altitude',
    value: '1 842',
    unit: 'm',
    color: '#b7ef72',
    x: 54,
    y: 58,
    width: 310,
    height: 132,
  },
  {
    id: 'speed',
    label: 'Vitesse',
    value: '38',
    unit: 'km/h',
    color: '#6ed9f4',
    x: 54,
    y: 210,
    width: 310,
    height: 132,
  },
  {
    id: 'flight-time',
    label: 'Temps de vol',
    value: '00:42:18',
    color: '#ffd36e',
    x: 1556,
    y: 58,
    width: 310,
    height: 132,
  },
];

const kartingMetrics: EditorMetric[] = [
  {
    id: 'speed',
    label: 'Vitesse',
    value: '124',
    unit: 'km/h',
    color: '#d8ff69',
    x: 54,
    y: 806,
    width: 350,
    height: 220,
  },
  {
    id: 'rpm',
    label: 'Régime moteur',
    value: '12 450',
    unit: 'tr/min',
    color: '#d8ff69',
    x: 426,
    y: 850,
    width: 390,
    height: 176,
  },
  {
    id: 'lap',
    label: 'Tour',
    value: '08',
    color: '#f5f7ef',
    x: 1566,
    y: 58,
    width: 300,
    height: 110,
  },
  {
    id: 'lap-time',
    label: 'Temps au tour',
    value: '00:48.327',
    color: '#d8ff69',
    x: 1512,
    y: 184,
    width: 354,
    height: 110,
  },
];

function OverlayEditorStory({
  activity,
  title,
  subtitle,
  accent,
  metrics,
  scenery,
}: OverlayEditorStoryProps) {
  const selectedMetric = metrics[0];

  return (
    <main
      data-activity-theme={activity}
      style={{
        minHeight: '100vh',
        padding: 'clamp(16px, 3vw, 36px)',
        boxSizing: 'border-box',
        color: '#edf2f2',
        background: '#10151b',
        fontFamily: 'ui-sans-serif, system-ui, sans-serif',
      }}
    >
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 20,
          margin: '0 auto 20px',
          maxWidth: 1480,
        }}
      >
        <div>
          <div
            style={{
              color: accent,
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: '0.14em',
              textTransform: 'uppercase',
            }}
          >
            {activity === 'parapente' ? 'Vol libre' : 'Piste'} · Éditeur
          </div>
          <h1 style={{ margin: '6px 0 0', fontSize: 'clamp(22px, 3vw, 32px)' }}>
            {title}
          </h1>
          <p style={{ margin: '6px 0 0', color: '#9da9b0', fontSize: 14 }}>
            {subtitle}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" style={buttonStyle}>
            Annuler
          </button>
          <button
            type="button"
            style={{ ...buttonStyle, borderColor: accent, color: accent }}
          >
            Enregistrer
          </button>
        </div>
      </header>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1fr) minmax(230px, 280px)',
          gap: 16,
          maxWidth: 1480,
          margin: '0 auto',
        }}
      >
        <section
          aria-label={`Canevas vidéo ${activity}`}
          style={{
            minWidth: 0,
            padding: 14,
            border: '1px solid #29343c',
            borderRadius: 16,
            background: '#171e25',
          }}
        >
          <div
            style={{
              position: 'relative',
              width: '100%',
              aspectRatio: '16 / 9',
              overflow: 'hidden',
              borderRadius: 10,
              background: scenery,
              boxShadow: '0 16px 48px #0008',
            }}
          >
            <div
              aria-hidden="true"
              style={{
                position: 'absolute',
                inset: 0,
                backgroundImage:
                  'linear-gradient(#ffffff12 1px, transparent 1px), linear-gradient(90deg, #ffffff12 1px, transparent 1px)',
                backgroundSize: '10% 10%',
              }}
            />
            <OverlayLayoutReader
              layout={metrics}
              className="overlay-layout-reader"
              renderItem={(item) => (
                <div
                  style={{
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    boxSizing: 'border-box',
                    padding: '1.2cqw 1.5cqw',
                    border:
                      item.id === selectedMetric.id
                        ? `2px solid ${accent}`
                        : `1px solid ${item.color}66`,
                    borderRadius: 12,
                    background: '#071018d9',
                    color: '#f6f8f6',
                    fontFamily: 'ui-sans-serif, system-ui, sans-serif',
                    boxShadow:
                      item.id === selectedMetric.id
                        ? `0 0 0 3px ${accent}44`
                        : '0 8px 20px #0005',
                  }}
                >
                  <span
                    style={{
                      color: item.color,
                      fontSize: 'clamp(9px, 1.15cqw, 15px)',
                      fontWeight: 700,
                      letterSpacing: '0.12em',
                      textTransform: 'uppercase',
                    }}
                  >
                    {item.label}
                  </span>
                  <strong
                    style={{
                      marginTop: 6,
                      fontSize: 'clamp(18px, 2.8cqw, 36px)',
                    }}
                  >
                    {item.value}{' '}
                    {item.unit && (
                      <small style={{ fontSize: '0.55em', fontWeight: 500 }}>
                        {item.unit}
                      </small>
                    )}
                  </strong>
                  {activity === 'karting' && item.id === 'rpm' && (
                    <span
                      aria-hidden="true"
                      style={{
                        height: 5,
                        marginTop: 8,
                        borderRadius: 5,
                        background:
                          'linear-gradient(90deg, #d8ff69 78%, #d8ff6940 78%)',
                      }}
                    />
                  )}
                </div>
              )}
            />
            <div
              style={{
                position: 'absolute',
                left: '50%',
                top: '50%',
                width: 10,
                height: 10,
                border: `1px solid ${accent}`,
                borderRadius: '50%',
                transform: 'translate(-50%, -50%)',
                boxShadow: `0 0 0 1px #0008, 0 0 14px ${accent}99`,
              }}
            />
          </div>
          <footer
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              gap: 12,
              marginTop: 12,
              color: '#9da9b0',
              fontSize: 12,
            }}
          >
            <span>1920 × 1080 · aperçu 16:9</span>
            <span>Zoom 60%</span>
          </footer>
        </section>

        <aside
          style={{
            display: 'grid',
            alignContent: 'start',
            gap: 16,
            padding: 18,
            border: '1px solid #29343c',
            borderRadius: 16,
            background: '#171e25',
            color: '#dfe6e8',
          }}
        >
          <section>
            <h2 style={panelHeadingStyle}>Éléments du layout</h2>
            <ul
              style={{
                display: 'grid',
                gap: 6,
                margin: 0,
                padding: 0,
                listStyle: 'none',
              }}
            >
              {metrics.map((metric) => (
                <li
                  key={metric.id}
                  style={{
                    padding: '9px 10px',
                    borderRadius: 8,
                    border:
                      metric.id === selectedMetric.id
                        ? `1px solid ${accent}88`
                        : '1px solid transparent',
                    background:
                      metric.id === selectedMetric.id
                        ? `${accent}18`
                        : '#11171d',
                    color: metric.id === selectedMetric.id ? accent : '#c2cbd0',
                    fontSize: 13,
                  }}
                >
                  {metric.label}
                </li>
              ))}
            </ul>
          </section>
          <section>
            <h2 style={panelHeadingStyle}>Propriétés</h2>
            <div style={{ display: 'grid', gap: 10, fontSize: 12 }}>
              <Property label="Élément" value={selectedMetric.label} />
              <Property
                label="Position"
                value={`X ${selectedMetric.x} · Y ${selectedMetric.y}`}
              />
              <Property
                label="Dimensions"
                value={`${selectedMetric.width} × ${selectedMetric.height}`}
              />
              <Property label="Couleur" value={selectedMetric.color} />
            </div>
          </section>
        </aside>
      </div>
    </main>
  );
}

function Property({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
      <span style={{ color: '#89969d' }}>{label}</span>
      <strong style={{ fontWeight: 600, textAlign: 'right' }}>{value}</strong>
    </div>
  );
}

const buttonStyle = {
  padding: '9px 13px',
  border: '1px solid #3b4851',
  borderRadius: 8,
  background: '#202a32',
  color: '#eaf0f2',
  font: 'inherit',
  fontSize: 13,
};

const panelHeadingStyle = {
  margin: '0 0 10px',
  color: '#eef3f4',
  fontSize: 13,
  fontWeight: 700,
};

const meta = preview.meta({
  title: 'Overlay Layout/Editors',
  component: OverlayEditorStory,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'Editor previews that demonstrate shared overlay placement for both activity themes.',
      },
    },
  },
});

export const ParapenteEditor = meta.story({
  name: 'Parapente editor',
  args: {
    activity: 'parapente',
    title: 'Éditeur de télémétrie',
    subtitle: 'Composez les instruments affichés sur la vidéo de vol.',
    accent: '#b7ef72',
    metrics: parapenteMetrics,
    scenery:
      'linear-gradient(160deg, #5e9db5 0%, #b8d5c8 44%, #587a64 45%, #203c36 100%)',
  },
});

export const KartingEditor = meta.story({
  name: 'Karting editor',
  args: {
    activity: 'karting',
    title: 'Overlay dynamique',
    subtitle: 'Placez les données MyChron sur la vidéo embarquée.',
    accent: '#d8ff69',
    metrics: kartingMetrics,
    scenery:
      'linear-gradient(165deg, #738079 0%, #303b37 34%, #171a17 35%, #090b09 100%)',
  },
});
