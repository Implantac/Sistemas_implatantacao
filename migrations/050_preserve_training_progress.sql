-- Protect recorded training progress from module deletion, including FK cascades
-- from a parent project/company. No historical data is changed.
SET LOCAL lock_timeout = '5s';
CREATE INDEX IF NOT EXISTS idx_training_progress_module_id ON training_progress(module_id);

CREATE FUNCTION prevent_training_module_progress_loss() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  -- Do not skip nested triggers: parent deletes can cascade through this table.
  IF EXISTS (SELECT 1 FROM training_progress WHERE module_id = OLD.id) THEN
    RAISE EXCEPTION 'Modulo possui registros de progresso e nao pode ser excluido.'
      USING ERRCODE = 'P0001', CONSTRAINT = 'training_progress_preserved';
  END IF;
  RETURN OLD;
END;
$$;
CREATE TRIGGER training_progress_preserved BEFORE DELETE ON training_modules
  FOR EACH ROW EXECUTE FUNCTION prevent_training_module_progress_loss();
