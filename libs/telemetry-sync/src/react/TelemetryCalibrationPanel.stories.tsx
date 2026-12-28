import preview from '../../.storybook/preview';
import { expect, fn } from 'storybook/test';
import {
  TelemetryCalibrationPanel,
  type TelemetryCalibrationPanelProps,
} from './TelemetryCalibrationPanel';
import i18n from '../../.storybook/i18n';

const metrics = [
  {
    id: 'altitude',
    label: i18n.t('storybook.telemetrySync.altitude'),
    value: '1 842 m',
  },
  {
    id: 'speed',
    label: i18n.t('storybook.telemetrySync.speed'),
    value: '38 km/h',
  },
];

const meta = preview.meta({
  title: 'Telemetry Sync/TelemetryCalibrationPanel',
  component: TelemetryCalibrationPanel,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component: 'Panneau partagé de lecture et de calage de la télémétrie.',
      },
    },
  },
});

const defaultArgs: TelemetryCalibrationPanelProps = {
  variant: 'light',
  metrics,
  sourceTime: 2538,
  telemetryDuration: 3912,
  automaticOffset: 12.6,
  offset: -2.4,
  onOffsetChange: fn(),
  onAlign: fn(),
};

export const Default = meta.story({
  name: 'Calage',
  args: defaultArgs,
});
Default.test('Ajuster le décalage', async ({ userEvent, canvas, args }) => {
  await userEvent.click(
    canvas.getByRole('button', {
      name: i18n.t('telemetrySync.adjustOffset', { delta: -1 }),
    })
  );

  await expect(args.onOffsetChange).toHaveBeenCalledWith(-3.4);
});

Default.test('Aligner la télémétrie', async ({ userEvent, canvas, args }) => {
  await expect(
    canvas.getByRole('button', { name: i18n.t('telemetrySync.alignStart') })
  ).toBeInTheDocument();

  await userEvent.click(
    canvas.getByRole('button', { name: i18n.t('telemetrySync.end') })
  );
  await userEvent.click(
    canvas.getByRole('button', { name: i18n.t('telemetrySync.alignEnd') })
  );

  await expect(args.onAlign).toHaveBeenCalledWith(-1386.6);
});

export const Light = meta.story({
  name: 'Thème light',
  args: {
    ...defaultArgs,
    variant: 'light',
    onOffsetChange: fn(),
    onAlign: fn(),
  },
});

export const Dark = meta.story({
  name: 'Thème dark',
  args: {
    ...defaultArgs,
    variant: 'dark',
    onOffsetChange: fn(),
    onAlign: fn(),
  },
});

export const Unavailable = meta.story({
  name: 'Désactivé · aucune télémétrie',
  args: {
    variant: 'light',
    metrics: [],
    sourceTime: 0,
    telemetryDuration: 0,
    disabled: true,
    offset: 0,
    onOffsetChange: fn(),
    labels: {
      sectionLabel: i18n.t('storybook.telemetrySync.unavailableSection'),
      effectiveOffset: i18n.t('telemetrySync.effectiveOffset'),
      automaticOffset: i18n.t('storybook.telemetrySync.noAutomaticOffset'),
    },
  },
});
Unavailable.test(
  'Désactiver les contrôles sans télémétrie',
  async ({ userEvent, canvas, args }) => {
    const adjustButton = canvas.getByRole('button', {
      name: i18n.t('telemetrySync.adjustOffset', { delta: -1 }),
    });

    await expect(adjustButton).toBeDisabled();
    await userEvent.click(adjustButton);

    await expect(args.onOffsetChange).not.toHaveBeenCalled();
  }
);
