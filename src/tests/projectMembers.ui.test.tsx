import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ProjectMembers } from '../components/projects/ProjectMembers';
const mock=vi.hoisted(()=>({get:vi.fn(),set:vi.fn()}));
vi.mock('../services/api',()=>({api:{projects:{getMembers:mock.get,setMember:mock.set}}}));
describe('participantes do projeto',()=>{
 beforeEach(()=>{cleanup();vi.clearAllMocks();});
 it('atribui somente após confirmação e recarrega a lista',async()=>{
   mock.get.mockResolvedValueOnce([{id:'u1',name:'Ana',email:'a@b.test',role:'consultor',assigned:false}]).mockResolvedValueOnce([{id:'u1',name:'Ana',email:'a@b.test',role:'consultor',assigned:true}]);
   mock.set.mockResolvedValue(undefined); render(<ProjectMembers projectId="p1"/>);
   fireEvent.click(await screen.findByRole('button',{name:'Atribuir Ana'}));
   await waitFor(()=>expect(mock.set).toHaveBeenCalledWith('p1','u1',true));
   expect(await screen.findByRole('button',{name:'Remover Ana'})).toBeInTheDocument();
 });
 it('não apresenta alteração como confirmada em caso de falha',async()=>{
   mock.get.mockResolvedValue([{id:'u1',name:'Ana',email:'a@b.test',role:'consultor',assigned:false}]); mock.set.mockRejectedValue(new Error('Acesso negado'));
   render(<ProjectMembers projectId="p1"/>); fireEvent.click(await screen.findByRole('button',{name:'Atribuir Ana'}));
   expect(await screen.findByRole('alert')).toHaveTextContent('Acesso negado'); expect(screen.getByRole('button',{name:'Atribuir Ana'})).toBeInTheDocument();
 });
});
