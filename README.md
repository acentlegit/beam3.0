# BeamLive On — Example Applications

This directory contains example applications that demonstrate how to build
on the BeamLive platform using the two published SDK packages:

| Package                | Type     | Purpose                                             |
| ---------------------- | -------- | --------------------------------------------------- |
| `@beaml1ve/app-sdk`    | Backend  | `BeamCoreClient` + `MqttTransport` for Node.js apps |
| `@beaml1ve/widget-sdk` | Frontend | React hooks + providers for Element-hosted widgets  |

## Examples

### 1. Hello App (Skeleton)

| Directory                                  | SDK                 |
| ------------------------------------------ | ------------------- |
| [hello-app-external/](hello-app-external/) | `@beaml1ve/app-sdk` |

Minimal reference skeleton. Creates a page, sends a message, listens to
broadcasts, then exits. Start here to understand the SDK wiring.

**Features:** `BeamCoreClient` setup, `page.create`, `pageMessaging.group`,
`subscribe` to broadcasts.

---

### 2. Sensor Dashboard (IoT Monitoring)

| Directory                                                            | SDK                    |
| -------------------------------------------------------------------- | ---------------------- |
| [sensor-dashboard-app/](sensor-dashboard-app/)                       | `@beaml1ve/app-sdk`    |
| [element-sensor-dashboard-widget/](element-sensor-dashboard-widget/) | `@beaml1ve/widget-sdk` |

End-to-end IoT sensor monitoring. The backend creates ts-objects for
simulated sensors and emits readings. The widget subscribes to real-time
broadcasts and renders a live dashboard with threshold-based alerts.

**Backend features:** `tsObject.create`, `tsObject.append`,
`tsObject.aggregate`, `page.create`, `pageMessaging.group`, `subscribe`.

**Widget features:** `BeamWidgetProvider`, `useBeamWidget`,
`useRoomIdToPageId`, `performMqttRequest`, `useDataSubscription`,
`buildResolutionBinding`.

---

### 3. Task Board (Collaborative Kanban)

| Directory                                                | SDK                    |
| -------------------------------------------------------- | ---------------------- |
| [task-board-app/](task-board-app/)                       | `@beaml1ve/app-sdk`    |
| [element-task-board-widget/](element-task-board-widget/) | `@beaml1ve/widget-sdk` |

Collaborative task management. The backend creates a kanban board page with
tasks, manages members, queries boards, and sets up webhooks/notifications/
schedules. The widget renders the board and supports moving tasks between
columns with optimistic updates.

**Backend features:** `page.create`, `page.update`, `page.aggregate`,
`page.addMember`, `page.getMembers`, `page.updateMember`,
`page.removeMember`, `query.aggregate`, `pageMessaging.group`,
`webhook.create`, `webhook.get`, `webhook.delete`,
`notification.send`, `scheduler.create`.

**Widget features:** `BeamWidgetProvider`, `useBeamWidget`,
`useRoomIdToPageId`, `useWidgetConfig`, `performMqttRequest`,
`buildRequestTopic`, optimistic UI updates with JSON-patch.

## Quick Start

```bash
# 1. Build the SDK packages (from the monorepo root).
npm run build:packages

# 2. Build and run a backend example.
npm run build -w @beaml1ve/example-sensor-dashboard-app
cp examples/sensor-dashboard-app/.env.example examples/sensor-dashboard-app/.env
cd examples/sensor-dashboard-app && node --env-file=.env build/main.js

# 3. In another terminal, start the matching widget.
npm run dev -w @beaml1ve/example-element-sensor-dashboard-widget
# Open http://localhost:5174
```

## SDK Package Overview

### @beaml1ve/app-sdk (Backend)

```typescript
import { connect as mqttConnect } from 'mqtt';
import { BeamCoreClient, MqttTransport } from '@beaml1ve/app-sdk';

const client = mqttConnect('mqtt://localhost:1883');
const transport = new MqttTransport(client, { ecosystem: 'sandbox', sourceId: 'my-app' });
const beamCore = new BeamCoreClient({
  corePageUri: 'mqtt://localhost:1883/service/page',
  coreTsObjectUri: 'mqtt://localhost:1883/service/ts-object',
  // ... other service URIs
  transport,
});

// Typed, Zod-validated calls to core services:
const page = await beamCore.page.create({ pageType: 'my-app', changes: [...] });
await beamCore.tsObject.append({ tsObjectId: '1', localId: 'temp', timestamp: Date.now(), value: 22.5 });
await beamCore.notification.sendNotification({ userId: 'alice', title: 'Hello', body: '...' });
```

### @beaml1ve/widget-sdk (Frontend)

```tsx
import {
  BeamWidgetProvider,
  useBeamWidget,
  useDataSubscription,
} from '@beaml1ve/widget-sdk';

// Wrap your widget tree:
<BeamWidgetProvider
  widgetAuthUrl="https://auth.example.com/widget-auth"
  accessToken={oidcToken}
  matrixServerName="matrix.example.com"
  mqttClientFactory={mqttFactory}
>
  <MyWidget />
</BeamWidgetProvider>;

// Inside your components:
function MyWidget() {
  const { auth, mqtt } = useBeamWidget();
  // auth.state: 'idle' | 'loading' | 'authenticated' | 'error'
  // mqtt.connectionState: 'disconnected' | 'connecting' | 'connected' | 'error'
}
```

## How Widgets Are Embedded in Element

1. The widget is a static SPA (Vite build) served at a URL.
2. An Element room admin adds it as a custom widget URL.
3. Element loads it in an iframe and provides an OIDC access token via
   the Matrix Widget API.
4. `BeamWidgetProvider` exchanges the token for MQTT credentials via
   the `beam-auth-bff` service.
5. The widget connects to the MQTT broker over WebSocket and starts
   making requests to core services.

For development, each widget has a standalone mode where you enter MQTT
credentials manually — no Element required.

## Prerequisites

All examples require:

- Mosquitto MQTT broker running on `:1883`
- BDS Object service running on `:3100`
- The relevant core services running (page, ts-object, etc.)

See [DEPLOY_SANDBOX.md](../DEPLOY_SANDBOX.md) for sandbox setup, or use
the Cursor Cloud environment which provisions all infrastructure
automatically.
