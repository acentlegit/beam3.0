# element-task-board-widget

Example Element widget that renders a collaborative kanban board using
`@beaml1ve/widget-sdk`. Pair with [task-board-app](../task-board-app/)
which creates the board and manages tasks.

## What it does

1. **Authenticates** via `BeamWidgetProvider` (standalone or Element OIDC).
2. **Reads the task board page** over MQTT (`getPage` request).
3. **Renders a kanban board** with columns (To Do, In Progress, Done)
   and task cards with priority coloring.
4. **Moves tasks between columns** via `updatePage` with JSON-patch
   operations and optimistic UI updates.
5. **Persists widget settings** via `useWidgetConfig` in Matrix room state.

## SDK hooks demonstrated

| Hook / Utility       | File                       | Purpose                               |
| -------------------- | -------------------------- | ------------------------------------- |
| `BeamWidgetProvider` | `App.tsx`                  | Auth + MQTT lifecycle                 |
| `useBeamWidget`      | `App.tsx`, `TaskBoard.tsx` | Access auth/mqtt/ecosystem state      |
| `useRoomIdToPageId`  | `App.tsx`                  | Matrix room → Beam page resolution    |
| `useWidgetConfig`    | `App.tsx`                  | Persist settings in Matrix room state |
| `performMqttRequest` | `TaskBoard.tsx`            | MQTT request/response (get + update)  |
| `buildRequestTopic`  | `TaskBoard.tsx`            | Topic construction for core services  |

## Running

```bash
# From the monorepo root:
npm run build:packages
npm install -w @beaml1ve/example-element-task-board-widget

# Dev server:
npm run dev -w @beaml1ve/example-element-task-board-widget

# Open http://localhost:5175 — enter standalone MQTT credentials
# and the page ID from task-board-app's output.
```

## Architecture

```
Element (Matrix client)
    │
    └── iframe: task-board-widget
            │
            ├── BeamWidgetProvider
            │   ├── useBeamAuth ─── POST /widget-auth ─── beam-auth-bff
            │   └── useBeamMqtt ─── WSS connection ────── Mosquitto
            │
            ├── useWidgetConfig
            │   └── Matrix room state ─── beamlive.widget.config
            │
            └── TaskBoard
                ├── performMqttRequest(getPage)
                │   └── reads page.persistent.static.board
                └── performMqttRequest(updatePage)
                    └── JSON-patch: replace /persistent/static/board/tasks
```
