# API REST

Esta documentacao descreve os endpoints REST do backend Express.

## Autenticacao

```
POST /api/auth/login
POST /api/auth/register
GET  /api/auth/me
POST /api/auth/logout
```

### Exemplo de login

```
POST /api/auth/login
{
  "email": "user@example.com",
  "password": "Password1"
}
```

### Exemplo de retorno

```
{
  "user": {
    "id": "uuid",
    "name": "Nome",
    "email": "user@example.com",
    "role": "consultant",
    "companyId": "uuid"
  },
  "token": "jwt"
}
```

## Empresas

```
GET    /api/companies
GET    /api/companies/:id
POST   /api/companies
PUT    /api/companies/:id
DELETE /api/companies/:id
```

### Exemplo de criacao

```
POST /api/companies
{
  "name": "Empresa LTDA",
  "fantasyName": "Empresa",
  "cnpj": "00.000.000/0000-00",
  "email": "contato@empresa.com",
  "phone": "(11) 9999-9999",
  "address": { "street": "Rua X", "city": "Sao Paulo", "state": "SP", "zipCode": "00000-000" },
  "contractData": { "startDate": "2024-01-01", "endDate": "2024-12-31", "value": 10000, "status": "active" }
}
```

### Exemplo de retorno

```
{
  "id": "uuid",
  "name": "Empresa LTDA",
  "fantasyName": "Empresa",
  "cnpj": "00.000.000/0000-00",
  "email": "contato@empresa.com",
  "phone": "(11) 9999-9999",
  "address": { "street": "Rua X", "city": "Sao Paulo", "state": "SP", "zipCode": "00000-000" },
  "contractData": { "startDate": "2024-01-01", "endDate": "2024-12-31", "value": 10000, "status": "active" },
  "createdAt": "2024-01-01T00:00:00Z",
  "updatedAt": "2024-01-01T00:00:00Z"
}
```

## Usuarios

```
GET    /api/users
GET    /api/users/:id
GET    /api/users/company/:companyId
POST   /api/users
POST   /api/users/validate/email
PUT    /api/users/:id
DELETE /api/users/:id
```

### Exemplo de criacao

```
POST /api/users
{
  "name": "Joao Silva",
  "email": "joao@example.com",
  "role": "consultant",
  "companyId": "uuid",
  "permissions": ["tasks.read"],
  "password": "Password1",
  "confirmPassword": "Password1"
}
```

### Exemplo de retorno

```
{
  "id": "uuid",
  "name": "Joao Silva",
  "email": "joao@example.com",
  "role": "consultant",
  "companyId": "uuid",
  "permissions": ["tasks.read"],
  "isActive": true,
  "createdAt": "2024-01-01T00:00:00Z",
  "updatedAt": "2024-01-01T00:00:00Z"
}
```

## Projetos

```
GET    /api/projects
GET    /api/projects/:id
GET    /api/projects/company/:companyId
POST   /api/projects
PUT    /api/projects/:id
DELETE /api/projects/:id
```

### Exemplo de criacao

```
POST /api/projects
{
  "name": "Projeto Alpha",
  "description": "Descricao",
  "companyId": "uuid",
  "status": "planning",
  "progress": 0,
  "startDate": "2024-01-01",
  "endDate": "2024-12-31",
  "budget": 50000,
  "spent": 0,
  "manager": { "id": "uuid" },
  "team": [{ "id": "uuid" }]
}
```

### Exemplo de retorno

```
{
  "id": "uuid",
  "name": "Projeto Alpha",
  "description": "Descricao",
  "companyId": "uuid",
  "status": "planning",
  "progress": 0,
  "startDate": "2024-01-01",
  "endDate": "2024-12-31",
  "budget": 50000,
  "spent": 0,
  "manager": { "id": "uuid" },
  "team": [{ "id": "uuid" }],
  "createdAt": "2024-01-01T00:00:00Z",
  "updatedAt": "2024-01-01T00:00:00Z"
}
```

## Tarefas

```
GET    /api/tasks
GET    /api/tasks/:id
GET    /api/tasks?projectId=...
POST   /api/tasks
PUT    /api/tasks/:id
DELETE /api/tasks/:id
```

### Exemplo de criacao

```
POST /api/tasks
{
  "title": "Implementar feature X",
  "description": "Detalhes",
  "status": "pending",
  "priority": "high",
  "assigneeId": "uuid",
  "reporterId": "uuid",
  "dueDate": "2024-12-31",
  "projectId": "uuid",
  "progress": 0,
  "tags": ["backend"]
}
```

### Exemplo de retorno

```
{
  "id": "uuid",
  "title": "Implementar feature X",
  "description": "Detalhes",
  "status": "pending",
  "priority": "high",
  "assigneeId": "uuid",
  "reporterId": "uuid",
  "dueDate": "2024-12-31",
  "projectId": "uuid",
  "progress": 0,
  "tags": ["backend"],
  "createdAt": "2024-01-01T00:00:00Z",
  "updatedAt": "2024-01-01T00:00:00Z"
}
```

### Comentarios de tarefas

```
GET    /api/tasks/:id/comments
POST   /api/tasks/:id/comments
PUT    /api/tasks/:id/comments/:commentId
DELETE /api/tasks/:id/comments/:commentId
```

## Riscos

```
GET    /api/risks
GET    /api/risks/:id
GET    /api/risks?projectId=...
GET    /api/risks?companyId=...
POST   /api/risks
PUT    /api/risks/:id
DELETE /api/risks/:id
```

### Exemplo de criacao

```
POST /api/risks
{
  "title": "Risco de atraso",
  "description": "Possivel atraso",
  "level": "high",
  "status": "identified",
  "probability": 70,
  "impact": 80,
  "riskScore": 56,
  "mitigation": "Aumentar equipe",
  "projectId": "uuid",
  "companyId": "uuid"
}
```

### Exemplo de retorno

```
{
  "id": "uuid",
  "title": "Risco de atraso",
  "description": "Possivel atraso",
  "level": "high",
  "status": "identified",
  "probability": 70,
  "impact": 80,
  "riskScore": 56,
  "mitigation": "Aumentar equipe",
  "projectId": "uuid",
  "companyId": "uuid",
  "createdAt": "2024-01-01T00:00:00Z",
  "updatedAt": "2024-01-01T00:00:00Z"
}
```

## Mensagens

```
GET    /api/messages
GET    /api/messages/:id
GET    /api/messages?companyId=...
GET    /api/messages?projectId=...
POST   /api/messages
PUT    /api/messages/:id
DELETE /api/messages/:id
```

### Exemplo de criacao

```
POST /api/messages
{
  "content": "Conteudo da mensagem",
  "senderId": "uuid",
  "type": "text",
  "projectId": "uuid",
  "companyId": "uuid",
  "recipients": ["uuid"]
}
```

### Exemplo de retorno

```
{
  "id": "uuid",
  "content": "Conteudo da mensagem",
  "sender": { "id": "uuid" },
  "type": "text",
  "projectId": "uuid",
  "companyId": "uuid",
  "recipients": ["uuid"],
  "timestamp": "2024-01-01T00:00:00Z"
}
```

## Modulos de treinamento

```
GET    /api/training-modules
GET    /api/training-modules/:id
GET    /api/training-modules?companyId=...
GET    /api/training-modules?projectId=...
POST   /api/training-modules
PUT    /api/training-modules/:id
DELETE /api/training-modules/:id
```

### Exemplo de criacao

```
POST /api/training-modules
{
  "title": "Modulo 1",
  "description": "Descricao",
  "type": "video",
  "content": "url-ou-texto",
  "duration": 60,
  "companyId": "uuid",
  "projectId": "uuid",
  "isRequired": true,
  "order": 1
}
```

### Exemplo de retorno

```
{
  "id": "uuid",
  "title": "Modulo 1",
  "description": "Descricao",
  "type": "video",
  "content": "url-ou-texto",
  "duration": 60,
  "companyId": "uuid",
  "projectId": "uuid",
  "isRequired": true,
  "order": 1,
  "createdAt": "2024-01-01T00:00:00Z",
  "updatedAt": "2024-01-01T00:00:00Z"
}
```

## Progresso de treinamento

```
GET    /api/training-progress
GET    /api/training-progress/:id
GET    /api/training-progress?userId=...
GET    /api/training-progress?moduleId=...
POST   /api/training-progress
PUT    /api/training-progress/:id
DELETE /api/training-progress/:id
```

### Exemplo de criacao

```
POST /api/training-progress
{
  "userId": "uuid",
  "moduleId": "uuid",
  "companyId": "uuid",
  "status": "in_progress",
  "progress": 40
}
```

### Exemplo de retorno

```
{
  "id": "uuid",
  "userId": "uuid",
  "moduleId": "uuid",
  "companyId": "uuid",
  "status": "in_progress",
  "progress": 40,
  "createdAt": "2024-01-01T00:00:00Z",
  "updatedAt": "2024-01-01T00:00:00Z"
}
```

## Feedbacks

```
GET    /api/feedback
GET    /api/feedback/:id
POST   /api/feedback
PUT    /api/feedback/:id
DELETE /api/feedback/:id
```

### Exemplo de criacao

```
POST /api/feedback
{
  "userId": "uuid",
  "companyId": "uuid",
  "projectId": "uuid",
  "type": "bug_report",
  "rating": 4,
  "title": "Falha",
  "description": "Detalhes",
  "category": "Backend",
  "status": "open"
}
```

### Exemplo de retorno

```
{
  "id": "uuid",
  "userId": "uuid",
  "companyId": "uuid",
  "projectId": "uuid",
  "type": "bug_report",
  "rating": 4,
  "title": "Falha",
  "description": "Detalhes",
  "category": "Backend",
  "status": "open",
  "createdAt": "2024-01-01T00:00:00Z",
  "updatedAt": "2024-01-01T00:00:00Z"
}
```

## Notificacoes

```
GET    /api/notifications
GET    /api/notifications/:id
GET    /api/notifications/user/:userId
POST   /api/notifications
PATCH  /api/notifications/:id/read
DELETE /api/notifications/:id
```

### Exemplo de criacao

```
POST /api/notifications
{
  "userId": "uuid",
  "companyId": "uuid",
  "type": "message_received",
  "title": "Nova mensagem",
  "message": "Voce recebeu uma mensagem",
  "isRead": false
}
```

### Exemplo de retorno

```
{
  "id": "uuid",
  "userId": "uuid",
  "companyId": "uuid",
  "type": "message_received",
  "title": "Nova mensagem",
  "message": "Voce recebeu uma mensagem",
  "isRead": false,
  "createdAt": "2024-01-01T00:00:00Z"
}
```

## Integracoes

```
GET    /api/integrations
GET    /api/integrations/:id
GET    /api/integrations?companyId=...
POST   /api/integrations
PUT    /api/integrations/:id
DELETE /api/integrations/:id
```

### Exemplo de criacao

```
POST /api/integrations
{
  "name": "Slack",
  "type": "slack",
  "companyId": "uuid",
  "config": { "webhookUrl": "https://hooks.slack.com/..." },
  "isActive": true
}
```

### Exemplo de retorno

```
{
  "id": "uuid",
  "name": "Slack",
  "type": "slack",
  "companyId": "uuid",
  "config": { "webhookUrl": "https://hooks.slack.com/..." },
  "isActive": true,
  "createdAt": "2024-01-01T00:00:00Z"
}
```

## Visitas

```
GET    /api/visits
GET    /api/visits/:id
POST   /api/visits
PATCH  /api/visits/:id
DELETE /api/visits/:id
```

### Exemplo de criacao

```
POST /api/visits
{
  "title": "Visita 1",
  "description": "Descricao",
  "companyId": "uuid",
  "projectId": "uuid",
  "clientName": "Cliente",
  "clientContact": "11 99999-9999",
  "address": "Rua X, 100",
  "scheduledDate": "2024-01-15T10:00:00Z",
  "duration": 60,
  "priority": "medium",
  "assignedTo": { "id": "uuid" }
}
```

### Exemplo de retorno

```
{
  "id": "uuid",
  "title": "Visita 1",
  "description": "Descricao",
  "companyId": "uuid",
  "projectId": "uuid",
  "clientName": "Cliente",
  "clientContact": "11 99999-9999",
  "address": "Rua X, 100",
  "scheduledDate": "2024-01-15T10:00:00Z",
  "duration": 60,
  "status": "scheduled",
  "priority": "medium",
  "createdAt": "2024-01-01T00:00:00Z",
  "updatedAt": "2024-01-01T00:00:00Z"
}
```
### Anexos de visitas

```
GET    /api/visits/:id/attachments
POST   /api/visits/:id/attachments
DELETE /api/visits/:id/attachments/:attachmentId
GET    /api/visits/:id/attachments/:attachmentId/info
```

### Comentarios de visitas

```
GET    /api/visits/:id/comments
POST   /api/visits/:id/comments
PUT    /api/visits/:id/comments/:commentId
DELETE /api/visits/:id/comments/:commentId
```

### Historico de visitas

```
GET  /api/visits/:id/history
POST /api/visits/:id/history
GET  /api/visits/:id/history/stats
```

### Notificacoes e lembretes de visitas

```
GET  /api/visits/:id/notifications
PUT  /api/visits/:id/notifications
POST /api/visits/:id/send-reminder
```

### Relatorios de visitas

```
GET    /api/reports/templates
POST   /api/reports/generate
POST   /api/reports/preview
POST   /api/reports/schedule
GET    /api/reports/schedule
DELETE /api/reports/schedule/:id
```

## Auditoria

```
GET  /api/audit-logs
GET  /api/audit-logs/company/:companyId
POST /api/audit-logs
```

## Setup e health

```
GET  /api/health
GET  /api/setup/status
POST /api/setup/migrate
```
