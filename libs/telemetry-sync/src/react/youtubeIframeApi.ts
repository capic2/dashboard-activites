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
