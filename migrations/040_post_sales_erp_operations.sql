ALTER TABLE client_contracts
  ADD COLUMN IF NOT EXISTS status_recorrencia text NOT NULL DEFAULT 'adimplente'
    CHECK (status_recorrencia IN ('adimplente', 'inadimplente')),
  ADD COLUMN IF NOT EXISTS data_renovacao date,
  ADD COLUMN IF NOT EXISTS valor_mensal_recorrente numeric;

UPDATE client_contracts
SET data_renovacao = COALESCE(data_renovacao, end_date),
    valor_mensal_recorrente = COALESCE(valor_mensal_recorrente, value_monthly)
WHERE data_renovacao IS NULL
   OR valor_mensal_recorrente IS NULL;

CREATE INDEX IF NOT EXISTS idx_client_contracts_recurrence_status
  ON client_contracts(organization_id, status_recorrencia, data_renovacao);

CREATE INDEX IF NOT EXISTS idx_customer_success_financial_risk
  ON customer_success_actions(organization_id, client_id, status, action_type)
  WHERE health_signal = 'risco_financeiro';

