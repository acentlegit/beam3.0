/**
 * Kanban board component that reads tasks from a Beam page and allows
 * moving them between columns.
 *
 * Demonstrates:
 *   - Reading page data over MQTT via performMqttRequest (getPage).
 *   - Updating page data over MQTT via performMqttRequest (updatePage).
 *   - JSON-patch operations for modifying the board's task list.
 *   - Optimistic UI updates with rollback on failure.
 */

import { useCallback, useEffect, useState } from 'react';
import {
  useBeamWidget,
  performMqttRequest,
  buildRequestTopic,
  computeReplyTopic,
} from '@beaml1ve/widget-sdk';
import { TaskColumn } from './TaskColumn.js';

interface Task {
  id: string;
  title: string;
  description: string;
  status: 'todo' | 'in-progress' | 'done';
  priority: 'low' | 'medium' | 'high';
  assignee: string | null;
  createdAt: number;
}

interface Column {
  id: string;
  label: string;
  color: string;
}

interface BoardConfig {
  title: string;
  columns: Column[];
  tasks: Task[];
  members: string[];
}

interface TaskBoardProps {
  pageId: string;
}

export function TaskBoard({ pageId }: TaskBoardProps) {
  const { mqtt, ecosystem, sourceId } = useBeamWidget();
  const [board, setBoard] = useState<BoardConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updating, setUpdating] = useState(false);

  const fetchBoard = useCallback(async () => {
    if (!mqtt.client || mqtt.connectionState !== 'connected' || !sourceId) return;

    try {
      const requestTopic = buildRequestTopic({
        ecosystem,
        sourceId,
        destinationServiceId: 'page',
        topicBody: 'getPage',
      });

      const response = await performMqttRequest(mqtt.client, {
        requestTopic,
        replyTopic: computeReplyTopic(requestTopic),
        data: { pageId, objectId: pageId },
        timeoutMs: 10_000,
      });

      if (!response.status || !response.data) {
        setError('Failed to load task board');
        setLoading(false);
        return;
      }

      const page = response.data as {
        persistent?: { static?: { board?: BoardConfig } };
      };

      let boardData = page.persistent?.static?.board as BoardConfig | undefined;
      if (!boardData) {
        boardData = createDefaultBoard();
        await writeDefaultBoard(mqtt.client!, ecosystem, sourceId!, pageId, boardData);
      }

      setBoard(boardData);
      setError(null);
      setLoading(false);
    } catch (err) {
      setError((err as Error).message);
      setLoading(false);
    }
  }, [mqtt.client, mqtt.connectionState, ecosystem, sourceId, pageId]);

  useEffect(() => {
    void fetchBoard();
  }, [fetchBoard]);

  const moveTask = useCallback(
    async (taskId: string, newStatus: Task['status']) => {
      if (!board || !mqtt.client || !sourceId || updating) return;

      const previousBoard = board;
      const updatedTasks = board.tasks.map(t =>
        t.id === taskId ? { ...t, status: newStatus } : t,
      );

      // Optimistic update.
      setBoard({ ...board, tasks: updatedTasks });
      setUpdating(true);

      try {
        const requestTopic = buildRequestTopic({
          ecosystem,
          sourceId,
          destinationServiceId: 'page',
          topicBody: 'updatePage',
        });

        const response = await performMqttRequest(mqtt.client, {
          requestTopic,
          replyTopic: computeReplyTopic(requestTopic),
          data: {
            pageId,
            objectId: pageId,
            changes: [
              {
                op: 'replace',
                path: '/persistent/static/board/tasks',
                value: updatedTasks,
              },
            ],
          },
          timeoutMs: 10_000,
        });

        if (!response.status) {
          setBoard(previousBoard);
          setError('Failed to update task');
        }
      } catch {
        setBoard(previousBoard);
        setError('Failed to update task');
      } finally {
        setUpdating(false);
      }
    },
    [board, mqtt.client, ecosystem, sourceId, pageId, updating],
  );

  if (loading) {
    return <div className="board-loading">Loading task board...</div>;
  }

  if (error || !board) {
    return <div className="board-error">Error: {error ?? 'Unknown error'}</div>;
  }

  return (
    <div className="board">
      <div className="board-header">
        <h2>{board.title}</h2>
        <span className="board-meta">
          {board.tasks.length} tasks &middot; {board.members.length} members
        </span>
      </div>
      <div className="board-columns">
        {board.columns.map(column => (
          <TaskColumn
            key={column.id}
            column={column}
            tasks={board.tasks.filter(t => t.status === column.id)}
            allColumns={board.columns}
            onMoveTask={moveTask}
            disabled={updating}
          />
        ))}
      </div>
    </div>
  );
}

function createDefaultBoard(): BoardConfig {
  const now = Date.now();
  return {
    title: 'Task Board',
    columns: [
      { id: 'todo', label: 'To Do', color: '#6366f1' },
      { id: 'in-progress', label: 'In Progress', color: '#f59e0b' },
      { id: 'done', label: 'Done', color: '#22c55e' },
    ],
    tasks: [
      {
        id: 'task-1',
        title: 'Welcome!',
        description:
          'This is your task board. Click the arrow buttons to move tasks between columns.',
        status: 'todo',
        priority: 'medium',
        assignee: null,
        createdAt: now,
      },
      {
        id: 'task-2',
        title: 'Try moving this task',
        description: 'Click "→ In Progress" below to move it.',
        status: 'todo',
        priority: 'low',
        assignee: null,
        createdAt: now,
      },
      {
        id: 'task-3',
        title: 'Example completed task',
        description: 'Tasks in Done are finished.',
        status: 'done',
        priority: 'high',
        assignee: 'alice',
        createdAt: now,
      },
    ],
    members: [],
  };
}

async function writeDefaultBoard(
  client: Parameters<typeof performMqttRequest>[0],
  ecosystem: string,
  sourceId: string,
  pageId: string,
  board: BoardConfig,
): Promise<void> {
  try {
    const topic = buildRequestTopic({
      ecosystem,
      sourceId,
      destinationServiceId: 'page',
      topicBody: 'updatePage',
    });
    await performMqttRequest(client, {
      requestTopic: topic,
      replyTopic: computeReplyTopic(topic),
      data: {
        pageId,
        objectId: pageId,
        changes: [{ op: 'add', path: '/persistent/static/board', value: board }],
      },
      timeoutMs: 10_000,
    });
  } catch {
    // Best-effort — the board is already in local state.
  }
}
