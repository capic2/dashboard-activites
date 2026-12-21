import { TELEMETRY_CANVAS_HEIGHT, TELEMETRY_CANVAS_WIDTH } from './types';
import type {
  FlightTelemetryLayoutItem,
  TelemetryLayout,
  TelemetryMainVideoSource,
} from './types';

export function serializeTelemetryLayoutXml(
  layout: readonly FlightTelemetryLayoutItem[],
  options?: {
    backgroundImage?: string;
    mainVideoSource?: TelemetryMainVideoSource;
  }
) {
  const groupIds = Array.from(
    new Set(
      layout
        .flatMap((item) => [item.groupId, item.parentGroupId])
        .filter((groupId): groupId is string => Boolean(groupId))
    )
  );
  const groups = groupIds
    .map((groupId) => {
      const groupItems = layout.filter((item) => item.groupId === groupId);
      const nestedItems = layout.filter(
        (item) => item.parentGroupId === groupId
      );
      const groupName =
        groupItems.find((item) => item.groupName)?.groupName ??
        nestedItems.find((item) => item.parentGroupName)?.parentGroupName;
      const color =
        groupItems.find((item) => item.groupBackgroundColor)
          ?.groupBackgroundColor ??
        nestedItems.find((item) => item.parentGroupBackgroundColor)
          ?.parentGroupBackgroundColor;
      const opacity =
        groupItems.find((item) => item.groupBackgroundOpacity !== undefined)
          ?.groupBackgroundOpacity ??
        nestedItems.find(
          (item) => item.parentGroupBackgroundOpacity !== undefined
        )?.parentGroupBackgroundOpacity;
      const borderRadius =
        groupItems.find((item) => item.groupBorderRadius !== undefined)
          ?.groupBorderRadius ??
        nestedItems.find((item) => item.parentGroupBorderRadius !== undefined)
          ?.parentGroupBorderRadius;
      const actualParent = groupItems.length
        ? groupItems[0].parentGroupId
        : undefined;
      return `<group id="${escapeXml(groupId)}"${actualParent ? ` parent="${escapeXml(actualParent)}"` : ''}${groupName ? ` name="${escapeXml(groupName)}"` : ''}${color ? ` background-color="${escapeXml(color)}"` : ''}${opacity !== undefined ? ` background-opacity="${opacity}"` : ''}${borderRadius !== undefined ? ` border-radius="${borderRadius}"` : ''} />`;
    })
    .join('');
  const backgroundImage = options
    ? options.backgroundImage
    : (layout as TelemetryLayout).backgroundImage;
  const background = backgroundImage
    ? ` background-image="${escapeXml(backgroundImage)}"`
    : '';
  const mainVideoSource = options
    ? options.mainVideoSource
    : (layout as TelemetryLayout).mainVideoSource;
  const mainSource =
    mainVideoSource && mainVideoSource !== 'auto'
      ? ` main-video-source="${escapeXml(mainVideoSource)}"`
      : '';
  const root = `<telemetry-layout version="1" width="1920" height="1080"${background}${mainSource}>${groups}${layout
    .map((item) => {
      const name = item.name ? ` label="${escapeXml(item.name)}"` : '';
      const group = item.groupId ? ` group="${escapeXml(item.groupId)}"` : '';
      let background = '';
      if (item.transparent === true) {
        background = ' background="transparent"';
      } else if (item.transparent === false) {
        background = ' background="solid"';
      }
      const backgroundColor = item.backgroundColor
        ? ` background-color="${escapeXml(item.backgroundColor)}"`
        : '';
      const foregroundColor = item.color
        ? ` color="${escapeXml(item.color)}"`
        : '';
      const backgroundOpacity =
        item.backgroundOpacity !== undefined
          ? ` background-opacity="${item.backgroundOpacity}"`
          : '';
      let border = '';
      if (item.border === true) {
        border = ' border="true"';
      } else if (item.border === false) {
        border = ' border="false"';
      }
      const labelVisibility =
        item.showLabel === false ? ' label-visible="false"' : '';
      const unitVisibility =
        item.type === 'widget' && item.showUnit === false
          ? ' unit-visible="false"'
          : '';
      const fontSize =
        item.fontSize !== undefined
          ? ` font-size="${item.fontSize}"`
          : '';
      const clickAction =
        item.type === 'widget' && item.clickAction
          ? ` click-action="${item.clickAction}"`
          : '';
      const longPressAction =
        item.type === 'widget' && item.longPressAction
          ? ` long-press-action="${item.longPressAction}"`
          : '';
      const variant =
        item.type === 'widget' && item.variant
          ? ` variant="${item.variant}"`
          : '';
      const valuePrefix =
        item.type === 'widget' && item.valuePrefix
          ? ` value-prefix="${escapeXml(item.valuePrefix)}"`
          : '';
      const valueAlign =
        item.type === 'widget' && item.valueAlign
          ? ` align="${item.valueAlign}"`
          : '';
      const textAlign =
        item.type === 'text' && item.textAlign
          ? ` align="${item.textAlign}"`
          : '';
      const widgetTextAlign =
        item.type === 'widget' && item.textAlign
          ? ` text-align="${item.textAlign}"`
          : '';
      const pipAction =
        item.type === 'pip'
          ? ` action="${item.action}" apply-offset="${item.applyOffset !== false}"`
          : '';
      const pipSource =
        item.type === 'pip' && item.source
          ? ` source="${escapeXml(item.source)}"`
          : '';
      const common = `id="${escapeXml(item.id)}"${name}${group}${background}${backgroundColor}${backgroundOpacity}${foregroundColor}${border}${labelVisibility}${unitVisibility}${fontSize}${clickAction}${longPressAction}${variant}${valuePrefix}${valueAlign}${textAlign}${widgetTextAlign} x="${(item.x / TELEMETRY_CANVAS_WIDTH).toFixed(12)}" y="${(item.y / TELEMETRY_CANVAS_HEIGHT).toFixed(12)}" width="${(item.width / TELEMETRY_CANVAS_WIDTH).toFixed(12)}" height="${(item.height / TELEMETRY_CANVAS_HEIGHT).toFixed(12)}" visible="${item.visible ? 'true' : 'false'}"`;
      if (item.type === 'icon') return `<icon ${common} name="${item.icon}" />`;
      if (item.type === 'text') {
        return `<text ${common} content="${escapeXml(item.content)}" />`;
      }
      if (item.type === 'pip')
        return `<pip ${common}${pipAction}${pipSource} />`;
      return `<widget ${common} metric="${escapeXml(item.metric)}" />`;
    })
    .join('')}</telemetry-layout>`;
  const document = new DOMParser().parseFromString(root, 'application/xml');
  if (document.querySelector('parsererror')) {
    throw new Error('Layout contains a character that XML 1.0 does not allow');
  }
  return new XMLSerializer().serializeToString(document);
}

function escapeXml(value: string) {
  return value.replace(
    /[<>&'"\t\n\r]/gu,
    (character) =>
      ({
        '<': '&lt;',
        '>': '&gt;',
        '&': '&amp;',
        "'": '&apos;',
        '"': '&quot;',
        '\t': '&#9;',
        '\n': '&#10;',
        '\r': '&#13;',
      })[character] ?? character
  );
}
