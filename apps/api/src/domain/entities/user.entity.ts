export class User {
  id: string;
  name: string;
  email: string;
  role: string;
  avatar?: string | null;
  companyId?: string | null;
  permissions: unknown;
  isActive: boolean;
  lastLogin?: Date | null;
  password?: string | null;
  phone?: string | null;
  department?: string | null;
  birthDate?: Date | null;
  organizationId?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

