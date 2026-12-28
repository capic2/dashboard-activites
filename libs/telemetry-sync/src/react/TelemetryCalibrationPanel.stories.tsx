import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import preview from '../../.storybook/preview';
import { expect } from 'storybook/test';
import { TelemetryCalibrationPanel } from './TelemetryCalibrationPanel';
import i18n from "../../.storybook/i18n";

function CalibrationExample({
  variant,
}: {
  variant: 'light' | 'dark';
}) {
  const { t } = useTranslation();
  const [offset, setOffset] = useState(-2.4);
  const [alignedTo, setAlignedTo] = useState('');

  return (
    <section
      className={`w-full max-w-md rounded-xl p-5 ${variant === 'dark' ? 'dark bg-[#11130f] text-[#e8ecdf]' : 'bg-slate-50 text-slate-950'}`}
    >
      <header className="mb-4">
        <h2 className="text-lg font-semibold">
          {t('storybook.telemetrySync.calibrationHeading')}
        </h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          {t('storybook.telemetrySync.flightVideo')}
        </p>
      </header>
      <TelemetryCalibrationPanel
        variant={variant}
        metrics={[
          {
            id: 'altitude',
            label: t('storybook.telemetrySync.altitude'),
            value: '1 842 m',
          },
          {
            id: 'speed',
            label: t('storybook.telemetrySync.speed'),
            value: '38 km/h',
          },
        ]}
        sourceTime={2538}
        telemetryDuration={3912}
        automaticOffset={12.6}
        offset={offset}
        onOffsetChange={setOffset}
        onAlign={(nextOffset) => setAlignedTo(`${nextOffset.toFixed(1)} s`)}
      />
      <p
        className="mt-3 min-h-5 text-xs text-slate-500 dark:text-slate-400"
        aria-live="polite"
      >
        {alignedTo
          ? t('storybook.telemetrySync.alignmentApplied', { offset: alignedTo })
          : t('storybook.telemetrySync.manualOffset', {
              offset: `${offset.toFixed(1)} s`,
            })}
      </p>
    </section>
  );
}

function EmptyCalibrationExample() {
  const { t } = useTranslation();
  const [offset, setOffset] = useState(0);

  return (
    <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-5 text-slate-950 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100">
      <h2 className="mb-4 text-lg font-semibold">
        {t('storybook.telemetrySync.unavailableHeading')}
      </h2>
      <TelemetryCalibrationPanel
          variant="light"
        metrics={[]}
        sourceTime={0}
        telemetryDuration={0}
        disabled
        offset={offset}
        onOffsetChange={setOffset}
        labels={{
          sectionLabel: t('storybook.telemetrySync.unavailableSection'),
          effectiveOffset: t('telemetrySync.effectiveOffset'),
          automaticOffset: t('storybook.telemetrySync.noAutomaticOffset'),
        }}
      />
      <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
        {t('storybook.telemetrySync.controlsReenable')}
      </p>
    </div>
  );
}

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

export const Default = meta.story({
  name: 'Calage',
  render: () => <CalibrationExample variant="light" />,
});
Default.test('Calage avec les boutons', async({userEvent, canvas})=> {
    await userEvent.click(canvas.getByRole('button', { name: i18n.t('telemetrySync.adjustOffset', {delta:-1 })}))
    await expect(canvas.getByText(i18n.t('storybook.telemetrySync.manualOffset', {offset: `${-3.4} s`}))).toBeInTheDocument()
    await expect(canvas.getByLabelText(i18n.t('telemetrySync.effectiveOffset'))).toHaveValue('9.2 s')

    await userEvent.click(canvas.getByRole('button', { name: i18n.t('telemetrySync.adjustOffset', {delta:-0.1 })}));
  await expect(canvas.getByText(i18n.t('storybook.telemetrySync.manualOffset', {offset: `${-3.5} s`}))).toBeInTheDocument()
    await expect(canvas.getByLabelText(i18n.t('telemetrySync.effectiveOffset'))).toHaveValue('9.1 s')

    await userEvent.click(canvas.getByRole('button', { name: i18n.t('telemetrySync.adjustOffset', {delta:0.1 })}));
    await expect(canvas.getByText(i18n.t('storybook.telemetrySync.manualOffset', {offset: `${-3.4} s`}))).toBeInTheDocument()
    await expect(canvas.getByLabelText(i18n.t('telemetrySync.effectiveOffset'))).toHaveValue('9.2 s')

    await userEvent.click(canvas.getByRole('button', { name: i18n.t('telemetrySync.adjustOffset', {delta:1 })}));
    await expect(canvas.getByText(i18n.t('storybook.telemetrySync.manualOffset', {offset: `${-2.4} s`}))).toBeInTheDocument()
    await expect(canvas.getByLabelText(i18n.t('telemetrySync.effectiveOffset'))).toHaveValue('10.2 s')
})

Default.test('Aligner', async ({userEvent, canvas})=> {
    await expect(canvas.getByRole('button', {name: i18n.t('telemetrySync.alignStart')})).toBeInTheDocument()

    await userEvent.click(canvas.getByRole('button', {name: i18n.t('telemetrySync.end')}))

    await expect(canvas.getByRole('button', {name: i18n.t('telemetrySync.alignEnd')})).toBeInTheDocument()
})

export const Light = meta.story({
    name: 'Thème light',
    render: () => <CalibrationExample variant="light"/>
})

export const Dark = meta.story({
  name: 'Thème dark',
  render: () => <CalibrationExample variant="dark" />,
});

export const Unavailable = meta.story({
  name: 'Désactivé · aucune télémétrie',
  render: () => <EmptyCalibrationExample />,
});
