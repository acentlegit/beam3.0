import type { BeamCoreClient } from '@beaml1ve/app-sdk';

interface CreatePageResponse {
  objectId?: string;
  entityId?: string;
  pageId?: string;
  [key: string]: unknown;
}

/**
 * Two calls, both Zod-validated by `BeamCoreClient` before publish:
 *   1. `beamCore.page.create` — request/response against `core/page`. The
 *      full contract takes a `changes` array of JSON-patch-shaped
 *      operations that initialise the page's `/persistent` and
 *      `/nonpersistent` slots. The shape mirrors what `apps/ride-emulator`
 *      uses; see `apps/ride-emulator/src/ride/ride-bridge.service.ts` for
 *      the canonical example.
 *   2. `beamCore.pageMessaging.group` — fire-and-forget publish into a
 *      Beam page's group topic. `core/page-messaging` subscribes on a
 *      wildcard topic and does NOT reply (per
 *      `core/page-messaging/src/page-messaging/page-messaging.controller.ts`),
 *      so we use a short `timeoutMs` and treat the expected timeout as
 *      "successfully published, no reply expected." The transport-level
 *      mismatch between BeamCoreClient's request/response shape and the
 *      service's broadcast/subscribe shape is tracked as a follow-up
 *      against the lean SDK runtime — see the PR description for the
 *      tracking issue.
 *
 *      If the page were bridged to a Matrix room (via the
 *      `matrixRoom:<roomId>` page partition convention),
 *      `apps/matrix-bridge` would relay this message into the Matrix
 *      room — no Matrix client needed on the external app side.
 */
export async function runPublish(
  beamCore: BeamCoreClient,
): Promise<{ pageId: string }> {
  const created = await beamCore.page.create<CreatePageResponse>({
    pageType: 'hello-app-external',
    changes: [
      {
        op: 'add',
        path: '/persistent',
        value: {
          static: {
            metadata: {
              productId: 'hello-app-external',
              title: 'hello-app-external smoke',
              type: 'hello-app-external',
              createdAt: Date.now(),
            },
          },
          dynamic: {},
        },
      },
      {
        op: 'add',
        path: '/nonpersistent',
        value: {
          static: { metadata: { connections: {} } },
          dynamic: {},
        },
      },
    ],
  });
  const pageId = created.objectId ?? created.entityId ?? created.pageId;
  if (!pageId) {
    throw new Error('core/page CreatePage returned no objectId');
  }
  console.log(`created page ${pageId}`);

  try {
    await beamCore.pageMessaging.group(
      {
        pageId,
        body: { kind: 'hello-from-external-app', text: 'hello, beam' },
      },
      { timeoutMs: 1500 },
    );
  } catch (err) {
    const message = (err as Error)?.message ?? '';
    if (!message.startsWith('BeamCoreClient request timeout')) {
      throw err;
    }
    // Expected — core/page-messaging is publish/subscribe, not request/response.
  }
  console.log('published message');

  return { pageId };
}
