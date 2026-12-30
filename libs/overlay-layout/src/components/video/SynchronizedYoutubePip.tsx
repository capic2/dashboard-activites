import { useEffect, useRef } from 'react';
import {
  loadYoutubeIframeApi,
  type YoutubeIframePlayer,
} from '@dashboard-activites/telemetry-sync/react';

export interface SynchronizedYoutubePipProps {
  videoId: string;
  title: string;
  currentTime: number;
  isPlaying: boolean;
  offsetSeconds?: number;
  applyOffset?: boolean;
  className?: string;
}

/** Keeps a PiP YouTube player aligned with its parent media timeline. */
export function SynchronizedYoutubePip({
  videoId,
  title,
  currentTime,
  isPlaying,
  offsetSeconds = 0,
  applyOffset = false,
  className = 'pointer-events-auto h-full w-full border-0',
}: SynchronizedYoutubePipProps) {
  const host = useRef<HTMLDivElement>(null);
  const player = useRef<YoutubeIframePlayer | null>(null);
  const timeline = useRef({
    currentTime,
    isPlaying,
    offsetSeconds,
    applyOffset,
  });
  timeline.current = { currentTime, isPlaying, offsetSeconds, applyOffset };

  useEffect(() => {
    let active = true;
    let interval: number | undefined;
    let lastSeekAt = 0;
    void loadYoutubeIframeApi()
      .then((YT) => {
        if (!active || !host.current) return;
        const element = document.createElement('div');
        host.current.replaceChildren(element);
        const pip = new YT.Player(element, {
          videoId,
          width: '100%',
          height: '100%',
          playerVars: {
            controls: 1,
            playsinline: 1,
            rel: 0,
          },
          events: {
            onReady: () => {
              if (!active) return;
              const iframe = host.current?.querySelector('iframe');
              if (iframe) {
                Object.assign(iframe.style, {
                  position: 'relative',
                  display: 'block',
                  width: '100%',
                  height: '100%',
                  border: '0',
                });
              }
              pip.mute();
              interval = window.setInterval(() => {
                const activePlayer = player.current;
                if (!activePlayer) return;
                const state = timeline.current;
                const signedTime =
                  state.currentTime -
                  (state.applyOffset ? state.offsetSeconds : 0);
                const desiredTime = Math.max(0, signedTime);
                const pipTime = activePlayer.getCurrentTime();
                if (
                  activePlayer.getPlayerState() !== 3 &&
                  Math.abs(desiredTime - pipTime) > 0.75 &&
                  Date.now() - lastSeekAt >= 500
                ) {
                  activePlayer.seekTo(desiredTime, true);
                  lastSeekAt = Date.now();
                }
                const canPlay = state.isPlaying && signedTime >= 0;
                if (canPlay && activePlayer.getPlayerState() !== 1) {
                  activePlayer.playVideo();
                } else if (!canPlay && activePlayer.getPlayerState() !== 2) {
                  activePlayer.pauseVideo();
                }
              }, 250);
            },
          },
        });
        player.current = pip;
      })
      .catch(() => undefined);

    return () => {
      active = false;
      if (interval !== undefined) window.clearInterval(interval);
      player.current?.destroy();
      player.current = null;
    };
  }, [videoId]);

  return <div ref={host} className={className} aria-label={title} />;
}
