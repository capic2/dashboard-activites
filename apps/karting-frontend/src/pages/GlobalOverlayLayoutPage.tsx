import type { GlobalOverlayLayout, TelemetryPoint } from '../api';
import type { OverlayWidget } from '../api';
import { GlobalOverlayLayoutEditor } from '../GlobalOverlayLayoutEditor';

type Props = {
  layout: GlobalOverlayLayout;
  telemetryPoints: TelemetryPoint[];
  sessionId?: string | null;
  sessionVideoPath?: string | null;
  sessionYoutubeSourceUrl?: string | null;
  loading: boolean;
  error: string;
  saving: boolean;
  onRetry: () => void;
  onLayoutChange: (layout: OverlayWidget[]) => void;
  onMainVideoSourceChange: (source: NonNullable<GlobalOverlayLayout['main_video_source']>) => void;
  onSave: (layout: OverlayWidget[], source: NonNullable<GlobalOverlayLayout['main_video_source']>) => Promise<void>;
  onBack: () => void;
  onToast: (message: string) => void;
};

export function GlobalOverlayLayoutPage({ layout, telemetryPoints, sessionId, sessionVideoPath, sessionYoutubeSourceUrl, loading, error, saving, onRetry, onLayoutChange, onMainVideoSourceChange, onSave, onBack, onToast }: Props) {
  return <div className="content-wrap">
    <button className="text-button mb-4" onClick={onBack}>← Retour aux paramètres</button>
    {loading ? <p role="status">Chargement du layout global…</p> : error
      ? <div role="alert" className="grid gap-3"><p>Chargement du layout global impossible : {error}</p><button className="secondary small w-fit" onClick={onRetry}>Réessayer</button></div>
      : <GlobalOverlayLayoutEditor
        layout={layout.overlay_layout}
        onLayoutChange={onLayoutChange}
        mainVideoSource={layout.main_video_source}
        onMainVideoSourceChange={onMainVideoSourceChange}
        telemetryPoints={telemetryPoints}
        sessionId={sessionId}
        sessionVideoPath={sessionVideoPath}
        sessionYoutubeSourceUrl={sessionYoutubeSourceUrl}
        saving={saving}
        onSave={onSave}
        onBack={onBack}
        onToast={onToast}
      />}
  </div>;
}
