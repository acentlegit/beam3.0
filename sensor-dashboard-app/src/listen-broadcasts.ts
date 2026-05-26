/**
 * Subscribes to real-time ts-object broadcasts for all sensor channels.
 *
 * The broadcast topic pattern is:
 *   {ecosystem}/broadcast/tsObject/{tsObjectId}/{localId}
 *
 * Each message contains a JSON envelope with:
 *   { tsObjectId, localId, timestamp, value, labels? }
 *
 * This mirrors what the widget-sdk's useDataSubscription hook does
 * internally — the hook subscribes to the same topics and surfaces the
 * latest sample per channel to React components.
 */

import type { BeamCoreClient } from '@beaml1ve/app-sdk';

interface BroadcastHandle {
  stop: () => Promise<number>;
}

export function listenBroadcasts(
  beamCore: BeamCoreClient,
  ecosystem: string,
  sensorIds: string[],
): BroadcastHandle {
  let count = 0;
  const subscriptions: Array<{ unsubscribe: () => Promise<void> }> = [];

  // Subscribe to each sensor's broadcast wildcard so we get all channels.
  const startPromise = (async () => {
    for (const tsObjectId of sensorIds) {
      const pattern = `${ecosystem}/broadcast/tsObject/${tsObjectId}/+`;
      const sub = await beamCore.subscribe(pattern, (_topic, payload) => {
        count++;
        const sample = payload as {
          tsObjectId?: string;
          localId?: string;
          value?: unknown;
        };
        // Log every 10th broadcast to avoid flooding the console.
        if (count % 10 === 1) {
          console.log(
            `  [broadcast] tsObject=${sample.tsObjectId} ` +
              `channel=${sample.localId} value=${sample.value}`,
          );
        }
      });
      subscriptions.push(sub);
    }
    console.log(`Listening for broadcasts on ${sensorIds.length} sensors...`);
  })();

  return {
    stop: async () => {
      await startPromise;
      for (const sub of subscriptions) {
        await sub.unsubscribe();
      }
      return count;
    },
  };
}
