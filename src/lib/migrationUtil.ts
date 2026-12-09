// Utilitários leves para parsing de migrations: analisam blocos CREATE TABLE e montam ALTERs planejados
import { query } from './database';

// Auxiliar: divide um bloco por vírgulas de nível superior (fora de parênteses ou aspas)
const splitTopLevel = (str: string) => {
  const parts: string[] = [];
  let current = '';
  let depth = 0;
  let inSingle = false;
  let inDouble = false;
  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    if (ch === "'" && !inDouble) {
      inSingle = !inSingle;
      current += ch;
      continue;
    }
    if (ch === '"' && !inSingle) {
      inDouble = !inDouble;
      current += ch;
      continue;
    }
    if (!inSingle && !inDouble) {
      if (ch === '(') {
        depth += 1;
        current += ch;
        continue;
      }
      if (ch === ')') {
        depth = Math.max(0, depth - 1);
        current += ch;
        continue;
      }
      if (ch === ',' && depth === 0) {
        parts.push(current.trim());
        current = '';
        continue;
      }
    }
    current += ch;
  }
  if (current.trim()) parts.push(current.trim());
  return parts;
};

// Auxiliar: verifica se uma linha é uma constraint de tabela ou uma instrução DDL
const isTableConstraint = (line: string): boolean => {
  const trimmed = line.trim();
  return /^(CONSTRAINT|UNIQUE|PRIMARY KEY|FOREIGN KEY|INDEX|CHECK|EXCLUDE)\b/i.test(trimmed) ||
         // Também ignora constraints multilinha que não começam com um nome de coluna
         !/^(?:"[^"]+"|'[^']+'|[A-Za-z_][A-Za-z0-9_]*)\s+/i.test(trimmed);
};

export const parseCreateTableColumns = (sql: string): Record<string, string[]> => {
  const createTableRe = /CREATE TABLE IF NOT EXISTS\s+(?:"([^"]+)"|'([^']+)'|([A-Za-z0-9_]+))\s*\(([\s\S]*?)\)\s*;/gis;
  let match: RegExpExecArray | null;
  const tablesToColumns: Record<string, string[]> = {};
  while ((match = createTableRe.exec(sql)) !== null) {
    const tbl = match[1] || match[2] || match[3];
    const inner = match[4];
    // Divide por vírgulas de nível superior para preservar tipos com parênteses e DEFAULT (...)
    const items = splitTopLevel(inner);
    const cols: string[] = [];
    for (const item of items) {
      const line = item.replace(/,$/, '').trim();
      if (!line) continue;
      // Ignora constraints de tabela e definições multilinha sem nome de coluna
      if (isTableConstraint(line)) continue;
      // O nome da coluna é o primeiro token (possivelmente entre aspas)
      const colMatch = line.match(/^\s*(?:"([^"]+)"|'([^']+)'|([A-Za-z_][A-Za-z0-9_]*))\s+(.*)$/s);
      if (!colMatch) continue;
      const colName = colMatch[1] || colMatch[2] || colMatch[3];
      const rest = colMatch[4].trim();
      // Ignora colunas GENERATED (não podem ser adicionadas manualmente via ALTER TABLE)
      if (/\bGENERATED\b/i.test(rest)) continue;
      cols.push(`${colName} ${rest}`);
    }
    tablesToColumns[tbl] = cols;
  }
  return tablesToColumns;
};

export const buildAlterStatements = async (tablesToColumns: Record<string, string[]>) => {
  const alterStatements: string[] = [];
  for (const [tableName, cols] of Object.entries(tablesToColumns)) {
    for (const colDef of cols) {
      const colMatch = colDef.match(/^\s*(?:"([^"]+)"|'([^']+)'|([A-Za-z0-9_]+))\s+(.*)$/s);
      if (!colMatch) continue;
      const colName = colMatch[1] || colMatch[2] || colMatch[3];
      const restDef = colMatch[4];
      const existsRes = await query(
        `SELECT column_name FROM information_schema.columns WHERE table_schema = 'public' AND table_name = $1 AND column_name = $2`,
        [tableName, colName]
      );
      if (existsRes.rows.length === 0) {
        // Mantém aspas em identificadores com caracteres não alfanuméricos
        const quoted = /[^A-Za-z0-9_]/.test(colName) ? `"${colName}"` : colName;
        const alter = `ALTER TABLE ${tableName} ADD COLUMN IF NOT EXISTS ${quoted} ${restDef};`;
        alterStatements.push(alter);
      }
    }
  }
  return alterStatements;
};

export const getPlannedAltersFromSql = async (sql: string) => {
  const parsed = parseCreateTableColumns(sql);
  return await buildAlterStatements(parsed);
};

export default { parseCreateTableColumns, buildAlterStatements, getPlannedAltersFromSql };
