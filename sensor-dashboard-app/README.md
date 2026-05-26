# sensor-dashboard-app

Example backend application that simulates IoT sensors and stores their
readings in BeamLive using `@beaml1ve/app-sdk`. Pair this with the
[element-sensor-dashboard-widget](../element-sensor-dashboard-widget/)
for a full end-to-end IoT monitoring stack.

## What it does

1. **Creates ts-objects** — one per simulated sensor, each with
   `temperature`, `humidity`, and `battery` channels.
2. **Creates a dashboard page** — stores the sensor list and display
   configuration so the widget knows what to render.
3. **Emits sensor readings** — appends timestamped samples to each
   sensor's ts-object at a configurable interval.
4. **Listens to broadcasts** — subscribes to the real-time broadcast
   topic so you can verify that samples are flowing.
5. **Aggregates history** — queries the time-series layer for min/max/avg
   statistics across the run.

## SDK features demonstrated

| Feature                          | File                       |
| -------------------------------- | -------------------------- |
| `beamCore.tsObject.create()`     | `create-sensors.ts`        |
| `beamCore.tsObject.append()`     | `emit-readings.ts`         |
| `beamCore.tsObject.aggregate()`  | `query-history.ts`         |
| `beamCore.page.create()`         | `create-dashboard-page.ts` |
| `beamCore.pageMessaging.group()` | `create-dashboard-page.ts` |
| `beamCore.subscribe()`           | `listen-broadcasts.ts`     |

## Running

```bash
# From the monorepo root:
npm run build:packages
npm run build -w @beaml1ve/example-sensor-dashboard-app

# Copy and edit the env file:
cp examples/sensor-dashboard-app/.env.example examples/sensor-dashboard-app/.env

# Run (requires Mosquitto + BDS Object + core/ts-object running):
cd examples/sensor-dashboard-app
node --env-file=.env build/main.js
```

## Configuration

| Env var            | Default | Description                         |
| ------------------ | ------- | ----------------------------------- |
| `SENSOR_COUNT`     | `3`     | Number of simulated sensors         |
| `EMIT_INTERVAL_MS` | `2000`  | Milliseconds between reading rounds |
| `RUN_DURATION_MS`  | `30000` | Total simulation duration           |

## Architecture

```
sensor-dashboard-app
    │
    ├── MqttTransport ─── MQTT broker (Mosquitto)
    │                          │
    └── BeamCoreClient         │
        ├── .tsObject.create() ──── core/ts-object ──── BDS TS (Redis)
        ├── .tsObject.append() ──── core/ts-object ──── BDS TS (Redis)
        ├── .page.create()     ──── core/page ───────── BDS Object (Redis)
        └── .subscribe()       ──── broadcast topics ─┘
```
