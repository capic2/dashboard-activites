import type { CSSProperties, Ref, VideoHTMLAttributes } from 'react';

export type MediaPlaybackSource =
  | { kind: 'youtube'; videoId: string; title?: string }
  | {
      kind: 'file';
      src: string;
      title?: string;
      captions?: readonly { src: string; language: string; label: string }[];
    };

type MediaVideoProps = Pick<
  VideoHTMLAttributes<HTMLVideoElement>,
  | 'controls'
  | 'playsInline'
  | 'preload'
  | 'muted'
  | 'onPlay'
  | 'onPause'
  | 'onLoadedMetadata'
  | 'onTimeUpdate'
  | 'onSeeked'
  | 'onClick'
  | 'onPlaying'
  | 'onWaiting'
  | 'onEnded'
>;

export interface MediaPlaybackSurfaceProps extends MediaVideoProps {
  media: MediaPlaybackSource;
  className?: string;
  style?: CSSProperties;
  videoRef?: Ref<HTMLVideoElement>;
  youtubeHostRef?: Ref<HTMLDivElement>;
}

/** Shared React surface for local video and an externally managed YouTube player. */
export function MediaPlaybackSurface({
  media,
  className,
  style,
  videoRef,
  youtubeHostRef,
  controls = false,
  playsInline = false,
  preload = 'metadata',
  muted,
  onPlay,
  onPause,
  onLoadedMetadata,
  onTimeUpdate,
  onSeeked,
  onClick,
  onPlaying,
  onWaiting,
  onEnded,
}: MediaPlaybackSurfaceProps) {
  if (media.kind === 'youtube') {
    return (
      <div className={className} style={style} aria-label={media.title}>
        <div ref={youtubeHostRef} className="h-full w-full" />
      </div>
    );
  }

  return (
    // oxlint-disable-next-line jsx-a11y/media-has-caption
    <video
      ref={videoRef}
      src={media.src}
      controls={controls}
      playsInline={playsInline}
      preload={preload}
      muted={muted}
      onPlay={onPlay}
      onPause={onPause}
      onLoadedMetadata={onLoadedMetadata}
      onTimeUpdate={onTimeUpdate}
      onSeeked={onSeeked}
      onClick={onClick}
      onPlaying={onPlaying}
      onWaiting={onWaiting}
      onEnded={onEnded}
      className={className}
      style={style}
      aria-label={media.title}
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
  );
}
