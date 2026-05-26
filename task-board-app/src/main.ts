/**
 * Task Board — backend example using @beaml1ve/app-sdk.
 *
 * Demonstrates a collaborative task management flow:
 *   - Creating a task board page with columns and tasks.
 *   - Updating tasks (status changes, assignments).
 *   - Managing page members (adding collaborators).
 *   - Querying/aggregating pages.
 *   - Sending notifications on task changes.
 *   - Registering webhooks for external integrations.
 *   - Creating a schedule for periodic task cleanup.
 *
 * This covers a broader slice of the BeamCoreClient API surface than the
 * sensor-dashboard example, focusing on CRUD, collaboration, and
 * integration features rather than real-time data streaming.
 *
 * Run with: node --env-file=.env build/main.js
 */

import { connect as mqttConnect } from 'mqtt';
import { BeamCoreClient, MqttTransport } from '@beaml1ve/app-sdk';
import { createTaskBoard } from './create-task-board.js';
import { manageTasks } from './manage-tasks.js';
import { manageMembers } from './manage-members.js';
import { queryBoards } from './query-boards.js';
import { setupIntegrations } from './setup-integrations.js';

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
    sourceId: process.env.SOURCE_ID ?? 'task-board-app',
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
    // Step 1: Create a task board with initial columns and tasks.
    const { pageId, tasks } = await createTaskBoard(beamCore);

    // Step 2: Update tasks — move between columns, change assignees.
    await manageTasks(beamCore, pageId, tasks);

    // Step 3: Add and manage page members (collaborators).
    await manageMembers(beamCore, pageId);

    // Step 4: Query all task-board pages to show aggregation.
    await queryBoards(beamCore);

    // Step 5: Set up webhooks and schedules for integrations.
    await setupIntegrations(beamCore, pageId);

    console.log('\n--- Summary ---');
    console.log(`  Task board page: ${pageId}`);
    console.log(`  Tasks created:   ${tasks.length}`);
    console.log('Done.');
  } finally {
    await transport.close();
  }
}

main().then(
  () => process.exit(0),
  err => {
    console.error('task-board-app failed:', err);
    process.exit(1);
  },
);
