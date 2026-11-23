#!/usr/bin/env bash
# Only for this workspace's PostgreSQL 17 cluster. Never deletes WAL or database files.
set -euo pipefail
DATA="${HOME}/erp-postgres"
BIN="/usr/lib/postgresql/17/bin"
PORT=5440
if [[ ! -x "$BIN/postgres" || ! -x "$BIN/pg_ctl" || ! -x "$BIN/pg_isready" ]]; then
  echo 'PostgreSQL 17 não está instalado. Instale PostgreSQL 17.12 ou posterior antes de prosseguir.' >&2; exit 1
fi
version=$("$BIN/postgres" --version | awk '{print $3}')
major=${version%%.*}; rest=${version#*.}; minor=${rest%%[^0-9]*}
if [[ "$major" != 17 || ! "$minor" =~ ^[0-9]+$ ]] || (( minor < 12 )); then
  echo "Versão $version recusada: este cluster local requer PostgreSQL 17.12 ou posterior da série 17." >&2; exit 1
fi
if [[ ! -f "$DATA/PG_VERSION" || $(cat "$DATA/PG_VERSION") != 17 || ! -d "$DATA/pg_wal" ]]; then
  echo 'Diretório do cluster não reconhecido ou WAL ausente; nada foi alterado.' >&2; exit 1
fi
if "$BIN/pg_isready" -h /tmp -p "$PORT" >/dev/null 2>&1; then
  if "$BIN/pg_ctl" -D "$DATA" status >/dev/null 2>&1; then
    pid=$(head -n 1 "$DATA/postmaster.pid")
    running_version=$(/proc/"$pid"/exe --version 2>/dev/null | awk '{print $3}') || running_version='desconhecida'
    if [[ "$running_version" != "$version" ]]; then
      echo "Banco já ativo com binário $running_version; verifique a versão antes de continuar." >&2; exit 1
    fi
    echo "PostgreSQL local já está ativo na porta $PORT ($running_version)."; exit 0
  fi
  echo "A porta $PORT já está em uso por outro processo; nada foi alterado." >&2; exit 1
fi
if [[ -f "$DATA/postmaster.pid" ]]; then
  pid=$(head -n 1 "$DATA/postmaster.pid")
  if [[ ! "$pid" =~ ^[0-9]+$ ]] || kill -0 "$pid" 2>/dev/null; then
    echo 'Arquivo de PID não pode ser comprovado como obsoleto; verifique manualmente.' >&2; exit 1
  fi
  stale="${HOME}/postmaster-stale-${pid}-$(date +%Y%m%d%H%M%S).pid"
  mv -- "$DATA/postmaster.pid" "$stale"
  echo "PID obsoleto preservado em $stale"
fi
chmod 700 "$DATA"
# Empty PostgreSQL runtime directories may be absent from workspace snapshots.
mkdir -p "$DATA"/{pg_commit_ts,pg_dynshmem,pg_notify,pg_replslot,pg_serial,pg_snapshots,pg_stat,pg_stat_tmp,pg_tblspc,pg_twophase,pg_logical/snapshots,pg_logical/mappings,pg_wal/archive_status}
"$BIN/pg_ctl" -D "$DATA" -l "${HOME}/erp-postgres-server.log" -o "-p $PORT -k /tmp" start
