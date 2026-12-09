import React, { useEffect, useRef, useState } from 'react';
import { Card } from '../common/Card';

type Module = { id: string; name: string; questions: {id:string; text:string}[] };
const common: Module[] = [
  {id:'comercial',name:'Comercial',questions:[{id:'vendas',text:'Como são recebidos e acompanhados os pedidos de venda?'},{id:'precos',text:'Como funcionam preços, descontos e aprovações?'}]},
  {id:'financeiro',name:'Financeiro',questions:[{id:'receber',text:'Como são controlados os recebimentos e a cobrança?'},{id:'pagar',text:'Como são tratados pagamentos e conciliação?'}]},
];
const optional: Module[] = [
  {id:'estoque',name:'Estoque',questions:[{id:'movimento',text:'Como são registrados entradas, saídas e inventários?'}]},
  {id:'fiscal',name:'Fiscal',questions:[{id:'documentos',text:'Quais documentos fiscais são emitidos e por quais sistemas?'}]},
  {id:'producao',name:'Produção',questions:[{id:'producao',text:'Como são planejadas e acompanhadas as ordens de produção?'}]},
  {id:'integracoes',name:'Integrações',questions:[{id:'integracoes',text:'Quais sistemas precisam trocar dados e para qual finalidade?'}]},
];

const questionIds = new Set([...common,...optional].flatMap(module=>module.questions.map(question=>question.id)));
const optionalIds = new Set(optional.map(module=>module.id));
type Draft = {version:1; organizationId:string; projectId:string; selected:string[]; answers:Record<string,string>};
export function parseSurveyDraft(text:string, organizationId:string, projectId:string): Draft {
  if (text.length > 30000) throw new Error('Arquivo excede o limite permitido.');
  let value: unknown;
  try {value=JSON.parse(text);} catch {throw new Error('Arquivo JSON inválido.');}
  if (!value || typeof value!=='object' || Array.isArray(value)) throw new Error('Formato de rascunho inválido.');
  const data=value as Record<string,unknown>;
  if (data.version!==1 || data.organizationId!==organizationId || data.projectId!==projectId) throw new Error('Rascunho de outro projeto, organização ou versão incompatível.');
  if (!Array.isArray(data.selected) || data.selected.length>optionalIds.size || data.selected.some(id=>typeof id!=='string' || !optionalIds.has(id)) || new Set(data.selected).size!==data.selected.length) throw new Error('Módulos inválidos.');
  if (!data.answers || typeof data.answers!=='object' || Array.isArray(data.answers)) throw new Error('Respostas inválidas.');
  const entries=Object.entries(data.answers);
  if (entries.length>questionIds.size || entries.some(([id,answer])=>!questionIds.has(id) || typeof answer!=='string' || answer.length>2000)) throw new Error('Respostas inválidas.');
  return {version:1,organizationId,projectId,selected:data.selected as string[],answers:Object.fromEntries(entries) as Record<string,string>};
}

/** Explicit local export is unencrypted; nothing is persisted on the server. */
export const ProcessSurveyDraft: React.FC<{projectName:string; projectId:string; organizationId:string}> = ({projectName,projectId,organizationId}) => {
  const [open,setOpen] = useState(false);
  const [selected,setSelected] = useState<string[]>([]);
  const [answers,setAnswers] = useState<Record<string,string>>({});
  const [error,setError] = useState('');
  const [notice,setNotice] = useState('');
  const importGeneration = useRef(0);
  useEffect(()=>()=>{importGeneration.current++;},[organizationId,projectId]);
  const hasDraft = selected.length > 0 || Object.values(answers).some(answer=>answer.length > 0);
  useEffect(()=>{
    if (!hasDraft) return;
    const warn = (event:BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ''; };
    window.addEventListener('beforeunload',warn);
    return ()=>window.removeEventListener('beforeunload',warn);
  },[hasDraft]);
  const exportDraft = () => {
    if (!organizationId || !projectId) {setError('Organização ou projeto indisponível.');return;}
    try {
      const draft:Draft = {version:1,organizationId,projectId,selected,answers};
      const file=new Blob([JSON.stringify(draft,null,2)],{type:'application/json'});
      if (file.size>30000) {setNotice('');setError('Rascunho excede o limite de 30 KB. Reduza as respostas antes de baixar.');return;}
      const url=URL.createObjectURL(file);
      const link=document.createElement('a');link.href=url;link.download='levantamento-rascunho.json';link.click();
      setTimeout(()=>URL.revokeObjectURL(url),1000);
      setNotice('Download solicitado. Confira o arquivo em seu dispositivo.');setError('');
    } catch {setNotice('');setError('Não foi possível gerar o arquivo local.');}
  };
  const importDraft = (file:File | undefined) => {
    if (!file) return;
    if (!organizationId || !projectId) {setError('Organização ou projeto indisponível.');return;}
    const generation=++importGeneration.current;
    setNotice('');
    if (file.size>30000) {setError('Arquivo excede o limite permitido.');return;}
    const reader=new FileReader();
    reader.onerror=()=>{if (generation===importGeneration.current) setError('Não foi possível ler o arquivo.');};
    reader.onload=()=>{
      if (generation!==importGeneration.current) return;
      try {
        const draft=parseSurveyDraft(String(reader.result || ''),organizationId,projectId);
        if (!window.confirm('Substituir o rascunho atual pelo conteúdo do arquivo? A alteração não pode ser desfeita.')) return;
        setSelected(draft.selected);setAnswers(draft.answers);setError('');setNotice('Rascunho carregado apenas nesta tela; não foi salvo no servidor.');
      } catch (cause) {setError(cause instanceof Error ? cause.message : 'Arquivo inválido.');setNotice('');}
    };
    reader.readAsText(file);
  };
  return <Card className="border border-gray-200 dark:border-gray-700">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h4 className="text-lg font-semibold text-gray-900 dark:text-white">Levantamento de processos</h4><p className="text-sm text-gray-600 dark:text-gray-300">Roteiro provisório para a conversa de implantação.</p></div>
      <button type="button" aria-expanded={open} onClick={()=>setOpen(!open)} className="rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-gray-600">{open?'Fechar levantamento':'Abrir levantamento'}</button>
    </div>
    {open && <div className="mt-4 space-y-4 text-sm text-gray-800 dark:text-gray-200">
      <p role="note" className="rounded-lg bg-amber-50 p-3 text-amber-900 dark:bg-amber-950 dark:text-amber-100"><strong>Rascunho temporário:</strong> as respostas não são salvas nem enviadas automaticamente e serão perdidas ao recarregar, sair da tela ou trocar de projeto. Não inclua senhas ou dados sensíveis. O navegador pode alertar ao fechar ou recarregar, mas a navegação dentro do sistema não é bloqueada.</p>
      <p><strong>Projeto:</strong> {projectName}</p>
      <p>Para guardar manualmente, baixe o JSON no seu dispositivo. O arquivo contém todas as respostas, inclusive de módulos desmarcados, em texto legível e sem criptografia: proteja-o e não inclua informações sensíveis. A importação só aceita arquivos deste projeto e organização, mas não comprova autoria ou integridade.</p>
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={exportDraft} className="rounded border border-gray-300 px-3 py-2 dark:border-gray-600">Baixar rascunho local</button>
        <label>Carregar rascunho local <input type="file" accept="application/json,.json" onChange={event=>{importDraft(event.target.files?.[0]);event.target.value='';}} /></label>
      </div>
      {error && <p role="alert">{error}</p>}{notice && <p role="status">{notice}</p>}
      <fieldset><legend className="font-semibold">Módulos adicionais para esta conversa</legend><p className="mt-1">Selecione apenas os que se aplicam. Desmarcar mantém a resposta enquanto esta tela estiver aberta.</p>
        <div className="mt-2 flex flex-wrap gap-4">{optional.map(module=><label key={module.id} className="flex items-center gap-2"><input type="checkbox" checked={selected.includes(module.id)} onChange={event=>setSelected(current=>event.target.checked?[...current,module.id]:current.filter(id=>id!==module.id))}/>{module.name}</label>)}</div>
      </fieldset>
      {[...common,...optional.filter(module=>selected.includes(module.id))].map(module=><fieldset key={module.id} className="space-y-3 rounded-lg border border-gray-200 p-3 dark:border-gray-700"><legend className="px-1 font-semibold">{module.name}</legend>
        {module.questions.map(question=><label key={question.id} className="block">{question.text}<textarea rows={2} maxLength={2000} value={answers[question.id] || ''} onChange={event=>setAnswers(current=>({...current,[question.id]:event.target.value}))} className="mt-1 block w-full rounded-lg border border-gray-300 bg-white p-2 text-gray-900 dark:border-gray-600 dark:bg-gray-900 dark:text-gray-100" /></label>)}
      </fieldset>)}
      <p>Este roteiro não confirma escopo contratado, análise técnica, aceite ou atividades do projeto. Persistência e compartilhamento ainda não estão disponíveis.</p>
    </div>}
  </Card>;
};
