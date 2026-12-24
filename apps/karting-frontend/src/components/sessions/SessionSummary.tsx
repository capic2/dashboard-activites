import { Activity, CalendarDays, Gauge, Link2, Timer } from 'lucide-react';
import { OVERLAY_METRICS } from '../../YoutubeOverlayPreview';
import type { KartingSession, OverlayWidget, TelemetryPoint } from '../../api';

export function formatDuration(seconds: number | null) {
  if (seconds == null || !Number.isFinite(seconds)) return 'Durée —';
  const total = Math.max(0, Math.round(seconds));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const remainingSeconds = total % 60;
  return `Durée ${hours ? `${hours}:` : ''}${String(minutes).padStart(2, '0')}:${String(remainingSeconds).padStart(2, '0')}`;
}

function telemetryMaximum(points: TelemetryPoint[], metricId: string) {
  const metric = OVERLAY_METRICS.find(item => item.id === metricId);
  if (!metric) return '—';
  const normalize = (name: string) => name.toLowerCase().replaceAll('_', ' ').replaceAll('-', ' ').replace(/\s+/g, ' ').trim();
  const keys = new Set(metric.keys.map(normalize));
  const values = points.flatMap(point => Object.entries(point.values).flatMap(([name, raw]) => {
    if (!keys.has(normalize(name))) return [];
    const numeric = typeof raw === 'number' ? raw : Number.parseFloat(String(raw));
    return Number.isFinite(numeric) ? [numeric * (metricId === 'speed' && !['speed kmh', 'speed kph'].includes(normalize(name)) ? 3.6 : 1)] : [];
  }));
  if (!values.length) return '—';
  const value = values.reduce((maximum, current) => Math.max(maximum, current), -Infinity).toLocaleString('fr-FR', { maximumFractionDigits: 0 });
  return metric.unit ? `${value} ${metric.unit}` : value;
}

export function SessionSummary({ session, telemetryPoints, connected, layoutId, overlayWidgets }: { session: KartingSession; telemetryPoints: TelemetryPoint[]; connected: boolean; layoutId: string; overlayWidgets: OverlayWidget[] }) {
  const fileName = (path: string | null) => path?.split('/').pop() || 'Non associé';
  const date = session.run_at
    ? new Date(session.run_at).toLocaleString('fr-FR', { dateStyle: 'full', timeStyle: 'short' })
    : 'Date à renseigner';
  const renderLabel: Record<KartingSession['render_status'], string> = {
    ready: 'À générer', queued: 'En attente', processing: 'En cours', completed: 'Terminé', failed: 'Échec', cancelled: 'Annulé',
  };
  const youtubeLabel: Record<KartingSession['youtube_status'], string> = {
    not_uploaded: 'Pas encore publié', queued: 'En attente', uploading: 'Envoi en cours', uploaded: 'Publié', failed: 'Échec', cancelled: 'Annulé',
  };
  const rowClass = 'flex items-start justify-between gap-3 border-b border-[#252923] py-2 last:border-0 last:pb-0';
  const rowLabelClass = 'shrink-0 text-[10px] text-[#92998b]';
  const rowValueClass = 'min-w-0 break-words text-right text-[10px] text-[#dce1d7]';
  const summaryLinkClass = 'text-[#c8f05a] hover:underline';
  return <section className="grid gap-3" aria-label="Résumé de la session">
    <div className="grid grid-cols-3 gap-2 max-[620px]:gap-1.5">
      <div className="flex min-w-0 flex-col gap-2.5 rounded-lg border border-[#2a2e29] bg-[#171a17] p-3 max-[620px]:px-2"><span className="flex items-center gap-1.5 font-mono text-[8px] tracking-wide text-[#92998b] max-[620px]:text-[7px]"><Timer size={14} className="text-[#b9da61]" /> DURÉE</span><strong className="truncate text-[13px] text-[#e8ecdf] max-[620px]:text-[11px]">{formatDuration(session.duration_seconds).replace('Durée ', '')}</strong></div>
      <div className="flex min-w-0 flex-col gap-2.5 rounded-lg border border-[#2a2e29] bg-[#171a17] p-3 max-[620px]:px-2"><span className="flex items-center gap-1.5 font-mono text-[8px] tracking-wide text-[#92998b] max-[620px]:text-[7px]"><Activity size={14} className="text-[#b9da61]" /> VITESSE MAX.</span><strong className="truncate text-[13px] text-[#e8ecdf] max-[620px]:text-[11px]">{telemetryMaximum(telemetryPoints, 'speed')}</strong></div>
      <div className="flex min-w-0 flex-col gap-2.5 rounded-lg border border-[#2a2e29] bg-[#171a17] p-3 max-[620px]:px-2"><span className="flex items-center gap-1.5 font-mono text-[8px] tracking-wide text-[#92998b] max-[620px]:text-[7px]"><Gauge size={14} className="text-[#b9da61]" /> RÉGIME MAX.</span><strong className="truncate text-[13px] text-[#e8ecdf] max-[620px]:text-[11px]">{telemetryMaximum(telemetryPoints, 'rpm')}</strong></div>
    </div>
    <div className="grid grid-cols-2 gap-2.5 max-[620px]:grid-cols-1">
      <section className="panel min-w-0 p-3.5"><div className="mb-1 flex items-center gap-2 border-b border-[#292d27] pb-3"><CalendarDays size={15} className="text-[#8fab40]" /><h3 className="m-0 text-xs font-bold text-[#e2e6dc]">Session</h3></div><dl className="m-0 grid">
        <div className={rowClass}><dt className={rowLabelClass}>Date et heure</dt><dd className={rowValueClass}>{date}</dd></div><div className={rowClass}><dt className={rowLabelClass}>Circuit</dt><dd className={rowValueClass}>{session.track || 'À renseigner'}</dd></div><div className={rowClass}><dt className={rowLabelClass}>Durée</dt><dd className={rowValueClass}>{formatDuration(session.duration_seconds).replace('Durée ', '')}</dd></div><div className={rowClass}><dt className={rowLabelClass}>Dossier source</dt><dd className={rowValueClass} title={session.folder}>{fileName(session.folder)}</dd></div>
      </dl></section>
      <section className="panel min-w-0 p-3.5"><div className="mb-1 flex items-center gap-2 border-b border-[#292d27] pb-3"><Link2 size={15} className="text-[#8fab40]" /><h3 className="m-0 text-xs font-bold text-[#e2e6dc]">Fichiers et données</h3></div><dl className="m-0 grid">
        <div className={rowClass}><dt className={rowLabelClass}>Vidéo embarquée</dt><dd className={rowValueClass}>{fileName(session.video_path)}</dd></div><div className={rowClass}><dt className={rowLabelClass}>Source YouTube</dt><dd className={rowValueClass}>{session.youtube_source_url ? <a className={summaryLinkClass} href={session.youtube_source_url} target="_blank" rel="noreferrer">Vidéo associée ↗</a> : 'Non associée'}</dd></div><div className={rowClass}><dt className={rowLabelClass}>CSV MyChron</dt><dd className={rowValueClass}>{fileName(session.csv_path)}</dd></div><div className={rowClass}><dt className={rowLabelClass}>Fichier OSV</dt><dd className={rowValueClass}>{session.osv_paths.length ? session.osv_paths.map(fileName).join(', ') : 'Non associé'}</dd></div><div className={rowClass}><dt className={rowLabelClass}>GPX complémentaire</dt><dd className={rowValueClass}>{fileName(session.gpx_path)}</dd></div><div className={rowClass}><dt className={rowLabelClass}>Points synchronisés</dt><dd className={rowValueClass}>{telemetryPoints.length ? telemetryPoints.length.toLocaleString('fr-FR') : 'Aucun'}</dd></div>
      </dl></section>
      <section className="panel min-w-0 p-3.5"><div className="mb-1 flex items-center gap-2 border-b border-[#292d27] pb-3"><Gauge size={15} className="text-[#8fab40]" /><h3 className="m-0 text-xs font-bold text-[#e2e6dc]">Traitement vidéo</h3></div><dl className="m-0 grid">
        <div className={rowClass}><dt className={rowLabelClass}>Rendu</dt><dd className={rowValueClass}>{renderLabel[session.render_status]}{session.render_status === 'processing' || session.render_status === 'queued' ? ` · ${session.render_progress}%` : ''}</dd></div><div className={rowClass}><dt className={rowLabelClass}>Publication YouTube</dt><dd className={rowValueClass}>{youtubeLabel[session.youtube_status]}{session.youtube_status === 'uploaded' && session.youtube_video_id ? <> · <a className={summaryLinkClass} href={`https://www.youtube.com/watch?v=${session.youtube_video_id}`} target="_blank" rel="noreferrer">Voir la vidéo ↗</a> · <a className={summaryLinkClass} href={`https://studio.youtube.com/video/${session.youtube_video_id}/edit`} target="_blank" rel="noreferrer">Modifier dans Studio ↗</a></> : ''}</dd></div><div className={rowClass}><dt className={rowLabelClass}>Chaîne connectée</dt><dd className={rowValueClass}>{connected ? 'Oui' : 'Non'}</dd></div><div className={rowClass}><dt className={rowLabelClass}>Vidéo rendue</dt><dd className={rowValueClass}>{session.output_url ? <a className={summaryLinkClass} href={session.output_url} download>Télécharger le rendu ↗</a> : 'Pas encore disponible'}</dd></div>
        <div className={rowClass}><dt className={rowLabelClass}>Titre YouTube</dt><dd className={rowValueClass}>{session.youtube_title || 'Non défini'}</dd></div><div className={rowClass}><dt className={rowLabelClass}>Layout d’incrustation</dt><dd className={rowValueClass}>{layoutId}</dd></div><div className={rowClass}><dt className={rowLabelClass}>Décalage de synchronisation</dt><dd className={rowValueClass}>{session.gpx_offset_seconds.toLocaleString('fr-FR')} s</dd></div><div className={rowClass}><dt className={rowLabelClass}>Mesures affichées</dt><dd className={rowValueClass}>{overlayWidgets.filter(widget => widget.visible).length}</dd></div>
      </dl>{session.render_message && <p className="mb-0 mt-2.5 break-words text-[10px] text-[#b8c793]">{session.render_message}</p>}{session.youtube_error && <p className="mb-0 mt-2.5 break-words text-[10px] text-[#f18a7d]">{session.youtube_error}</p>}</section>
    </div>
  </section>;
}
