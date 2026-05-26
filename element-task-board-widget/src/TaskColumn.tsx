/**
 * A single kanban column with task cards and move actions.
 */

interface Task {
  id: string;
  title: string;
  description: string;
  status: string;
  priority: 'low' | 'medium' | 'high';
  assignee: string | null;
  createdAt: number;
}

interface Column {
  id: string;
  label: string;
  color: string;
}

interface TaskColumnProps {
  column: Column;
  tasks: Task[];
  allColumns: Column[];
  onMoveTask: (taskId: string, newStatus: string) => void;
  disabled: boolean;
}

const PRIORITY_LABELS: Record<string, string> = {
  low: 'Low',
  medium: 'Med',
  high: 'High',
};

export function TaskColumn({
  column,
  tasks,
  allColumns,
  onMoveTask,
  disabled,
}: TaskColumnProps) {
  const otherColumns = allColumns.filter(c => c.id !== column.id);

  return (
    <div className="column">
      <div className="column-header" style={{ borderColor: column.color }}>
        <span className="column-title">{column.label}</span>
        <span className="column-count">{tasks.length}</span>
      </div>
      <div className="column-tasks">
        {tasks.map(task => (
          <div key={task.id} className={`task-card task-card--${task.priority}`}>
            <div className="task-card-header">
              <span className="task-card-title">{task.title}</span>
              <span className={`task-priority task-priority--${task.priority}`}>
                {PRIORITY_LABELS[task.priority]}
              </span>
            </div>
            <p className="task-card-desc">{task.description}</p>
            {task.assignee && (
              <div className="task-card-assignee">
                <span className="avatar">{task.assignee[0]?.toUpperCase()}</span>
                {task.assignee}
              </div>
            )}
            <div className="task-card-actions">
              {otherColumns.map(target => (
                <button
                  key={target.id}
                  type="button"
                  className="move-btn"
                  disabled={disabled}
                  onClick={() => onMoveTask(task.id, target.id)}
                  style={{ borderColor: target.color }}
                >
                  &rarr; {target.label}
                </button>
              ))}
            </div>
          </div>
        ))}
        {tasks.length === 0 && <div className="column-empty">No tasks</div>}
      </div>
    </div>
  );
}
