import type React from 'react';
import { useCallback, useEffect, useState } from 'react';
import { Check, Film, LoaderCircle, RefreshCw, SquarePlay, Trash2, Upload } from 'lucide-react';
import { api, type MediaVideo } from './api';

export function MediaWorkflow({ connected, onConnect, onToast, children }: { connected: boolean; onConnect: () => void; onToast: (message: string) => void; children: (youtubeUrl: string | null) => React.ReactNode }) {
  const [videos, setVideos] = useState<MediaVideo[]>([]);
  const [loadingVideos, setLoadingVideos] = useState(true);
  const [videosError, setVideosError] = useState('');
  const [selectedVideo, setSelectedVideo] = useState<MediaVideo | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [privacy, setPrivacy] = useState('unlisted');
  const [sending, setSending] = useState(false);
  const [deletingPath, setDeletingPath] = useState<string | null>(null);
  const [deletingYouTubeId, setDeletingYouTubeId] = useState<string | null>(null);
  const refresh = useCallback(async () => {
    try { setVideos(await api.mediaVideos()); setVideosError(''); }
    catch (error) { setVideosError((error as Error).message); onToast((error as Error).message); }
    finally { setLoadingVideos(false); }
  }, [onToast]);
  useEffect(() => { void refresh(); }, [refresh]);
  const uploadedVideos = videos.filter(video => video.upload?.status === 'uploaded' && video.upload.video_id);
  const preferredVideo = uploadedVideos.find(video => /(^|[^a-z])face([^a-z]|$)/i.test(video.name)) ?? uploadedVideos[0];
  const mediaYoutubeUrl = preferredVideo?.upload?.video_id ? `https://www.youtube.com/watch?v=${preferredVideo.upload.video_id}` : null;
  const activeUploads = videos.filter(video => video.upload && ['queued', 'uploading'].includes(video.upload.status)).length;
  useEffect(() => {
    if (!activeUploads) return;
    const timer = window.setInterval(() => void refresh(), 2500);
    return () => window.clearInterval(timer);
  }, [activeUploads, refresh]);
  function prepareUpload(video: MediaVideo) {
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
      setSelectedVideo(null);
      onToast('Envoi YouTube ajouté à la file');
      await refresh();
    } catch (error) { onToast((error as Error).message); }
    finally { setSending(false); }
  }
  async function deleteLocalVideo(video: MediaVideo) {
    if (!window.confirm(`Supprimer la copie locale de « ${video.name} » ? La vidéo publiée sur YouTube restera disponible.`)) return;
    setDeletingPath(video.path);
    try {
      await api.deleteMediaVideo(video.path);
      onToast('Copie locale supprimée');
      await refresh();
    } catch (error) { onToast((error as Error).message); }
    finally { setDeletingPath(null); }
  }
  async function deleteYouTubeVideo(video: MediaVideo) {
    if (!connected) { onConnect(); return; }
    if (!video.upload?.id || !window.confirm(`Supprimer définitivement « ${video.name} » de YouTube ? Cette action est irréversible${video.local_exists ? ' ; la copie locale restera disponible.' : '.'}`)) return;
    setDeletingYouTubeId(video.upload.id);
    try {
      await api.deleteYouTubeVideo(video.upload.id);
      onToast('Vidéo supprimée de YouTube');
      await refresh();
    } catch (error) { onToast((error as Error).message); }
    finally { setDeletingYouTubeId(null); }
  }
  const formatSize = (bytes: number) => bytes >= 1024 ** 3 ? `${(bytes / 1024 ** 3).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} Go` : `${(bytes / 1024 ** 2).toLocaleString('fr-FR', { maximumFractionDigits: 0 })} Mo`;
  return <>
    <section className="panel grid gap-3 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3"><div><div className="eyebrow">ÉTAPE 1 · PUBLICATION YOUTUBE</div><h2 className="m-0 mt-1 text-sm font-bold text-[#e8ecdf]">Vidéos MP4 disponibles</h2><p className="mb-0 mt-1 text-[10px] text-[#92988c]">Chaque vidéo envoyée est ajoutée à la playlist « Karting ».</p></div><button className="secondary small" onClick={() => void refresh()}><RefreshCw size={14} /> Actualiser</button></div>
    <section className="mb-5 grid grid-cols-[auto_1fr_auto] items-center gap-3 rounded-xl border border-[#3e4930] bg-[#191d15] p-4" aria-label="Étapes du workflow média">
      <span className="grid size-9 place-items-center rounded-full bg-[#c8f05a] font-mono text-sm font-bold text-[#18210e]">1</span>
      <div><div className="font-mono text-[9px] tracking-[.13em] text-[#b9da61]">ÉTAPE 1</div><p className="m-0 mt-1 text-[10px] text-[#92988c]">{videos.length} vidéo{videos.length === 1 ? '' : 's'} disponible{videos.length === 1 ? '' : 's'}{activeUploads ? ` · ${activeUploads} envoi${activeUploads === 1 ? '' : 's'} en cours` : ''}</p></div>
      <span className={`rounded-full border px-2.5 py-1 font-mono text-[9px] ${uploadedVideos.length ? 'border-[#4b6331] text-[#c8f05a]' : 'border-[#343a31] text-[#a6ac9c]'}`}>{loadingVideos ? 'CHARGEMENT' : uploadedVideos.length ? `${uploadedVideos.length} PUBLIÉE${uploadedVideos.length > 1 ? 'S' : ''}` : 'EN COURS'}</span>
    </section>
    {loadingVideos ? <div className="panel grid min-h-40 place-items-center text-xs text-[#92988c]"><LoaderCircle className="spin" /> Chargement des MP4…</div> : videosError ? <div className="panel flex flex-wrap items-center justify-between gap-3 p-4 text-xs text-[#f18a7d]" role="alert"><span>Impossible de charger les vidéos MP4.</span><button className="secondary small" onClick={() => void refresh()}>Réessayer</button></div> : videos.length ? <section className="grid gap-2.5" aria-label="Vidéos MP4 disponibles">{videos.map(video => {
      const upload = video.upload;
      const uploaded = upload?.status === 'uploaded';
      const hasYouTubeVideo = Boolean(upload?.video_id);
      const busy = upload && ['queued', 'uploading'].includes(upload.status);
      return <article key={video.path} className="panel grid grid-cols-[42px_minmax(0,1fr)_auto] items-center gap-3 p-3.5 max-[620px]:grid-cols-[36px_minmax(0,1fr)]">
        <span className="grid size-10 place-items-center rounded-lg border border-[#422b28] bg-[#2b1d1b] text-[#f07a68]"><Film size={18} /></span>
        <div className="min-w-0"><h3 className="m-0 truncate text-xs font-semibold text-[#e5e9df]" title={video.name}>{video.name}</h3><div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-[9px] text-[#92988c]">{video.local_exists ? <><span>{formatSize(video.size ?? 0)}</span><span>{new Date(video.modified_at).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' })}</span></> : <span>Copie locale supprimée</span>}{upload?.video_id && <><a className="text-[#c8f05a] hover:underline" href={`https://www.youtube.com/watch?v=${upload.video_id}`} target="_blank" rel="noreferrer">Voir sur YouTube ↗</a><a className="text-[#c8f05a] hover:underline" href={`https://studio.youtube.com/video/${upload.video_id}/edit`} target="_blank" rel="noreferrer">Modifier dans Studio ↗</a></>}</div>
          {busy && <div className="mt-2 h-1 overflow-hidden rounded bg-[#302b28]"><i className="block h-full bg-[#f07a68] transition-all" style={{ width: `${Math.max(4, upload.progress)}%` }} /></div>}{upload?.status === 'failed' && <p className="mb-0 mt-1.5 break-words text-[9px] text-[#f18a7d]">{upload.error}</p>}
        </div>
        <div className="max-[620px]:col-span-2 max-[620px]:justify-self-end"><div className="flex flex-wrap items-center justify-end gap-2">{uploaded && video.local_exists && (video.in_use ? <span className="text-[9px] text-[#92988c]">Utilisée par une session</span> : <button className="secondary small" onClick={() => void deleteLocalVideo(video)} disabled={deletingPath === video.path} title="Supprimer la copie locale"><Trash2 size={13} /> {deletingPath === video.path ? 'Suppression…' : 'Supprimer localement'}</button>)}{hasYouTubeVideo && <button className="secondary small" onClick={() => void deleteYouTubeVideo(video)} disabled={deletingYouTubeId === upload?.id} title="Supprimer définitivement sur YouTube"><Trash2 size={13} /> {deletingYouTubeId === upload?.id ? 'Suppression…' : 'Supprimer de YouTube'}</button>}{uploaded && <span className="inline-flex items-center gap-1.5 text-[10px] text-[#c8f05a]"><Check size={13} /> Publiée</span>}{upload?.status === 'failed' && video.local_exists && <button className="secondary small" onClick={() => connected ? prepareUpload(video) : onConnect()}><SquarePlay size={13} /> {connected ? 'Réessayer' : 'Connecter YouTube'}</button>}{!uploaded && !busy && upload?.status !== 'failed' && video.local_exists && <button className="secondary small" onClick={() => connected ? prepareUpload(video) : onConnect()}><SquarePlay size={13} /> {connected ? 'Envoyer sur YouTube' : 'Connecter YouTube'}</button>}{busy && <span className="text-[10px] text-[#c5a58b]">{upload.status === 'queued' ? 'En attente' : `Envoi ${upload.progress}%`}</span>}{!video.local_exists && !hasYouTubeVideo && <span className="text-[10px] text-[#92988c]">Non publiée</span>}</div></div>
      </article>;
    })}</section> : <div className="panel grid min-h-56 place-items-center p-8 text-center"><div><Film size={27} className="mx-auto mb-3 text-[#8fab40]" /><h2 className="m-0 text-sm font-semibold text-[#e5e9df]">Aucun MP4 disponible</h2><p className="mb-0 mt-2 text-[10px] text-[#92988c]">Les vidéos du serveur média apparaîtront ici.</p></div></div>}
    </section>
    {mediaYoutubeUrl ? children(mediaYoutubeUrl) : <section className="grid gap-3 rounded-xl border border-[#2a2e29] bg-[#141612] p-4" aria-label="Étape 2 du workflow média" aria-live="polite">
      <div className="flex items-center justify-between gap-3"><div><div className="font-mono text-[9px] tracking-[.13em] text-[#b9da61]">ÉTAPE 2 · CALAGE VIDÉO</div><h2 className="m-0 mt-1 text-sm font-bold text-[#e8ecdf]">Caler la vidéo de session</h2></div><span className="rounded-full border border-[#343a31] px-2.5 py-1 font-mono text-[9px] text-[#92988c]">VERROUILLÉE</span></div>
      <p className="m-0 text-[10px] text-[#92988c]">Publie au moins une vidéo MP4 sur YouTube pour continuer.</p>
    </section>}
    {selectedVideo && <div className="modal-backdrop" onClick={() => !sending && setSelectedVideo(null)}><div className="upload-modal" role="dialog" aria-modal="true" aria-labelledby="media-upload-title" onClick={event => event.stopPropagation()}><button className="modal-close icon-button" onClick={() => setSelectedVideo(null)} disabled={sending}>×</button><div className="action-icon red"><SquarePlay size={19} /></div><div className="eyebrow">YOUTUBE · PLAYLIST KARTING</div><h2 id="media-upload-title">Publier cette vidéo</h2><p className="modal-sub">{selectedVideo.name} sera envoyée sur la chaîne connectée et ajoutée à la playlist « Karting ».</p><label>Titre<input value={title} onChange={event => setTitle(event.target.value)} maxLength={100} /></label><label>Description<textarea value={description} onChange={event => setDescription(event.target.value)} rows={4} maxLength={5000} placeholder="Description de la vidéo…" /></label><label>Visibilité<select value={privacy} onChange={event => setPrivacy(event.target.value)}><option value="private">Privée</option><option value="unlisted">Non répertoriée</option><option value="public">Publique</option></select></label><div className="modal-actions"><button className="secondary" onClick={() => setSelectedVideo(null)} disabled={sending}>Annuler</button><button className="primary" onClick={() => void submitUpload()} disabled={sending || !title.trim()}>{sending ? <LoaderCircle className="spin" size={14} /> : <Upload size={15} />} Mettre en file d’envoi</button></div></div></div>}
  </>;
}
