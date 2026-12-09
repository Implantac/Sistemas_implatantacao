import { checkDatabaseConnection, query } from '../lib/database';

const checkDatabase = async () => {
  console.log('\n🔍 Verificando conexão com PostgreSQL...\n');

  const isConnected = await checkDatabaseConnection();

  if (!isConnected) {
    console.log('❌ Falha na conexão com o banco de dados PostgreSQL');
    console.log('Verifique se:');
    console.log('1. PostgreSQL está rodando');
    console.log('2. A senha do usuário postgres está correta');
    console.log('3. O banco erp_multi_tenant foi criado');
    process.exit(1);
  }

  console.log('✅ Conectado ao PostgreSQL com sucesso!');

  console.log('\n📊 Verificando dados no banco...\n');

  try {
    const companies = await query('SELECT COUNT(*)::int as count FROM companies');
    console.log(`🏢 Empresas: ${companies.rows[0]?.count || 0}`);

    const users = await query('SELECT COUNT(*)::int as count FROM users');
    console.log(`👥 Usuários: ${users.rows[0]?.count || 0}`);

    const projects = await query('SELECT COUNT(*)::int as count FROM projects');
    console.log(`📋 Projetos: ${projects.rows[0]?.count || 0}`);

    const tasks = await query('SELECT COUNT(*)::int as count FROM tasks');
    console.log(`✅ Tarefas: ${tasks.rows[0]?.count || 0}`);

    if ((companies.rows[0]?.count || 0) > 0) {
      console.log('\n✅ Banco de dados populado com dados de exemplo!');
    } else {
      console.log('\n⚠️  Banco de dados vazio. Considere executar o seed de dados.');
    }

    console.log('\n🎉 Tudo pronto! O projeto está configurado para usar PostgreSQL.');

  } catch (error) {
    console.error('❌ Erro ao verificar dados:', error);
    process.exit(1);
  }
};

checkDatabase();

