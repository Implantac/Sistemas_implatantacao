import React, { useEffect, useState } from 'react';
import { Shield, Search, Download, Eye, User, Calendar, Activity, Plus, Edit, Trash2, LogIn } from 'lucide-react';
import { useData } from '../../contexts/DataContext';
import { Modal } from '../common/Modal';
import { safeCsv } from '../../utils/safeCsv';

export const AuditLogs: React.FC = () => {
  const { auditLogs, auditLogsStatus, refreshAuditLogs, users } = useData();
  useEffect(() => { void refreshAuditLogs(); }, [refreshAuditLogs]);
  const [searchTerm, setSearchTerm] = useState('');
  const [actionFilter, setActionFilter] = useState<string>('all');
  const [userFilter, setUserFilter] = useState<string>('all');
  const [dateRange, setDateRange] = useState<string>('7days');
  const [selectedLogId, setSelectedLogId] = useState<string | null>(null);

  const filteredLogs = auditLogs.filter(log => {
    const eventDate = new Date(log.timestamp);
    const now = new Date();
    const daysWindow =
      dateRange === '1day' ? 1 :
      dateRange === '7days' ? 7 :
      dateRange === '30days' ? 30 : 90;
    const minDate = new Date(now);
    minDate.setDate(now.getDate() - daysWindow);

    const matchesSearch = log.action.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         log.resource.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesAction = actionFilter === 'all' || log.action.includes(actionFilter);
    const matchesUser = userFilter === 'all' || log.userId === userFilter;
    const matchesDate = eventDate >= minDate;
    
    return matchesSearch && matchesAction && matchesUser && matchesDate;
  });

  const getActionIcon = (action: string) => {
    if (action.includes('create')) return <Plus size={16} className="text-green-500" />;
    if (action.includes('update')) return <Edit size={16} className="text-blue-500" />;
    if (action.includes('delete')) return <Trash2 size={16} className="text-red-500" />;
    if (action.includes('login')) return <LogIn size={16} className="text-purple-500" />;
    return <Activity className="text-gray-500" size={16} />;
  };

  const getActionColor = (action: string) => {
    if (action.includes('create')) return 'bg-green-100 text-green-800';
    if (action.includes('update')) return 'bg-blue-100 text-blue-800';
    if (action.includes('delete')) return 'bg-red-100 text-red-800';
    if (action.includes('login')) return 'bg-purple-100 text-purple-800';
    return 'bg-gray-100 text-gray-800';
  };

  const getUserName = (userId: string) => {
    const user = users.find(u => u.id === userId);
    return user ? user.name : 'Usuário Desconhecido';
  };

  const exportLogs = () => {
    const header = ['timestamp', 'userId', 'action', 'resource', 'resourceId', 'ipAddress'];
    const rows = filteredLogs.map((log) => [
      log.timestamp,
      log.userId,
      log.action,
      log.resource,
      log.resourceId,
      log.ipAddress
    ]);
    const csv = safeCsv([header, ...rows]);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'audit-logs.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const selectedLog = selectedLogId ? auditLogs.find((log) => log.id === selectedLogId) : null;

  if (auditLogsStatus !== 'ready') return <section className="space-y-4">
    <h2 className="text-2xl font-bold">Logs de Auditoria</h2>
    {auditLogsStatus === 'error' ? <><p role="alert">Não foi possível carregar a auditoria ou você não tem permissão.</p><button className="rounded border px-3 py-2" onClick={() => void refreshAuditLogs()}>Tentar novamente</button></> : <p>Carregando auditoria…</p>}
  </section>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Logs de Auditoria</h2>
          <p className="text-gray-600 mt-1">Exibindo até 50 registros recentes da organização; esta página não representa o histórico completo.</p>
        </div>
        <button 
          onClick={exportLogs}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center space-x-2"
        >
          <Download size={20} />
          <span>Exportar Logs</span>
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-xl border border-gray-200">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-blue-100 rounded-lg">
              <Activity className="h-6 w-6 text-blue-600" />
            </div>
            <div>
              <p className="text-sm font-medium text-gray-600">Total de Ações</p>
              <p className="text-2xl font-bold text-gray-900">{auditLogs.length}</p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl border border-gray-200">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-green-100 rounded-lg">
              <User className="h-6 w-6 text-green-600" />
            </div>
            <div>
              <p className="text-sm font-medium text-gray-600">Usuários Ativos</p>
              <p className="text-2xl font-bold text-gray-900">
                {new Set(auditLogs.map(log => log.userId)).size}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl border border-gray-200">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-orange-100 rounded-lg">
              <Shield className="h-6 w-6 text-orange-600" />
            </div>
            <div>
              <p className="text-sm font-medium text-gray-600">Ações Críticas</p>
              <p className="text-2xl font-bold text-gray-900">
                {auditLogs.filter(log => log.action.includes('delete')).length}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl border border-gray-200">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-purple-100 rounded-lg">
              <Calendar className="h-6 w-6 text-purple-600" />
            </div>
            <div>
              <p className="text-sm font-medium text-gray-600">Hoje</p>
              <p className="text-2xl font-bold text-gray-900">
                {auditLogs.filter(log => 
                  new Date(log.timestamp).toDateString() === new Date().toDateString()
                ).length}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-lg border border-gray-200">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
            <input
              type="text"
              placeholder="Buscar ações..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          
          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="all">Todas as ações</option>
            <option value="create">Criação</option>
            <option value="update">Atualização</option>
            <option value="delete">Exclusão</option>
            <option value="login">Login</option>
          </select>

          <select
            value={userFilter}
            onChange={(e) => setUserFilter(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="all">Todos os usuários</option>
            {users.map(user => (
              <option key={user.id} value={user.id}>{user.name}</option>
            ))}
          </select>

          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="1day">Último dia</option>
            <option value="7days">Últimos 7 dias</option>
            <option value="30days">Últimos 30 dias</option>
            <option value="90days">Últimos 90 dias</option>
          </select>
        </div>
      </div>

      {/* Audit Logs Table */}
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Data/Hora
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Usuário
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Ação
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Recurso
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  IP
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Detalhes
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredLogs.map((log) => (
                <tr key={log.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {new Date(log.timestamp).toLocaleString('pt-BR')}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center">
                        <span className="text-white text-xs font-medium">
                          {getUserName(log.userId).split(' ').map(n => n[0]).join('')}
                        </span>
                      </div>
                      <div className="ml-3">
                        <div className="text-sm font-medium text-gray-900">
                          {getUserName(log.userId)}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center space-x-2">
                      {getActionIcon(log.action)}
                      <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${getActionColor(log.action)}`}>
                        {log.action}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {log.resource} ({log.resourceId})
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {log.ipAddress}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <button
                      onClick={() => setSelectedLogId(log.id)}
                      className="text-blue-600 hover:text-blue-900 flex items-center space-x-1"
                    >
                      <Eye size={16} />
                      <span>Ver</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {filteredLogs.length === 0 && (
        <div className="text-center py-12">
          <Shield className="mx-auto h-12 w-12 text-gray-400 mb-4" />
          <div className="text-gray-600 text-lg mb-2">Nenhum log encontrado</div>
          <div className="text-gray-500">Tente ajustar os filtros de busca</div>
        </div>
      )}

      <Modal
        isOpen={!!selectedLog}
        onClose={() => setSelectedLogId(null)}
        title="Detalhes do Log"
        size="lg"
      >
        {selectedLog && (
          <div className="space-y-3 text-sm">
            <p><strong>Data/Hora:</strong> {new Date(selectedLog.timestamp).toLocaleString('pt-BR')}</p>
            <p><strong>Usuário:</strong> {getUserName(selectedLog.userId)}</p>
            <p><strong>Ação:</strong> {selectedLog.action}</p>
            <p><strong>Recurso:</strong> {selectedLog.resource}</p>
            <p><strong>ID do Recurso:</strong> {selectedLog.resourceId}</p>
            <p><strong>IP:</strong> {selectedLog.ipAddress}</p>
            <p><strong>User Agent:</strong> {selectedLog.userAgent || 'Não informado'}</p>
            <p><strong>Detalhes:</strong></p>
            <pre className="bg-gray-50 p-3 rounded-lg overflow-auto max-h-60">
{JSON.stringify(selectedLog.details || {}, null, 2)}
            </pre>
          </div>
        )}
      </Modal>
    </div>
  );
};
