-- Existing approvals are preserved but require a new authorized client action before advancement.
ALTER TABLE project_phases ADD COLUMN IF NOT EXISTS client_approval_verified boolean NOT NULL DEFAULT false;

-- Protect document metadata linked to an accepted phase. External file contents
-- are not captured or made immutable by this trigger.
CREATE OR REPLACE FUNCTION guard_accepted_phase_document() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  old_project uuid;
  new_project uuid;
  old_phase uuid;
  new_phase uuid;
  old_organization uuid;
  new_organization uuid;
  locked_project uuid;
  approval text;
BEGIN
  IF pg_trigger_depth() > 1 THEN
    IF TG_OP = 'DELETE' THEN RETURN OLD; ELSE RETURN NEW; END IF;
  END IF;
  IF TG_OP <> 'INSERT' THEN
    old_project := OLD.project_id; old_phase := OLD.project_phase_id; old_organization := OLD.organization_id;
  END IF;
  IF TG_OP <> 'DELETE' THEN
    new_project := NEW.project_id; new_phase := NEW.project_phase_id; new_organization := NEW.organization_id;
  END IF;
  FOR locked_project IN SELECT id FROM projects WHERE id IN (old_project,new_project) ORDER BY id FOR UPDATE LOOP NULL; END LOOP;
  IF old_phase IS NOT NULL THEN
    SELECT client_approval_status INTO approval FROM project_phases
      WHERE id=old_phase AND project_id=old_project AND organization_id=old_organization;
    IF approval = 'approved' THEN
      RAISE EXCEPTION 'Documento vinculado a fase aceita nao pode ser alterado. Reabra a fase primeiro.'
        USING ERRCODE='P0001', CONSTRAINT='phase_document_frozen';
    END IF;
  END IF;
  IF new_phase IS NOT NULL THEN
    approval := NULL;
    SELECT client_approval_status INTO approval FROM project_phases
      WHERE id=new_phase AND project_id=new_project AND organization_id=new_organization;
    IF approval IS NULL THEN
      RAISE EXCEPTION 'A fase do documento nao pertence ao projeto ou a organizacao.'
        USING ERRCODE='P0001', CONSTRAINT='phase_project_mismatch';
    END IF;
    IF approval = 'approved' THEN
      RAISE EXCEPTION 'Documento vinculado a fase aceita nao pode ser alterado. Reabra a fase primeiro.'
        USING ERRCODE='P0001', CONSTRAINT='phase_document_frozen';
    END IF;
  END IF;
  IF TG_OP = 'DELETE' THEN RETURN OLD; ELSE RETURN NEW; END IF;
END;
$$;
CREATE TRIGGER guard_accepted_phase_document BEFORE INSERT OR UPDATE OR DELETE ON documents
  FOR EACH ROW EXECUTE FUNCTION guard_accepted_phase_document();
