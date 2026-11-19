-- Existing external-link records remain unchanged. Local files use opaque keys and SHA-256.
ALTER TABLE documents ADD COLUMN IF NOT EXISTS storage_key text;
ALTER TABLE documents ADD COLUMN IF NOT EXISTS content_sha256 text;
CREATE UNIQUE INDEX IF NOT EXISTS idx_documents_storage_key ON documents(storage_key) WHERE storage_key IS NOT NULL;
ALTER TABLE documents ADD CONSTRAINT documents_storage_fields_check CHECK (
  (storage_key IS NULL AND content_sha256 IS NULL) OR
  (storage_key ~ '^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$' AND content_sha256 ~ '^[0-9a-f]{64}$')
);
