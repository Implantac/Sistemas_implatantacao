# Passagem da implantação ao suporte — desenho inicial

## O que já existe
O workspace exibe um resumo temporário das fases, aceite registrado/verificado, tarefas abertas, itens obrigatórios de checklist e treinamentos. É uma leitura do estado carregado, não documento persistido nem compartilhado. Não inclui visitas, documentos, chamados ou todas as obrigações; não comprova prontidão ou conclusão.

## Proposta para passagem formal
1. **Rascunho interno**: um responsável autorizado cria uma versão a partir de um snapshot de projeto no servidor. Registrar organização, projeto, versão, autor, data e informações necessárias, sem expor URLs privadas, dados pessoais ou descrições além do necessário. Listar pendências conhecidas e áreas não verificadas. Poder acrescentar observações sem interpretá-las como aceite.
2. **Revisão**: implantação confirma o conteúdo e as pendências. Se o projeto mudar, avisar que a versão é histórica e oferecer nova revisão; nunca sobrescrever um documento já confirmado. Explicitamente separar aprovação de transferência, aceite de fases e conclusão do projeto.
3. **Recebimento pelo suporte**: criar autorização dedicada, estritamente limitada à organização, ao projeto e aos campos do resumo aprovado. Aceite do suporte registra pessoa e data, com histórico. Não liberar o workspace interno inteiro a usuários de suporte.
4. **Cliente e assinatura**: não habilitar vínculo externo ou assinatura até definir perfil, consentimento, identidade, expiração, revogação, evidência e revisão jurídica aplicável. Documento de passagem não substitui aceite de fase.

## Integridade e segurança
- Permissões revalidadas no servidor e sob bloqueio nas transições; isolamento por organização e atribuição. Conta desativada, papel ou vínculo revogado devem ser recusados.
- Snapshot e histórico da transição gravados em uma transação, controle otimista de versão e deduplicação/idempotência para resposta perdida. Apenas referências e dados autorizados da mesma organização.
- Preservar trilha de alterações e versões sem modificar registros de fases aceitas ou documentos existentes. Armazenamento documental somente após revisão de acesso, integridade, backup e restauração dos arquivos.
- Nunca afirmar prontidão a partir de informação incompleta; condições de passagem, responsáveis por aprovação e quais pendências são impeditivas devem ser aprovados como regra de negócio antes da implementação mutável.

## Validação necessária
PostgreSQL descartável: isolamento entre projetos/organizações; bloqueios e revogação concorrente; conflitos de versão; falha de auditoria com rollback; repetição da mesma operação; reprodução de documentos históricos sem sobrescrever; dados pessoais mínimos. UI e navegador isolado: estados, erro, mudança de contexto e confirmação de que nenhum compartilhamento ocorre antes de aprovação. Revisão de acessibilidade, mobile e segurança antes de produção.

Estado: **proposta**, sem nova tabela, rota, assinatura, compartilhamento ou transição habilitada.
