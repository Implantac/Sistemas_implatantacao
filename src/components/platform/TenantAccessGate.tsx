import React from 'react';
import { ShieldAlert } from 'lucide-react';
import { Card } from '../common/Card';
import { LoadingSpinner } from '../common/LoadingSpinner';
import { useTenantAccess } from '../../hooks/useTenantAccess';

type TenantAccessGateProps = {
  permission: string;
  title: string;
  description: string;
  children: React.ReactNode;
};

export const TenantAccessGate: React.FC<TenantAccessGateProps> = ({
  permission,
  title,
  description,
  children,
}) => {
  const { access, loading, hasPermission } = useTenantAccess();

  if (loading) {
    return (
      <div className="flex min-h-[240px] items-center justify-center">
        <LoadingSpinner size="lg" text="Carregando permissões..." />
      </div>
    );
  }

  if (!access || !hasPermission(permission)) {
    return (
      <Card className="border border-amber-200 bg-amber-50/70">
        <div className="flex items-start gap-4">
          <div className="rounded-2xl bg-amber-100 p-3 text-amber-700">
            <ShieldAlert size={24} />
          </div>
          <div className="space-y-2">
            <h2 className="text-lg font-semibold text-gray-900">{title}</h2>
            <p className="text-sm text-gray-600">{description}</p>
            <p className="text-xs text-gray-500">
              Permissão exigida: <code>{permission}</code>
            </p>
          </div>
        </div>
      </Card>
    );
  }

  return <>{children}</>;
};
