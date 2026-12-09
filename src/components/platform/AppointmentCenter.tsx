import React, { useEffect, useState } from 'react';
import type { Appointment } from '../../types';
import { api } from '../../services/api';
import { PlatformGuard } from './PlatformGuard';

export const AppointmentCenter: React.FC = () => <PlatformGuard title="Agenda" description="Consulta temporariamente restrita à gestão.">
  {({organizationId}) => <AppointmentReview key={organizationId} organizationId={organizationId}/>}
</PlatformGuard>;

function AppointmentReview({organizationId}:{organizationId:string}) {
  const [rows,setRows]=useState<Appointment[]|null>(null);
  const [failed,setFailed]=useState(false);
  const [version,setVersion]=useState(0);
  useEffect(()=>{let active=true;setRows(null);setFailed(false);
    api.platform.getAppointments(organizationId).then(r=>{if(active)setRows(r);}).catch(()=>{if(active)setFailed(true);});
    return ()=>{active=false;};
  },[organizationId,version]);
  return <section className="space-y-4"><h1 className="text-3xl font-bold">Agenda</h1>
    <p className="rounded-lg bg-amber-50 p-4 text-amber-900">Consulta temporariamente restrita à gestão. Criação, alteração e exclusão estão indisponíveis; conflitos ainda não são verificados. Treinamentos registrados em projetos não necessariamente aparecem aqui.</p>
    <button className="rounded border px-3 py-2" onClick={()=>setVersion(v=>v+1)}>Recarregar</button>
    {failed ? <p role="alert">Não foi possível carregar a agenda ou você não tem acesso.</p> : rows===null ? <p>Carregando agenda…</p> : rows.length===0 ? <p>Nenhum compromisso encontrado.</p> : <ul className="space-y-2">{rows.map(a=><li key={a.id} className="rounded border p-4">
      <p>{a.type} · {String(a.appointmentDate).slice(0,10).split('-').reverse().join('/')} · {a.appointmentTime}</p>
      <p>{a.status} · {a.durationMinutes} min</p>{a.observations && <p>{a.observations}</p>}
    </li>)}</ul>}
  </section>;
}
