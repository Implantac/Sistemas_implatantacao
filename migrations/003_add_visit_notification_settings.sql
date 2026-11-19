-- Migration: Add visit notification settings table
-- Created: 2026-02-13

CREATE TABLE IF NOT EXISTS visit_notification_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  visit_id uuid NOT NULL REFERENCES visits(id) ON DELETE CASCADE,
  enabled boolean DEFAULT true,
  reminder_times jsonb DEFAULT '[1440, 60, 15]',
  notify_assignee boolean DEFAULT true,
  notify_creator boolean DEFAULT true,
  notify_on_comment boolean DEFAULT true,
  notify_on_status_change boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE (visit_id)
);

CREATE INDEX IF NOT EXISTS idx_visit_notification_settings_visit_id
  ON visit_notification_settings(visit_id);

