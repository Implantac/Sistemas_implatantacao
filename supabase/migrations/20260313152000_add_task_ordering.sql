/*
  # Persist task ordering for project execution kanban

  Adds a stable ordering field to tasks so kanban moves within the same phase
  and across phases remain persisted.
*/

ALTER TABLE tasks
  ADD COLUMN IF NOT EXISTS task_order integer NOT NULL DEFAULT 0;

WITH ranked_tasks AS (
  SELECT
    id,
    row_number() OVER (
      PARTITION BY project_id, COALESCE(phase_id, '__unassigned__')
      ORDER BY created_at ASC, id ASC
    ) - 1 AS computed_order
  FROM tasks
)
UPDATE tasks t
SET task_order = ranked_tasks.computed_order
FROM ranked_tasks
WHERE ranked_tasks.id = t.id
  AND (t.task_order IS NULL OR t.task_order = 0);

CREATE INDEX IF NOT EXISTS idx_tasks_project_phase_order
  ON tasks(project_id, phase_id, task_order);
