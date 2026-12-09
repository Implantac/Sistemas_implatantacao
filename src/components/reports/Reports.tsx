import React from 'react';
import { canViewProjectFinancials } from '../../utils/permissions';
import type { User } from '../../types';

export const Reports: React.FC<{userRole?: User['role']}> = ({userRole = 'trainee'}) => <section className="space-y-4">
  <h1 className="text-3xl font-bold">Relatórios e Análises</h1>
  {!canViewProjectFinancials(userRole) ? <p>Relatórios com informações financeiras estão restritos a administradores e ao perfil financeiro.</p> :
    <p role="status" className="rounded-lg bg-amber-50 p-4 text-amber-900">Relatórios e agendamentos estão temporariamente indisponíveis. As fontes, formatos e entregas precisam de validação antes de serem usados para decisões.</p>}
</section>;
