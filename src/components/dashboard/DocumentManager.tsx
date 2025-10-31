import React, { useState } from 'react';
import { FileText, Upload, Download, Eye, Trash2, Search, Filter, Folder, File, Image, Archive } from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';

interface Document {
  id: string;
  name: string;
  type: 'pdf' | 'doc' | 'xls' | 'img' | 'zip';
  size: number;
  uploadedBy: string;
  uploadedAt: string;
  projectId?: string;
  projectName?: string;
  tags: string[];
  version: number;
  isPublic: boolean;
}

export const DocumentManager: React.FC = () => {
  const { showSuccess, showInfo } = useToast();
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [projectFilter, setProjectFilter] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  const [documents] = useState<Document[]>([
    {
      id: '1',
      name: 'Especificação Técnica - Hospital Santa Maria.pdf',
      type: 'pdf',
      size: 2048576,
      uploadedBy: 'Maria Silva',
      uploadedAt: '2024-03-10T10:00:00Z',
      projectId: '1',
      projectName: 'ERP Implantação - Hospital Santa Maria',
      tags: ['especificação', 'técnico', 'hospital'],
      version: 2,
      isPublic: false
    },
    {
      id: '2',
      name: 'Manual do Usuário - Módulo Financeiro.doc',
      type: 'doc',
      size: 1536000,
      uploadedBy: 'João Santos',
      uploadedAt: '2024-03-09T15:30:00Z',
      projectId: '1',
      projectName: 'ERP Implantação - Hospital Santa Maria',
      tags: ['manual', 'financeiro', 'usuário'],
      version: 1,
      isPublic: true
    },
    {
      id: '3',
      name: 'Planilha de Migração de Dados.xls',
      type: 'xls',
      size: 512000,
      uploadedBy: 'Ana Costa',
      uploadedAt: '2024-03-08T14:20:00Z',
      projectId: '2',
      projectName: 'Sistema Financeiro - Indústria ABC',
      tags: ['migração', 'dados', 'planilha'],
      version: 3,
      isPublic: false
    },
    {
      id: '4',
      name: 'Diagrama de Arquitetura.png',
      type: 'img',
      size: 768000,
      uploadedBy: 'Maria Silva',
      uploadedAt: '2024-03-07T11:45:00Z',
      projectId: '1',
      projectName: 'ERP Implantação - Hospital Santa Maria',
      tags: ['arquitetura', 'diagrama', 'sistema'],
      version: 1,
      isPublic: true
    }
  ]);

  const filteredDocuments = documents.filter(doc => {
    const matchesSearch = doc.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         doc.tags.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesType = typeFilter === 'all' || doc.type === typeFilter;
    const matchesProject = projectFilter === 'all' || doc.projectId === projectFilter;
    
    return matchesSearch && matchesType && matchesProject;
  });

  const getFileIcon = (type: Document['type']) => {
    switch (type) {
      case 'pdf':
        return <FileText size={24} className="text-red-500" />;
      case 'doc':
        return <File size={24} className="text-blue-500" />;
      case 'xls':
        return <FileText size={24} className="text-green-500" />;
      case 'img':
        return <Image size={24} className="text-purple-500" />;
      case 'zip':
        return <Archive size={24} className="text-orange-500" />;
      default:
        return <File size={24} className="text-gray-500" />;
    }
  };

  const formatFileSize = (bytes: number) => {
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    if (bytes === 0) return '0 Bytes';
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return `${Math.round(bytes / Math.pow(1024, i) * 100) / 100} ${sizes[i]}`;
  };

  const handleUpload = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.multiple = true;
    input.accept = '.pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg,.zip';
    input.onchange = (e) => {
      const files = (e.target as HTMLInputElement).files;
      if (files && files.length > 0) {
        showSuccess('Upload', `${files.length} arquivo(s) selecionado(s) para upload`);
        // In a real app, you would upload the files here
      }
    };
    input.click();
  };

  const handleDownload = (doc: Document) => {
    // Simulate file download
    const link = document.createElement('a');
    link.href = '#';
    link.download = doc.name;
    showSuccess('Download', `Iniciando download: ${doc.name}`);
  };

  const handlePreview = (doc: Document) => {
    // Open in new tab for preview
    window.open('#', '_blank');
    showInfo('Visualização', `Abrindo preview: ${doc.name}`);
  };

  const handleDelete = (doc: Document) => {
    if (confirm(`Tem certeza que deseja excluir ${doc.name}?`)) {
      showSuccess('Arquivo Excluído', `${doc.name} foi excluído`);
    }
  };

  const totalSize = documents.reduce((sum, doc) => sum + doc.size, 0);
  const publicDocs = documents.filter(d => d.isPublic).length;

  return (
    <div className="bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm rounded-2xl border border-gray-200/50 dark:border-gray-700/50 shadow-soft p-8">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-3">
          <div className="p-3 bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl shadow-lg">
            <Folder className="h-6 w-6 text-white" />
          </div>
          <h3 className="text-2xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
            Gerenciador de Documentos
          </h3>
        </div>
        
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-2 rounded-lg transition-colors ${
                viewMode === 'grid' ? 'bg-accent text-white' : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300'
              }`}
            >
              <Folder size={16} />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-2 rounded-lg transition-colors ${
                viewMode === 'list' ? 'bg-accent text-white' : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300'
              }`}
            >
              <FileText size={16} />
            </button>
          </div>
          
          <button
            onClick={handleUpload}
            className="bg-accent text-white px-4 py-2 rounded-lg hover:bg-accent-dark transition-colors flex items-center space-x-2"
          >
            <Upload size={16} />
            <span>Upload</span>
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-xl border border-blue-200 dark:border-blue-700">
          <div className="text-2xl font-bold text-blue-900 dark:text-blue-100">{documents.length}</div>
          <div className="text-sm text-blue-700 dark:text-blue-300">Total de Arquivos</div>
        </div>
        <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-xl border border-green-200 dark:border-green-700">
          <div className="text-2xl font-bold text-green-900 dark:text-green-100">{formatFileSize(totalSize)}</div>
          <div className="text-sm text-green-700 dark:text-green-300">Espaço Utilizado</div>
        </div>
        <div className="bg-purple-50 dark:bg-purple-900/20 p-4 rounded-xl border border-purple-200 dark:border-purple-700">
          <div className="text-2xl font-bold text-purple-900 dark:text-purple-100">{publicDocs}</div>
          <div className="text-sm text-purple-700 dark:text-purple-300">Documentos Públicos</div>
        </div>
        <div className="bg-orange-50 dark:bg-orange-900/20 p-4 rounded-xl border border-orange-200 dark:border-orange-700">
          <div className="text-2xl font-bold text-orange-900 dark:text-orange-100">2</div>
          <div className="text-sm text-orange-700 dark:text-orange-300">Projetos Ativos</div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-xl mb-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
            <input
              type="text"
              placeholder="Buscar documentos..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent bg-white dark:bg-gray-600"
            />
          </div>
          
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent bg-white dark:bg-gray-600"
          >
            <option value="all">Todos os tipos</option>
            <option value="pdf">PDF</option>
            <option value="doc">Documentos</option>
            <option value="xls">Planilhas</option>
            <option value="img">Imagens</option>
            <option value="zip">Arquivos</option>
          </select>

          <select
            value={projectFilter}
            onChange={(e) => setProjectFilter(e.target.value)}
            className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent bg-white dark:bg-gray-600"
          >
            <option value="all">Todos os projetos</option>
            <option value="1">Hospital Santa Maria</option>
            <option value="2">Indústria ABC</option>
          </select>
        </div>
      </div>

      {/* Documents Grid/List */}
      {viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredDocuments.map((doc) => (
            <div key={doc.id} className="bg-white/80 dark:bg-gray-700/80 p-6 rounded-xl border border-gray-200/50 dark:border-gray-600/50 hover:shadow-lg transition-all duration-300 hover:scale-105">
              <div className="flex items-center justify-between mb-4">
                {getFileIcon(doc.type)}
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => handlePreview(doc)}
                    className="p-1 text-gray-500 hover:text-blue-600 rounded"
                    title="Visualizar"
                  >
                    <Eye size={14} />
                  </button>
                  <button
                    onClick={() => handleDownload(doc)}
                    className="p-1 text-gray-500 hover:text-green-600 rounded"
                    title="Download"
                  >
                    <Download size={14} />
                  </button>
                  <button
                    onClick={() => handleDelete(doc)}
                    className="p-1 text-gray-500 hover:text-red-600 rounded"
                    title="Excluir"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
              
              <h4 className="font-medium text-primary dark:text-white mb-2 truncate" title={doc.name}>
                {doc.name}
              </h4>
              
              <div className="space-y-2 text-sm text-gray-600 dark:text-gray-300">
                <div>{formatFileSize(doc.size)}</div>
                <div>Por: {doc.uploadedBy}</div>
                <div>{new Date(doc.uploadedAt).toLocaleDateString('pt-BR')}</div>
                {doc.projectName && (
                  <div className="text-xs text-accent font-medium">{doc.projectName}</div>
                )}
              </div>

              <div className="mt-3 flex flex-wrap gap-1">
                {doc.tags.slice(0, 2).map((tag) => (
                  <span key={tag} className="bg-gray-100 dark:bg-gray-600 text-gray-600 dark:text-gray-300 px-2 py-1 rounded-full text-xs">
                    {tag}
                  </span>
                ))}
                {doc.tags.length > 2 && (
                  <span className="text-xs text-gray-500">+{doc.tags.length - 2}</span>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredDocuments.map((doc) => (
            <div key={doc.id} className="bg-white/80 dark:bg-gray-700/80 p-4 rounded-xl border border-gray-200/50 dark:border-gray-600/50 hover:shadow-lg transition-all duration-300">
              <div className="flex items-center space-x-4">
                {getFileIcon(doc.type)}
                
                <div className="flex-1 min-w-0">
                  <h4 className="font-medium text-primary dark:text-white truncate">{doc.name}</h4>
                  <div className="flex items-center space-x-4 text-sm text-gray-600 dark:text-gray-300 mt-1">
                    <span>{formatFileSize(doc.size)}</span>
                    <span>•</span>
                    <span>{doc.uploadedBy}</span>
                    <span>•</span>
                    <span>{new Date(doc.uploadedAt).toLocaleDateString('pt-BR')}</span>
                    {doc.projectName && (
                      <>
                        <span>•</span>
                        <span className="text-accent font-medium">{doc.projectName}</span>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  {doc.isPublic && (
                    <span className="bg-green-100 text-green-800 px-2 py-1 rounded-full text-xs font-medium">
                      Público
                    </span>
                  )}
                  <span className="bg-gray-100 dark:bg-gray-600 text-gray-600 dark:text-gray-300 px-2 py-1 rounded-full text-xs">
                    v{doc.version}
                  </span>
                  <button
                    onClick={() => handlePreview(doc)}
                    className="p-2 text-gray-500 hover:text-blue-600 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors"
                    title="Visualizar"
                  >
                    <Eye size={16} />
                  </button>
                  <button
                    onClick={() => handleDownload(doc)}
                    className="p-2 text-gray-500 hover:text-green-600 rounded-lg hover:bg-green-50 dark:hover:bg-green-900/20 transition-colors"
                    title="Download"
                  >
                    <Download size={16} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {filteredDocuments.length === 0 && (
        <div className="text-center py-12">
          <FileText className="mx-auto h-12 w-12 text-gray-400 mb-4" />
          <div className="text-gray-600 dark:text-gray-300 text-lg mb-2">Nenhum documento encontrado</div>
          <div className="text-gray-500 dark:text-gray-400">Tente ajustar os filtros ou faça upload de novos arquivos</div>
        </div>
      )}
    </div>
  );
};