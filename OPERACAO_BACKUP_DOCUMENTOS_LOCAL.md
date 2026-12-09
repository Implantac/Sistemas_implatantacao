# Conferência e restauração local de documentos

**Somente homologação/local; não é procedimento de produção.** O banco e `private-storage/documents` formam um conjunto: o dump sozinho não contém os arquivos. Guarde cópias em local protegido, fora de diretórios públicos, preferencialmente em mídia criptografada com acesso restrito. As cópias e relatórios contêm informações sensíveis. Esta solução não configura criptografia, retenção nem cópia externa automaticamente.

## 1. Preparação

1. Avise os usuários e **interrompa a API e qualquer outro processo que possa gravar documentos, projetos ou arquivos**. Confirme também que não há integrações, tarefas agendadas, operadores de banco ou processos externos escrevendo. Os comandos abaixo não criam um snapshot atômico entre PostgreSQL e sistema de arquivos; se houver gravação, o par de cópias pode não corresponder.
2. Para este ambiente local, execute os comandos a partir da raiz do projeto e configure conexão PostgreSQL explícita para `127.0.0.1`, porta `5440`. Não use banco remoto. Use arquivo `.pgpass` protegido (modo `600`) ou outro mecanismo seguro para credenciais, sem colocar senha no histórico, logs ou parâmetros da linha de comando. Não inclua parâmetros de URL: a ferramenta de conferência os rejeita.
3. O usuário de banco precisa ler **todos os registros** de `documents`. A ferramenta configura `row_security=off`; se RLS impedir uma leitura completa, ela falha em vez de classificar arquivos como órfãos. A ferramenta não concede permissões e o administrador deve validá-las. O papel deve ter o menor privilégio necessário.
4. Exemplo para este banco de teste, com senha obtida pelo mecanismo de autenticação do PostgreSQL escolhido, não pela URL:

```bash
export PGHOST=127.0.0.1 PGPORT=5440 PGUSER=implantacao PGDATABASE=implantacao
export DOCUMENT_AUDIT_DATABASE_URL='postgresql://implantacao@127.0.0.1:5440/implantacao'
export PRIVATE_DOCUMENT_DIR="$PWD/private-storage/documents"
```

Se a configuração local usar outro caminho, informe o caminho **real** em `PRIVATE_DOCUMENT_DIR`. Execute como usuário de sistema autorizado. Evite links simbólicos e diretórios com acesso por terceiros; a conferência não é defesa contra administrador hostil ou alterações simultâneas do sistema de arquivos.

## 2. Conferir sem modificar

```bash
npm run -s documents:reconcile -- --confirm-local-read-only
```

A saída JSON inclui contagens, IDs dos documentos com problema e chaves opacas dos candidatos a órfão. Proteja o relatório. Códigos de saída: **0** sem divergências detectadas; **1** divergência, candidato a órfão, entrada inesperada ou permissão excessiva; **2** configuração, conexão, permissão ou erro de leitura que impediu a conferência. `rootMissing: true` com zero referências pode ser normal antes do primeiro upload; com referências, os documentos são informados como ausentes.

**Não apague candidatos automaticamente.** Podem resultar de falha de commit ou de atividade concorrente; investigue com os responsáveis e guarde evidências. A comparação abrange tamanho quando disponível e SHA-256, mas não prova autenticidade se alguém puder alterar também o banco. Links externos não são verificados. A checagem de permissões considera bits Unix básicos, não ACLs ou permissões de diretórios ancestrais. Um usuário com acesso indevido ao banco, aos arquivos ou ao host pode contornar os controles.

## 3. Criar par de backup local

Com todas as gravações ainda paradas, somente prossiga após conferência sem divergências e valide `rootMissing`. Prepare destino **novo** e protegido. O seguinte exemplo cria o diretório; falha se ele já existir:

```bash
umask 077
BACKUP_DIR="$PWD/backups/backup-manual-AAAA-MM-DD-HHMM"
mkdir -m 700 "$BACKUP_DIR"
pg_dump --format=custom --no-owner --no-privileges --file="$BACKUP_DIR/banco.dump"
if [ -d "$PRIVATE_DOCUMENT_DIR" ]; then
  cp -a -- "$PRIVATE_DOCUMENT_DIR" "$BACKUP_DIR/documentos"
else
  mkdir -m 700 "$BACKUP_DIR/documentos"  # somente se a conferência confirmou zero referências
fi
```

Copie esse par para um destino seguro e separado. Não inclua `.env` nem credenciais junto com o backup. Registre quando e por quem foi feito; valide periodicamente retenção e restauração. `chmod` não substitui criptografia nem proteção contra perda do workspace.

## 4. Ensaio de restauração isolado

**Nunca restaure sobre `implantacao` ou outro banco existente.** Primeiro escolha um nome de banco descartável que não exista e um diretório novo, vazio e privado. Execute somente depois de revisar os caminhos:

```bash
createdb erp_restore_verify
PGDATABASE=erp_restore_verify pg_restore --exit-on-error --no-owner --no-privileges "$BACKUP_DIR/banco.dump"
mkdir -m 700 "$BACKUP_DIR/ensaio"
cp -a -- "$BACKUP_DIR/documentos" "$BACKUP_DIR/ensaio/documentos"
DOCUMENT_AUDIT_DATABASE_URL='postgresql://implantacao@127.0.0.1:5440/erp_restore_verify' \
PRIVATE_DOCUMENT_DIR="$BACKUP_DIR/ensaio/documentos" \
  npm run -s documents:reconcile -- --confirm-local-read-only
```

Confirme que `createdb` criou de fato um banco **novo**; se o nome já existir, pare e escolha outro. A restauração pode exigir privilégios de criação de objetos/extensões e ownership adequados: verifique o DBA antes de executar. O processo não troca o banco principal nem apaga o banco restaurado automaticamente. Examine a saída e valide também login, permissões e recuperação dos registros apropriados no ambiente isolado. Somente depois, após confirmar o nome do banco e que ele é descartável, remova-o e descarte a cópia de ensaio de forma segura conforme sua política.

O teste já realizado no projeto restaurou um banco e um arquivo fictício em clones locais e verificou o SHA-256. Isso não comprova recuperação de todos os módulos nem prontidão para produção. No momento, backups locais não são automaticamente criptografados, versionados, monitorados nem copiados para outro ambiente.

## Compatibilidade do PostgreSQL neste workspace

O cluster e os dumps locais foram criados com PostgreSQL **17.12**. Use servidor e ferramentas PostgreSQL 17.12 ou versão posterior da mesma série, nunca 17.11 com este diretório de dados. O catálogo pode ser interpretado incorretamente por uma versão anterior, gerando opções espúrias como `pg_attver` e falhas de restauração. Confira `postgres --version`, `pg_dump --version` e o cabeçalho `pg_restore -l arquivo.dump` antes de iniciar ou restaurar. Para iniciar o cluster deste workspace, depois de instalar a versão correta, use `bash scripts/start-local-postgres.sh`; o script recusa versão inferior, não recria banco nem remove WAL e preserva eventual PID comprovadamente obsoleto.

Na verificação local, o backup anterior `pre-fase-052-local.dump` e um novo dump `validacao-atual-local.dump` foram restaurados **sem filtros** em um cluster descartável PostgreSQL 17.12. O backup atual apresentou as mesmas contagens de linhas nas 89 tabelas públicas consultadas e `pg_amcheck` não relatou erros nos dois bancos restaurados. Essas verificações não substituem testes de aplicação, não garantem todos os conteúdos e não incluem os arquivos privados; siga o procedimento do par banco/documentos acima. Os arquivos de backup contêm dados sensíveis e devem permanecer protegidos.
