import { supabase } from '../lib/supabase';

export interface SetupStatus {
  connected: boolean;
  tablesExist: boolean;
  hasData: boolean;
  errors: string[];
  warnings: string[];
}

export const checkSupabaseSetup = async (): Promise<SetupStatus> => {
  const status: SetupStatus = {
    connected: false,
    tablesExist: false,
    hasData: false,
    errors: [],
    warnings: []
  };

  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
  const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

  if (!supabaseUrl || supabaseUrl.includes('placeholder') || supabaseUrl.includes('xxx')) {
    status.errors.push('VITE_SUPABASE_URL não configurada corretamente no arquivo .env');
    return status;
  }

  if (!supabaseKey || supabaseKey === 'placeholder-key' || supabaseKey.length < 100) {
    status.errors.push('VITE_SUPABASE_ANON_KEY não configurada corretamente no arquivo .env');
    return status;
  }

  try {
    const { error: connectionError } = await supabase
      .from('companies')
      .select('count', { count: 'exact', head: true });

    if (connectionError) {
      if (connectionError.message.includes('relation') || connectionError.message.includes('does not exist')) {
        status.errors.push('Tabelas não encontradas. Execute as migrações SQL no Supabase Dashboard.');
        return status;
      }
      status.errors.push(`Erro de conexão: ${connectionError.message}`);
      return status;
    }

    status.connected = true;
    status.tablesExist = true;

    const requiredTables = [
      'companies',
      'users',
      'projects',
      'tasks',
      'risks',
      'messages',
      'notifications'
    ];

    for (const table of requiredTables) {
      const { error } = await supabase
        .from(table)
        .select('count', { count: 'exact', head: true });

      if (error) {
        status.warnings.push(`Tabela '${table}' pode estar ausente ou inacessível`);
      }
    }

    const { count } = await supabase
      .from('companies')
      .select('*', { count: 'exact', head: true });

    status.hasData = (count ?? 0) > 0;

    if (!status.hasData) {
      status.warnings.push('Banco de dados vazio. Considere popular com dados iniciais.');
    }

  } catch (error) {
    status.errors.push(`Erro inesperado: ${error instanceof Error ? error.message : 'Desconhecido'}`);
  }

  return status;
};

export const testSupabaseConnection = async (): Promise<{
  success: boolean;
  message: string;
  latency?: number;
}> => {
  const startTime = performance.now();

  try {
    const { error } = await supabase
      .from('companies')
      .select('id')
      .limit(1);

    const latency = Math.round(performance.now() - startTime);

    if (error) {
      return {
        success: false,
        message: `Falha na conexão: ${error.message}`,
        latency
      };
    }

    return {
      success: true,
      message: 'Conexão estabelecida com sucesso',
      latency
    };
  } catch (error) {
    return {
      success: false,
      message: error instanceof Error ? error.message : 'Erro desconhecido'
    };
  }
};

export const getSetupInstructions = (status: SetupStatus): string[] => {
  const instructions: string[] = [];

  if (status.errors.length === 0 && status.connected && status.tablesExist) {
    instructions.push('✅ Supabase configurado corretamente!');

    if (!status.hasData) {
      instructions.push('💡 Dica: Você pode começar criando sua primeira empresa.');
    }

    return instructions;
  }

  instructions.push('📋 Passos para configurar o Supabase:');
  instructions.push('');

  if (status.errors.some(e => e.includes('VITE_SUPABASE_URL'))) {
    instructions.push('1️⃣ Configure a URL do Supabase:');
    instructions.push('   • Acesse https://supabase.com/dashboard');
    instructions.push('   • Crie um novo projeto (ou selecione existente)');
    instructions.push('   • Vá em Settings → API');
    instructions.push('   • Copie a "Project URL"');
    instructions.push('   • Cole no arquivo .env como VITE_SUPABASE_URL');
    instructions.push('');
  }

  if (status.errors.some(e => e.includes('VITE_SUPABASE_ANON_KEY'))) {
    instructions.push('2️⃣ Configure a chave de API:');
    instructions.push('   • Na mesma página (Settings → API)');
    instructions.push('   • Copie a "anon" / "public" key');
    instructions.push('   • Cole no arquivo .env como VITE_SUPABASE_ANON_KEY');
    instructions.push('');
  }

  if (status.errors.some(e => e.includes('migrações'))) {
    instructions.push('3️⃣ Execute as migrações SQL:');
    instructions.push('   • No Dashboard do Supabase, vá em SQL Editor');
    instructions.push('   • Execute os 3 arquivos em supabase/migrations/');
    instructions.push('   • Ordem: 20251013121204, 20251013125347, 20251013133758');
    instructions.push('');
  }

  instructions.push('📚 Documentação completa em: SUPABASE_SETUP.md');

  return instructions;
};

export const formatSetupReport = (status: SetupStatus): string => {
  const lines: string[] = [];

  lines.push('='.repeat(60));
  lines.push('RELATÓRIO DE CONFIGURAÇÃO DO SUPABASE');
  lines.push('='.repeat(60));
  lines.push('');

  lines.push('Status:');
  lines.push(`  Conectado: ${status.connected ? '✅' : '❌'}`);
  lines.push(`  Tabelas criadas: ${status.tablesExist ? '✅' : '❌'}`);
  lines.push(`  Possui dados: ${status.hasData ? '✅' : '⚠️  Não'}`);
  lines.push('');

  if (status.errors.length > 0) {
    lines.push('❌ Erros:');
    status.errors.forEach(error => {
      lines.push(`  • ${error}`);
    });
    lines.push('');
  }

  if (status.warnings.length > 0) {
    lines.push('⚠️  Avisos:');
    status.warnings.forEach(warning => {
      lines.push(`  • ${warning}`);
    });
    lines.push('');
  }

  lines.push('='.repeat(60));
  lines.push('');

  const instructions = getSetupInstructions(status);
  lines.push(...instructions);

  return lines.join('\n');
};
