import { useTranslation } from 'react-i18next';
import { OverlayLayoutEditor } from '@dashboard-activites/overlay-layout/editor';
import { useFlightTelemetry } from '../../hooks/flights/useFlightTelemetry';
import { useToast } from '../../hooks/useToast';
import { getApiErrorMessage } from '../../lib/api';
import {
  useResetTelemetryLayout,
  useSaveTelemetryLayout,
  useTelemetryLayout,
} from '../../hooks/flights/useTelemetryLayout';
import { parseTelemetryGpxFile } from '../flights/details/telemetryGpxPreview';

export function TelemetryLayoutEditor({ flightId }: { flightId?: string }) {
  const { t, i18n } = useTranslation();
  const layoutQuery = useTelemetryLayout(flightId);
  const telemetryQuery = useFlightTelemetry(flightId ?? '', Boolean(flightId));
  const saveLayout = useSaveTelemetryLayout(flightId);
  const resetLayout = useResetTelemetryLayout(flightId ?? '');
  const toast = useToast();

  return (
    <OverlayLayoutEditor
      key={flightId ?? 'default'}
      flightId={flightId}
      services={{
        layoutQuery: {
          data: layoutQuery.data,
          isPending: layoutQuery.isPending,
          isLoading: layoutQuery.isLoading,
          isError: layoutQuery.isError,
          refetch: layoutQuery.refetch,
        },
        telemetryData: telemetryQuery.data,
        saveLayout: {
          isPending: saveLayout.isPending,
          mutateAsync: (document) => saveLayout.mutateAsync(document),
        },
        resetLayout: { mutateAsync: () => resetLayout.mutateAsync() },
        toast,
        parseGpxFile: parseTelemetryGpxFile,
        getApiErrorMessage: async (error, fallback) =>
          getApiErrorMessage(error, fallback),
        translate: (key) => t(key),
        language: i18n.resolvedLanguage ?? i18n.language,
      }}
    />
  );
}
