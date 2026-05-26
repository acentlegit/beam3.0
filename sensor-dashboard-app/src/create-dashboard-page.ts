/**
 * Creates or updates a Beam page that holds the dashboard configuration.
 *
 * A "page" in BeamLive is a collaborative document — it has persistent
 * storage slots (static + dynamic) and can be bridged to a Matrix room.
 * When a page is bridged, an Element widget embedded in that room can
 * look up the page via useRoomIdToPageId() and read its configuration.
 *
 * Here we store the list of sensor ts-object IDs and display preferences
 * in the page's persistent.static slot so the widget knows which sensors
 * to subscribe to.
 */

import type { BeamCoreClient } from '@beaml1ve/app-sdk';

interface CreatePageResponse {
  objectId?: string;
  entityId?: string;
  pageId?: string;
  [key: string]: unknown;
}

export async function createDashboardPage(
  beamCore: BeamCoreClient,
  sensorIds: string[],
  existingPageId?: string,
): Promise<string> {
  const dashboardConfig = {
    title: 'Sensor Dashboard',
    sensors: sensorIds.map((id, i) => ({
      tsObjectId: id,
      name: `Sensor ${String(i + 1).padStart(2, '0')}`,
      channels: ['temperature', 'humidity', 'battery'],
      thresholds: {
        temperature: { warn: 30, critical: 40 },
        humidity: { warn: 70, critical: 85 },
        battery: { warn: 20, critical: 10 },
      },
    })),
    refreshInterval: 5000,
    layout: 'grid',
  };

  if (existingPageId) {
    console.log('\nUpdating dashboard page with sensor IDs...');
    await beamCore.page.update({
      pageId: existingPageId,
      objectId: existingPageId,
      changes: [
        {
          op: 'replace',
          path: '/persistent/static/dashboard',
          value: dashboardConfig,
        },
      ],
    });
    console.log(`  Dashboard page: ${existingPageId}`);
    console.log(`  Sensors bound: ${sensorIds.join(', ')}`);
    return existingPageId;
  }

  console.log('\nCreating dashboard page...');
  const result = await beamCore.page.create<CreatePageResponse>({
    pageType: 'sensor-dashboard',
    changes: [
      {
        op: 'add',
        path: '/persistent',
        value: {
          static: {
            metadata: {
              productId: 'sensor-dashboard',
              title: dashboardConfig.title,
              type: 'sensor-dashboard',
              createdAt: Date.now(),
            },
            dashboard: dashboardConfig,
          },
          dynamic: {},
        },
      },
      {
        op: 'add',
        path: '/nonpersistent',
        value: {
          static: { metadata: { connections: {} } },
          dynamic: {},
        },
      },
    ],
  });

  const pageId = result.objectId ?? result.entityId ?? result.pageId;
  if (!pageId) throw new Error('Failed to create dashboard page');

  console.log(`  Dashboard page: ${pageId}`);
  return pageId;
}
