/*
  # Add Public Read Policies for Demo

  ## Overview
  Adds SELECT policies that allow unauthenticated access for demo purposes.
  This allows the application to load data without authentication.

  ## Security Notes
  - Only SELECT (read) operations are allowed
  - All write operations still require authentication
  - This is for demo/development purposes only
*/

-- Companies public read
CREATE POLICY "Public can read companies"
  ON companies FOR SELECT
  TO anon
  USING (true);

-- Users public read
CREATE POLICY "Public can read users"
  ON users FOR SELECT
  TO anon
  USING (true);

-- Projects public read
CREATE POLICY "Public can read projects"
  ON projects FOR SELECT
  TO anon
  USING (true);

-- Project team public read
CREATE POLICY "Public can read project team"
  ON project_team FOR SELECT
  TO anon
  USING (true);

-- Tasks public read
CREATE POLICY "Public can read tasks"
  ON tasks FOR SELECT
  TO anon
  USING (true);

-- Task comments public read
CREATE POLICY "Public can read task comments"
  ON task_comments FOR SELECT
  TO anon
  USING (true);

-- Risks public read
CREATE POLICY "Public can read risks"
  ON risks FOR SELECT
  TO anon
  USING (true);

-- Messages public read
CREATE POLICY "Public can read messages"
  ON messages FOR SELECT
  TO anon
  USING (true);

-- Message recipients public read
CREATE POLICY "Public can read message recipients"
  ON message_recipients FOR SELECT
  TO anon
  USING (true);

-- Message mentions public read
CREATE POLICY "Public can read message mentions"
  ON message_mentions FOR SELECT
  TO anon
  USING (true);

-- Training modules public read
CREATE POLICY "Public can read training modules"
  ON training_modules FOR SELECT
  TO anon
  USING (true);

-- Training progress public read
CREATE POLICY "Public can read training progress"
  ON training_progress FOR SELECT
  TO anon
  USING (true);

-- Audit logs public read
CREATE POLICY "Public can read audit logs"
  ON audit_logs FOR SELECT
  TO anon
  USING (true);

-- Feedbacks public read
CREATE POLICY "Public can read feedbacks"
  ON feedbacks FOR SELECT
  TO anon
  USING (true);

-- Notifications public read
CREATE POLICY "Public can read notifications"
  ON notifications FOR SELECT
  TO anon
  USING (true);

-- Integrations public read
CREATE POLICY "Public can read integrations"
  ON integrations FOR SELECT
  TO anon
  USING (true);
