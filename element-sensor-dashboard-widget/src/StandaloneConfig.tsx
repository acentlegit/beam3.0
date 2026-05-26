/**
 * Standalone configuration form for running the widget outside Element.
 *
 * In production, the widget receives its OIDC token from Element's
 * Widget API. For development and demos, this form lets you enter
 * pre-issued MQTT credentials directly (or a widget-auth URL +
 * access token for the BFF flow).
 *
 * This pattern matches apps/element-maps-widget/src/standalone/.
 */

import { useState } from 'react';
import type { IWidgetAuthResponse } from '@beaml1ve/widget-sdk';

interface StandaloneConfigProps {
  defaults: { widgetAuthUrl: string };
  onSubmit: (creds: {
    widgetAuthUrl: string;
    preIssued?: IWidgetAuthResponse;
    accessToken?: string;
    matrixServerName?: string;
    pageId?: string;
  }) => void;
}

export function StandaloneConfig({ defaults, onSubmit }: StandaloneConfigProps) {
  const [mqttUrl, setMqttUrl] = useState('wss://matrix.sandbox.beamdev.hu/mqtt');
  const [username, setUsername] = useState('client');
  const [password, setPassword] = useState('beamL1ve');
  const [pageId, setPageId] = useState('2367');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      widgetAuthUrl: defaults.widgetAuthUrl,
      preIssued: {
        mqttUrl,
        username,
        password,
        expiresAt: Date.now() + 3600_000,
      },
      pageId: pageId || undefined,
    });
  };

  return (
    <div className="standalone-config">
      <h1>Sensor Dashboard — Standalone Mode</h1>
      <p>
        Enter MQTT credentials to connect directly. In production, these are obtained
        automatically via the Element Widget API + BeamLive auth BFF.
      </p>
      <form onSubmit={handleSubmit}>
        <label>
          MQTT WebSocket URL
          <input
            type="text"
            value={mqttUrl}
            onChange={e => setMqttUrl(e.target.value)}
            placeholder="ws://localhost:1883"
          />
        </label>
        <label>
          Username
          <input
            type="text"
            value={username}
            onChange={e => setUsername(e.target.value)}
            placeholder="widget:user1:tenant1"
          />
        </label>
        <label>
          Password
          <input
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
          />
        </label>
        <label>
          Page ID (from sensor-dashboard-app output)
          <input
            type="text"
            value={pageId}
            onChange={e => setPageId(e.target.value)}
            placeholder="e.g. 42"
          />
        </label>
        <button type="submit">Connect</button>
      </form>
    </div>
  );
}
