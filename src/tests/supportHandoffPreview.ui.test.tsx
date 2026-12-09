import React from 'react';
import {describe,expect,it} from 'vitest';
import {fireEvent,render,screen} from '@testing-library/react';
import {SupportHandoffPreview} from '../components/projects/SupportHandoffPreview';
import type {ProjectExecutionWorkspace} from '../types';
const workspace={
 project:{id:'p',name:'Projeto Horizonte'},
 phases:[{id:'f1',phaseOrder:1,name:'Início',status:'completed',clientApprovalStatus:'approved',clientApprovalVerified:true},{id:'f2',phaseOrder:2,name:'Entrega',status:'in_progress',clientApprovalStatus:'approved',clientApprovalVerified:false}],
 tasks:[{id:'t1',title:'Ajustar integração',status:'blocked'},{id:'t2',title:'Tarefa concluída',status:'completed'}],
 checklist:[{id:'c1',isRequired:true,isCompleted:false},{id:'c2',isRequired:false,isCompleted:false},{id:'c3',isRequired:true,isCompleted:true}],
 trainings:[{id:'tr1',status:'scheduled'},{id:'tr2',status:'completed'},{id:'tr3',status:'cancelled'}],comments:[],history:[]
} as ProjectExecutionWorkspace;
describe('resumo interno de passagem ao suporte',()=>{
 it('mostra pendências e apenas aceita como verificado o aceite comprovado',()=>{
  render(<SupportHandoffPreview workspace={workspace}/>);fireEvent.click(screen.getByRole('button',{name:'Visualizar resumo de passagem'}));
  expect(screen.getByText(/Início — Concluída — aceite registrado e verificado/)).toBeInTheDocument();
  expect(screen.getByText(/Entrega — Em andamento — aceite não confirmado/)).toBeInTheDocument();
  expect(screen.getByText(/1 tarefa\(s\) não concluída\(s\); 1 item/)).toBeInTheDocument();
  expect(screen.getByText('Ajustar integração')).toBeInTheDocument();expect(screen.queryByText('Tarefa concluída')).not.toBeInTheDocument();
  expect(screen.getByText(/Treinamentos: 1 agendado/)).toHaveTextContent('1 concluído(s), 1 cancelado(s)');
  expect(screen.getByText(/não cria documento/i)).toBeInTheDocument();
  expect(screen.getByText(/não comprova que o projeto esteja pronto/)).toBeInTheDocument();
 });
 it('não afirma prontidão quando não há dados no workspace',()=>{
  render(<SupportHandoffPreview workspace={{...workspace,phases:[],tasks:[],checklist:[],trainings:[]}}/>);
  fireEvent.click(screen.getByRole('button',{name:'Visualizar resumo de passagem'}));
  expect(screen.getByText('Nenhuma fase no workspace carregado.')).toBeInTheDocument();
  expect(screen.getByText(/ausência de pendências aqui não comprova/)).toBeInTheDocument();
 });
});
