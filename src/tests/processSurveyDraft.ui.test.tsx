import React from 'react';
import {describe,it,expect,vi} from 'vitest';
import {fireEvent,render,screen,waitFor} from '@testing-library/react';
import {ProcessSurveyDraft,parseSurveyDraft} from '../components/projects/ProcessSurveyDraft';

describe('roteiro provisório de levantamento',()=>{
 it('avisa que não salva e mantém módulos adicionais sob escolha explícita',()=>{
  render(<ProcessSurveyDraft projectName="Projeto teste" projectId="p" organizationId="o"/>);
  fireEvent.click(screen.getByRole('button',{name:'Abrir levantamento'}));
  expect(screen.getByRole('note')).toHaveTextContent('não são salvas nem enviadas');
  expect(screen.getByRole('note')).toHaveTextContent('serão perdidas');
  expect(screen.getByLabelText(/Como são recebidos/)).toBeInTheDocument();
  expect(screen.queryByLabelText(/entradas, saídas/)).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('checkbox',{name:'Estoque'}));
  const field=screen.getByLabelText(/entradas, saídas/);
  fireEvent.change(field,{target:{value:'Descrição fictícia'}});
  fireEvent.click(screen.getByRole('checkbox',{name:'Estoque'}));
  expect(screen.queryByLabelText(/entradas, saídas/)).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('checkbox',{name:'Estoque'}));
  expect(screen.getByLabelText(/entradas, saídas/)).toHaveValue('Descrição fictícia');
  expect(screen.getByText(/não confirma escopo contratado/)).toBeInTheDocument();
 });
 it('não preserva respostas após desmontar',()=>{
  const {unmount}=render(<ProcessSurveyDraft projectName="Projeto teste" projectId="p" organizationId="o"/>);
  fireEvent.click(screen.getByRole('button',{name:'Abrir levantamento'}));
  fireEvent.change(screen.getByLabelText(/Como são recebidos/),{target:{value:'não persistir'}});
  unmount();render(<ProcessSurveyDraft projectName="Outro projeto" projectId="p2" organizationId="o"/>);
  fireEvent.click(screen.getByRole('button',{name:'Abrir levantamento'}));
  expect(screen.getByLabelText(/Como são recebidos/)).toHaveValue('');
 });
 it('valida vínculo, versão, campos, limites e módulos de arquivos locais',()=>{
  const valid={version:1,organizationId:'o',projectId:'p',selected:['estoque'],answers:{vendas:'teste',movimento:'teste'}};
  expect(parseSurveyDraft(JSON.stringify(valid),'o','p')).toEqual(valid);
  expect(()=>parseSurveyDraft(JSON.stringify(valid),'o','outro')).toThrow(/outro projeto/);
  expect(()=>parseSurveyDraft(JSON.stringify({...valid,version:2}),'o','p')).toThrow(/versão/);
  expect(()=>parseSurveyDraft(JSON.stringify({...valid,selected:['desconhecido']}),'o','p')).toThrow(/Módulos/);
  expect(()=>parseSurveyDraft(JSON.stringify({...valid,answers:{vendas:'x'.repeat(2001)}}),'o','p')).toThrow(/Respostas/);
  expect(()=>parseSurveyDraft('x'.repeat(30001),'o','p')).toThrow(/limite/);
 });

 it('só substitui respostas após confirmação e não aceita arquivo de outro projeto',async()=>{
  const confirm=vi.spyOn(window,'confirm').mockReturnValue(false);
  try {
   render(<ProcessSurveyDraft projectName="Projeto teste" projectId="p" organizationId="o"/>);
   fireEvent.click(screen.getByRole('button',{name:'Abrir levantamento'}));
   const input=screen.getByLabelText(/Carregar rascunho local/);
   const answer=screen.getByLabelText(/Como são recebidos/);
   fireEvent.change(answer,{target:{value:'Atual'}});
   const file=(projectId:string)=>new File([JSON.stringify({version:1,organizationId:'o',projectId,selected:[],answers:{vendas:'Importado'}})],'rascunho.json',{type:'application/json'});
   fireEvent.change(input,{target:{files:[file('p')]}});
   await waitFor(()=>expect(confirm).toHaveBeenCalledTimes(1));
   expect(answer).toHaveValue('Atual');
   confirm.mockReturnValue(true);fireEvent.change(input,{target:{files:[file('p')]}});
   await waitFor(()=>expect(answer).toHaveValue('Importado'));
   fireEvent.change(input,{target:{files:[file('outro')]}});
   expect(await screen.findByRole('alert')).toHaveTextContent('outro projeto');
   expect(answer).toHaveValue('Importado');
  } finally {confirm.mockRestore();}
 });

 it('solicita aviso do navegador ao recarregar com rascunho e remove o aviso ao desmontar',()=>{
  const {unmount}=render(<ProcessSurveyDraft projectName="Projeto teste" projectId="p" organizationId="o"/>);
  fireEvent.click(screen.getByRole('button',{name:'Abrir levantamento'}));
  const before=new Event('beforeunload',{cancelable:true});window.dispatchEvent(before);expect(before.defaultPrevented).toBe(false);
  fireEvent.change(screen.getByLabelText(/Como são recebidos/),{target:{value:'rascunho'}});
  const dirty=new Event('beforeunload',{cancelable:true});window.dispatchEvent(dirty);expect(dirty.defaultPrevented).toBe(true);
  unmount();const after=new Event('beforeunload',{cancelable:true});window.dispatchEvent(after);expect(after.defaultPrevented).toBe(false);
 });

 it('não oferece arquivo maior que o próprio limite de importação',()=>{
  render(<ProcessSurveyDraft projectName="Projeto teste" projectId="p" organizationId="o"/>);
  fireEvent.click(screen.getByRole('button',{name:'Abrir levantamento'}));
  for(const field of screen.getAllByRole('textbox')) fireEvent.change(field,{target:{value:'\u0001'.repeat(2000)}});
  fireEvent.click(screen.getByRole('button',{name:'Baixar rascunho local'}));
  expect(screen.getByRole('alert')).toHaveTextContent('excede o limite de 30 KB');
  expect(screen.queryByRole('status')).not.toBeInTheDocument();
 });

});
