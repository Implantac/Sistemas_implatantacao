import React, { useEffect, useMemo, useState } from 'react';
import { Mail, Shield, UserPlus, Users } from 'lucide-react';
import type { OrganizationInvitation, OrganizationMembershipSummary, PlatformAccessRole } from '../../types';
import { api } from '../../services/api';
import { useTenantContext } from '../../hooks/useTenantContext';
import { useTenantAccess } from '../../hooks/useTenantAccess';
import { useToast } from '../../contexts/ToastContext';
import { Card } from '../common/Card';
import { PageHeader } from '../layout/PageHeader';
import { TenantAccessGate } from './TenantAccessGate';

const ROLE_LABELS: Record<PlatformAccessRole, string> = {
  admin: 'Admin',
  gestor: 'Gestor',
  consultor: 'Consultor',
  suporte: 'Suporte',
  desenvolvimento: 'Desenvolvimento',
  pos_venda: 'Pós-venda',
  financeiro: 'Financeiro',
  cliente: 'Cliente',
};

const TENANT_ROLE_OPTIONS: Array<{ value: PlatformAccessRole; label: string }> = [
  { value: 'admin', label: 'Admin' },
  { value: 'gestor', label: 'Gestor' },
  { value: 'consultor', label: 'Consultor' },
  { value: 'suporte', label: 'Suporte' },
  { value: 'desenvolvimento', label: 'Desenvolvimento' },
  { value: 'pos_venda', label: 'Pós-venda' },
  { value: 'financeiro', label: 'Financeiro' },
  { value: 'cliente', label: 'Cliente' },
];

export const OrganizationMembers: React.FC = () => {
  const { organizationId } = useTenantContext();
  const { access, hasPermission } = useTenantAccess();
  const { showSuccess, showError } = useToast();
  const [memberships, setMemberships] = useState<OrganizationMembershipSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [busyMembershipId, setBusyMembershipId] = useState<string | null>(null);
  const [invitations, setInvitations] = useState<OrganizationInvitation[]>([]);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<PlatformAccessRole>('consultor');
  const [inviteLoading, setInviteLoading] = useState(false);

  useEffect(() => {
    const loadMemberships = async () => {
      if (!organizationId) {
        setMemberships([]);
        return;
      }

      try {
        setLoading(true);
        const [rows, invitationRows] = await Promise.all([
          api.platform.getOrganizationMemberships(organizationId),
          api.platform.getOrganizationInvitations(organizationId),
        ]);
        setMemberships(rows);
        setInvitations(invitationRows);
      } catch (error) {
        console.error('Error loading organization memberships:', error);
        setMemberships([]);
        setInvitations([]);
      } finally {
        setLoading(false);
      }
    };

    void loadMemberships();
  }, [organizationId]);

  const stats = useMemo(() => ({
    total: memberships.length,
    active: memberships.filter((member) => member.isActive !== false).length,
    admins: memberships.filter((member) => member.role === 'admin' || member.role === 'gestor').length,
  }), [memberships]);

  const handleRoleChange = async (membershipId: string, role: PlatformAccessRole) => {
    if (!organizationId) return;

    try {
      setBusyMembershipId(membershipId);
      const updated = await api.platform.updateOrganizationMembership(organizationId, membershipId, { role });
      setMemberships((current) => current.map((member) => (member.id === membershipId ? updated : member)));
      showSuccess('Papel atualizado', `Membership ajustada para ${ROLE_LABELS[role]}.`);
    } catch (error) {
      console.error('Error updating organization membership:', error);
      showError('Falha ao atualizar', 'Não foi possível atualizar o papel desta membership.');
    } finally {
      setBusyMembershipId(null);
    }
  };

  const handleInviteMember = async () => {
    if (!organizationId || !inviteEmail.trim()) {
      showError('Convite inválido', 'Informe um email válido para adicionar à organização.');
      return;
    }

    try {
      setInviteLoading(true);
      try {
        const created = await api.platform.createOrganizationMembership(organizationId, {
          email: inviteEmail.trim(),
          role: inviteRole,
        });
        setMemberships((current) => {
          const withoutCurrent = current.filter((member) => member.id !== created.id);
          return [...withoutCurrent, created];
        });
        showSuccess('Membership criada', `${created.userEmail || inviteEmail} foi vinculado ao tenant.`);
      } catch (error) {
        const invitation = await api.platform.createOrganizationInvitation(organizationId, {
          email: inviteEmail.trim(),
          role: inviteRole,
        });
        setInvitations((current) => {
          const withoutCurrent = current.filter((item) => item.id !== invitation.id);
          return [invitation, ...withoutCurrent];
        });
        console.error('User not found for direct membership, invitation created instead:', error);
        showSuccess('Convite criado', `Um convite pendente foi gerado para ${invitation.invitedEmail}.`);
      }

      setInviteEmail('');
      setInviteRole('consultor');
    } catch (error) {
      console.error('Error creating organization membership:', error);
      showError('Falha ao adicionar membro', 'Não foi possível criar a membership nem gerar o convite.');
    } finally {
      setInviteLoading(false);
    }
  };

  return (
    <TenantAccessGate
      permission="organization:view"
      title="Acesso restrito"
      description="Sua membership atual não permite visualizar os membros da organização."
    >
      <div className="space-y-6">
        <PageHeader
          title="Membros da Organização"
          description="Gerencie papéis e visibilidade dos usuários dentro do tenant SaaS."
          breadcrumbs={[{ label: 'Dashboard', onClick: () => {} }, { label: 'Usuários' }]}
        />

        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <div className="flex items-center gap-3">
              <div className="rounded-2xl bg-blue-100 p-3 text-blue-700">
                <Users size={22} />
              </div>
              <div>
                <p className="text-sm text-gray-500">Membros</p>
                <p className="text-2xl font-semibold text-gray-900 dark:text-white">{stats.total}</p>
              </div>
            </div>
          </Card>
          <Card>
            <div className="flex items-center gap-3">
              <div className="rounded-2xl bg-emerald-100 p-3 text-emerald-700">
                <Shield size={22} />
              </div>
              <div>
                <p className="text-sm text-gray-500">Ativos</p>
                <p className="text-2xl font-semibold text-gray-900 dark:text-white">{stats.active}</p>
              </div>
            </div>
          </Card>
          <Card>
            <div className="flex items-center gap-3">
              <div className="rounded-2xl bg-amber-100 p-3 text-amber-700">
                <Shield size={22} />
              </div>
              <div>
                <p className="text-sm text-gray-500">Gestão</p>
                <p className="text-2xl font-semibold text-gray-900 dark:text-white">{stats.admins}</p>
              </div>
            </div>
          </Card>
        </div>

        <Card>
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Memberships do Tenant</h2>
              <p className="text-sm text-gray-500">
                Papel atual: <strong>{access ? ROLE_LABELS[access.role] : 'Sem acesso'}</strong>
              </p>
            </div>
          </div>

          {hasPermission('organization:update') && (
            <div className="mb-5 grid gap-3 rounded-2xl border border-dashed border-accent-200 bg-accent-50/50 p-4 md:grid-cols-[1.3fr_220px_auto]">
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-200">Email do usuário</label>
                <input
                  value={inviteEmail}
                  onChange={(event) => setInviteEmail(event.target.value)}
                  placeholder="usuario@empresa.com"
                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 dark:border-gray-600 dark:bg-gray-900 dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-200">Papel no tenant</label>
                <select
                  value={inviteRole}
                  onChange={(event) => setInviteRole(event.target.value as PlatformAccessRole)}
                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 dark:border-gray-600 dark:bg-gray-900 dark:text-white"
                >
                  {TENANT_ROLE_OPTIONS.map((role) => (
                    <option key={role.value} value={role.value}>{role.label}</option>
                  ))}
                </select>
              </div>
              <div className="flex items-end">
                <button
                  type="button"
                  onClick={() => void handleInviteMember()}
                  disabled={inviteLoading}
                  className="inline-flex items-center gap-2 rounded-xl bg-accent px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
                >
                  <UserPlus size={16} />
                  Adicionar
                </button>
              </div>
            </div>
          )}

          <div className="space-y-3">
            {loading && <p className="text-sm text-gray-500">Carregando membros...</p>}
            {!loading && memberships.length === 0 && (
              <p className="text-sm text-gray-500">Nenhuma membership encontrada para esta organização.</p>
            )}

            {memberships.map((member) => (
              <div
                key={member.id}
                className="flex flex-col gap-3 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-700 dark:bg-gray-800 md:flex-row md:items-center md:justify-between"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <p className="font-medium text-gray-900 dark:text-white">{member.userName || 'Usuário sem nome'}</p>
                    {member.isPrimary && (
                      <span className="rounded-full bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-700">
                        Primário
                      </span>
                    )}
                  </div>
                  <p className="flex items-center gap-2 text-sm text-gray-500">
                    <Mail size={14} />
                    {member.userEmail || 'Sem email'}
                  </p>
                  <p className="text-xs text-gray-400">
                    {member.permissions?.join(' • ') || 'Sem permissões derivadas'}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    member.isActive === false ? 'bg-gray-100 text-gray-600' : 'bg-emerald-100 text-emerald-700'
                  }`}>
                    {member.isActive === false ? 'Inativo' : 'Ativo'}
                  </span>

                  <select
                    value={member.role}
                    disabled={!hasPermission('organization:update') || busyMembershipId === member.id}
                    onChange={(event) => void handleRoleChange(member.id, event.target.value as PlatformAccessRole)}
                    className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 disabled:opacity-60 dark:border-gray-600 dark:bg-gray-900 dark:text-white"
                  >
                    {TENANT_ROLE_OPTIONS.map((role) => (
                      <option key={role.value} value={role.value}>{role.label}</option>
                    ))}
                  </select>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <div className="mb-4">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Convites Pendentes</h2>
            <p className="text-sm text-gray-500">Usuários ainda não cadastrados ou convites ainda não aceitos.</p>
          </div>

          <div className="space-y-3">
            {invitations.length === 0 && (
              <p className="text-sm text-gray-500">Nenhum convite pendente para esta organização.</p>
            )}

            {invitations.map((invitation) => (
              <div
                key={invitation.id}
                className="flex flex-col gap-2 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-700 dark:bg-gray-800 md:flex-row md:items-center md:justify-between"
              >
                <div>
                  <p className="font-medium text-gray-900 dark:text-white">{invitation.invitedEmail}</p>
                  <p className="text-xs text-gray-500">
                    Papel: {ROLE_LABELS[invitation.role]} • Status: {invitation.status} • Expira em {new Date(invitation.expiresAt).toLocaleDateString('pt-BR')}
                  </p>
                </div>
                <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-700">
                  {invitation.status}
                </span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </TenantAccessGate>
  );
};
