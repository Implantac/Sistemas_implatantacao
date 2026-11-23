import React, { useEffect, useState } from 'react';
import type { TimeLogEntry } from '../../types';
import { api } from '../../services/api';
import { PlatformGuard } from './PlatformGuard';

export const TimeLogsPanel: React.FC = () => <PlatformGuard title="Horas" description="Consulta temporariamente restrita à gestão.">
  {({organizationId}) => <TimeLogReview key={organizationId} organizationId={organizationId}/>}
</PlatformGuard>;

function TimeLogReview({organizationId}:{organizationId:string}) {
  const [rows,setRows]=useState<TimeLogEntry[]|null>(null);
  const [failed,setFailed]=useState(false);
  const [version,setVersion]=useState(0);
  useEffect(()=>{let active=true;setRows(null);setFailed(false);
    api.platform.getTimeLogs(organizationId).then(r=>{if(active)setRows(r);}).catch(()=>{if(active)setFailed(true);});
    return ()=>{active=false;};
  },[organizationId,version]);
  return <section className="space-y-4"><h1 className="text-3xl font-bold">Horas</h1>
    <p className="rounded-lg bg-amber-50 p-4 text-amber-900">Consulta temporariamente restrita à gestão. Novos lançamentos e aprovações estão indisponíveis. O estado de aprovação e os indicadores de capacidade não podem ser confirmados; não use esta lista para faturamento.</p>
    <button className="rounded border px-3 py-2" onClick={()=>setVersion(v=>v+1)}>Recarregar</button>
    {failed ? <p role="alert">Não foi possível carregar os lançamentos ou você não tem acesso.</p> : rows===null ? <p>Carregando lançamentos…</p> : rows.length===0 ? <p>Nenhum lançamento encontrado.</p> : <ul className="space-y-2">{rows.map(e=><li key={e.id} className="rounded border p-4">
      <p>{e.activityType} · {String(e.workDate).slice(0,10).split('-').reverse().join('/')} · {e.hours} h</p>
      {e.description && <p>{e.description}</p>}<p>Aprovação não verificada</p>
    </li>)}</ul>}
  </section>;
}
