import { useEffect, useMemo, useRef, useState } from 'react';
import {
  OverlayLayoutReader,
  type OverlayMetricValue,
} from './OverlayLayoutReader';
import type { FlightTelemetryLayoutItem } from '../../layout/types';
import type { OverlayLayoutSize } from '../../layout/geometry';
import {
  loadYoutubeIframeApi,
  type YoutubeIframePlayer,
} from '../video/SynchronizedYoutubePip';

export type TelemetryReaderMedia =
  | { kind: 'youtube'; videoId: string; title: string }
  | {
      kind: 'file';
      src: string;
      title: string;
      captions?: readonly { src: string; language: string; label: string }[];
    };

export interface TelemetryReaderProps<TTelemetry> {
  media: TelemetryReaderMedia;
  layout: readonly FlightTelemetryLayoutItem[];
  canvas: OverlayLayoutSize;
  telemetryAtPlayerTime: (seconds: number) => TTelemetry;
  metricValues: (
    telemetry: TTelemetry
  ) => Readonly<Record<string, OverlayMetricValue>>;
  className?: string;
  onTimeChange?: (seconds: number) => void;
}

/** A configurable media player with a telemetry layout over the current media time. */
export function TelemetryReader<TTelemetry>({
  media,
  layout,
  canvas,
  telemetryAtPlayerTime,
  metricValues: toMetricValues,
  className,
  onTimeChange,
}: TelemetryReaderProps<TTelemetry>) {
  const youtubeHost = useRef<HTMLDivElement>(null);
  const youtubePlayer = useRef<YoutubeIframePlayer | null>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [youtubeReady, setYoutubeReady] = useState(false);
  const [playerError, setPlayerError] = useState<string | null>(null);
  const [retryAttempt, setRetryAttempt] = useState(0);
  const mediaKind = media.kind;
  const youtubeVideoId = media.kind === 'youtube' ? media.videoId : undefined;
  const fileSource = media.kind === 'file' ? media.src : undefined;

  useEffect(() => {
    setTime(0);
    setDuration(0);
    setPlaying(false);
    setYoutubeReady(false);
    setPlayerError(null);
    if (mediaKind !== 'youtube' || !youtubeVideoId) return;
    let active = true;
    let timer: number | undefined;
    void loadYoutubeIframeApi()
      .then((YT) => {
        if (!active || !youtubeHost.current) return;
        const mount = document.createElement('div');
        youtubeHost.current.replaceChildren(mount);
        const player = new YT.Player(mount, {
          videoId: youtubeVideoId,
          width: '100%',
          height: '100%',
          playerVars: { rel: 0, playsinline: 1 },
          events: {
            onReady: () => {
              if (!active) return;
              setYoutubeReady(true);
              timer = window.setInterval(() => {
                const current = youtubePlayer.current;
                if (!current) return;
                setTime(current.getCurrentTime());
                setDuration(current.getDuration());
                setPlaying(current.getPlayerState() === 1);
              }, 200);
            },
            onError: () => {
              if (!active) return;
              setPlayerError('La vidéo YouTube ne peut pas être lue.');
              setYoutubeReady(false);
              setPlaying(false);
              if (timer !== undefined) window.clearInterval(timer);
            },
          },
        });
        youtubePlayer.current = player;
      })
      .catch(() => {
        if (active) setPlayerError('Impossible de charger le lecteur YouTube.');
      });
    return () => {
      active = false;
      if (timer !== undefined) window.clearInterval(timer);
      youtubePlayer.current?.destroy();
      youtubePlayer.current = null;
    };
  }, [fileSource, mediaKind, retryAttempt, youtubeVideoId]);

  const values = useMemo(
    () => toMetricValues(telemetryAtPlayerTime(time)),
    [telemetryAtPlayerTime, time, toMetricValues]
  );
  useEffect(() => {
    onTimeChange?.(time);
  }, [onTimeChange, time]);

  const seek = (seconds: number) => {
    if (media.kind === 'youtube' && !youtubeReady) return;
    const next = Math.max(0, Math.min(duration || seconds, seconds));
    setTime(next);
    if (media.kind === 'youtube') youtubePlayer.current?.seekTo(next, true);
    else if (video.current) video.current.currentTime = next;
  };
  const togglePlayback = () => {
    if (media.kind === 'youtube') {
      if (!youtubeReady) return;
      if (youtubePlayer.current?.getPlayerState() === 1)
        youtubePlayer.current.pauseVideo();
      else youtubePlayer.current?.playVideo();
      return;
    }
    if (!video.current) return;
    if (video.current.paused) void video.current.play();
    else video.current.pause();
  };

  return (
    <div className={className} aria-label={media.title}>
      <div className="relative aspect-video overflow-hidden bg-black">
        {media.kind === 'youtube' ? (
          <div ref={youtubeHost} className="absolute inset-0 h-full w-full" />
        ) : (
          <>
            {/* Local media may provide optional subtitle files through `captions`. */}
            {/* oxlint-disable-next-line jsx-a11y/media-has-caption */}
            <video
              ref={video}
              className="absolute inset-0 h-full w-full object-contain"
              src={media.src}
              controls
              preload="metadata"
              aria-label={media.title}
              onTimeUpdate={(event) => {
                setTime(event.currentTarget.currentTime);
                setDuration(event.currentTarget.duration || 0);
              }}
              onPlaying={() => setPlaying(true)}
              onPause={() => setPlaying(false)}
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
          </>
        )}
        <OverlayLayoutReader
          layout={layout}
          metricValues={values}
          canvas={canvas}
        />
      </div>
      {media.kind === 'youtube' && (
        <div className="flex items-center gap-3 bg-black/80 p-2 text-white">
          {playerError ? (
            <span
              className="flex w-full items-center justify-between gap-3"
              role="alert"
            >
              <span>{playerError}</span>
              <button
                type="button"
                onClick={() => {
                  setPlayerError(null);
                  setRetryAttempt((attempt) => attempt + 1);
                }}
              >
                Réessayer
              </button>
            </span>
          ) : (
            <>
              <button
                type="button"
                onClick={togglePlayback}
                aria-label={playing ? 'Pause' : 'Play'}
                disabled={!youtubeReady}
              >
                {playing ? 'Ⅱ' : '▶'}
              </button>
              <input
                className="min-w-0 flex-1"
                type="range"
                min={0}
                max={duration || 0}
                step={0.1}
                value={Math.min(time, duration || time)}
                aria-label="Position de la vidéo"
                disabled={!youtubeReady}
                onChange={(event) => seek(Number(event.currentTarget.value))}
              />
              <span>
                {Math.floor(time)} / {Math.floor(duration)} s
              </span>
            </>
          )}
        </div>
      )}
    </div>
  );
}
