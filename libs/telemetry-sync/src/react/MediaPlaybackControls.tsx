import type { ReactNode } from 'react';

export interface MediaPlaybackControlsProps {
  currentTime: number;
  duration: number;
  playing: boolean;
  onTogglePlayback: () => void;
  onSeek: (seconds: number) => void;
  playLabel: string;
  pauseLabel: string;
  positionLabel: string;
  playIcon?: ReactNode;
  pauseIcon?: ReactNode;
  className?: string;
  playButtonClassName?: string;
  timelineClassName?: string;
  timeClassName?: string;
  fullscreen?: boolean;
  onToggleFullscreen?: () => void;
  fullscreenLabel?: string;
  exitFullscreenLabel?: string;
  fullscreenIcon?: ReactNode;
  exitFullscreenIcon?: ReactNode;
  fullscreenButtonClassName?: string;
  step?: number;
  disabled?: boolean;
  timelineDisabled?: boolean;
}

function formatTime(seconds: number): string {
  const safeSeconds = Number.isFinite(seconds) ? Math.max(0, seconds) : 0;
  return `${Math.floor(safeSeconds / 60)}:${String(Math.floor(safeSeconds % 60)).padStart(2, '0')}`;
}

/** Shared React controls for video playback and timeline seeking. */
export function MediaPlaybackControls({
  currentTime,
  duration,
  playing,
  onTogglePlayback,
  onSeek,
  playLabel,
  pauseLabel,
  positionLabel,
  playIcon,
  pauseIcon,
  className = 'flex items-center gap-3',
  playButtonClassName = 'min-w-12 rounded px-1 py-1 font-semibold hover:bg-white/15 disabled:opacity-50',
  timelineClassName = 'min-w-0 flex-1',
  timeClassName = 'whitespace-nowrap font-mono tabular-nums',
  fullscreen = false,
  onToggleFullscreen,
  fullscreenLabel = 'Plein écran',
  exitFullscreenLabel = 'Quitter le plein écran',
  fullscreenIcon = '⛶',
  exitFullscreenIcon = '⤢',
  fullscreenButtonClassName = 'grid h-9 w-9 place-items-center rounded-md bg-black/70 text-lg text-white shadow hover:bg-black/90',
  step = 0.1,
  disabled = false,
  timelineDisabled = false,
}: MediaPlaybackControlsProps) {
  const safeDuration = Number.isFinite(duration) ? Math.max(0, duration) : 0;
  const safeCurrentTime = Number.isFinite(currentTime)
    ? Math.max(0, Math.min(safeDuration || currentTime, currentTime))
    : 0;
  return (
    <div
      className={className}
      onPointerDown={(event) => event.stopPropagation()}
    >
      <button
        type="button"
        className={playButtonClassName}
        onClick={onTogglePlayback}
        aria-label={playing ? pauseLabel : playLabel}
        disabled={disabled}
      >
        {playing
          ? (pauseIcon ?? `Ⅱ ${pauseLabel}`)
          : (playIcon ?? `▶ ${playLabel}`)}
      </button>
      <input
        className={timelineClassName}
        type="range"
        min={0}
        max={safeDuration}
        step={step}
        value={Math.min(safeCurrentTime, safeDuration || safeCurrentTime)}
        onChange={(event) => onSeek(Number(event.currentTarget.value))}
        aria-label={positionLabel}
        disabled={disabled || timelineDisabled || !safeDuration}
      />
      <span className={timeClassName}>
        {formatTime(safeCurrentTime)} / {formatTime(safeDuration)}
      </span>
      {onToggleFullscreen && (
        <button
          type="button"
          className={fullscreenButtonClassName}
          onClick={onToggleFullscreen}
          aria-label={fullscreen ? exitFullscreenLabel : fullscreenLabel}
          title={fullscreen ? exitFullscreenLabel : fullscreenLabel}
        >
          {fullscreen ? exitFullscreenIcon : fullscreenIcon}
        </button>
      )}
    </div>
  );
}
