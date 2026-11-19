exports.shorthands = undefined;

exports.up = (pgm) => {
  pgm.sql(`
    CREATE TABLE IF NOT EXISTS integration_monitors (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      name text NOT NULL,
      service_type text NOT NULL DEFAULT 'api'
        CHECK (service_type IN ('api', 'erp', 'crm', 'pdv', 'wms', 'whatsapp', 'database', 'external_service', 'cloud')),
      provider text,
      endpoint_url text,
      status text NOT NULL DEFAULT 'unknown'
        CHECK (status IN ('operational', 'degraded', 'down', 'maintenance', 'unknown')),
      last_check_at timestamptz,
      last_success_at timestamptz,
      response_time_ms integer NOT NULL DEFAULT 0,
      uptime_percent numeric(5,2) NOT NULL DEFAULT 100,
      error_count_24h integer NOT NULL DEFAULT 0,
      sync_lag_minutes integer NOT NULL DEFAULT 0,
      owner_user_id uuid REFERENCES users(id) ON DELETE SET NULL,
      is_active boolean NOT NULL DEFAULT true,
      metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    );

    CREATE TABLE IF NOT EXISTS integration_monitor_events (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      monitor_id uuid NOT NULL REFERENCES integration_monitors(id) ON DELETE CASCADE,
      severity text NOT NULL DEFAULT 'info'
        CHECK (severity IN ('info', 'warning', 'critical', 'resolved')),
      event_type text NOT NULL DEFAULT 'health_check'
        CHECK (event_type IN ('health_check', 'sync_error', 'latency', 'downtime', 'recovery', 'manual')),
      message text NOT NULL,
      payload jsonb NOT NULL DEFAULT '{}'::jsonb,
      occurred_at timestamptz NOT NULL DEFAULT now()
    );

    CREATE INDEX IF NOT EXISTS idx_integration_monitors_org_status
      ON integration_monitors(organization_id, status);
    CREATE INDEX IF NOT EXISTS idx_integration_monitors_active
      ON integration_monitors(organization_id, is_active);
    CREATE INDEX IF NOT EXISTS idx_integration_monitor_events_org_date
      ON integration_monitor_events(organization_id, occurred_at DESC);
    CREATE INDEX IF NOT EXISTS idx_integration_monitor_events_monitor_date
      ON integration_monitor_events(monitor_id, occurred_at DESC);
  `);
};

exports.down = (pgm) => {
  pgm.sql(`
    DROP TABLE IF EXISTS integration_monitor_events;
    DROP TABLE IF EXISTS integration_monitors;
  `);
};
