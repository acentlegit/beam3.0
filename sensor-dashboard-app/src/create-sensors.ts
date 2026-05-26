/**
 * Creates ts-objects for simulated sensors.
 *
 * Each sensor is a ts-object with channels for temperature, humidity,
 * and battery level. The ts-object is the BeamLive primitive for storing
 * time-series data — think of it as a named collection of channels that
 * each hold timestamped samples.
 */

import type { BeamCoreClient } from '@beaml1ve/app-sdk';

interface CreateTsObjectResponse {
  objectId?: string;
  tsObjectId?: string;
  [key: string]: unknown;
}

const SENSOR_CHANNELS = ['temperature', 'humidity', 'battery'];

export async function createSensors(
  beamCore: BeamCoreClient,
  count: number,
  pageId: string,
): Promise<string[]> {
  console.log(`Creating ${count} sensor ts-objects...`);
  const ids: string[] = [];

  for (let i = 0; i < count; i++) {
    const sensorName = `sensor-${String(i + 1).padStart(2, '0')}`;

    // core/ts-object requires a `ref` with name + fields to create the
    // ts-object. The ref links the ts-object back to a parent object
    // (typically a page). For this demo, we use a self-describing ref.
    const result = await beamCore.tsObject.create<CreateTsObjectResponse>({
      ref: {
        name: sensorName,
        fields: {
          refObjectType: 'page',
          refObjectId: pageId,
          refServiceId: 'sensor-dashboard-app',
        },
      },
    });

    const id = result.objectId ?? result.tsObjectId;
    if (!id) throw new Error(`Failed to create ts-object for ${sensorName}`);
    ids.push(id);
    console.log(`  Created ${sensorName} → tsObject ${id}`);
  }

  return ids;
}
