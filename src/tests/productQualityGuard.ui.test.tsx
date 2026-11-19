import React from 'react';
import {beforeEach,describe,expect,it,vi} from 'vitest';
import {cleanup,render,screen} from '@testing-library/react';
import {ProductQualityPanel} from '../components/platform/ProductQualityPanel';
const mock=vi.hoisted(()=>({get:vi.fn()}));
vi.mock('../services/api',()=>({api:{platform:{getProductQuality:mock.get}}}));
vi.mock('../contexts/ToastContext',()=>({useToast:()=>({showSuccess:vi.fn(),showError:vi.fn()})}));
const snapshot={organizationId:'org',generatedAt:'2026-01-01T00:00:00Z',summary:{backlogInQa:0,backlogInHomologation:1,pendingChecks:0,blockedChecks:0,failedChecks:0,passedChecks:0,approvedChecks:1,qualityScore:null},checks:[{id:'legacy',status:'approved',stage:'homologation',backlogTitle:'Item legado',productName:'Produto'}],backlogWithoutChecks:[],riskRadar:[],actionPlan:[]};
describe('qualidade sem aceite fictício',()=>{
 beforeEach(()=>{cleanup();vi.clearAllMocks();mock.get.mockResolvedValue(snapshot);});
 it('não inventa score nem oferece aprovação de cliente e sinaliza legado',async()=>{
  render(<ProductQualityPanel organizationId="org" onChanged={()=>{}}/>);
  expect(await screen.findByText('Registro legado não verificado')).toBeInTheDocument();
  expect(screen.getByText('Score de qualidade').parentElement).toHaveTextContent('—');
  expect(screen.getByText(/aceite do cliente ainda não é verificável/)).toBeInTheDocument();
  expect(screen.queryByRole('button',{name:'Aprovar'})).not.toBeInTheDocument();
  expect(screen.getByText(/isso não certifica qualidade/)).toBeInTheDocument();
 });
});
