import React, { useEffect, useState } from 'react';
import type { OperationalDashboardMetrics } from '../../types';
import { api } from '../../services/api';
import { PlatformGuard } from './PlatformGuard';
import { Card } from '../common/Card';
import { Button } from '../common/Button';
import { Modal } from '../common/Modal';
import { ProjectExecutionWorkspaceView } from '../projects/ProjectExecutionWorkspace';
import { ExecutiveControlTowerPanel } from './ExecutiveControlTowerPanel';
import { NocOperationsPanel } from './NocOperationsPanel';
import { OperationalPlaybooksPanel } from './OperationalPlaybooksPanel';
import { OperationalAutomationQueuePanel } from './OperationalAutomationQueuePanel';

const cards = [
  ['activeProjects','Projetos não encerrados','Inclui projetos atrasados; exclui concluídos e cancelados.'],
  ['delayedProjects','Projetos atrasados','Status atrasado ou previsão anterior à data do banco.'],
  ['activeConsultants','Consultores ativos atribuídos','Consultores com atribuição a pelo menos um projeto visível.'],
  ['scheduledTrainings','Treinamentos agendados','Futuros ou de hoje, vinculados aos projetos visíveis.'],
  ['loggedHours','Horas registradas','Horas lançadas nos projetos visíveis, de toda a equipe.'],
  ['projectsNearGoLive','Previsões nos próximos 30 dias','Projetos não encerrados; a previsão não certifica prontidão.'],
  ['pendingChecklistItems','Itens de checklist pendentes','Todos os itens não concluídos dos projetos visíveis.'],
] as const;

type ProjectRow=OperationalDashboardMetrics['executiveProjects'][number];
export const OperationsDashboard: React.FC = () => <PlatformGuard title="Central de Implantação" description="Acompanhe os projetos aos quais você tem acesso.">{({organizationId})=><OperationsDashboardContent key={organizationId} organizationId={organizationId} />}</PlatformGuard>;

export const OperationsDashboardContent: React.FC<{organizationId:string}> = ({organizationId}) => {
  const [metrics,setMetrics]=useState<OperationalDashboardMetrics|null>(null);
  const [loading,setLoading]=useState(false);
  const [failed,setFailed]=useState(false);
  const [version,setVersion]=useState(0);
  const [selected,setSelected]=useState<ProjectRow|null>(null);
  useEffect(()=>{
    let active=true;
    setMetrics(null);setFailed(false);setLoading(true);setSelected(null);
    api.platform.getDashboardMetrics(organizationId).then(value=>{if(active)setMetrics(value);}).catch(()=>{if(active)setFailed(true);}).finally(()=>{if(active)setLoading(false);});
    return ()=>{active=false;};
  },[organizationId,version]);
  return <div className="space-y-6">
    <div className="flex flex-wrap items-end justify-between gap-4"><div><h1 className="text-3xl font-bold text-gray-900 dark:text-white">Central de Implantação</h1>
      <p className="mt-2 text-gray-600 dark:text-gray-300">{metrics?.fullAccess ? 'Indicadores de todos os projetos da organização.' : 'Indicadores dos projetos atribuídos a você.'} Dados sem vínculo a projeto não entram nessas contagens.</p></div>
      <Button variant="secondary" loading={loading} onClick={()=>setVersion(v=>v+1)}>Atualizar indicadores</Button></div>
    {loading && <p className="text-sm text-gray-500">Carregando indicadores…</p>}
    {failed && <p role="alert" className="text-sm text-red-700 dark:text-red-300">Não foi possível carregar os indicadores. Tente novamente.</p>}
    {metrics && <>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">{cards.map(([key,label,description])=><Card key={key}><p className="text-sm font-medium text-gray-600 dark:text-gray-300">{label}</p><p className="mt-2 text-3xl font-bold text-gray-900 dark:text-white">{Number(metrics[key]).toLocaleString('pt-BR',{maximumFractionDigits:2})}</p><p className="mt-2 text-xs text-gray-500 dark:text-gray-400">{description}</p></Card>)}</div>
      {metrics.fullAccess && <ExecutiveControlTowerPanel organizationId={organizationId} />}
      <Card><h2 className="text-xl font-bold text-gray-900 dark:text-white">Projetos recentes</h2><p className="mt-1 text-sm text-gray-500">Até oito projetos atualizados mais recentemente; contagens acima abrangem todos os projetos visíveis. Indicadores não certificam prontidão de fase ou homologação.</p>
        <div className="mt-4 grid gap-3 xl:grid-cols-2">{metrics.executiveProjects.map(project=><div key={project.projectId} className="rounded-2xl border border-gray-200 p-4 dark:border-gray-700">
          <h3 className="font-semibold text-gray-900 dark:text-white">{project.projectName}</h3><p className="mt-1 text-sm text-gray-600 dark:text-gray-300">Status: {project.projectStatus} · Progresso informado: {project.progressPercentual}%</p>
          <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">Fase: {project.currentPhaseName || 'Não informada'} · Tarefas atrasadas: {project.delayedTasks} · Bloqueadas: {project.blockedTasks} · Checklist pendente: {project.pendingChecklistItems} · Treinamentos agendados: {project.scheduledTrainings}</p>
          <div className="mt-3"><Button size="sm" variant="secondary" onClick={()=>setSelected(project)}>Abrir projeto</Button></div>
        </div>)}{metrics.executiveProjects.length===0 && <p className="text-sm text-gray-500">Nenhum projeto visível.</p>}</div>
      </Card>
      {metrics.fullAccess && <><Card><p className="text-sm text-gray-600 dark:text-gray-300">O relatório executivo diário está temporariamente indisponível: seus indicadores e classificações precisam de validação.</p></Card><OperationalAutomationQueuePanel organizationId={organizationId}/><NocOperationsPanel organizationId={organizationId}/><OperationalPlaybooksPanel organizationId={organizationId}/></>}
    </>}
    <Modal isOpen={!!selected} onClose={()=>setSelected(null)} title={selected?`Projeto: ${selected.projectName}`:'Projeto'} size="xl">{selected && <ProjectExecutionWorkspaceView projectId={selected.projectId} initialFocusedPhaseId={selected.currentPhaseId}/>}</Modal>
  </div>;
};
