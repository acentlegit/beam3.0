/**
 * Entry point for the Task Board widget.
 *
 * Same pattern as the sensor dashboard and maps widget:
 *   1. Create an MQTT client factory.
 *   2. Render the React tree.
 */

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import mqtt from 'mqtt';
import type { MqttClientFactory } from '@beaml1ve/widget-sdk';
import { App } from './App.js';
import { primeWidgetHandshake } from './use-widget-api.js';
import './styles.css';

// Kick off Widget API handshake BEFORE React renders — Element's host
// posts its first Capabilities message on iframe load with a hard 10s
// timeout. If our message listener isn't attached yet, the handshake
// silently fails. Same pattern as apps/element-maps-widget/src/main.tsx.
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
