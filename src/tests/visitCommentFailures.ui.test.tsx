import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import VisitComments from '../components/visits/VisitComments';
import type { VisitComment } from '../types';

const comment = { id:'c', visitId:'v', userId:'u', user:{id:'u',name:'Gestora'}, content:'Original', mentions:[], attachments:[], isEdited:false,
  createdAt:new Date().toISOString(), updatedAt:new Date().toISOString() } as unknown as VisitComment;
const callbacks = () => ({onAddComment:vi.fn().mockResolvedValue(undefined),onEditComment:vi.fn().mockResolvedValue(undefined),onDeleteComment:vi.fn().mockResolvedValue(undefined)});
afterEach(()=>{cleanup();vi.restoreAllMocks();});
describe('falhas de comentários de visita',()=>{
  it('preserva texto de envio e alerta sobre resultado incerto',async()=>{
    const props=callbacks(); props.onAddComment.mockRejectedValue(new Error('rede'));
    render(<VisitComments visitId="v" comments={[]} currentUserId="u" {...props}/>);
    fireEvent.change(screen.getByPlaceholderText('Adicione um comentário...'),{target:{value:'Texto preservado'}});
    fireEvent.click(screen.getByRole('button',{name:'Comentar'}));
    expect(await screen.findByRole('alert')).toHaveTextContent('confira se ele foi salvo antes de tentar novamente');
    expect(screen.getByPlaceholderText('Adicione um comentário...')).toHaveValue('Texto preservado');expect(props.onAddComment).toHaveBeenCalledTimes(1);
  });
  it('mantém a edição aberta após falha',async()=>{
    const props=callbacks();props.onEditComment.mockRejectedValue(new Error('rede'));
    render(<VisitComments visitId="v" comments={[comment]} currentUserId="u" {...props}/>);
    fireEvent.click(screen.getByTitle('Editar')); const field=screen.getByDisplayValue('Original');
    fireEvent.change(field,{target:{value:'Alteração'}});fireEvent.click(screen.getByRole('button',{name:'Salvar'}));
    expect(await screen.findByRole('alert')).toHaveTextContent('confira o resultado');expect(screen.getByDisplayValue('Alteração')).toBeInTheDocument();
  });
  it('evita exclusões simultâneas e explica a proteção de evidências',async()=>{
    const props=callbacks();let reject!:(reason:Error)=>void;props.onDeleteComment.mockImplementation(()=>new Promise((_resolve,r)=>{reject=r;}));
    vi.spyOn(window,'confirm').mockReturnValue(true);
    render(<VisitComments visitId="v" comments={[comment]} currentUserId="u" {...props}/>);
    const button=screen.getByTitle('Excluir');fireEvent.click(button);fireEvent.click(button);expect(props.onDeleteComment).toHaveBeenCalledTimes(1);
    reject(new Error('falha'));expect(await screen.findByRole('alert')).toHaveTextContent('respostas ou anexos não podem ser excluídos');
    await waitFor(()=>expect(screen.getByTitle('Excluir')).not.toBeDisabled());expect(screen.getByText('Original')).toBeInTheDocument();
  });
});
