import React, { useEffect, useMemo, useState } from 'react';
import { Layers3, WandSparkles } from 'lucide-react';
import type { ImplementationMethodology, ImplementationTemplate } from '../../types';
import { api } from '../../services/api';
import { PlatformGuard } from './PlatformGuard';
import { Card } from '../common/Card';
import { Input } from '../common/Input';
import { Select } from '../common/Select';
import { Button } from '../common/Button';
import { useToast } from '../../contexts/ToastContext';

const defaultTaskLines = [
  'Diagnóstico|Workshop inicial com patrocinadores|high|4',
  'Configuração|Parametrizar regras fiscais e comerciais|critical|8',
  'Migração|Validar base de clientes e produtos|high|6',
  'Treinamento|Treinar usuários-chave do financeiro|medium|3',
  'Homologação|Executar roteiro de testes finais|high|5',
  'Go Live|Acompanhar virada assistida|critical|8',
].join('\n');

export const TemplateManager: React.FC = () => (
  <PlatformGuard
    title="Templates de Implantação"
    description="Monte templates reutilizáveis que geram fases, tarefas e checklists automaticamente para cada projeto."
  >
    {({ organizationId, userId }) => (
      <TemplateManagerContent organizationId={organizationId} userId={userId} />
    )}
  </PlatformGuard>
);

export const TemplateManagerContent: React.FC<{ organizationId: string; userId: string }> = ({
  organizationId,
  userId,
}) => {
  const { showError, showSuccess } = useToast();
  const [templates, setTemplates] = useState<ImplementationTemplate[]>([]);
  const [methodologies, setMethodologies] = useState<ImplementationMethodology[]>([]);
  const [name, setName] = useState('Template ERP Comercial');
  const [category, setCategory] = useState('ERP');
  const [systemName, setSystemName] = useState('ERP Comercial');
  const [description, setDescription] = useState('Template para implantação comercial com foco em faturamento, estoque e financeiro.');
  const [methodologyId, setMethodologyId] = useState('');
  const [taskLines, setTaskLines] = useState(defaultTaskLines);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const methodologyOptions = useMemo(
    () => methodologies.map((methodology) => ({ value: methodology.id, label: methodology.name })),
    [methodologies]
  );

  const loadData = async () => {
    try {
      setLoading(true);
      const [templateData, methodologyData] = await Promise.all([
        api.platform.getTemplates(organizationId),
        api.platform.getMethodologies(organizationId),
      ]);
      setTemplates(templateData);
      setMethodologies(methodologyData);
      if (!methodologyId && methodologyData[0]?.id) {
        setMethodologyId(methodologyData[0].id);
      }
    } catch (error) {
      console.error('Error loading templates:', error);
      showError('Falha ao carregar templates', 'Não foi possível carregar templates e metodologias.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, [organizationId]);

  const handleSave = async () => {
    const tasks = taskLines
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line, index) => {
        const [phaseName, title, priority, estimatedHours] = line.split('|');
        return {
          phaseName: phaseName?.trim() || 'Fase',
          title: title?.trim() || `Tarefa ${index + 1}`,
          priority: (priority?.trim() as 'low' | 'medium' | 'high' | 'critical') || 'medium',
          estimatedHours: Number(estimatedHours || 0),
          sequence: index + 1,
          checklistPayload: [],
          trainingPayload: {},
        };
      });

    if (!name.trim() || !category.trim() || tasks.length === 0) {
      showError('Template incompleto', 'Preencha nome, categoria e tarefas do template.');
      return;
    }

    try {
      setSaving(true);
      const created = await api.platform.createTemplate({
        organizationId,
        methodologyId: methodologyId || undefined,
        name: name.trim(),
        category: category.trim(),
        description: description.trim(),
        systemName: systemName.trim(),
        isActive: true,
        createdBy: userId || undefined,
        tasks,
      });
      setTemplates((previous) => [created, ...previous]);
      showSuccess('Template criado', 'O template pode ser aplicado diretamente em novos projetos.');
    } catch (error) {
      console.error('Error creating template:', error);
      showError('Falha ao criar template', error instanceof Error ? error.message : 'Não foi possível salvar o template.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Templates</h1>
        <p className="mt-2 text-gray-600 dark:text-gray-300">
          Replique implantações por vertical de negócio com um pacote padrão de execução. Tarefas recebem prazo inicial de sete dias e ficam sem responsável; treinamentos não são criados automaticamente.
        </p>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
        <Card className="border border-gray-200/70 bg-white/90 dark:border-gray-700 dark:bg-gray-800/80">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Biblioteca de templates</h2>
            <Button variant="ghost" onClick={() => void loadData()} loading={loading}>
              Recarregar
            </Button>
          </div>

          <div className="space-y-4">
            {templates.map((template) => (
              <div
                key={template.id}
                className="rounded-2xl border border-gray-200/70 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-900/60"
              >
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <Layers3 size={18} className="text-accent-600 dark:text-accent-300" />
                      <h3 className="font-semibold text-gray-900 dark:text-white">{template.name}</h3>
                    </div>
                    <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
                      {template.category} • {template.systemName || 'Sistema não informado'}
                    </p>
                  </div>
                  <span className="rounded-full bg-slate-200 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-slate-700 dark:bg-slate-700 dark:text-slate-200">
                    {template.tasks.length} tarefas
                  </span>
                </div>
                <p className="mt-3 text-sm text-gray-600 dark:text-gray-300">{template.description}</p>
              </div>
            ))}
          </div>
        </Card>

        <Card className="border border-gray-200/70 bg-white/90 dark:border-gray-700 dark:bg-gray-800/80">
          <div className="mb-4">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Novo template</h2>
            <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
              Formato das tarefas: `Fase|Título|Prioridade|Horas`
            </p>
          </div>

          <div className="space-y-4">
            <Input label="Nome" value={name} onChange={(e) => setName(e.target.value)} icon={WandSparkles} />
            <Input label="Categoria" value={category} onChange={(e) => setCategory(e.target.value)} />
            <Input label="Sistema" value={systemName} onChange={(e) => setSystemName(e.target.value)} />
            <Input label="Descrição" value={description} onChange={(e) => setDescription(e.target.value)} />
            <Select
              label="Metodologia"
              value={methodologyId}
              onChange={(e) => setMethodologyId(e.target.value)}
              options={methodologyOptions}
              placeholder="Selecione uma metodologia"
            />
            <div className="space-y-1">
              <label className="block text-sm font-semibold text-gray-800 dark:text-gray-200">Tarefas padrão</label>
              <textarea
                value={taskLines}
                onChange={(e) => setTaskLines(e.target.value)}
                rows={12}
                className="w-full rounded-2xl border-2 border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 shadow-sm transition-all duration-200 hover:border-gray-400 focus:border-accent-600 focus:ring-4 focus:ring-accent-100 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100 dark:hover:border-gray-500 dark:focus:border-accent-500 dark:focus:ring-accent-900/40"
              />
            </div>
            <Button onClick={handleSave} loading={saving}>
              Salvar template
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
};
