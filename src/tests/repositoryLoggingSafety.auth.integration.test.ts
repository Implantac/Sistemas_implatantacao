// @vitest-environment node
import {afterEach,describe,expect,it,vi} from 'vitest';
import {BaseRepository} from '../repositories/BaseRepository';
import * as db from '../lib/database';
import {logger} from '../config/logger';
class FixtureRepository extends BaseRepository {
 constructor(){super('fixture')}
 execute(){return this.exec('SELECT $1',['DADO_SIGILOSO_FICTICIO'],'org','fixture');}
}
afterEach(()=>vi.restoreAllMocks());
describe('log de falha de repositório',()=>{
 it('não adiciona parâmetros SQL ao contexto do log',async()=>{
  vi.spyOn(db,'query').mockRejectedValueOnce(new Error('falha genérica'));const error=vi.spyOn(logger,'error').mockImplementation(()=>undefined as any);
  await expect(new FixtureRepository().execute()).rejects.toThrow('falha genérica');
  const output=JSON.stringify(error.mock.calls);expect(output).not.toContain('DADO_SIGILOSO_FICTICIO');expect(output).not.toContain('SELECT $1');expect(output).toContain('fixture');
 });
});
