/**
 * Top-level component for the Task Board widget.
 *
 * Routing:
 *   - Inside Element iframe → Widget API handshake → auto-authenticate →
 *     resolve roomId → pageId → render board.
 *   - Outside Element (standalone) → manual credential form → render board.
 *
 * This is the same pattern used by apps/element-maps-widget/src/App.tsx.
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
import { useWidgetApi, type WidgetApiState } from './use-widget-api.js';
import { TaskBoard } from './TaskBoard.js';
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

  // Path 1: Inside Element — Widget API provides OIDC token automatically.
  if (widgetApi.kind === 'pending') {
    return (
      <div className="widget-container">
        <h1>Task Board</h1>
        <p>Connecting to Element host...</p>
      </div>
    );
  }

  if (widgetApi.kind === 'error') {
    return (
      <div className="widget-container">
        <h1>Task Board</h1>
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

  // Path 2: Outside Element (unsupported) — show standalone form.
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

/**
 * When running inside Element, resolve the Matrix roomId to a Beam pageId
 * via the matrixRoom partition tag (same mechanism as the maps widget).
 */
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
        <h1>Task Board</h1>
        <ConnectionStatus stage="authenticating" />
      </div>
    );
  }

  if (mqtt.connectionState !== 'connected') {
    return (
      <div className="widget-container">
        <h1>Task Board</h1>
        <ConnectionStatus stage="connecting" error={mqtt.lastError} />
      </div>
    );
  }

  if (!pageId) {
    return (
      <div className="widget-container">
        <h1>Task Board</h1>
        <ConnectionStatus stage="ready" />
        <div className="board-loading">
          {roomLookup.error
            ? `Could not resolve room to page: ${roomLookup.error.message ?? roomLookup.error.kind}`
            : 'Resolving room to page...'}
        </div>
      </div>
    );
  }

  return (
    <div className="widget-container">
      <h1>Task Board</h1>
      <ConnectionStatus stage="ready" />
      <TaskBoard pageId={pageId} />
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
        <h1>Task Board</h1>
        <ConnectionStatus stage={stage} error={mqtt.lastError} />
      </div>
    );
  }

  if (!pageId) {
    return (
      <div className="widget-container">
        <h1>Task Board</h1>
        <ConnectionStatus stage="ready" />
        <div className="board-error">No Page ID provided.</div>
      </div>
    );
  }

  return (
    <div className="widget-container">
      <h1>Task Board</h1>
      <ConnectionStatus stage="ready" />
      <TaskBoard pageId={pageId} />
    </div>
  );
}
