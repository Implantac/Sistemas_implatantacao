# Restore Sidebar Menus - TODO

## Plan
1. [x] Update menu.config.ts - Add all missing menu items and icons
2. [x] Update App.tsx - Add routes for all new sections
3. [x] Test the changes

## Missing Menus to Add:
- automation (Automação) ✅
- performance (Desempenho) ✅
- insights (Insights de IA) ✅
- timeline (Linha do Tempo) ✅
- chat (Chat da Equipe) ✅
- data (Importação/Exportação) ✅
- setup (Configuração) ✅
- charts (Gráficos Avançados) ✅

## Updates Made:
- Updated menu.config.ts to show "Ferramentas" menu to consultant role in addition to admin_saas and project_manager
- All menu items were already defined in menu.config.ts
- All routes were already mapped in App.tsx
- All components already exist
- Added "Criar agendamento de visita" option in TrainingForm
- TrainingManagement now creates a visit automatically when createVisit is enabled
- **NEW**: Added automatic task creation when createTask is enabled
- **NEW**: Added automatic calendar event creation when createCalendarEvent is enabled

## Files Edited:
- src/components/layout/menu.config.ts
- src/types/index.ts
- src/components/training/TrainingForm.tsx
- src/components/training/TrainingManagement.tsx

## Automatic Creation Features:
When creating a new training module, the following can be automatically created:
1. ✅ **Tarefa** - Creates a task in the task management system
2. ✅ **Evento na Agenda** - Creates an event in the calendar (stored in localStorage)
3. ✅ **Visita** - Creates a visit appointment in the visits system
