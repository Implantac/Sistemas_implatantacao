import React, { useState } from 'react';
import type { ProjectExecutionWorkspace } from '../../types';
import { Card } from '../common/Card';

const phaseLabels: Record<string, string> = {pending:'Pendente', in_progress:'Em andamento', blocked:'Bloqueada', completed:'Concluída'};

/** Internal preview only. It does not create a document, share data, or change the project. */
export const SupportHandoffPreview: React.FC<{workspace:ProjectExecutionWorkspace}> = ({workspace}) => {
  const [open, setOpen] = useState(false);
  const pendingTasks = workspace.tasks.filter(task => task.status !== 'completed');
  const required = workspace.checklist.filter(item => item.isRequired && !item.isCompleted);
  const scheduled = workspace.trainings.filter(training => training.status === 'scheduled');
  const finished = workspace.trainings.filter(training => training.status === 'completed');
  const cancelled = workspace.trainings.filter(training => training.status === 'cancelled');

  return <Card className="border border-gray-200 dark:border-gray-700">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h4 className="text-lg font-semibold text-gray-900 dark:text-white">Passagem para suporte</h4>
        <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">Resumo interno para conferência da implantação.</p>
      </div>
      <button type="button" aria-expanded={open} onClick={()=>setOpen(!open)} className="rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-gray-600">
        {open ? 'Fechar resumo de passagem' : 'Visualizar resumo de passagem'}
      </button>
    </div>
    {open && <div className="mt-4 space-y-4 text-sm text-gray-800 dark:text-gray-200" aria-label="Resumo interno de passagem ao suporte">
      <p>Prévia somente dos dados carregados neste projeto. Não cria documento, não compartilha com o suporte, não registra aceite e não encerra a implantação. Recarregue o projeto para atualizar.</p>
      <p><strong>Projeto:</strong> {workspace.project.name}</p>
      <div>
        <h5 className="font-semibold">Fases e aceite registrado</h5>
        {workspace.phases.length === 0 ? <p>Nenhuma fase no workspace carregado.</p> : <ul className="mt-1 space-y-1">{workspace.phases.map(phase => <li key={phase.id}>
          {phase.phaseOrder}. {phase.name} — {phaseLabels[phase.status] || 'Status indisponível'} — {phase.clientApprovalStatus === 'approved' && phase.clientApprovalVerified === true ? 'aceite registrado e verificado' : 'aceite não confirmado'}
        </li>)}</ul>}
      </div>
      <div>
        <h5 className="font-semibold">Pendências no workspace carregado</h5>
        <p>{pendingTasks.length} tarefa(s) não concluída(s); {required.length} item(ns) obrigatório(s) de checklist não concluído(s).</p>
        {pendingTasks.length > 0 && <ul className="mt-1 max-h-40 list-inside list-disc space-y-1 overflow-auto">{pendingTasks.map(task=><li key={task.id}>{task.title}</li>)}</ul>}
      </div>
      <p>Treinamentos: {scheduled.length} agendado(s), {finished.length} concluído(s), {cancelled.length} cancelado(s).</p>
      <p>Visitas, documentos, chamados e outras obrigações não são avaliados neste resumo. A ausência de pendências aqui não comprova que o projeto esteja pronto para passagem.</p>
    </div>}
  </Card>;
};
