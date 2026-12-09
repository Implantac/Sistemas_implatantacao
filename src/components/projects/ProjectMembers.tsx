import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';

type Member = { id:string; name:string; email:string; role:string; assigned:boolean };

export const ProjectMembers: React.FC<{projectId:string}> = ({projectId}) => {
  const [members,setMembers]=useState<Member[]>([]);
  const [loading,setLoading]=useState(true);
  const [busy,setBusy]=useState('');
  const [error,setError]=useState('');
  useEffect(()=>{
    let live=true; setLoading(true); setError('');
    api.projects.getMembers(projectId).then(rows=>{if(live) setMembers(rows);}).catch(e=>{if(live) setError(e instanceof Error?e.message:'Falha ao carregar participantes');}).finally(()=>{if(live) setLoading(false);});
    return ()=>{live=false;};
  },[projectId]);
  const change=async (member:Member)=>{
    setBusy(member.id); setError('');
    try {
      await api.projects.setMember(projectId,member.id,!member.assigned);
      const rows=await api.projects.getMembers(projectId); setMembers(rows);
    } catch(e) { setError(`${e instanceof Error?e.message:'Falha ao alterar participante'}. Confira a lista antes de tentar novamente.`); }
    finally { setBusy(''); }
  };
  return <div className="space-y-4">
    <p className="text-sm text-gray-600 dark:text-gray-300">Consultores e desenvolvimento acessam as rotas de projeto e workspace quando atribuídos. Administradores e gestores têm acesso por papel.</p>
    {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
    {loading ? <p>Carregando participantes...</p> : members.length===0 ? <p>Nenhum consultor ou desenvolvedor ativo disponível nesta organização.</p> :
      <ul className="space-y-2">{members.map(member=><li key={member.id} className="flex items-center justify-between gap-3 rounded-xl border p-3">
        <div><div className="font-medium">{member.name}</div><div className="text-xs text-gray-500">{member.email} · {member.role}</div></div>
        <button type="button" disabled={Boolean(busy)} onClick={()=>void change(member)} className="rounded-lg border px-3 py-2 text-sm disabled:opacity-50" aria-label={`${member.assigned?'Remover':'Atribuir'} ${member.name}`}>{member.assigned?'Remover':'Atribuir'}</button>
      </li>)}</ul>}
  </div>;
};
