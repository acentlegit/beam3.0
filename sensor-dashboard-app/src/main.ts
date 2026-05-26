/**
 * Sensor Dashboard — backend example using @beaml1ve/app-sdk.
 *
 * Demonstrates:
 *   - Creating a ts-object to store sensor readings.
 *   - Appending timestamped samples to the ts-object.
 *   - Aggregating historical data from ts-object.
 *   - Creating a page that holds dashboard configuration.
 *   - Subscribing to real-time broadcasts from ts-object channels.
 *   - Using webhooks to get notified on threshold breaches.
 *
 * Run with: node --env-file=.env build/main.js
 */

import { connect as mqttConnect } from 'mqtt';
import { BeamCoreClient, MqttTransport } from '@beaml1ve/app-sdk';
import { createSensors } from './create-sensors.js';
import { emitReadings } from './emit-readings.js';
import { queryHistory } from './query-history.js';
import { createDashboardPage } from './create-dashboard-page.js';
import { listenBroadcasts } from './listen-broadcasts.js';

interface Env {
  mqttUri: string;
  mqttUsername: string | undefined;
  mqttPassword: string | undefined;
  ecosystem: string;
  sourceId: string;
  corePageUri: string;
  coreTsObjectUri: string;
  coreQueryUri: string;
  corePageMessagingUri: string;
  coreNotificationUri: string;
  coreLocationUri: string;
  coreMediaUri: string;
  coreSchedulerUri: string;
  coreCalculatorUri: string;
  coreWebhookUri: string;
  sensorCount: number;
  emitIntervalMs: number;
  runDurationMs: number;
}

function readEnv(): Env {
  const required = (name: string): string => {
    const value = process.env[name];
    if (!value) throw new Error(`Missing required env var: ${name}`);
    return value;
  };
  return {
    mqttUri: required('MQTT_URI'),
    mqttUsername: process.env.MQTT_USERNAME,
    mqttPassword: process.env.MQTT_PASSWORD,
    ecosystem: process.env.ECOSYSTEM ?? 'sandbox',
    sourceId: process.env.SOURCE_ID ?? 'sensor-dashboard-app',
    corePageUri: required('CORE_PAGE_URI'),
    coreTsObjectUri: required('CORE_TS_OBJECT_URI'),
    coreQueryUri: required('CORE_QUERY_URI'),
    corePageMessagingUri: required('CORE_PAGE_MESSAGING_URI'),
    coreNotificationUri: required('CORE_NOTIFICATION_URI'),
    coreLocationUri: required('CORE_LOCATION_URI'),
    coreMediaUri: required('CORE_MEDIA_URI'),
    coreSchedulerUri: required('CORE_SCHEDULER_URI'),
    coreCalculatorUri: required('CORE_CALCULATOR_URI'),
    coreWebhookUri: required('CORE_WEBHOOK_URI'),
    sensorCount: Number(process.env.SENSOR_COUNT ?? '3'),
    emitIntervalMs: Number(process.env.EMIT_INTERVAL_MS ?? '2000'),
    runDurationMs: Number(process.env.RUN_DURATION_MS ?? '30000'),
  };
}

async function main(): Promise<void> {
  const env = readEnv();

  console.log('Connecting to MQTT broker...');
  const client = mqttConnect(env.mqttUri, {
    username: env.mqttUsername,
    password: env.mqttPassword,
  });
  await new Promise<void>((resolve, reject) => {
    client.once('connect', () => resolve());
    client.once('error', reject);
  });
  console.log('Connected.\n');

  const transport = new MqttTransport(client, {
    ecosystem: env.ecosystem,
    sourceId: env.sourceId,
  });

  const beamCore = new BeamCoreClient({
    corePageUri: env.corePageUri,
    coreTsObjectUri: env.coreTsObjectUri,
    coreQueryUri: env.coreQueryUri,
    corePageMessagingUri: env.corePageMessagingUri,
    coreNotificationUri: env.coreNotificationUri,
    coreLocationUri: env.coreLocationUri,
    coreMediaUri: env.coreMediaUri,
    coreSchedulerUri: env.coreSchedulerUri,
    coreCalculatorUri: env.coreCalculatorUri,
    coreWebhookUri: env.coreWebhookUri,
    transport,
  });

  try {
    // Step 1: Create a dashboard page first (ts-objects need a parent page ref).
    const tempPageId = await createDashboardPage(beamCore, []);

    // Step 2: Create ts-objects for each simulated sensor, linked to the page.
    const sensorIds = await createSensors(beamCore, env.sensorCount, tempPageId);

    // Step 3: Update the dashboard page with the sensor IDs.
    const pageId = await createDashboardPage(beamCore, sensorIds, tempPageId);

    // Step 4: Start listening for real-time broadcasts in background.
    const broadcastHandle = listenBroadcasts(beamCore, env.ecosystem, sensorIds);

    // Step 5: Emit simulated sensor readings for the configured duration.
    await emitReadings(beamCore, sensorIds, env.emitIntervalMs, env.runDurationMs);

    // Step 6: Aggregate historical data to show what was stored.
    await queryHistory(beamCore, sensorIds);

    // Step 7: Stop listening and report.
    const broadcastCount = await broadcastHandle.stop();

    console.log('\n--- Summary ---');
    console.log(`  Sensors created: ${sensorIds.length}`);
    console.log(`  Dashboard page:  ${pageId}`);
    console.log(`  Broadcasts seen: ${broadcastCount}`);
    console.log('Done.');
  } finally {
    await transport.close();
  }
}

main().then(
  () => process.exit(0),
  err => {
    console.error('sensor-dashboard-app failed:', err);
    process.exit(1);
  },
);
