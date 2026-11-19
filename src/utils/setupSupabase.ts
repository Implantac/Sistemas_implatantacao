export {
  checkDatabaseSetup as checkSupabaseSetup,
  getSetupInstructions,
  type SetupStatus,
} from './setupDatabase';

import { checkDatabaseSetup, getSetupInstructions } from './setupDatabase';

export const testSupabaseConnection = async (): Promise<{
  success: boolean;
  message: string;
}> => {
  const status = await checkDatabaseSetup();
  return {
    success: status.connected,
    message: status.connected
      ? 'Conexao com PostgreSQL estabelecida com sucesso'
      : status.errors[0] || 'Falha ao conectar no PostgreSQL'
  };
};

export const formatSetupReport = (status: Awaited<ReturnType<typeof checkDatabaseSetup>>): string => {
  const lines: string[] = [];

  lines.push('============================================================');
  lines.push('RELATORIO DE CONFIGURACAO DO POSTGRESQL');
  lines.push('============================================================');
  lines.push('');
  lines.push(`Conectado: ${status.connected ? 'sim' : 'nao'}`);
  lines.push(`Tabelas principais: ${status.tablesExist ? 'ok' : 'pendente'}`);
  lines.push(`Possui dados: ${status.hasData ? 'sim' : 'nao'}`);
  lines.push(`JWT configurado: ${status.jwtConfigured ? 'sim' : 'nao'}`);
  lines.push(`SMTP configurado: ${status.smtpConfigured ? 'sim' : 'nao'}`);
  lines.push(`SMTP acessivel: ${status.smtpReachable ? 'sim' : 'nao'}`);
  lines.push(`Frontend URL definida: ${status.frontendUrlConfigured ? 'sim' : 'nao'}`);
  lines.push(`Reset de senha pronto: ${status.passwordResetTableExists ? 'sim' : 'nao'}`);
  lines.push('');

  if (status.errors.length > 0) {
    lines.push('Erros:');
    status.errors.forEach((error) => lines.push(`  - ${error}`));
    lines.push('');
  }

  if (status.warnings.length > 0) {
    lines.push('Avisos:');
    status.warnings.forEach((warning) => lines.push(`  - ${warning}`));
    lines.push('');
  }

  lines.push(...getSetupInstructions(status));

  return lines.join('\n');
};
