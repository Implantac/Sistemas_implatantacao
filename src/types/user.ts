import type { AppUserRole } from '../utils/userRoles';

export interface User {
  id: string;
  name: string;
  email: string;
  role: AppUserRole;
  avatar?: string;
  companyId: string;
  organizationId?: string;
  accessScope?: 'internal' | 'partner' | 'client';
  permissions: string[];
  isActive: boolean;
  lastLogin?: string;
  password?: string;
  phone?: string;
  department?: string;
  birthDate?: string;
  createdAt: string;
  updatedAt: string;
}

export interface UserBasic {
  id: string;
  name: string;
}
