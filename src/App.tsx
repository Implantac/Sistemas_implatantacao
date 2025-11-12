import React, { useState } from 'react';
import { ThemeProvider } from './contexts/ThemeContext';
import { DataProvider } from './contexts/DataContext';
import { ToastProvider } from './contexts/ToastContext';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { Login } from './components/auth/Login';
import { Header } from './components/layout/Header';
import { Sidebar } from './components/layout/Sidebar';
import { Dashboard } from './components/dashboard/Dashboard';
import { TaskManagement } from './components/tasks/TaskManagement';
import { ProjectManagement } from './components/projects/ProjectManagement';
import { Communication } from './components/communication/Communication';
import { RiskManagement } from './components/risks/RiskManagement';
import { CostManagement } from './components/costs/CostManagement';
import { Reports } from './components/reports/Reports';
import { CompanyManagement } from './components/companies/CompanyManagement';
import { TrainingManagement } from './components/training/TrainingManagement';
import { AuditLogs } from './components/audit/AuditLogs';
import { FeedbackManagement } from './components/feedback/FeedbackManagement';
import { UserManagement } from './components/users/UserManagement';
import { Analytics } from './components/analytics/Analytics';
import { Settings } from './components/settings/Settings';
import { LoadingSpinner } from './components/common/LoadingSpinner';

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [activeSection, setActiveSection] = useState('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = (user: { name: string; email: string; role: string }) => {
    setIsLoading(true);
    setCurrentUser(user);
    setTimeout(() => {
      setIsAuthenticated(true);
      setIsLoading(false);
    }, 1000);
  };

  const handleLogout = () => {
    setIsLoading(true);
    setCurrentUser(null);
    setTimeout(() => {
      setIsAuthenticated(false);
      setActiveSection('dashboard');
      setIsLoading(false);
    }, 500);
  };

  const handleSectionChange = (section: string) => {
    setIsLoading(true);
    setActiveSection(section);
    setIsSidebarOpen(false);
    setTimeout(() => setIsLoading(false), 300);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <LoadingSpinner size="lg" text="Carregando..." />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <ThemeProvider>
        <ToastProvider>
          <ErrorBoundary>
            <Login onLogin={handleLogin} />
          </ErrorBoundary>
        </ToastProvider>
      </ThemeProvider>
    );
  }

  const renderContent = () => {
    switch (activeSection) {
      case 'projects':
        return <ProjectManagement />;
      case 'tasks':
        return <TaskManagement />;
      case 'communication':
        return <Communication />;
      case 'risks':
        return <RiskManagement />;
      case 'costs':
        return <CostManagement />;
      case 'reports':
        return <Reports />;
      case 'companies':
        return <CompanyManagement />;
      case 'training':
        return <TrainingManagement />;
      case 'audit':
        return <AuditLogs />;
      case 'feedback':
        return <FeedbackManagement />;
      case 'users':
        return <UserManagement />;
      case 'analytics':
        return <Analytics />;
      case 'settings':
        return <Settings />;
      default:
        return <Dashboard />;
    }
  };

  return (
    <ThemeProvider>
      <ToastProvider>
        <DataProvider>
          <ErrorBoundary>
            <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-blue-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 flex">
              <Sidebar
                activeSection={activeSection}
                onSectionChange={handleSectionChange}
                isOpen={isSidebarOpen}
                onClose={() => setIsSidebarOpen(false)}
              />
              
              <div className="flex-1 flex flex-col lg:ml-64">
                <Header
                  onMenuToggle={() => setIsSidebarOpen(!isSidebarOpen)}
                  isSidebarOpen={isSidebarOpen}
                  onLogout={handleLogout}
                  currentUser={currentUser}
                />
                
                <main className="flex-1 p-6 overflow-auto">
                  <div className="max-w-7xl mx-auto">
                    {renderContent()}
                  </div>
                </main>
              </div>
            </div>
          </ErrorBoundary>
        </DataProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}

export default App;