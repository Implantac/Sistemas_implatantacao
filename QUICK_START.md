# Guia Rapido

Este projeto agora tem um fluxo local recomendado com PostgreSQL dedicado em Docker, isolado dos outros bancos da maquina.

## 1. Instale dependencias

```bash
npm install
```

## 2. Suba o banco local do projeto

```bash
npm run db:up
```

Servicos locais padrao:

```env
DB_HOST=localhost
DB_PORT=5440
DB_NAME=implantacao
DB_USER=implantacao
DB_PASSWORD=gere-uma-senha-forte-local
FRONTEND_URL=http://localhost:5175
SMTP_HOST=127.0.0.1
SMTP_PORT=1025
SMTP_SECURE=false
FROM_EMAIL=noreply@localhost
```

## 3. Configure o `.env`

Use os mesmos valores acima ou copie de `.env.example`.

## 4. Execute o bootstrap do banco

```bash
npm run db:bootstrap
```

Esse passo:

- cria o schema base
- aplica a estrutura multi-tenant essencial
- garante o admin local padrao

## 5. Inicie o sistema

```bash
npm run dev:full
```

URLs:

- Frontend: `http://localhost:5175`
- Backend: `http://localhost:3001`
- Health: `http://localhost:3001/api/health`
- Mailpit: `http://localhost:8025`

## Login admin local

```text
Email: etcsuporte889@gmail.com
Senha: valor de `BOOTSTRAP_ADMIN_PASSWORD` ou a senha temporaria exibida pelo bootstrap
```

## Comandos uteis

```bash
npm run db:logs
npm run mail:logs
npm run db:down
npm run db:down:volumes
npm run seed
npm run test:run
```

## Observacao

`npm run db:bootstrap` e idempotente. Se o container ja existir, ele atualiza o schema local sem destruir os dados.
