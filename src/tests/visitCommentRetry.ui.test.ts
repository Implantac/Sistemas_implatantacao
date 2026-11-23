import { afterEach, describe, expect, it, vi } from 'vitest';
import { visitApi } from '../api/visitApi';

afterEach(()=>vi.unstubAllGlobals());
describe('mutações de comentários não são repetidas automaticamente',()=>{
  it.each(['create','update','delete'] as const)('envia apenas uma vez em falha de rede: %s',async operation=>{
    const fetchMock=vi.fn().mockRejectedValue(new TypeError('network'));vi.stubGlobal('fetch',fetchMock);
    const promise=operation==='create' ? visitApi.comments.createComment('v',{content:'texto'} as any) : operation==='update' ? visitApi.comments.updateComment('v','c','texto') : visitApi.comments.deleteComment('v','c');
    await expect(promise).rejects.toThrow('network');expect(fetchMock).toHaveBeenCalledTimes(1);
  });
  it('não repete recusas do servidor',async()=>{
    const fetchMock=vi.fn().mockResolvedValue(new Response(JSON.stringify({success:false,message:'Evidências preservadas'}),{status:409}));vi.stubGlobal('fetch',fetchMock);
    await expect(visitApi.comments.deleteComment('v','c')).rejects.toThrow('Evidências preservadas');expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
