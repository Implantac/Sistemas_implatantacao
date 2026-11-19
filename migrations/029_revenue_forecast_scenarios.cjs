exports.shorthands = undefined;

exports.up = (pgm) => {
  pgm.sql(`
    CREATE TABLE IF NOT EXISTS revenue_forecast_scenarios (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      name text NOT NULL,
      scenario_type text NOT NULL DEFAULT 'base'
        CHECK (scenario_type IN ('conservative', 'base', 'aggressive')),
      horizon_months integer NOT NULL DEFAULT 6 CHECK (horizon_months BETWEEN 1 AND 24),
      collection_rate numeric NOT NULL DEFAULT 90,
      churn_rate numeric NOT NULL DEFAULT 0,
      growth_rate numeric NOT NULL DEFAULT 0,
      notes text,
      metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
      created_by uuid REFERENCES users(id) ON DELETE SET NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    );

    CREATE INDEX IF NOT EXISTS idx_revenue_forecast_scenarios_org
      ON revenue_forecast_scenarios(organization_id, created_at DESC);
  `);
};

exports.down = (pgm) => {
  pgm.sql(`
    DROP TABLE IF EXISTS revenue_forecast_scenarios;
  `);
};
