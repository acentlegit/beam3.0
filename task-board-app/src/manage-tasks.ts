/**
 * Demonstrates updating tasks on the board page.
 *
 * Uses beamCore.page.update() with JSON-patch operations to modify the
 * board's task list — moving tasks between columns, assigning them,
 * and changing priorities.
 *
 * Also sends a page message via beamCore.pageMessaging.group() for each
 * change. If the page is bridged to a Matrix room, these messages appear
 * in the room timeline — useful for activity feeds.
 */

import type { BeamCoreClient } from '@beaml1ve/app-sdk';
import type { Task } from './create-task-board.js';

export async function manageTasks(
  beamCore: BeamCoreClient,
  pageId: string,
  tasks: Task[],
): Promise<void> {
  console.log('\nUpdating tasks...');

  // Move "Write API documentation" from todo → in-progress and assign it.
  const docTask = tasks.find(t => t.title === 'Write API documentation');
  if (docTask) {
    docTask.status = 'in-progress';
    docTask.assignee = 'charlie';

    await beamCore.page.update({
      pageId,
      objectId: pageId,
      changes: [
        {
          op: 'replace',
          path: '/persistent/static/board/tasks',
          value: tasks,
        },
      ],
    });
    console.log(`  Moved "${docTask.title}" → in-progress (assigned to charlie)`);

    await sendActivityMessage(beamCore, pageId, {
      kind: 'task-moved',
      taskId: docTask.id,
      title: docTask.title,
      from: 'todo',
      to: 'in-progress',
      assignee: 'charlie',
    });
  }

  // Move "Design database schema" from in-progress → done.
  const dbTask = tasks.find(t => t.title === 'Design database schema');
  if (dbTask) {
    dbTask.status = 'done';

    await beamCore.page.update({
      pageId,
      objectId: pageId,
      changes: [
        {
          op: 'replace',
          path: '/persistent/static/board/tasks',
          value: tasks,
        },
      ],
    });
    console.log(`  Moved "${dbTask.title}" → done`);

    await sendActivityMessage(beamCore, pageId, {
      kind: 'task-completed',
      taskId: dbTask.id,
      title: dbTask.title,
      completedBy: dbTask.assignee,
    });
  }

  // Change priority of "Add dark mode support" from low → high.
  const darkModeTask = tasks.find(t => t.title === 'Add dark mode support');
  if (darkModeTask) {
    darkModeTask.priority = 'high';
    darkModeTask.assignee = 'bob';

    await beamCore.page.update({
      pageId,
      objectId: pageId,
      changes: [
        {
          op: 'replace',
          path: '/persistent/static/board/tasks',
          value: tasks,
        },
      ],
    });
    console.log(
      `  Escalated "${darkModeTask.title}" → high priority (assigned to bob)`,
    );
  }

  const summary = {
    todo: tasks.filter(t => t.status === 'todo').length,
    inProgress: tasks.filter(t => t.status === 'in-progress').length,
    done: tasks.filter(t => t.status === 'done').length,
  };
  console.log(
    `  Board now: ${summary.todo} todo, ${summary.inProgress} in progress, ${summary.done} done`,
  );
}

async function sendActivityMessage(
  beamCore: BeamCoreClient,
  pageId: string,
  body: Record<string, unknown>,
): Promise<void> {
  try {
    await beamCore.pageMessaging.group(
      { pageId, body: { ...body, timestamp: Date.now() } },
      { timeoutMs: 1500 },
    );
  } catch {
    // Expected: page-messaging is fire-and-forget.
  }
}
