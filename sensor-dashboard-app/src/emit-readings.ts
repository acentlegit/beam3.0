/**
 * Simulates sensor readings by appending samples to ts-objects.
 *
 * Each tick appends one sample per sensor with randomized values for
 * temperature, humidity, and battery. In a real deployment these would
 * come from physical devices via an IoT gateway.
 *
 * beamCore.tsObject.append() is the write path — it stores a timestamped
 * sample in BDS TS (the time-series storage layer) and, if broadcast is
 * enabled for the ts-object, publishes it on the broadcast topic so
 * widgets receive it in real time.
 */

import type { BeamCoreClient } from '@beaml1ve/app-sdk';

function simulateReading(sensorIndex: number) {
  const baseTemp = 20 + sensorIndex * 2;
  const baseHumidity = 45 + sensorIndex * 5;
  return {
    temperature: baseTemp + (Math.random() - 0.5) * 4,
    humidity: baseHumidity + (Math.random() - 0.5) * 10,
    battery: Math.max(10, 100 - sensorIndex * 15 - Math.random() * 5),
  };
}

export async function emitReadings(
  beamCore: BeamCoreClient,
  sensorIds: string[],
  intervalMs: number,
  durationMs: number,
): Promise<void> {
  const totalTicks = Math.floor(durationMs / intervalMs);
  console.log(
    `\nEmitting ${totalTicks} rounds of readings (${intervalMs}ms interval)...`,
  );

  for (let tick = 0; tick < totalTicks; tick++) {
    const timestamp = Date.now();

    for (let i = 0; i < sensorIds.length; i++) {
      const reading = simulateReading(i);

      // Append all channels in a single call using the `data` array.
      // Each entry's `localId` identifies the channel within the ts-object.
      // The widget-sdk's useDataSubscription hook receives these as real-time
      // broadcast events on `{ecosystem}/broadcast/tsObject/{tsObjectId}/{localId}`.
      await beamCore.tsObject.append({
        tsObjectId: sensorIds[i],
        ref: sensorIds[i],
        data: [
          { localId: 'temperature', value: Number(reading.temperature.toFixed(1)), timestamp },
          { localId: 'humidity', value: Number(reading.humidity.toFixed(1)), timestamp },
          { localId: 'battery', value: Number(reading.battery.toFixed(1)), timestamp },
        ],
        options: { convertValues: true },
      });
    }

    const round = tick + 1;
    if (round % 5 === 0 || round === totalTicks) {
      console.log(`  Round ${round}/${totalTicks} complete`);
    }

    if (tick < totalTicks - 1) {
      await new Promise<void>(resolve => setTimeout(resolve, intervalMs));
    }
  }
}
