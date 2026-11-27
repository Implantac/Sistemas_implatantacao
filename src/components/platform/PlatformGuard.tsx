import React from 'react';
import { useTenantContext } from '../../hooks/useTenantContext';

type PlatformGuardProps = {
  title: string;
  description: string;
  children: (context: { organizationId: string; companyId: string; userId: string }) => React.ReactNode;
};

/** A browser-side context gate, not a substitute for server-side authorization. */
export const PlatformGuard: React.FC<PlatformGuardProps> = ({ title, description, children }) => {
  const { organizationId, companyId, userId } = useTenantContext();
  if (!organizationId || !userId) {
    return <div className="space-y-4">
      <h1 className="text-3xl font-bold">{title}</h1><p>{description}</p>
      <div role="alert" className="rounded-xl border border-amber-400 bg-amber-50 p-5 text-amber-950">
        Não foi possível identificar a organização da sessão. Não é seguro ativar ou trocar uma organização nesta tela. Entre novamente ou solicite suporte a um administrador.
      </div>
    </div>;
  }
  return <>{children({ organizationId, companyId, userId })}</>;
};
