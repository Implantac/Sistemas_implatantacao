import React from 'react';
import { canViewProjectFinancials } from '../../utils/permissions';
import type { User } from '../../types';

export const Analytics: React.FC<{userRole?: User['role']}> = ({userRole = 'trainee'}) => <section className="space-y-4">
  <h1 className="text-3xl font-bold">Análise e Métricas</h1>
  {!canViewProjectFinancials(userRole) ? <p>Analytics com informações financeiras estão restritos a administradores e ao perfil financeiro.</p> :
    <p role="status" className="rounded-lg bg-amber-50 p-4 text-amber-900">Analytics temporariamente indisponível. As métricas e comparações precisam de fontes e critérios validados. Consulte a Central de Implantação para os indicadores disponíveis.</p>}
</section>;
