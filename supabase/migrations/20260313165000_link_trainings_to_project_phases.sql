/*
  # Link trainings to project phases

  Allows the project workspace to organize and create training sessions by phase.
*/

ALTER TABLE trainings
  ADD COLUMN IF NOT EXISTS project_phase_id uuid REFERENCES project_phases(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_trainings_project_phase_id
  ON trainings(project_phase_id, training_date);
