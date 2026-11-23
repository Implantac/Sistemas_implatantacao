# Relatório de situação e estimativa de conclusão

## 1. Resumo executivo

O projeto possui uma base funcional de ERP para implantação, suporte e desenvolvimento, com interface React, API Express e PostgreSQL local. Há fluxos implementados e testes automatizados importantes, especialmente para projetos, fases, tarefas, documentos, portal do cliente e segurança por organização. Também existe uma prévia navegável no workspace.

**O projeto ainda não está concluído nem homologado para produção.** Algumas funcionalidades foram deliberadamente bloqueadas ou limitadas depois de uma revisão de segurança e confiabilidade. Outras existem como telas ou APIs, mas não foram testadas de ponta a ponta ou ainda usam dados e regras que precisam de validação. Ter uma tela ou um endpoint não é prova de que o processo inteiro funciona.

### Estimativa inicial de esforço restante

| Cenário | Esforço técnico direto | Com reserva para incertezas | O que considera |
|---|---:|---:|---|
| **Implantação essencial pronta para piloto controlado** | 776–1.240 h | **aprox. 930–1.610 h** | Jornada essencial de implantação, segurança, agenda, horas, documentos, visitas, treinamento, suporte básico e preparação operacional. |
| **Escopo ampliado de software house** | 1.192–1.980 h | **aprox. 1.430–2.570 h** | Inclui o cenário essencial mais relatórios/BI, desenvolvimento e releases, treinamento avançado, pós-venda/financeiro, integrações e melhorias ampliadas. |

São **horas-pessoa restantes**, não horas de calendário, nem prazo contratado. A reserva aplica 20% ao limite inferior e 30% ao superior, com arredondamento. Trata-se de estimativa preliminar, de **baixa confiança**, baseada no código e nas validações realizadas, não em requisitos fechados ou orçamento detalhado. Não inclui custo de fornecedores, licenças, infraestrutura ou honorários jurídicos. A seção 6 apresenta a decomposição e evita contagem dupla entre os cenários.

Para orientar o planejamento, com **uma pessoa técnica dedicada por 30 horas produtivas por semana**, o cenário essencial equivaleria a aproximadamente **31–54 semanas**. Uma equipe de duas pessoas com 50–60 horas produtivas combinadas por semana teria uma referência matemática de aproximadamente **16–32 semanas**, antes de dependências externas, coordenação, férias e esperas por homologação. Paralelismo não reduz necessariamente o prazo de forma proporcional.

## 2. O que existe hoje

Legenda: **Implementado e testado em amostra** indica evidência localizada; **parcial** indica que existe base, mas faltam regras, integração ou testes; **contido** indica que foi deliberadamente restringido por segurança ou confiabilidade. Nenhuma dessas categorias significa homologação geral.

| Área | Estado | Implementado ou observado | Limitações principais |
|---|---|---|---|
| Arquitetura e prévia | Parcial | Frontend React/TypeScript/Vite, API Express/TypeScript, PostgreSQL local, proxy de API e prévia navegável. | Ambiente local de desenvolvimento; não é infraestrutura de produção. Processos e dependências podem precisar ser reiniciados ou reinstalados. |
| Login e sessão | Parcial | Login por credenciais, sessão e fluxo de redefinição de senha conectado à API. | E-mail de recuperação não foi comprovado com SMTP real; falta revisão ampla de sessão, troca de organização, identidade e autenticação privilegiada. |
| Organizações, usuários e papéis | Parcial | Estrutura de organizações, memberships, papéis e permissões; telas e rotas de usuários e vínculo a projetos. | A criação real e o ciclo de vida de todos os perfis não foram homologados; revisão de autorização não cobre toda a aplicação. MFA e revisão de segredos seguem pendentes. |
| Clientes e empresas | Implementado e testado em amostra | Carteira, vínculo explícito entre cliente SaaS e empresa legada, validações de tenant e Cliente 360 que mostrou projeto vinculado no ensaio. | Fluxos de negócio, referências históricas e permissões precisam de validação completa; Cliente 360 e saúde da carteira estão provisoriamente restritos à gestão. |
| Projetos e equipe | Implementado e testado em amostra | Cadastro/listagem, workspace, vínculo com empresa/cliente, participantes e filtragem de projetos atribuídos em rotas revisadas. | Ainda não há evidência de proteção por atribuição em todos os módulos e caminhos; não foi homologada toda a jornada de fechamento. |
| Fases e metodologia | Implementado e testado em amostra | Fases ordenadas, mudança de status, bloqueios de prontidão, promoção, aceite, histórico e reabertura com justificativa; templates e bootstrap com testes. | Regras são provisórias e dependem de validação da operação; fases sem itens podem ser concluídas, e o término da última fase não encerra automaticamente o projeto. Existem riscos concorrentes a revisar. |
| Tarefas e checklist | Implementado e testado em amostra | Tarefas, atribuição, prioridade, checklist e restrições de integridade vinculadas ao projeto/fase; integração com workspace e testes. | Dependências, métricas, aprovações e a experiência completa de consultores ainda precisam de homologação. |
| Documentos e aceite | Parcial | Fluxo de documentos privados locais, autorização, hash, verificações, aceite do cliente e histórico; ferramentas de diagnóstico e orientações de backup. | Upload bloqueado em produção; faltam armazenamento adequado, criptografia, antivírus, cotas, retenção, recuperação completa e política de segurança operacional. |
| Portal do cliente | Parcial | Há estrutura de perfis, escopo por cliente/projeto e controles revisados para leitura, documentos e aceite em cenários testados. | Nem todas as rotas e papéis foram auditados; ainda não foi concluída uma homologação de cliente real da abertura ao aceite final. |
| Treinamentos | Parcial | Cadastro de módulos e treinamento no workspace; na criação rápida é exigida data válida explícita e a tela informa que não cria compromisso de agenda. | Falta ciclo completo de turmas, sessões, horários, instrutores, presença, avaliação e treinamento avulso; agenda e notificações não estão integradas de forma comprovada. |
| Agenda | **Contido** | Consulta somente para gestão, com data civil formatada e indicação de que conflitos não são verificados. | Criação, edição e exclusão estão bloqueadas nas rotas contidas; faltam escopo por projeto, regras, detecção concorrente de sobreposição e integração com treinamentos e visitas. |
| Horas | **Contido** | Consulta somente para gestão, sem afirmar aprovação; dados existentes preservados. | Lançamentos e aprovações bloqueados; aprovação anterior não é comprovada. Falta modelo persistente, vínculo de fase/tarefa, autorização, auditoria e capacidade/indicadores confiáveis. Não usar como base de faturamento. |
| Visitas | **Contido/parcial** | A API genérica possui criação e edição transacionais, auditoria/histórico e exclusão protegida; status da central auditado; alguns cenários de concorrência e rollback foram testados. | A central não cria visitas, acesso provisoriamente limitado à gestão; consultores ficam sem fluxo legítimo. Arquivamento, transições e idempotência ainda faltam. |
| Comentários de visitas | Parcial | Criação, edição e exclusão pela API genérica foram tornadas transacionais com auditoria; respostas e anexos são preservados na exclusão; criação de anexos JSON não verificados foi bloqueada. | Componente de comentários não foi encontrado integrado a uma tela operacional na revisão. Anexos legados não são exibidos como links, mas ainda existem na API. Não há idempotência ou armazenamento seguro de anexos de comentários. |
| Suporte | Parcial | Fila de chamados, triagem, interações e abertura de chamado testada na interface; conversão suporte→desenvolvimento com vínculo, histórico e idempotência em fluxo revisado. | Não foi homologado o ciclo completo de atendimento, resolução, SLA por calendário/contrato, notificações, comunicação e satisfação. |
| Desenvolvimento e produto | Parcial/contido | Catálogo, backlog e vínculo a chamados/projetos em caminhos revisados. | Planejamento, sprints, roadmap, qualidade, releases e Dev Fire têm contenções provisórias; estados de produção/aprovação não verificáveis são bloqueados. Sprint no workspace é apresentado como MVP sem persistência real. |
| Cliente 360 e pós-venda | Parcial | Carteira, histórico consolidado e estimativas de saúde com aviso sobre critérios e fontes. | Cálculos não são avaliação definitiva; acesso restrito à gestão e faltam dados validados de uso, NPS, relacionamento, renovação e integração financeira. |
| Financeiro, custos e faturamento | Parcial/não homologado | Existem telas e estruturas de contratos, custos, cobranças e indicadores. | Integração financeira, regras, conciliação, autorização e dados reais não foram comprovados. Não considerar o módulo pronto para faturar. |
| Dashboard e indicadores | **Contido/parcial** | A entrada principal do dashboard demonstrativo foi substituída por aviso; a Central de Implantação apresenta contagens com escopo e limitações declaradas. | Outros componentes demonstrativos ainda existem e não foram todos auditados; indicadores não certificam prontidão nem saúde da operação. |
| Relatórios e analytics | **Contido** | Telas informam indisponibilidade e restrições em vez de oferecer geração e comparações sem base validada. | Falta implementar geração, agendamento, formatos, fontes, autorização, histórico e métricas verificáveis. |
| Notificações | Parcial/contido | Listagem, leitura e exclusão em caminhos revisados respeitam destinatário e organização; interface distingue erro de lista vazia. | Criação pública genérica está desabilitada; consumidores podem deixar de notificar e helpers legados precisam de revisão. |
| Auditoria | Parcial | Alguns fluxos gravam auditoria transacional; a tela carrega sob demanda e diferencia erro de lista vazia. | Tela atual apresenta até os 50 registros recentes; falta paginação, revisão de exportação e comprovação de cobertura de todos os fluxos. |
| Timeline, chat, automações, integrações, importação e widgets | Não homologado | Existem componentes, rotas e estruturas em diferentes estágios. | A timeline principal recebe lista vazia no código atual; há componentes com dados de exemplo. Não se deve presumir funcionamento real nem cobertura de segurança ou integração. |
| Backup e restauração local | Implementado e testado em amostra | Backups do banco local, procedimento documentado e testes de restauração sem filtro com PostgreSQL 17.12; verificação de integridade e contagens de tabelas. | O backup de banco isolado não inclui documentos. Ainda faltam backup coordenado, criptografia, cópia externa/imutável, monitoramento e ensaios completos de recuperação. |

## 3. Situação de testes, banco e publicação

- **Última suíte padrão registrada:** 183 testes aprovados e 67 ignorados. Ignorados **não** são testes aprovados. Build e typechecks passaram; lint apresentou 0 erros e 1 aviso preexistente. A última rodada foi antes do início da prévia e não foi repetida para este relatório.
- **Última integração PostgreSQL dedicada:** 64/64 em clone descartável, antes das mudanças exclusivamente de interface/clientes da rodada seguinte. A suíte cobre os cenários automatizados, não todos os módulos ou riscos.
- **Ensaio exploratório:** gestor e consultor fictícios navegaram por módulos e efetuaram operações selecionadas em cópia descartável. O teste não fechou a jornada completa do cadastro ao aceite final.
- **Banco:** PostgreSQL local, migrações até a 052 aplicadas localmente. Dados existentes e backups devem ser tratados como sensíveis. A prévia usa o banco local; operações realizadas nela podem persistir.
- **GitHub:** há PR privado [#1](https://github.com/Implantac/implatant/pull/1), sem merge. O último commit informado no PR é `5a8094f`; alterações locais posteriores, incluindo contenções e evoluções de visitas, agenda, horas, treinamento, auditoria e interface, **não foram publicadas**. Não há evidência de deploy em Supabase ou Vercel.
- **Segurança da credencial:** um token do GitHub já foi compartilhado anteriormente na conversa. Recomenda-se revogá-lo/rotacioná-lo caso isso ainda não tenha sido feito.

## 4. O que falta para uma implantação essencial confiável

1. **Fechar regras de negócio:** etapas obrigatórias, papéis de cada pessoa, critérios de aceite e go-live, operação de agenda, política de horas, treinamento e suporte. Definir qual é o recorte do piloto.
2. **Segurança e isolamento:** auditar todas as rotas incluídas no piloto; testar dois tenants, usuários atribuídos/não atribuídos, acesso revogado, referências cruzadas, concorrência e ausência de vazamentos. Completar controles de identidade, sessão e auditoria.
3. **Agenda:** implementar leitura e escrita por escopo, política de sobreposição, datas/fusos, reagendamento e concorrência; integrar ou diferenciar de maneira explícita treinamentos e visitas.
4. **Horas:** criar modelo persistente de aprovação e histórico; autorizar aprovador, validar projeto/fase/tarefa/consultor, tratar concorrência e produzir métricas somente a partir de dados verificados.
5. **Visitas e treinamento:** reabilitar fluxos legítimos com autorização por atribuição; integrar a jornada de campo, tarefas, evidências, treinamentos e comentários quando aplicável; definir anexos privados e idempotência.
6. **Projeto, aceite e documentos:** validar transições e requisitos obrigatórios, produzir fechamento e passagem ao suporte, definir evidências e aceitar/reabrir de forma rastreável. Concluir armazenamento privado com proteção operacional de arquivos.
7. **Suporte essencial:** concluir fluxo de atendimento, interações, vínculo a cliente/projeto, resolução e auditoria; definir SLA mínimo aplicável ao piloto.
8. **Experiência e dados:** alinhar menu e permissões, retirar dados demonstrativos restantes, tratar erro versus vazio e resultado incerto, melhorar acessibilidade e revisão de contratos frontend/API.
9. **Operação:** configurar ambientes de homologação e produção, segredos e identidade, observabilidade, implantação reproduzível, backups coordenados e criptografados de banco e documentos, restauração e resposta a incidentes.
10. **Homologação:** executar ponta a ponta com gestor, consultor e cliente fictícios; testar falhas, recuperação, permissões, segurança e regressão; aprovar os critérios antes do piloto.

## 5. O que fica além do piloto essencial

- Relatórios operacionais e financeiros reais, analytics, KPIs definidos, filtros, exportação e agendamento.
- Desenvolvimento completo: backlog, sprints persistentes, QA, homologação, releases e integração real com repositório/deploy.
- Treinamento avançado: sessões, convites, presença, avaliação, certificados, treinamentos avulsos e eventuais receitas/custos.
- Pós-venda e financeiro: contratos, renovação, ações de sucesso, NPS/CSAT, faturamento, custos, margem e conciliação com fonte externa.
- Integrações autorizadas de e-mail, comunicação, financeiro, telemetria, CI/CD e gestão de arquivos; cada fornecedor poderá introduzir trabalho e dependências adicionais.
- Evolução adicional de mobilidade, acessibilidade, desempenho, documentação, observabilidade e governança.

Esses itens não são necessariamente opcionais para o negócio; estão fora **apenas do cenário mínimo usado nesta estimativa**. Se forem exigidos para o primeiro lançamento, deve-se usar o cenário ampliado ou recalcular o escopo.

## 6. Decomposição das horas

### Cenário essencial — esforço direto, sem reserva

| Frente | Horas | Entregas consideradas |
|---|---:|---|
| Regras de negócio e critérios de aceite | 24–40 | Definição de escopo, perfis e jornada do piloto. |
| Segurança e autorização | 80–120 | Revisão de rotas do piloto, tenant, atribuição, revogação e referências. |
| Projetos, fases, tarefas e encerramento | 56–88 | Ajustes de workflow, validação dos requisitos e passagem ao suporte. |
| Agenda | 80–120 | Modelo, autorização, conflito, concorrência e interface. |
| Apontamento e aprovação de horas | 72–112 | Persistência, autorização, auditoria, vínculo e apresentação. |
| Visitas e evidências | 48–80 | Escopo de consultor, fluxo de visita, regras de alteração e evidências essenciais. |
| Treinamento essencial | 40–64 | Data, responsável e ligação operacional mínima com agenda/projeto. |
| Documentos e portal essenciais | 72–120 | Armazenamento seguro do piloto, autorização e aceite verificável. |
| Suporte básico e transferência | 48–80 | Abertura, atendimento, resolução e vínculo operacional. |
| Interface e qualidade dos dados | 48–80 | Erro versus vazio, navegação, retirada de dados simulados e acessibilidade básica. |
| Infraestrutura, CI, backup e monitoramento | 80–128 | Ambientes, segredos, deploy, backup coordenado e restauração ensaiada. |
| Testes integrados, segurança e homologação | 96–160 | Regressão, permissões, concorrência, jornada completa e correções encontradas. |
| Documentação, treinamento operacional e preparação do piloto | 32–48 | Procedimentos e entrega técnica; depende de validação do cliente. |
| **Subtotal essencial** | **776–1.240** | Horas-pessoa, antes da reserva. |

**Reserva de incerteza:** 20%–30%, resultando em aproximadamente **930–1.610 horas-pessoa**. Não se trata de garantia estatística; a faixa deve ser revista após requisitos, inspeção de dependências e execução das primeiras frentes.

### Cenário ampliado — trabalho adicional ao essencial

| Frente adicional | Horas |
|---|---:|
| Relatórios, analytics e métricas verificáveis | 80–144 |
| Backlog, sprints, QA e releases persistentes | 80–140 |
| Treinamentos avançados, presença e certificados | 80–144 |
| Pós-venda, contratos e financeiro operacional | 72–128 |
| Integrações externas prioritárias | 64–112 |
| Melhorias ampliadas de UX, acessibilidade e desempenho | 40–72 |
| **Subtotal adicional** | **416–740** |
| **Essencial + adicional, antes de reserva** | **1.192–1.980** |
| **Total ampliado com reserva de 20%–30%** | **aprox. 1.430–2.570** |

O subtotal adicional **já é somado** ao essencial no total ampliado; não deve ser novamente acrescentado. A estimativa de integrações considera um conjunto limitado de fornecedores já selecionados, APIs acessíveis e credenciais de homologação disponíveis; integrações específicas podem alterar bastante o total.

## 7. Premissas, exclusões e incertezas

- As horas incluem desenvolvimento, testes técnicos, correções esperadas, revisão e documentação nas faixas descritas. A reserva cobre parte da incerteza; **não inclui mudança ampla de escopo**.
- Considera reaproveitamento da base atual, sem reescrita integral. Se a revisão de segurança, arquitetura ou dados exigir reestruturação grande, o esforço poderá superar a faixa.
- Pressupõe decisões de negócio disponíveis, pessoas responsáveis para homologação e dados fictícios de teste. Esperas por aprovação, contratação de serviços, certificações, fornecedores e migração de dados não estão convertidas em horas técnicas fixas.
- Não inclui consultoria jurídica/LGPD, auditoria independente, pentest externo, operação 24x7, custos de nuvem, licenças, impostos, manutenção contínua ou suporte pós-lançamento. Podem ser planejados separadamente.
- O estado do banco e dos arquivos em Supabase/Vercel não foi verificado para este relatório. Migração e implantação nesses serviços exigem diagnóstico, backups, compatibilidade e autorização específicos.
- **Não há percentual confiável de conclusão.** Uma contagem de telas, linhas de código ou testes não representa esforço restante nem prontidão.

## 8. Marcos e critérios recomendados

1. **M1 — escopo e bloqueios críticos:** validar regras de operação; confirmar que nenhuma tela do piloto mostra dados simulados como reais e que acessos cruzados são bloqueados.
2. **M2 — execução da implantação:** projeto, tarefas, agenda, horas, treinamentos e visitas funcionam para os papéis autorizados, com falhas e concorrência testadas.
3. **M3 — entrega ao cliente:** documentos, checklist, aceite, reabertura, fechamento e transferência ao suporte comprovados em jornada integrada.
4. **M4 — piloto seguro:** backup completo restaurado em ambiente isolado, deploy reproduzível, monitoramento e validação de usuários; piloto somente com aprovação explícita.
5. **M5 — escopo ampliado:** BI, desenvolvimento, treinamento avançado, pós-venda, financeiro e integrações concluídos conforme prioridade negociada.

## 9. Referências locais

- `PLANO_EVOLUCAO_SOFTWARE_HOUSE.md` — histórico técnico, testes e limitações por etapa; seções antigas são históricas e podem ter sido superadas por seções posteriores.
- `RELATORIO_REVISAO_IMPLANTACAO_PONTA_A_PONTA.md` — achados observados na revisão; parte deles foi posteriormente contida, não necessariamente resolvida de forma definitiva.
- `OPERACAO_BACKUP_DOCUMENTOS_LOCAL.md` — procedimento de backup e recuperação local.
- `RELATORIO_TESTE_GESTOR_LOCAL.md` — primeiro ensaio exploratório; vários pontos descritos nele tiveram mudanças posteriores e precisam ser lidos como histórico.
