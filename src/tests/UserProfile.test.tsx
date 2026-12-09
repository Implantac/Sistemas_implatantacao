import type { ReactNode } from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

const mockData = {
  users: [
    {
      id: 'user-1',
      name: 'Test User',
      email: 'test.user@example.com',
      role: 'consultant',
      companyId: 'company-1',
      permissions: [],
      isActive: true,
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-01T00:00:00Z'
    }
  ],
  companies: [
    { id: 'company-1', name: 'Test Company' }
  ],
  updateUser: vi.fn()
};

vi.mock('lucide-react', () => {
  const Icon = () => null;
  return {
    User: Icon,
    Mail: Icon,
    Phone: Icon,
    Building2: Icon,
    Calendar: Icon,
    Shield: Icon,
    Edit3: Icon,
    Save: Icon,
    X: Icon,
    Camera: Icon,
    MapPin: Icon,
    Briefcase: Icon,
    Award: Icon,
    Clock: Icon,
    Lock: Icon,
    Key: Icon,
    Bell: Icon,
    Globe: Icon,
    Activity: Icon,
    BarChart3: Icon,
    Settings: Icon,
    Eye: Icon,
    EyeOff: Icon,
    CheckCircle: Icon,
    AlertTriangle: Icon,
    TrendingUp: Icon,
    Target: Icon,
    Users: Icon,
    FolderOpen: Icon,
    CheckSquare: Icon
  };
});

vi.mock('../components/layout/PageHeader', () => ({
  PageHeader: ({ title }: { title: string }) => <div>{title}</div>
}));

vi.mock('../components/common/Button', () => ({
  Button: ({ children }: { children: ReactNode }) => <button type="button">{children}</button>
}));

vi.mock('../contexts/DataContext', () => ({
  useData: () => mockData
}));

vi.mock('../contexts/ToastContext', () => ({
  useToast: () => ({
    showSuccess: vi.fn(),
    showError: vi.fn()
  })
}));

import { UserProfile } from '../components/users/UserProfile';

// Teste de fumaça simples para o componente
describe('UserProfile', () => {
  it('renders without crashing', () => {
    render(<UserProfile />);
    expect(screen.getByText('Meu Perfil')).toBeInTheDocument();
    expect(screen.getAllByText('Test User').length).toBeGreaterThan(0);
    expect(screen.getAllByText('test.user@example.com').length).toBeGreaterThan(0);
    expect(screen.getByText('Test Company')).toBeInTheDocument();
  });

  it('component can be imported', () => {
    expect(UserProfile).toBeDefined();
    expect(typeof UserProfile).toBe('function');
  });
});
