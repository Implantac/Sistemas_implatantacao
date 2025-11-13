import { checkSupabaseSetup, formatSetupReport } from '../utils/setupSupabase';

const checkSetup = async () => {
  console.log('\n🔍 Verificando configuração do Supabase...\n');

  const status = await checkSupabaseSetup();
  const report = formatSetupReport(status);

  console.log(report);

  if (status.connected && status.tablesExist) {
    console.log('\n✅ Tudo pronto! Você pode iniciar o servidor com: npm run dev\n');
    process.exit(0);
  } else {
    console.log('\n❌ Configuração incompleta. Siga as instruções acima.\n');
    process.exit(1);
  }
};

checkSetup();
