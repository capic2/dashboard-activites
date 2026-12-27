import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import preview from '../../.storybook/preview';
import i18n from '../../../../apps/parapente-frontend/.storybook/i18n';
import { expect } from 'storybook/test';
import { TelemetryCalibrationPanel } from './TelemetryCalibrationPanel';

i18n.addResourceBundle(
  'fr',
  'translation',
  {
    storybook: {
      telemetrySync: {
        calibrationHeading: 'Calage de la télémétrie',
        flightVideo: 'Vol des Aiguilles · vidéo 00:42:18',
        altitude: 'Altitude',
        speed: 'Vitesse',
        alignmentApplied: 'Alignement appliqué : {{offset}}',
        manualOffset: 'Décalage manuel : {{offset}}',
        unavailableHeading: 'Télémétrie indisponible',
        unavailableSection: 'Calage désactivé',
        noAutomaticOffset: 'Aucun décalage automatique',
        controlsReenable:
          'Les contrôles se réactivent lorsque la télémétrie est chargée.',
      },
    },
  },
  true,
  true
);
i18n.addResourceBundle(
  'en',
  'translation',
  {
    storybook: {
      telemetrySync: {
        calibrationHeading: 'Telemetry calibration',
        flightVideo: 'Aiguilles flight · video 00:42:18',
        altitude: 'Altitude',
        speed: 'Speed',
        alignmentApplied: 'Alignment applied: {{offset}}',
        manualOffset: 'Manual offset: {{offset}}',
        unavailableHeading: 'Telemetry unavailable',
        unavailableSection: 'Calibration unavailable',
        noAutomaticOffset: 'No automatic offset',
        controlsReenable: 'Controls become available when telemetry is loaded.',
      },
    },
  },
  true,
  true
);

function CalibrationExample({
  variant = 'default',
}: {
  variant?: 'default' | 'dark';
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
  name: 'Calage standard',
  render: () => <CalibrationExample />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: '+0.1 s' }));
    await expect(
      canvas.getByText(
        i18n.t('storybook.telemetrySync.manualOffset', { offset: '-2.3 s' })
      )
    ).toBeInTheDocument();
  },
});

export const Karting = meta.story({
  name: 'Thème karting',
  render: () => <CalibrationExample variant="dark" />,
});

export const Unavailable = meta.story({
  name: 'Désactivé · aucune télémétrie',
  render: () => <EmptyCalibrationExample />,
});
