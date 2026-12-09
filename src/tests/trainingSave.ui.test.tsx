import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { TrainingManagement } from '../components/training/TrainingManagement';
const m=vi.hoisted(()=>({addModule:vi.fn(),update:vi.fn(),addTask:vi.fn(),addVisit:vi.fn(),success:vi.fn(),error:vi.fn(),warning:vi.fn(), data:{} as any}));
vi.mock('../contexts/AuthContext',()=>({useAuth:()=>({user:{id:'actual-user'}})}));
vi.mock('../contexts/ToastContext',()=>({useToast:()=>({showSuccess:m.success,showError:m.error,showWarning:m.warning,showInfo:vi.fn()})}));
vi.mock('../contexts/DataContext',()=>({useData:()=>({trainingModules:[],companies:[{id:'company',name:'Empresa',address:{street:'Rua teste'}}],users:[{id:'admin',name:'Admin'},{id:'actual-user',name:'Usuário atual'}],addTrainingModule:m.addModule,updateTrainingModule:m.update,deleteTrainingModule:vi.fn(),addTask:m.addTask,addVisit:m.addVisit})}));
vi.mock('../components/training/CorporateUniversityPanel',()=>({CorporateUniversityPanel:()=>null}));
vi.mock('../components/training/TrainingForm',()=>({TrainingForm:({onSave,saving}:any)=><button disabled={saving} onClick={()=>onSave(m.data)}>{saving?'Salvando...':'Enviar teste'}</button>}));
describe('salvamento de treinamento',()=>{
 beforeEach(()=>{cleanup();vi.clearAllMocks();m.data={title:'Treino',companyId:'company',projectId:'project',startDate:'2026-11-17',duration:60,createTask:true,createVisit:true};m.addModule.mockResolvedValue(undefined);m.addTask.mockResolvedValue(undefined);m.addVisit.mockResolvedValue(undefined);});
 const open=async()=>{render(<TrainingManagement/>);fireEvent.click(screen.getByRole('button',{name:'Novo Módulo'}));};
 it('informa resultado parcial, usa o usuário real e não oferece repetição do formulário',async()=>{
  m.addTask.mockRejectedValue(new Error('falha'));await open();fireEvent.click(screen.getByRole('button',{name:'Enviar teste'}));
  await waitFor(()=>expect(m.warning).toHaveBeenCalled()); expect(m.addModule).toHaveBeenCalledTimes(1);expect(m.addTask.mock.calls[0][0].reporter.id).toBe('actual-user');expect(m.addVisit.mock.calls[0][0].createdBy.id).toBe('actual-user');
  expect(m.warning.mock.calls[0][1]).toContain('tarefa');expect(m.warning.mock.calls[0][1]).toContain('visita');expect(m.warning.mock.calls[0][1]).toContain('Confira'); expect(screen.queryByRole('button',{name:'Enviar teste'})).not.toBeInTheDocument();
 });
 it('bloqueia tarefa automática sem projeto antes de criar o módulo',async()=>{
  m.data.projectId='';await open();fireEvent.click(screen.getByRole('button',{name:'Enviar teste'}));expect(m.addModule).not.toHaveBeenCalled();expect(m.error).toHaveBeenCalledWith('Projeto necessário',expect.any(String));
 });
 it('impede envio duplo enquanto aguarda a resposta',async()=>{
  let resolve!:()=>void;m.addModule.mockReturnValue(new Promise<void>(r=>{resolve=r}));m.data.createTask=false;m.data.createVisit=false;
  await open();const button=screen.getByRole('button',{name:'Enviar teste'});fireEvent.click(button);fireEvent.click(button);expect(m.addModule).toHaveBeenCalledTimes(1);expect(screen.getByRole('button',{name:'Salvando...'})).toBeDisabled();resolve();await waitFor(()=>expect(m.success).toHaveBeenCalled());
 });
 it('não inicia ações adicionais quando o módulo não é confirmado',async()=>{
  m.addModule.mockRejectedValue(new Error('Conflito de responsável'));await open();fireEvent.click(screen.getByRole('button',{name:'Enviar teste'}));await waitFor(()=>expect(m.error).toHaveBeenCalled());expect(m.addTask).not.toHaveBeenCalled();expect(m.addVisit).not.toHaveBeenCalled();expect(m.error.mock.calls[0][1]).toContain('Confira a lista');
 });
});
