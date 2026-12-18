import type React from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Film, LoaderCircle, RefreshCw, SquarePlay, Trash2, Upload } from 'lucide-react';
import { api, type MediaVideo } from './api';

export function MediaWorkflow({ connected, onConnect, onToast, children }: { connected: boolean; onConnect: () => void; onToast: (message: string) => void; children: (youtubeUrl: string | null) => React.ReactNode }) {
  const [videos, setVideos] = useState<MediaVideo[]>([]);
  const [selectedSourceUploadId, setSelectedSourceUploadId] = useState<string | null>(null);
  const [loadingVideos, setLoadingVideos] = useState(true);
  const [statusDiscoveryPending, setStatusDiscoveryPending] = useState(false);
  const [mediaStepCollapsed, setMediaStepCollapsed] = useState(false);
  const mediaStepContentRef = useRef<HTMLDivElement>(null);
  const uploadTriggerRef = useRef<HTMLButtonElement>(null);
  const uploadTitleRef = useRef<HTMLInputElement>(null);
  const mediaRefreshButtonRef = useRef<HTMLButtonElement>(null);
  const restoreFocusAfterSubmit = useRef(false);
  const uploadModalWasOpened = useRef(false);
  const mediaRefreshRequest = useRef(0);
  const [videosError, setVideosError] = useState('');
  const [selectedVideo, setSelectedVideo] = useState<MediaVideo | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [privacy, setPrivacy] = useState('unlisted');
  const [sending, setSending] = useState(false);
  const [deletingPaths, setDeletingPaths] = useState<Set<string>>(() => new Set());
  const [deletingYouTubeIds, setDeletingYouTubeIds] = useState<Set<string>>(() => new Set());
  const refresh = useCallback(async ({ silent = false }: { silent?: boolean } = {}) => {
    const requestId = ++mediaRefreshRequest.current;
    try {
      const refreshedVideos = await api.mediaVideos();
      if (requestId !== mediaRefreshRequest.current) return false;
      setVideos(refreshedVideos);
      setVideosError('');
      return true;
    } catch (error) {
      if (requestId !== mediaRefreshRequest.current) return false;
      if (!silent) {
        setVideosError((error as Error).message);
        onToast((error as Error).message);
      }
      return false;
    } finally {
      if (requestId === mediaRefreshRequest.current) setLoadingVideos(false);
    }
  }, [onToast]);
  useEffect(() => { void refresh(); }, [refresh]);
  useEffect(() => {
    if (!uploadModalWasOpened.current) return;
    if (selectedVideo) uploadTitleRef.current?.focus();
    else if (restoreFocusAfterSubmit.current) {
      restoreFocusAfterSubmit.current = false;
      mediaRefreshButtonRef.current?.focus();
    } else {
      uploadModalWasOpened.current = false;
      const trigger = uploadTriggerRef.current;
      if (trigger?.isConnected && !trigger.disabled && trigger.getClientRects().length > 0) trigger.focus();
      else mediaRefreshButtonRef.current?.focus();
    }
  }, [selectedVideo]);
  const uploadedVideos = videos.filter(video => video.upload?.status === 'uploaded' && video.upload.video_id);
  const mediaStepComplete = !loadingVideos && uploadedVideos.length > 0;
  useEffect(() => {
    if (!mediaStepComplete) setMediaStepCollapsed(false);
    else if (!mediaStepContentRef.current?.contains(document.activeElement)) setMediaStepCollapsed(true);
  }, [mediaStepComplete]);
  const preferredVideo = uploadedVideos.find(video => /(^|[^a-z])face([^a-z]|$)/i.test(video.name)) ?? uploadedVideos[0];
  const selectedSourceVideo = uploadedVideos.find(video => video.upload?.id === selectedSourceUploadId) ?? preferredVideo;
  const mediaYoutubeUrl = selectedSourceVideo?.upload?.video_id ? `https://www.youtube.com/watch?v=${selectedSourceVideo.upload.video_id}` : null;
  const activeUploads = videos.filter(video => video.upload && ['queued', 'uploading'].includes(video.upload.status)).length;
  useEffect(() => {
    if (!activeUploads && !statusDiscoveryPending) return;
    let delay = 2500;
    let timer: number;
    let cancelled = false;
    const poll = async () => {
      const refreshed = await refresh({ silent: true });
      if (cancelled) return;
      if (statusDiscoveryPending && refreshed) setStatusDiscoveryPending(false);
      if (!refreshed) delay = Math.min(delay * 2, 30000);
      else delay = 2500;
      timer = window.setTimeout(() => void poll(), delay);
    };
    timer = window.setTimeout(() => void poll(), delay);
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [activeUploads, refresh, statusDiscoveryPending]);
  function prepareUpload(video: MediaVideo, trigger: HTMLButtonElement) {
    uploadModalWasOpened.current = true;
    uploadTriggerRef.current = trigger;
    setSelectedVideo(video);
    setTitle(video.name.split('/').pop()?.replace(/\.mp4$/i, '') ?? video.name);
    setDescription('');
    setPrivacy('unlisted');
  }
  async function submitUpload() {
    if (!selectedVideo) return;
    setSending(true);
    try {
      await api.uploadMediaVideo({ path: selectedVideo.path, title: title.trim(), description, privacy });
      restoreFocusAfterSubmit.current = true;
      setSelectedVideo(null);
      onToast('Envoi YouTube ajouté à la file');
      setStatusDiscoveryPending(true);
      if (await refresh()) setStatusDiscoveryPending(false);
    } catch (error) { onToast((error as Error).message); }
    finally { setSending(false); }
  }
  async function deleteLocalVideo(video: MediaVideo) {
    if (!window.confirm(`Supprimer la copie locale de « ${video.name} » ? La vidéo publiée sur YouTube restera disponible.`)) return;
    setDeletingPaths(current => new Set(current).add(video.path));
    try {
      await api.deleteMediaVideo(video.path);
      setVideos(current => current.map(item => item.path === video.path ? { ...item, local_exists: false } : item));
      onToast('Copie locale supprimée');
      await refresh();
    } catch (error) { onToast((error as Error).message); }
    finally { setDeletingPaths(current => { const next = new Set(current); next.delete(video.path); return next; }); }
  }
  async function deleteYouTubeVideo(video: MediaVideo) {
    if (!connected) { onConnect(); return; }
    if (!video.upload?.id || !window.confirm(`Supprimer définitivement « ${video.name} » de YouTube ? Cette action est irréversible${video.local_exists ? ' ; la copie locale restera disponible.' : '.'}`)) return;
    setDeletingYouTubeIds(current => new Set(current).add(video.upload!.id));
    try {
      await api.deleteYouTubeVideo(video.upload.id);
      setVideos(current => current.map(item => item.path === video.path && item.upload?.id === video.upload?.id
        ? { ...item, upload: item.upload ? { ...item.upload, status: 'deleted', video_id: null, progress: 0, error: null } : null }
        : item));
      onToast('Vidéo supprimée de YouTube');
      await refresh();
    } catch (error) { onToast((error as Error).message); }
    finally { setDeletingYouTubeIds(current => { const next = new Set(current); next.delete(video.upload!.id); return next; }); }
  }
  const formatSize = (bytes: number) => bytes >= 1024 ** 3 ? `${(bytes / 1024 ** 3).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} Go` : `${(bytes / 1024 ** 2).toLocaleString('fr-FR', { maximumFractionDigits: 0 })} Mo`;
  return <>
    <section className="panel grid gap-3 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3"><div><div className="eyebrow">ÉTAPE 1 · PUBLICATION YOUTUBE</div><h2 className="m-0 mt-1 text-sm font-bold text-[#e8ecdf]">Vidéos MP4 disponibles</h2><p className="mb-0 mt-1 text-[10px] text-[#92988c]">Chaque vidéo envoyée est ajoutée à la playlist « Karting ».</p></div><div className="flex flex-wrap items-center gap-2">{uploadedVideos.length > 1 && <label className="flex items-center gap-2 text-[10px] text-[#92988c]">Source du calage<select className="secondary small" value={selectedSourceVideo?.upload?.id ?? ''} onChange={event => setSelectedSourceUploadId(event.target.value)}>{uploadedVideos.map(video => <option key={video.upload!.id} value={video.upload!.id}>{video.name}</option>)}</select></label>}<button ref={mediaRefreshButtonRef} className="secondary small" onClick={() => void refresh()}><RefreshCw size={14} /> Actualiser</button></div></div>
    <button type="button" className={`mb-5 grid w-full grid-cols-[auto_1fr_auto] items-center gap-3 rounded-xl border border-[#3e4930] bg-[#191d15] p-4 text-left ${mediaStepComplete ? 'cursor-pointer hover:bg-[#1d2218] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c8f05a]' : 'cursor-default'}`} aria-label="Étape 1 du workflow média" aria-expanded={!mediaStepComplete || !mediaStepCollapsed} aria-controls="media-step-1-content" disabled={!mediaStepComplete} onClick={() => setMediaStepCollapsed(value => !value)}>
      <span className="grid size-9 place-items-center rounded-full bg-[#c8f05a] font-mono text-sm font-bold text-[#18210e]">1</span>
      <span><span className="block font-mono text-[9px] tracking-[.13em] text-[#b9da61]">ÉTAPE 1</span><span className="mt-1 block text-[10px] text-[#92988c]">{videos.length} vidéo{videos.length === 1 ? '' : 's'} disponible{videos.length === 1 ? '' : 's'}{activeUploads ? ` · ${activeUploads} envoi${activeUploads === 1 ? '' : 's'} en cours` : ''}</span></span>
      <span className="flex items-center gap-2"><span className={`rounded-full border px-2.5 py-1 font-mono text-[9px] ${uploadedVideos.length ? 'border-[#4b6331] text-[#c8f05a]' : 'border-[#343a31] text-[#a6ac9c]'}`}>{loadingVideos ? 'CHARGEMENT' : uploadedVideos.length ? `${uploadedVideos.length} PUBLIÉE${uploadedVideos.length > 1 ? 'S' : ''}` : 'EN COURS'}</span>{mediaStepComplete && <ChevronDown size={16} className={`text-[#a6ac9c] transition-transform ${mediaStepCollapsed ? '-rotate-90' : 'rotate-0'}`} aria-hidden="true" />}</span>
    </button>
    {!loadingVideos && videosError && <div className="panel mb-5 flex flex-wrap items-center justify-between gap-3 p-4 text-xs text-[#f18a7d]" role="alert"><span>Impossible de charger les vidéos MP4.</span><button className="secondary small" onClick={() => void refresh()}>Réessayer</button></div>}
    <div ref={mediaStepContentRef} id="media-step-1-content" hidden={mediaStepComplete && mediaStepCollapsed}>
    {loadingVideos ? <div className="panel grid min-h-40 place-items-center text-xs text-[#92988c]"><LoaderCircle className="spin" /> Chargement des MP4…</div> : videosError ? null : videos.length ? <section className="grid gap-2.5" aria-label="Vidéos MP4 disponibles">{videos.map(video => {
      const upload = video.upload;
      const uploaded = upload?.status === 'uploaded';
      const hasYouTubeVideo = Boolean(upload?.video_id);
      const busy = upload && ['queued', 'uploading'].includes(upload.status);
      const deletingLocalCopy = deletingPaths.has(video.path);
      const deletingRemoteCopy = Boolean(upload?.id && deletingYouTubeIds.has(upload.id));
      return <article key={video.path} className="panel grid grid-cols-[42px_minmax(0,1fr)_auto] items-center gap-3 p-3.5 max-[620px]:grid-cols-[36px_minmax(0,1fr)]">
        <span className="grid size-10 place-items-center rounded-lg border border-[#422b28] bg-[#2b1d1b] text-[#f07a68]"><Film size={18} /></span>
        <div className="min-w-0"><h3 className="m-0 truncate text-xs font-semibold text-[#e5e9df]" title={video.name}>{video.name}</h3><div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-[9px] text-[#92988c]">{video.local_exists ? <><span>{formatSize(video.size ?? 0)}</span><span>{new Date(video.modified_at).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' })}</span></> : <span>Copie locale supprimée</span>}{upload?.video_id && <><a className="text-[#c8f05a] hover:underline" href={`https://www.youtube.com/watch?v=${upload.video_id}`} target="_blank" rel="noreferrer">Voir sur YouTube ↗</a><a className="text-[#c8f05a] hover:underline" href={`https://studio.youtube.com/video/${upload.video_id}/edit`} target="_blank" rel="noreferrer">Modifier dans Studio ↗</a></>}</div>
          {busy && <div className="mt-2 h-1 overflow-hidden rounded bg-[#302b28]"><i className="block h-full bg-[#f07a68] transition-all" style={{ width: `${Math.max(4, upload.progress)}%` }} /></div>}{upload?.status === 'failed' && <p className="mb-0 mt-1.5 break-words text-[9px] text-[#f18a7d]">{upload.error}</p>}
        </div>
        <div className="max-[620px]:col-span-2 max-[620px]:justify-self-end"><div className="flex flex-wrap items-center justify-end gap-2">{uploaded && video.local_exists && (video.in_use ? <span className="text-[9px] text-[#92988c]">Utilisée par une session</span> : <button className="secondary small" onClick={() => void deleteLocalVideo(video)} disabled={deletingLocalCopy || deletingRemoteCopy} title="Supprimer la copie locale"><Trash2 size={13} /> {deletingLocalCopy ? 'Suppression…' : deletingRemoteCopy ? 'Suppression YouTube…' : 'Supprimer localement'}</button>)}{hasYouTubeVideo && <button className="secondary small" onClick={() => void deleteYouTubeVideo(video)} disabled={deletingRemoteCopy || deletingLocalCopy} title="Supprimer définitivement sur YouTube"><Trash2 size={13} /> {deletingRemoteCopy ? 'Suppression…' : deletingLocalCopy ? 'Suppression locale…' : 'Supprimer de YouTube'}</button>}{uploaded && <span className="inline-flex items-center gap-1.5 text-[10px] text-[#c8f05a]"><Check size={13} /> Publiée</span>}{upload?.status === 'failed' && video.local_exists && <button className="secondary small" onClick={event => connected ? prepareUpload(video, event.currentTarget) : onConnect()}><SquarePlay size={13} /> {connected ? 'Réessayer' : 'Connecter YouTube'}</button>}{!uploaded && !busy && upload?.status !== 'failed' && video.local_exists && <button className="secondary small" onClick={event => connected ? prepareUpload(video, event.currentTarget) : onConnect()}><SquarePlay size={13} /> {connected ? 'Envoyer sur YouTube' : 'Connecter YouTube'}</button>}{busy && <span className="text-[10px] text-[#c5a58b]">{upload.status === 'queued' ? 'En attente' : `Envoi ${upload.progress}%`}</span>}{!video.local_exists && !hasYouTubeVideo && <span className="text-[10px] text-[#92988c]">Non publiée</span>}</div></div>
      </article>;
    })}</section> : <div className="panel grid min-h-56 place-items-center p-8 text-center"><div><Film size={27} className="mx-auto mb-3 text-[#8fab40]" /><h2 className="m-0 text-sm font-semibold text-[#e5e9df]">Aucun MP4 disponible</h2><p className="mb-0 mt-2 text-[10px] text-[#92988c]">Les vidéos du serveur média apparaîtront ici.</p></div></div>}
    </div>
    </section>
    {children(mediaYoutubeUrl)}
    {selectedVideo && <div className="modal-backdrop" onClick={() => !sending && setSelectedVideo(null)}><div className="upload-modal" role="dialog" aria-modal="true" aria-labelledby="media-upload-title" onKeyDown={event => {
      if (event.key === 'Escape' && !sending) { event.preventDefault(); setSelectedVideo(null); return; }
      if (event.key !== 'Tab') return;
      const focusable = event.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), textarea:not(:disabled), select:not(:disabled), [tabindex]:not([tabindex="-1"])');
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    }} onClick={event => event.stopPropagation()}><button className="modal-close icon-button" aria-label="Fermer" onClick={() => setSelectedVideo(null)} disabled={sending}>×</button><div className="action-icon red"><SquarePlay size={19} /></div><div className="eyebrow">YOUTUBE · PLAYLIST KARTING</div><h2 id="media-upload-title">Publier cette vidéo</h2><p className="modal-sub">{selectedVideo.name} sera envoyée sur la chaîne connectée et ajoutée à la playlist « Karting ».</p><label>Titre<input ref={uploadTitleRef} value={title} onChange={event => setTitle(event.target.value)} maxLength={100} /></label><label>Description<textarea value={description} onChange={event => setDescription(event.target.value)} rows={4} maxLength={5000} placeholder="Description de la vidéo…" /></label><label>Visibilité<select value={privacy} onChange={event => setPrivacy(event.target.value)}><option value="private">Privée</option><option value="unlisted">Non répertoriée</option><option value="public">Publique</option></select></label><div className="modal-actions"><button className="secondary" onClick={() => setSelectedVideo(null)} disabled={sending}>Annuler</button><button className="primary" onClick={() => void submitUpload()} disabled={sending || !title.trim()}>{sending ? <LoaderCircle className="spin" size={14} /> : <Upload size={15} />} Mettre en file d’envoi</button></div></div></div>}
  </>;
}
