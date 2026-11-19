# 🧪 Guia de Testes em Ambiente de Staging

## Objetivo
Validar todas as funcionalidades do Sistema de Visitas antes do deploy para produção.

---

## 📋 Plano de Testes

### **1. Configuração do Ambiente de Staging**
```bash
# 1. Criar ambiente idêntico à produção
# 2. Configurar banco de dados de staging
# 3. Executar migrações
npm run pg:migrate

# 4. Popular com dados de teste
npm run seed

# 5. Configurar .env com chaves de staging
cp .env.example .env.staging
# Editar com chaves de staging (não usar produção ainda)
```

### **2. Testes de Funcionalidades Básicas**

#### **Teste 2.1: CRUD de Visitas**
```bash
# ✅ Criar visita
POST /api/visits
{
  "title": "Visita de Teste",
  "clientName": "Cliente Teste",
  "clientContact": "11999999999",
  "address": "Av. Paulista, 1000, São Paulo, SP",
  "scheduledDate": "2024-02-15T10:00:00Z",
  "duration": 60,
  "priority": "high",
  "description": "Visita para demonstração do sistema"
}

# ✅ Listar visitas
GET /api/visits

# ✅ Atualizar visita
PUT /api/visits/{id}
{
  "status": "confirmed",
  "notes": "Cliente confirmou presença"
}

# ✅ Deletar visita
DELETE /api/visits/{id}
```

#### **Teste 2.2: Sistema de Anexos**
```bash
# ✅ Upload de arquivo
POST /api/visits/{id}/attachments
Content-Type: multipart/form-data
file: [arquivo de teste]

# ✅ Listar anexos
GET /api/visits/{id}/attachments

# ✅ Download de arquivo
GET /api/uploads/{filename}

# ✅ Deletar anexo
DELETE /api/visits/{id}/attachments/{attachmentId}
```

#### **Teste 2.3: Geocoding e Localização**
```bash
# ✅ Geocoding de endereço
# Testar no frontend: inserir endereço e verificar se coordenadas são preenchidas

# ✅ Reverse geocoding
# Testar no mapa: clicar em local e verificar se endereço é preenchido

# ✅ Cálculo de distância
# Verificar se distâncias são calculadas entre visitas
```

### **3. Testes de Comentários e Histórico**

#### **Teste 3.1: Sistema de Comentários**
```bash
# ✅ Adicionar comentário
POST /api/visits/{id}/comments
{
  "content": "Cliente solicitou mudança de horário",
  "mentions": ["user123"]
}

# ✅ Listar comentários
GET /api/visits/{id}/comments

# ✅ Responder comentário
POST /api/visits/{id}/comments
{
  "content": "Horário alterado para 14:00",
  "parentId": "{commentId}"
}
```

#### **Teste 3.2: Histórico de Mudanças**
```bash
# ✅ Verificar histórico
GET /api/visits/{id}/history

# ✅ Testar rastreamento de mudanças
# - Alterar status da visita
# - Modificar campos
# - Verificar se mudanças são registradas
```

### **4. Testes de Notificações**

#### **Teste 4.1: Configuração de Notificações**
```bash
# ✅ Configurar notificações por visita
PUT /api/visits/{id}/notifications
{
  "enabled": true,
  "reminderTimes": [1440, 60], // 24h e 1h antes
  "notifyAssignee": true,
  "notifyCreator": true,
  "notifyOnComment": true
}
```

#### **Teste 4.2: Disparo de Notificações**
```bash
# ✅ Criar visita com notificação
# ✅ Aguardar horário do lembrete
# ✅ Verificar se email foi enviado
# ✅ Testar notificações de comentários
```

### **5. Testes de Relatórios**

#### **Teste 5.1: Geração de Relatórios**
```bash
# ✅ Relatório PDF
POST /api/visits/reports/generate
{
  "format": "pdf",
  "dateRange": {"start": "2024-01-01", "end": "2024-12-31"},
  "filters": {"status": ["completed"]},
  "includeFields": {
    "basicInfo": true,
    "checklist": true,
    "attachments": true,
    "comments": true,
    "history": true,
    "location": true
  }
}

# ✅ Relatório Excel
POST /api/visits/reports/generate
{
  "format": "excel",
  "dateRange": {"start": "2024-01-01", "end": "2024-12-31"}
}

# ✅ Relatório CSV
POST /api/visits/reports/generate
{
  "format": "csv",
  "dateRange": {"start": "2024-01-01", "end": "2024-12-31"}
}
```

#### **Teste 5.2: Preview de Relatórios**
```bash
# ✅ Preview de dados
POST /api/visits/reports/preview
{
  "dateRange": {"start": "2024-01-01", "end": "2024-12-31"},
  "filters": {}
}
```

### **6. Testes de Interface**

#### **Teste 6.1: Kanban Board**
```bash
# ✅ Criar visita via modal
# ✅ Arrastar visita entre colunas
# ✅ Filtrar visitas
# ✅ Pesquisar visitas
# ✅ Visualizar detalhes da visita
```

#### **Teste 6.2: Calendário**
```bash
# ✅ Alternar para visualização calendário
# ✅ Visualizar visitas no calendário
# ✅ Clicar em evento para ver detalhes
# ✅ Navegar entre meses/semanadas/dias
```

#### **Teste 6.3: Modal de Visitas**
```bash
# ✅ Preencher todos os campos
# ✅ Adicionar checklist
# ✅ Anexar arquivos
# ✅ Definir localização
# ✅ Salvar visita
```

### **7. Testes de Performance**

#### **Teste 7.1: Carregamento de Dados**
```bash
# ✅ Tempo de carregamento da página inicial < 3s
# ✅ Tempo de carregamento do Kanban < 2s
# ✅ Tempo de carregamento do calendário < 3s
# ✅ Tempo de abertura do modal < 1s
```

#### **Teste 7.2: Operações CRUD**
```bash
# ✅ Criar visita < 1s
# ✅ Atualizar visita < 500ms
# ✅ Deletar visita < 500ms
# ✅ Upload de arquivo < 5s (depende do tamanho)
```

#### **Teste 7.3: Relatórios**
```bash
# ✅ Geração de relatório pequeno < 3s
# ✅ Geração de relatório médio < 10s
# ✅ Geração de relatório grande < 30s
```

### **8. Testes de Segurança**

#### **Teste 8.1: Autenticação**
```bash
# ✅ Login obrigatório para acessar sistema
# ✅ Tokens JWT válidos
# ✅ Logout limpa sessão
```

#### **Teste 8.2: Autorização**
```bash
# ✅ Usuários só veem visitas da própria empresa
# ✅ Permissões por role funcionam
# ✅ Validação de ownership
```

#### **Teste 8.3: Upload Seguro**
```bash
# ✅ Validação de tipos de arquivo
# ✅ Limitação de tamanho
# ✅ Sanitização de nomes
# ✅ Proteção contra path traversal
```

### **9. Testes de Responsividade**

#### **Teste 9.1: Dispositivos Móveis**
```bash
# ✅ Layout se adapta a telas pequenas
# ✅ Modal funciona em mobile
# ✅ Calendário é usável em touch
# ✅ Upload funciona em mobile
```

#### **Teste 9.2: Navegadores**
```bash
# ✅ Chrome/Chromium ✅
# ✅ Firefox ✅
# ✅ Safari ✅
# ✅ Edge ✅
```

---

## ✅ Checklist de Validação

### **Funcionalidades Críticas**
- [ ] CRUD completo de visitas
- [ ] Sistema de anexos funcionando
- [ ] Geocoding e mapas operacionais
- [ ] Comentários e histórico
- [ ] Notificações por email
- [ ] Relatórios gerados corretamente
- [ ] Calendário interativo
- [ ] Interface responsiva

### **Performance**
- [ ] Tempos de resposta adequados
- [ ] Carregamento sem erros
- [ ] Memória e CPU estáveis
- [ ] Banco de dados performático

### **Segurança**
- [ ] Autenticação obrigatória
- [ ] Dados isolados por empresa
- [ ] Upload seguro
- [ ] HTTPS configurado

### **Qualidade**
- [ ] Sem erros no console
- [ ] Interface consistente
- [ ] Funcionalidades intuitivas
- [ ] Documentação atualizada

---

## 🚨 Cenários de Falha a Testar

### **1. Conexão com Google Maps**
```bash
# Simular falha da API
# Verificar comportamento graceful
# Mensagens de erro adequadas
```

### **2. Upload de Arquivos**
```bash
# Arquivo muito grande
# Tipo não permitido
# Conexão interrompida
# Disco cheio
```

### **3. Banco de Dados**
```bash
# Conexão perdida
# Timeout de query
# Dados corrompidos
# Rollback de transações
```

### **4. Email**
```bash
# SMTP indisponível
# Credenciais inválidas
# Rate limiting
# Bounce handling
```

---

## 📊 Relatório de Testes

### **Template de Relatório**
```markdown
# Relatório de Testes - Ambiente Staging

## Resumo Executivo
- **Data:** YYYY-MM-DD
- **Versão:** v1.0.0
- **Testador:** [Nome]

## Resultados Gerais
- ✅ **Passaram:** X testes
- ❌ **Falharam:** Y testes
- ⏭️ **Bloqueados:** Z testes

## Funcionalidades Testadas
- ✅ CRUD Visitas: PASSOU
- ✅ Anexos: PASSOU
- ✅ Localização: PASSOU
- ✅ Comentários: PASSOU
- ✅ Notificações: PASSOU
- ✅ Relatórios: PASSOU
- ✅ Calendário: PASSOU

## Problemas Encontrados
1. **Severidade Alta:** [Descrição]
2. **Severidade Média:** [Descrição]
3. **Severidade Baixa:** [Descrição]

## Recomendações
- [ ] Corrigir bugs críticos antes do deploy
- [ ] Otimizar performance de [funcionalidade]
- [ ] Melhorar UX em [área]

## Aprovação para Produção
- [ ] Sim - Sistema pronto para produção
- [ ] Não - Correções necessárias
```

---

## 🎯 Próximos Passos

Após completar todos os testes em staging:

1. **Corrigir bugs encontrados**
2. **Re-testar correções**
3. **Fazer deploy gradual em produção**
4. **Monitorar sistema em produção**
5. **Coletar feedback dos usuários**

**Ambiente de staging validado e pronto para produção!** 🚀
