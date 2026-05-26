# hello-app-external

Reference skeleton for an external app built on the BeamLive On SDK
packages. Plain Node + TypeScript. **No NestJS, no `@beaml1ve/common`** —
the example exists to prove the SDK works without them.

If you are building inside the monorepo, prefer `apps/maps` or
`apps/ride-emulator` as your starting point — those run inside NestJS and
have access to `@beaml1ve/common`. The pattern documented here is for
developers outside the core team installing `@beaml1ve/app-sdk` from
GitHub Packages.

## What it does

1. Reads its config from environment variables (`MQTT_URI`, `ECOSYSTEM`,
   `SOURCE_ID`, the ten `CORE_*_URI` endpoints, `SAMPLE_WINDOW_MS`).
2. Opens one MQTT connection, wraps it in `MqttTransport`, and
   instantiates a `BeamCoreClient`.
3. Calls `beamCore.page.create({ pageType: 'hello-app-external' })`.
4. Calls `beamCore.pageMessaging.group({ pageId, body: ... })` — if the
   page is bridged to a Matrix room, `apps/matrix-bridge` relays the
   message into Matrix automatically.
5. Subscribes to `${ECOSYSTEM}/broadcast/tsObject/+/+` for the configured
   window, counts the samples it sees, then disconnects and exits 0.

Expected output on a quiet sandbox:

```
created page <id>
published message
subscribed to broadcasts
no samples in window
done (page <id>)
```

Expected output if `core/ts-object` is producing samples while the script
is running:

```
created page <id>
published message
subscribed to broadcasts
received N samples
done (page <id>)
```

## Dependencies

Only two (intentionally):

| Package             | Why                                                                                              |
| ------------------- | ------------------------------------------------------------------------------------------------ |
| `@beaml1ve/app-sdk` | `BeamCoreClient`, `MqttTransport`, types, curated `AppTopicBody` + request Zod schemas (inlined) |
| `mqtt`              | Underlying broker client; the SDK does not bundle it as a peer dep                               |

No NestJS, no `@beaml1ve/common`, no Redis, no AJV. If the lean SDK ever
needs them again, that's a regression and `tools/check-sdk-leakage.mjs
app-sdk` will catch it.

## Running against the sandbox

```bash
# 1. Build the SDK packages from the monorepo root first.
cd /var/beam/on
npm run build:packages

# 2. Build this example.
npm run build -w @beaml1ve/example-hello-app-external

# 3. Make sure a sandbox is running. The cursor environment.json takes
#    care of Mosquitto + Redis + BDS Object; otherwise see DEPLOY_SANDBOX.md
#    or `npm run sandbox:infra:up && npm run sandbox:seed`.

# 4. Copy the env file and edit the host:port if your broker is not local.
cp examples/hello-app-external/.env.example examples/hello-app-external/.env

# 5. Run it.
cd examples/hello-app-external
node --env-file=.env build/main.js
```

The script exits 0 on success. Any timeout or validation error exits 1
with a stack trace prefixed `hello-app-external failed:`.

## Verifying the SDK boundary

After this PR lands, `@beaml1ve/app-sdk` must contain zero
`@beaml1ve/common` references at the tarball level. The verification
script in this directory packs the SDK from the monorepo and inspects the
manifest + build artifacts:

```bash
bash examples/hello-app-external/scripts/verify-tarball.sh
```

Exit 0 means the boundary held. Exit non-zero means a forbidden symbol
or dependency snuck back in — fix the SDK, not the script.

## Out-of-tree smoke test

The smoke test packs `@beaml1ve/app-sdk` (the only SDK this example
consumes after the 2026-05-23 two-package consolidation), copies the
example source into `/tmp/sdk-smoke/`, installs the tarball as if from
npm, and runs the example against the sandbox. It is the same shape an
external developer's install would take.

```bash
bash examples/hello-app-external/scripts/smoke-test.sh
```

Exit 0 + console showing `created page <id>`, `published message`, and
either `received N samples` or `no samples in window` means the SDK
installs and runs cleanly from a fresh `node_modules`.

## App lifecycle ladder

This skeleton sits at rung 1 of the four-rung promotion ladder documented
in [`docs/architecture/external-app-development.md`](../../docs/architecture/external-app-development.md):

1. **External** (here, in `examples/`) — plain Node, one SDK dep
   (`@beaml1ve/app-sdk`) plus `mqtt`. Anyone with the SDK can clone the
   shape.
2. **Internal app** (in `apps/`) — NestJS, adds `@beaml1ve/common`,
   provider factory for `BeamCoreClient`, owns its own MQTT topic
   surface; pattern in `apps/maps/src/app.module.ts`.
3. **Core service** (in `core/`) — gains `@TopicController` endpoints,
   BDS clients, sits behind the central session/permission stack.
4. **BDS-level optimization** (in `bds/`) — hot data paths migrate into
   `bds/object` or `bds/ts` for Redis-backed throughput.

You don't need to graduate. Plenty of useful external apps live at rung 1
forever. Graduating means a different set of constraints (review
process, on-call rotation, deploy story) — pick the rung that matches the
team and the SLA, not the other way around.
