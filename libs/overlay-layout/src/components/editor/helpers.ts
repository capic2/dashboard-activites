import type { FlightTelemetryLayoutItem } from '../../telemetry/layout';

export type DragMode = 'move' | 'resize';

export const MAX_LAYOUT_XML_LENGTH = 500_000;
export const MAX_BACKGROUND_IMAGE_LENGTH = 480_000;
export const SNAP_THRESHOLD = 24;
export const KEYBOARD_PIXEL_STEP_X = 1;
export const KEYBOARD_PIXEL_STEP_Y = 1;
export const MIN_ITEM_WIDTH = 48;
export const MIN_ITEM_HEIGHT = 24;

export function displayWidgetName(name: string) {
  return name.replace(/_/gu, ' ');
}

export function getHierarchyLabel(item: FlightTelemetryLayoutItem): string {
  let label: string;
  if (item.name) label = item.name;
  else if (item.type === 'widget') label = item.metric;
  else if (item.type === 'icon') label = item.icon;
  else if (item.type === 'text') label = item.content;
  else label = 'PiP vidéo';
  return displayWidgetName(label);
}

export function getHierarchySymbol(item: FlightTelemetryLayoutItem): string {
  if (item.type === 'widget') return '◈';
  if (item.type === 'icon') return '◆';
  if (item.type === 'text') return 'T';
  return '▣';
}

export function clamp(value: number, minimum: number, maximum: number) {
  return Math.max(minimum, Math.min(maximum, value));
}

export async function compressBackgroundImage(file: File, maxLength: number) {
  const original = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () =>
      typeof reader.result === 'string'
        ? resolve(reader.result)
        : reject(new Error('Unable to read background image'));
    reader.onerror = () =>
      reject(reader.error ?? new Error('Unable to read background image'));
    reader.readAsDataURL(file);
  });
  if (original.length <= maxLength) return original;

  const objectUrl = URL.createObjectURL(file);
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const loadedImage = new Image();
      loadedImage.onload = () => resolve(loadedImage);
      loadedImage.onerror = () => reject(new Error('Invalid background image'));
      loadedImage.src = objectUrl;
    });
    const sourceWidth = image.naturalWidth || image.width;
    const sourceHeight = image.naturalHeight || image.height;
    if (!sourceWidth || !sourceHeight)
      throw new Error('Invalid background image');

    const qualityLevels = [0.82, 0.68, 0.54, 0.4];
    const scaleLevels = [1, 0.8, 0.6, 0.4];
    for (const scaleLevel of scaleLevels) {
      const scale = Math.min(
        scaleLevel,
        1920 / sourceWidth,
        1080 / sourceHeight
      );
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(sourceWidth * scale));
      canvas.height = Math.max(1, Math.round(sourceHeight * scale));
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Canvas is unavailable');
      context.drawImage(image, 0, 0, canvas.width, canvas.height);

      for (const quality of qualityLevels) {
        const webp = canvas.toDataURL('image/webp', quality);
        const compressed = webp.startsWith('data:image/webp')
          ? webp
          : canvas.toDataURL('image/jpeg', quality);
        if (compressed.length <= maxLength) {
          return compressed;
        }
      }
    }
    throw new Error('Background image is too large after compression');
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
