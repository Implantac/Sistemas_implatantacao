# Guia de Deploy

Este guia explica como fazer o deploy da aplicação em diferentes plataformas.

## 📋 Pré-requisitos

Antes de fazer o deploy, certifique-se de:

1. ✅ Ter configurado o Supabase corretamente
2. ✅ Ter executado todas as migrações do banco
3. ✅ Ter testado a aplicação localmente
4. ✅ Ter as variáveis de ambiente prontas

## 🚀 Deploy no Vercel (Recomendado)

### Passo 1: Preparação

1. Faça commit de todas as alterações:
```bash
git add .
git commit -m "Preparar para deploy"
git push origin main
```

### Passo 2: Conectar ao Vercel

1. Acesse [vercel.com](https://vercel.com)
2. Clique em "Import Project"
3. Selecione seu repositório do GitHub
4. Escolha a branch `main`

### Passo 3: Configurar Variáveis de Ambiente

No painel do Vercel, vá em **Settings > Environment Variables** e adicione:

```env
VITE_SUPABASE_URL=https://seu-projeto.supabase.co
VITE_SUPABASE_ANON_KEY=sua-chave-anon-aqui
```

### Passo 4: Deploy

1. Clique em "Deploy"
2. Aguarde o build (leva ~2-3 minutos)
3. Acesse a URL fornecida pelo Vercel

### Configuração de Domínio Personalizado

1. Vá em **Settings > Domains**
2. Adicione seu domínio
3. Configure os DNS conforme instruções
4. Aguarde propagação (até 24h)

## 📦 Deploy no Netlify

### Via Interface Web

1. Acesse [netlify.com](https://netlify.com)
2. Clique em "Add new site"
3. Escolha "Import an existing project"
4. Conecte seu repositório
5. Configure:
   - **Build command**: `npm run build`
   - **Publish directory**: `dist`
6. Adicione variáveis de ambiente
7. Clique em "Deploy"

### Via Netlify CLI

```bash
# Instalar CLI
npm install -g netlify-cli

# Login
netlify login

# Inicializar
netlify init

# Deploy
netlify deploy --prod
```

### Configurar Redirects

Crie `public/_redirects`:
```
/*    /index.html   200
```

## 🐳 Deploy com Docker

### Dockerfile

Crie um `Dockerfile`:

```dockerfile
FROM node:18-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

FROM nginx:alpine

COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
```

### nginx.conf

```nginx
server {
    listen 80;
    server_name localhost;
    root /usr/share/nginx/html;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location /assets {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
}
```

### Build e Run

```bash
# Build
docker build -t erp-system .

# Run
docker run -p 3000:80 \
  -e VITE_SUPABASE_URL=https://seu-projeto.supabase.co \
  -e VITE_SUPABASE_ANON_KEY=sua-chave \
  erp-system
```

### Docker Compose

Crie `docker-compose.yml`:

```yaml
version: '3.8'

services:
  app:
    build: .
    ports:
      - "3000:80"
    environment:
      - VITE_SUPABASE_URL=${VITE_SUPABASE_URL}
      - VITE_SUPABASE_ANON_KEY=${VITE_SUPABASE_ANON_KEY}
    restart: unless-stopped
```

Run:
```bash
docker-compose up -d
```

## ☁️ Deploy em Cloud Providers

### AWS S3 + CloudFront

1. Build a aplicação:
```bash
npm run build
```

2. Criar bucket S3:
```bash
aws s3 mb s3://erp-system
aws s3 sync dist/ s3://erp-system --delete
```

3. Configurar website:
```bash
aws s3 website s3://erp-system --index-document index.html --error-document index.html
```

4. Configurar CloudFront para distribuição

### Google Cloud Storage

```bash
# Build
npm run build

# Upload
gsutil -m rsync -r dist gs://erp-system

# Configurar
gsutil web set -m index.html -e index.html gs://erp-system
```

### Azure Static Web Apps

1. Instalar CLI:
```bash
npm install -g @azure/static-web-apps-cli
```

2. Deploy:
```bash
swa deploy dist --env production
```

## 🔧 Otimizações Pós-Deploy

### 1. Configurar CDN

Usar CloudFlare ou similar para:
- Cache de assets estáticos
- Compressão Gzip/Brotli
- HTTP/2
- SSL/TLS

### 2. Monitoramento

Configurar:
- Google Analytics
- Sentry para error tracking
- New Relic ou DataDog para performance

### 3. SEO

- Adicionar sitemap.xml
- Configurar robots.txt
- Verificar meta tags
- Adicionar schema.org markup

## 📊 Checklist Pré-Deploy

- [ ] Todas as variáveis de ambiente estão configuradas
- [ ] Migrações do banco foram executadas
- [ ] Build local funciona sem erros
- [ ] Testes passando
- [ ] Lint sem erros
- [ ] Performance testada
- [ ] SSL configurado
- [ ] Backup do banco de dados
- [ ] Monitoramento configurado
- [ ] Documentação atualizada

## 🔄 CI/CD

### GitHub Actions

Crie `.github/workflows/deploy.yml`:

```yaml
name: Deploy

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest

    steps:
      - uses: actions/checkout@v2

      - name: Setup Node
        uses: actions/setup-node@v2
        with:
          node-version: '18'

      - name: Install dependencies
        run: npm ci

      - name: Build
        run: npm run build
        env:
          VITE_SUPABASE_URL: ${{ secrets.VITE_SUPABASE_URL }}
          VITE_SUPABASE_ANON_KEY: ${{ secrets.VITE_SUPABASE_ANON_KEY }}

      - name: Deploy to Vercel
        uses: amondnet/vercel-action@v20
        with:
          vercel-token: ${{ secrets.VERCEL_TOKEN }}
          vercel-org-id: ${{ secrets.ORG_ID }}
          vercel-project-id: ${{ secrets.PROJECT_ID }}
```

## 🆘 Troubleshooting

### Build falha

```bash
# Limpar cache
rm -rf node_modules package-lock.json
npm install
npm run build
```

### Variáveis de ambiente não funcionam

- Verificar se o prefixo `VITE_` está presente
- Rebuild após alterar variáveis
- Verificar se as variáveis estão no ambiente correto

### Assets não carregam

- Verificar paths relativos
- Configurar `base` no vite.config.ts se não estiver na raiz
- Verificar CORS se assets vêm de CDN

### 404 em rotas

- Configurar redirects para SPA
- Verificar configuração do servidor web

## 📝 Logs e Debug

### Vercel
```bash
vercel logs <deployment-url>
```

### Netlify
```bash
netlify logs
```

### Docker
```bash
docker logs <container-id>
```

## 🔐 Segurança

### Headers de Segurança

Configure em `vercel.json` ou no servidor:

```json
{
  "headers": [
    {
      "source": "/(.*)",
      "headers": [
        {
          "key": "X-Content-Type-Options",
          "value": "nosniff"
        },
        {
          "key": "X-Frame-Options",
          "value": "DENY"
        },
        {
          "key": "X-XSS-Protection",
          "value": "1; mode=block"
        },
        {
          "key": "Referrer-Policy",
          "value": "strict-origin-when-cross-origin"
        }
      ]
    }
  ]
}
```

## 📈 Performance

### Lighthouse Score Target

- Performance: > 90
- Accessibility: > 95
- Best Practices: > 90
- SEO: > 90

### Otimizações

1. **Images**: Use WebP, lazy loading
2. **Fonts**: Preload, subset
3. **JS**: Code splitting, tree shaking
4. **CSS**: Purge unused, minify
5. **Cache**: Configure cache headers

---

Para mais informações, consulte:
- [Vercel Docs](https://vercel.com/docs)
- [Netlify Docs](https://docs.netlify.com)
- [Supabase Docs](https://supabase.com/docs)
