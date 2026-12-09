import React, { Suspense } from 'react';
import { Header } from '../components/layout/Header-fixed';
import Sidebar from '../components/layout/Sidebar';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import type { SectionId } from '../components/layout/menu.config';

interface AppUser {
  id: string;
  name: string;
  email: string;
  role: string;
  organizationId?: string;
  avatar?: string;
}

interface AppLayoutProps {
  children: React.ReactNode;
  user: AppUser | null;
  activeSection: SectionId;
  isSidebarOpen: boolean;
  isSidebarCollapsed: boolean;
  onMenuToggle: () => void;
  onLogout: () => void;
  onToggleSidebarCollapse: () => void;
  onSectionChange: (section: SectionId) => void;
  tenantPermissions?: string[];
}

export const AppLayout: React.FC<AppLayoutProps> = ({
  children,
  user,
  activeSection,
  isSidebarOpen,
  isSidebarCollapsed,
  onMenuToggle,
  onLogout,
  onToggleSidebarCollapse,
  onSectionChange,
  tenantPermissions,
}) => {
  return (
    <div className="layout bg-gradient-to-br from-gray-50 via-white to-blue-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
      <Sidebar
        activeSection={activeSection}
        onSectionChange={onSectionChange}
        isOpen={isSidebarOpen}
        onClose={onMenuToggle}
        collapsed={isSidebarCollapsed}
        userRole={(user?.role as any) || 'trainee'}
        tenantPermissions={tenantPermissions}
      />

      <div className={`main-wrapper ${isSidebarCollapsed ? 'sidebar-collapsed' : 'sidebar-expanded'}`}>
        <Header
          onMenuToggle={onMenuToggle}
          onLogout={onLogout}
          currentUser={
            user
              ? {
                  id: user.id,
                  name: user.name,
                  email: user.email,
                  role: user.role,
                  organizationId: user.organizationId,
                  avatar: user.avatar,
                }
              : null
          }
          onToggleSidebarCollapse={onToggleSidebarCollapse}
          isSidebarCollapsed={isSidebarCollapsed}
          onSectionChange={onSectionChange}
          tenantPermissions={tenantPermissions}
        />

        <main className="content">
          <section className="content-inner">
            <div className="p-4 sm:p-6 lg:p-8">
              <Suspense fallback={<LoadingSpinner size="lg" text="Carregando modulo..." />}>
                {children}
              </Suspense>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
};

