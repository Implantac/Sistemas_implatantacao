import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle, Clock, Database, KeyRound, Link2, Mail, RefreshCw, ShieldCheck, XCircle } from 'lucide-react';
import { checkDatabaseSetup, getSetupInstructions, SetupStatus } from '../../utils/setupDatabase';
import { Button } from '../common/Button';
import { Card } from '../common/Card';

export const DatabaseStatus = () => {
  const [status, setStatus] = useState<SetupStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastCheck, setLastCheck] = useState<Date | null>(null);

  const checkStatus = async () => {
    setLoading(true);
    const result = await checkDatabaseSetup();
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
          <span>Verificando configuração do banco de dados...</span>
        </div>
      </Card>
    );
  }

  if (!status) return null;

  const isConfigured = status.connected && status.tablesExist;
  const passwordResetReady = status.passwordResetTableExists && (status.smtpReachable || status.passwordResetLocalFallback);
  const isOperationallyReady = isConfigured && status.jwtConfigured && passwordResetReady;
  const instructions = getSetupInstructions(status);
  const title = isOperationallyReady
    ? 'Ambiente Operacional Pronto'
    : isConfigured
      ? 'Banco pronto com ajustes pendentes'
      : 'Banco de Dados Não Configurado';
  const titleTone = isOperationallyReady
    ? 'text-green-600'
    : isConfigured
      ? 'text-yellow-600'
      : 'text-red-600';

  const renderStatusIcon = (isOk: boolean, isPending = false) => {
    if (isOk) {
      return <CheckCircle size={18} className="text-green-600" />;
    }

    if (isPending) {
      return <Clock size={18} className="text-yellow-600" />;
    }

    return <XCircle size={18} className="text-red-600" />;
  };

  return (
    <Card className="p-6">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Database size={24} className={titleTone} />
            <div>
              <h3 className="text-lg font-semibold">
                {title}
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
            {renderStatusIcon(status.connected)}
            <span className="text-sm">
              {status.connected ? 'Conectado' : 'Desconectado'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {renderStatusIcon(status.tablesExist)}
            <span className="text-sm">
              {status.tablesExist ? 'Tabelas criadas' : 'Tabelas ausentes'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {renderStatusIcon(status.hasData, !status.hasData)}
            <span className="text-sm">
              {status.hasData ? 'Possui dados' : 'Sem dados'}
            </span>
            </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
          <div className="rounded-lg border border-gray-200 bg-gray-50 p-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <KeyRound size={16} className="text-gray-600" />
                <span className="text-sm font-medium text-gray-800">JWT</span>
              </div>
              {renderStatusIcon(status.jwtConfigured)}
            </div>
            <p className="mt-2 text-xs text-gray-600">
              {status.jwtConfigured ? 'Segredo configurado no ambiente.' : 'Falta definir JWT_SECRET no .env.'}
            </p>
          </div>

          <div className="rounded-lg border border-gray-200 bg-gray-50 p-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Mail size={16} className="text-gray-600" />
                <span className="text-sm font-medium text-gray-800">SMTP</span>
              </div>
              {renderStatusIcon(status.smtpReachable, status.smtpConfigured && !status.smtpReachable)}
            </div>
            <p className="mt-2 text-xs text-gray-600">
              {status.smtpReachable
                ? 'Envio real de email habilitado.'
                : status.smtpConfigured
                  ? 'Configuração carregada, mas o servidor SMTP não respondeu.'
                : status.passwordResetLocalFallback
                  ? 'Modo local ativo para testes de redefinição.'
                  : 'Envio de email indisponível.'}
            </p>
          </div>

          <div className="rounded-lg border border-gray-200 bg-gray-50 p-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <ShieldCheck size={16} className="text-gray-600" />
                <span className="text-sm font-medium text-gray-800">Reset de Senha</span>
              </div>
              {renderStatusIcon(passwordResetReady, status.passwordResetLocalFallback && status.passwordResetTableExists)}
            </div>
            <p className="mt-2 text-xs text-gray-600">
              {passwordResetReady
                ? status.smtpConfigured
                  ? 'Fluxo por email operacional.'
                  : 'Fluxo local disponível para desenvolvimento.'
                : 'Schema ou entrega ainda não estão prontos.'}
            </p>
          </div>

          <div className="rounded-lg border border-gray-200 bg-gray-50 p-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Link2 size={16} className="text-gray-600" />
                <span className="text-sm font-medium text-gray-800">URL do Frontend</span>
              </div>
              {renderStatusIcon(status.frontendUrlConfigured, !status.frontendUrlConfigured)}
            </div>
            <p className="mt-2 text-xs text-gray-600">
              {status.frontendUrlConfigured
                ? 'Base oficial para links externos definida.'
                : 'Usando fallback local para links externos.'}
            </p>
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

        {!isOperationallyReady && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="space-y-2">
              <p className="font-medium text-blue-900">Instruções de configuração:</p>
              <div className="text-sm text-blue-800 space-y-1 font-mono whitespace-pre-wrap">
                {instructions.join('\n')}
              </div>
            </div>
          </div>
        )}

        {isConfigured && !isOperationallyReady && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
            <div className="flex items-start gap-2">
              <AlertCircle size={18} className="text-yellow-600 mt-0.5" />
              <div>
                <p className="font-medium text-yellow-900">Banco pronto, mas o ambiente ainda não está completo.</p>
                <p className="text-sm text-yellow-700 mt-1">
                  Revise JWT, SMTP, URL do frontend e recuperação de senha antes de liberar o uso operacional.
                </p>
              </div>
            </div>
          </div>
        )}

        {isOperationallyReady && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-4">
            <div className="flex items-start gap-2">
              <CheckCircle size={18} className="text-green-600 mt-0.5" />
              <div>
                <p className="font-medium text-green-900">Tudo pronto!</p>
                <p className="text-sm text-green-700 mt-1">
                  {status.hasData
                    ? 'O ambiente está operacional para uso diário.'
                    : 'Você pode começar criando empresas, projetos e tarefas.'}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </Card>
  );
};

export default DatabaseStatus;
