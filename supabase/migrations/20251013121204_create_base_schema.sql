/*
  # Create Base Schema for ERP Multi-tenant System

  ## Overview
  This migration creates the foundational database schema for a multi-tenant ERP implementation system.
  
  ## 1. New Tables
  
  ### companies
  - `id` (uuid, primary key) - Unique company identifier
  - `name` (text) - Legal company name
  - `fantasy_name` (text) - Trade name
  - `cnpj` (text, unique) - Brazilian tax ID
  - `email` (text) - Contact email
  - `phone` (text) - Contact phone
  - `address` (jsonb) - Address details (street, city, state, zip_code)
  - `contract_data` (jsonb) - Contract information (start_date, end_date, value, status)
  - `created_at` (timestamptz) - Record creation timestamp
  - `updated_at` (timestamptz) - Last update timestamp
  
  ### users
  - `id` (uuid, primary key) - User identifier
  - `name` (text) - Full name
  - `email` (text, unique) - Email address
  - `role` (text) - User role (admin_saas, project_manager, consultant, trainee, client_director)
  - `avatar` (text) - Avatar URL
  - `company_id` (uuid, foreign key) - Associated company
  - `permissions` (jsonb) - Array of permission strings
  - `is_active` (boolean) - Active status
  - `last_login` (timestamptz) - Last login timestamp
  - `created_at` (timestamptz) - Record creation timestamp
  - `updated_at` (timestamptz) - Last update timestamp
  
  ### projects
  - `id` (uuid, primary key) - Project identifier
  - `name` (text) - Project name
  - `description` (text) - Project description
  - `company_id` (uuid, foreign key) - Client company
  - `status` (text) - Project status
  - `progress` (integer) - Completion percentage (0-100)
  - `start_date` (date) - Project start date
  - `end_date` (date) - Project end date
  - `budget` (numeric) - Total budget
  - `spent` (numeric) - Amount spent
  - `manager_id` (uuid, foreign key) - Project manager
  - `phases` (jsonb) - Project phases array
  - `created_at` (timestamptz) - Record creation timestamp
  - `updated_at` (timestamptz) - Last update timestamp
  
  ### project_team
  - `id` (uuid, primary key) - Team member assignment identifier
  - `project_id` (uuid, foreign key) - Project reference
  - `user_id` (uuid, foreign key) - Team member reference
  - `created_at` (timestamptz) - Assignment timestamp
  
  ### tasks
  - `id` (uuid, primary key) - Task identifier
  - `title` (text) - Task title
  - `description` (text) - Detailed description
  - `status` (text) - Current status
  - `priority` (text) - Priority level
  - `assignee_id` (uuid, foreign key) - Assigned user
  - `reporter_id` (uuid, foreign key) - Reporter user
  - `due_date` (date) - Due date
  - `project_id` (uuid, foreign key) - Associated project
  - `phase_id` (text) - Phase identifier
  - `progress` (integer) - Completion percentage
  - `tags` (jsonb) - Array of tags
  - `attachments` (jsonb) - Array of attachment URLs
  - `estimated_hours` (numeric) - Estimated hours
  - `actual_hours` (numeric) - Actual hours spent
  - `created_at` (timestamptz) - Record creation timestamp
  - `updated_at` (timestamptz) - Last update timestamp
  
  ### task_comments
  - `id` (uuid, primary key) - Comment identifier
  - `task_id` (uuid, foreign key) - Associated task
  - `content` (text) - Comment content
  - `author_id` (uuid, foreign key) - Comment author
  - `created_at` (timestamptz) - Creation timestamp
  - `updated_at` (timestamptz) - Last update timestamp
  
  ### risks
  - `id` (uuid, primary key) - Risk identifier
  - `title` (text) - Risk title
  - `description` (text) - Risk description
  - `level` (text) - Risk level
  - `status` (text) - Current status
  - `probability` (integer) - Probability percentage
  - `impact` (integer) - Impact percentage
  - `risk_score` (numeric) - Calculated risk score
  - `mitigation` (text) - Mitigation strategy
  - `action_plan` (jsonb) - Array of action items
  - `owner_id` (uuid, foreign key) - Risk owner
  - `project_id` (uuid, foreign key) - Associated project
  - `company_id` (uuid, foreign key) - Associated company
  - `created_at` (timestamptz) - Record creation timestamp
  - `updated_at` (timestamptz) - Last update timestamp
  
  ### messages
  - `id` (uuid, primary key) - Message identifier
  - `content` (text) - Message content
  - `sender_id` (uuid, foreign key) - Sender user
  - `timestamp` (timestamptz) - Send timestamp
  - `type` (text) - Message type
  - `project_id` (uuid, foreign key) - Associated project
  - `company_id` (uuid, foreign key) - Associated company
  - `attachments` (jsonb) - Array of attachments
  - `is_read` (boolean) - Read status
  - `parent_id` (uuid, foreign key) - Parent message for threads
  - `created_at` (timestamptz) - Record creation timestamp
  
  ### message_recipients
  - `id` (uuid, primary key) - Recipient record identifier
  - `message_id` (uuid, foreign key) - Message reference
  - `user_id` (uuid, foreign key) - Recipient user
  - `created_at` (timestamptz) - Record creation timestamp
  
  ### message_mentions
  - `id` (uuid, primary key) - Mention record identifier
  - `message_id` (uuid, foreign key) - Message reference
  - `user_id` (uuid, foreign key) - Mentioned user
  - `created_at` (timestamptz) - Record creation timestamp
  
  ### training_modules
  - `id` (uuid, primary key) - Module identifier
  - `title` (text) - Module title
  - `description` (text) - Module description
  - `type` (text) - Module type
  - `content` (text) - Content or URL
  - `duration` (integer) - Duration in minutes
  - `company_id` (uuid, foreign key) - Associated company
  - `project_id` (uuid, foreign key) - Associated project
  - `is_required` (boolean) - Required flag
  - `order` (integer) - Display order
  - `created_at` (timestamptz) - Record creation timestamp
  - `updated_at` (timestamptz) - Last update timestamp
  
  ### training_progress
  - `id` (uuid, primary key) - Progress record identifier
  - `user_id` (uuid, foreign key) - User reference
  - `module_id` (uuid, foreign key) - Module reference
  - `status` (text) - Progress status
  - `progress` (integer) - Completion percentage
  - `score` (numeric) - Quiz score
  - `started_at` (timestamptz) - Start timestamp
  - `completed_at` (timestamptz) - Completion timestamp
  - `attempts` (integer) - Number of attempts
  - `created_at` (timestamptz) - Record creation timestamp
  - `updated_at` (timestamptz) - Last update timestamp
  
  ### audit_logs
  - `id` (uuid, primary key) - Log entry identifier
  - `user_id` (uuid, foreign key) - User who performed action
  - `company_id` (uuid, foreign key) - Associated company
  - `action` (text) - Action performed
  - `resource` (text) - Resource type
  - `resource_id` (text) - Resource identifier
  - `details` (jsonb) - Additional details
  - `ip_address` (text) - IP address
  - `user_agent` (text) - User agent string
  - `timestamp` (timestamptz) - Action timestamp
  
  ### feedbacks
  - `id` (uuid, primary key) - Feedback identifier
  - `user_id` (uuid, foreign key) - User who provided feedback
  - `company_id` (uuid, foreign key) - Associated company
  - `project_id` (uuid, foreign key) - Associated project
  - `type` (text) - Feedback type
  - `rating` (integer) - Rating value
  - `title` (text) - Feedback title
  - `description` (text) - Feedback description
  - `category` (text) - Feedback category
  - `status` (text) - Current status
  - `created_at` (timestamptz) - Record creation timestamp
  - `updated_at` (timestamptz) - Last update timestamp
  
  ### notifications
  - `id` (uuid, primary key) - Notification identifier
  - `user_id` (uuid, foreign key) - Target user
  - `company_id` (uuid, foreign key) - Associated company
  - `type` (text) - Notification type
  - `title` (text) - Notification title
  - `message` (text) - Notification message
  - `is_read` (boolean) - Read status
  - `action_url` (text) - Action URL
  - `created_at` (timestamptz) - Record creation timestamp
  
  ### integrations
  - `id` (uuid, primary key) - Integration identifier
  - `name` (text) - Integration name
  - `type` (text) - Integration type
  - `company_id` (uuid, foreign key) - Associated company
  - `config` (jsonb) - Configuration data
  - `is_active` (boolean) - Active status
  - `last_sync` (timestamptz) - Last sync timestamp
  - `created_at` (timestamptz) - Record creation timestamp
  
  ## 2. Security
  
  ### Row Level Security (RLS)
  - All tables have RLS enabled
  - Policies enforce multi-tenant data isolation
  - Users can only access data from their company or assigned projects
  - Admin SaaS users have cross-company access
  
  ### Important Security Notes
  - All tables use RLS to prevent unauthorized access
  - Company isolation is enforced at the database level
  - Sensitive data is protected by restrictive policies
*/

-- Create companies table
CREATE TABLE IF NOT EXISTS companies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  fantasy_name text NOT NULL,
  cnpj text UNIQUE NOT NULL,
  email text NOT NULL,
  phone text NOT NULL,
  address jsonb NOT NULL DEFAULT '{}',
  contract_data jsonb NOT NULL DEFAULT '{}',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE companies ENABLE ROW LEVEL SECURITY;

-- Create users table
CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  email text UNIQUE NOT NULL,
  role text NOT NULL,
  avatar text,
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE,
  permissions jsonb DEFAULT '[]',
  is_active boolean DEFAULT true,
  last_login timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE users ENABLE ROW LEVEL SECURITY;

-- Create projects table
CREATE TABLE IF NOT EXISTS projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text NOT NULL,
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'planning',
  progress integer DEFAULT 0 CHECK (progress >= 0 AND progress <= 100),
  start_date date NOT NULL,
  end_date date NOT NULL,
  budget numeric NOT NULL DEFAULT 0,
  spent numeric DEFAULT 0,
  manager_id uuid REFERENCES users(id) ON DELETE SET NULL,
  phases jsonb DEFAULT '[]',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE projects ENABLE ROW LEVEL SECURITY;

-- Create project_team junction table
CREATE TABLE IF NOT EXISTS project_team (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now(),
  UNIQUE(project_id, user_id)
);

ALTER TABLE project_team ENABLE ROW LEVEL SECURITY;

-- Create tasks table
CREATE TABLE IF NOT EXISTS tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  priority text NOT NULL DEFAULT 'medium',
  assignee_id uuid REFERENCES users(id) ON DELETE SET NULL,
  reporter_id uuid REFERENCES users(id) ON DELETE SET NULL,
  due_date date NOT NULL,
  project_id uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  phase_id text,
  progress integer DEFAULT 0 CHECK (progress >= 0 AND progress <= 100),
  tags jsonb DEFAULT '[]',
  attachments jsonb DEFAULT '[]',
  estimated_hours numeric DEFAULT 0,
  actual_hours numeric DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;

-- Create task_comments table
CREATE TABLE IF NOT EXISTS task_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id uuid NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  content text NOT NULL,
  author_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE task_comments ENABLE ROW LEVEL SECURITY;

-- Create risks table
CREATE TABLE IF NOT EXISTS risks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text NOT NULL,
  level text NOT NULL,
  status text NOT NULL DEFAULT 'identified',
  probability integer CHECK (probability >= 0 AND probability <= 100),
  impact integer CHECK (impact >= 0 AND impact <= 100),
  risk_score numeric,
  mitigation text NOT NULL,
  action_plan jsonb DEFAULT '[]',
  owner_id uuid REFERENCES users(id) ON DELETE SET NULL,
  project_id uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE risks ENABLE ROW LEVEL SECURITY;

-- Create messages table
CREATE TABLE IF NOT EXISTS messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  content text NOT NULL,
  sender_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  timestamp timestamptz DEFAULT now(),
  type text NOT NULL DEFAULT 'text',
  project_id uuid REFERENCES projects(id) ON DELETE CASCADE,
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  attachments jsonb DEFAULT '[]',
  is_read boolean DEFAULT false,
  parent_id uuid REFERENCES messages(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

-- Create message_recipients table
CREATE TABLE IF NOT EXISTS message_recipients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id uuid NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now(),
  UNIQUE(message_id, user_id)
);

ALTER TABLE message_recipients ENABLE ROW LEVEL SECURITY;

-- Create message_mentions table
CREATE TABLE IF NOT EXISTS message_mentions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id uuid NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now(),
  UNIQUE(message_id, user_id)
);

ALTER TABLE message_mentions ENABLE ROW LEVEL SECURITY;

-- Create training_modules table
CREATE TABLE IF NOT EXISTS training_modules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text NOT NULL,
  type text NOT NULL,
  content text NOT NULL,
  duration integer DEFAULT 0,
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  project_id uuid REFERENCES projects(id) ON DELETE CASCADE,
  is_required boolean DEFAULT false,
  "order" integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE training_modules ENABLE ROW LEVEL SECURITY;

-- Create training_progress table
CREATE TABLE IF NOT EXISTS training_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  module_id uuid NOT NULL REFERENCES training_modules(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'not_started',
  progress integer DEFAULT 0 CHECK (progress >= 0 AND progress <= 100),
  score numeric,
  started_at timestamptz,
  completed_at timestamptz,
  attempts integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(user_id, module_id)
);

ALTER TABLE training_progress ENABLE ROW LEVEL SECURITY;

-- Create audit_logs table
CREATE TABLE IF NOT EXISTS audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES users(id) ON DELETE SET NULL,
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  action text NOT NULL,
  resource text NOT NULL,
  resource_id text NOT NULL,
  details jsonb DEFAULT '{}',
  ip_address text,
  user_agent text,
  timestamp timestamptz DEFAULT now()
);

ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- Create feedbacks table
CREATE TABLE IF NOT EXISTS feedbacks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  project_id uuid REFERENCES projects(id) ON DELETE CASCADE,
  type text NOT NULL,
  rating integer CHECK (rating >= 1 AND rating <= 5),
  title text NOT NULL,
  description text NOT NULL,
  category text NOT NULL,
  status text NOT NULL DEFAULT 'open',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE feedbacks ENABLE ROW LEVEL SECURITY;

-- Create notifications table
CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  type text NOT NULL,
  title text NOT NULL,
  message text NOT NULL,
  is_read boolean DEFAULT false,
  action_url text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- Create integrations table
CREATE TABLE IF NOT EXISTS integrations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  type text NOT NULL,
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  config jsonb DEFAULT '{}',
  is_active boolean DEFAULT false,
  last_sync timestamptz,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE integrations ENABLE ROW LEVEL SECURITY;

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_users_company_id ON users(company_id);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_projects_company_id ON projects(company_id);
CREATE INDEX IF NOT EXISTS idx_projects_status ON projects(status);
CREATE INDEX IF NOT EXISTS idx_tasks_project_id ON tasks(project_id);
CREATE INDEX IF NOT EXISTS idx_tasks_assignee_id ON tasks(assignee_id);
CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
CREATE INDEX IF NOT EXISTS idx_risks_project_id ON risks(project_id);
CREATE INDEX IF NOT EXISTS idx_risks_company_id ON risks(company_id);
CREATE INDEX IF NOT EXISTS idx_messages_company_id ON messages(company_id);
CREATE INDEX IF NOT EXISTS idx_messages_project_id ON messages(project_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_company_id ON audit_logs(company_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_timestamp ON audit_logs(timestamp);

-- RLS Policies for companies
CREATE POLICY "Users can view own company"
  ON companies FOR SELECT
  TO authenticated
  USING (
    id IN (
      SELECT company_id FROM users WHERE id = auth.uid()
    )
  );

CREATE POLICY "Admin SaaS can view all companies"
  ON companies FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users 
      WHERE users.id = auth.uid() 
      AND users.role = 'admin_saas'
    )
  );

-- RLS Policies for users
CREATE POLICY "Users can view users from own company"
  ON users FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM users WHERE id = auth.uid()
    )
  );

CREATE POLICY "Admin SaaS can view all users"
  ON users FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users 
      WHERE users.id = auth.uid() 
      AND users.role = 'admin_saas'
    )
  );

CREATE POLICY "Users can update own profile"
  ON users FOR UPDATE
  TO authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

-- RLS Policies for projects
CREATE POLICY "Users can view projects from own company"
  ON projects FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM users WHERE id = auth.uid()
    )
    OR
    EXISTS (
      SELECT 1 FROM users 
      WHERE users.id = auth.uid() 
      AND users.role = 'admin_saas'
    )
  );

CREATE POLICY "Project managers can update own projects"
  ON projects FOR UPDATE
  TO authenticated
  USING (manager_id = auth.uid())
  WITH CHECK (manager_id = auth.uid());

-- RLS Policies for project_team
CREATE POLICY "Users can view team assignments for accessible projects"
  ON project_team FOR SELECT
  TO authenticated
  USING (
    project_id IN (
      SELECT id FROM projects
      WHERE company_id IN (
        SELECT company_id FROM users WHERE id = auth.uid()
      )
    )
  );

-- RLS Policies for tasks
CREATE POLICY "Users can view tasks from accessible projects"
  ON tasks FOR SELECT
  TO authenticated
  USING (
    project_id IN (
      SELECT id FROM projects
      WHERE company_id IN (
        SELECT company_id FROM users WHERE id = auth.uid()
      )
      OR EXISTS (
        SELECT 1 FROM users 
        WHERE users.id = auth.uid() 
        AND users.role = 'admin_saas'
      )
    )
  );

CREATE POLICY "Users can update assigned tasks"
  ON tasks FOR UPDATE
  TO authenticated
  USING (assignee_id = auth.uid())
  WITH CHECK (assignee_id = auth.uid());

-- RLS Policies for task_comments
CREATE POLICY "Users can view comments on accessible tasks"
  ON task_comments FOR SELECT
  TO authenticated
  USING (
    task_id IN (
      SELECT id FROM tasks
      WHERE project_id IN (
        SELECT id FROM projects
        WHERE company_id IN (
          SELECT company_id FROM users WHERE id = auth.uid()
        )
      )
    )
  );

CREATE POLICY "Users can create comments on accessible tasks"
  ON task_comments FOR INSERT
  TO authenticated
  WITH CHECK (
    author_id = auth.uid()
    AND task_id IN (
      SELECT id FROM tasks
      WHERE project_id IN (
        SELECT id FROM projects
        WHERE company_id IN (
          SELECT company_id FROM users WHERE id = auth.uid()
        )
      )
    )
  );

-- RLS Policies for risks
CREATE POLICY "Users can view risks from accessible projects"
  ON risks FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM users WHERE id = auth.uid()
    )
    OR EXISTS (
      SELECT 1 FROM users 
      WHERE users.id = auth.uid() 
      AND users.role = 'admin_saas'
    )
  );

-- RLS Policies for messages
CREATE POLICY "Users can view messages from own company"
  ON messages FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM users WHERE id = auth.uid()
    )
    OR EXISTS (
      SELECT 1 FROM users 
      WHERE users.id = auth.uid() 
      AND users.role = 'admin_saas'
    )
  );

CREATE POLICY "Users can send messages"
  ON messages FOR INSERT
  TO authenticated
  WITH CHECK (sender_id = auth.uid());

-- RLS Policies for message_recipients
CREATE POLICY "Users can view own message recipients"
  ON message_recipients FOR SELECT
  TO authenticated
  USING (
    user_id = auth.uid()
    OR message_id IN (
      SELECT id FROM messages WHERE sender_id = auth.uid()
    )
  );

-- RLS Policies for message_mentions
CREATE POLICY "Users can view mentions in accessible messages"
  ON message_mentions FOR SELECT
  TO authenticated
  USING (
    user_id = auth.uid()
    OR message_id IN (
      SELECT id FROM messages WHERE sender_id = auth.uid()
    )
  );

-- RLS Policies for training_modules
CREATE POLICY "Users can view training modules from own company"
  ON training_modules FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM users WHERE id = auth.uid()
    )
    OR EXISTS (
      SELECT 1 FROM users 
      WHERE users.id = auth.uid() 
      AND users.role = 'admin_saas'
    )
  );

-- RLS Policies for training_progress
CREATE POLICY "Users can view own training progress"
  ON training_progress FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can update own training progress"
  ON training_progress FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can insert own training progress"
  ON training_progress FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

-- RLS Policies for audit_logs
CREATE POLICY "Admin SaaS can view all audit logs"
  ON audit_logs FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users 
      WHERE users.id = auth.uid() 
      AND users.role = 'admin_saas'
    )
  );

CREATE POLICY "Users can view audit logs from own company"
  ON audit_logs FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM users WHERE id = auth.uid()
    )
  );

-- RLS Policies for feedbacks
CREATE POLICY "Users can view feedbacks from own company"
  ON feedbacks FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM users WHERE id = auth.uid()
    )
    OR EXISTS (
      SELECT 1 FROM users 
      WHERE users.id = auth.uid() 
      AND users.role = 'admin_saas'
    )
  );

CREATE POLICY "Users can create feedbacks"
  ON feedbacks FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

-- RLS Policies for notifications
CREATE POLICY "Users can view own notifications"
  ON notifications FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can update own notifications"
  ON notifications FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- RLS Policies for integrations
CREATE POLICY "Users can view integrations from own company"
  ON integrations FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM users WHERE id = auth.uid()
    )
    OR EXISTS (
      SELECT 1 FROM users 
      WHERE users.id = auth.uid() 
      AND users.role = 'admin_saas'
    )
  );