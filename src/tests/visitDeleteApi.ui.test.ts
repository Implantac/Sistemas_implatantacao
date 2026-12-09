import {afterEach,describe,expect,it,vi} from 'vitest';
import {api} from '../services/api';
describe('proteção de evidências da visita',()=>{
 afterEach(()=>vi.restoreAllMocks());
 it('expõe o motivo quando a exclusão é bloqueada',async()=>{
  vi.spyOn(globalThis,'fetch').mockResolvedValue(new Response(JSON.stringify({code:'VISIT_HISTORY_PRESERVED'}),{status:409,headers:{'Content-Type':'application/json'}}));
  await expect(api.platform.deleteVisit('visit')).rejects.toThrow(/histórico, comentários ou anexos/);
 });
 it('não apresenta falha de rede como exclusão confirmada',async()=>{
  vi.spyOn(globalThis,'fetch').mockRejectedValue(new TypeError('rede'));
  await expect(api.platform.deleteVisit('visit')).rejects.toThrow(/Recarregue a agenda/);
 });
 it('orienta recarregar quando o resultado não é confirmado',async()=>{
  vi.spyOn(globalThis,'fetch').mockResolvedValue(new Response('',{status:500}));
  await expect(api.platform.deleteVisit('visit')).rejects.toThrow(/Recarregue a agenda/);
 });
});
