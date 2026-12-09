import React from 'react';
import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { PhaseSchedulePreview, buildPhasePreview, shiftCalendarDay } from '../components/projects/PhaseSchedulePreview';
import type { ProjectExecutionWorkspace } from '../types';

type Task = ProjectExecutionWorkspace['tasks'][number];
const tasks = [
  {id:'a',title:'Tarefa pendente',phaseId:'p',status:'pending',dueDate:'2024-02-28'},
  {id:'b',title:'Tarefa concluída',phaseId:'p',status:'completed',dueDate:'2024-03-01'},
  {id:'c',title:'Sem prazo',phaseId:'p',status:'blocked',dueDate:''},
  {id:'d',title:'Outra fase',phaseId:'q',status:'pending',dueDate:'2024-03-01'},
] as Task[];

describe('simulação de datas por fase',()=>{
 it('opera em dias de calendário, validando datas, anos bissextos e limites',()=>{
  expect(shiftCalendarDay('2024-02-28',1)).toBe('2024-02-29');
  expect(shiftCalendarDay('2025-01-01',-1)).toBe('2024-12-31');
  expect(shiftCalendarDay('2023-02-29',1)).toBeNull();
  expect(shiftCalendarDay('2024-01-01',366)).toBeNull();
  expect(shiftCalendarDay('2100-12-31',1)).toBeNull();
 });
 it('exclui concluídas, outras fases e datas ausentes sem alterar tarefas',()=>{
  const before=JSON.stringify(tasks);const result=buildPhasePreview(tasks,'p',7);
  expect(result).toEqual({items:[{id:'a',title:'Tarefa pendente',before:'2024-02-28',after:'2024-03-06'}],completed:1,withoutDate:1});
  expect(JSON.stringify(tasks)).toBe(before);
  expect(buildPhasePreview(tasks,'p',3,true).items[0].after).toBe('2024-03-04');
  expect(buildPhasePreview(tasks,'p',4,true).items[0].after).toBe('2024-03-04');
 });
 it('informa que é apenas simulação e não oculta limitações',()=>{
  render(<PhaseSchedulePreview phaseId="p" phaseName="Fase A" phaseStatus="completed" tasks={tasks} trainingCount={2}/>);
  fireEvent.click(screen.getByRole('button',{name:'Simular novas datas'}));
  expect(screen.getByText(/Prévia local, sem gravação/)).toBeInTheDocument();
  expect(screen.getByRole('note')).toHaveTextContent('Fase concluída');
  expect(screen.getByText(/Tarefa pendente: 28\/02\/2024 → 06\/03\/2024/)).toBeInTheDocument();
  expect(screen.getByText(/Treinamentos desta fase: 2/)).toHaveTextContent('não verifica conflitos ou feriados');
  const input=screen.getByLabelText(/Deslocamento em dias corridos/);
  fireEvent.change(input,{target:{value:'-1'}});
  expect(screen.getByText(/Tarefa pendente: 28\/02\/2024 → 27\/02\/2024/)).toBeInTheDocument();
  fireEvent.change(input,{target:{value:'3'}});
  fireEvent.click(screen.getByRole('checkbox',{name:/Mover datas simuladas/}));
  expect(screen.getByText(/Tarefa pendente: 28\/02\/2024 → 04\/03\/2024/)).toBeInTheDocument();
  expect(screen.getByText(/pode alterar a distância entre datas/)).toBeInTheDocument();
  fireEvent.change(input,{target:{value:'400'}});
  expect(screen.getByRole('alert')).toHaveTextContent('entre -365 e 365');
 });
});
