@echo off
echo Criando banco PostgreSQL para ERP...
set PGPASSWORD=postgres
"C:\Program Files\PostgreSQL\17\bin\createdb.exe" -U postgres implantacao
if %errorlevel% neq 0 (
  echo ERRO: Falha ao criar banco. Verifique se PostgreSQL esta rodando e senha e 'postgres'.
  pause
  exit /b 1
)
echo Banco 'implantacao' criado!
echo Executando migrações...
npm run pg:migrate
if %errorlevel% neq 0 (
  echo ERRO nas migrações.
  pause
  exit /b 1
)
echo Migrações OK!
echo Popular dados teste...
npx tsx src/scripts/seedDatabase.ts
echo ✅ Setup completo! Rode 'npm run dev:full' e acesse localhost:5175
pause
