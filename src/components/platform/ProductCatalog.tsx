import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Boxes, CheckCircle2, ClipboardList, GitBranch, Package, Plus, RefreshCcw, Rocket, Timer } from 'lucide-react';
import type { ProductBacklogItem, SoftwareProduct } from '../../types';
import { api } from '../../services/api';
import { useToast } from '../../contexts/ToastContext';
import { useData } from '../../contexts/DataContext';
import { useAuth } from '../../contexts/AuthContext';
import { PlatformGuard } from './PlatformGuard';
import { Card } from '../common/Card';
import { Button } from '../common/Button';
import { Input } from '../common/Input';
import { Select } from '../common/Select';
import { ProductPlanningPanel } from './ProductPlanningPanel';
import { ProductQualityPanel } from './ProductQualityPanel';

const emptyProductForm = {
  name: '',
  code: '',
  version: '',
  description: '',
  supportSlaHours: 24,
  status: 'active' as SoftwareProduct['status'],
};

const emptyModuleForm = {
  productId: '',
  name: '',
  description: '',
};

const emptyBacklogForm = {
  productId: '',
  projectId: '',
  title: '',
  description: '',
  itemType: 'improvement' as ProductBacklogItem['itemType'],
  origin: 'internal' as ProductBacklogItem['origin'],
  impact: 3,
  urgency: 3,
  roi: 3,
  estimateHours: 0,
};

const emptyReleaseForm = {
  productId: '',
  version: '',
  title: '',
  description: '',
  releaseDate: '',
  trainingRequired: false,
};

const statusOptions = [
  { value: 'active', label: 'Ativo' },
  { value: 'inactive', label: 'Inativo' },
  { value: 'deprecated', label: 'Descontinuado' },
];

const statusLabel: Record<SoftwareProduct['status'], string> = {
  active: 'Ativo',
  inactive: 'Inativo',
  deprecated: 'Descontinuado',
};

const backlogTypeOptions = [
  { value: 'bug', label: 'Correção' },
  { value: 'improvement', label: 'Melhoria' },
  { value: 'feature', label: 'Nova funcionalidade' },
  { value: 'technical_debt', label: 'Débito técnico' },
  { value: 'internal_project', label: 'Projeto interno' },
];

const backlogOriginOptions = [
  { value: 'implementation', label: 'Implantação' },
  { value: 'customer_success', label: 'Customer Success' },
  { value: 'commercial', label: 'Comercial' },
  { value: 'directorship', label: 'Diretoria' },
  { value: 'internal', label: 'Interna' },
];

const backlogStatusLabel: Record<ProductBacklogItem['status'], string> = {
  backlog: 'Backlog',
  analysis: 'Análise',
  refinement: 'Refinamento',
  approved: 'Aprovado',
  sprint: 'Sprint',
  development: 'Desenvolvimento',
  qa: 'QA',
  homologation: 'Homologação',
  production: 'Produção',
  cancelled: 'Cancelado',
};

export const ProductCatalog: React.FC = () => (
  <PlatformGuard
    title="Produtos e Sistemas"
    description="Gerencie os sistemas oferecidos pela Software House, seus módulos, checklists e SLA de suporte."
  >
    {({ organizationId }) => <ProductCatalogContent organizationId={organizationId} />}
  </PlatformGuard>
);

export const ProductCatalogContent: React.FC<{ organizationId: string }> = ({ organizationId }) => {
  const { showError, showSuccess } = useToast();
  const { projects } = useData();
  const { user } = useAuth();
  const manager = user?.role === 'admin_saas' || user?.role === 'project_manager';
  const canMove = manager || user?.role === 'developer';
  const savingBacklogRef = useRef(false);
  const [products, setProducts] = useState<SoftwareProduct[]>([]);
  const [productForm, setProductForm] = useState(emptyProductForm);
  const [moduleForm, setModuleForm] = useState(emptyModuleForm);
  const [backlogForm, setBacklogForm] = useState(emptyBacklogForm);
  const [releaseForm, setReleaseForm] = useState(emptyReleaseForm);
  const [selectedProductId, setSelectedProductId] = useState('');
  const [loading, setLoading] = useState(false);
  const [savingProduct, setSavingProduct] = useState(false);
  const [savingModule, setSavingModule] = useState(false);
  const [savingBacklog, setSavingBacklog] = useState(false);
  const [savingRelease, setSavingRelease] = useState(false);

  const productOptions = useMemo(
    () => products.map((product) => ({ value: product.id, label: product.name })),
    [products]
  );

  const selectedProduct = useMemo(
    () => products.find((product) => product.id === selectedProductId) || products[0] || null,
    [products, selectedProductId]
  );

  const selectedBacklog = selectedProduct?.backlogItems || [];
  const selectedReleases = selectedProduct?.releases || [];
  const backlogSummary = useMemo(() => ({
    total: products.reduce((total, product) => total + (product.backlogItems?.length || 0), 0),
    bugs: products.reduce((total, product) => total + (product.backlogItems || []).filter((item) => item.itemType === 'bug').length, 0),
    releases: products.reduce((total, product) => total + (product.releases?.length || 0), 0),
  }), [products]);

  const loadProducts = async () => {
    try {
      setLoading(true);
      const loadedProducts = await api.platform.getProducts(organizationId);
      setProducts(loadedProducts);
      if (!selectedProductId && loadedProducts[0]) {
        setSelectedProductId(loadedProducts[0].id);
        setBacklogForm((previous) => ({ ...previous, productId: loadedProducts[0].id }));
        setReleaseForm((previous) => ({ ...previous, productId: loadedProducts[0].id }));
      }
    } catch (error) {
      console.error('Error loading products:', error);
      showError('Falha ao carregar produtos', 'Não foi possível buscar o catálogo de sistemas.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setProducts([]); setSelectedProductId('');
    void loadProducts();
  }, [organizationId]);

  const handleCreateProduct = async () => {
    if (!productForm.name.trim()) {
      showError('Produto obrigatório', 'Informe o nome do sistema ou produto.');
      return;
    }

    try {
      setSavingProduct(true);
      const created = await api.platform.createProduct({
        organizationId,
        name: productForm.name.trim(),
        code: productForm.code.trim() || undefined,
        version: productForm.version.trim() || undefined,
        description: productForm.description.trim() || undefined,
        status: productForm.status,
        supportSlaHours: Number(productForm.supportSlaHours) || 24,
      });
      setProducts((previous) => [created, ...previous.filter((product) => product.id !== created.id)]);
      setProductForm(emptyProductForm);
      showSuccess('Produto salvo', 'O catálogo foi atualizado.');
    } catch (error) {
      console.error('Error creating product:', error);
      showError('Falha ao salvar produto', 'Não foi possível gravar o sistema.');
    } finally {
      setSavingProduct(false);
    }
  };

  const handleCreateModule = async () => {
    if (!moduleForm.productId || !moduleForm.name.trim()) {
      showError('Módulo incompleto', 'Selecione o produto e informe o nome do módulo.');
      return;
    }

    try {
      setSavingModule(true);
      const created = await api.platform.addProductModule(moduleForm.productId, {
        name: moduleForm.name.trim(),
        description: moduleForm.description.trim() || undefined,
      });
      setProducts((previous) =>
        previous.map((product) =>
          product.id === moduleForm.productId
            ? { ...product, modules: [...(product.modules || []), created] }
            : product
        )
      );
      setModuleForm(emptyModuleForm);
      showSuccess('Módulo adicionado', 'O produto recebeu um novo módulo.');
    } catch (error) {
      console.error('Error creating product module:', error);
      showError('Falha ao salvar módulo', 'Não foi possível adicionar o módulo.');
    } finally {
      setSavingModule(false);
    }
  };

  const handleCreateBacklogItem = async () => {
    const productId = backlogForm.productId || selectedProduct?.id;
    if (!productId || !backlogForm.title.trim() || (!manager && !backlogForm.projectId)) {
      showError('Backlog incompleto', 'Informe o produto, título e, quando exigido, um projeto atribuído.');
      return;
    }

    if (savingBacklogRef.current) return;
    savingBacklogRef.current = true;
    try {
      setSavingBacklog(true);
      const created = await api.platform.createProductBacklogItem(productId, {
        title: backlogForm.title.trim(),
        projectId: backlogForm.projectId || undefined,
        description: backlogForm.description.trim() || undefined,
        itemType: backlogForm.itemType,
        origin: backlogForm.origin,
        impact: backlogForm.impact,
        urgency: backlogForm.urgency,
        roi: backlogForm.roi,
        estimateHours: backlogForm.estimateHours,
      });
      setProducts((previous) =>
        previous.map((product) =>
          product.id === productId
            ? { ...product, backlogItems: [created, ...(product.backlogItems || [])] }
            : product
        )
      );
      setBacklogForm({ ...emptyBacklogForm, productId });
      showSuccess('Backlog atualizado', 'Item priorizado no produto.');
    } catch (error) {
      console.error('Error creating product backlog item:', error);
      showError('Não foi possível confirmar o item', `${error instanceof Error ? error.message : 'Falha de comunicação.'} Recarregue o backlog antes de tentar novamente.`);
    } finally {
      savingBacklogRef.current = false;
      setSavingBacklog(false);
    }
  };

  const handleCreateRelease = async () => {
    const productId = releaseForm.productId || selectedProduct?.id;
    if (!productId || !releaseForm.version.trim() || !releaseForm.title.trim()) {
      showError('Release incompleta', 'Informe produto, versão e título da release.');
      return;
    }

    try {
      setSavingRelease(true);
      const selectedItems = (products.find((product) => product.id === productId)?.backlogItems || [])
        .filter((item) => ['approved', 'sprint', 'development', 'qa', 'homologation'].includes(item.status))
        .slice(0, 8)
        .map((item) => item.id);
      const created = await api.platform.createProductRelease(productId, {
        version: releaseForm.version.trim(),
        title: releaseForm.title.trim(),
        description: releaseForm.description.trim() || undefined,
        releaseDate: releaseForm.releaseDate || undefined,
        trainingRequired: releaseForm.trainingRequired,
        backlogItemIds: selectedItems,
      });
      setProducts((previous) =>
        previous.map((product) =>
          product.id === productId
            ? {
                ...product,
                releases: [created, ...(product.releases || [])],
                backlogItems: (product.backlogItems || []).map((item) =>
                  selectedItems.includes(item.id) ? { ...item, targetReleaseId: created.id, status: item.status === 'backlog' ? 'approved' : item.status } : item
                ),
              }
            : product
        )
      );
      setReleaseForm({ ...emptyReleaseForm, productId });
      showSuccess('Release criada', 'Release notes e comunicado foram gerados.');
    } catch (error) {
      console.error('Error creating product release:', error);
      showError('Falha na release', 'Não foi possível criar a release.');
    } finally {
      setSavingRelease(false);
    }
  };

  const handleMoveBacklogStatus = async (item: ProductBacklogItem, status: ProductBacklogItem['status']) => {
    try {
      const updated = await api.platform.updateProductBacklogItem(item.id, { status });
      setProducts((previous) =>
        previous.map((product) =>
          product.id === updated.productId
            ? {
                ...product,
                backlogItems: (product.backlogItems || []).map((backlogItem) => backlogItem.id === updated.id ? updated : backlogItem),
              }
            : product
        )
      );
    } catch (error) {
      console.error('Error moving product backlog item:', error);
      showError('Falha ao mover item', 'Não foi possível atualizar o status do backlog.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Produtos e Sistemas</h1>
        <p className="text-gray-600 dark:text-gray-300">
          Catálogo operacional para implantação, treinamento e suporte dos sistemas comercializados.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-5">
        <div className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-800">
          <div className="flex items-center gap-3">
            <Package className="text-accent-600 dark:text-accent-300" size={22} />
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">Produtos ativos</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{products.filter((p) => p.status === 'active').length}</p>
            </div>
          </div>
        </div>
        <div className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-800">
          <div className="flex items-center gap-3">
            <Boxes className="text-blue-600 dark:text-blue-300" size={22} />
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">Módulos cadastrados</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{products.reduce((total, product) => total + (product.modules?.length || 0), 0)}</p>
            </div>
          </div>
        </div>
        <div className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-800">
          <div className="flex items-center gap-3">
            <Timer className="text-emerald-600 dark:text-emerald-300" size={22} />
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">SLA médio</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {products.length ? Math.round(products.reduce((total, product) => total + product.supportSlaHours, 0) / products.length) : 0}h
              </p>
            </div>
          </div>
        </div>
        <div className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-800">
          <div className="flex items-center gap-3">
            <ClipboardList className="text-indigo-600 dark:text-indigo-300" size={22} />
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">Backlog</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{backlogSummary.total}</p>
            </div>
          </div>
        </div>
        <div className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-800">
          <div className="flex items-center gap-3">
            <Rocket className="text-rose-600 dark:text-rose-300" size={22} />
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">Bugs</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{backlogSummary.bugs}</p>
            </div>
          </div>
        </div>
        <div className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-800">
          <div className="flex items-center gap-3">
            <GitBranch className="text-emerald-600 dark:text-emerald-300" size={22} />
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">Releases</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{manager ? backlogSummary.releases : '—'}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <Card className="border border-gray-200/70 bg-white/90 dark:border-gray-700 dark:bg-gray-800/80">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Catálogo</h2>
            <Button variant="ghost" onClick={() => void loadProducts()} loading={loading}>
              <RefreshCcw size={16} />
              Recarregar
            </Button>
          </div>

          <div className="grid gap-3 lg:grid-cols-2">
            {products.length === 0 && !loading ? (
              <p className="text-sm text-gray-500 dark:text-gray-400">Nenhum produto cadastrado.</p>
            ) : (
              products.map((product) => (
                <button
                  key={product.id}
                  type="button"
                  onClick={() => {
                    setSelectedProductId(product.id);
                    setBacklogForm((previous) => ({ ...previous, productId: product.id }));
                    setReleaseForm((previous) => ({ ...previous, productId: product.id }));
                  }}
                  className={`rounded-lg border p-4 text-left transition ${
                    selectedProduct?.id === product.id
                      ? 'border-accent-400 bg-accent-50 dark:border-accent-500 dark:bg-accent-900/20'
                      : 'border-gray-200 bg-gray-50 hover:border-gray-300 dark:border-gray-700 dark:bg-gray-900/60'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <Package size={18} className="text-accent-600 dark:text-accent-300" />
                        <h3 className="font-semibold text-gray-900 dark:text-white">{product.name}</h3>
                      </div>
                      <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">{product.description || 'Sem descrição cadastrada'}</p>
                    </div>
                    <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                      {statusLabel[product.status]}
                    </span>
                  </div>

                  <div className="mt-4 grid gap-2 text-sm text-gray-600 dark:text-gray-300">
                    <p><CheckCircle2 size={14} className="mr-2 inline" />Código: {product.code}</p>
                    <p><Timer size={14} className="mr-2 inline" />SLA suporte: {product.supportSlaHours}h</p>
                    <p>Versão: {product.version || 'Não informada'}</p>
                    <p>Módulos: {product.modules?.length || 0}</p>
                    <p>Backlog: {product.backlogItems?.length || 0}</p>
                    <p>Releases: {manager ? (product.releases?.length || 0) : 'indisponíveis'}</p>
                  </div>
                </button>
              ))
            )}
          </div>
        </Card>

        <div className="space-y-6">
          <Card className="border border-gray-200/70 bg-white/90 dark:border-gray-700 dark:bg-gray-800/80">
            <div className="mb-4">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Novo produto</h2>
              <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">Cadastre sistemas vendidos, implantados e suportados pela operação.</p>
            </div>

            <div className="space-y-4">
              <Input label="Nome" value={productForm.name} onChange={(e) => setProductForm({ ...productForm, name: e.target.value })} />
              <Input label="Código" value={productForm.code} onChange={(e) => setProductForm({ ...productForm, code: e.target.value })} />
              <Input label="Versão" value={productForm.version} onChange={(e) => setProductForm({ ...productForm, version: e.target.value })} />
              <Input label="SLA suporte (horas)" type="number" value={String(productForm.supportSlaHours)} onChange={(e) => setProductForm({ ...productForm, supportSlaHours: Number(e.target.value) })} />
              <Select label="Status" value={productForm.status} onChange={(e) => setProductForm({ ...productForm, status: e.target.value as SoftwareProduct['status'] })} options={statusOptions} />
              <textarea
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-accent-500 focus:outline-none focus:ring-2 focus:ring-accent-500/20 dark:border-gray-600 dark:bg-gray-900 dark:text-white"
                rows={3}
                placeholder="Descrição"
                value={productForm.description}
                onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
              />
              <Button onClick={handleCreateProduct} loading={savingProduct}>
                <Plus size={16} />
                Salvar produto
              </Button>
            </div>
          </Card>

          <Card className="border border-gray-200/70 bg-white/90 dark:border-gray-700 dark:bg-gray-800/80">
            <div className="mb-4">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Adicionar módulo</h2>
            </div>
            <div className="space-y-4">
              <Select label="Produto" value={moduleForm.productId} onChange={(e) => setModuleForm({ ...moduleForm, productId: e.target.value })} options={productOptions} placeholder="Selecione" />
              <Input label="Módulo" value={moduleForm.name} onChange={(e) => setModuleForm({ ...moduleForm, name: e.target.value })} />
              <Input label="Descrição" value={moduleForm.description} onChange={(e) => setModuleForm({ ...moduleForm, description: e.target.value })} />
              <Button onClick={handleCreateModule} loading={savingModule} variant="secondary">
                <Plus size={16} />
                Adicionar módulo
              </Button>
            </div>
          </Card>
        </div>
      </div>

      {selectedProduct && (
        <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
          <Card className="border border-gray-200/70 bg-white/90 dark:border-gray-700 dark:bg-gray-800/80">
            <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Backlog corporativo</h2>
                <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
                  {selectedProduct.name} • prioridade calculada por impacto, urgência e ROI.
                </p>
              </div>
              <Select
                value={selectedProduct.id}
                onChange={(e) => {
                  setSelectedProductId(e.target.value);
                  setBacklogForm((previous) => ({ ...previous, productId: e.target.value }));
                  setReleaseForm((previous) => ({ ...previous, productId: e.target.value }));
                }}
                options={productOptions}
              />
            </div>

            <div className="grid gap-3 lg:grid-cols-2">
              {selectedBacklog.length === 0 ? (
                <p className="text-sm text-gray-500 dark:text-gray-400">Nenhum item de backlog para este produto.</p>
              ) : (
                selectedBacklog.slice(0, 10).map((item) => (
                  <div key={item.id} className="rounded-2xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-900/60">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold text-gray-900 dark:text-white">{item.title}</p>
                        <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">{item.description || 'Sem descrição'}</p>
                      </div>
                      <span className="rounded-full bg-accent-100 px-2 py-1 text-xs font-bold text-accent-700 dark:bg-accent-900/40 dark:text-accent-300">
                        {item.priorityScore}
                      </span>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2 text-xs">
                      <span className="rounded-full bg-gray-100 px-2 py-1 font-semibold text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                        {backlogStatusLabel[item.status]}
                      </span>
                      <span className="rounded-full bg-blue-100 px-2 py-1 font-semibold text-blue-700 dark:bg-blue-950/50 dark:text-blue-300">
                        {item.itemType}
                      </span>
                      <span className="rounded-full bg-emerald-100 px-2 py-1 font-semibold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                        {item.origin}
                      </span>
                    </div>
                    <div className="mt-3 grid grid-cols-4 gap-2 text-center text-xs text-gray-600 dark:text-gray-300">
                      <span>Impacto {item.impact}</span>
                      <span>Urgência {item.urgency}</span>
                      <span>ROI {item.roi}</span>
                      <span>{Number(item.estimateHours || 0)}h</span>
                    </div>
                    {canMove && <p className="mt-3 text-xs text-gray-500">Conclusão em produção indisponível até haver validação verificável.</p>}
                    {canMove && <div className="mt-3 flex flex-wrap gap-2">
                      {(['analysis', 'approved', 'development', 'qa'] as ProductBacklogItem['status'][]).map((status) => (
                        <button
                          key={status}
                          type="button"
                          onClick={() => void handleMoveBacklogStatus(item, status)}
                          className="rounded-full bg-white px-2 py-1 text-xs font-semibold text-gray-600 shadow-sm hover:bg-gray-100 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
                        >
                          {backlogStatusLabel[status]}
                        </button>
                      ))}
                    </div>}
                  </div>
                ))
              )}
            </div>
          </Card>

          <div className="space-y-6">
            <Card className="border border-gray-200/70 bg-white/90 dark:border-gray-700 dark:bg-gray-800/80">
              <div className="mb-4">
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Novo item de backlog</h2>
                <p className="mt-1 text-sm text-gray-500">Itens vinculados a projetos são visíveis apenas a pessoas atribuídas e à gestão.</p>
              </div>
              <div className="space-y-4">
                <Select label="Produto" value={backlogForm.productId || selectedProduct.id} onChange={(e) => setBacklogForm({ ...backlogForm, productId: e.target.value })} options={productOptions} />
                <Select label="Projeto" value={backlogForm.projectId} onChange={e=>setBacklogForm({...backlogForm,projectId:e.target.value})} options={[{value:'',label:manager?'Sem projeto (somente gestão)':'Selecione projeto atribuído'},...projects.filter(p=>p.organizationId===organizationId).map(p=>({value:p.id,label:p.name}))]} helperText="Itens sem projeto ficam disponíveis somente para gestão. Para chamados, use o encaminhamento na fila de suporte." />
                <Input label="Título" value={backlogForm.title} onChange={(e) => setBacklogForm({ ...backlogForm, title: e.target.value })} />
                <div className="grid gap-3 md:grid-cols-2">
                  <Select label="Tipo" value={backlogForm.itemType} onChange={(e) => setBacklogForm({ ...backlogForm, itemType: e.target.value as ProductBacklogItem['itemType'] })} options={backlogTypeOptions} />
                  <Select label="Origem" value={backlogForm.origin} onChange={(e) => setBacklogForm({ ...backlogForm, origin: e.target.value as ProductBacklogItem['origin'] })} options={backlogOriginOptions} />
                </div>
                <div className="grid gap-3 md:grid-cols-4">
                  <Input label="Impacto" type="number" value={String(backlogForm.impact)} onChange={(e) => setBacklogForm({ ...backlogForm, impact: Number(e.target.value) })} />
                  <Input label="Urgência" type="number" value={String(backlogForm.urgency)} onChange={(e) => setBacklogForm({ ...backlogForm, urgency: Number(e.target.value) })} />
                  <Input label="ROI" type="number" value={String(backlogForm.roi)} onChange={(e) => setBacklogForm({ ...backlogForm, roi: Number(e.target.value) })} />
                  <Input label="Horas" type="number" value={String(backlogForm.estimateHours)} onChange={(e) => setBacklogForm({ ...backlogForm, estimateHours: Number(e.target.value) })} />
                </div>
                <textarea
                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-accent-500 focus:outline-none focus:ring-2 focus:ring-accent-500/20 dark:border-gray-600 dark:bg-gray-900 dark:text-white"
                  rows={3}
                  placeholder="Descrição"
                  value={backlogForm.description}
                  onChange={(e) => setBacklogForm({ ...backlogForm, description: e.target.value })}
                />
                <Button onClick={handleCreateBacklogItem} loading={savingBacklog}>
                  <Plus size={16} />
                  Priorizar item
                </Button>
              </div>
            </Card>

            {manager && <Card className="border border-gray-200/70 bg-white/90 dark:border-gray-700 dark:bg-gray-800/80">
              <div className="mb-4">
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Nova release</h2>
                <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">Gera release notes e comunicado automaticamente.</p>
              </div>
              <div className="space-y-4">
                <Select label="Produto" value={releaseForm.productId || selectedProduct.id} onChange={(e) => setReleaseForm({ ...releaseForm, productId: e.target.value })} options={productOptions} />
                <div className="grid gap-3 md:grid-cols-2">
                  <Input label="Versão" value={releaseForm.version} onChange={(e) => setReleaseForm({ ...releaseForm, version: e.target.value })} />
                  <Input label="Data" type="date" value={releaseForm.releaseDate} onChange={(e) => setReleaseForm({ ...releaseForm, releaseDate: e.target.value })} />
                </div>
                <Input label="Título" value={releaseForm.title} onChange={(e) => setReleaseForm({ ...releaseForm, title: e.target.value })} />
                <textarea
                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-accent-500 focus:outline-none focus:ring-2 focus:ring-accent-500/20 dark:border-gray-600 dark:bg-gray-900 dark:text-white"
                  rows={3}
                  placeholder="Resumo da entrega"
                  value={releaseForm.description}
                  onChange={(e) => setReleaseForm({ ...releaseForm, description: e.target.value })}
                />
                <label className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300">
                  <input
                    type="checkbox"
                    checked={releaseForm.trainingRequired}
                    onChange={(e) => setReleaseForm({ ...releaseForm, trainingRequired: e.target.checked })}
                    className="h-4 w-4 rounded border-gray-300 text-accent-600 focus:ring-accent-500"
                  />
                  Requer treinamento/comunicado assistido
                </label>
                <Button onClick={handleCreateRelease} loading={savingRelease} variant="secondary">
                  <Rocket size={16} />
                  Criar release
                </Button>
              </div>
            </Card>}
          </div>
        </div>
      )}

      {manager && <><ProductPlanningPanel organizationId={organizationId} products={products} selectedProductId={selectedProduct?.id} onChanged={loadProducts} />
      <ProductQualityPanel organizationId={organizationId} onChanged={loadProducts} /></>}

      {manager && selectedProduct && (
        <Card className="border border-gray-200/70 bg-white/90 dark:border-gray-700 dark:bg-gray-800/80">
          <div className="mb-4">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Central de releases</h2>
            <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">{selectedProduct.name}</p>
          </div>
          <div className="grid gap-4 xl:grid-cols-2">
            {selectedReleases.slice(0, 6).map((release) => (
              <div key={release.id} className="rounded-2xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-900/60">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-gray-900 dark:text-white">{release.title}</p>
                    <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">Versão {release.version} • {release.releaseDate ? new Date(release.releaseDate).toLocaleDateString('pt-BR') : 'sem data'}</p>
                  </div>
                  <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold uppercase text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                    {release.status}
                  </span>
                </div>
                <pre className="mt-4 max-h-48 overflow-auto whitespace-pre-wrap rounded-xl bg-white p-3 text-xs leading-5 text-gray-700 dark:bg-gray-950 dark:text-gray-300">
                  {release.releaseNotes || 'Release notes pendentes.'}
                </pre>
                <div className="mt-3 rounded-xl bg-blue-50 p-3 text-sm text-blue-800 dark:bg-blue-950/30 dark:text-blue-200">
                  {release.communication || 'Comunicado pendente.'}
                </div>
              </div>
            ))}
            {selectedReleases.length === 0 && (
              <p className="text-sm text-gray-500 dark:text-gray-400">Nenhuma release registrada para este produto.</p>
            )}
          </div>
        </Card>
      )}
    </div>
  );
};
