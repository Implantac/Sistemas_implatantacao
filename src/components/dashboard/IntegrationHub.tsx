import React from 'react';
import { Plug, AlertCircle } from 'lucide-react';

const integrationIdeas = [
  { name: 'Financeiro e cobrança', detail: 'Faturas, pagamentos e contratos' },
  { name: 'Telemetria de produtos', detail: 'Uso e adoção pelos clientes' },
  { name: 'Desenvolvimento', detail: 'Backlog, repositórios e entregas' },
  { name: 'Sucesso do cliente', detail: 'Saúde da conta e acompanhamento' },
];

export const IntegrationHub: React.FC = () => (
  <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-700 dark:bg-gray-800">
    <div className="flex items-center gap-3">
      <Plug className="h-6 w-6 text-indigo-600" />
      <div><h3 className="text-2xl font-bold text-gray-900 dark:text-white">Fontes de dados</h3>
      <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">Integrações planejadas para a operação.</p></div>
    </div>
    <div role="status" className="mt-6 flex gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
      <AlertCircle className="h-5 w-5 shrink-0" />
      <p>Esta tela ainda não verifica nem configura integrações reais. Nenhuma conexão é confirmada por este painel.</p>
    </div>
    <div className="mt-6 grid gap-4 md:grid-cols-2">
      {integrationIdeas.map((item) => <div key={item.name} className="rounded-xl border border-gray-200 p-4 dark:border-gray-700">
        <h4 className="font-semibold text-gray-900 dark:text-white">{item.name}</h4>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{item.detail}</p>
        <span className="mt-3 inline-block text-xs font-medium text-gray-500">Não configurado nesta tela</span>
      </div>)}
    </div>
  </section>
);
