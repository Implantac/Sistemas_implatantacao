-- Serialize operational item writes with phase transitions and protect accepted evidence.
-- Historical records are not rewritten by this migration.
CREATE OR REPLACE FUNCTION guard_phase_operational_item() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  old_project uuid;
  new_project uuid;
  old_phase text;
  new_phase text;
  locked_project uuid;
  phase_status text;
BEGIN
  -- Let PostgreSQL's cascading referential actions operate normally.
  IF pg_trigger_depth() > 1 THEN
    IF TG_OP = 'DELETE' THEN RETURN OLD; ELSE RETURN NEW; END IF;
  END IF;
  IF TG_OP <> 'INSERT' THEN
    old_project := OLD.project_id;
    IF TG_TABLE_NAME = 'tasks' THEN old_phase := NULLIF(OLD.phase_id::text, '');
    ELSE old_phase := OLD.project_phase_id::text; END IF;
  END IF;
  IF TG_OP <> 'DELETE' THEN
    new_project := NEW.project_id;
    IF TG_TABLE_NAME = 'tasks' THEN new_phase := NULLIF(NEW.phase_id::text, '');
    ELSE new_phase := NEW.project_phase_id::text; END IF;
  END IF;

  -- Global order avoids opposite-project moves taking project locks in opposite order.
  FOR locked_project IN
    SELECT id FROM projects WHERE id IN (old_project, new_project) ORDER BY id FOR UPDATE
  LOOP
    NULL;
  END LOOP;

  IF old_phase IS NOT NULL THEN
    SELECT status INTO phase_status FROM project_phases WHERE id::text = old_phase AND project_id = old_project;
    IF phase_status = 'completed' THEN
      RAISE EXCEPTION 'Fase concluida: tarefas, checklist e treinamentos nao podem ser alterados.'
        USING ERRCODE = 'P0001', CONSTRAINT = 'phase_item_frozen';
    END IF;
  END IF;
  IF new_phase IS NOT NULL THEN
    phase_status := NULL;
    SELECT status INTO phase_status FROM project_phases WHERE id::text = new_phase AND project_id = new_project;
    IF phase_status IS NULL THEN
      RAISE EXCEPTION 'A fase informada nao pertence ao projeto.'
        USING ERRCODE = 'P0001', CONSTRAINT = 'phase_project_mismatch';
    END IF;
    IF phase_status = 'completed' THEN
      RAISE EXCEPTION 'Fase concluida: tarefas, checklist e treinamentos nao podem ser alterados.'
        USING ERRCODE = 'P0001', CONSTRAINT = 'phase_item_frozen';
    END IF;
  END IF;
  IF TG_OP = 'DELETE' THEN RETURN OLD; ELSE RETURN NEW; END IF;
END;
$$;

CREATE TRIGGER guard_phase_tasks BEFORE INSERT OR UPDATE OR DELETE ON tasks
  FOR EACH ROW EXECUTE FUNCTION guard_phase_operational_item();
CREATE TRIGGER guard_phase_checklists BEFORE INSERT OR UPDATE OR DELETE ON project_checklists
  FOR EACH ROW EXECUTE FUNCTION guard_phase_operational_item();
CREATE TRIGGER guard_phase_trainings BEFORE INSERT OR UPDATE OR DELETE ON trainings
  FOR EACH ROW EXECUTE FUNCTION guard_phase_operational_item();
