export const DEFAULT_OVERLAY_CANVAS = { width: 1920, height: 1080 } as const;

export interface OverlayLayoutElement {
  id: string;
  x: number;
  y: number;
  width?: number;
  height?: number;
  visible?: boolean;
}

export interface OverlayLayoutSize {
  width: number;
  height: number;
}

export const DEFAULT_OVERLAY_ELEMENT_SIZE = { width: 280, height: 110 } as const;

/** Resolve missing or invalid widget dimensions and keep the box inside its canvas. */
export function resolveOverlayLayoutGeometry<T extends OverlayLayoutElement>(
  element: T,
  canvas: OverlayLayoutSize = DEFAULT_OVERLAY_CANVAS,
  defaultSize: OverlayLayoutSize = DEFAULT_OVERLAY_ELEMENT_SIZE
): T & Required<Pick<OverlayLayoutElement, 'x' | 'y' | 'width' | 'height'>> {
  const resolveDimension = (
    value: number | undefined,
    fallback: number,
    maximum: number
  ) => {
    const dimension =
      value !== undefined && Number.isFinite(value) && value > 0
        ? value
        : fallback;
    return Math.max(1, Math.min(maximum, dimension));
  };
  const width = resolveDimension(element.width, defaultSize.width, canvas.width);
  const height = resolveDimension(
    element.height,
    defaultSize.height,
    canvas.height
  );
  const x = Number.isFinite(element.x) ? element.x : 0;
  const y = Number.isFinite(element.y) ? element.y : 0;

  return {
    ...element,
    x: Math.max(0, Math.min(canvas.width - width, x)),
    y: Math.max(0, Math.min(canvas.height - height, y)),
    width,
    height,
  };
}

export type OverlayLayoutAlignment =
  | 'left'
  | 'centerX'
  | 'right'
  | 'top'
  | 'centerY'
  | 'bottom'
  | 'row'
  | 'column';

export type OverlayLayoutAlignmentStrategy =
  | 'first-selected'
  | 'selection-bounds';

export function clampOverlayLayoutElement<T extends OverlayLayoutElement>(
  element: T,
  size: OverlayLayoutSize = DEFAULT_OVERLAY_CANVAS,
  elementSize: OverlayLayoutSize = {
    width: element.width ?? 0,
    height: element.height ?? 0,
  }
): T {
  return {
    ...element,
    x: Math.max(0, Math.min(size.width - elementSize.width, element.x)),
    y: Math.max(0, Math.min(size.height - elementSize.height, element.y)),
  };
}

export function getOverlayLayoutBounds<T extends OverlayLayoutElement>(
  elements: readonly T[],
  sizeFor: (element: T) => OverlayLayoutSize = (element) => ({
    width: element.width ?? 0,
    height: element.height ?? 0,
  })
) {
  if (!elements.length) return null;
  const boxes = elements.map((element) => {
    const size = sizeFor(element);
    return {
      left: element.x,
      top: element.y,
      right: element.x + size.width,
      bottom: element.y + size.height,
    };
  });
  const left = Math.min(...boxes.map((box) => box.left));
  const top = Math.min(...boxes.map((box) => box.top));
  const right = Math.max(...boxes.map((box) => box.right));
  const bottom = Math.max(...boxes.map((box) => box.bottom));
  return { x: left, y: top, width: right - left, height: bottom - top };
}

export function alignOverlayLayoutElements<T extends OverlayLayoutElement>(
  elements: readonly T[],
  selectedIds: readonly string[],
  alignment: OverlayLayoutAlignment,
  options: {
    strategy?: OverlayLayoutAlignmentStrategy;
    size?: OverlayLayoutSize;
    sizeFor?: (element: T) => OverlayLayoutSize;
    clamp?: boolean;
  } = {}
): T[] {
  const selected = selectedIds
    .map((id) => elements.find((element) => element.id === id))
    .filter((element): element is T => Boolean(element));
  if (selected.length < 2) return [...elements];

  const sizeFor =
    options.sizeFor ??
    ((element: T) => ({
      width: element.width ?? 0,
      height: element.height ?? 0,
    }));
  const strategy = options.strategy ?? 'first-selected';
  const anchor =
    strategy === 'first-selected'
      ? (() => {
          const first = selected[0];
          const size = sizeFor(first);
          return {
            left: first.x,
            top: first.y,
            right: first.x + size.width,
            bottom: first.y + size.height,
          };
        })()
      : (() => {
          const bounds = getOverlayLayoutBounds(selected, sizeFor);
          return bounds
            ? {
                left: bounds.x,
                top: bounds.y,
                right: bounds.x + bounds.width,
                bottom: bounds.y + bounds.height,
              }
            : { left: 0, top: 0, right: 0, bottom: 0 };
        })();
  const selectedSet = new Set(selectedIds);

  return elements.map((element) => {
    if (!selectedSet.has(element.id)) return element;
    const itemSize = sizeFor(element);
    let x = element.x;
    let y = element.y;
    if (alignment === 'left' || alignment === 'column') x = anchor.left;
    if (alignment === 'centerX') {
      x = (anchor.left + anchor.right - itemSize.width) / 2;
    }
    if (alignment === 'right') x = anchor.right - itemSize.width;
    if (alignment === 'top' || alignment === 'row') y = anchor.top;
    if (alignment === 'centerY') {
      y = (anchor.top + anchor.bottom - itemSize.height) / 2;
    }
    if (alignment === 'bottom') y = anchor.bottom - itemSize.height;
    const aligned = { ...element, x, y };
    return options.clamp
      ? clampOverlayLayoutElement(aligned, options.size, itemSize)
      : aligned;
  });
}
