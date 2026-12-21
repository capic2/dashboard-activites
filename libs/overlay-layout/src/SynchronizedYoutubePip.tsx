import { useEffect, useRef } from 'react';

export interface YoutubeIframePlayer {
  destroy: () => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  getPlayerState: () => number;
  mute: () => void;
  pauseVideo: () => void;
  playVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
}

export interface YoutubeIframeApi {
  Player: new (
    element: HTMLElement,
    options: Record<string, unknown>
  ) => YoutubeIframePlayer;
}

type YoutubeWindow = {
  YT?: YoutubeIframeApi;
  onYouTubeIframeAPIReady?: () => void;
};

const youtubeWindow = () => window as unknown as YoutubeWindow;

let youtubeApiPromise: Promise<YoutubeIframeApi> | null = null;

export function loadYoutubeIframeApi(): Promise<YoutubeIframeApi> {
  const youtube = youtubeWindow();
  if (youtubeApiPromise) return youtubeApiPromise;
  if (youtube.YT?.Player) return Promise.resolve(youtube.YT);
  youtubeApiPromise = new Promise((resolve, reject) => {
    const existingScript = document.querySelector<HTMLScriptElement>(
      'script[src="https://www.youtube.com/iframe_api"]'
    );
    const script = existingScript ?? document.createElement('script');
    if (!existingScript) {
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
    }
    const timeout = window.setTimeout(() => {
      script.remove();
      youtubeApiPromise = null;
      reject(new Error('Timed out loading YouTube player API'));
    }, 15000);
    const fail = (message: string) => {
      window.clearTimeout(timeout);
      script.remove();
      youtubeApiPromise = null;
      reject(new Error(message));
    };
    const previous = youtube.onYouTubeIframeAPIReady;
    youtube.onYouTubeIframeAPIReady = () => {
      previous?.();
      if (youtube.YT?.Player) {
        window.clearTimeout(timeout);
        resolve(youtube.YT);
      } else {
        fail('YouTube player API is unavailable');
      }
    };
    script.onerror = () => {
      fail('Unable to load YouTube player API');
    };
    if (!script.isConnected) {
      document.head.appendChild(script);
    }
  });
  return youtubeApiPromise;
}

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
