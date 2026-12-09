-- Preserve all existing records. A partial reference cannot be repaired safely by
-- guessing the missing key or digest, so abort the migration and investigate it.
-- The lock closes the gap between the preflight and validation. Keep the wait
-- bounded; retry later with writers stopped rather than blocking indefinitely.
SET LOCAL lock_timeout = '5s';
LOCK TABLE documents IN ACCESS EXCLUSIVE MODE;

DO $$
DECLARE invalid_count bigint;
BEGIN
  SELECT count(*) INTO invalid_count
  FROM documents
  WHERE (
    (storage_key IS NULL AND content_sha256 IS NULL)
    OR
    (storage_key IS NOT NULL AND content_sha256 IS NOT NULL
      AND length(storage_key) = 36 AND length(content_sha256) = 64
      AND storage_key ~ '^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
      AND content_sha256 ~ '^[0-9a-f]{64}$')
  ) IS NOT TRUE;
  IF invalid_count > 0 THEN
    RAISE EXCEPTION 'Migracao interrompida: % referencia(s) de armazenamento incompletas ou invalidas; investigar sem apagar dados.', invalid_count;
  END IF;
END;
$$;

ALTER TABLE documents
  DROP CONSTRAINT documents_storage_fields_check,
  ADD CONSTRAINT documents_storage_fields_check CHECK (
    (storage_key IS NULL AND content_sha256 IS NULL)
    OR
    (storage_key IS NOT NULL AND content_sha256 IS NOT NULL
      AND length(storage_key) = 36 AND length(content_sha256) = 64
      AND storage_key ~ '^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
      AND content_sha256 ~ '^[0-9a-f]{64}$')
  );
