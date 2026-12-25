import type { ReactNode } from 'react';
import {
  MediaPlaybackControls,
  type MediaPlaybackControlsProps,
} from './MediaPlaybackControls';
import {
  MediaPlaybackSurface,
  type MediaPlaybackSource,
  type MediaPlaybackSurfaceProps,
} from './MediaPlaybackSurface';

export interface MediaPlaybackViewProps {
  media: MediaPlaybackSource;
  controls?: MediaPlaybackControlsProps;
  controlsContainerClassName?: string;
  controlsContainerTestId?: string;
  controlsChildren?: ReactNode;
  surfaceClassName?: string;
  surfaceStyle?: MediaPlaybackSurfaceProps['style'];
  videoRef?: MediaPlaybackSurfaceProps['videoRef'];
  youtubeHostRef?: MediaPlaybackSurfaceProps['youtubeHostRef'];
  surfaceProps?: Omit<
    MediaPlaybackSurfaceProps,
    'media' | 'className' | 'style' | 'videoRef' | 'youtubeHostRef'
  >;
  children?: ReactNode;
}

/** Shared React composition for a media surface and its playback commands. */
export function MediaPlaybackView({
  media,
  controls,
  controlsContainerClassName,
  controlsContainerTestId,
  controlsChildren,
  surfaceClassName,
  surfaceStyle,
  videoRef,
  youtubeHostRef,
  surfaceProps,
  children,
}: MediaPlaybackViewProps) {
  return (
    <>
      <MediaPlaybackSurface
        media={media}
        className={surfaceClassName}
        style={surfaceStyle}
        videoRef={videoRef}
        youtubeHostRef={youtubeHostRef}
        {...surfaceProps}
      />
      {children}
      {controls &&
        (controlsContainerClassName ? (
          <div
            className={controlsContainerClassName}
            data-testid={controlsContainerTestId}
          >
            <MediaPlaybackControls {...controls} />
            {controlsChildren}
          </div>
        ) : (
          <>
            <MediaPlaybackControls {...controls} />
            {controlsChildren}
          </>
        ))}
    </>
  );
}
