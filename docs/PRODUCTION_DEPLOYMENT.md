# 🚀 Guia de Deploy para Produção - Sistema de Visitas

## Pré-requisitos para Produção

### 1. **Google Maps API Key**
```bash
# Obter chave da API do Google Maps:
# 1. Acesse: https://console.cloud.google.com/
# 2. Crie um novo projeto ou selecione existente
# 3. Ative as seguintes APIs:
#    - Maps JavaScript API
#    - Geocoding API
#    - Directions API
#    - Places API
# 4. Crie uma chave de API
# 5. Restrinja a chave para seu domínio
```

### 2. **Configuração do Banco de Dados**
```bash
# Para PostgreSQL (recomendado):
# 1. Criar banco de dados PostgreSQL
# 2. Configurar usuário com permissões adequadas
# 3. Executar migrações na ordem correta
```

### 3. **Servidor de Email (SMTP)**
```bash
# Configurar servidor SMTP para notificações:
# - Gmail: smtp.gmail.com:587
# - Outlook: smtp-mail.outlook.com:587
# - SendGrid, Mailgun, etc. (recomendado para produção)
```

---

## 📋 Checklist de Deploy

### ✅ **Passo 1: Configuração do Ambiente**
```bash
# 1. Clonar o repositório em produção
git clone <repository-url> production
cd production

# 2. Instalar dependências
npm install

# 3. Configurar variáveis de ambiente
cp .env.example .env
# Editar .env com valores de produção
```

### ✅ **Passo 2: Banco de Dados**
```bash
# 1. Configurar conexão do banco no .env
DATABASE_URL=postgresql://user:password@host:port/database

# 2. Executar migrações em ordem
npm run pg:migrate

# 3. Popular dados iniciais (se necessário)
npm run seed
```

### ✅ **Passo 3: Build da Aplicação**
```bash
# 1. Build do frontend
npm run build

# 2. Verificar se o build foi gerado corretamente
ls -la dist/
```

### ✅ **Passo 4: Servidor Web**
```bash
# Configurar servidor web (Nginx/Apache) para servir:
# - /dist (frontend)
# - /api/* (backend via proxy para servidor Node.js)

# Exemplo Nginx:
server {
    listen 80;
    server_name yourdomain.com;

    # Frontend
    location / {
        root /path/to/project/dist;
        try_files $uri $uri/ /index.html;
    }

    # Backend API
    location /api {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

### ✅ **Passo 5: Iniciar Serviços**
```bash
# 1. Iniciar servidor backend
npm run dev:backend

# 2. Ou usar PM2 para produção
npm install -g pm2
pm2 start src/server.ts --name "visits-system"
pm2 startup
pm2 save
```

---

## 🔧 Configurações Específicas

### **Google Maps API Key**
```env
VITE_GOOGLE_MAPS_API_KEY=your_production_api_key_here
```

### **Banco de Dados PostgreSQL**
```env
DATABASE_URL=postgresql://username:password@hostname:5432/database_name
```

### **Email SMTP**
```env
SMTP_HOST=smtp.yourprovider.com
SMTP_PORT=587
SMTP_USER=your-email@domain.com
SMTP_PASS=your-smtp-password
FROM_EMAIL=noreply@yourdomain.com
```

### **Upload de Arquivos**
```env
MAX_FILE_SIZE=10485760  # 10MB
ALLOWED_FILE_TYPES=image/jpeg,image/png,image/gif,application/pdf,text/plain
```

---

## 🧪 Testes em Produção

### **Teste 1: Funcionalidades Básicas**
```bash
# 1. Criar uma visita
curl -X POST http://yourdomain.com/api/visits \
  -H "Content-Type: application/json" \
  -d '{"title":"Visita Teste","clientName":"Cliente Teste","address":"Endereço Teste"}'

# 2. Listar visitas
curl http://yourdomain.com/api/visits

# 3. Testar geocoding
curl "http://yourdomain.com/api/geocode?address=São%20Paulo%20SP"
```

### **Teste 2: Upload de Arquivos**
```bash
# Testar upload de arquivo
curl -X POST http://yourdomain.com/api/visits/1/attachments \
  -F "file=@test-image.jpg"
```

### **Teste 3: Relatórios**
```bash
# Gerar relatório PDF
curl -X POST http://yourdomain.com/api/visits/reports/generate \
  -H "Content-Type: application/json" \
  -d '{"format":"pdf","dateRange":{"start":"2024-01-01","end":"2024-12-31"}}' \
  --output report.pdf
```

---

## 📊 Monitoramento

### **Logs do Sistema**
```bash
# Ver logs do PM2
pm2 logs visits-system

# Monitorar recursos
pm2 monit
```

### **Métricas Importantes**
- ✅ Tempo de resposta das APIs (< 500ms)
- ✅ Taxa de sucesso de geocoding (> 95%)
- ✅ Upload de arquivos funcionando
- ✅ Notificações por email sendo enviadas
- ✅ Relatórios sendo gerados corretamente

---

## 🚨 Troubleshooting

### **Problema: Google Maps não carrega**
```
Solução: Verificar se a API key está correta e as APIs estão ativadas
```

### **Problema: Upload de arquivos falha**
```
Solução: Verificar permissões da pasta public/uploads/
chmod 755 public/uploads/
```

### **Problema: Emails não são enviados**
```
Solução: Verificar configurações SMTP e firewall
```

### **Problema: Banco de dados lento**
```
Solução: Verificar índices e otimizar queries
```

---

## 🔄 Atualizações e Manutenção

### **Deploy de Atualizações**
```bash
# 1. Fazer backup do banco
pg_dump database_name > backup.sql

# 2. Atualizar código
git pull origin main

# 3. Instalar dependências
npm install

# 4. Executar migrações
npm run pg:migrate

# 5. Build e restart
npm run build
pm2 restart visits-system
```

### **Monitoramento Contínuo**
- Configurar alertas para erros
- Monitorar uso de recursos
- Fazer backups regulares
- Atualizar dependências periodicamente

---

## 📞 Suporte

Para problemas em produção:
1. Verificar logs do sistema
2. Testar APIs individualmente
3. Verificar conectividade com serviços externos
4. Consultar documentação de troubleshooting

**Sistema pronto para produção!** 🎉
