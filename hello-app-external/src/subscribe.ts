import type { BeamCoreClient } from '@beaml1ve/app-sdk';

/**
 * Subscribe to the broadcast topic that core/ts-object publishes new samples
 * on. The pattern uses the ecosystem prefix the broker routes traffic under
 * (typically `sandbox`).
 *
 * Wildcards reference: `+` matches a single topic segment; we accept any
 * tsObjectType + tsObjectId in the broadcast.
 *
 * Returns the number of samples observed during the window. Zero is OK on
 * an idle sandbox.
 */
export async function runSubscribe(
  beamCore: BeamCoreClient,
  ecosystem: string,
  windowMs: number,
): Promise<number> {
  let count = 0;
  const pattern = `${ecosystem}/broadcast/tsObject/+/+`;
  const handle = await beamCore.subscribe(pattern, (_topic, _payload) => {
    count += 1;
  });
  console.log('subscribed to broadcasts');

  await new Promise<void>(resolve => setTimeout(resolve, windowMs));
  await handle.unsubscribe();
  return count;
}
