# Prisma Schema Fix Plan - PDV Project

Current Working Dir: c:/xampp/htdocs/implantacao/project (but PDV project is at C:/xampp/htdocs/pdv)

## Approved Plan Steps:
- [ ] **Step 1**: User provides contents of `C:\xampp\htdocs\pdv\prisma\schema.prisma`
- [ ] **Step 2**: Create local copy or edit plan with exact diff replacements
- [ ] **Step 3**: Remove duplicate `LoteConsignado` model (line 457+)
- [ ] **Step 4**: Remove all `MovimentacaoEstoque[]` references (4 locations)
- [ ] **Step 5**: User applies edits to PDV project schema.prisma
- [ ] **Step 6**: User runs: `cd C:\xampp\htdocs\pdv && npx prisma validate`
- [ ] **Step 7**: User runs: `npx prisma migrate dev --name fix-consignados-schema`
- [ ] **Step 8**: User runs: `npx prisma generate`
- [ ] **Step 9**: Test API: `curl http://localhost:3001/api/consignados`
- [ ] **Step 10**: Mark complete

## Commands for PDV Project:
```powershell
cd C:\xampp\htdocs\pdv
npx prisma validate
npx prisma migrate dev --name fix-consignados-schema
npx prisma generate
npm run dev  # or restart server
```

**Status**: [x] Step 1 complete - TODO.md updated. Waiting for user to provide `C:\xampp\htdocs\pdv\prisma\schema.prisma` contents or apply fixes manually using the exact steps above.

