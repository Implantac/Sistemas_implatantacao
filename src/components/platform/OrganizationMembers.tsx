import React, { useEffect, useState } from 'react';
import type { OrganizationMembershipSummary } from '../../types';
import { api } from '../../services/api';
import { useTenantContext } from '../../hooks/useTenantContext';
import { Card } from '../common/Card';
import { PageHeader } from '../layout/PageHeader';

type LoadState = 'loading' | 'ready' | 'error';

/** Temporary read-only containment; authorization is enforced by the API. */
export const OrganizationMembers: React.FC = () => {
  const { organizationId } = useTenantContext();
  const [members, setMembers] = useState<OrganizationMembershipSummary[]>([]);
  const [state, setState] = useState<LoadState>('loading');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    setMembers([]);
    if (!organizationId) { setState('error'); return () => { active = false; }; }
    setState('loading');
    void api.platform.getOrganizationMemberships(organizationId).then(rows => {
      if (!Array.isArray(rows) || rows.some(row => !row || typeof row.id !== 'string' || typeof row.role !== 'string')) throw new Error('Resposta inválida');
      if (active) { setMembers(rows); setState('ready'); }
    }).catch(() => { if (active) { setMembers([]); setState('error'); } });
    return () => { active = false; };
  }, [organizationId, attempt]);

  return <div className="space-y-6">
    <PageHeader title="Membros da Organização" description="Consulta de vínculos da organização ativa." breadcrumbs={[{label:'Usuários'}]} />
    <div role="status" className="rounded-xl border border-amber-400 bg-amber-50 p-4 text-amber-950">Inclusão de membros, alterações de papéis e convites estão temporariamente indisponíveis durante a revisão de segurança.</div>
    <Card>
      <h2 className="mb-4 text-lg font-semibold">Membros</h2>
      {state === 'loading' ? <p>Carregando membros...</p> : state === 'error' ? <div role="alert">Não foi possível carregar os membros ou você não tem acesso. <button type="button" className="underline" onClick={() => setAttempt(n => n + 1)}>Tentar novamente</button></div> : members.length === 0 ? <p>Nenhum membro retornado nesta consulta.</p> :
      <ul>{members.map(member => <li key={member.id} className="border-t py-3"><p className="font-medium">{member.userName || 'Nome não disponível'}</p><p className="text-sm">{member.userEmail || 'E-mail não disponível'} · Papel: {member.role} · {member.isActive === true ? 'Ativo' : member.isActive === false ? 'Inativo' : 'Estado não informado'}</p></li>)}</ul>}
    </Card>
  </div>;
};
