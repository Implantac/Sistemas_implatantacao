import React from 'react';
import {beforeEach,describe,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react';
import {ProductCatalogContent} from '../components/platform/ProductCatalog';
const m=vi.hoisted(()=>({get:vi.fn(),create:vi.fn(),error:vi.fn(),success:vi.fn()}));
vi.mock('../services/api',()=>({api:{platform:{getProducts:m.get,createProductBacklogItem:m.create}}}));
vi.mock('../contexts/DataContext',()=>({useData:()=>({projects:[{id:'assigned',organizationId:'org',name:'Projeto Atribuído'},{id:'other',organizationId:'other-org',name:'Outro tenant'}]})}));
vi.mock('../contexts/AuthContext',()=>({useAuth:()=>({user:{role:'developer'}})}));
vi.mock('../contexts/ToastContext',()=>({useToast:()=>({showSuccess:m.success,showError:m.error})}));
vi.mock('../components/platform/ProductPlanningPanel',()=>({ProductPlanningPanel:()=> <div>Planejamento gerencial</div>}));
vi.mock('../components/platform/ProductQualityPanel',()=>({ProductQualityPanel:()=> <div>Qualidade gerencial</div>}));
const product={id:'p',organizationId:'org',name:'Produto',code:'p',status:'active',modules:[],backlogItems:[],releases:[],technicalRequirements:[],implementationChecklist:[],trainingChecklist:[],standardDocuments:[]};
describe('backlog com projeto atribuído',()=>{
 beforeEach(()=>{cleanup();vi.clearAllMocks();m.get.mockResolvedValue([product]);m.create.mockResolvedValue({id:'new',productId:'p',title:'Nova tarefa',status:'backlog'});});
 it('exige projeto para desenvolvedor e envia o identificador selecionado',async()=>{
  render(<ProductCatalogContent organizationId="org"/>);await screen.findByRole('heading',{name:'Novo item de backlog'});
  const button=screen.getByRole('button',{name:/Priorizar item/});fireEvent.click(button);expect(m.create).not.toHaveBeenCalled();
  const select=screen.getByText('Projeto',{selector:'label'}).parentElement!.querySelector('select')!;
  expect(Array.from(select.options).some(option=>option.value==='other')).toBe(false);fireEvent.change(select,{target:{value:'assigned'}});
  const title=screen.getAllByText('Título',{selector:'label'})[0].parentElement!.querySelector('input')!;fireEvent.change(title,{target:{value:'Nova tarefa'}});fireEvent.click(button);
  await waitFor(()=>expect(m.create).toHaveBeenCalledWith('p',expect.objectContaining({projectId:'assigned',title:'Nova tarefa'})));
  expect(screen.queryByText('Planejamento gerencial')).not.toBeInTheDocument();
 });
});
