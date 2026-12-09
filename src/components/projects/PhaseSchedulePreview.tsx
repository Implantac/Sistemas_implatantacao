import React, { useMemo, useState } from 'react';
import type { ProjectExecutionWorkspace } from '../../types';

type PhaseTask = ProjectExecutionWorkspace['tasks'][number];
type PreviewItem = { id: string; title: string; before: string; after: string };

// Calendar arithmetic is performed in UTC and never reads the browser's timezone.
export function shiftCalendarDay(value: string, days: number): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})(?:T.*)?$/.exec(value);
  if (!match || !Number.isInteger(days) || Math.abs(days) > 365) return null;
  const year = Number(match[1]), month = Number(match[2]), day = Number(match[3]);
  if (year < 1900 || year > 2100) return null;
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  date.setUTCDate(date.getUTCDate() + days);
  if (date.getUTCFullYear() < 1900 || date.getUTCFullYear() > 2100) return null;
  return date.toISOString().slice(0, 10);
}

export function buildPhasePreview(tasks: PhaseTask[], phaseId: string, days: number, moveWeekends = false): {items: PreviewItem[]; completed: number; withoutDate: number} {
  const selected = tasks.filter(task => task.phaseId === phaseId);
  const pending = selected.filter(task => task.status !== 'completed');
  const items: PreviewItem[] = [];
  for (const task of pending) {
    const before = task.dueDate ? String(task.dueDate).slice(0, 10) : '';
    let after = shiftCalendarDay(before, days);
    if (after && moveWeekends) {
      const weekday = new Date(`${after}T00:00:00Z`).getUTCDay();
      if (weekday === 6) after = shiftCalendarDay(after, 2);
      else if (weekday === 0) after = shiftCalendarDay(after, 1);
    }
    if (after) items.push({id:task.id, title:task.title, before, after});
  }
  return {items, completed:selected.length-pending.length, withoutDate:pending.length-items.length};
}

const formatDay = (day: string) => day.split('-').reverse().join('/');

export const PhaseSchedulePreview: React.FC<{phaseId:string; phaseName:string; phaseStatus:string; tasks:PhaseTask[]; trainingCount:number}> = ({phaseId,phaseName,phaseStatus,tasks,trainingCount}) => {
  const [open,setOpen] = useState(false);
  const [offset,setOffset] = useState('7');
  const [moveWeekends,setMoveWeekends] = useState(false);
  const days = Number(offset);
  const valid = /^-?\d+$/.test(offset) && Number.isInteger(days) && Math.abs(days) <= 365;
  const preview = useMemo(() => valid ? buildPhasePreview(tasks,phaseId,days,moveWeekends) : null, [tasks,phaseId,days,valid,moveWeekends]);
  return <div className="mt-3 border-t border-gray-200 pt-3 dark:border-gray-700">
    <button type="button" className="rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-gray-600" onClick={()=>setOpen(value=>!value)} aria-expanded={open}>
      {open ? 'Fechar simulação' : 'Simular novas datas'}
    </button>
    {open && <div className="mt-3 space-y-3 text-sm" aria-label={`Simulação da fase ${phaseName}`}>
      <p>Prévia local, sem gravação. Usa as tarefas atualmente carregadas, inclusive as que estão ocultas pelos filtros. Recarregue para consultar os dados mais recentes.</p>
      {phaseStatus === 'completed' && <p role="note">Fase concluída: seus itens estão protegidos. Esta simulação não autoriza alterações.</p>}
      <label className="block">Deslocamento em dias corridos (de -365 a 365)
        <input className="mt-1 block w-28 rounded border border-gray-300 bg-white px-2 py-1 text-gray-900" type="number" min="-365" max="365" step="1" value={offset} onChange={event=>setOffset(event.target.value)} />
      </label>
      <label className="flex items-center justify-between gap-2"><span>Mover datas simuladas no sábado ou domingo para segunda-feira</span><input type="checkbox" checked={moveWeekends} onChange={event=>setMoveWeekends(event.target.checked)} /></label>
      {moveWeekends && <p>O ajuste é feito por tarefa e pode alterar a distância entre datas; feriados não são considerados.</p>}
      {!valid ? <p role="alert">Informe um número inteiro de dias entre -365 e 365.</p> : preview && <>
        <p>{preview.items.length} tarefa(s) com data simulada; {preview.completed} concluída(s) e {preview.withoutDate} sem data válida ou fora do intervalo não foram incluídas.</p>
        {preview.items.length > 0 && <ul className="max-h-48 space-y-1 overflow-auto">{preview.items.map(item=><li key={item.id}>{item.title}: {formatDay(item.before)} → {formatDay(item.after)}</li>)}</ul>}
      </>}
      <p>Treinamentos desta fase: {trainingCount}. A simulação não altera treinamentos, visitas, prazo da fase ou outras agendas; não verifica conflitos ou feriados.</p>
    </div>}
  </div>;
};
