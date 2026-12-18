import type { OverlayWidget } from './api';

export const KARTING_OVERLAY_CANVAS = { width: 1920, height: 1080 } as const;

const DEFAULT_WIDGET_SIZE = { width: 280, height: 110 } as const;

function finiteSize(value: number | undefined, fallback: number, maximum: number) {
  if (value === undefined || !Number.isFinite(value)) return fallback;
  return Math.max(1, Math.min(maximum, value));
}

/** Resolve legacy layouts without dimensions the same way in the editor and reader. */
export function overlayWidgetGeometry(widget: OverlayWidget) {
  const width = finiteSize(
    widget.width,
    DEFAULT_WIDGET_SIZE.width,
    KARTING_OVERLAY_CANVAS.width
  );
  const height = finiteSize(
    widget.height,
    DEFAULT_WIDGET_SIZE.height,
    KARTING_OVERLAY_CANVAS.height
  );
  const x = Number.isFinite(widget.x) ? widget.x : 0;
  const y = Number.isFinite(widget.y) ? widget.y : 0;

  return {
    x: Math.max(0, Math.min(KARTING_OVERLAY_CANVAS.width - width, x)),
    y: Math.max(0, Math.min(KARTING_OVERLAY_CANVAS.height - height, y)),
    width,
    height,
  };
}
