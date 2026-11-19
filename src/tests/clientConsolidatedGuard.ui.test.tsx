import React from 'react';
import {beforeEach,describe,expect,it,vi} from 'vitest';
import {cleanup,render,screen} from '@testing-library/react';
import {ClientAccountsContent} from '../components/platform/ClientAccounts';
const m=vi.hoisted(()=>({role:'consultant', getClients:vi.fn()}));
vi.mock('../services/api',()=>({api:{platform:{getClients:m.getClients}}}));
vi.mock('../contexts/DataContext',()=>({useData:()=>({companies:[],addCompany:vi.fn()})}));
vi.mock('../contexts/AuthContext',()=>({useAuth:()=>({user:{role:m.role,organizationId:'org'}})}));
vi.mock('../contexts/ToastContext',()=>({useToast:()=>({showSuccess:vi.fn(),showError:vi.fn()})}));
vi.mock('../components/platform/CustomerHealthPanel',()=>({CustomerHealthPanel:()=> <div>Saúde gerencial</div>}));
vi.mock('../components/companies/CompanyForm',()=>({CompanyForm:()=>null}));
describe('contenção de dados consolidados de clientes',()=>{
 beforeEach(()=>{cleanup();vi.clearAllMocks();m.getClients.mockResolvedValue([{id:'c',organizationId:'org',company:'Cliente A',status:'active'}]);});
 it('informa a restrição e não oferece as visões para consultor',async()=>{
  m.role='consultant';render(<ClientAccountsContent organizationId="org"/>);
  await screen.findByRole('heading',{name:'Cliente A'});
  expect(screen.getByText(/temporariamente restritos à gestão/)).toBeInTheDocument();
  expect(screen.queryByRole('button',{name:'Cliente 360'})).not.toBeInTheDocument();
  expect(screen.queryByText('Saúde gerencial')).not.toBeInTheDocument();
 });
 it('mantém as visões gerenciais disponíveis',async()=>{
  m.role='project_manager';render(<ClientAccountsContent organizationId="org"/>);
  await screen.findByRole('heading',{name:'Cliente A'});
  expect(screen.getByRole('button',{name:'Cliente 360'})).toBeInTheDocument();
  expect(screen.getByText('Saúde gerencial')).toBeInTheDocument();
 });
});
