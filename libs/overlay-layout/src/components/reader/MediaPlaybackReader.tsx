import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import {
  loadYoutubeIframeApi,
  type YoutubeIframePlayer,
} from '../video/SynchronizedYoutubePip';

export type MediaPlaybackSource =
  | { kind: 'youtube'; videoId: string; title?: string }
  | {
      kind: 'file';
      src: string;
      title?: string;
      captions?: readonly { src: string; language: string; label: string }[];
    };

export interface MediaPlaybackReaderProps {
  media: MediaPlaybackSource;
  children?: ReactNode;
  className?: string;
  mediaStyle?: CSSProperties;
  onTimeChange?: (seconds: number) => void;
  onPlaybackChange?: (playing: boolean) => void;
}

/** Shared media surface and playback controls for telemetry previews. */
export function MediaPlaybackReader({
  media,
  children,
  className = '',
  mediaStyle,
  onTimeChange,
  onPlaybackChange,
}: MediaPlaybackReaderProps) {
  const preview = useRef<HTMLDivElement>(null);
  const youtubeHost = useRef<HTMLDivElement>(null);
  const youtubePlayer = useRef<YoutubeIframePlayer | null>(null);
  const video = useRef<HTMLVideoElement>(null);
  const onTimeChangeRef = useRef(onTimeChange);
  const onPlaybackChangeRef = useRef(onPlaybackChange);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [paused, setPaused] = useState(true);
  const [ready, setReady] = useState(media.kind === 'file');
  const [fullscreen, setFullscreen] = useState(false);
  const [playerError, setPlayerError] = useState<string | null>(null);
  const [retryAttempt, setRetryAttempt] = useState(0);
  const youtubeId = media.kind === 'youtube' ? media.videoId : undefined;
  const fileSource = media.kind === 'file' ? media.src : undefined;

  useEffect(() => {
    setTime(0);
    setDuration(0);
    setPlaying(false);
    setPaused(true);
    setReady(media.kind === 'file');
    setPlayerError(null);
    if (!youtubeId) return;
    let active = true;
    let timer: number | undefined;
    void loadYoutubeIframeApi()
      .then((YT) => {
        if (!active || !youtubeHost.current) return;
        const mount = document.createElement('div');
        youtubeHost.current.replaceChildren(mount);
        const player = new YT.Player(mount, {
          videoId: youtubeId,
          width: '100%',
          height: '100%',
          playerVars: {
            rel: 0,
            modestbranding: 1,
            controls: 0,
            fs: 0,
            disablekb: 1,
          },
          events: {
            onReady: () => {
              if (!active) return;
              setReady(true);
              timer = window.setInterval(() => {
                const current = youtubePlayer.current;
                if (!current) return;
                setTime(current.getCurrentTime());
                setDuration(current.getDuration());
                const state = current.getPlayerState();
                setPlaying(state === 1);
                if (state === 1) setPaused(false);
                else if (state === 0 || state === 2 || state === -1)
                  setPaused(true);
              }, 200);
            },
            onError: () => {
              if (!active) return;
              setPlayerError('La vidéo YouTube ne peut pas être lue.');
              setReady(false);
              setPlaying(false);
              if (timer !== undefined) window.clearInterval(timer);
            },
          },
        });
        youtubePlayer.current = player;
      })
      .catch(() => {
        if (active) {
          setPlayerError('Impossible de charger le lecteur YouTube.');
          setReady(false);
        }
      });
    return () => {
      active = false;
      if (timer !== undefined) window.clearInterval(timer);
      youtubePlayer.current?.destroy();
      youtubePlayer.current = null;
    };
  }, [fileSource, media.kind, retryAttempt, youtubeId]);

  useEffect(() => {
    onTimeChangeRef.current = onTimeChange;
  }, [onTimeChange]);
  useEffect(() => {
    onPlaybackChangeRef.current = onPlaybackChange;
  }, [onPlaybackChange]);
  useEffect(() => {
    onTimeChangeRef.current?.(time);
  }, [time]);
  useEffect(() => {
    onPlaybackChangeRef.current?.(playing);
  }, [playing]);
  useEffect(() => {
    const handleFullscreenChange = () =>
      setFullscreen(document.fullscreenElement === preview.current);
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () =>
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  const seek = (seconds: number) => {
    const next = Math.max(0, Math.min(duration || seconds, seconds));
    setTime(next);
    if (media.kind === 'youtube') youtubePlayer.current?.seekTo(next, true);
    else if (video.current) video.current.currentTime = next;
  };
  const togglePlayback = () => {
    if (media.kind === 'youtube') {
      if (!ready) return;
      const currentPlayer = youtubePlayer.current;
      if (!currentPlayer) return;
      if (paused) currentPlayer.playVideo();
      else currentPlayer.pauseVideo();
      return;
    }
    if (!video.current) return;
    if (paused) void video.current.play();
    else video.current.pause();
  };
  const toggleFullscreen = () => {
    if (document.fullscreenElement === preview.current)
      void document.exitFullscreen();
    else if (preview.current?.requestFullscreen)
      void preview.current.requestFullscreen();
  };

  const containerStyle: CSSProperties = fullscreen
    ? {
        position: 'fixed',
        zIndex: 10000,
        inset: 0,
        width: '100vw',
        height: '100dvh',
        maxWidth: 'none',
        maxHeight: 'none',
        aspectRatio: 'auto',
        display: 'grid',
        placeItems: 'center',
        overflow: 'visible',
        background: '#050606',
      }
    : { maxWidth: 'min(100%, 764.44px)', marginInline: 'auto' };

  return (
    <div
      ref={preview}
      className={`youtube-overlay-preview relative aspect-video overflow-hidden bg-black ${className}`}
      style={containerStyle}
      aria-label={media.title}
    >
      <div
        className="youtube-overlay-stage absolute inset-0"
        style={{
          containerType: 'inline-size',
          ...(fullscreen
            ? {
                position: 'relative',
                inset: 'auto',
                width: 'min(100vw, 177.7778dvh)',
                height: 'min(100dvh, 56.25vw)',
              }
            : {}),
        }}
      >
        {media.kind === 'youtube' ? (
          <div
            className="youtube-iframe-host pointer-events-none absolute inset-0 h-full w-full"
            style={mediaStyle}
          >
            <div
              ref={youtubeHost}
              className="youtube-iframe-mount h-full w-full"
            />
          </div>
        ) : (
          // oxlint-disable-next-line jsx-a11y/media-has-caption
          <video
            ref={video}
            className="youtube-local-video absolute inset-0 h-full w-full object-contain"
            style={mediaStyle}
            controls={false}
            preload="metadata"
            src={media.src}
            aria-label={media.title}
            onLoadedMetadata={(event) => {
              setTime(event.currentTarget.currentTime);
              setDuration(event.currentTarget.duration || 0);
            }}
            onTimeUpdate={(event) => {
              setTime(event.currentTarget.currentTime);
              setDuration(event.currentTarget.duration || 0);
            }}
            onSeeked={(event) => setTime(event.currentTarget.currentTime)}
            onPlay={() => setPaused(false)}
            onPlaying={() => {
              setPaused(false);
              setPlaying(true);
            }}
            onWaiting={() => setPlaying(false)}
            onPause={() => {
              setPaused(true);
              setPlaying(false);
            }}
            onEnded={() => {
              setPaused(true);
              setPlaying(false);
            }}
          >
            {media.captions?.map((caption) => (
              <track
                key={`${caption.language}:${caption.src}`}
                kind="captions"
                src={caption.src}
                srcLang={caption.language}
                label={caption.label}
              />
            ))}
          </video>
        )}
        {children}
      </div>
      {media.kind === 'youtube' && !ready && (
        <div
          className="absolute left-1/2 top-1/2 z-10 -translate-x-1/2 -translate-y-1/2 rounded bg-black/75 px-3 py-2 text-xs text-white"
          role={playerError ? 'alert' : 'status'}
        >
          {playerError ? (
            <span className="flex items-center gap-3">
              {playerError}
              <button
                type="button"
                className="underline"
                onClick={() => setRetryAttempt((attempt) => attempt + 1)}
              >
                Réessayer
              </button>
            </span>
          ) : (
            'Chargement de la vidéo…'
          )}
        </div>
      )}
      <div
        className="absolute bottom-3 left-3 z-10 flex max-w-[calc(100%-5rem)] items-center gap-3 rounded-lg border border-white/20 bg-black/75 px-3 py-2 text-xs text-white shadow-lg"
        onPointerDown={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          className="min-w-12 rounded px-1 py-1 font-semibold hover:bg-white/15 disabled:opacity-50"
          onClick={togglePlayback}
          aria-label={paused ? 'Lire la vidéo' : 'Mettre en pause'}
          disabled={media.kind === 'youtube' && !ready}
        >
          {paused ? '▶ Lecture' : 'Ⅱ Pause'}
        </button>
        <input
          className="w-[min(34vw,420px)] accent-[#c8f05a]"
          type="range"
          min="0"
          max="1000"
          value={duration ? Math.round((time / duration) * 1000) : 0}
          onChange={(event) =>
            seek((duration * Number(event.target.value)) / 1000)
          }
          aria-label="Position de la vidéo"
          disabled={!ready}
        />
        <span className="whitespace-nowrap font-mono tabular-nums">
          {Math.floor(time / 60)}:
          {String(Math.floor(time % 60)).padStart(2, '0')} /{' '}
          {Math.floor(duration / 60)}:
          {String(Math.floor(duration % 60)).padStart(2, '0')}
        </span>
      </div>
      <button
        type="button"
        className="absolute bottom-3 right-3 z-10 grid h-9 w-9 place-items-center rounded-md bg-black/70 text-lg text-white shadow hover:bg-black/90"
        onClick={toggleFullscreen}
        aria-label={fullscreen ? 'Quitter le plein écran' : 'Plein écran'}
        title={fullscreen ? 'Quitter le plein écran' : 'Plein écran'}
      >
        {fullscreen ? '⤢' : '⛶'}
      </button>
    </div>
  );
}
