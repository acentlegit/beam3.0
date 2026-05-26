# element-sensor-dashboard-widget

Example Element widget that displays real-time IoT sensor readings using
`@beaml1ve/widget-sdk`. Pair with [sensor-dashboard-app](../sensor-dashboard-app/)
which creates the sensors and emits data.

## What it does

1. **Authenticates** via `BeamWidgetProvider` (standalone mode for demos,
   or OIDC token from Element in production).
2. **Resolves the dashboard page** — reads page configuration to discover
   which ts-objects to subscribe to.
3. **Subscribes to real-time broadcasts** via `useDataSubscription` — each
   sensor's channels (temperature, humidity, battery) arrive as live MQTT
   messages.
4. **Renders a sensor grid** with threshold-based color coding (green /
   yellow / red).

## SDK hooks demonstrated

| Hook / Utility           | File                       | Purpose                            |
| ------------------------ | -------------------------- | ---------------------------------- |
| `BeamWidgetProvider`     | `App.tsx`                  | Auth + MQTT lifecycle              |
| `useBeamWidget`          | `App.tsx`                  | Access auth/mqtt state             |
| `useRoomIdToPageId`      | `App.tsx`                  | Matrix room → Beam page resolution |
| `performMqttRequest`     | `SensorGrid.tsx`           | Manual MQTT request/response       |
| `buildRequestTopic`      | `SensorGrid.tsx`           | Topic construction                 |
| `useDataSubscription`    | `useSensorSubscription.ts` | Real-time broadcast subscription   |
| `buildResolutionBinding` | `useSensorSubscription.ts` | Data source binding construction   |

## Running

```bash
# From the monorepo root:
npm run build:packages
npm install -w @beaml1ve/example-element-sensor-dashboard-widget

# Dev server:
npm run dev -w @beaml1ve/example-element-sensor-dashboard-widget

# Open http://localhost:5174 — enter standalone MQTT credentials.
# Then start sensor-dashboard-app to see live data flow in.
```

## Embedding in Element

To embed as an Element widget, add a custom widget URL pointing to the
built SPA (e.g. `https://your-host/sensor-dashboard/`). The widget
receives the OIDC token automatically via the Matrix Widget API — no
standalone credentials needed.

## Architecture

```
Element (Matrix client)
    │
    └── iframe: sensor-dashboard-widget
            │
            ├── BeamWidgetProvider
            │   ├── useBeamAuth ─── POST /widget-auth ─── beam-auth-bff
            │   └── useBeamMqtt ─── WSS connection ────── Mosquitto
            │
            ├── performMqttRequest ─── getPage ─── core/page
            │   └── reads page.persistent.static.dashboard (sensor list)
            │
            └── useDataSubscription (per sensor)
                └── subscribes to: {eco}/broadcast/tsObject/{id}/{channel}
                    └── renders SensorCard with live values
```
