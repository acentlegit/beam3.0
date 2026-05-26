# task-board-app

Example backend application that manages a collaborative task board
using `@beaml1ve/app-sdk`. Pair with
[element-task-board-widget](../element-task-board-widget/) for a full
kanban-style collaboration tool.

## What it does

1. **Creates a task board page** with columns (To Do, In Progress, Done)
   and sample tasks stored in the page's persistent slot.
2. **Manages tasks** — moves tasks between columns, changes assignments
   and priorities using JSON-patch page updates.
3. **Manages members** — adds, updates roles, lists, and removes page
   members (collaborators).
4. **Queries boards** — aggregates all task-board pages, demonstrates
   cross-service query via `beamCore.query.aggregate()`.
5. **Sets up integrations** — registers webhooks, sends notifications,
   creates scheduled jobs.

## SDK features demonstrated

| Feature                          | File                    |
| -------------------------------- | ----------------------- |
| `beamCore.page.create()`         | `create-task-board.ts`  |
| `beamCore.page.update()`         | `manage-tasks.ts`       |
| `beamCore.pageMessaging.group()` | `manage-tasks.ts`       |
| `beamCore.page.addMember()`      | `manage-members.ts`     |
| `beamCore.page.getMembers()`     | `manage-members.ts`     |
| `beamCore.page.updateMember()`   | `manage-members.ts`     |
| `beamCore.page.removeMember()`   | `manage-members.ts`     |
| `beamCore.page.aggregate()`      | `query-boards.ts`       |
| `beamCore.query.aggregate()`     | `query-boards.ts`       |
| `beamCore.webhook.create()`      | `setup-integrations.ts` |
| `beamCore.webhook.get()`         | `setup-integrations.ts` |
| `beamCore.webhook.delete()`      | `setup-integrations.ts` |
| `beamCore.notification.send()`   | `setup-integrations.ts` |
| `beamCore.scheduler.create()`    | `setup-integrations.ts` |

## Running

```bash
# From the monorepo root:
npm run build:packages
npm run build -w @beaml1ve/example-task-board-app

# Copy and edit the env file:
cp examples/task-board-app/.env.example examples/task-board-app/.env

# Run (requires Mosquitto + BDS Object + core services):
cd examples/task-board-app
node --env-file=.env build/main.js
```

## Architecture

```
task-board-app
    │
    ├── MqttTransport ─── MQTT broker (Mosquitto)
    │                          │
    └── BeamCoreClient         │
        ├── .page.create()      ──── core/page ───────── BDS Object
        ├── .page.update()      ──── core/page ───────── BDS Object
        ├── .page.aggregate()   ──── core/page ───────── BDS Object
        ├── .page.addMember()   ──── core/page ───────── BDS Object
        ├── .pageMessaging.*    ──── core/page-messaging
        ├── .query.aggregate()  ──── core/query ─────── BDS Object
        ├── .webhook.*          ──── core/webhook ───── BDS Object
        ├── .notification.*     ──── core/notification
        └── .scheduler.*        ──── core/scheduler
```
