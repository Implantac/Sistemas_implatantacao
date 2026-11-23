import {describe,expect,it} from 'vitest';
import {safeCsv,safeCsvCell} from '../utils/safeCsv';
describe('exportação segura de células CSV de auditoria',()=>{
 it.each(['=1+1','+CMD','-3+2','@SUM(A1)','  =1+1','\ttexto','\rmalicioso','\n=1'])('neutraliza prefixo arriscado: %s',value=>{
  expect(safeCsvCell(value)).toBe(`"'${value}"`);
 });
 it('escapa aspas, vírgulas e quebras sem deslocar as células',()=>{
  expect(safeCsv([['ação','observação'],['criar','texto "citado",\nnovo']])).toBe('"ação","observação"\r\n"criar","texto ""citado"",\nnovo"');
 });
 it('preserva dados normais e valores ausentes',()=>{
  expect(safeCsv([[null,undefined,0,'nome','192.0.2.1']])).toBe('"","","0","nome","192.0.2.1"');
 });
});
