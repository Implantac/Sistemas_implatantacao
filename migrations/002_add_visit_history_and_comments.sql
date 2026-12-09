-- Migration: Add visit history and comments tables
-- Created: 2024-02-10

-- Create visit_history table to track all changes to visits
CREATE TABLE IF NOT EXISTS visit_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  visit_id uuid NOT NULL REFERENCES visits(id) ON DELETE CASCADE,
  user_id uuid REFERENCES users(id) ON DELETE SET NULL,
  action text NOT NULL, -- 'created', 'updated', 'status_changed', 'deleted'
  field_name text, -- field that was changed (null for create/delete)
  old_value text, -- previous value (JSON string)
  new_value text, -- new value (JSON string)
  description text, -- human-readable description
  ip_address text,
  user_agent text,
  created_at timestamptz DEFAULT now()
);

-- Create visit_comments table for discussion on visits
CREATE TABLE IF NOT EXISTS visit_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  visit_id uuid NOT NULL REFERENCES visits(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  content text NOT NULL,
  mentions jsonb DEFAULT '[]', -- array of user IDs mentioned in comment
  attachments jsonb DEFAULT '[]', -- [{id, name, url, type, size}]
  parent_id uuid REFERENCES visit_comments(id) ON DELETE CASCADE, -- for threaded comments
  is_edited boolean DEFAULT false,
  edited_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_visit_history_visit_id ON visit_history(visit_id);
CREATE INDEX IF NOT EXISTS idx_visit_history_user_id ON visit_history(user_id);
CREATE INDEX IF NOT EXISTS idx_visit_history_created_at ON visit_history(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_visit_history_action ON visit_history(action);

CREATE INDEX IF NOT EXISTS idx_visit_comments_visit_id ON visit_comments(visit_id);
CREATE INDEX IF NOT EXISTS idx_visit_comments_user_id ON visit_comments(user_id);
CREATE INDEX IF NOT EXISTS idx_visit_comments_parent_id ON visit_comments(parent_id);
CREATE INDEX IF NOT EXISTS idx_visit_comments_created_at ON visit_comments(created_at DESC);

-- Add trigger to automatically update updated_at on visit_comments
CREATE OR REPLACE FUNCTION update_visit_comments_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_visit_comments_updated_at
  BEFORE UPDATE ON visit_comments
  FOR EACH ROW
  EXECUTE FUNCTION update_visit_comments_updated_at();

-- Add comment to tables
COMMENT ON TABLE visit_history IS 'Tracks all changes made to visits for audit purposes';
COMMENT ON TABLE visit_comments IS 'Stores comments and discussions related to visits';

-- Add comments to columns
COMMENT ON COLUMN visit_history.action IS 'Type of action: created, updated, status_changed, deleted';
COMMENT ON COLUMN visit_history.field_name IS 'Name of the field that was changed (null for create/delete actions)';
COMMENT ON COLUMN visit_history.old_value IS 'Previous value before change (stored as JSON string)';
COMMENT ON COLUMN visit_history.new_value IS 'New value after change (stored as JSON string)';

COMMENT ON COLUMN visit_comments.mentions IS 'Array of user IDs mentioned in the comment using @username';
COMMENT ON COLUMN visit_comments.attachments IS 'Array of file attachments: [{id, name, url, type, size}]';
COMMENT ON COLUMN visit_comments.parent_id IS 'Reference to parent comment for threaded discussions';
