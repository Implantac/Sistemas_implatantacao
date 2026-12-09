import React from 'react';
import {act,cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react';
import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';
import {OrganizationMembers} from '../components/platform/OrganizationMembers';
const m=vi.hoisted(()=>({get:vi.fn(),org:'org'}));
vi.mock('../hooks/useTenantContext',()=>({useTenantContext:()=>({organizationId:m.org})}));
vi.mock('../services/api',()=>({api:{platform:{getOrganizationMemberships:m.get}}}));
afterEach(()=>cleanup());
beforeEach(()=>{vi.clearAllMocks();m.org='org';m.get.mockResolvedValue([])});
describe('consulta de membros contida',()=>{
 it('exibe consulta e avisa sobre as operações indisponíveis',async()=>{
  m.get.mockResolvedValue([{id:'1',role:'consultor',userName:'Pessoa teste',userEmail:'teste@example.invalid',isActive:true}]);render(<OrganizationMembers/>);
  expect(await screen.findByText('Pessoa teste')).toBeInTheDocument();expect(screen.getByRole('status')).toHaveTextContent('temporariamente indisponíveis');expect(screen.queryByRole('button',{name:'Adicionar'})).not.toBeInTheDocument();expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
 });
 it('não apresenta erro como lista vazia e recupera',async()=>{
  m.get.mockRejectedValueOnce(new Error('403')).mockResolvedValueOnce([]);render(<OrganizationMembers/>);
  expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível carregar');expect(screen.queryByText(/Nenhum membro/)).not.toBeInTheDocument();
  fireEvent.click(screen.getByText('Tentar novamente'));expect(await screen.findByText('Nenhum membro retornado nesta consulta.')).toBeInTheDocument();
 });
 it('descarta resultado atrasado após troca de organização',async()=>{
  let resolve!:(v:any)=>void;const delayed=new Promise(r=>{resolve=r});m.get.mockImplementation((org:string)=>org==='org'?delayed:Promise.resolve([{id:'new',role:'gestor',userName:'Nova organização'}]));
  const view=render(<OrganizationMembers/>);await waitFor(()=>expect(m.get).toHaveBeenCalledWith('org'));m.org='outra';view.rerender(<OrganizationMembers/>);await screen.findByText('Nova organização');
  await act(async()=>{resolve([{id:'old',role:'admin',userName:'Antiga organização'}]);await delayed});expect(screen.queryByText('Antiga organização')).not.toBeInTheDocument();
 });
 it('trata resposta inválida como erro',async()=>{
  m.get.mockResolvedValue({});render(<OrganizationMembers/>);expect(await screen.findByRole('alert')).toBeInTheDocument();
 });
});
