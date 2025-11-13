import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle, Clock, Database, RefreshCw, XCircle } from 'lucide-react';
import { checkSupabaseSetup, getSetupInstructions, SetupStatus } from '../../utils/setupSupabase';
import { Button } from '../common/Button';
import { Card } from '../common/Card';

export const SupabaseStatus = () => {
  const [status, setStatus] = useState<SetupStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastCheck, setLastCheck] = useState<Date | null>(null);

  const checkStatus = async () => {
    setLoading(true);
    const result = await checkSupabaseSetup();
    setStatus(result);
    setLastCheck(new Date());
    setLoading(false);
  };

  useEffect(() => {
    checkStatus();
  }, []);

  if (loading && !status) {
    return (
      <Card className="p-6">
        <div className="flex items-center gap-3 text-gray-600">
          <RefreshCw className="animate-spin" size={20} />
          <span>Verificando configuração do Supabase...</span>
        </div>
      </Card>
    );
  }

  if (!status) return null;

  const isConfigured = status.connected && status.tablesExist;
  const instructions = getSetupInstructions(status);

  return (
    <Card className="p-6">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Database size={24} className={isConfigured ? 'text-green-600' : 'text-red-600'} />
            <div>
              <h3 className="text-lg font-semibold">
                {isConfigured ? 'Supabase Conectado' : 'Supabase Não Configurado'}
              </h3>
              {lastCheck && (
                <p className="text-sm text-gray-500">
                  Última verificação: {lastCheck.toLocaleTimeString('pt-BR')}
                </p>
              )}
            </div>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={checkStatus}
            disabled={loading}
          >
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
            Verificar
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="flex items-center gap-2">
            {status.connected ? (
              <CheckCircle size={18} className="text-green-600" />
            ) : (
              <XCircle size={18} className="text-red-600" />
            )}
            <span className="text-sm">
              {status.connected ? 'Conectado' : 'Desconectado'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {status.tablesExist ? (
              <CheckCircle size={18} className="text-green-600" />
            ) : (
              <XCircle size={18} className="text-red-600" />
            )}
            <span className="text-sm">
              {status.tablesExist ? 'Tabelas criadas' : 'Tabelas ausentes'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {status.hasData ? (
              <CheckCircle size={18} className="text-green-600" />
            ) : (
              <Clock size={18} className="text-yellow-600" />
            )}
            <span className="text-sm">
              {status.hasData ? 'Possui dados' : 'Sem dados'}
            </span>
          </div>
        </div>

        {status.errors.length > 0 && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <div className="flex items-start gap-2">
              <XCircle size={18} className="text-red-600 mt-0.5 flex-shrink-0" />
              <div className="space-y-1">
                <p className="font-medium text-red-900">Erros encontrados:</p>
                {status.errors.map((error, index) => (
                  <p key={index} className="text-sm text-red-700">• {error}</p>
                ))}
              </div>
            </div>
          </div>
        )}

        {status.warnings.length > 0 && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
            <div className="flex items-start gap-2">
              <AlertCircle size={18} className="text-yellow-600 mt-0.5 flex-shrink-0" />
              <div className="space-y-1">
                <p className="font-medium text-yellow-900">Avisos:</p>
                {status.warnings.map((warning, index) => (
                  <p key={index} className="text-sm text-yellow-700">• {warning}</p>
                ))}
              </div>
            </div>
          </div>
        )}

        {!isConfigured && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="space-y-2">
              <p className="font-medium text-blue-900">Instruções de configuração:</p>
              <div className="text-sm text-blue-800 space-y-1 font-mono whitespace-pre-wrap">
                {instructions.join('\n')}
              </div>
            </div>
          </div>
        )}

        {isConfigured && !status.hasData && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-4">
            <div className="flex items-start gap-2">
              <CheckCircle size={18} className="text-green-600 mt-0.5" />
              <div>
                <p className="font-medium text-green-900">Tudo pronto!</p>
                <p className="text-sm text-green-700 mt-1">
                  Você pode começar criando empresas, projetos e tarefas.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </Card>
  );
};
