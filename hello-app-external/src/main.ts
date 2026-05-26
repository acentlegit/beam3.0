/**
 * Reference external app — plain Node entry, no NestJS.
 *
 * Steps:
 *   1. Read env (MQTT_URI, ECOSYSTEM, SOURCE_ID, CORE_*_URI, SAMPLE_WINDOW_MS).
 *   2. Open one mqtt connection, wrap it in `MqttTransport`, build a
 *      `BeamCoreClient`.
 *   3. Create a page via `beamCore.page.create`.
 *   4. Publish a group message to that page via `beamCore.pageMessaging.group`.
 *   5. Subscribe to the broadcast topic for the ecosystem's tsObject samples.
 *   6. Run for SAMPLE_WINDOW_MS, log received samples, then disconnect + exit 0.
 *
 * If you want to graduate this app to a real internal/external service, the
 * shape stays — only the env/secrets management and the framework you wrap
 * around it change. See docs/architecture/external-app-development.md for the
 * external → internal → core → BDS promotion ladder.
 */

import { connect as mqttConnect } from 'mqtt';
import { BeamCoreClient, MqttTransport } from '@beaml1ve/app-sdk';
import { runPublish } from './publish.js';
import { runSubscribe } from './subscribe.js';

interface Env {
  mqttUri: string;
  mqttUsername: string | undefined;
  mqttPassword: string | undefined;
  ecosystem: string;
  sourceId: string;
  sampleWindowMs: number;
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
    if (!value) {
      throw new Error(`Missing required env var: ${name}`);
    }
    return value;
  };
  return {
    mqttUri: required('MQTT_URI'),
    mqttUsername: process.env.MQTT_USERNAME,
    mqttPassword: process.env.MQTT_PASSWORD,
    ecosystem: process.env.ECOSYSTEM ?? 'sandbox',
    sourceId: process.env.SOURCE_ID ?? 'hello-app-external',
    sampleWindowMs: Number(process.env.SAMPLE_WINDOW_MS ?? '5000'),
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

  const client = mqttConnect(env.mqttUri, {
    username: env.mqttUsername,
    password: env.mqttPassword,
  });
  await new Promise<void>((resolve, reject) => {
    client.once('connect', () => resolve());
    client.once('error', reject);
  });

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
    const { pageId } = await runPublish(beamCore);
    const received = await runSubscribe(beamCore, env.ecosystem, env.sampleWindowMs);

    if (received === 0) {
      console.log('no samples in window');
    } else {
      console.log(`received ${received} samples`);
    }
    console.log(`done (page ${pageId})`);
  } finally {
    await transport.close();
  }
}

main().then(
  () => process.exit(0),
  err => {
    console.error('hello-app-external failed:', err);
    process.exit(1);
  },
);
