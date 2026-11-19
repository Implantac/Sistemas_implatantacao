import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ExecutiveControlTowerPanel } from '../components/platform/ExecutiveControlTowerPanel';
const mock=vi.hoisted(()=>({get:vi.fn()}));
vi.mock('../services/api',()=>({api:{platform:{getExecutiveControlTower:mock.get}}}));
const snapshot=(org:string,count:number)=>({organizationId:org,generatedAt:'2026-01-01T10:00:00Z',metrics:{activeProjects:count,delayedProjects:0,projectsWithoutForecast:0,openTickets:0,overdueTickets:0,ticketsWithoutSla:0,openBacklog:0}});
describe('BI executivo com dados rastreáveis',()=>{
 beforeEach(()=>{cleanup();mock.get.mockReset();});
 it('mostra contagens e ressalvas sem score ou inferência de saúde',async()=>{
  mock.get.mockResolvedValue(snapshot('a',3));render(<ExecutiveControlTowerPanel organizationId="a"/>);
  expect(await screen.findByText('3')).toBeInTheDocument();expect(screen.getByText(/Ausência de registros não significa operação saudável/)).toBeInTheDocument();
  expect(screen.queryByText('Score geral', {exact:true})).not.toBeInTheDocument();
 });
 it('permite tentar novamente após erro',async()=>{
  mock.get.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(snapshot('a',2));render(<ExecutiveControlTowerPanel organizationId="a"/>);
  expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível');fireEvent.click(screen.getByRole('button',{name:'Atualizar'}));
  expect(await screen.findByText('2')).toBeInTheDocument();expect(screen.queryByRole('alert')).not.toBeInTheDocument();
 });
 it('descarta resposta atrasada da organização anterior',async()=>{
  let resolveOld:(x:unknown)=>void=()=>{};mock.get.mockImplementation((org:string)=>org==='a'?new Promise(resolve=>{resolveOld=resolve}):Promise.resolve(snapshot('b',7)));
  const view=render(<ExecutiveControlTowerPanel organizationId="a"/>);view.rerender(<ExecutiveControlTowerPanel organizationId="b"/>);
  expect(await screen.findByText('7')).toBeInTheDocument();resolveOld(snapshot('a',98));await waitFor(()=>expect(screen.queryByText('98')).not.toBeInTheDocument());expect(screen.getByText('7')).toBeInTheDocument();
 });
});
