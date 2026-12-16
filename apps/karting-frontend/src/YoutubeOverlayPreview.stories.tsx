import type { Meta, StoryObj } from '@storybook/react-vite';
import { TelemetryInstrument } from './YoutubeOverlayPreview';

const meta = {
  title: 'Karting/Telemetry instrument',
  component: TelemetryInstrument,
  args: {
    metricId: 'speed',
    variant: 'speedometer',
    value: '128 km/h',
    color: '#d8ff69',
  },
  decorators: [
    (Story) => (
      <div className="w-64 rounded-xl border border-white/15 bg-slate-950 p-4 text-4xl text-white">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof TelemetryInstrument>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Speedometer: Story = {};

export const RpmBar: Story = {
  args: {
    metricId: 'rpm',
    variant: 'bar',
    value: '12 400 tr/min',
    color: '#ff865e',
  },
};

export const DigitalGear: Story = {
  args: {
    metricId: 'gear',
    variant: 'digital',
    value: '4',
    color: '#d8ff69',
  },
};
