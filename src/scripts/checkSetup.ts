import 'dotenv/config';
import { query, testConnection } from '../lib/database';
import { isJwtSecretConfigured } from '../lib/authConfig';
import { checkEmailDeliveryHealth } from '../services/emailService';

const formatList = (title: string, entries: string[]) => {
  if (entries.length === 0) {
    return '';
  }

  return `${title}\n${entries.map((entry) => `  - ${entry}`).join('\n')}\n`;
};

const checkSetup = async () => {
  console.log('\nVerificando configuracao do PostgreSQL...\n');

  const connected = await testConnection();
  const errors: string[] = [];
  const warnings: string[] = [];
  const jwtConfigured = isJwtSecretConfigured();
  const frontendUrlConfigured = Boolean(process.env.FRONTEND_URL?.trim());
  const emailDeliveryHealth = await checkEmailDeliveryHealth();
  const passwordResetLocalFallback = process.env.NODE_ENV !== 'production' && !emailDeliveryHealth.reachable;

  if (!connected) {
    console.log('Falha na conexao com PostgreSQL.');
    console.log('Verifique DB_HOST, DB_PORT, DB_NAME, DB_USER e DB_PASSWORD no arquivo .env.\n');
    process.exit(1);
  }

  const { rows } = await query(`
    SELECT
      (to_regclass('public.companies') IS NOT NULL) AS companies,
      (to_regclass('public.users') IS NOT NULL) AS users,
      (to_regclass('public.projects') IS NOT NULL) AS projects,
      (to_regclass('public.organizations') IS NOT NULL) AS organizations,
      (to_regclass('public.documents') IS NOT NULL) AS documents,
      (to_regclass('public.time_logs') IS NOT NULL) AS time_logs,
      (to_regclass('public.password_reset_tokens') IS NOT NULL) AS password_reset_tokens
  `);

  const schema = rows[0] || {};
  const baseSchemaReady = Boolean(schema.companies && schema.users && schema.projects);
  const platformSchemaReady = Boolean(schema.organizations && schema.documents && schema.time_logs);
  const passwordResetTableReady = Boolean(schema.password_reset_tokens);
  const passwordResetReady = passwordResetTableReady && (emailDeliveryHealth.reachable || passwordResetLocalFallback);

  if (!baseSchemaReady) {
    errors.push('As tabelas base (companies, users, projects) nao foram encontradas.');
  }

  if (!platformSchemaReady) {
    warnings.push('As tabelas da plataforma multi-tenant (organizations, documents, time_logs) nao estao completas.');
  }

  if (!passwordResetTableReady) {
    warnings.push('A tabela password_reset_tokens nao foi encontrada.');
  }

  if (!jwtConfigured) {
    warnings.push('JWT_SECRET nao esta definido ou tem menos de 64 caracteres.');
  }

  if (!frontendUrlConfigured) {
    warnings.push('FRONTEND_URL nao esta definido. Links externos e emails usarao o fallback local.');
  }

  if (!emailDeliveryHealth.configured) {
    warnings.push(
      passwordResetLocalFallback
        ? 'SMTP nao configurado. O reset de senha fica em modo local neste ambiente.'
        : 'SMTP nao configurado.'
    );
  } else if (!emailDeliveryHealth.reachable) {
    warnings.push(`SMTP configurado, mas indisponivel. ${emailDeliveryHealth.reason || ''}`.trim());
  }

  let companiesCount = 0;
  if (schema.companies) {
    const { rows: countRows } = await query('SELECT COUNT(*)::int AS count FROM companies');
    companiesCount = Number(countRows[0]?.count ?? 0);
    if (companiesCount === 0) {
      warnings.push('Banco conectado, mas sem empresas cadastradas.');
    }
  }

  console.log('Resumo:');
  console.log(`  PostgreSQL conectado: ${connected ? 'sim' : 'nao'}`);
  console.log(`  Schema base pronto: ${baseSchemaReady ? 'sim' : 'nao'}`);
  console.log(`  Schema multi-tenant pronto: ${platformSchemaReady ? 'sim' : 'nao'}`);
  console.log(`  JWT configurado: ${jwtConfigured ? 'sim' : 'nao'}`);
  console.log(`  SMTP configurado: ${emailDeliveryHealth.configured ? 'sim' : 'nao'}`);
  console.log(`  SMTP acessivel: ${emailDeliveryHealth.reachable ? 'sim' : 'nao'}`);
  console.log(`  FRONTEND_URL definido: ${frontendUrlConfigured ? 'sim' : 'nao'}`);
  console.log(`  Tabela de reset de senha: ${passwordResetTableReady ? 'sim' : 'nao'}`);
  console.log(`  Fluxo de reset de senha: ${passwordResetReady ? 'pronto' : 'pendente'}`);
  console.log(`  Empresas cadastradas: ${companiesCount}`);
  console.log('');

  const errorBlock = formatList('Erros:', errors);
  const warningBlock = formatList('Avisos:', warnings);

  if (errorBlock) {
    console.log(errorBlock);
  }

  if (warningBlock) {
    console.log(warningBlock);
  }

  if (errors.length === 0) {
    console.log('Ambiente verificado. Voce pode iniciar o sistema com `npm run dev:full`.\n');
    process.exit(0);
  }

  console.log('Configuracao incompleta. Execute as migracoes antes de iniciar o projeto.\n');
  process.exit(1);
};

void checkSetup();
