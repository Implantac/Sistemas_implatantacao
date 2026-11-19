import { User } from '../entities/user.entity';

export interface FindUserOptions {
  email?: string;
  id?: string;
  organizationId?: string;
}

export interface CreateUserData {
  name: string;
  email: string;
  role: string;
  password: string;
  companyId?: string;
  organizationId?: string;
  phone?: string;
  department?: string;
}

export interface IUserRepository {
  findById(id: string): Promise<User | null>;
  findByEmail(email: string): Promise<User | null>;
  findMany(options: FindUserOptions): Promise<User[]>;
  create(data: CreateUserData): Promise<User>;
  update(id: string, data: Partial<CreateUserData>): Promise<User | null>;
  delete(id: string): Promise<boolean>;
}

