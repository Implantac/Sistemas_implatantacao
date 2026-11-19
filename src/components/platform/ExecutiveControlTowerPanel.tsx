import React, { useCallback, useEffect, useState } from 'react';
import { Activity, RefreshCcw } from 'lucide-react';
import type { ExecutiveControlTowerSnapshot } from '../../types';
import { api } from '../../services/api';
import { Card } from '../common/Card';
import { Button } from '../common/Button';

interface ExecutiveControlTowerPanelProps { organizationId: string }

const metrics = [
  ['activeProjects', 'Projetos não encerrados', 'Status diferente de concluído ou cancelado.'],
  ['delayedProjects', 'Projetos atrasados', 'Não encerrados, com status atrasado ou previsão anterior a hoje.'],
  ['projectsWithoutForecast', 'Projetos sem previsão', 'Não encerrados e sem data de previsão.'],
  ['openTickets', 'Chamados em aberto', 'Status diferente de resolvido ou fechado.'],
  ['overdueTickets', 'Chamados com SLA vencido', 'Em aberto, com prazo de SLA informado e já vencido.'],
  ['ticketsWithoutSla', 'Chamados sem prazo de SLA', 'Em aberto e sem prazo de SLA informado.'],
  ['openBacklog', 'Itens de backlog em andamento', 'Itens ainda não em produção e não cancelados.'],
] as const;

export const ExecutiveControlTowerPanel: React.FC<ExecutiveControlTowerPanelProps> = ({ organizationId }) => {
  const [snapshot, setSnapshot] = useState<ExecutiveControlTowerSnapshot | null>(null);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [reload, setReload] = useState(0);
  const retry = useCallback(() => setReload(value => value + 1), []);

  useEffect(() => {
    let active = true;
    setSnapshot(null); setFailed(false); setLoading(true);
    api.platform.getExecutiveControlTower(organizationId).then(value => {
      if (active) setSnapshot(value);
    }).catch(() => { if (active) setFailed(true); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [organizationId, reload]);

  return <Card className="border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div><p className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300"><Activity size={18} /> BI executivo</p>
        <h2 className="mt-1 text-2xl font-bold text-gray-900 dark:text-white">Control Tower da software house</h2>
        <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">Contagens dos registros da organização; não são avaliação de saúde nem metas.</p>
      </div><Button variant="secondary" onClick={retry} loading={loading}><RefreshCcw size={16} /> Atualizar</Button>
    </div>
    {loading && <p className="mt-5 text-sm text-gray-500">Carregando indicadores…</p>}
    {failed && <p role="alert" className="mt-5 text-sm text-red-700 dark:text-red-300">Não foi possível carregar os indicadores. Tente atualizar.</p>}
    {snapshot && <>
      <p className="mt-4 text-xs text-gray-500 dark:text-gray-400">Consulta em {new Date(snapshot.generatedAt).toLocaleString('pt-BR')}. Datas de previsão usam a data do banco.</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{metrics.map(([key,label,description]) =>
        <div key={key} className="rounded-2xl border border-gray-200 p-4 dark:border-gray-800">
          <p className="font-semibold text-gray-900 dark:text-white">{label}</p><p className="mt-2 text-3xl font-bold text-slate-700 dark:text-slate-200">{snapshot.metrics[key]}</p>
          <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">{description}</p>
        </div>)}</div>
      <p className="mt-5 text-sm text-gray-600 dark:text-gray-300">Score geral, saúde dos clientes, financeiro e NOC não estão disponíveis neste painel: faltam critérios validados ou dados confiáveis. Ausência de registros não significa operação saudável.</p>
    </>}
  </Card>;
};
