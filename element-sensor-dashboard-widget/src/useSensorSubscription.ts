/**
 * Custom hook that subscribes to real-time sensor broadcasts.
 *
 * This wraps the widget-sdk's useDataSubscription hook with a
 * ts-object binding. Each sensor broadcasts on:
 *   {ecosystem}/broadcast/tsObject/{tsObjectId}/{channelId}
 *
 * The hook returns a Map of channelId → IResolvedDataPoint with the
 * latest value for each channel, updated in real time as new samples
 * arrive.
 */

import { useDataSubscription } from '@beaml1ve/widget-sdk/hooks';
import {
  buildResolutionBinding,
  PageDataSourceType,
  type IResolvedDataPoint,
} from '@beaml1ve/widget-sdk';
import { useMemo } from 'react';

export function useSensorSubscription(
  tsObjectId: string,
  channels: string[],
): Map<string, IResolvedDataPoint> {
  // Build a ResolutionBinding — the standard way to tell the widget-sdk
  // which data source you want to subscribe to. The binding describes
  // the type (tsObject, query, page, etc.) and the reference (ts-object ID).
  const binding = useMemo(
    () =>
      buildResolutionBinding({
        pageDataSource: {
          id: `sensor-${tsObjectId}`,
          type: PageDataSourceType.TsObject,
          ref: { tsObjectId },
        },
      }),
    [tsObjectId],
  );

  const subscription = useDataSubscription(binding, {
    channels,
    enabled: true,
  });

  return subscription.latestPoints;
}
