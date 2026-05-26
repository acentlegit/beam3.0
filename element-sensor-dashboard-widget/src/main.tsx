/**
 * Entry point for the Sensor Dashboard widget.
 *
 * This mirrors the pattern from apps/element-maps-widget/src/main.tsx:
 *   1. Create an MQTT client factory (wraps the mqtt.js library).
 *   2. Render the React tree with StrictMode.
 *
 * The mqttClientFactory is required because @beaml1ve/widget-sdk's
 * BeamWidgetProvider does not bundle an MQTT client — it accepts a
 * factory so you can swap in test fakes or alternative transports.
 */

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import mqtt from 'mqtt';
import type { MqttClientFactory } from '@beaml1ve/widget-sdk';
import { App } from './App.js';
import { primeWidgetHandshake } from './use-widget-api.js';
import './styles.css';

primeWidgetHandshake();

const mqttClientFactory: MqttClientFactory = ({
  url,
  username,
  password,
  reconnectPeriod,
}) =>
  mqtt.connect(url, {
    username,
    password,
    reconnectPeriod,
    clean: true,
    protocolVersion: 5,
  });

const container = document.getElementById('root');
if (!container) throw new Error('Missing #root element');

createRoot(container).render(
  <StrictMode>
    <App mqttClientFactory={mqttClientFactory} />
  </StrictMode>,
);
