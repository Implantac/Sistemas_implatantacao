import React, { useEffect, useState } from 'react';
import { Building2, Sparkles } from 'lucide-react';
import { api } from '../../services/api';
import { updateStoredAuthUser, useTenantContext } from '../../hooks/useTenantContext';
import { useToast } from '../../contexts/ToastContext';
import { Card } from '../common/Card';
import { Button } from '../common/Button';
import { Input } from '../common/Input';

type PlatformGuardProps = {
  title: string;
  description: string;
  children: (context: { organizationId: string; companyId: string; userId: string }) => React.ReactNode;
};

export const PlatformGuard: React.FC<PlatformGuardProps> = ({
  title,
  description,
  children,
}) => {
  const { authUser, organizationId, companyId, userId } = useTenantContext();
  const { showError, showSuccess } = useToast();
  const [resolvedOrganizationId, setResolvedOrganizationId] = useState(organizationId);
  const [organizationName, setOrganizationName] = useState(authUser?.name ? `${authUser.name} Tech` : 'Nova Organização');
  const [loading, setLoading] = useState(false);

  const canProvision = authUser?.role === 'admin_saas' || authUser?.role === 'project_manager';

  useEffect(() => {
    setResolvedOrganizationId(organizationId);
  }, [organizationId]);

  const handleProvision = async () => {
    if (!organizationName.trim()) {
      showError('Nome obrigatório', 'Informe o nome da organização para ativar o workspace SaaS.');
      return;
    }

    try {
      setLoading(true);
      const organization = await api.platform.provisionOrganization({
        name: organizationName.trim(),
        ownerUserId: userId || undefined,
        ownerRole: authUser?.role === 'project_manager' ? 'gestor' : 'admin',
        plan: authUser?.role === 'admin_saas' ? 'internal' : 'growth',
      });

      updateStoredAuthUser((current) => (current ? { ...current, organizationId: organization.id } : current));

      setResolvedOrganizationId(organization.id);
      showSuccess('Workspace ativado', 'A organização foi provisionada e já pode usar os módulos SaaS.');
    } catch (error) {
      console.error('Error provisioning organization:', error);
      showError('Falha ao ativar workspace', 'Não foi possível provisionar a organização.');
    } finally {
      setLoading(false);
    }
  };

  if (!resolvedOrganizationId) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">{title}</h1>
          <p className="mt-2 text-gray-600 dark:text-gray-300">{description}</p>
        </div>

        <Card className="border border-dashed border-accent-300 bg-gradient-to-br from-white via-amber-50 to-orange-50 dark:from-gray-800 dark:via-gray-800 dark:to-gray-900">
          <div className="flex items-start gap-4">
            <div className="rounded-2xl bg-accent-100 p-3 text-accent-700 dark:bg-accent-900/40 dark:text-accent-300">
              <Sparkles size={24} />
            </div>
            <div className="flex-1 space-y-4">
              <div>
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Ative o tenant SaaS</h2>
                <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
                  Os novos módulos de implantação usam `organizations` para isolamento multiempresa.
                </p>
              </div>

              {canProvision ? (
                <div className="grid gap-4 md:grid-cols-[1fr_auto]">
                  <Input
                    label="Nome da organização"
                    value={organizationName}
                    onChange={(event) => setOrganizationName(event.target.value)}
                    placeholder="Ex.: ERP Experts Brasil"
                    icon={Building2}
                  />
                  <div className="flex items-end">
                    <Button onClick={handleProvision} loading={loading}>
                      Provisionar
                    </Button>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-amber-700 dark:text-amber-300">
                  Seu usuário ainda não está vinculado a uma organização SaaS. Solicite a um administrador a ativação.
                </p>
              )}

              {companyId && (
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Contexto legado detectado: `companyId={companyId}`. O provisionamento cria a camada SaaS sem perder compatibilidade.
                </p>
              )}
            </div>
          </div>
        </Card>
      </div>
    );
  }

  return <>{children({ organizationId: resolvedOrganizationId, companyId, userId })}</>;
};
