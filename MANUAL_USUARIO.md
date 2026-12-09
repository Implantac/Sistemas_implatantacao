# Manual de Utilização do Sistema USE ERP

## Visão Geral

O Sistema USE ERP é uma plataforma completa de gestão empresarial que permite gerenciar empresas, usuários, projetos, tarefas, visitas, treinamentos e muito mais. O sistema é dividido em módulos que podem ser acessados através do menu lateral.

---

## 1. Login e Autenticação

### 1.1 Acessando o Sistema
1. Abra o navegador e accesse: `http://localhost:5175`
2. Na tela de login, insira seu email e senha
3. Clique em "Entrar" para acessar o sistema

### 1.2 Papéis de Usuário
O sistema possui os seguintes papéis:
- **admin_saas**: Administrador do sistema (acesso total_manager**: Gerente)
- **project de projetos
- **consultant**: Consultor
- **trainee**: Estagiário
- **client_director**: Diretor de cliente

---

## 2. Dashboard

O Dashboard é a tela inicial do sistema após o login. Aqui você encontrará:
- Visão geral dos dados mais importantes
- Cards com estatísticas rápidas
- Gráficos de desempenho
- Atividades recentes

### 2.1 Navegando pelo Dashboard
- Use o menu lateral para acessar diferentes módulos
- Use a barra de busca global para encontrar itens rapidamente
- O tema (claro/escuro) pode ser alterado no ícone superior direito

---

## 3. Empresas (Companies)

### 3.1 Listar Empresas
Acesse: **Menu > Empresas**
- Visualize todas as empresas cadastradas
- Veja informações como: nome, CNPJ, email, telefone, status
- Use filtros para buscar empresas específicas

### 3.2 Cadastrar Nova Empresa
1. Na tela de Empresas, clique no botão **"+ Nova Empresa"**
2. Preencha os campos:
   - **Razão Social**: Nome oficial da empresa
   - **Nome Fantasia**: Nome de divulgação
   - **CNPJ**: Cadastro Nacional da Pessoa Jurídica
   - **Email**: Email de contato
   - **Telefone**: Telefone de contato
   - **Endereço**: Rua, número, complemento, bairro, cidade, UF, CEP
3. Clique em **"Salvar"**

### 3.3 Editar Empresa
1. Clique na empresa desejada na lista
2. Clique no botão **"Editar"**
3. Modifique os campos necessários
4. Clique em **"Salvar"**

### 3.4 Excluir Empresa
1. Clique na empresa desejada
2. Clique no botão **"Excluir"**
3. Confirme a ação na mensagem de alerta

---

## 4. Usuários (Users)

### 4.1 Gerenciar Usuários
Acesse: **Menu > Usuários**
- Liste todos os usuários do sistema
- Veja informações: nome, email, role, empresa associada, status

### 4.2 Criar Novo Usuário
1. Clique em **"+ Novo Usuário"**
2. Preencha os campos:
   - **Nome**: Nome completo do usuário
   - **Email**: Email único de acesso
   - **Senha**: Senha de acesso
   - **Confirmar Senha**: Repetição da senha
   - **Role**: Tipo de acesso do usuário
   - **Empresa**: Empresa associada
3. Clique em **"Criar Usuário"**

### 4.3 Editar Usuário
1. Clique no usuário desejado
2. Modifique as informações
3. Salve as alterações

---

## 5. Projetos (Projects)

### 5.1 Lista de Projetos
Acesse: **Menu > Projetos**
- Visualize todos os projetos
- Veja status, progresso, empresa responsável, gerente

### 5.2 Criar Projeto
1. Clique em **"+ Novo Projeto"**
2. Preencha:
   - **Nome**: Título do projeto
   - **Descrição**: Detalhes do projeto
   - **Empresa**: Cliente/empresa responsável
   - **Gerente**: Responsável pelo projeto
   - **Data de Início**: Quando inicia
   - **Data de Término Prevista**: Prazo
   - **Status**: Situação atual
3. Clique em **"Criar Projeto"**

### 5.3 Equipe do Projeto
- Adicione membros à equipe do projeto
- Defina permissões individuais para cada membro

---

## 6. Tarefas (Tasks)

### 6.1 Gerenciamento de Tarefas
Acesse: **Menu > Tarefas**
- Visualize todas as tarefas
- Filtre por: status, prioridade, projeto, assignee

### 6.2 Status de Tarefas
- **Pendente (todo)**: Tarefa criada, aguardando início
- **Em Andamento (in_progress)**: Tarefa em execução
- **Bloqueada (blocked)**: Tarefa impedida por algum motivo
- **Concluída (completed)**: Tarefa finalizada

### 6.3 Prioridades
- **Baixa**: Tarefa de baixa urgência
- **Média**: Tarefa com prioridade normal
- **Alta**: Tarefa importante
- **Crítica**: Tarefa urgente

### 6.4 Criar Tarefa
1. Clique em **"+ Nova Tarefa"**
2. Preencha:
   - **Título**: Nome da tarefa
   - **Descrição**: Detalhes
   - **Projeto**: Projeto associado
   - **Assignee**: Responsável pela execução
   - **Reporter**: Quem está reportando/criando
   - **Data de Vencimento**: Prazo
   - **Prioridade**: Nível de urgência
   - **Estimativa (horas)**: Tempo estimado
3. Marque opções adicionais se necessário
4. Clique em **"Criar Tarefa"**

---

## 7. Visitas (Visits)

### 7.1 Gestão de Visitas
Acesse: **Menu > Visitas**
- Organize visitas técnicas a clientes
- Acompanhe status e histórico

### 7.2 Status de Visitas
- **Agendada**: Visita programada
- **Em Andamento**: Visita em execução
- **Concluída**: Visita finalizada
- **Cancelada**: Visita cancelada

### 7.3 Criar Visita
1. Clique em **"+ Nova Visita"**
2. Preencha:
   - **Título**: Identificação da visita
   - **Empresa**: Cliente a ser visitado
   - **Data/Hora**: Quando ocorrerá
   - **Duração**: Tempo estimado (minutos)
   - **Endereço**: Local da visita
   - **Responsável**: Quem realizará
   - **Prioridade**: Nível de urgência
   - **Descrição**: Objetivos da visita
3. Adicione itens ao checklist se necessário
4. Clique em **"Agendar Visita"**

### 7.4 Relatórios de Visita
- Gere relatórios em PDF das visitas
- Programe relatórios automáticos (diário, semanal, mensal)
- Envie por email automaticamente

---

## 8. Treinamentos (Training)

### 8.1 Módulos de Treinamento
Acesse: **Menu > Treinamentos**
- Gerencie materiais de capacitação
- Acompanhe progresso dos usuários

### 8.2 Tipos de Treinamento
- **Vídeo**: Treinamento em formato de vídeo
- **Interativo**: Treinamento interativo
- **Documento**: Material escrito

### 8.3 Criar Módulo de Treinamento
1. Clique em **"+ Novo Módulo"**
2. Preencha:
   - **Título**: Nome do treinamento
   - **Descrição**: Conteúdo
   - **Tipo**: Vídeo, Interativo ou Documento
   - **Duração**: Tempo estimado (minutos)
   - **Empresa**: Para qual empresa
   - **Projeto**: Associado ao projeto
   - **Obrigatório**: Se é obrigatório
3. Configure opções de automação:
   - **Criar tarefa automaticamente**: Cria tarefa ao salvar
   - **Criar evento na agenda**: Adiciona ao calendário
   - **Criar visita**: Agenda visita automaticamente
4. Clique em **"Criar Módulo"**

---

## 9. Riscos (Risks)

### 9.1 Gestão de Riscos
Acesse: **Menu > Riscos**
- Identifique e acompanhe riscos de projetos
- Calcule scores de risco

### 9.2 Cálculo de Risco
O sistema calcula automaticamente: `Risk Score = (Probabilidade × Impacto) / 100`

### 9.3 Criar Risco
1. Clique em **"+ Novo Risco"**
2. Preencha:
   - **Título**: Identificação do risco
   - **Descrição**: Detalhes
   - **Projeto**: Projeto associado
   - **Probabilidade**: 1-5 (1=muito baixa, 5=muitta alta)
   - **Impacto**: 1-5 (1=mínimo, 5=catastrófico)
   - **Categoria**: Tipo de risco
   - **Mitigação**: Plano de ação
   - **Responsável**: Quem gerencia
3. Clique em **"Criar Risco"**

---

## 10. Mensagens (Messages)

### 10.1 Comunicação
Acesse: **Menu > Mensagens**
- Comunique-se com a equipe
- See mensagens por projeto ou global

---

## 11. Feedback

### 11.1 Coletar Feedback
Acesse: **Menu > Feedback**
- Receba avaliações de clientes
- Acompanhe satisfação

---

## 12. Notificações

### 12.1 Centro de Notificações
- Receba alertas sobre atividades importantes
- Marque como lido
-.Delete notificações

---

## 13. Relatórios (Reports)

### 13.1 Relatórios Gerenciais
Acesse: **Menu > Relatórios**
- Gere relatórios de diversas áreas
- Exporte em diferentes formatos

---

## 14. Configurações

### 14.1 Configurações do Sistema
Acesse: **Menu > Configurações**
- Gerencie preferências
- Configure integrações

---

## 15. Configuração do Ambiente

### 15.1 Iniciar o Sistema

Para executar o sistema localmente:

```bash
# Terminal 1 - Iniciar o backend
npm run dev:backend

# Terminal 2 - Iniciar o frontend
npm run dev

# Ou use o comando completo
npm run dev:full
```

### 15.2 URLs de Acesso
- **Frontend**: http://localhost:5175
- **Backend (API)**: http://localhost:3003
- **Health Check**: http://localhost:3003/api/health

### 15.3 Pré-requisitos
- Node.js 18+
- PostgreSQL configurado
- Variáveis de ambiente no arquivo `.env`

---

## 16. Dicas e Atalhos

### 16.1 Atalhos de Teclado
- Use `Ctrl + K` para busca global
- Navegue pelo menu com tab

### 16.2 Boas Práticas
1. **Mantenha dados atualizados**: Atualize status de tarefas e visitas regularmente
2. **Use prioridades corretamente**: Marque tarefas críticas com prioridade alta
3. **Documente tudo**: Adicione descrições detalhadas em projetos e tarefas
4. **Acompanhe riscos**: Revise riscos periodicamente

---

## 17. Solução de Problemas

### 17.1 Erros Comuns

| Erro | Solução |
|------|---------|
| "Connection Refused" | Verifique se o backend está rodando |
| "400 Bad Request" | Verifique os dados enviados no formulário |
| "Unauthorized" | Faça login novamente |
| "Email já cadastrado" | Use outro email ou recupere a senha |

### 17.2 Logs
- Os logs do servidor aparecem no terminal
- Verifique erros no console do navegador (F12)

---

## Suporte

Para dúvidas ou problemas, entre em contato com o suporte através do sistema de tickets ou email.

---

*Manual atualizado em 2024*
*Sistema USE ERP - Gestão Empresarial Completa*

