import React from 'react';
import {beforeEach,describe,expect,it,vi} from 'vitest';
import {act,cleanup,fireEvent,render,screen} from '@testing-library/react';
import {ClientPortalOverview} from '../components/platform/ClientPortalOverview';
const m=vi.hoisted(()=>({get:vi.fn()}));
vi.mock('../services/api',()=>({api:{platform:{getClientPortalOverview:m.get}}}));
const payload={projects:[{id:'p',name:'Projeto visível',status:'planning',progress:25,forecastDate:null}],tickets:[{id:'t',title:'Chamado visível',status:'new',priority:'medium',updatedAt:null}],projectsTruncated:false,ticketsTruncated:false};
describe('portal limitado do cliente',()=>{
 beforeEach(()=>{cleanup();vi.clearAllMocks();m.get.mockReset()});
 it('apresenta registros autorizados e avisa sobre limitações',async()=>{m.get.mockResolvedValue(payload);render(<ClientPortalOverview organizationId="org" userId="user"/>);expect(await screen.findByText('Projeto visível')).toBeInTheDocument();expect(screen.getByText('Chamado visível')).toBeInTheDocument();expect(screen.getByText(/aceite ainda estão indisponíveis/)).toBeInTheDocument()});
 it('indica falha sem fingir uma lista vazia e permite tentar novamente',async()=>{m.get.mockRejectedValueOnce(new Error('rede')).mockResolvedValueOnce(payload);render(<ClientPortalOverview organizationId="org" userId="user"/>);expect(await screen.findByRole('alert')).toHaveTextContent('não significa');expect(screen.queryByText(/Nenhum projeto/)).not.toBeInTheDocument();fireEvent.click(screen.getByRole('button',{name:'Atualizar'}));expect(await screen.findByText('Projeto visível')).toBeInTheDocument()});
 it('descarta resposta tardia de outra organização',async()=>{let resolve!:(x:any)=>void;const old=new Promise(r=>{resolve=r});m.get.mockImplementation((org:string)=>org==='old'?old:Promise.resolve({...payload,projects:[{...payload.projects[0],name:'Projeto novo'}]}));const view=render(<ClientPortalOverview organizationId="old" userId="user"/>);view.rerender(<ClientPortalOverview organizationId="new" userId="user"/>);await screen.findByText('Projeto novo');await act(async()=>{resolve(payload);await old});expect(screen.queryByText('Projeto visível')).not.toBeInTheDocument()});
 it('sinaliza quando há mais registros que o limite',async()=>{m.get.mockResolvedValue({...payload,projectsTruncated:true,ticketsTruncated:true});render(<ClientPortalOverview organizationId="org" userId="user"/>);expect(await screen.findByText(/100 projetos mais recentes/)).toBeInTheDocument();expect(screen.getByText(/100 chamados mais recentes/)).toBeInTheDocument()});
});
