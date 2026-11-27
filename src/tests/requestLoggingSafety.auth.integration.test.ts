// @vitest-environment node
import {afterEach,describe,expect,it,vi} from 'vitest';
import {logger,logRequest} from '../config/logger';
import {errorHandler} from '../middlewares/errorHandler';
afterEach(()=>vi.restoreAllMocks());
describe('higiene de logs de requisições',()=>{
 it('omite query e fragmento no texto e nos campos estruturados',()=>{
  const info=vi.spyOn(logger,'info').mockImplementation(()=>undefined as any);
  logRequest({method:'GET',url:'/api/document?token=SEGREDO_FICTICIO#frag',ip:'127.0.0.1'},Date.now());
  expect(info).toHaveBeenCalledOnce();const args=JSON.stringify(info.mock.calls[0]);expect(args).not.toContain('SEGREDO_FICTICIO');expect(args).not.toContain('frag');expect(args).toContain('/api/document');
 });
 it('não inclui query nem parâmetros capturados no contexto do erro',()=>{
  const error=vi.spyOn(logger,'error').mockImplementation(()=>undefined as any);
  const req={method:'GET',url:'/api/document?token=SEGREDO_FICTICIO',query:{token:'SEGREDO_FICTICIO'},params:{id:'DADO_FICTICIO'},ip:'127.0.0.1'};
  const res={status:vi.fn().mockReturnThis(),json:vi.fn().mockReturnThis()};
  errorHandler(new Error('falha genérica'),req as any,res as any,vi.fn());
  const args=JSON.stringify(error.mock.calls[0]);expect(args).not.toContain('SEGREDO_FICTICIO');expect(args).not.toContain('DADO_FICTICIO');expect(args).toContain('/api/document');
 });
});
