import React, { useEffect, useMemo, useState } from 'react';
import { Award, BookOpenCheck, Brain, GraduationCap, Plus, RefreshCcw, ShieldCheck, Users } from 'lucide-react';
import type { ClientAccount, CorporateCertificationAward, CorporateLearningPath, CorporateSkillAssessment, CorporateUniversitySnapshot, SoftwareProduct, User } from '../../types';
import { api } from '../../services/api';
import { useToast } from '../../contexts/ToastContext';
import { PlatformGuard } from '../platform/PlatformGuard';
import { Card } from '../common/Card';
import { Button } from '../common/Button';
import { Input } from '../common/Input';
import { Select } from '../common/Select';

interface CorporateUniversityContentProps {
  organizationId: string;
  users: User[];
}

const audienceOptions = [
  { value: 'mixed', label: 'Interno e clientes' },
  { value: 'internal', label: 'Time interno' },
  { value: 'client', label: 'Clientes' },
];

const awardStatusOptions = [
  { value: 'certified', label: 'Certificado' },
  { value: 'in_progress', label: 'Em andamento' },
  { value: 'enrolled', label: 'Inscrito' },
];

const emptyPathForm = {
  productId: '',
  name: '',
  description: '',
  audience: 'mixed' as CorporateLearningPath['audience'],
  required: true,
  skillTags: '',
};

const emptyCertificationForm = {
  learningPathId: '',
  name: '',
  description: '',
  requiredScore: 70,
  validityMonths: 12,
};

const emptyAwardForm = {
  certificationId: '',
  userId: '',
  clientId: '',
  status: 'certified' as CorporateCertificationAward['status'],
  score: 90,
};

const emptySkillForm = {
  userId: '',
  clientId: '',
  skillName: '',
  level: 2,
  targetLevel: 4,
  source: 'manual' as CorporateSkillAssessment['source'],
};

const statusLabel: Record<CorporateCertificationAward['status'], string> = {
  enrolled: 'Inscrito',
  in_progress: 'Em andamento',
  certified: 'Certificado',
  expired: 'Expirado',
  revoked: 'Revogado',
};

export const CorporateUniversityPanel: React.FC<{ users: User[] }> = ({ users }) => (
  <PlatformGuard
    title="Universidade Corporativa"
    description="Gerencie trilhas, certificações e competências por tenant."
  >
    {({ organizationId }) => <CorporateUniversityContent organizationId={organizationId} users={users} />}
  </PlatformGuard>
);

const CorporateUniversityContent: React.FC<CorporateUniversityContentProps> = ({ organizationId, users }) => {
  const { showError, showSuccess } = useToast();
  const [snapshot, setSnapshot] = useState<CorporateUniversitySnapshot | null>(null);
  const [clients, setClients] = useState<ClientAccount[]>([]);
  const [products, setProducts] = useState<SoftwareProduct[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [pathForm, setPathForm] = useState(emptyPathForm);
  const [certificationForm, setCertificationForm] = useState(emptyCertificationForm);
  const [awardForm, setAwardForm] = useState(emptyAwardForm);
  const [skillForm, setSkillForm] = useState(emptySkillForm);

  const userOptions = useMemo(
    () => users.map((user) => ({ value: user.id, label: user.name })),
    [users]
  );

  const clientOptions = useMemo(
    () => clients.map((client) => ({ value: client.id, label: client.company })),
    [clients]
  );

  const productOptions = useMemo(
    () => products.map((product) => ({ value: product.id, label: product.name })),
    [products]
  );

  const pathOptions = useMemo(
    () => (snapshot?.learningPaths || []).map((path) => ({ value: path.id, label: path.name })),
    [snapshot]
  );

  const certificationOptions = useMemo(
    () => (snapshot?.certifications || []).map((certification) => ({ value: certification.id, label: certification.name })),
    [snapshot]
  );

  const loadData = async () => {
    try {
      setLoading(true);
      const [loadedSnapshot, loadedClients, loadedProducts] = await Promise.all([
        api.platform.getCorporateUniversity(organizationId),
        api.platform.getClients(organizationId),
        api.platform.getProducts(organizationId),
      ]);
      setSnapshot(loadedSnapshot);
      setClients(loadedClients);
      setProducts(loadedProducts);
      if (!certificationForm.learningPathId && loadedSnapshot.learningPaths[0]) {
        setCertificationForm((current) => ({ ...current, learningPathId: loadedSnapshot.learningPaths[0].id }));
      }
      if (!awardForm.certificationId && loadedSnapshot.certifications[0]) {
        setAwardForm((current) => ({ ...current, certificationId: loadedSnapshot.certifications[0].id }));
      }
    } catch (error) {
      console.error('Error loading corporate university:', error);
      showError('Falha na universidade', 'Não foi possível carregar trilhas e certificações.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, [organizationId]);

  const handleCreatePath = async () => {
    if (!pathForm.name.trim()) {
      showError('Trilha obrigatória', 'Informe o nome da trilha.');
      return;
    }

    try {
      setSaving(true);
      await api.platform.createCorporateLearningPath({
        organizationId,
        productId: pathForm.productId || undefined,
        name: pathForm.name.trim(),
        description: pathForm.description.trim() || undefined,
        audience: pathForm.audience,
        required: pathForm.required,
        skillTags: pathForm.skillTags.split(',').map((tag) => tag.trim()).filter(Boolean),
      });
      setPathForm(emptyPathForm);
      await loadData();
      showSuccess('Trilha criada', 'A trilha foi adicionada à universidade corporativa.');
    } catch (error) {
      console.error('Error creating learning path:', error);
      showError('Falha ao criar trilha', 'Não foi possível salvar a trilha.');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateCertification = async () => {
    if (!certificationForm.name.trim()) {
      showError('Certificação obrigatória', 'Informe o nome da certificação.');
      return;
    }

    try {
      setSaving(true);
      await api.platform.createCorporateCertification({
        organizationId,
        learningPathId: certificationForm.learningPathId || undefined,
        name: certificationForm.name.trim(),
        description: certificationForm.description.trim() || undefined,
        requiredScore: Number(certificationForm.requiredScore) || 70,
        validityMonths: Number(certificationForm.validityMonths) || 12,
      });
      setCertificationForm({ ...emptyCertificationForm, learningPathId: certificationForm.learningPathId });
      await loadData();
      showSuccess('Certificação criada', 'A certificação ficou disponível para emissão.');
    } catch (error) {
      console.error('Error creating certification:', error);
      showError('Falha ao criar certificação', 'Não foi possível salvar a certificação.');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateAward = async () => {
    if (!awardForm.certificationId || (!awardForm.userId && !awardForm.clientId)) {
      showError('Emissão incompleta', 'Selecione a certificação e um usuário ou cliente.');
      return;
    }

    try {
      setSaving(true);
      await api.platform.createCorporateCertificationAward({
        organizationId,
        certificationId: awardForm.certificationId,
        userId: awardForm.userId || undefined,
        clientId: awardForm.clientId || undefined,
        status: awardForm.status,
        score: Number(awardForm.score) || undefined,
      });
      setAwardForm({ ...emptyAwardForm, certificationId: awardForm.certificationId });
      await loadData();
      showSuccess('Certificação registrada', 'O certificado foi registrado na carteira.');
    } catch (error) {
      console.error('Error issuing certification:', error);
      showError('Falha ao emitir certificado', 'Não foi possível registrar a certificação.');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateSkill = async () => {
    if (!skillForm.skillName.trim() || (!skillForm.userId && !skillForm.clientId)) {
      showError('Competência incompleta', 'Informe a competência e um usuário ou cliente.');
      return;
    }

    try {
      setSaving(true);
      await api.platform.createCorporateSkillAssessment({
        organizationId,
        userId: skillForm.userId || undefined,
        clientId: skillForm.clientId || undefined,
        skillName: skillForm.skillName.trim(),
        level: Number(skillForm.level) || 1,
        targetLevel: Number(skillForm.targetLevel) || 3,
        source: skillForm.source,
      });
      setSkillForm(emptySkillForm);
      await loadData();
      showSuccess('Competência registrada', 'A matriz de skills foi atualizada.');
    } catch (error) {
      console.error('Error creating skill assessment:', error);
      showError('Falha na competência', 'Não foi possível registrar a skill.');
    } finally {
      setSaving(false);
    }
  };

  if (!snapshot && loading) {
    return <div className="h-72 animate-pulse rounded-lg border border-blue-200 bg-blue-50 dark:border-blue-950 dark:bg-blue-950/20" />;
  }

  if (!snapshot) return null;

  return (
    <Card className="border border-blue-200 bg-blue-50/70 dark:border-blue-900/50 dark:bg-blue-950/10">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-blue-100 p-3 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300">
              <GraduationCap size={22} />
            </div>
            <div>
              <p className="text-sm font-semibold uppercase tracking-wide text-blue-700 dark:text-blue-300">
                Universidade corporativa
              </p>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Trilhas, certificações e skills</h2>
            </div>
          </div>
          <p className="mt-3 text-sm text-gray-600 dark:text-gray-300">
            Capacitação interna e de clientes com validade de certificados, lacunas de competência e plano de ação.
          </p>
        </div>
        <Button variant="secondary" onClick={() => void loadData()} loading={loading}>
          <RefreshCcw size={16} />
          Atualizar
        </Button>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
        {[
          { label: 'Trilhas ativas', value: snapshot.summary.activePaths, icon: BookOpenCheck },
          { label: 'Certificações', value: snapshot.summary.activeCertifications, icon: Award },
          { label: 'Certificados', value: snapshot.summary.certifiedPeople, icon: ShieldCheck },
          { label: 'A vencer', value: snapshot.summary.expiringSoon, icon: Users },
          { label: 'Gaps de skill', value: snapshot.summary.skillGaps, icon: Brain },
          { label: 'Treinos 90d', value: snapshot.summary.completedTrainings90d, icon: GraduationCap },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.label} className="rounded-lg border border-gray-200 bg-white p-3 dark:border-gray-700 dark:bg-gray-900/70">
              <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400">
                <Icon size={15} />
                <p className="text-sm">{item.label}</p>
              </div>
              <p className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">{item.value}</p>
            </div>
          );
        })}
      </div>

      <div className="mt-6 grid gap-4 xl:grid-cols-[minmax(0,1.2fr)_minmax(360px,0.8fr)]">
        <section>
          <div className="mb-3 flex items-center gap-2">
            <BookOpenCheck size={18} className="text-blue-700 dark:text-blue-300" />
            <h3 className="font-semibold text-gray-900 dark:text-white">Trilhas e certificações</h3>
          </div>
          <div className="grid gap-3 lg:grid-cols-2">
            {snapshot.learningPaths.slice(0, 8).map((path) => (
              <div key={path.id} className="rounded-lg bg-white p-4 dark:bg-gray-950">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-gray-900 dark:text-white">{path.name}</p>
                    <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                      {path.productName || 'Geral'} · {audienceOptions.find((option) => option.value === path.audience)?.label}
                    </p>
                  </div>
                  <span className="rounded-full bg-blue-100 px-2 py-1 text-[11px] font-semibold uppercase text-blue-700 dark:bg-blue-950/50 dark:text-blue-300">
                    {path.required ? 'Obrigatória' : 'Opcional'}
                  </span>
                </div>
                <p className="mt-3 line-clamp-2 text-sm text-gray-600 dark:text-gray-300">{path.description || 'Sem descrição.'}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {path.skillTags.slice(0, 5).map((tag) => (
                    <span key={tag} className="rounded-full bg-gray-100 px-2 py-1 text-xs font-semibold text-gray-600 dark:bg-gray-800 dark:text-gray-300">
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            ))}
            {snapshot.learningPaths.length === 0 && (
              <p className="text-sm text-gray-600 dark:text-gray-300">Nenhuma trilha cadastrada.</p>
            )}
          </div>
        </section>

        <section className="space-y-4">
          <div className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-950">
            <h3 className="font-semibold text-gray-900 dark:text-white">Nova trilha</h3>
            <div className="mt-4 space-y-3">
              <Input label="Nome" value={pathForm.name} onChange={(event) => setPathForm((current) => ({ ...current, name: event.target.value }))} />
              <Select label="Produto" value={pathForm.productId} onChange={(event) => setPathForm((current) => ({ ...current, productId: event.target.value }))} options={productOptions} placeholder="Geral" />
              <Select label="Público" value={pathForm.audience} onChange={(event) => setPathForm((current) => ({ ...current, audience: event.target.value as CorporateLearningPath['audience'] }))} options={audienceOptions} />
              <Input label="Skills (separadas por vírgula)" value={pathForm.skillTags} onChange={(event) => setPathForm((current) => ({ ...current, skillTags: event.target.value }))} />
              <Input label="Descrição" value={pathForm.description} onChange={(event) => setPathForm((current) => ({ ...current, description: event.target.value }))} />
              <label className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300">
                <input
                  type="checkbox"
                  checked={pathForm.required}
                  onChange={(event) => setPathForm((current) => ({ ...current, required: event.target.checked }))}
                  className="h-4 w-4 rounded border-gray-300 text-accent-600 focus:ring-accent-500"
                />
                Trilha obrigatória
              </label>
              <Button onClick={() => void handleCreatePath()} loading={saving} className="w-full">
                <Plus size={16} />
                Criar trilha
              </Button>
            </div>
          </div>
        </section>
      </div>

      <div className="mt-6 grid gap-4 xl:grid-cols-3">
        <section className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-950">
          <h3 className="font-semibold text-gray-900 dark:text-white">Nova certificação</h3>
          <div className="mt-4 space-y-3">
            <Select label="Trilha" value={certificationForm.learningPathId} onChange={(event) => setCertificationForm((current) => ({ ...current, learningPathId: event.target.value }))} options={pathOptions} placeholder="Selecione" />
            <Input label="Nome" value={certificationForm.name} onChange={(event) => setCertificationForm((current) => ({ ...current, name: event.target.value }))} />
            <Input label="Nota mínima" type="number" value={String(certificationForm.requiredScore)} onChange={(event) => setCertificationForm((current) => ({ ...current, requiredScore: Number(event.target.value) }))} />
            <Input label="Validade (meses)" type="number" value={String(certificationForm.validityMonths)} onChange={(event) => setCertificationForm((current) => ({ ...current, validityMonths: Number(event.target.value) }))} />
            <Button onClick={() => void handleCreateCertification()} loading={saving} variant="secondary" className="w-full">
              Criar certificação
            </Button>
          </div>
        </section>

        <section className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-950">
          <h3 className="font-semibold text-gray-900 dark:text-white">Registrar certificado</h3>
          <div className="mt-4 space-y-3">
            <Select label="Certificação" value={awardForm.certificationId} onChange={(event) => setAwardForm((current) => ({ ...current, certificationId: event.target.value }))} options={certificationOptions} placeholder="Selecione" />
            <Select label="Usuário interno" value={awardForm.userId} onChange={(event) => setAwardForm((current) => ({ ...current, userId: event.target.value, clientId: '' }))} options={userOptions} placeholder="Selecione" />
            <Select label="Cliente" value={awardForm.clientId} onChange={(event) => setAwardForm((current) => ({ ...current, clientId: event.target.value, userId: '' }))} options={clientOptions} placeholder="Selecione" />
            <Select label="Status" value={awardForm.status} onChange={(event) => setAwardForm((current) => ({ ...current, status: event.target.value as CorporateCertificationAward['status'] }))} options={awardStatusOptions} />
            <Input label="Nota" type="number" value={String(awardForm.score)} onChange={(event) => setAwardForm((current) => ({ ...current, score: Number(event.target.value) }))} />
            <Button onClick={() => void handleCreateAward()} loading={saving} variant="success" className="w-full">
              Registrar certificado
            </Button>
          </div>
        </section>

        <section className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-950">
          <h3 className="font-semibold text-gray-900 dark:text-white">Matriz de competências</h3>
          <div className="mt-4 space-y-3">
            <Input label="Competência" value={skillForm.skillName} onChange={(event) => setSkillForm((current) => ({ ...current, skillName: event.target.value }))} />
            <Select label="Usuário interno" value={skillForm.userId} onChange={(event) => setSkillForm((current) => ({ ...current, userId: event.target.value, clientId: '' }))} options={userOptions} placeholder="Selecione" />
            <Select label="Cliente" value={skillForm.clientId} onChange={(event) => setSkillForm((current) => ({ ...current, clientId: event.target.value, userId: '' }))} options={clientOptions} placeholder="Selecione" />
            <div className="grid gap-3 md:grid-cols-2">
              <Input label="Nível atual" type="number" value={String(skillForm.level)} onChange={(event) => setSkillForm((current) => ({ ...current, level: Number(event.target.value) }))} />
              <Input label="Nível alvo" type="number" value={String(skillForm.targetLevel)} onChange={(event) => setSkillForm((current) => ({ ...current, targetLevel: Number(event.target.value) }))} />
            </div>
            <Button onClick={() => void handleCreateSkill()} loading={saving} variant="secondary" className="w-full">
              Registrar skill
            </Button>
          </div>
        </section>
      </div>

      <div className="mt-6 grid gap-4 xl:grid-cols-2">
        <section className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-950">
          <h3 className="font-semibold text-gray-900 dark:text-white">Certificados recentes</h3>
          <div className="mt-3 space-y-2">
            {snapshot.awards.slice(0, 8).map((award) => (
              <div key={award.id} className="rounded-lg bg-gray-50 p-3 dark:bg-gray-900">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-gray-900 dark:text-white">{award.certificationName}</p>
                    <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">{award.userName || award.clientName || 'Sem destinatário'} · {statusLabel[award.status]}</p>
                  </div>
                  <span className="text-xs font-semibold text-blue-700 dark:text-blue-300">{award.score ?? '-'} pts</span>
                </div>
              </div>
            ))}
            {snapshot.awards.length === 0 && <p className="text-sm text-gray-600 dark:text-gray-300">Nenhum certificado registrado.</p>}
          </div>
        </section>

        <section className="rounded-lg border border-amber-100 bg-amber-50 p-4 dark:border-amber-900/50 dark:bg-amber-950/20">
          <h3 className="font-semibold text-gray-900 dark:text-white">Riscos e plano de ação</h3>
          <div className="mt-3 space-y-2">
            {[...snapshot.riskRadar, ...snapshot.actionPlan].slice(0, 8).map((item) => (
              <div key={item.title} className="rounded-lg bg-white p-3 dark:bg-gray-950">
                <p className="text-sm font-semibold text-gray-900 dark:text-white">{item.title}</p>
                <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
                  {'description' in item ? item.description : `${item.ownerRole} · ${item.deadline}`}
                </p>
              </div>
            ))}
            {snapshot.riskRadar.length === 0 && snapshot.actionPlan.length === 0 && (
              <p className="text-sm text-gray-600 dark:text-gray-300">Sem riscos relevantes no momento.</p>
            )}
          </div>
        </section>
      </div>
    </Card>
  );
};
