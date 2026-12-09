import React from 'react';
import { Loader2, Users, AlertTriangle } from 'lucide-react';
import type { ClientAccount, UserOrganization, TenantAccessSnapshot } from '../../../types';
import { useClients } from '../../clients/hooks/useClients';

export function ClientsListPanel(props: {
  tenantAccess: TenantAccessSnapshot | null | undefined;
  activeOrganization?: UserOrganization | null | undefined;
  organizationId?: string | null | undefined;
  limit?: number;
}) {
  const limit = props.limit ?? 8;

  const { data, isLoading, error } = useClients({
    organizationId: props.organizationId,
    activeOrganization: props.activeOrganization,
    tenantAccess: props.tenantAccess,
  });


  if (isLoading) {
    return (
      <div className="rounded-xl border border-gray-200 dark:border-gray-800 p-4 flex items-center justify-center">
        <Loader2 className="animate-spin" />
        <span className="ml-2 text-sm text-gray-600 dark:text-gray-300">Carregando clientes...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-200 dark:border-red-900/50 p-4">
        <div className="flex items-start">
          <AlertTriangle className="text-red-600 dark:text-red-400 mt-0.5" />
          <div className="ml-3">
            <h3 className="font-semibold text-red-700 dark:text-red-300">Falha ao carregar clientes</h3>
            <p className="text-sm text-red-600 dark:text-red-200">{error.message}</p>
          </div>
        </div>
      </div>
    );
  }

  const clients = (data ?? []).slice(0, limit);

  return (
    <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-950 p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-lg bg-gray-100 dark:bg-gray-900 text-gray-700 dark:text-gray-200">
            <Users className="w-4 h-4" />
          </div>
          <div>
            <div className="text-sm text-gray-500 dark:text-gray-400">Clientes</div>
            <div className="text-lg font-semibold text-gray-900 dark:text-gray-100">Visão rápida</div>
          </div>
        </div>
        <div className="text-xs text-gray-500 dark:text-gray-400">
          Mostrando {clients.length}/{data?.length ?? 0}
        </div>
      </div>

      <div className="mt-3 space-y-2">
        {clients.length === 0 ? (
          <div className="text-sm text-gray-500 dark:text-gray-400">Nenhum cliente encontrado.</div>
        ) : (
          clients.map((c: ClientAccount) => <ClientRow key={c.id} client={c} />)
        )}
      </div>
    </div>
  );
}

function ClientRow(props: { client: ClientAccount }) {
  const c = props.client;
  return (
    <div className="flex items-start justify-between gap-4 rounded-lg border border-gray-100 dark:border-gray-800 p-3">
      <div>
        <div className="font-medium text-gray-900 dark:text-gray-100">{c.company}</div>
        {c.cnpj ? <div className="text-xs text-gray-500 dark:text-gray-400">{c.cnpj}</div> : null}
        {c.responsibleName ? (
          <div className="text-xs text-gray-500 dark:text-gray-400">Resp.: {c.responsibleName}</div>
        ) : null}
      </div>
      <div className="text-right">
        <div
          className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border"
          data-status={c.status}
        >
          <span className="capitalize">{c.status.replace(/_/g, ' ')}</span>
        </div>
        <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-1">
          Atualizado: {new Date(c.updatedAt).toLocaleDateString('pt-BR')}
        </div>
      </div>
    </div>
  );
}

