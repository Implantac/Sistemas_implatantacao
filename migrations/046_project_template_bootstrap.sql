-- One recorded template application per project; legacy projects are not
-- retroactively marked because their source and completeness are unknown.
CREATE TABLE project_template_bootstraps (
  project_id uuid PRIMARY KEY REFERENCES projects(id) ON DELETE CASCADE,
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  template_id uuid NOT NULL,
  applied_by uuid REFERENCES users(id) ON DELETE SET NULL,
  applied_at timestamptz NOT NULL DEFAULT now(),
  phase_count integer NOT NULL CHECK (phase_count >= 0),
  task_count integer NOT NULL CHECK (task_count >= 0),
  checklist_count integer NOT NULL CHECK (checklist_count >= 0)
);
CREATE INDEX project_template_bootstraps_org ON project_template_bootstraps(organization_id, applied_at);

-- Validate future explicit template assignments without rewriting historical rows.
-- After application the pointer may not silently diverge from the recorded source.
CREATE FUNCTION guard_project_template_reference() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE applied_template uuid; applied_org uuid;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    SELECT template_id, organization_id INTO applied_template, applied_org
      FROM project_template_bootstraps WHERE project_id = OLD.id;
    IF applied_template IS NOT NULL AND (NEW.template_id IS DISTINCT FROM applied_template OR NEW.organization_id IS DISTINCT FROM applied_org OR NEW.methodology_id IS DISTINCT FROM OLD.methodology_id) THEN
      RAISE EXCEPTION 'Projeto possui template aplicado; troca automatica nao permitida.' USING ERRCODE='P0001', CONSTRAINT='project_template_frozen';
    END IF;
  END IF;
  IF NEW.template_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM implementation_templates WHERE id=NEW.template_id AND organization_id=NEW.organization_id
  ) THEN
    RAISE EXCEPTION 'Template nao pertence a organizacao do projeto.' USING ERRCODE='P0001', CONSTRAINT='project_template_mismatch';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER guard_project_template_reference BEFORE INSERT OR UPDATE OF template_id, organization_id, methodology_id ON projects
  FOR EACH ROW EXECUTE FUNCTION guard_project_template_reference();
