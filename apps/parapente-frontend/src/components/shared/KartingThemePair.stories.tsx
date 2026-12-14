import type { Meta, StoryObj } from '@storybook/react-vite';
import { TelemetryInstrument } from '../../../../karting-frontend/src/YoutubeOverlayPreview';
import { Button } from '@dashboard-parapente/core/Button/Button';
// oxlint-disable-next-line import/no-unassigned-import
import '@dashboard-parapente/design-system/themes.css';

function KartingThemePair() {
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
        gap: 16,
      }}
    >
      {(['parapente', 'karting'] as const).map((theme) => (
        <section
          key={theme}
          data-activity-theme={theme}
          style={{
            color: 'var(--ds-text)',
            background: 'var(--ds-surface)',
            borderRadius: 12,
            padding: 20,
            minHeight: 240,
          }}
        >
          <h2 style={{ margin: '0 0 18px', textTransform: 'capitalize' }}>
            {theme}
          </h2>
          <Button>Action commune</Button>
          <div
            style={{
              width: 250,
              marginTop: '0.75rem',
              borderRadius: '0.625rem',
              padding: '0.75rem',
              background: 'var(--ds-surface-muted)',
            }}
          >
            <TelemetryInstrument
              metricId="speed"
              variant="speedometer"
              value="124 km/h"
              color="currentColor"
            />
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
