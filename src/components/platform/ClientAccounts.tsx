import React, { useEffect, useRef, useState } from 'react';
import { Activity, BookOpen, Building2, FileText, GraduationCap, HeartPulse, Mail, Phone, Users } from 'lucide-react';
import type { Client360Snapshot, ClientAccount, Company } from '../../types';
import { useData } from '../../contexts/DataContext';
import { useAuth } from '../../contexts/AuthContext';
import { CompanyForm } from '../companies/CompanyForm';
import { api } from '../../services/api';
import { PlatformGuard } from './PlatformGuard';
import { Card } from '../common/Card';
import { Input } from '../common/Input';
import { Select } from '../common/Select';
import { Button } from '../common/Button';
import { Modal } from '../common/Modal';
import { useToast } from '../../contexts/ToastContext';
import { CustomerHealthPanel } from './CustomerHealthPanel';

const clientStatusOptions = [
  { value: 'lead', label: 'Lead' },
  { value: 'active', label: 'Ativo' },
  { value: 'on_hold', label: 'Em espera' },
  { value: 'inactive', label: 'Inativo' },
];

const emptyForm = {
  company: '',
  cnpj: '',
  segment: '',
  implantedSystem: '',
  responsibleName: '',
  phone: '',
  email: '',
  status: 'active' as ClientAccount['status'],
};

export const ClientAccounts: React.FC = () => (
  <PlatformGuard
    title="Clientes da Implantação"
    description="Gerencie a base de clientes finais por organização, isolando carteiras, sistemas implantados e responsáveis."
  >
    {({ organizationId }) => <ClientAccountsContent organizationId={organizationId} />}
  </PlatformGuard>
);

export const ClientAccountsContent: React.FC<{ organizationId: string }> = ({ organizationId }) => {
  const { showError, showSuccess } = useToast();
  const { companies, addCompany } = useData();
  const { user } = useAuth();
  const canLink = user?.role === 'admin_saas' || user?.role === 'project_manager';
  const canCreateCompanyHere = canLink && user?.organizationId === organizationId;
  const [selectedCompanies, setSelectedCompanies] = useState<Record<string, string>>({});
  const [linkingId, setLinkingId] = useState<string | null>(null);
  const linkingRef = useRef(false);
  const [showCompanyForm, setShowCompanyForm] = useState(false);
  const [savingCompany, setSavingCompany] = useState(false);
  const savingCompanyRef = useRef(false);
  const [clients, setClients] = useState<ClientAccount[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [snapshot, setSnapshot] = useState<Client360Snapshot | null>(null);
  const [snapshotLoadingId, setSnapshotLoadingId] = useState<string | null>(null);

  const loadClients = async () => {
    try {
      setLoading(true);
      setClients(await api.platform.getClients(organizationId));
    } catch (error) {
      console.error('Error loading clients:', error);
      showError('Falha ao carregar clientes', 'Não foi possível buscar os clientes da organização.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadClients();
  }, [organizationId]);

  const handleSubmit = async () => {
    if (!form.company.trim()) {
      showError('Cliente obrigatório', 'Informe o nome da empresa cliente.');
      return;
    }

    try {
      setSaving(true);
      const created = await api.platform.createClient({
        organizationId,
        company: form.company.trim(),
        cnpj: form.cnpj || undefined,
        segment: form.segment || undefined,
        implantedSystem: form.implantedSystem || undefined,
        responsibleName: form.responsibleName || undefined,
        phone: form.phone || undefined,
        email: form.email || undefined,
        status: form.status,
        metadata: {},
      });
      setClients((previous) => [created, ...previous]);
      setForm(emptyForm);
      showSuccess('Cliente criado', 'O cliente foi adicionado ao tenant atual.');
    } catch (error) {
      console.error('Error creating client:', error);
      showError('Falha ao criar cliente', 'Não foi possível salvar o cliente.');
    } finally {
      setSaving(false);
    }
  };

  const handleLink = async (client: ClientAccount) => {
    const companyId=selectedCompanies[client.id];
    const company=companies.find(item=>item.id===companyId);
    if (!company || linkingRef.current) return;
    const accepted=window.confirm(`Vincular ${client.company} a ${company.fantasyName || company.name} (CNPJ ${company.cnpj})? Projetos já existentes dessa empresa poderão aparecer no Cliente 360 e, conforme permissões, no portal. Confira antes de confirmar. A troca não está disponível nesta tela.`);
    if (!accepted) return;
    linkingRef.current=true; setLinkingId(client.id);
    try {
      await api.platform.linkClientCompany(client.id,companyId);
      setClients(previous=>previous.map(item=>item.id===client.id ? {...item,legacyCompanyId:companyId} : item));
      showSuccess('Empresa vinculada', 'A empresa vinculada pode ser selecionada no cadastro de projetos.');
    } catch (error) {
      showError('Não foi possível confirmar o vínculo', `${error instanceof Error ? error.message : 'Falha de comunicação.'} Recarregue a carteira antes de tentar novamente.`);
    } finally { linkingRef.current=false; setLinkingId(null); }
  };

  const handleCreateCompany = async (data: Partial<Company>) => {
    if (savingCompanyRef.current) return;
    savingCompanyRef.current=true; setSavingCompany(true);
    try {
      await addCompany(data as Omit<Company, 'id' | 'createdAt' | 'updatedAt'>);
      setShowCompanyForm(false);
      showSuccess('Empresa cadastrada', 'Agora confira o CNPJ e vincule-a ao cliente desejado.');
    } catch (error) {
      showError('Não foi possível confirmar a empresa', `${error instanceof Error ? error.message : 'Falha de comunicação.'} Confira a lista antes de tentar novamente.`);
    } finally { savingCompanyRef.current=false; setSavingCompany(false); }
  };

  const handleOpenClient360 = async (clientId: string) => {
    try {
      setSnapshotLoadingId(clientId);
      setSnapshot(await api.platform.getClient360(clientId));
    } catch (error) {
      console.error('Error loading client 360:', error);
      showError('Falha no Cliente 360', 'Não foi possível consolidar os dados do cliente.');
    } finally {
      setSnapshotLoadingId(null);
    }
  };

  const healthTone = snapshot?.customerSuccess.classification === 'critico'
    ? 'text-rose-600 dark:text-rose-300'
    : snapshot?.customerSuccess.classification === 'atencao'
      ? 'text-amber-600 dark:text-amber-300'
      : 'text-emerald-600 dark:text-emerald-300';

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Clientes</h1>
        <p className="text-gray-600 dark:text-gray-300">
          Cada cliente final fica vinculado à organização SaaS atual, separado das demais empresas da plataforma.
        </p>
      </div>

      {canLink ? <CustomerHealthPanel organizationId={organizationId} /> : <p className="text-sm text-amber-700 dark:text-amber-300">Cliente 360 e saúde da carteira estão temporariamente restritos à gestão até haver escopo seguro por projeto.</p>}

      <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <Card className="border border-gray-200/70 bg-white/90 dark:border-gray-700 dark:bg-gray-800/80">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Carteira de clientes</h2>
            <Button variant="ghost" onClick={() => void loadClients()} loading={loading}>
              Recarregar
            </Button>
          </div>

          <div className="space-y-3">
            {clients.length === 0 && !loading ? (
              <p className="text-sm text-gray-500 dark:text-gray-400">Nenhum cliente cadastrado neste tenant.</p>
            ) : (
              clients.map((client) => (
                <div
                  key={client.id}
                  className="rounded-2xl border border-gray-200/70 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-900/60"
                >
                  <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <Building2 size={18} className="text-accent-600 dark:text-accent-300" />
                        <h3 className="font-semibold text-gray-900 dark:text-white">{client.company}</h3>
                      </div>
                      <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
                        {client.segment || 'Segmento não informado'} • {client.implantedSystem || 'Sistema não informado'}
                      </p>
                    </div>
                    <span className="rounded-full bg-accent-100 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-accent-700 dark:bg-accent-900/40 dark:text-accent-300">
                      {client.status}
                    </span>
                  </div>

                  <div className="mt-4 grid gap-2 text-sm text-gray-600 dark:text-gray-300 md:grid-cols-2">
                    <p><Users size={14} className="mr-2 inline" />{client.responsibleName || 'Sem responsável'}</p>
                    <p><Mail size={14} className="mr-2 inline" />{client.email || 'Sem email'}</p>
                    <p><Phone size={14} className="mr-2 inline" />{client.phone || 'Sem telefone'}</p>
                    <p>CNPJ: {client.cnpj || 'Não informado'}</p>
                  </div>

                  <div className="mt-4 border-t border-gray-200 pt-3 dark:border-gray-700">
                    {client.legacyCompanyId ? (
                      <p className="text-sm text-gray-600 dark:text-gray-300">Empresa vinculada: {companies.find(item=>item.id===client.legacyCompanyId)?.fantasyName || 'empresa já vinculada'}</p>
                    ) : (
                      <>
                        <p className="text-sm text-amber-700 dark:text-amber-300">Sem empresa vinculada: projetos da empresa não aparecerão neste cliente até que o vínculo seja feito.</p>
                        {canLink && <div className="mt-2 flex flex-wrap items-end gap-2">
                          <div className="min-w-64 flex-1"><Select aria-label={`Empresa para ${client.company}`} value={selectedCompanies[client.id] || ''} onChange={e=>setSelectedCompanies(previous=>({...previous,[client.id]:e.target.value}))}
                            options={[{value:'',label:'Selecione uma empresa'},...companies.filter(item=>item.organizationId===organizationId).map(item=>({value:item.id,label:`${item.fantasyName || item.name} · ${item.cnpj}`}))]} /></div>
                          <Button size="sm" disabled={!selectedCompanies[client.id] || Boolean(linkingId)} loading={linkingId===client.id} onClick={()=>void handleLink(client)}>Vincular empresa</Button>
                        </div>}
                      </>
                    )}
                  </div>
                  {canLink && <div className="mt-4">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => void handleOpenClient360(client.id)}
                      loading={snapshotLoadingId === client.id}
                    >
                      Cliente 360
                    </Button>
                  </div>}
                </div>
              ))
            )}
          </div>
        </Card>

        <Card className="border border-gray-200/70 bg-white/90 dark:border-gray-700 dark:bg-gray-800/80">
          <div className="mb-4">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Novo cliente</h2>
            <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
              Estrutura alinhada para implantação de ERP, CRM e sistemas corporativos.
            </p>
          </div>

          <div className="space-y-4">
            <Input label="Empresa" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} />
            <Input label="CNPJ" value={form.cnpj} onChange={(e) => setForm({ ...form, cnpj: e.target.value })} />
            <Input label="Segmento" value={form.segment} onChange={(e) => setForm({ ...form, segment: e.target.value })} />
            <Input
              label="Sistema implantado"
              value={form.implantedSystem}
              onChange={(e) => setForm({ ...form, implantedSystem: e.target.value })}
            />
            <Input
              label="Responsável"
              value={form.responsibleName}
              onChange={(e) => setForm({ ...form, responsibleName: e.target.value })}
            />
            <Input label="Telefone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            <Input label="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            <Select
              label="Status"
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value as ClientAccount['status'] })}
              options={clientStatusOptions}
            />
            <Button onClick={handleSubmit} loading={saving}>
              Salvar cliente
            </Button>
            {canCreateCompanyHere && <div className="border-t border-gray-200 pt-4 dark:border-gray-700">
              <p className="mb-2 text-sm text-gray-600 dark:text-gray-300">Não encontrou a empresa para vincular? Cadastre-a com seus dados reais; depois confirme o vínculo na carteira.</p>
              <Button variant="secondary" onClick={()=>setShowCompanyForm(true)}>Cadastrar empresa para projeto</Button>
            </div>}
          </div>
        </Card>
      </div>

      <Modal isOpen={showCompanyForm} onClose={()=>{if (!savingCompanyRef.current) setShowCompanyForm(false);}} title="Cadastrar empresa" size="xl">
        <CompanyForm saving={savingCompany} onSave={handleCreateCompany} onCancel={()=>{if (!savingCompanyRef.current) setShowCompanyForm(false);}} />
      </Modal>

      <Modal
        isOpen={!!snapshot}
        onClose={() => setSnapshot(null)}
        title={snapshot ? `Cliente 360: ${snapshot.client.company}` : 'Cliente 360'}
        size="xl"
      >
        {snapshot && (
          <div className="space-y-5">
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
              <div className="rounded-2xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-900">
                <div className="flex items-center gap-2">
                  <HeartPulse size={18} className={healthTone} />
                  <p className="text-sm font-semibold text-gray-700 dark:text-gray-300">Score operacional simplificado</p>
                </div>
                <p className={`mt-3 text-3xl font-bold ${healthTone}`}>{snapshot.customerSuccess.healthScore}/100</p>
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">Não inclui uso ou NPS; difere do score de carteira.</p>
                <p className="mt-1 text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">
                  {snapshot.customerSuccess.classification}
                </p>
              </div>
              <div className="rounded-2xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-900">
                <div className="flex items-center gap-2">
                  <Activity size={18} className="text-blue-600 dark:text-blue-300" />
                  <p className="text-sm font-semibold text-gray-700 dark:text-gray-300">Projetos</p>
                </div>
                <p className="mt-3 text-3xl font-bold text-gray-900 dark:text-white">{snapshot.projects.length}</p>
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">em histórico operacional</p>
              </div>
              <div className="rounded-2xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-900">
                <div className="flex items-center gap-2">
                  <Users size={18} className="text-rose-600 dark:text-rose-300" />
                  <p className="text-sm font-semibold text-gray-700 dark:text-gray-300">Chamados abertos</p>
                </div>
                <p className="mt-3 text-3xl font-bold text-gray-900 dark:text-white">{snapshot.support.openTickets.length}</p>
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{snapshot.support.overdueSla} SLA vencidos</p>
              </div>
              <div className="rounded-2xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-900">
                <div className="flex items-center gap-2">
                  <BookOpen size={18} className="text-emerald-600 dark:text-emerald-300" />
                  <p className="text-sm font-semibold text-gray-700 dark:text-gray-300">Conhecimento</p>
                </div>
                <p className="mt-3 text-3xl font-bold text-gray-900 dark:text-white">{snapshot.knowledgeArticles.length}</p>
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">artigos vinculados</p>
              </div>
            </div>

            <div className="grid gap-5 xl:grid-cols-[1.1fr_0.9fr]">
              <section className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-900">
                <h3 className="font-semibold text-gray-900 dark:text-white">Projetos e implantação</h3>
                <div className="mt-3 space-y-3">
                  {snapshot.projects.slice(0, 6).map((project) => (
                    <div key={project.id} className="rounded-xl bg-gray-50 p-3 dark:bg-gray-800">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-semibold text-gray-900 dark:text-white">{project.name}</p>
                          <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
                            {project.currentPhaseName || 'Sem fase atual'} • {Math.round(project.progressPercentual)}%
                          </p>
                        </div>
                        <span className="rounded-full bg-accent-100 px-2 py-1 text-xs font-semibold uppercase text-accent-700 dark:bg-accent-900/40 dark:text-accent-300">
                          {project.status}
                        </span>
                      </div>
                    </div>
                  ))}
                  {snapshot.projects.length === 0 && (
                    <p className="text-sm text-gray-500 dark:text-gray-400">Nenhum projeto vinculado ao cliente.</p>
                  )}
                </div>
              </section>

              <section className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-900">
                <h3 className="font-semibold text-gray-900 dark:text-white">Sinais de Customer Success</h3>
                <div className="mt-3 flex flex-wrap gap-2">
                  {snapshot.customerSuccess.signals.map((signal) => (
                    <span key={signal} className="rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                      {signal}
                    </span>
                  ))}
                </div>
                <div className="mt-4 space-y-3">
                  {snapshot.customerSuccess.actions.slice(0, 5).map((action) => (
                    <div key={action.id} className="rounded-xl bg-gray-50 p-3 dark:bg-gray-800">
                      <p className="font-semibold text-gray-900 dark:text-white">{action.title}</p>
                      <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">{action.healthSignal || action.actionType}</p>
                    </div>
                  ))}
                  {snapshot.customerSuccess.actions.length === 0 && (
                    <p className="text-sm text-gray-500 dark:text-gray-400">Nenhuma ação de CS aberta.</p>
                  )}
                </div>
              </section>
            </div>

            <div className="grid gap-5 xl:grid-cols-3">
              <section className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-900">
                <div className="mb-3 flex items-center gap-2">
                  <GraduationCap size={18} className="text-blue-600 dark:text-blue-300" />
                  <h3 className="font-semibold text-gray-900 dark:text-white">Treinamentos</h3>
                </div>
                <div className="space-y-2">
                  {snapshot.trainings.slice(0, 5).map((training) => (
                    <p key={training.id} className="rounded-xl bg-gray-50 p-3 text-sm text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                      {training.moduleName} • {training.status}
                    </p>
                  ))}
                  {snapshot.trainings.length === 0 && <p className="text-sm text-gray-500 dark:text-gray-400">Sem treinamentos registrados.</p>}
                </div>
              </section>

              <section className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-900">
                <div className="mb-3 flex items-center gap-2">
                  <FileText size={18} className="text-amber-600 dark:text-amber-300" />
                  <h3 className="font-semibold text-gray-900 dark:text-white">Documentos</h3>
                </div>
                <div className="space-y-2">
                  {snapshot.documents.slice(0, 5).map((document) => (
                    <p key={document.id} className="rounded-xl bg-gray-50 p-3 text-sm text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                      {document.title} • {document.category}
                    </p>
                  ))}
                  {snapshot.documents.length === 0 && <p className="text-sm text-gray-500 dark:text-gray-400">Sem documentos vinculados.</p>}
                </div>
              </section>

              <section className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-900">
                <div className="mb-3 flex items-center gap-2">
                  <BookOpen size={18} className="text-emerald-600 dark:text-emerald-300" />
                  <h3 className="font-semibold text-gray-900 dark:text-white">Artigos gerados</h3>
                </div>
                <div className="space-y-2">
                  {snapshot.knowledgeArticles.slice(0, 5).map((article) => (
                    <p key={article.id} className="rounded-xl bg-gray-50 p-3 text-sm text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                      {article.title} • {article.status}
                    </p>
                  ))}
                  {snapshot.knowledgeArticles.length === 0 && <p className="text-sm text-gray-500 dark:text-gray-400">Sem artigos vinculados.</p>}
                </div>
              </section>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
