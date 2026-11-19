# Security Permissions Matrix

## Roles
- `admin_saas` (ADM): full access.
- `project_manager` (Gerente de Projeto): full access to project/financial domains.
- `consultant`, `trainee`, `client_director`: restricted access.

## Frontend Rules
- Restricted modules for non-privileged roles:
  - `projects`
  - `costs`
  - `reports`
  - `analytics`
- Sidebar hides restricted modules for non-privileged roles.
- Direct section navigation to restricted modules falls back to `dashboard`.
- Financial project values are hidden for non-privileged roles.
- In `users` and `companies`, create/edit/delete UI actions are shown only for privileged roles.

## Backend Rules

### Authentication (`401`)
Authentication is required for the main data APIs:
- `companies` (all)
- `users` (all)
- `projects` (all)
- `tasks` (all)
- `risks` (all)
- `messages` (all)
- `training-modules` (all)
- `training-progress` (all)
- `feedback` (all)
- `notifications` (read/mark-read)
- `visits` (all)
- `visits` children routes:
  - attachments
  - comments
  - history
  - notification settings
  - report routes

### Authorization (`403`)
Privileged-only routes (`admin_saas`, `project_manager`):
- `projects` (all operations)
- `audit-logs` (all operations)
- `setup` status/migrate endpoints
- write operations for:
  - `companies` (`POST`, `PUT`, `DELETE`)
  - `users` (`POST`, `PUT`, `DELETE`)
  - `notifications` create/delete
- `visits/reports/*`
- scheduler trigger/status routes (visit notifications)

### Anti-forgery safeguards
- Backend ignores forged `userId` from body in critical visit routes and uses authenticated token user.
- `POST /api/visits` enforces `createdBy` from authenticated user.
- Notifications read-all blocks cross-user action unless caller is privileged.

## Automated Verification
- `npm run test:auth`
- Covered files:
  - `src/tests/authorization.integration.test.ts`
  - `src/tests/users.integration.test.ts`
  - `src/tests/visits.auth.integration.test.ts`

## Middleware
- Centralized access logic lives in:
  - `src/middleware/auth.ts`
  - `requireAuthenticatedUser`
  - `requireRoles`
  - `hasAnyRole`
  - `PROJECT_PRIVILEGED_ROLES`
