export type SetupStatus = {
  connected: boolean;
  tablesExist: boolean;
  hasData: boolean;
  jwtConfigured: boolean;
  smtpConfigured: boolean;
  smtpReachable: boolean;
  frontendUrlConfigured: boolean;
  passwordResetTableExists: boolean;
  passwordResetLocalFallback: boolean;
  errors: string[];
  warnings: string[];
};

const buildUnavailableStatus = (error: string): SetupStatus => ({
  connected: false,
  tablesExist: false,
  hasData: false,
  jwtConfigured: false,
  smtpConfigured: false,
  smtpReachable: false,
  frontendUrlConfigured: false,
  passwordResetTableExists: false,
  passwordResetLocalFallback: false,
  errors: [error],
  warnings: []
});

export const checkDatabaseSetup = async (): Promise<SetupStatus> => {
  try {
    const token = localStorage.getItem('authToken');
    const headers = new Headers();
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }

    const res = await fetch('/api/setup/status', { headers });
    if (!res.ok) {
      if (res.status === 401) {
        return buildUnavailableStatus('Sessão inválida para consultar setup. Faça login novamente.');
      }

      if (res.status === 403) {
        return buildUnavailableStatus('Seu perfil não possui permissão para acessar o setup do banco.');
      }

      return buildUnavailableStatus('Falha ao consultar o servidor de setup');
    }

    const data = await res.json();

    return {
      connected: !!data.connected,
      tablesExist: !!data.tablesExist,
      hasData: !!data.hasData,
      jwtConfigured: !!data.jwtConfigured,
      smtpConfigured: !!data.smtpConfigured,
      smtpReachable: !!data.smtpReachable,
      frontendUrlConfigured: !!data.frontendUrlConfigured,
      passwordResetTableExists: !!data.passwordResetTableExists,
      passwordResetLocalFallback: !!data.passwordResetLocalFallback,
      errors: data.errors || [],
      warnings: data.warnings || []
    } as SetupStatus;
  } catch (error: any) {
    return buildUnavailableStatus(error?.message || String(error));
  }
};

export const getSetupInstructions = (status: SetupStatus): string[] => {
  const instructions: string[] = [];
  let step = 1;
  const addStep = (message: string) => {
    instructions.push(`${step++}. ${message}`);
  };

  if (!status.connected) {
    addStep('Garanta que o PostgreSQL esteja em execução.');
    addStep('Suba a instancia local dedicada: `npm run db:up`.');
    addStep("Configure as variáveis de ambiente no arquivo '.env':");
    instructions.push('   DB_HOST=localhost');
    instructions.push('   DB_PORT=5440');
    instructions.push('   DB_NAME=implantacao');
    instructions.push('   DB_USER=implantacao');
    instructions.push('   DB_PASSWORD=<senha-forte-local>');
    addStep('Execute o bootstrap do schema: `npm run db:bootstrap`.');
    addStep('Reinicie o servidor de desenvolvimento.');
  }

  if (!status.tablesExist) {
    addStep('Execute o bootstrap do banco: `npm run db:bootstrap`.');
  }

  if (status.connected && status.tablesExist && !status.hasData) {
    addStep('Para popular dados de exemplo: `npm run seed`.');
  }

  if (status.connected && !status.passwordResetTableExists) {
    addStep('Aplique as migrações do fluxo de recuperação de senha: `npm run pg:migrate`.');
  }

  if (!status.jwtConfigured) {
    addStep('Defina `JWT_SECRET` no `.env` com pelo menos 64 caracteres aleatorios.');
  }

  if (!status.frontendUrlConfigured) {
    addStep('Defina `FRONTEND_URL=http://localhost:5175` para links externos e emails consistentes.');
  }

  if (!status.smtpConfigured) {
    addStep(
      status.passwordResetLocalFallback
        ? 'Configure SMTP_HOST/SMTP_PORT/SMTP_USER/SMTP_PASS/FROM_EMAIL para trocar o reset de senha do modo local para email real.'
        : 'Configure SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, FROM_EMAIL e SMTP_FROM_NAME para habilitar o envio de emails.'
    );
  } else if (!status.smtpReachable) {
    addStep('Suba ou corrija o servidor SMTP configurado. No ambiente local, `npm run db:up` também inicia o Mailpit em `http://localhost:8025`.');
  }

  if (instructions.length === 0) {
    instructions.push('Configuração OK. Você pode começar a usar o sistema.');
  }

  return instructions;
};

export default {};
