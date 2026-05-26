/**
 * Top-level component for the Sensor Dashboard widget.
 *
 * Routing:
 *   - Inside Element iframe → Widget API handshake → auto-authenticate →
 *     resolve roomId → pageId → render sensor grid.
 *   - Outside Element (standalone) → manual credential form → render grid.
 */

import {
  BeamWidgetProvider,
  useBeamWidget,
  useRoomIdToPageId,
  type MqttClientFactory,
  type IWidgetAuthResponse,
} from '@beaml1ve/widget-sdk';
import { useState, useMemo } from 'react';
import { readEnv } from './env.js';
import { useWidgetApi } from './use-widget-api.js';
import { SensorGrid } from './SensorGrid.js';
import { ConnectionStatus } from './ConnectionStatus.js';
import { StandaloneConfig } from './StandaloneConfig.js';

interface AppProps {
  mqttClientFactory?: MqttClientFactory;
}

interface StandaloneCredentials {
  widgetAuthUrl: string;
  preIssued?: IWidgetAuthResponse;
  pageId?: string;
}

export function App({ mqttClientFactory }: AppProps) {
  const env = readEnv();
  const widgetApi = useWidgetApi();
  const [standaloneCreds, setStandaloneCreds] = useState<
    StandaloneCredentials | undefined
  >();

  if (widgetApi.kind === 'pending') {
    return (
      <div className="widget-container">
        <h1>Sensor Dashboard</h1>
        <p>Connecting to Element host...</p>
      </div>
    );
  }

  if (widgetApi.kind === 'error') {
    return (
      <div className="widget-container">
        <h1>Sensor Dashboard</h1>
        <p>Widget API error: {widgetApi.message}</p>
      </div>
    );
  }

  if (widgetApi.kind === 'ready') {
    return (
      <BeamWidgetProvider
        widgetAuthUrl={env.widgetAuthUrl}
        accessToken={widgetApi.accessToken}
        matrixServerName={widgetApi.matrixServerName}
        ecosystem={env.defaultEcosystem}
        mqttClientFactory={mqttClientFactory}
      >
        <ElementWidgetBody />
      </BeamWidgetProvider>
    );
  }

  if (!standaloneCreds) {
    return (
      <StandaloneConfig
        defaults={{ widgetAuthUrl: env.widgetAuthUrl }}
        onSubmit={setStandaloneCreds}
      />
    );
  }

  return (
    <BeamWidgetProvider
      widgetAuthUrl={standaloneCreds.widgetAuthUrl}
      accessToken={undefined}
      matrixServerName={undefined}
      standaloneCredentials={standaloneCreds.preIssued}
      ecosystem={env.defaultEcosystem}
      mqttClientFactory={mqttClientFactory}
    >
      <StandaloneWidgetBody pageId={standaloneCreds.pageId} />
    </BeamWidgetProvider>
  );
}

function ElementWidgetBody() {
  const { auth, mqtt } = useBeamWidget();

  const params = useMemo(
    () => new URLSearchParams(globalThis.location?.search ?? ''),
    [],
  );
  const roomId = params.get('roomId') || undefined;
  const roomLookup = useRoomIdToPageId({ roomId });
  const pageId = roomLookup.pageId;

  if (auth.state !== 'authenticated') {
    return (
      <div className="widget-container">
        <h1>Sensor Dashboard</h1>
        <ConnectionStatus stage="authenticating" />
      </div>
    );
  }

  if (mqtt.connectionState !== 'connected') {
    return (
      <div className="widget-container">
        <h1>Sensor Dashboard</h1>
        <ConnectionStatus stage="connecting" error={mqtt.lastError} />
      </div>
    );
  }

  if (!pageId) {
    return (
      <div className="widget-container">
        <h1>Sensor Dashboard</h1>
        <ConnectionStatus stage="ready" />
        <div className="sensor-grid-loading">
          {roomLookup.error
            ? `Could not resolve room to page: ${roomLookup.error.message ?? roomLookup.error.kind}`
            : 'Resolving room to page...'}
        </div>
      </div>
    );
  }

  return (
    <div className="widget-container">
      <h1>Sensor Dashboard</h1>
      <ConnectionStatus stage="ready" />
      <SensorGrid pageId={pageId} />
    </div>
  );
}

function StandaloneWidgetBody({ pageId }: { pageId?: string }) {
  const { auth, mqtt } = useBeamWidget();

  const stage = useMemo(() => {
    if (auth.state !== 'authenticated') return 'authenticating' as const;
    if (mqtt.connectionState !== 'connected') return 'connecting' as const;
    return 'ready' as const;
  }, [auth.state, mqtt.connectionState]);

  if (stage !== 'ready') {
    return (
      <div className="widget-container">
        <h1>Sensor Dashboard</h1>
        <ConnectionStatus stage={stage} error={mqtt.lastError} />
      </div>
    );
  }

  if (!pageId) {
    return (
      <div className="widget-container">
        <h1>Sensor Dashboard</h1>
        <ConnectionStatus stage="ready" />
        <div className="sensor-grid-error">No Page ID provided.</div>
      </div>
    );
  }

  return (
    <div className="widget-container">
      <h1>Sensor Dashboard</h1>
      <ConnectionStatus stage="ready" />
      <SensorGrid pageId={pageId} />
    </div>
  );
}
