import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ProjectForm } from '../components/projects/ProjectForm';

const mocks=vi.hoisted(()=>({clients:vi.fn(),methods:vi.fn(),templates:vi.fn()}));
vi.mock('../contexts/DataContext',()=>({useData:()=>({companies:[{id:'company-1',fantasyName:'Empresa'}],users:[{id:'manager-1',name:'Gestor',email:'gestor@example.test',role:'project_manager',organizationId:'org',isActive:true}]})}));
vi.mock('../hooks/useTenantContext',()=>({useTenantContext:()=>({organizationId:'org'})}));
vi.mock('../services/api',()=>({api:{platform:{getClients:mocks.clients,getMethodologies:mocks.methods,getTemplates:mocks.templates}}}));
const project:any={id:'p1',name:'Projeto',description:'Descricao',companyId:'company-1',clientId:'legacy-company',organizationId:'org',startDate:'2026-01-01',endDate:'2026-12-31',budget:100,spent:0,status:'planning',manager:{id:'manager-1'},team:[],phases:[]};
describe('vínculo de cliente no projeto',()=>{
 beforeEach(()=>{cleanup();vi.clearAllMocks();mocks.methods.mockResolvedValue([]);mocks.templates.mockResolvedValue([]);});
 it('mostra cliente SaaS correto e salva o identificador da empresa legada',async()=>{
   mocks.clients.mockResolvedValue([{id:'client-saas',legacyCompanyId:'legacy-company',company:'Cliente X'}]);
   const save=vi.fn(); render(<ProjectForm project={project} onSave={save} onCancel={()=>{}}/>);
   const option=await screen.findByRole('option',{name:'Cliente X'});
   await waitFor(()=>expect((option as HTMLOptionElement).selected).toBe(true));
   fireEvent.click(screen.getByRole('button',{name:'Atualizar Projeto'}));
   expect(save).toHaveBeenCalledOnce(); expect(save.mock.calls[0][0].clientId).toBe('legacy-company');
 });
 it('impede selecionar cliente SaaS sem vínculo legado',async()=>{
   mocks.clients.mockResolvedValue([{id:'client-sem',company:'Cliente sem vínculo'}]);
   const save=vi.fn(); render(<ProjectForm project={project} onSave={save} onCancel={()=>{}}/>);
   const option=await screen.findByRole('option',{name:'Cliente sem vínculo'});
   fireEvent.change(option.closest('select')!,{target:{value:'client-sem'}});
   fireEvent.click(screen.getByRole('button',{name:'Atualizar Projeto'}));
   expect(save).not.toHaveBeenCalled(); expect(screen.getByRole('alert')).toHaveTextContent('Cliente sem vínculo');
 });
 it('não mostra ou envia valores financeiros quando o perfil não pode alterá-los',async()=>{
   mocks.clients.mockResolvedValue([{id:'client-saas',legacyCompanyId:'legacy-company',company:'Cliente X'}]);
   const save=vi.fn(); render(<ProjectForm project={project} canEditFinancial={false} onSave={save} onCancel={()=>{}}/>);
   await screen.findByRole('option',{name:'Cliente X'});
   expect(screen.queryByText('Orçamento Total *')).not.toBeInTheDocument();
   expect(screen.getByText(/Valores financeiros restritos/)).toBeInTheDocument();
   fireEvent.click(screen.getByRole('button',{name:'Atualizar Projeto'}));
   expect(save).toHaveBeenCalledOnce(); expect(save.mock.calls[0][0]).not.toHaveProperty('budget'); expect(save.mock.calls[0][0]).not.toHaveProperty('spent');
 });

});
