$ErrorActionPreference = "Continue"
Set-Location -LiteralPath 'c:\xampp\htdocs\implantacao\project'
npx tsx src/server.ts 2>&1
