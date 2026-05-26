/**
 * Demonstrates querying and aggregating pages.
 *
 * Uses beamCore.page.aggregate() to search for all task-board pages,
 * and beamCore.query.aggregate() for cross-service queries.
 *
 * This is useful for building dashboards that show all boards, or for
 * finding pages that match certain criteria (e.g. all boards with
 * overdue tasks).
 */

import type { BeamCoreClient } from '@beaml1ve/app-sdk';

interface AggregateRow {
  objectId?: string;
  title?: string;
  type?: string;
  [key: string]: unknown;
}

interface AggregateResponse {
  data?: AggregateRow[];
  [key: string]: unknown;
}

export async function queryBoards(beamCore: BeamCoreClient): Promise<void> {
  console.log('\nQuerying task boards...');

  // Aggregate all pages of type "task-board".
  try {
    const result = await beamCore.page.aggregate<AggregateResponse>({
      select: {
        index: {
          searchQuery: '@type:{task\\-board}',
          searchOptions: 'TIMEOUT 10000',
        },
        load: {
          objectId: '/objectId',
          title: '/persistent/static/metadata/title',
          type: '/persistent/static/metadata/type',
        },
      },
    });

    const rows = result.data ?? [];
    if (rows.length === 0) {
      console.log('  No task boards found.');
      return;
    }

    console.log(`  Found ${rows.length} task board(s):`);
    for (const row of rows) {
      console.log(`    Page ${row.objectId}: "${row.title}"`);
    }
  } catch (err) {
    console.log(`  aggregate failed: ${(err as Error).message}`);
  }

  // Cross-service query using the query service.
  // This demonstrates beamCore.query.aggregate() which can join data
  // from multiple BDS object types in a single request.
  try {
    const result = await beamCore.query.aggregate<AggregateResponse>({
      objectType: 'page',
      select: {
        index: {
          searchQuery: '@type:{task\\-board}',
          searchOptions: 'TIMEOUT 10000',
        },
        load: {
          objectId: '/objectId',
          title: '/persistent/static/metadata/title',
        },
        sort: { field: '/persistent/static/metadata/createdAt', order: 'DESC' },
        limit: { offset: 0, count: 10 },
      },
    });

    const rows = result.data ?? [];
    console.log(`  Query service returned ${rows.length} result(s) (sorted by newest)`);
  } catch (err) {
    console.log(`  query.aggregate: ${(err as Error).message}`);
  }
}
