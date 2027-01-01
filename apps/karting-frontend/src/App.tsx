import type React from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from '@tanstack/react-router';
import {
  Activity, ArrowDownToLine, Check, ChevronDown, Clapperboard, Film, Gauge, LoaderCircle, Play,
  Settings2, SquarePlay, Upload, X, Zap,
} from 'lucide-react';
import { api, type AppVersion, type KartingSession, type OverlayMetricWidget, type OverlayWidget } from './api';
import { DEFAULT_OVERLAY_LAYOUT, OVERLAY_METRICS, YoutubeOverlayPreview } from './YoutubeOverlayPreview';
import { TelemetryCalibrationPanel } from '@dashboard-activites/telemetry-sync/react';
import type { GlobalOverlayLayout } from './api';
import { createTelemetryPipLayout } from '@dashboard-activites/overlay-layout/layout';
import { MediaWorkflow } from './MediaWorkflow';
import { AppUpdateBanner, isNewerVersion, Login, VersionBadge, ArrowRightIcon } from './components/common/AppChrome';
import { SessionDetails } from './components/sessions/SessionDetails';
import { SessionSummary } from './components/sessions/SessionSummary';
import { displayTelemetryValue } from './components/sessions/telemetryDisplay';
import { SessionLibrary } from './components/sessions/SessionLibrary';
import { SettingsPage } from './pages/SettingsPage';
import { GlobalOverlayLayoutPage } from './pages/GlobalOverlayLayoutPage';
import { KartingSidebar } from './components/common/KartingSidebar';
import { WorkspaceHeader } from './components/common/WorkspaceHeader';
import { appPathForView, appViewFromPath, type AppView } from './app/navigation';
import { kartingResources } from './i18n/resources';
const isBusy = (session: KartingSession) => ['queued', 'processing'].includes(session.render_status) || ['queued', 'uploading'].includes(session.youtube_status);

function SessionProgress({ session, globalLayout }: { session: KartingSession; globalLayout: GlobalOverlayLayout }) {
  const stages = [
    { label: 'Run importé', complete: Boolean(session.csv_path) },
    { label: 'Données associées', complete: Boolean(session.csv_path && session.osv_paths.length) },
    { label: 'Vidéo préparée', complete: Boolean((session.video_path || session.youtube_source_url) && (session.overlay_layout?.length || globalLayout.overlay_layout.length)) },
    { label: 'Rendu prêt', complete: session.render_status === 'completed' && Boolean(session.output_url) },
  ];
  let activeIndex = stages.findIndex(stage => !stage.complete);
  if (activeIndex < 0) activeIndex = stages.length;
  const completedCount = stages.filter(stage => stage.complete).length;
  const progressFill = completedCount > 0 ? (completedCount - 1) / (stages.length - 1) : 0;
  const renderFailed = session.render_status === 'failed';
  const renderInProgress = ['queued', 'processing'].includes(session.render_status);
  const renderStateLabel = renderFailed
    ? 'Rendu en échec'
    : renderInProgress
      ? (session.render_status === 'queued' ? 'Rendu en attente' : `Rendu en cours · ${session.render_progress}%`)
      : stages[3].complete
        ? 'Rendu terminé'
        : session.render_status === 'cancelled'
          ? 'Rendu annulé'
          : 'Préparation';

  return <section className="run-progress" aria-label="Progression de la session">
    <div className="run-progress-heading">
      <div><h2>{session.title.replaceAll('_', ' ')}</h2><p>{session.track || 'Circuit à renseigner'} <span>·</span> {session.run_at ? new Date(session.run_at).toLocaleDateString('fr-FR', { dateStyle: 'long' }) : 'Date à renseigner'}</p></div>
      <span className={`run-state${renderFailed ? ' is-error' : ''}`} role="status">{renderStateLabel}</span>
    </div>
    <ol className="run-progress-steps" style={{ '--progress': String(progressFill) } as React.CSSProperties}>
      {stages.map((stage, index) => {
        const state = stage.complete ? 'complete' : index === activeIndex ? 'active' : 'pending';
        return <li className={`run-progress-step is-${state}${renderFailed && index === activeIndex ? ' is-error' : ''}`} key={stage.label} aria-current={index === activeIndex ? 'step' : undefined}>
          <span className="run-progress-marker" aria-hidden="true">{stage.complete ? '✓' : index + 1}</span>
          <span className="run-progress-label">{stage.label}</span>
        </li>;
      })}
    </ol>
  </section>;
}

function App() {
  const routerLocation = useLocation();
  const navigate = useNavigate();
  const activeView = appViewFromPath(routerLocation.pathname);
  const [user, setUser] = useState<string | null>(null);
  const [sessions, setSessions] = useState<KartingSession[]>([]);
  const [gpxCandidates, setGpxCandidates] = useState<{ path: string; name: string }[]>([]);
  const [gpxCandidatesLoading, setGpxCandidatesLoading] = useState(false);
  const [gpxSourceSaving, setGpxSourceSaving] = useState(false);
  const [exportStarting, setExportStarting] = useState(false);
  const sessionOperation = useRef<'gpx' | 'export' | null>(null);
  const gpxRevision = useRef(new Map<string, number>());
  const loadRevision = useRef(0);
  const loadInFlight = useRef<Promise<void> | null>(null);
  const queuedLoad = useRef<Promise<void> | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selectedIdRef = useRef<string | null>(selectedId);
  const previousSessionIdRef = useRef<string | null>(null);
  const sessionsRef = useRef(sessions);
  selectedIdRef.current = selectedId;
  sessionsRef.current = sessions;
  const [connected, setConnected] = useState(false);
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [importBusy, setImportBusy] = useState(false);
  const csvInput = useRef<HTMLInputElement>(null);
  const cookieInput = useRef<HTMLInputElement>(null);
  const sessionLayoutLoadedKey = useRef<string | null>(null);
  const globalSaveInFlight = useRef<Promise<GlobalOverlayLayout> | null>(null);
  const videoOverlaySaveInFlight = useRef(false);
  const sessionLayoutRemovalInFlight = useRef<string | null>(null);
  const sessionLayoutLoadRevision = useRef(0);
  const globalSaveRevision = useRef(0);
  const [youtubeSourceUrl, setYoutubeSourceUrl] = useState('');
  const [calibrationStepCollapsed, setCalibrationStepCollapsed] = useState(false);
  const calibrationStepContentRef = useRef<HTMLDivElement>(null);
  const calibrationStepSummaryRef = useRef<HTMLButtonElement>(null);
  const [mainVideoSource, setMainVideoSource] = useState<NonNullable<KartingSession['main_video_source']>>('auto');
  const [layoutScope, setLayoutScope] = useState<'global' | 'session'>('global');
  const [globalOverlayLayout, setGlobalOverlayLayout] = useState<GlobalOverlayLayout>({ layout_id: 'layout_karting_1080.xml', overlay_layout: DEFAULT_OVERLAY_LAYOUT.map(widget => ({ ...widget })), main_video_source: 'auto' });
  const [globalLayoutDraft, setGlobalLayoutDraft] = useState<GlobalOverlayLayout>({ layout_id: 'layout_karting_1080.xml', overlay_layout: DEFAULT_OVERLAY_LAYOUT.map(widget => ({ ...widget })), main_video_source: 'auto' });
  const [globalLayoutLoading, setGlobalLayoutLoading] = useState(true);
  const [globalLayoutLoadError, setGlobalLayoutLoadError] = useState('');
  const [globalLayoutRetry, setGlobalLayoutRetry] = useState(0);
  const [sessionLayoutLoading, setSessionLayoutLoading] = useState(false);
  const [sessionLayoutLoadError, setSessionLayoutLoadError] = useState('');
  const [sessionLayoutReady, setSessionLayoutReady] = useState(false);
  const [sessionGlobalLayoutReady, setSessionGlobalLayoutReady] = useState(false);
  const [sessionLayoutRetry, setSessionLayoutRetry] = useState(0);
  const [overlayOffset, setOverlayOffset] = useState('0');
  const [layoutId, setLayoutId] = useState('layout_karting_1080.xml');
  const [overlayLayout, setOverlayLayout] = useState<OverlayWidget[]>(DEFAULT_OVERLAY_LAYOUT.map(widget => ({ ...widget })));
  const [telemetryPoints, setTelemetryPoints] = useState<import('./api').TelemetryPoint[]>([]);
  const [telemetryError, setTelemetryError] = useState('');
  const [previewValues, setPreviewValues] = useState<Record<string, number | string>>({});
  const [previewVideoSeconds, setPreviewVideoSeconds] = useState(0);
  const [layoutEditorOpen, setLayoutEditorOpen] = useState(false);
  const [selectedWidgetId, setSelectedWidgetId] = useState<string | null>(null);
  const [savingOverlay, setSavingOverlay] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadSourceUrl, setUploadSourceUrl] = useState<string | null>(null);
  const [youtubeTitle, setYoutubeTitle] = useState('');
  const [youtubeDescription, setYoutubeDescription] = useState('');
  const [youtubePrivacy, setYoutubePrivacy] = useState('unlisted');
  const [loading, setLoading] = useState(true);
  const [appVersion, setAppVersion] = useState<AppVersion | null>(null);
  const [availableVersion, setAvailableVersion] = useState<string | null>(null);
  const initialVersionRef = useRef<string | null>(null);
  const activeSessionTab = routerLocation.search.tab === 'media' ? 'video' : 'summary';
  const activeSessionTabRef = useRef(activeSessionTab);
  const activeViewRef = useRef(activeView);
  activeViewRef.current = activeView;
  activeSessionTabRef.current = activeSessionTab;
  const setActiveView = (view: AppView) => {
    const path = appPathForView(view);
    if (routerLocation.pathname !== path) void navigate({ to: path, search: previous => ({ ...previous, tab: previous.tab ?? 'summary', youtube: previous.youtube }) });
  };
  const setActiveSessionTab = (tab: 'summary' | 'video') => {
    void navigate({ to: routerLocation.pathname, search: { ...routerLocation.search, tab: tab === 'video' ? 'media' : 'summary', youtube: routerLocation.search.youtube } });
  };
  const selected = sessions.find(item => item.id === selectedId) ?? sessions[0] ?? null;
  const calibrationStepComplete = Boolean(selected?.youtube_source_url?.trim());

  function applySessionResponse(updated: KartingSession, startedGpxRevision?: number, preserveGpx = false, preserveUnrelated = false) {
    setSessions(rows => rows.map(row => {
      if (row.id !== updated.id) return row;
      const gpxChangedWhileSaving = startedGpxRevision !== undefined
        && (gpxRevision.current.get(updated.id) ?? 0) !== startedGpxRevision;
      if (preserveUnrelated) {
        return {
          ...row,
          gpx_path: updated.gpx_path,
          render_status: updated.render_status,
          render_progress: updated.render_progress,
          render_message: updated.render_message,
          output_url: updated.output_url,
        };
      }
      if (gpxChangedWhileSaving) {
        return {
          ...updated,
          gpx_path: row.gpx_path,
          render_status: row.render_status,
          render_progress: row.render_progress,
          render_message: row.render_message,
          output_url: row.output_url,
        };
      }
      return preserveGpx ? { ...updated, gpx_path: row.gpx_path } : updated;
    }));
  }

  useEffect(() => {
    if (!calibrationStepComplete) setCalibrationStepCollapsed(false);
    else if (!calibrationStepContentRef.current?.contains(document.activeElement)) setCalibrationStepCollapsed(true);
  }, [calibrationStepComplete, selected?.id]);

  function applyGlobalSettingsToCurrentSession(global: GlobalOverlayLayout) {
    const currentSelected = sessionsRef.current.find(item => item.id === selectedIdRef.current) ?? null;
    const hasSessionLayout = Boolean(currentSelected?.overlay_layout?.length);
    if (!hasSessionLayout) {
      setLayoutId(global.layout_id);
      setOverlayLayout(global.overlay_layout.map(widget => ({ ...widget })));
    }
    if (!currentSelected || currentSelected.main_video_source === null) {
      setMainVideoSource(global.main_video_source);
    }
    if (currentSelected) {
      setLayoutScope(hasSessionLayout || currentSelected.main_video_source !== null ? 'session' : 'global');
    }
  }
  const handleCalibrationTelemetry = useCallback((values: Record<string, number | string>, seconds: number) => { setPreviewValues(values); setPreviewVideoSeconds(seconds); }, []);
  const handlePreviewTelemetry = useCallback((values: Record<string, number | string>) => setPreviewValues(values), []);
  const firstTelemetryTimestamp = telemetryPoints[0]?.timestamp;
  const lastTelemetryTimestamp = telemetryPoints[telemetryPoints.length - 1]?.timestamp;
  const telemetryDuration = firstTelemetryTimestamp && lastTelemetryTimestamp
    ? Math.max(0, (Date.parse(lastTelemetryTimestamp) - Date.parse(firstTelemetryTimestamp)) / 1000)
    : 0;

  useEffect(() => {
    if (!layoutEditorOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setLayoutEditorOpen(false);
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [layoutEditorOpen]);

  const load = useCallback((isPoll = false): Promise<void> => {
    if (loadInFlight.current) {
      if (isPoll) return loadInFlight.current;
      if (queuedLoad.current) return queuedLoad.current;
      const current = loadInFlight.current;
      const followUp = current.then(() => {
        if (queuedLoad.current === followUp) queuedLoad.current = null;
        return load();
      });
      queuedLoad.current = followUp;
      return followUp;
    }
    const requestRevision = ++loadRevision.current;
    const gpxRevisions = new Map(gpxRevision.current);
    const request = (async () => {
      try {
        const [rows, youtube] = await Promise.all([api.sessions(), api.youtube()]);
        if (requestRevision !== loadRevision.current) return;
        setSessions(currentRows => rows.map(row => {
          const startedAt = gpxRevisions.get(row.id) ?? 0;
          const changedDuringRequest = (gpxRevision.current.get(row.id) ?? 0) !== startedAt;
          const current = currentRows.find(currentRow => currentRow.id === row.id);
          return changedDuringRequest && current ? {
            ...row,
            gpx_path: current.gpx_path,
            render_status: current.render_status,
            render_progress: current.render_progress,
            render_message: current.render_message,
            output_url: current.output_url,
          } : row;
        }));
        setConnected(youtube.connected);
        setSelectedId(current => current && rows.some(row => row.id === current) ? current : rows[0]?.id ?? null);
      } catch (e) {
        if ((e as Error).message.includes('Connexion') || (e as Error).message.includes('Session expirée')) setUser(null);
        else setToast((e as Error).message);
      } finally { setLoading(false); }
    })();
    loadInFlight.current = request;
    void request.finally(() => {
      if (loadInFlight.current === request) loadInFlight.current = null;
    });
    return request;
  }, []);

  useEffect(() => {
    let active = true;
    const checkVersion = () => api.version().then(version => {
      if (!active) return;
      initialVersionRef.current ??= version.version;
      setAppVersion(version);
      setAvailableVersion(
        isNewerVersion(version.version, initialVersionRef.current)
          ? version.version
          : null
      );
    }).catch(() => {
      if (active) setAppVersion(null);
    });
    void checkVersion();
    const timer = window.setInterval(checkVersion, 30_000);
    return () => { active = false; window.clearInterval(timer); };
  }, []);

  useEffect(() => {
    api.me().then(result => { setUser(result.email); load(); }).catch(() => { setUser(null); setLoading(false); });
  }, [load]);

  useEffect(() => {
    if (!user) return;
    const timer = window.setInterval(() => { if (sessions.some(isBusy)) load(true); }, 2500);
    return () => window.clearInterval(timer);
  }, [user, sessions, load]);

  useEffect(() => {
    if (previousSessionIdRef.current && selected && previousSessionIdRef.current !== selected.id) {
      setActiveSessionTab('summary');
    }
    previousSessionIdRef.current = selected?.id ?? null;
    setGpxCandidates([]);
    if (!selected) {
      setGpxCandidatesLoading(false);
      return;
    }
    let active = true;
    setGpxCandidatesLoading(true);
    api.candidates(selected.id).then(async found => {
      if (active) setGpxCandidates(found.gpxs);
      if (active && !selected.osv_paths.length && found.osvs[0]) {
        const startedGpxRevision = gpxRevision.current.get(selected.id) ?? 0;
        const updated = await api.sources(selected.id, {
          video_path: selected.video_path,
          osv_paths: [found.osvs[0].path],
          csv_path: selected.csv_path,
        });
        applySessionResponse(updated, startedGpxRevision);
      }
    }).catch(e => { if (active) setToast((e as Error).message); })
      .finally(() => { if (active) setGpxCandidatesLoading(false); });
    setYoutubeTitle(selected.youtube_title || selected.title);
    setYoutubeSourceUrl(selected.youtube_source_url || '');
    setOverlayOffset(String(selected.gpx_offset_seconds ?? 0));
    return () => { active = false; };
  }, [selectedId, selected?.id]);

  useEffect(() => {
    if (!selected || activeView === 'global-layout') return;
    const loadKey = `${selected.id}:${sessionLayoutRetry}`;
    if (sessionLayoutLoadedKey.current === loadKey) return;
    let active = true;
    const loadRevision = sessionLayoutLoadRevision.current;
    sessionLayoutLoadedKey.current = null;
    setSessionLayoutReady(false);
    setSessionGlobalLayoutReady(false);
    setSessionLayoutLoading(true);
    setSessionLayoutLoadError('');
    const loadConsistentGlobalLayout = async () => {
      let revision = globalSaveRevision.current;
      const initialSave = globalSaveInFlight.current;
      if (initialSave) {
        try { await initialSave; } catch { /* A failed save leaves the stored layout authoritative. */ }
        revision = globalSaveRevision.current;
      }
      let global = await api.globalOverlayLayout();
      while (globalSaveInFlight.current || globalSaveRevision.current !== revision) {
        const pendingSave = globalSaveInFlight.current;
        if (pendingSave) {
          try { await pendingSave; } catch { /* Re-read after the failed write settles. */ }
        }
        revision = globalSaveRevision.current;
        global = await api.globalOverlayLayout();
      }
      return global;
    };
    void loadConsistentGlobalLayout().then(global => {
      if (!active || loadRevision !== sessionLayoutLoadRevision.current || activeViewRef.current === 'global-layout') return;
      const normalized = { ...global, overlay_layout: global.overlay_layout?.length ? global.overlay_layout : DEFAULT_OVERLAY_LAYOUT.map(widget => ({ ...widget })) };
      const hasSessionLayout = Boolean(selected.overlay_layout?.length);
      const hasSessionOverride = hasSessionLayout || selected.main_video_source !== null;
      setGlobalOverlayLayout(normalized);
      setGlobalLayoutDraft(normalized);
      setSessionGlobalLayoutReady(true);
      setLayoutScope(hasSessionOverride ? 'session' : 'global');
      setLayoutId(hasSessionLayout ? selected.layout_id || normalized.layout_id : normalized.layout_id);
      setOverlayLayout(hasSessionLayout ? selected.overlay_layout : normalized.overlay_layout.map(widget => ({ ...widget })));
      setMainVideoSource(selected.main_video_source || normalized.main_video_source || 'auto');
      setSessionLayoutReady(true);
      sessionLayoutLoadedKey.current = loadKey;
    }).catch(error => {
      if (active && loadRevision === sessionLayoutLoadRevision.current && activeViewRef.current !== 'global-layout') {
        setSessionLayoutLoadError((error as Error).message || 'Chargement des réglages de la session impossible');
        if (selected.overlay_layout?.length && selected.main_video_source !== null) {
          setLayoutScope('session');
          setLayoutId(selected.layout_id || 'layout_karting_1080.xml');
          setOverlayLayout(selected.overlay_layout);
          setMainVideoSource(selected.main_video_source);
          setSessionLayoutReady(true);
          sessionLayoutLoadedKey.current = loadKey;
        }
      }
    }).finally(() => {
      if (active && loadRevision === sessionLayoutLoadRevision.current) setSessionLayoutLoading(false);
    });
    return () => { active = false; };
  }, [selectedId, activeView, sessionLayoutRetry]);

  useEffect(() => {
    if (activeView !== 'global-layout') return;
    let active = true;
    const loadRevision = globalSaveRevision.current;
    setGlobalLayoutLoading(true);
    setGlobalLayoutLoadError('');
    api.globalOverlayLayout().then(saved => {
      if (!active || globalSaveRevision.current !== loadRevision) return;
      const normalized = { ...saved, overlay_layout: saved.overlay_layout?.length ? saved.overlay_layout : DEFAULT_OVERLAY_LAYOUT.map(widget => ({ ...widget })) };
      const globalChanged = saved.layout_id !== globalOverlayLayout.layout_id
        || saved.main_video_source !== globalOverlayLayout.main_video_source
        || JSON.stringify(normalized.overlay_layout) !== JSON.stringify(globalOverlayLayout.overlay_layout);
      setGlobalOverlayLayout(normalized);
      setGlobalLayoutDraft(normalized);
      if (globalChanged && selected) {
        applyGlobalSettingsToCurrentSession(normalized);
      }
    }).catch(error => {
      if (active && globalSaveRevision.current === loadRevision) setGlobalLayoutLoadError((error as Error).message || 'Chargement du layout global impossible');
    }).finally(() => {
      if (active && globalSaveRevision.current === loadRevision) setGlobalLayoutLoading(false);
    });
    return () => { active = false; };
  }, [activeView, globalLayoutRetry]);

  useEffect(() => {
    if (!selected || !selected.csv_path) { setTelemetryPoints([]); setTelemetryError(''); return; }
    setTelemetryPoints([]);
    setTelemetryError('');
    let active = true;
    api.telemetry(selected.id).then(result => { if (active) setTelemetryPoints(result.points); }).catch(error => {
      if (active) {
        setTelemetryPoints([]);
        setTelemetryError((error as Error).message);
      }
    });
    return () => { active = false; };
  }, [selected?.id, selected?.csv_path, selected?.gpx_path, selected?.osv_paths.join('|')]);

  useEffect(() => {
    const params = new URLSearchParams(routerLocation.searchStr);
    if (params.get('youtube') === 'connected') { setToast('YouTube est connecté'); void navigate({ to: '/', search: { tab: routerLocation.search.tab ?? 'summary', youtube: undefined }, replace: true }); load(); }
    if (params.get('youtube') === 'error') { setToast('La connexion YouTube a échoué'); void navigate({ to: '/', search: { tab: routerLocation.search.tab ?? 'summary', youtube: undefined }, replace: true }); }
  }, [load, routerLocation.searchStr, navigate]);

  const filtered = useMemo(() => sessions
    .filter(item => item.title.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => {
      const dateA = Date.parse(a.run_at || a.created_at || '') || 0;
      const dateB = Date.parse(b.run_at || b.created_at || '') || 0;
      return dateB - dateA;
    }), [sessions, search]);

  async function importCsv(event: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = '';
    if (!files.length) return;
    setImportBusy(true);
    try {
      const created = await api.importCsv(files);
      await load();
      setSelectedId(created.id);
      setToast(`Run « ${created.title} » importé`);
    } catch (e) { setToast((e as Error).message); }
    finally { setImportBusy(false); }
  }

  async function saveGpxSource(gpxPath: string) {
    if (!selected || sessionOperation.current) {
      if (sessionOperation.current === 'export') {
        setToast('Attendez le démarrage du rendu ou de l’envoi avant de changer le GPX');
      }
      return;
    }
    sessionOperation.current = 'gpx';
    setGpxSourceSaving(true);
    try {
      const updated = await api.sources(selected.id, {
        gpx_path: gpxPath || null,
      });
      gpxRevision.current.set(updated.id, (gpxRevision.current.get(updated.id) ?? 0) + 1);
      applySessionResponse(updated, undefined, false, true);
      setToast(gpxPath ? 'GPX associé et BPM ajoutés à la télémétrie' : 'GPX supplémentaire retiré');
    } catch (error) { setToast((error as Error).message); }
    finally {
      sessionOperation.current = null;
      setGpxSourceSaving(false);
    }
  }

  async function persistSourceSettings(sourceUrl = youtubeSourceUrl.trim(), offsetValue = Number(overlayOffset) || 0) {
    if (!selected) return;
    const startedGpxRevision = gpxRevision.current.get(selected.id) ?? 0;
    const updated = await api.videoOverlay(selected.id, {
      youtube_source_url: sourceUrl || null,
      gpx_offset_seconds: offsetValue,
    });
    applySessionResponse(updated, startedGpxRevision);
    return updated;
  }

  async function persistVideoOverlay(sourceUrl = youtubeSourceUrl.trim()) {
    if (!selected) return;
    if (sessionLayoutRemovalInFlight.current) {
      throw new Error('Suppression de la surcharge en cours. Attends sa fin avant de lancer un rendu ou un envoi.');
    }
    if (videoOverlaySaveInFlight.current) {
      throw new Error('Enregistrement du layout en cours. Attends sa fin avant de relancer.');
    }
    videoOverlaySaveInFlight.current = true;
    try {
      if (!sessionLayoutReady) {
        throw new Error(sessionLayoutLoadError || 'Attends le chargement du layout avant de continuer.');
      }
      const savingSessionId = selected.id;
      const startedGpxRevision = gpxRevision.current.get(savingSessionId) ?? 0;
      let updated: KartingSession | undefined;
      if (layoutScope === 'global') {
        if (globalSaveInFlight.current) {
          throw new Error('Enregistrement du layout global en cours. Attends son chargement puis relance le rendu.');
        }
        const request = api.saveGlobalOverlayLayout({ layout_id: layoutId, overlay_layout: overlayLayout, main_video_source: mainVideoSource });
        globalSaveInFlight.current = request;
        try {
          const savedGlobal = await request;
          globalSaveRevision.current += 1;
          setGlobalLayoutLoading(false);
          setGlobalLayoutLoadError('');
          setGlobalOverlayLayout(savedGlobal);
          setGlobalLayoutDraft(savedGlobal);
        } finally {
          if (globalSaveInFlight.current === request) globalSaveInFlight.current = null;
        }
        updated = await api.videoOverlay(savingSessionId, { youtube_source_url: sourceUrl || null, main_video_source: null, layout_id: null, overlay_layout: [], gpx_offset_seconds: Number(overlayOffset) || 0 });
      } else {
        updated = await api.videoOverlay(savingSessionId, { youtube_source_url: sourceUrl || null, main_video_source: mainVideoSource, layout_id: layoutId, overlay_layout: overlayLayout, gpx_offset_seconds: Number(overlayOffset) || 0 });
      }
      if (updated) {
        applySessionResponse(updated, startedGpxRevision);
      }
      return updated;
    } finally {
      videoOverlaySaveInFlight.current = false;
    }
  }

  async function saveVideoOverlay(sourceUrl = youtubeSourceUrl.trim(), offsetValue?: number) {
    if (videoOverlaySaveInFlight.current || sessionLayoutRemovalInFlight.current) {
      setToast('Un enregistrement vidéo est déjà en cours. Réessaie après sa fin.');
      return;
    }
    videoOverlaySaveInFlight.current = true;
    const savingSessionId = selected?.id;
    setSavingOverlay(true);
    try {
      await persistSourceSettings(sourceUrl, offsetValue);
      setToast('Source YouTube et décalage enregistrés');
      if (sourceUrl && savingSessionId && selectedIdRef.current === savingSessionId && activeSessionTabRef.current === 'video') {
        setCalibrationStepCollapsed(true);
        calibrationStepSummaryRef.current?.focus();
      }
    }
    catch (error) { setToast((error as Error).message); }
    finally {
      videoOverlaySaveInFlight.current = false;
      setSavingOverlay(false);
    }
  }

  async function saveLayoutConfiguration(sourceUrl = youtubeSourceUrl.trim()) {
    setSavingOverlay(true);
    try { await persistVideoOverlay(sourceUrl); setToast(layoutScope === 'global' ? 'Layout global enregistré' : 'Layout de cette session enregistré'); }
    catch (error) { setToast((error as Error).message); }
    finally { setSavingOverlay(false); }
  }

  async function removeSessionLayoutOverride() {
    if (!selected || !sessionLayoutReady || !sessionGlobalLayoutReady) return;
    if (videoOverlaySaveInFlight.current || sessionLayoutRemovalInFlight.current) {
      setToast('Un enregistrement vidéo est déjà en cours. Réessaie après sa fin.');
      return;
    }
    const removingSessionId = selected.id;
    const startedGpxRevision = gpxRevision.current.get(removingSessionId) ?? 0;
    sessionLayoutRemovalInFlight.current = removingSessionId;
    setSavingOverlay(true);
    try {
      const updated = await api.videoOverlay(removingSessionId, {
        youtube_source_url: selected.youtube_source_url || null,
        main_video_source: null,
        layout_id: null,
        overlay_layout: [],
        gpx_offset_seconds: selected.gpx_offset_seconds,
      });
      applySessionResponse(updated, startedGpxRevision);
      if (selectedIdRef.current === removingSessionId) {
        sessionLayoutLoadRevision.current += 1;
        sessionLayoutLoadedKey.current = null;
        setSessionLayoutRetry(value => value + 1);
        setLayoutScope('global');
        setLayoutId(globalOverlayLayout.layout_id);
        setOverlayLayout(globalOverlayLayout.overlay_layout.map(widget => ({ ...widget })));
        setMainVideoSource(globalOverlayLayout.main_video_source);
        setSelectedWidgetId(null);
      } else if (sessionLayoutLoadedKey.current?.startsWith(`${removingSessionId}:`)) {
        sessionLayoutLoadedKey.current = null;
      }
      setToast('Surcharge retirée : le run utilise le layout global');
    } catch (error) { setToast((error as Error).message); }
    finally {
      if (sessionLayoutRemovalInFlight.current === removingSessionId) sessionLayoutRemovalInFlight.current = null;
      setSavingOverlay(false);
    }
  }

  async function openGlobalLayoutPage() {
    setActiveView('global-layout');
  }

  async function saveGlobalLayoutOnly(layoutToSave = globalLayoutDraft.overlay_layout, sourceToSave = globalLayoutDraft.main_video_source) {
    if (globalSaveInFlight.current) {
      throw new Error('Un enregistrement global est déjà en cours. Réessaie après sa fin.');
    }
    setSavingOverlay(true);
    const request = api.saveGlobalOverlayLayout({ layout_id: globalLayoutDraft.layout_id, overlay_layout: layoutToSave, main_video_source: sourceToSave });
    globalSaveInFlight.current = request;
    try {
      const saved = await request;
      globalSaveRevision.current += 1;
      setGlobalLayoutLoading(false);
      setGlobalLayoutLoadError('');
      setGlobalOverlayLayout(saved);
      setGlobalLayoutDraft(saved);
      applyGlobalSettingsToCurrentSession(saved);
      const currentSelected = sessionsRef.current.find(item => item.id === selectedIdRef.current);
      const hasSessionLayout = Boolean(currentSelected?.overlay_layout?.length);
      setToast(hasSessionLayout
        ? 'Layout global enregistré. Le run sélectionné a une surcharge de layout : choisissez « Layout global » dans Portée du layout pour voir le changement dans son aperçu.'
        : 'Layout global enregistré');
    } catch (error) { setToast((error as Error).message); throw error; }
    finally {
      if (globalSaveInFlight.current === request) globalSaveInFlight.current = null;
      setSavingOverlay(false);
    }
  }

  async function deleteSession(session: KartingSession) {
    const title = session.title.replaceAll('_', ' ');
    if (!window.confirm(`Supprimer le run « ${title} » ? Le CSV importé et le rendu local seront supprimés. Les fichiers source du NAS et une éventuelle vidéo YouTube resteront en place.`)) return;
    setDeletingId(session.id);
    try {
      await api.deleteSession(session.id);
      await load();
      setToast(`Run « ${title} » supprimé`);
    } catch (e) { setToast((e as Error).message); }
    finally { setDeletingId(null); }
  }

  async function render(sourceUrl = youtubeSourceUrl.trim()) {
    if (!selected) return;
    if (sessionOperation.current) {
      setToast('Attendez la fin de l’enregistrement GPX avant de lancer le rendu');
      return;
    }
    sessionOperation.current = 'export';
    setExportStarting(true);
    try { await persistVideoOverlay(sourceUrl); await api.render(selected.id, { publish_to_youtube: false }); await load(); setToast('Rendu ajouté à la file'); }
    catch (e) { setToast((e as Error).message); }
    finally { sessionOperation.current = null; setExportStarting(false); }
  }

  async function connectYoutube() {
    try { const response = await api.youtubeAuthorize(); location.assign(response.url); }
    catch (e) { setToast((e as Error).message); }
  }

  async function uploadCookies(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try { await api.youtubeCookies(file); setToast('Cookies YouTube enregistrés de façon chiffrée'); }
    catch (error) { setToast((error as Error).message); }
  }

  async function upload(sourceUrl: string | null = youtubeSourceUrl.trim()) {
    if (!selected) return;
    if (sessionOperation.current) {
      setToast('Attendez la fin de l’enregistrement GPX avant de lancer l’envoi');
      return;
    }
    sessionOperation.current = 'export';
    setExportStarting(true);
    try {
      if (sourceUrl) {
        await persistVideoOverlay(sourceUrl);
        await api.render(selected.id, { publish_to_youtube: true, title: youtubeTitle, description: youtubeDescription, privacy: youtubePrivacy });
        setToast('Export composé puis publication YouTube ajoutés à la file');
      } else {
        await api.upload(selected.id, { title: youtubeTitle, description: youtubeDescription, privacy: youtubePrivacy });
        setToast('Envoi YouTube ajouté à la file');
      }
      setUploadOpen(false); await load();
    }
    catch (e) { setToast((e as Error).message); }
    finally { sessionOperation.current = null; setExportStarting(false); }
  }

  if (!user) return <Login appVersion={appVersion} onLogin={() => { setLoading(true); api.me().then(r => { setUser(r.email); load(); }).catch(() => setLoading(false)); }} />;
  if (loading) return <div className="boot"><LoaderCircle className="spin" /> Chargement de l’espace karting</div>;

  return <div className="app-shell flex min-h-screen">
    {availableVersion && <AppUpdateBanner version={availableVersion} onReload={() => window.location.reload()} />}
    <KartingSidebar
      user={user}
      sessionCount={sessions.length}
      connected={connected}
      activeView={activeView}
      onNavigate={setActiveView}
      onConnectYoutube={connectYoutube}
      onLogout={async () => { await api.logout(); setUser(null); }}
    />

    <main className="main-area min-w-0 flex-1">
      <WorkspaceHeader activeView={activeView} onRefresh={load} />
      {activeView === 'sessions' ? <div className="content-wrap">
        <section className="page-heading"><div><h1>Mes sessions</h1><p>Retrouve tes runs et reprends ta préparation vidéo.</p></div><div className="heading-actions"><button className="primary" onClick={() => csvInput.current?.click()} disabled={importBusy}>{importBusy ? <LoaderCircle className="spin" size={17} /> : <Upload size={16} />} Importer un run</button><input ref={csvInput} type="file" accept=".csv,text/csv,.gpx,.osv" multiple hidden webkitdirectory="" onChange={importCsv} /></div></section>
        <section className="session-layout">
          <SessionLibrary
            sessions={sessions}
            filtered={filtered}
            selectedId={selected?.id ?? null}
            search={search}
            deletingId={deletingId}
            onSearch={setSearch}
            onSelect={setSelectedId}
            onDelete={deleteSession}
            onImportClick={() => csvInput.current?.click()}
          />

          {selected ? <div className="detail-column">
            <SessionProgress session={selected} globalLayout={globalOverlayLayout} />
            <div className="flex gap-1.5 rounded-lg border border-[#2a2e29] bg-[#141612] p-1" role="tablist" aria-label="Informations de session">
              <button id="session-tab-summary" role="tab" aria-selected={activeSessionTab === 'summary'} aria-controls="session-panel-summary" className={`flex min-h-[35px] flex-1 items-center justify-center gap-2 rounded-md border px-3 py-2 text-[11px] font-semibold transition-colors ${activeSessionTab === 'summary' ? 'border-[#3e4930] bg-[#252b1f] text-[#c8f05a]' : 'border-transparent text-[#9da297] hover:bg-[#20241e] hover:text-[#e8ecdf]'}`} onClick={() => setActiveSessionTab('summary')}><Activity size={14} /> Résumé</button>
              <button id="session-tab-video" role="tab" aria-selected={activeSessionTab === 'video'} aria-controls="session-panel-video" className={`flex min-h-[35px] flex-1 items-center justify-center gap-2 rounded-md border px-3 py-2 text-[11px] font-semibold transition-colors ${activeSessionTab === 'video' ? 'border-[#3e4930] bg-[#252b1f] text-[#c8f05a]' : 'border-transparent text-[#9da297] hover:bg-[#20241e] hover:text-[#e8ecdf]'}`} onClick={() => setActiveSessionTab('video')}><Film size={14} /> Médias</button>
            </div>
            {activeSessionTab === 'summary' ? <div id="session-panel-summary" role="tabpanel" aria-labelledby="session-tab-summary" className="grid min-w-0 gap-3">
              <SessionDetails key={selected.id} session={selected} onSaved={updated => { applySessionResponse(updated, undefined, true); setToast('Date, heure et circuit enregistrés'); }} onError={message => setToast(message)} />
              <SessionSummary
                session={selected}
                telemetryPoints={telemetryPoints}
                connected={connected}
                layoutId={selected.overlay_layout?.length ? selected.layout_id || globalOverlayLayout.layout_id : globalOverlayLayout.layout_id}
                overlayWidgets={selected.overlay_layout?.length ? selected.overlay_layout : globalOverlayLayout.overlay_layout}
              />
            </div> : <div id="session-panel-video" role="tabpanel" aria-labelledby="session-tab-video" className="grid min-w-0 gap-3">
            <MediaWorkflow connected={connected} onConnect={connectYoutube} onToast={setToast}>{mediaYoutubeUrl => {
            const stepYoutubeUrl = mediaYoutubeUrl || youtubeSourceUrl.trim();
            const selectedLayoutReady = Boolean(sessionLayoutReady && sessionLayoutLoadedKey.current?.startsWith(`${selected.id}:`));
            const effectiveVideoSource = selected.main_video_source || globalOverlayLayout.main_video_source;
            const hasRenderVideo = effectiveVideoSource === 'session' ? Boolean(selected.video_path) : effectiveVideoSource === 'youtube' ? Boolean(stepYoutubeUrl) : Boolean(selected.video_path || stepYoutubeUrl);
            const canRender = Boolean(sessionLayoutReady && selected.csv_path && selected.osv_paths.length && hasRenderVideo);
            const overlayUsesLocalVideo = selectedLayoutReady && (mainVideoSource === 'session' || (mainVideoSource === 'auto' && Boolean(selected.video_url)));
            const overlayUsesYoutubeVideo = selectedLayoutReady && (mainVideoSource === 'youtube' || (mainVideoSource === 'auto' && !selected.video_url && Boolean(stepYoutubeUrl)));
            return <>
            <div className="grid min-w-0 gap-3">
            <section className="grid gap-3" aria-label="Étape 2 : calage vidéo">
            <button ref={calibrationStepSummaryRef} type="button" className="grid w-full grid-cols-[auto_1fr_auto] items-center gap-3 rounded-xl border border-[#3e4930] bg-[#191d15] p-4 text-left cursor-pointer hover:bg-[#1d2218] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c8f05a]" aria-expanded={!calibrationStepCollapsed} aria-controls="calibration-step-2-content" onClick={() => setCalibrationStepCollapsed(value => !value)}>
              <span className="grid size-9 place-items-center rounded-full bg-[#c8f05a] font-mono text-sm font-bold text-[#18210e]">2</span>
              <span><span className="block font-mono text-[9px] tracking-[.13em] text-[#b9da61]">ÉTAPE 2 · CALAGE VIDÉO</span><span className="mt-1 block text-[10px] text-[#92988c]">{calibrationStepComplete ? selected.youtube_source_url : 'Associe une vidéo YouTube et enregistre le décalage.'}</span></span>
              <span className="flex items-center gap-2"><span className={`rounded-full border px-2.5 py-1 font-mono text-[9px] ${calibrationStepComplete ? 'border-[#4b6331] text-[#c8f05a]' : 'border-[#343a31] text-[#a6ac9c]'}`}>{calibrationStepComplete ? 'CONFIGURÉ' : 'À FAIRE'}</span><ChevronDown size={16} className={`text-[#a6ac9c] transition-transform ${calibrationStepCollapsed ? '-rotate-90' : 'rotate-0'}`} aria-hidden="true" /></span>
            </button>
            <div ref={calibrationStepContentRef} id="calibration-step-2-content" hidden={calibrationStepCollapsed}>
            <div className="video-panel panel">
              <div className="video-toolbar"><div className="video-title"><span className="record-dot" /> <b>{selected.title.replaceAll('_', ' ')}</b><span className="chip">CALAGE VIDÉO</span></div><button className="icon-button" onClick={() => setToast('La vidéo de calage reste en lecture seule')} title="Informations fichier"><Settings2 size={16} /></button></div>
              <div className="overlay-workspace-grid"><div className="overlay-workspace-video">
              {stepYoutubeUrl
                ? <YoutubeOverlayPreview key={`calibration-${stepYoutubeUrl}`} url={stepYoutubeUrl} points={telemetryPoints} offsetSeconds={Number(overlayOffset) || 0} layout={overlayLayout} showOverlay={false} onTelemetryValues={handleCalibrationTelemetry} />
                : <div className="video-empty"><Play size={28} /><b>Aucune vidéo YouTube disponible</b><span>Publie une vidéo depuis l’étape 1 pour préparer la session.</span></div>}
              <div className="video-meta"><span><Film size={13} /> Source YouTube · aperçu vidéo</span><span><Activity size={13} /> {telemetryPoints.length ? `${telemetryPoints.length} points MyChron` : 'Sync OSV + MyChron'}</span></div>
              </div><div className="overlay-workspace-controls">
              {stepYoutubeUrl && <div className="overlay-live-readouts" aria-label="Télémétrie synchronisée">
                {['speed', 'rpm', 'gear', 'lap', 'lap_time', 'engine_temp', 'heart_rate'].map(metric => <div className="overlay-live-readout" key={metric}><span>{OVERLAY_METRICS.find(item => item.id === metric)?.label}</span><b>{displayTelemetryValue(previewValues, metric)}</b></div>)}
              </div>}
              {stepYoutubeUrl && <TelemetryCalibrationPanel
                metrics={[]}
                variant="dark"
                sourceTime={previewVideoSeconds}
                telemetryDuration={telemetryDuration}
                disabled={savingOverlay}
                offset={Number(overlayOffset) || 0}
                onOffsetChange={value => setOverlayOffset(value.toFixed(1))}
                onAlign={value => saveVideoOverlay(stepYoutubeUrl, value)}
                labels={{ ...kartingResources.fr.calibration, automaticOffset: kartingResources.fr.calibration.automaticOffset(0) }}
              />}
              <div className="overlay-config">
                <label><span>GPX COMPLÉMENTAIRE · CARDIOFRÉQUENCEMÈTRE</span><select value={selected.gpx_path || ''} disabled={gpxCandidatesLoading || gpxSourceSaving || exportStarting || ['queued', 'processing'].includes(selected.render_status) || ['queued', 'uploading'].includes(selected.youtube_status)} onChange={event => void saveGpxSource(event.target.value)}><option value="">{gpxCandidatesLoading ? 'Chargement des GPX…' : gpxSourceSaving ? 'Enregistrement…' : 'Aucun GPX'}</option>{selected.gpx_path && !gpxCandidatesLoading && !gpxCandidates.some(candidate => candidate.path === selected.gpx_path) && <option value={selected.gpx_path}>{selected.gpx_path} · hors dossier ou introuvable</option>}{gpxCandidates.map(candidate => <option key={candidate.path} value={candidate.path}>{candidate.name}</option>)}</select></label>
                <label><span>URL DE LA VIDÉO YOUTUBE · {mediaYoutubeUrl ? 'CHOISIE AUTOMATIQUEMENT' : 'SOURCE MANUELLE'}</span><input value={mediaYoutubeUrl || youtubeSourceUrl} onChange={event => setYoutubeSourceUrl(event.target.value)} readOnly={Boolean(mediaYoutubeUrl)} placeholder="https://www.youtube.com/watch?v=…" /></label>
                <label><span>DÉCALAGE DE SYNCHRO (S)</span><input type="number" step="0.1" value={overlayOffset} onChange={event => setOverlayOffset(event.target.value)} /></label>
                <button className="secondary small" onClick={() => saveVideoOverlay(stepYoutubeUrl)} disabled={savingOverlay}>{savingOverlay ? 'Enregistrement…' : 'Enregistrer la configuration'}</button>
                <div className="youtube-cookie-config"><span>VIDÉO PRIVÉE / NON RÉPERTORIÉE</span><button className="secondary small" onClick={() => cookieInput.current?.click()}><Upload size={13} /> Importer les cookies YouTube</button><input ref={cookieInput} type="file" accept=".txt,text/plain" hidden onChange={uploadCookies} /></div>
              </div>
              </div></div>
            </div>
            </div>
            </section>
            <div className={`video-panel panel${layoutEditorOpen ? ' layout-editor-fullscreen' : ''}`}>
              <div className="video-toolbar"><div className="video-title"><span className="record-dot" /> <b>{selected.title.replaceAll('_', ' ')}</b><span className="chip">OVERLAY DYNAMIQUE</span></div>{layoutEditorOpen && <button className="secondary small" onClick={() => setLayoutEditorOpen(false)}><X size={14} /> Fermer l’éditeur</button>}</div>
              <div className="overlay-workspace-grid overlay-workspace-grid--preview"><div className="overlay-workspace-video">
                {overlayUsesLocalVideo && selected.video_url
                  ? <YoutubeOverlayPreview key={`overlay-${selected.id}-${selected.video_url}`} videoSrc={selected.video_url} sessionVideoPath={selected.video_path} sessionYoutubeSourceUrl={stepYoutubeUrl} points={telemetryPoints} offsetSeconds={Number(overlayOffset) || 0} layout={overlayLayout} editable={layoutEditorOpen && sessionLayoutReady} showOverlay onLayoutChange={setOverlayLayout} onTelemetryValues={handlePreviewTelemetry} />
                  : overlayUsesYoutubeVideo && stepYoutubeUrl
                    ? <YoutubeOverlayPreview key={`overlay-${selected.id}-${stepYoutubeUrl}`} url={stepYoutubeUrl} sessionVideoPath={selected.video_path} sessionYoutubeSourceUrl={stepYoutubeUrl} points={telemetryPoints} offsetSeconds={Number(overlayOffset) || 0} layout={overlayLayout} editable={layoutEditorOpen && sessionLayoutReady} showOverlay onLayoutChange={setOverlayLayout} onTelemetryValues={handlePreviewTelemetry} />
                    : <div className="video-empty"><Play size={28} /><b>Aucune vidéo disponible pour l’overlay</b><span>Associe une vidéo de session pour prévisualiser l’incrustation.</span></div>}
                <div className="video-meta"><span><Gauge size={13} /> {overlayUsesLocalVideo ? 'Vidéo embarquée du run' : 'Source YouTube'} · aperçu de l’incrustation</span><span><Activity size={13} /> Overlay dynamique MyChron</span></div>
                {telemetryError && <p role="alert" className="m-0 px-3 pb-3 text-[10px] text-[#f2b84b]">Erreur de chargement de la télémétrie : {telemetryError}</p>}
              </div></div>
              <div className="overlay-layout-editor rounded-b-xl border-t border-[#292d27] bg-[#141612]">
                <div className="overlay-layout-heading">
                  <div><b>CONFIGURATION DE L’INCRUSTATION</b><span>Place les données MyChron sur la vidéo choisie dans le layout.</span><span>La prévisualisation et la vidéo exportée utilisent les mêmes mesures et positions.</span></div>
                  <button className="secondary small" onClick={() => setLayoutEditorOpen(value => !value)}>{layoutEditorOpen ? 'Fermer l’éditeur' : 'Configurer l’overlay'}</button>
                </div>
                {layoutEditorOpen && <>
                {!sessionLayoutReady && <div role={sessionLayoutLoadError ? 'alert' : 'status'} className="overlay-layout-heading text-xs text-[#f2b84b]">
                  {sessionLayoutLoading ? 'Chargement des réglages de cette session…' : sessionLayoutLoadError || 'Les réglages de cette session ne sont pas chargés.'}
                  {sessionLayoutLoadError && <button className="secondary small" onClick={() => setSessionLayoutRetry(value => value + 1)}>Réessayer</button>}
                </div>}
                {sessionLayoutReady && !sessionGlobalLayoutReady && sessionLayoutLoadError && <div role="alert" className="overlay-layout-heading text-xs text-[#f2b84b]">
                  Le layout de session reste disponible, mais le layout global n’a pas pu être chargé : {sessionLayoutLoadError}
                  <button className="secondary small" onClick={() => setSessionLayoutRetry(value => value + 1)}>Réessayer le chargement global</button>
                </div>}
                {sessionLayoutReady && <>
                <div className="overlay-layout-heading"><label><span>PORTÉE DU LAYOUT</span><select value={layoutScope} disabled={!sessionGlobalLayoutReady} onChange={event => {
                  const scope = event.target.value as 'global' | 'session';
                  setLayoutScope(scope);
                  if (scope === 'global') {
                    setLayoutId(globalOverlayLayout.layout_id);
                    setOverlayLayout(globalOverlayLayout.overlay_layout);
                    setMainVideoSource(globalOverlayLayout.main_video_source);
                  } else {
                    setLayoutId(selected.overlay_layout?.length ? selected.layout_id : globalOverlayLayout.layout_id);
                    setOverlayLayout(selected.overlay_layout?.length ? selected.overlay_layout : globalOverlayLayout.overlay_layout.map(widget => ({ ...widget })));
                    setMainVideoSource(selected.main_video_source || globalOverlayLayout.main_video_source);
                  }
                }}><option value="global">Layout global · défaut des sessions</option><option value="session">Surcharge pour cette session</option></select></label><span className="text-[10px] text-[#92988c]">{layoutScope === 'global' ? 'Utilisé par tous les runs sans surcharge.' : 'Remplace le layout global pour ce run.'}</span></div>
                <div className="overlay-layout-heading"><label><span>VIDÉO PRINCIPALE DE CE LAYOUT</span><select value={mainVideoSource} onChange={event => setMainVideoSource(event.target.value as NonNullable<KartingSession['main_video_source']>)}><option value="auto">Automatique (locale puis YouTube)</option><option value="session">Vidéo embarquée de la session</option><option value="youtube">Source YouTube</option></select></label><div className="flex flex-wrap gap-2"><button className="secondary small" onClick={() => saveLayoutConfiguration(stepYoutubeUrl)} disabled={savingOverlay || !sessionLayoutReady}>{savingOverlay ? 'Enregistrement…' : layoutScope === 'global' ? 'Enregistrer le layout global' : 'Enregistrer pour cette session'}</button>{Boolean(selected?.overlay_layout?.length || selected?.main_video_source != null) && <button className="secondary small" onClick={() => void removeSessionLayoutOverride()} disabled={savingOverlay || !sessionLayoutReady || !sessionGlobalLayoutReady}>Retirer la surcharge de ce run</button>}</div></div>
                <div className="overlay-layout-heading">
                  <select aria-label="Ajouter un élément" value="" onChange={event => {
                    const value = event.target.value;
                    if (!value) return;
                    if (value === 'pip') {
                      if (overlayLayout.some(widget => widget.type === 'pip' && widget.visible !== false)) return;
                      setOverlayLayout(current => {
                        const pip = createTelemetryPipLayout(
                          `pip-${Date.now()}`,
                          { x: 120, y: 120 + current.length * 80 },
                          {
                            source: selected.video_path ? 'file:role:arriere' : 'youtube:role:arriere',
                          }
                        );
                        return [...current, {
                          id: pip.id,
                          type: pip.type,
                          name: pip.name,
                          action: pip.action,
                          source: pip.source ?? null,
                          apply_offset: pip.applyOffset,
                          x: pip.x,
                          y: pip.y,
                          width: pip.width,
                          height: pip.height,
                          size: 40,
                          color: '#ffffff',
                          visible: pip.visible,
                          background: true,
                        }];
                      });
                      event.target.value = '';
                      return;
                    }
                    const metric = value;
                    const definition = OVERLAY_METRICS.find(item => item.id === metric);
                    if (!definition || overlayLayout.some(widget => (widget.type === undefined || widget.type === 'widget') && widget.metric === metric)) return;
                    setOverlayLayout(current => [...current, { id: `${metric}-${Date.now()}`, metric, x: 120, y: 120 + current.length * 80, width: 280, height: 110, size: 40, color: '#ffffff', visible: true, show_label: true, show_unit: true, background: true, variant: metric === 'speed' ? 'speedometer' : metric === 'rpm' ? 'bar' : 'value' }]);
                    event.target.value = '';
                  }}><option value="">Ajouter un élément…</option><option value="pip" disabled={overlayLayout.some(widget => widget.type === 'pip' && widget.visible !== false)}>PiP vidéo{overlayLayout.some(widget => widget.type === 'pip' && widget.visible !== false) ? ' · déjà présent' : ''}</option>{OVERLAY_METRICS.filter(metric => !overlayLayout.some(widget => (widget.type === undefined || widget.type === 'widget') && widget.metric === metric.id)).map(metric => <option key={metric.id} value={metric.id}>{metric.label}</option>)}</select>
                </div>
                <div className="overlay-widget-list">{overlayLayout.filter((item): item is OverlayMetricWidget => item.type === undefined || item.type === 'widget').map(widget => <div className={`overlay-widget-row ${selectedWidgetId === widget.id ? 'active' : ''}`} key={widget.id} onClick={() => setSelectedWidgetId(widget.id)}>
                  <label><span>MESURE</span><select value={widget.metric} onChange={event => setOverlayLayout(current => current.map(item => item.id === widget.id ? { ...item, metric: event.target.value } : item))}>{OVERLAY_METRICS.map(metric => <option key={metric.id} value={metric.id}>{metric.label}</option>)}</select></label>
                  <label><span>X</span><input type="number" min="0" max="1920" value={widget.x} onChange={event => setOverlayLayout(current => current.map(item => item.id === widget.id ? { ...item, x: Number(event.target.value) } : item))} /></label>
                  <label><span>Y</span><input type="number" min="0" max="1080" value={widget.y} onChange={event => setOverlayLayout(current => current.map(item => item.id === widget.id ? { ...item, y: Number(event.target.value) } : item))} /></label>
                  <label><span>LARGEUR</span><input type="number" min="80" max="900" value={widget.width ?? 280} onChange={event => setOverlayLayout(current => current.map(item => item.id === widget.id ? { ...item, width: Number(event.target.value) } : item))} /></label>
                  <label><span>HAUTEUR</span><input type="number" min="40" max="360" value={widget.height ?? 110} onChange={event => setOverlayLayout(current => current.map(item => item.id === widget.id ? { ...item, height: Number(event.target.value) } : item))} /></label>
                  <label><span>TAILLE TEXTE</span><input type="number" min="8" max="128" value={widget.size} onChange={event => setOverlayLayout(current => current.map(item => item.id === widget.id ? { ...item, size: Number(event.target.value) } : item))} /></label>
                  <label><span>COULEUR</span><input type="color" value={widget.color} onChange={event => setOverlayLayout(current => current.map(item => item.id === widget.id ? { ...item, color: event.target.value } : item))} /></label>
                  <label><span>STYLE</span><select value={widget.variant ?? 'value'} onChange={event => setOverlayLayout(current => current.map(item => item.id === widget.id ? { ...item, variant: event.target.value as OverlayMetricWidget['variant'] } : item))}><option value="value">Valeur</option><option value="speedometer">Compteur</option><option value="arc">Arc</option><option value="radial">Radial</option><option value="digital">Numérique</option><option value="compass">Boussole</option><option value="bar">Barre</option><option value="chart">Graphique</option><option value="asi">Jauge segmentée</option></select></label>
                  <label className="overlay-widget-visible"><input type="checkbox" checked={widget.visible} disabled={widget.visible && overlayLayout.filter(item => item.visible).length <= 1} onChange={event => setOverlayLayout(current => current.map(item => item.id === widget.id ? { ...item, visible: event.target.checked } : item))} /><span>Visible</span></label>
                  <label className="overlay-widget-visible"><input type="checkbox" checked={widget.show_label !== false} onChange={event => setOverlayLayout(current => current.map(item => item.id === widget.id ? { ...item, show_label: event.target.checked } : item))} /><span>Libellé</span></label>
                  <label className="overlay-widget-visible"><input type="checkbox" checked={widget.show_unit !== false} onChange={event => setOverlayLayout(current => current.map(item => item.id === widget.id ? { ...item, show_unit: event.target.checked } : item))} /><span>Unité</span></label>
                  <label className="overlay-widget-visible"><input type="checkbox" checked={widget.background !== false} onChange={event => setOverlayLayout(current => current.map(item => item.id === widget.id ? { ...item, background: event.target.checked } : item))} /><span>Fond</span></label>
                  <button className="text-button danger" disabled={overlayLayout.length <= 1} onClick={() => setOverlayLayout(current => current.filter(item => item.id !== widget.id))}>Supprimer</button>
                </div>)}</div>
                <button className="text-button" onClick={() => setOverlayLayout(DEFAULT_OVERLAY_LAYOUT.map(widget => ({ ...widget })))}>Réinitialiser le layout</button>
                </>}
                </>}
              </div>
            </div>

            <div className="action-grid">
              <div className="panel render-card"><div className="action-icon lime"><Gauge size={18} /></div><div className="action-copy"><div className="eyebrow">INCRUSTATION KARTING</div><h3>Créer la vidéo embarquée</h3><p>Vitesse, tours, régime moteur et données disponibles du MyChron.</p></div>
                {['queued', 'processing'].includes(selected.render_status) ? <div className="job-state"><div className="job-line"><span>{selected.render_message || 'Rendu en cours'}</span><strong>{selected.render_progress}%</strong></div><div className="progress"><i style={{ width: `${Math.max(4, selected.render_progress)}%` }} /></div><button className="text-button danger" onClick={() => api.cancelRender(selected.id).then(() => load())}>Annuler le rendu</button></div>
                  : selected.render_status === 'completed' && selected.output_url ? <div className="render-ready"><span className="status-ok"><Check size={13} /> PRÊT</span><a className="secondary small" href={selected.output_url} download><ArrowDownToLine size={14} /> Télécharger</a><button className="primary small" onClick={() => { setUploadSourceUrl(null); setUploadOpen(true); }} disabled={!connected}><SquarePlay size={14} /> Envoyer sur YouTube</button></div>
                    : <button className="primary action-button" onClick={stepYoutubeUrl && connected ? () => { setUploadSourceUrl(stepYoutubeUrl); setUploadOpen(true); } : () => render(stepYoutubeUrl)} disabled={!canRender || ['queued', 'processing'].includes(selected.render_status)}><Clapperboard size={16} /> {selected.render_status === 'failed' ? 'Relancer l’export' : stepYoutubeUrl && connected ? 'Exporter et publier sur YouTube' : 'Générer le rendu'} <ArrowRightIcon /></button>}
                {selected.render_status === 'failed' && <div className="inline-error">{selected.render_message}</div>}
              </div>
              <div className="panel youtube-card"><div className="action-icon red"><SquarePlay size={18} /></div><div className="action-copy"><div className="eyebrow">PUBLICATION</div><h3>Chaîne YouTube</h3><p>{connected ? 'La même chaîne que le dashboard parapente.' : 'Autorise ta chaîne pour envoyer les rendus.'}</p></div>
                {selected.youtube_status === 'uploading' || selected.youtube_status === 'queued' ? <div className="job-state"><div className="job-line"><span>{selected.youtube_status === 'queued' && selected.youtube_source_url && ['queued', 'processing'].includes(selected.render_status) ? 'Export vidéo avant publication' : selected.youtube_status === 'queued' ? 'En attente d’envoi' : 'Envoi en cours'}</span><strong>{selected.youtube_progress}%</strong></div><div className="progress red-progress"><i style={{ width: `${Math.max(4, selected.youtube_progress)}%` }} /></div><button className="text-button danger" onClick={() => api.cancelUpload(selected.id).then(() => load())}>Annuler l’envoi</button></div>
                  : selected.youtube_status === 'uploaded' && selected.youtube_video_id ? <div className="render-ready"><span className="status-ok"><Check size={13} /> EN LIGNE</span><a className="secondary small" href={`https://www.youtube.com/watch?v=${selected.youtube_video_id}`} target="_blank" rel="noreferrer">Voir la vidéo ↗</a><a className="secondary small" href={`https://studio.youtube.com/video/${selected.youtube_video_id}/edit`} target="_blank" rel="noreferrer">Modifier dans Studio ↗</a></div>
                    : <button className="secondary action-button" onClick={connected ? () => { setUploadSourceUrl(null); setUploadOpen(true); } : connectYoutube} disabled={connected && selected.render_status !== 'completed'}><SquarePlay size={16} /> {connected ? 'Préparer la publication' : 'Connecter YouTube'} <ArrowRightIcon /></button>}
                {selected.youtube_status === 'failed' && <div className="inline-error">{selected.youtube_error}</div>}
              </div>
            </div>
            </div>
            </>;
            }}</MediaWorkflow>
            </div>}
          </div> : <div className="panel detail-empty"><div className="empty-graphic"><Film size={28} /></div><h2>Ta prochaine session commence ici.</h2><p>Importe le dossier MyChron du run pour commencer.</p><button className="primary" onClick={() => csvInput.current?.click()}><Upload size={15} /> Importer un dossier</button></div>}
        </section>
        <footer className="page-footer"><span>GRIDLINE <i>·</i> SESSION CONTROL</span><span>VIDEO PIPELINE <b className="footer-on">● ONLINE</b></span></footer>
      </div> : activeView === 'settings' ? <SettingsPage onOpenGlobalLayout={() => void openGlobalLayoutPage()} /> : <GlobalOverlayLayoutPage
        layout={globalLayoutDraft}
        telemetryPoints={telemetryPoints}
        loading={globalLayoutLoading}
        error={globalLayoutLoadError}
        saving={savingOverlay}
        onRetry={() => setGlobalLayoutRetry(value => value + 1)}
        onMainVideoSourceChange={mainVideoSource => setGlobalLayoutDraft(current => ({ ...current, main_video_source: mainVideoSource }))}
        onSave={saveGlobalLayoutOnly}
        onBack={() => setActiveView('settings')}
        onToast={setToast}
      />}
    </main>
    {uploadOpen && selected && <div className="modal-backdrop" onClick={() => setUploadOpen(false)}><div className="upload-modal" onClick={e => e.stopPropagation()}><button className="modal-close icon-button" onClick={() => setUploadOpen(false)}>×</button><div className="action-icon red"><SquarePlay size={19} /></div><div className="eyebrow">YOUTUBE · PUBLICATION</div><h2>{uploadSourceUrl ? 'Exporter et publier' : 'Préparer l’envoi'}</h2><p className="modal-sub">{uploadSourceUrl ? 'La vidéo YouTube source sera téléchargée, incrustée selon le layout et la synchronisation choisis, puis publiée sur la chaîne autorisée.' : 'La vidéo incrustée sera envoyée sur la chaîne autorisée.'}</p><label>Titre<input value={youtubeTitle} onChange={e => setYoutubeTitle(e.target.value)} maxLength={100} /></label><label>Description<textarea value={youtubeDescription} onChange={e => setYoutubeDescription(e.target.value)} rows={4} maxLength={5000} placeholder="Ajoute un contexte à ce run…" /></label><label>Visibilité<select value={youtubePrivacy} onChange={e => setYoutubePrivacy(e.target.value)}><option value="private">Privée</option><option value="unlisted">Non répertoriée</option><option value="public">Publique</option></select></label><div className="modal-actions"><button className="secondary" onClick={() => setUploadOpen(false)}>Annuler</button><button className="primary" onClick={() => upload(uploadSourceUrl)}><Upload size={15} /> {uploadSourceUrl ? 'Lancer l’export et l’envoi' : 'Mettre en file d’envoi'}</button></div></div></div>}
    {appVersion && <VersionBadge appVersion={appVersion} />}
    {toast && <button className="toast" onClick={() => setToast('')}>{toast}<span>×</span></button>}
  </div>;
}

export default App;
