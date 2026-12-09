-- Rascunhos internos de levantamento. Aplicar apenas após backup e validação.
-- Nenhum registro existente é modificado. Não cria políticas de acesso público.
CREATE TABLE project_process_surveys (
  project_id uuid PRIMARY KEY,
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE RESTRICT,
  schema_version integer NOT NULL DEFAULT 1 CHECK (schema_version = 1),
  revision integer NOT NULL CHECK (revision >= 1),
  selected_modules jsonb NOT NULL CHECK (jsonb_typeof(selected_modules) = 'array'),
  answers jsonb NOT NULL CHECK (jsonb_typeof(answers) = 'object'),
  updated_by uuid REFERENCES users(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (organization_id,project_id) REFERENCES projects(organization_id,id) ON DELETE RESTRICT
);
CREATE INDEX project_process_surveys_organization_idx ON project_process_surveys(organization_id,project_id);
