/**
 * Creates a task board page with initial columns and tasks.
 *
 * The page's persistent.static slot holds the board configuration:
 *   - columns: ordered list of status columns (To Do, In Progress, Done)
 *   - tasks: array of task objects with title, status, assignee, priority
 *
 * This demonstrates beamCore.page.create() with a realistic document
 * structure that the widget reads and renders as a kanban board.
 */

import type { BeamCoreClient } from '@beaml1ve/app-sdk';

export interface Task {
  id: string;
  title: string;
  description: string;
  status: 'todo' | 'in-progress' | 'done';
  priority: 'low' | 'medium' | 'high';
  assignee: string | null;
  createdAt: number;
}

interface CreatePageResponse {
  objectId?: string;
  entityId?: string;
  pageId?: string;
  [key: string]: unknown;
}

const SAMPLE_TASKS: Omit<Task, 'id' | 'createdAt'>[] = [
  {
    title: 'Set up CI pipeline',
    description: 'Configure GitHub Actions for automated testing and deployment.',
    status: 'done',
    priority: 'high',
    assignee: 'alice',
  },
  {
    title: 'Design database schema',
    description: 'Create ERD and migration scripts for the user and project tables.',
    status: 'in-progress',
    priority: 'high',
    assignee: 'bob',
  },
  {
    title: 'Implement user authentication',
    description: 'Add OIDC-based login flow with token refresh.',
    status: 'in-progress',
    priority: 'high',
    assignee: 'alice',
  },
  {
    title: 'Write API documentation',
    description: 'Document all REST endpoints with OpenAPI 3.0 spec.',
    status: 'todo',
    priority: 'medium',
    assignee: null,
  },
  {
    title: 'Add dark mode support',
    description: 'Implement theme switching with CSS custom properties.',
    status: 'todo',
    priority: 'low',
    assignee: null,
  },
  {
    title: 'Performance audit',
    description: 'Run Lighthouse, identify and fix top bottlenecks.',
    status: 'todo',
    priority: 'medium',
    assignee: 'charlie',
  },
];

export async function createTaskBoard(
  beamCore: BeamCoreClient,
): Promise<{ pageId: string; tasks: Task[] }> {
  console.log('Creating task board...');

  const now = Date.now();
  const tasks: Task[] = SAMPLE_TASKS.map((t, i) => ({
    ...t,
    id: `task-${i + 1}`,
    createdAt: now - (SAMPLE_TASKS.length - i) * 60_000,
  }));

  const boardConfig = {
    title: 'Sprint 12 — Project Alpha',
    columns: [
      { id: 'todo', label: 'To Do', color: '#6366f1' },
      { id: 'in-progress', label: 'In Progress', color: '#f59e0b' },
      { id: 'done', label: 'Done', color: '#22c55e' },
    ],
    tasks,
    members: ['alice', 'bob', 'charlie'],
    createdAt: now,
  };

  const result = await beamCore.page.create<CreatePageResponse>({
    pageType: 'task-board',
    changes: [
      {
        op: 'add',
        path: '/persistent',
        value: {
          static: {
            metadata: {
              productId: 'task-board',
              title: boardConfig.title,
              type: 'task-board',
              createdAt: now,
            },
            board: boardConfig,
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

  const pageId = result.objectId ?? result.entityId ?? result.pageId;
  if (!pageId) throw new Error('Failed to create task board page');

  console.log(`  Board created: "${boardConfig.title}" → page ${pageId}`);
  console.log(
    `  Tasks: ${tasks.filter(t => t.status === 'todo').length} todo, ` +
      `${tasks.filter(t => t.status === 'in-progress').length} in progress, ` +
      `${tasks.filter(t => t.status === 'done').length} done`,
  );

  return { pageId, tasks };
}
