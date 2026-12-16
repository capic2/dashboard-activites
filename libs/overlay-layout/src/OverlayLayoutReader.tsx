import type { CSSProperties, ReactNode } from 'react';
import {
  DEFAULT_OVERLAY_CANVAS,
  type OverlayLayoutElement,
  type OverlayLayoutSize,
} from './layoutGeometry';

const EMPTY_GROUP_BACKGROUNDS: readonly OverlayLayoutGroupBackground[] = [];

export interface OverlayLayoutGroupBackground {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
  opacity?: number;
  borderRadius?: number;
}

export interface OverlayLayoutReaderProps<T extends OverlayLayoutElement> {
  layout: readonly T[];
  renderItem: (item: T) => ReactNode;
  canvas?: OverlayLayoutSize;
  backgroundImage?: string;
  groupBackgrounds?: readonly OverlayLayoutGroupBackground[];
  className?: string;
  style?: CSSProperties;
}

export function OverlayLayoutReader<T extends OverlayLayoutElement>({
  layout,
  renderItem,
  canvas = DEFAULT_OVERLAY_CANVAS,
  backgroundImage,
  groupBackgrounds = EMPTY_GROUP_BACKGROUNDS,
  className = 'pointer-events-none absolute inset-0',
  style,
}: OverlayLayoutReaderProps<T>) {
  return (
    <div
      className={className}
      style={{
        containerType: 'inline-size',
        backgroundImage: backgroundImage
          ? `url(${JSON.stringify(backgroundImage)})`
          : undefined,
        backgroundSize: backgroundImage ? 'cover' : undefined,
        backgroundPosition: backgroundImage ? 'center' : undefined,
        ...style,
      }}
    >
      {groupBackgrounds.map((group) => (
        <div
          key={`group-background-${group.id}`}
          aria-hidden="true"
          className="pointer-events-none absolute"
          style={{
            left: `${(group.x / canvas.width) * 100}%`,
            top: `${(group.y / canvas.height) * 100}%`,
            width: `${(group.width / canvas.width) * 100}%`,
            height: `${(group.height / canvas.height) * 100}%`,
            borderRadius: `${((group.borderRadius ?? 12) / canvas.width) * 100}cqw`,
            backgroundColor: group.color,
            opacity: group.opacity ?? 0.25,
          }}
        />
      ))}
      {layout
        .filter((item) => item.visible !== false)
        .map((item) => (
          <div
            key={item.id}
            className="pointer-events-none absolute"
            style={{
              left: `${(item.x / canvas.width) * 100}%`,
              top: `${(item.y / canvas.height) * 100}%`,
              width: `${((item.width ?? 0) / canvas.width) * 100}%`,
              height: `${((item.height ?? 0) / canvas.height) * 100}%`,
            }}
          >
            {renderItem(item)}
          </div>
        ))}
    </div>
  );
}
