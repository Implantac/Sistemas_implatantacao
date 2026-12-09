import React from 'react';
import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen} from '@testing-library/react';
import {ExportDialog} from '../components/common/ExportDialog';
import {exportToExcel,exportToHTML,exportToPDF,exportToCSV} from '../utils/exportUtils';
const toast=vi.hoisted(()=>({success:vi.fn(),error:vi.fn()}));
vi.mock('../contexts/ToastContext',()=>({useToast:()=>({showSuccess:toast.success,showError:toast.error})}));
const text=(blob:Blob)=>new Promise<string>((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(String(r.result));r.onerror=reject;r.readAsText(blob)});
describe('exportação honesta e segura',()=>{
 beforeEach(()=>{vi.clearAllMocks();vi.stubGlobal('URL',Object.assign(URL,{createObjectURL:vi.fn().mockReturnValue('blob:test'),revokeObjectURL:vi.fn()}));vi.spyOn(HTMLAnchorElement.prototype,'click').mockImplementation(()=>{});});
 afterEach(()=>{cleanup();vi.restoreAllMocks();vi.unstubAllGlobals()});
 it('gera CSV válido com proteção de fórmula e aspas',async()=>{
  exportToCSV([{nome:'=HYPERLINK("url")',detalhe:'a,"b"\nc'}],'teste');
  const blob=(URL.createObjectURL as any).mock.calls[0][0] as Blob;
  expect(await text(blob)).toBe('"nome","detalhe"\r\n"\'=HYPERLINK(""url"")","a,""b""\nc"');
 });
 it('não gera formatos falsos ou HTML inseguro',()=>{
  expect(()=>exportToExcel([{x:1}],'teste')).toThrow('Excel indisponível');expect(()=>exportToPDF([{x:1}],'teste')).toThrow('PDF indisponível');expect(()=>exportToHTML([{x:1}],'teste')).toThrow('HTML indisponível');
 });
 it('avisa formatos indisponíveis e impede sucesso para dados vazios',()=>{
  render(<ExportDialog isOpen onClose={vi.fn()} title="Projetos" data={[]} filename="projetos"/>);
  expect(screen.getByText(/PDF, Excel e HTML estão temporariamente indisponíveis/)).toBeInTheDocument();expect(screen.getByRole('button',{name:'Exportar'})).toBeDisabled();expect(toast.success).not.toHaveBeenCalled();
 });
 it('informa apenas início do download e permite JSON',()=>{
  const close=vi.fn();render(<ExportDialog isOpen onClose={close} title="Projetos" data={[{nome:'Teste'}]} filename="projetos"/>);
  fireEvent.click(screen.getByRole('button',{name:'JSON'}));fireEvent.click(screen.getByRole('button',{name:'Exportar'}));
  expect(toast.success).toHaveBeenCalledWith('Download iniciado',expect.stringContaining('projetos.json'));expect(close).toHaveBeenCalled();
 });
});
