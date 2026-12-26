import type { Meta, StoryObj } from '@storybook/react-vite';
import { TelemetrySpeedometer } from '@dashboard-activites/overlay-layout/telemetry';

const meta = {
  title: 'Karting/Telemetry instrument',
  component: TelemetrySpeedometer,
  args: {
    metric: 'speed',
    variant: 'speedometer',
    value: 128,
    unit: 'km/h',
  },
  decorators: [
    (Story) => (
      <div className="w-64 rounded-xl border border-white/15 bg-slate-950 p-4 text-4xl text-white">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof TelemetrySpeedometer>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Speedometer: Story = {};

export const RpmBar: Story = {
  args: {
    metric: 'rpm',
    variant: 'bar',
    value: 12400,
    unit: 'tr/min',
  },
};

export const DigitalGear: Story = {
  args: {
    metric: 'gear',
    variant: 'digital',
    value: 4,
    unit: '',
  },
};
