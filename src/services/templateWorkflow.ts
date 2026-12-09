import { randomUUID } from 'crypto';
import type { PoolClient } from 'pg';
import { PhaseConflict } from './phaseWorkflow';

class TemplateInputError extends Error { statusCode = 400; }
type TemplateTask = {
  methodologyPhaseId: string | null; phaseName: string; title: string; description: string | null;
  priority: string; trainingPayload: Record<string, unknown>; checklistPayload: Array<{title: string; description: string | null}>;
  estimatedHours: number; sequence: number;
};
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const text = (value: unknown, label: string, max = 200) => {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > max) throw new TemplateInputError(`${label} deve conter de 1 a ${max} caracteres.`);
  return value.trim();
};
const optionalText = (value: unknown, label: string, max = 2000) => value == null || value === '' ? null : text(value, label, max);

export function normalizeTemplateTasks(input: unknown): TemplateTask[] {
  if (!Array.isArray(input) || input.length < 1 || input.length > 200) throw new TemplateInputError('Informe de 1 a 200 tarefas no template.');
  const taskKeys = new Set<string>(), checklistKeys = new Set<string>();
  const phaseRefs = new Map<string, string | null>();
  let checklistTotal = 0;
  return input.map((item: any, index) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) throw new TemplateInputError('Tarefa de template invalida.');
    const phaseName = text(item.phaseName, 'Nome da fase');
    const title = text(item.title, 'Titulo da tarefa');
    const phaseKey = phaseName.toLocaleLowerCase('pt-BR');
    const taskKey = JSON.stringify([phaseKey, title.toLocaleLowerCase('pt-BR')]);
    if (taskKeys.has(taskKey)) throw new TemplateInputError('Titulos de tarefas duplicados na mesma fase.');
    taskKeys.add(taskKey);
    const methodId = item.methodologyPhaseId || null;
    if (methodId !== null && (typeof methodId !== 'string' || !uuid.test(methodId))) throw new TemplateInputError('Fase de metodologia invalida.');
    if (phaseRefs.has(phaseKey) && phaseRefs.get(phaseKey) !== methodId) throw new TemplateInputError('A mesma fase nao pode ter vinculos de metodologia diferentes.');
    phaseRefs.set(phaseKey,methodId);
    if (phaseRefs.size > 100) throw new TemplateInputError('Template pode ter no maximo 100 fases.');
    const priority = item.priority || 'medium';
    if (!['low','medium','high','critical'].includes(priority)) throw new TemplateInputError('Prioridade de tarefa invalida.');
    const hours = item.estimatedHours == null || item.estimatedHours === '' ? 0 : Number(item.estimatedHours);
    if (!Number.isFinite(hours) || hours < 0 || hours > 10000) throw new TemplateInputError('Horas estimadas devem estar entre 0 e 10000.');
    const sequence = item.sequence == null ? index + 1 : Number(item.sequence);
    if (!Number.isInteger(sequence) || sequence < 0 || sequence > 100000) throw new TemplateInputError('Sequencia de tarefa invalida.');
    const training = item.trainingPayload ?? {};
    if (!training || typeof training !== 'object' || Array.isArray(training) || Object.keys(training).length) {
      throw new TemplateInputError('Criacao automatica de treinamentos pelo template ainda nao esta disponivel.');
    }
    const checklist = item.checklistPayload ?? [];
    if (!Array.isArray(checklist) || checklist.length > 100) throw new TemplateInputError('Checklist do template invalido.');
    checklistTotal += checklist.length;
    if (checklistTotal > 500) throw new TemplateInputError('Template pode ter no maximo 500 itens de checklist.');
    const checklistPayload = checklist.map((entry: any) => {
      if (typeof entry !== 'string' && (!entry || typeof entry !== 'object' || Array.isArray(entry))) throw new TemplateInputError('Item de checklist invalido.');
      if (typeof entry === 'object' && entry.isRequired != null && entry.isRequired !== true) throw new TemplateInputError('Checklist opcional no template ainda nao e suportado.');
      const itemTitle = text(typeof entry === 'string' ? entry : entry.title, 'Titulo do checklist');
      const itemKey = JSON.stringify([phaseKey,itemTitle.toLocaleLowerCase('pt-BR')]);
      if (checklistKeys.has(itemKey)) throw new TemplateInputError('Titulos de checklist duplicados na mesma fase.');
      checklistKeys.add(itemKey);
      return { title: itemTitle, description: typeof entry === 'string' ? null : optionalText(entry.description,'Descricao do checklist') };
    });
    return { methodologyPhaseId: methodId, phaseName, title, description: optionalText(item.description,'Descricao da tarefa'), priority,
      trainingPayload: {}, checklistPayload, estimatedHours: hours, sequence };
  });
}

async function validateMethodologyReferences(db: PoolClient, organizationId: string, methodologyId: string | null, tasks: TemplateTask[]) {
  if (methodologyId) {
    if (!uuid.test(methodologyId)) throw new TemplateInputError('Metodologia invalida.');
    const { rows } = await db.query('SELECT id FROM implementation_methodologies WHERE id=$1 AND organization_id=$2', [methodologyId,organizationId]);
    if (!rows.length) throw new TemplateInputError('Metodologia nao pertence a organizacao.');
  }
  const ids = [...new Set(tasks.map(task => task.methodologyPhaseId).filter((id): id is string => !!id))];
  if (!ids.length) return;
  if (!methodologyId) throw new TemplateInputError('Informe a metodologia das fases vinculadas.');
  const { rows } = await db.query('SELECT id FROM methodology_phases WHERE id=ANY($1::uuid[]) AND organization_id=$2 AND methodology_id=$3',[ids,organizationId,methodologyId]);
  if (rows.length !== ids.length) throw new TemplateInputError('Fase nao pertence a metodologia e organizacao informadas.');
}

export async function createTemplateWithTasks(db: PoolClient, organizationId: string, userId: string, body: any) {
  const name = text(body.name,'Nome do template'), category = text(body.category || 'geral','Categoria');
  const methodologyId = body.methodologyId || null;
  if (methodologyId !== null && typeof methodologyId !== 'string') throw new TemplateInputError('Metodologia invalida.');
  const tasks = normalizeTemplateTasks(body.tasks);
  await validateMethodologyReferences(db,organizationId,methodologyId,tasks);
  const id = randomUUID();
  const { rows } = await db.query(`INSERT INTO implementation_templates(id,organization_id,methodology_id,name,category,description,system_name,is_active,created_by)
    VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id,organization_id AS "organizationId",methodology_id AS "methodologyId",name,category,description,
    system_name AS "systemName",is_active AS "isActive",created_by AS "createdBy",created_at AS "createdAt",updated_at AS "updatedAt"`,
    [id,organizationId,methodologyId,name,category,optionalText(body.description,'Descricao'),optionalText(body.systemName,'Sistema',200),body.isActive !== false,userId]);
  const stored = [];
  for (const task of tasks) {
    const { rows: taskRows } = await db.query(`INSERT INTO template_phase_tasks(id,template_id,organization_id,methodology_phase_id,phase_name,title,description,priority,training_payload,checklist_payload,estimated_hours,sequence)
      VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb,$10::jsonb,$11,$12)
      RETURNING id,template_id AS "templateId",organization_id AS "organizationId",methodology_phase_id AS "methodologyPhaseId",phase_name AS "phaseName",title,description,priority,training_payload AS "trainingPayload",checklist_payload AS "checklistPayload",estimated_hours AS "estimatedHours",sequence,created_at AS "createdAt"`,
      [randomUUID(),id,organizationId,task.methodologyPhaseId,task.phaseName,task.title,task.description,task.priority,JSON.stringify(task.trainingPayload),JSON.stringify(task.checklistPayload),task.estimatedHours,task.sequence]);
    stored.push(taskRows[0]);
  }
  return {...rows[0],tasks:stored};
}

export async function applyProjectTemplate(db: PoolClient, projectId: string, requestedTemplateId: unknown, userId: string) {
  const { rows: projectRows } = await db.query('SELECT id,organization_id,client_id,template_id,methodology_id,status,phases FROM projects WHERE id=$1 FOR UPDATE',[projectId]);
  const project = projectRows[0];
  if (!project) throw new PhaseConflict('Projeto nao encontrado.');
  if (['completed','cancelled','archived'].includes(project.status)) throw new PhaseConflict('Nao e possivel aplicar template a projeto encerrado.');
  const templateId = requestedTemplateId || project.template_id;
  if (typeof templateId !== 'string' || !uuid.test(templateId)) throw new TemplateInputError('Informe um template valido.');
  const prior = await db.query('SELECT template_id,phase_count,task_count,checklist_count FROM project_template_bootstraps WHERE project_id=$1',[projectId]);
  if (prior.rows[0]) {
    if (String(prior.rows[0].template_id) !== templateId) throw new PhaseConflict('Projeto ja possui um template aplicado; substituicao automatica indisponivel.');
    if (String(project.template_id || '') !== String(prior.rows[0].template_id)) throw new PhaseConflict('Vinculo do template divergente; requer revisao manual.');
    return { state: 'already_applied', phaseCount: prior.rows[0].phase_count, taskCount: prior.rows[0].task_count, checklistCount: prior.rows[0].checklist_count };
  }
  const { rows: templateRows } = await db.query('SELECT id,organization_id,methodology_id,is_active FROM implementation_templates WHERE id=$1 AND organization_id=$2 FOR SHARE',[templateId,project.organization_id]);
  const template = templateRows[0];
  if (!template) throw new PhaseConflict('Template nao encontrado na organizacao do projeto.');
  if (!template.is_active) throw new PhaseConflict('Template inativo nao pode ser aplicado.');
  if (project.methodology_id && template.methodology_id && String(project.methodology_id) !== String(template.methodology_id)) throw new PhaseConflict('Metodologia do template difere da metodologia do projeto.');
  if (project.phases !== null && (!Array.isArray(project.phases) || project.phases.length > 0)) throw new PhaseConflict('Projeto possui fases legadas; revise antes de aplicar template.');
  const occupied = await db.query(`SELECT EXISTS(SELECT 1 FROM project_phases WHERE project_id=$1)
    OR EXISTS(SELECT 1 FROM tasks WHERE project_id=$1) OR EXISTS(SELECT 1 FROM project_checklists WHERE project_id=$1)
    OR EXISTS(SELECT 1 FROM trainings WHERE project_id=$1) AS occupied`,[projectId]);
  if (occupied.rows[0].occupied) throw new PhaseConflict('Projeto ja possui estrutura operacional; aplicacao automatica requer projeto sem fases, tarefas, checklist e treinamentos.');
  const { rows: source } = await db.query(`SELECT organization_id AS "organizationId",methodology_phase_id AS "methodologyPhaseId",phase_name AS "phaseName",title,description,priority,
    training_payload AS "trainingPayload",checklist_payload AS "checklistPayload",estimated_hours AS "estimatedHours",sequence
    FROM template_phase_tasks WHERE template_id=$1 ORDER BY sequence,created_at,id`,[templateId]);
  if (!source.length) throw new PhaseConflict('Template sem tarefas; nenhuma estrutura foi criada.');
  if (source.some(row => String(row.organizationId) !== String(project.organization_id))) throw new PhaseConflict('Template possui tarefas de outra organizacao.');
  let tasks: TemplateTask[];
  try { tasks = normalizeTemplateTasks(source); await validateMethodologyReferences(db,project.organization_id,template.methodology_id,tasks); }
  catch (error) { if (error instanceof TemplateInputError) throw new PhaseConflict(`Template inconsistente: ${error.message}`); throw error; }
  const phases = new Map<string,string>(); let checklistCount = 0;
  for (const task of tasks) {
    const key = task.phaseName.toLocaleLowerCase('pt-BR');
    let phaseId = phases.get(key);
    if (!phaseId) {
      phaseId = randomUUID(); phases.set(key,phaseId);
      await db.query(`INSERT INTO project_phases(id,organization_id,project_id,methodology_phase_id,name,description,phase_order,status,progress_percentual,guide_steps)
        VALUES($1,$2,$3,$4,$5,$6,$7,'pending',0,'[]'::jsonb)`,
        [phaseId,project.organization_id,projectId,task.methodologyPhaseId,task.phaseName,`Fase criada a partir do template ${templateId}`,phases.size - 1]);
    }
    await db.query(`INSERT INTO tasks(id,organization_id,client_id,title,description,status,priority,reporter_id,due_date,project_id,phase_id,task_order,estimated_hours,actual_hours,progress,tags,attachments)
      VALUES($1,$2,$3,$4,COALESCE($5,''),'pending',$6,$7,CURRENT_DATE + INTERVAL '7 days',$8,$9,$10,$11,0,0,'[]'::jsonb,'[]'::jsonb)`,
      [randomUUID(),project.organization_id,project.client_id,task.title,task.description,task.priority,userId,projectId,phaseId,task.sequence,task.estimatedHours]);
    for (const item of task.checklistPayload) {
      await db.query('INSERT INTO project_checklists(id,organization_id,project_id,project_phase_id,title,description,is_required) VALUES($1,$2,$3,$4,$5,$6,true)',
        [randomUUID(),project.organization_id,projectId,phaseId,item.title,item.description]); checklistCount++;
    }
  }
  await db.query('UPDATE projects SET template_id=$1,updated_at=NOW() WHERE id=$2',[templateId,projectId]);
  await db.query('INSERT INTO project_template_bootstraps(project_id,organization_id,template_id,applied_by,phase_count,task_count,checklist_count) VALUES($1,$2,$3,$4,$5,$6,$7)',
    [projectId,project.organization_id,templateId,userId,phases.size,tasks.length,checklistCount]);
  await db.query(`INSERT INTO project_phase_history(id,organization_id,project_id,project_phase_id,user_id,action,description,metadata)
    VALUES($1,$2,$3,NULL,$4,'template_applied','Template aplicado ao projeto.',$5::jsonb)`,
    [randomUUID(),project.organization_id,projectId,userId,JSON.stringify({templateId,phaseCount:phases.size,taskCount:tasks.length,checklistCount})]);
  return { state: 'applied', phaseCount: phases.size, taskCount: tasks.length, checklistCount };
}
