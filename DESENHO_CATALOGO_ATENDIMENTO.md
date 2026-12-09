# Catálogo mínimo para abertura de chamados — proposta, não liberada

## Problema atual
A fila é independente das consultas completas de clientes e produtos, mas a abertura é bloqueada quando elas falham. O perfil `support` com vínculo `suporte` pode consultar a fila, porém as APIs completas de gestão retornam 403. Não é necessário conceder acesso às APIs completas para viabilizar a seleção.

## Proposta de autorização
Criar consultas específicas, somente leitura, na organização da sessão. Para a primeira versão limitar ao usuário ativo cujo papel atual é `support` e cujo vínculo atual na organização é `suporte`; confrontar o papel atual com o da sessão. Negar organizações diferentes da sessão e usuários sem vínculo, desativados ou com papel alterado. Não estender a cliente, consultor, desenvolvimento ou outros perfis nesta primeira versão sem regra de negócio explícita. A verificação e a leitura devem ocorrer na mesma instrução SQL ou transação apropriada, com filtro de tenant em todas as tabelas. Definir a política de revogação concorrente explicitamente e testá-la.

## Dados e navegação
Retornar apenas IDs e nomes necessários à seleção, sem dados financeiros, contato, descrições, configuração interna, metadados ou módulos. Usar busca delimitada e paginação de servidor por cursor estável, com limite máximo e indicação explícita de continuação; não interpretar um conjunto truncado como catálogo completo. A interface deve solicitar páginas conforme busca, lidar com falhas/revogação, descartar respostas de organização anterior e manter a criação bloqueada se o estado necessário for desconhecido. Não tratar ausência de módulos no catálogo mínimo como ausência de módulos do produto: as funções que os usam precisam de consulta autorizada separada ou estado indisponível explícito.

## Consistência na criação
O endpoint de criação deve continuar a verificar cada referência e sua organização no servidor. A tela atualmente envia cliente e produto como opcionais: o bloqueio por catálogo indisponível não garante que um chamado criado tenha vínculo. A obrigatoriedade precisa de decisão de negócio e, se adotada, validação no servidor e na UI; não presumir tal regra.

## Critérios antes de ativar
- Testes reais em PostgreSQL descartável para duas organizações, dados sensíveis não retornados, usuário desativado, vínculo removido, papel alterado, perfis não elegíveis e revogação concorrente.
- Testes de paginação com nomes repetidos, limites e buscas; falhas e troca de organização durante requisições na interface.
- Testes de criação com IDs inválidos/de outro tenant e fluxo real do perfil suporte; assegurar que módulos e seleção de responsável não sejam apresentados incorretamente.
- Considerar limites de taxa e auditoria de acesso conforme política operacional; nenhuma liberação para produção sem revisão de segurança.

Estado: apenas proposta. Nenhuma nova rota, permissão ou consulta foi habilitada nesta rodada.

## Atualização de implementação no workspace

A proposta acima foi parcialmente implementada: rota somente leitura limitada a `support` + vínculo `suporte` ativo na organização da sessão; retorna apenas ID e nome, com cursor por UUID e até 100 itens por página. A interface usa esse catálogo como alternativa quando os catálogos completos falham e informa que módulos não são fornecidos. Há limite de 20 páginas por catálogo: acima de 2.000 itens, o carregamento falha e a abertura permanece bloqueada, sem apresentar a lista como completa. Busca no servidor não foi implementada. Paginação não é um snapshot entre requisições; alterações concorrentes de catálogo podem mudar o conjunto. Autorizações são verificadas a cada página em uma única instrução SQL, sem bloquear revogações concorrentes: uma consulta já iniciada pode ver o estado anterior. Não foram feitos testes de navegador de ponta a ponta ou de concorrência de revogação da nova consulta. Os campos cliente e produto continuam opcionais.

Em banco descartável, foram testados paginação, dois tenants, forma mínima dos dados, papel, conta, vínculo e abertura por suporte com cliente e produto. Não houve ampliação das APIs completas. Está no workspace, sem publicação nem implantação; requer revisão antes de produção.

### Validação posterior em navegador

O fluxo básico de suporte foi exercitado em Chromium com banco e API isolados: seleção de cliente e produto, criação, recarga e falha simulada de catálogo. Isto complementa, mas não substitui, os testes de concorrência ainda pendentes e a revisão de segurança. O limite de 2.000 itens, falta de busca e a natureza não transacional da paginação permanecem.
