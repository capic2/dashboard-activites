import { alignOverlayLayoutElements, getOverlayLayoutBounds } from '../layoutGeometry';
import { TELEMETRY_PIP_VIDEO_SOURCES } from './types';
import type {
  FlightTelemetryLayoutItemBase,
  FlightTelemetryLayoutItem,
  TelemetryLayout,
  TelemetryLayoutGroupBounds,
  TelemetryPipVideoSource,
} from './types';
import { TELEMETRY_CANVAS_HEIGHT, TELEMETRY_CANVAS_WIDTH } from './types';

export function groupTelemetryLayoutSelection(
  layout: FlightTelemetryLayoutItem[],
  selectedIds: readonly string[],
  newGroupId: string,
  newGroupName: string
): FlightTelemetryLayoutItem[] {
  if (selectedIds.length < 2) return layout;

  const selectedIdSet = new Set(selectedIds);
  const selectedItems = layout.filter((item) => selectedIdSet.has(item.id));
  if (selectedItems.length < 2) return layout;
  const withMetadata = (items: FlightTelemetryLayoutItem[]) =>
    withLayoutMetadata(
      items,
      (layout as TelemetryLayout).backgroundImage,
      (layout as TelemetryLayout).mainVideoSource
    );
  const existingGroupIds = new Set(
    selectedItems
      .map((item) => item.groupId)
      .filter((groupId): groupId is string => Boolean(groupId))
  );
  const completeGroupIds = new Set(
    [...existingGroupIds].filter((groupId) =>
      layout
        .filter((item) => item.groupId === groupId)
        .every((item) => selectedIdSet.has(item.id))
    )
  );
  const incompleteGroupIds = [...existingGroupIds].filter(
    (groupId) => !completeGroupIds.has(groupId)
  );
  const parentGroupIds = new Set(
    selectedItems.map((item) => item.parentGroupId)
  );
  const parentMetadataFrom = (
    targetGroupId: string,
    targetGroup: FlightTelemetryLayoutItem
  ) => ({
    parentGroupId: targetGroupId,
    parentGroupName: targetGroup.groupName ?? targetGroupId,
    parentGroupBackgroundColor: targetGroup.groupBackgroundColor,
    parentGroupBackgroundOpacity: targetGroup.groupBackgroundOpacity,
    parentGroupBorderRadius: targetGroup.groupBorderRadius,
  });
  const isParentGroup = (groupId: string) =>
    layout.some((item) => item.parentGroupId === groupId);

  if (
    selectedItems.every((item) => item.groupId) &&
    completeGroupIds.size > 0 &&
    incompleteGroupIds.length === 1
  ) {
    const targetGroupId = incompleteGroupIds[0];
    const targetGroup = layout.find((item) => item.groupId === targetGroupId);
    if (targetGroup && !targetGroup.parentGroupId) {
      if ([...completeGroupIds].some(isParentGroup)) return layout;
      return withMetadata(layout.map((item) =>
        selectedIdSet.has(item.id) &&
        item.groupId &&
        completeGroupIds.has(item.groupId)
          ? {
              ...item,
              ...parentMetadataFrom(targetGroupId, targetGroup),
            }
          : item
      ));
    }
  }

  const selectedWholeGroups =
    completeGroupIds.size >= 2 &&
    incompleteGroupIds.length === 0 &&
    selectedItems.every((item) => item.groupId) &&
    selectedItems.every(
      (item) => item.groupId && completeGroupIds.has(item.groupId)
    );

  if (selectedWholeGroups) {
    const rootGroupCandidates = selectedIds
      .map((id) => layout.find((item) => item.id === id)?.groupId)
      .filter(
        (groupId): groupId is string =>
          Boolean(groupId) &&
          !layout.find((item) => item.groupId === groupId)?.parentGroupId
      );
    const targetGroupId = rootGroupCandidates[0];
    const targetGroup = targetGroupId
      ? layout.find((item) => item.groupId === targetGroupId)
      : undefined;
    if (!targetGroupId || !targetGroup) return layout;
    if (
      [...completeGroupIds].some(
        (groupId) => groupId !== targetGroupId && isParentGroup(groupId)
      )
    )
      return layout;

    return withMetadata(layout.map((item) => {
      if (
        !selectedIdSet.has(item.id) ||
        item.groupId === targetGroupId ||
        !item.groupId
      )
        return item;
      return {
        ...item,
        ...parentMetadataFrom(targetGroupId, targetGroup),
      };
    }));
  }

  if (existingGroupIds.size > 1 && [...existingGroupIds].some(isParentGroup))
    return layout;

  const existingGroupId =
    existingGroupIds.size === 1 ? [...existingGroupIds][0] : undefined;
  const existingGroupName = existingGroupId
    ? layout.find((item) => item.groupId === existingGroupId)?.groupName
    : undefined;
  const existingGroupItem = existingGroupId
    ? (layout.find(
        (item) =>
          item.groupId === existingGroupId && !selectedIdSet.has(item.id)
      ) ?? layout.find((item) => item.groupId === existingGroupId))
    : undefined;
  let parentMetadata: Partial<
    Pick<
      FlightTelemetryLayoutItemBase,
      | 'parentGroupId'
      | 'parentGroupName'
      | 'parentGroupBackgroundColor'
      | 'parentGroupBackgroundOpacity'
      | 'parentGroupBorderRadius'
    >
  > = {};
  if (existingGroupItem) {
    parentMetadata = {
      parentGroupId: existingGroupItem.parentGroupId,
      parentGroupName: existingGroupItem.parentGroupName,
      parentGroupBackgroundColor: existingGroupItem.parentGroupBackgroundColor,
      parentGroupBackgroundOpacity:
        existingGroupItem.parentGroupBackgroundOpacity,
      parentGroupBorderRadius: existingGroupItem.parentGroupBorderRadius,
    };
  } else if (parentGroupIds.size !== 1) {
    parentMetadata = {
      parentGroupId: undefined,
      parentGroupName: undefined,
      parentGroupBackgroundColor: undefined,
      parentGroupBackgroundOpacity: undefined,
      parentGroupBorderRadius: undefined,
    };
  }
  const groupStyle = existingGroupItem
    ? {
        groupBackgroundColor: existingGroupItem.groupBackgroundColor,
        groupBackgroundOpacity: existingGroupItem.groupBackgroundOpacity,
        groupBorderRadius: existingGroupItem.groupBorderRadius,
      }
    : {};
  return withMetadata(layout.map((item) => {
    if (!selectedIdSet.has(item.id)) return item;
    return {
      ...item,
      groupId: existingGroupId ?? newGroupId,
      groupName: existingGroupName ?? newGroupName,
      ...groupStyle,
      ...parentMetadata,
    };
  }));
}

export type TelemetryAlignmentDirection =
  | 'left'
  | 'center'
  | 'right'
  | 'top'
  | 'middle'
  | 'bottom'
  | 'row'
  | 'column';

export function alignTelemetryLayoutItems(
  layout: readonly FlightTelemetryLayoutItem[],
  selectedIds: readonly string[],
  direction: TelemetryAlignmentDirection
): FlightTelemetryLayoutItem[] {
  const alignment =
    direction === 'center'
      ? 'centerX'
      : direction === 'middle'
        ? 'centerY'
        : direction;
  return withLayoutMetadata(alignOverlayLayoutElements(layout, selectedIds, alignment, {
    clamp: true,
    size: { width: TELEMETRY_CANVAS_WIDTH, height: TELEMETRY_CANVAS_HEIGHT },
  }), (layout as TelemetryLayout).backgroundImage, (layout as TelemetryLayout).mainVideoSource);
}

export function getTelemetryLayoutGroupBounds(
  layout: readonly FlightTelemetryLayoutItem[],
  groupId: string
): TelemetryLayoutGroupBounds | null {
  const items = layout.filter(
    (item) => item.groupId === groupId || item.parentGroupId === groupId
  );
  return getOverlayLayoutBounds(items);
}


function withLayoutMetadata(
  items: FlightTelemetryLayoutItem[],
  backgroundImage?: string,
  rawMainVideoSource?: string
): TelemetryLayout {
  Object.defineProperty(items, 'backgroundImage', {
    value: backgroundImage,
    enumerable: false,
    configurable: true,
    writable: true,
  });
  Object.defineProperty(items, 'mainVideoSource', {
    value: TELEMETRY_PIP_VIDEO_SOURCES.includes(
      rawMainVideoSource as TelemetryPipVideoSource
    )
      ? rawMainVideoSource
      : 'auto',
    enumerable: false,
    configurable: true,
    writable: true,
  });
  return items as TelemetryLayout;
}
