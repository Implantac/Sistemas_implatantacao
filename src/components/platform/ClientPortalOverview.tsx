import React, {useEffect, useState} from 'react';
import {api} from '../../services/api';

type Overview = Awaited<ReturnType<typeof api.platform.getClientPortalOverview>>;
const valid = (data: Overview): boolean => Boolean(data && Array.isArray(data.projects) && Array.isArray(data.tickets) &&
  typeof data.projectsTruncated === 'boolean' && typeof data.ticketsTruncated === 'boolean' &&
  data.projects.every(p => p && typeof p.id === 'string' && typeof p.name === 'string' && typeof p.status === 'string' && typeof p.progress === 'number' && Number.isFinite(p.progress)) &&
  data.tickets.every(t => t && typeof t.id === 'string' && typeof t.title === 'string' && typeof t.status === 'string' && typeof t.priority === 'string'));

const statusLabels: Record<string, string> = {planning: 'Planejamento', in_progress: 'Em andamento', review: 'Em revisão', completed: 'Concluído', delayed: 'Atrasado', cancelled: 'Cancelado', new: 'Novo', triage: 'Em triagem', waiting_customer: 'Aguardando cliente', waiting_development: 'Aguardando desenvolvimento', resolved: 'Resolvido', closed: 'Fechado', reopened: 'Reaberto'};
const priorityLabels: Record<string, string> = {low:'Baixa', medium:'Média', high:'Alta', critical:'Crítica'};

/** Limited client-facing overview: no unverified portal actions are enabled. */
export const ClientPortalOverview: React.FC<{organizationId: string; userId: string}> = ({organizationId,userId}) => {
  const [state,setState] = useState<'loading'|'ready'|'error'>('loading');
  const [data,setData] = useState<Overview | null>(null);
  const [attempt,setAttempt] = useState(0);
  useEffect(()=>{
    let live=true; setData(null); setState('loading');
    if (!organizationId || !userId) {setState('error'); return () => {live=false};}
    void api.platform.getClientPortalOverview(organizationId).then(result=>{
      if (!valid(result)) throw new Error('Resposta inválida');
      if (live) {setData(result);setState('ready');}
    }).catch(()=>{if(live){setData(null);setState('error');}});
    return ()=>{live=false};
  },[organizationId,userId,attempt]);
  return <div className="space-y-6">
    <div><h1 className="text-3xl font-bold">Portal do Cliente</h1>
      <p className="mt-2 text-gray-600 dark:text-gray-300">Consulta limitada aos projetos e chamados vinculados ao seu acesso atual.</p>
      <p className="mt-2 text-sm">Detalhes, documentos, comentários e aceite ainda estão indisponíveis neste portal enquanto passam por validação de segurança.</p>
      <button type="button" className="mt-3 rounded border px-3 py-2" onClick={()=>setAttempt(n=>n+1)}>Atualizar</button>
    </div>
    {state==='loading' && <p role="status">Carregando portal...</p>}
    {state==='error' && <p role="alert" className="text-red-700">Não foi possível carregar o portal. Verifique seu acesso ou tente novamente; isso não significa que não existam registros.</p>}
    {state==='ready' && data && <div className="grid gap-6 lg:grid-cols-2">
      <section className="rounded-xl border p-4" aria-label="Projetos disponíveis"><h2 className="font-semibold text-xl">Projetos</h2>
        {data.projects.length===0 ? <p className="mt-3">Nenhum projeto disponível para este acesso.</p> : <ul className="mt-3 space-y-3">{data.projects.map(p=><li key={p.id} className="rounded border p-3"><p className="font-medium">{p.name}</p><p className="text-sm">Status: {statusLabels[p.status] || p.status} · Progresso informado: {p.progress}%</p></li>)}</ul>}
        {data.projectsTruncated && <p className="mt-3 text-sm">Exibidos os 100 projetos mais recentes; há mais registros não exibidos.</p>}
      </section>
      <section className="rounded-xl border p-4" aria-label="Chamados disponíveis"><h2 className="font-semibold text-xl">Chamados</h2>
        {data.tickets.length===0 ? <p className="mt-3">Nenhum chamado disponível para este acesso.</p> : <ul className="mt-3 space-y-3">{data.tickets.map(t=><li key={t.id} className="rounded border p-3"><p className="font-medium">{t.title}</p><p className="text-sm">Status: {statusLabels[t.status] || t.status} · Prioridade: {priorityLabels[t.priority] || t.priority}</p></li>)}</ul>}
        {data.ticketsTruncated && <p className="mt-3 text-sm">Exibidos os 100 chamados mais recentes; há mais registros não exibidos.</p>}
      </section>
    </div>}
  </div>;
};
