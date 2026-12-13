import type { Meta, StoryObj } from '@storybook/react-vite';
import { TelemetryInstrument } from '../../../../karting-frontend/src/YoutubeOverlayPreview';
import { ActivityButton } from '@dashboard-activites/activity-ui/ActivityButton';
// oxlint-disable-next-line import/no-unassigned-import
import '@dashboard-activites/activity-ui/themes.css';

function KartingThemePair() {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 16 }}>
      {(['parapente', 'karting'] as const).map((theme) => (
        <section
          key={theme}
          data-activity-theme={theme}
          className="activity-surface"
          style={{ borderRadius: 12, padding: 20, minHeight: 240 }}
        >
          <h2 style={{ margin: '0 0 18px', textTransform: 'capitalize' }}>{theme}</h2>
          <ActivityButton>Action commune</ActivityButton>
          <div className="activity-instrument-surface" style={{ width: 250 }}>
            <TelemetryInstrument metricId="speed" variant="speedometer" value="124 km/h" color="currentColor" />
          </div>
        </section>
      ))}
    </div>
  );
}

const meta = {
  title: 'Shared/Activity themes',
  component: KartingThemePair,
  parameters: { layout: 'padded' },
} satisfies Meta<typeof KartingThemePair>;

export default meta;
type Story = StoryObj<typeof meta>;
export const ParapenteAndKarting: Story = {};
