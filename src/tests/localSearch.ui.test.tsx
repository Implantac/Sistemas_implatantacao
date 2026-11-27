import React from 'react';
import {cleanup,fireEvent,render,screen} from '@testing-library/react';
import {afterEach,describe,expect,it,vi} from 'vitest';
import {GlobalSearch} from '../components/common/GlobalSearch';
const data=vi.hoisted(()=>({companies:[],users:[],projects:[] as any[],tasks:[],risks:[],unavailableData:[] as string[],loading:false}));
vi.mock('../contexts/DataContext',()=>({useData:()=>data}));
describe('consulta parcial dos dados carregados',()=>{
 afterEach(()=>{cleanup();data.projects=[];data.unavailableData=[];data.loading=false});
 it('encontra dado carregado sem prometer documento ou navegação',()=>{
  data.projects=[{id:'p',name:'Projeto Horizonte',description:null}];render(<GlobalSearch onClose={vi.fn()}/>);
  fireEvent.change(screen.getByLabelText('Consultar dados carregados'),{target:{value:'horizonte'}});
  expect(screen.getByText('Projeto Horizonte')).toBeInTheDocument();expect(screen.getByText(/Não busca documentos/)).toBeInTheDocument();
  expect(screen.queryByRole('button',{name:'Projeto Horizonte'})).not.toBeInTheDocument();
 });
 it('identifica dados indisponíveis e evita declarar ausência global',()=>{
  data.unavailableData=['Projetos'];render(<GlobalSearch/>);fireEvent.change(screen.getByLabelText('Consultar dados carregados'),{target:{value:'inexistente'}});
  expect(screen.getByRole('alert')).toHaveTextContent('Projetos');expect(screen.getByText('Nenhum resultado nos dados atualmente carregados.')).toBeInTheDocument();
 });
 it('informa carregamento e fecha com Escape',()=>{
  data.loading=true;const close=vi.fn();render(<GlobalSearch onClose={close}/>);expect(screen.getByRole('status')).toHaveTextContent('carregados');fireEvent.keyDown(screen.getByRole('dialog'),{key:'Escape'});expect(close).toHaveBeenCalled();
 });
});
