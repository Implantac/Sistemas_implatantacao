-- Existing client approvals are preserved but their authorship cannot be verified retroactively.
ALTER TABLE documents ADD COLUMN client_approval_verified boolean NOT NULL DEFAULT false;
ALTER TABLE documents ADD CONSTRAINT documents_verified_status_check CHECK (NOT client_approval_verified OR client_approval_status = 'approved');

-- Append-only operational evidence. UUIDs intentionally remain even if a parent is
-- later removed by a privileged database operator; this is not an immutable archive.
CREATE TABLE document_acceptance_events (
  id uuid PRIMARY KEY,
  organization_id uuid NOT NULL,
  project_id uuid,
  document_id uuid NOT NULL,
  actor_id uuid NOT NULL,
  event_type text NOT NULL CHECK (event_type IN ('client_accepted', 'review_requested')),
  reason text,
  snapshot jsonb NOT NULL,
  transaction_id bigint NOT NULL DEFAULT txid_current(),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((event_type = 'review_requested' AND reason IS NOT NULL AND length(trim(reason)) BETWEEN 10 AND 1000) OR
         (event_type = 'client_accepted' AND reason IS NULL))
);
CREATE INDEX document_acceptance_events_lookup ON document_acceptance_events (organization_id, document_id, created_at, id);

CREATE FUNCTION prevent_document_acceptance_event_change() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'Eventos de aceite de documento nao podem ser alterados.' USING ERRCODE='P0001', CONSTRAINT='document_event_immutable';
END;
$$;
CREATE TRIGGER document_acceptance_events_immutable BEFORE UPDATE OR DELETE ON document_acceptance_events
  FOR EACH ROW EXECUTE FUNCTION prevent_document_acceptance_event_change();

-- A client-accepted row is frozen. The sole update exception is an audited reset
-- in the same database transaction; phase-acceptance protection still applies.
CREATE FUNCTION guard_client_accepted_document() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.client_approval_status = 'approved' OR NEW.client_approval_verified THEN
      RAISE EXCEPTION 'Aceite deve ser registrado em transacao autorizada.' USING ERRCODE='P0001', CONSTRAINT='document_client_accepted';
    END IF;
    RETURN NEW;
  END IF;
  IF TG_OP = 'UPDATE' AND OLD.client_approval_status IS DISTINCT FROM 'approved' AND NEW.client_approval_status = 'approved' THEN
    IF NOT NEW.client_approval_verified OR NOT EXISTS (SELECT 1 FROM document_acceptance_events e WHERE e.document_id=OLD.id AND e.organization_id=OLD.organization_id
      AND e.event_type='client_accepted' AND e.transaction_id=txid_current()) THEN
      RAISE EXCEPTION 'Aceite deve ser registrado em transacao autorizada.' USING ERRCODE='P0001', CONSTRAINT='document_client_accepted';
    END IF;
  END IF;
  IF TG_OP = 'DELETE' AND EXISTS (SELECT 1 FROM document_acceptance_events e WHERE e.document_id=OLD.id AND e.organization_id=OLD.organization_id) THEN
    RAISE EXCEPTION 'Documento com historico de aceite nao pode ser excluido.' USING ERRCODE='P0001', CONSTRAINT='document_client_accepted';
  END IF;
  IF OLD.client_approval_status = 'approved' THEN
    IF TG_OP = 'DELETE' THEN
      RAISE EXCEPTION 'Documento aceito pelo cliente nao pode ser excluido; solicite revisao.' USING ERRCODE='P0001', CONSTRAINT='document_client_accepted';
    END IF;
    IF NEW.client_approval_status IS DISTINCT FROM 'pending'
      OR NEW.client_approval_verified IS DISTINCT FROM false
      OR NEW.client_approved_by IS NOT NULL OR NEW.client_approved_at IS NOT NULL
      OR NEW.approval_status IS DISTINCT FROM 'pending'
      OR NEW.approved_by IS NOT NULL OR NEW.approved_at IS NOT NULL
      OR (to_jsonb(NEW) - ARRAY['client_approval_status','client_approval_verified','client_approved_by','client_approved_at','approval_status','approved_by','approved_at','updated_at'])
         IS DISTINCT FROM (to_jsonb(OLD) - ARRAY['client_approval_status','client_approval_verified','client_approved_by','client_approved_at','approval_status','approved_by','approved_at','updated_at'])
      OR NOT EXISTS (SELECT 1 FROM document_acceptance_events e WHERE e.document_id = OLD.id AND e.organization_id = OLD.organization_id
        AND e.event_type = 'review_requested' AND e.transaction_id = txid_current()) THEN
      RAISE EXCEPTION 'Documento aceito pelo cliente nao pode ser alterado; solicite revisao.' USING ERRCODE='P0001', CONSTRAINT='document_client_accepted';
    END IF;
  END IF;
  IF TG_OP = 'DELETE' THEN RETURN OLD; ELSE RETURN NEW; END IF;
END;
$$;
CREATE TRIGGER guard_client_accepted_document BEFORE INSERT OR UPDATE OR DELETE ON documents
  FOR EACH ROW EXECUTE FUNCTION guard_client_accepted_document();
