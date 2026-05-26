/**
 * Aggregates historical sensor data from ts-objects.
 *
 * Demonstrates beamCore.tsObject.aggregate() — the read path for
 * time-series data. The aggregate endpoint returns summary statistics
 * (min, max, avg, count) over a time window for each channel.
 *
 * In the real widget, this is what useDataSourceResolution's ts-object
 * resolver does under the hood.
 */

import type { BeamCoreClient } from '@beaml1ve/app-sdk';

interface AggregateRow {
  localId?: string;
  avg?: number;
  min?: number;
  max?: number;
  count?: number;
  [key: string]: unknown;
}

interface AggregateResponse {
  data?: AggregateRow[];
  [key: string]: unknown;
}

export async function queryHistory(
  beamCore: BeamCoreClient,
  sensorIds: string[],
): Promise<void> {
  console.log('\nQuerying historical data...');

  const fiveMinutesAgo = Date.now() - 5 * 60 * 1000;

  for (const tsObjectId of sensorIds) {
    try {
      const result = await beamCore.tsObject.aggregate<AggregateResponse>({
        tsObjectId,
        select: {
          range: {
            fromTimestamp: fiveMinutesAgo,
            toTimestamp: Date.now(),
          },
          aggregation: ['AVG', 'MIN', 'MAX', 'COUNT'],
          load: {
            localId: '/localId',
            avg: '/avg',
            min: '/min',
            max: '/max',
            count: '/count',
          },
        },
      });

      const rows = result.data ?? [];
      if (rows.length === 0) {
        console.log(`  tsObject ${tsObjectId}: no data in window`);
        continue;
      }

      console.log(`  tsObject ${tsObjectId}:`);
      for (const row of rows) {
        console.log(
          `    ${row.localId}: avg=${row.avg?.toFixed(1)} ` +
            `min=${row.min?.toFixed(1)} max=${row.max?.toFixed(1)} ` +
            `count=${row.count}`,
        );
      }
    } catch (err) {
      console.log(
        `  tsObject ${tsObjectId}: aggregate failed — ${(err as Error).message}`,
      );
    }
  }
}
