import React, { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { useData } from '../../contexts/DataContext';

interface GlobalSearchProps { onClose?: () => void; }
type SearchRow = { key: string; category: string; title: string; detail: string };
const text = (value: unknown): string => typeof value === 'string' ? value : '';

/** Searches only collections already loaded in this browser; never claims server-wide completeness. */
export const GlobalSearch: React.FC<GlobalSearchProps> = ({ onClose }) => {
  const [term, setTerm] = useState('');
  const { companies, users, projects, tasks, risks, unavailableData = [], loading } = useData();
  const results = useMemo(() => {
    const normalized = term.trim().toLocaleLowerCase('pt-BR');
    if (!normalized) return [];
    const rows: SearchRow[] = [];
    const add = (category: string, id: unknown, title: unknown, detail: unknown) => {
      const name = text(title), description = text(detail);
      if (`${name} ${description}`.toLocaleLowerCase('pt-BR').includes(normalized)) {
        rows.push({ key: `${category}-${String(id)}`, category, title: name || 'Sem título', detail: description });
      }
    };
    companies.forEach(item => add('Empresa', item.id, item.name, item.fantasyName));
    users.forEach(item => add('Usuário', item.id, item.name, item.email));
    projects.forEach(item => add('Projeto', item.id, item.name, item.description));
    tasks.forEach(item => add('Tarefa', item.id, item.title, item.description));
    risks.forEach(item => add('Risco', item.id, item.title, item.description));
    return rows.slice(0, 10);
  }, [term, companies, users, projects, tasks, risks]);
  const failed = unavailableData.filter(name => ['Empresas', 'Usuários', 'Projetos', 'Tarefas', 'Riscos'].includes(name));
  return <div className="fixed inset-0 z-[100001] flex items-start justify-center bg-black/50 pt-20" onClick={onClose}>
    <section role="dialog" aria-modal="true" aria-label="Consulta local" className="mx-4 w-full max-w-2xl rounded-xl bg-white p-4 shadow-xl dark:bg-gray-800" onClick={event => event.stopPropagation()} onKeyDown={event => { if (event.key === 'Escape') onClose?.(); }}>
      <div className="flex items-center gap-3"><Search size={20}/><h2 className="font-semibold">Consulta nos dados carregados</h2><button type="button" aria-label="Fechar consulta" className="ml-auto" onClick={onClose}><X size={20}/></button></div>
      <p className="my-3 text-sm text-gray-600 dark:text-gray-300">Consulta parcial de empresas, usuários, projetos, tarefas e riscos já carregados. Não busca documentos nem consulta o servidor. Mostra até 10 resultados, sem navegação direta.</p>
      {loading && <p role="status" className="my-2 text-sm">Os dados ainda estão sendo carregados; os resultados podem estar incompletos.</p>}
      {failed.length > 0 && <p role="alert" className="my-2 text-sm text-red-700">Dados indisponíveis: {failed.join(', ')}. A consulta pode estar incompleta.</p>}
      <input autoFocus aria-label="Consultar dados carregados" value={term} onChange={event => setTerm(event.target.value)} className="w-full rounded border p-2 dark:bg-gray-900" placeholder="Digite um nome ou descrição" />
      {term.trim() && <div className="mt-3 max-h-80 overflow-y-auto">{results.length ? <ul>{results.map(item => <li className="border-t py-2" key={item.key}><p className="font-medium">{item.title}</p><p className="text-sm text-gray-600">{item.category}{item.detail ? ` · ${item.detail}` : ''}</p></li>)}</ul> : <p className="p-4 text-sm">Nenhum resultado nos dados atualmente carregados.</p>}</div>}
    </section>
  </div>;
};
