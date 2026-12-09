import React, { useEffect, useState } from 'react';
import { ClipboardList, GitBranchPlus, ListChecks } from 'lucide-react';
import type { ImplementationMethodology } from '../../types';
import { api } from '../../services/api';
import { PlatformGuard } from './PlatformGuard';
import { Card } from '../common/Card';
import { Input } from '../common/Input';
import { Button } from '../common/Button';
import { useToast } from '../../contexts/ToastContext';

const defaultPhaseLines = [
  'Diagnóstico|Mapear processos atuais|Levantar escopo;Validar requisitos|Kickoff;Checklist fiscal',
  'Configuração|Parametrizar o sistema|Configurar cadastros;Parametrizar regras|Plano de contas;Impostos',
  'Migração de Dados|Preparar carga inicial|Validar origem;Executar importação|Clientes;Produtos',
  'Treinamento|Capacitar usuários chave|Treinar líderes;Validar operação|Treinamento financeiro;Treinamento comercial',
  'Homologação|Testar cenário real|Executar testes;Registrar ajustes|Teste financeiro;Teste de faturamento',
  'Go Live|Entrar em produção|Virada assistida;Monitorar operação|Plano de contingência',
].join('\n');

export const MethodologyStudio: React.FC = () => (
  <PlatformGuard
    title="Metodologia de Implantação"
    description="Padronize a jornada de implantação com fases ordenadas, passos guiados e checklist obrigatório por tenant."
  >
    {({ organizationId, userId }) => (
      <MethodologyStudioContent organizationId={organizationId} userId={userId} />
    )}
  </PlatformGuard>
);

const MethodologyStudioContent: React.FC<{ organizationId: string; userId: string }> = ({
  organizationId,
  userId,
}) => {
  const { showError, showSuccess } = useToast();
  const [methodologies, setMethodologies] = useState<ImplementationMethodology[]>([]);
  const [name, setName] = useState('Metodologia ERP Padrão');
  const [description, setDescription] = useState('Fluxo base para implantação consultiva com treinamento e homologação.');
  const [phaseLines, setPhaseLines] = useState(defaultPhaseLines);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadMethodologies = async () => {
    try {
      setLoading(true);
      setMethodologies(await api.platform.getMethodologies(organizationId));
    } catch (error) {
      console.error('Error loading methodologies:', error);
      showError('Falha ao carregar metodologias', 'Não foi possível buscar as metodologias.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadMethodologies();
  }, [organizationId]);

  const handleSave = async () => {
    const phases = phaseLines
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line, index) => {
        const [phaseName, phaseDescription, guideSteps, checklistItems] = line.split('|');
        return {
          name: phaseName?.trim() || `Fase ${index + 1}`,
          description: phaseDescription?.trim() || '',
          phaseOrder: index + 1,
          guideSteps: guideSteps ? guideSteps.split(';').map((item) => item.trim()).filter(Boolean) : [],
          checklistTemplate: checklistItems ? checklistItems.split(';').map((item) => item.trim()).filter(Boolean) : [],
          trainingTemplate: [],
        };
      });

    if (!name.trim() || phases.length === 0) {
      showError('Metodologia incompleta', 'Informe o nome e pelo menos uma fase.');
      return;
    }

    try {
      setSaving(true);
      const created = await api.platform.createMethodology({
        organizationId,
        name: name.trim(),
        description: description.trim(),
        isDefault: methodologies.length === 0,
        createdBy: userId || undefined,
        phases,
      });
      setMethodologies((previous) => [created, ...previous]);
      showSuccess('Metodologia criada', 'A metodologia já pode ser usada em templates e projetos.');
    } catch (error) {
      console.error('Error creating methodology:', error);
      showError('Falha ao salvar metodologia', 'Não foi possível registrar a metodologia.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Metodologia</h1>
        <p className="mt-2 text-gray-600 dark:text-gray-300">
          Defina fases ordenadas, passos guiados e itens de validação para replicar a implantação com consistência.
        </p>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_1fr]">
        <Card className="border border-gray-200/70 bg-white/90 dark:border-gray-700 dark:bg-gray-800/80">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Metodologias cadastradas</h2>
            <Button variant="ghost" onClick={() => void loadMethodologies()} loading={loading}>
              Recarregar
            </Button>
          </div>

          <div className="space-y-4">
            {methodologies.map((methodology) => (
              <div
                key={methodology.id}
                className="rounded-2xl border border-gray-200/70 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-900/60"
              >
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h3 className="font-semibold text-gray-900 dark:text-white">{methodology.name}</h3>
                    <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">{methodology.description}</p>
                  </div>
                  {methodology.isDefault && (
                    <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">
                      Padrão
                    </span>
                  )}
                </div>
                <div className="mt-4 space-y-2">
                  {methodology.phases.map((phase) => (
                    <div key={phase.id} className="rounded-xl bg-white px-3 py-2 text-sm dark:bg-gray-800">
                      <div className="flex items-center gap-2 font-medium text-gray-900 dark:text-white">
                        <GitBranchPlus size={14} />
                        {phase.phaseOrder}. {phase.name}
                      </div>
                      <p className="mt-1 text-gray-600 dark:text-gray-300">{phase.description}</p>
                      {phase.guideSteps.length > 0 && (
                        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                          Passos: {phase.guideSteps.join(' • ')}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="border border-gray-200/70 bg-white/90 dark:border-gray-700 dark:bg-gray-800/80">
          <div className="mb-4">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Nova metodologia</h2>
            <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
              Formato das fases: `Nome|Descrição|Passo 1;Passo 2|Checklist 1;Checklist 2`
            </p>
          </div>

          <div className="space-y-4">
            <Input label="Nome" value={name} onChange={(e) => setName(e.target.value)} icon={ClipboardList} />
            <Input label="Descrição" value={description} onChange={(e) => setDescription(e.target.value)} icon={ListChecks} />
            <div className="space-y-1">
              <label className="block text-sm font-semibold text-gray-800 dark:text-gray-200">Fases</label>
              <textarea
                value={phaseLines}
                onChange={(e) => setPhaseLines(e.target.value)}
                rows={12}
                className="w-full rounded-2xl border-2 border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 shadow-sm transition-all duration-200 hover:border-gray-400 focus:border-accent-600 focus:ring-4 focus:ring-accent-100 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100 dark:hover:border-gray-500 dark:focus:border-accent-500 dark:focus:ring-accent-900/40"
              />
            </div>
            <Button onClick={handleSave} loading={saving}>
              Salvar metodologia
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
};
