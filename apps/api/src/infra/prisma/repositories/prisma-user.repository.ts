import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import {
  IUserRepository,
  FindUserOptions,
  CreateUserData,
} from '../../../domain/repositories/user.repository.interface';
import { User } from '../../../domain/entities/user.entity';

@Injectable()
export class PrismaUserRepository implements IUserRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string): Promise<User | null> {
    const row = await this.prisma.user.findUnique({ where: { id } });
    return row ? this.toDomain(row) : null;
  }

  async findByEmail(email: string): Promise<User | null> {
    const row = await this.prisma.user.findUnique({ where: { email } });
    return row ? this.toDomain(row) : null;
  }

  async findMany(options: FindUserOptions): Promise<User[]> {
    const rows = await this.prisma.user.findMany({
      where: {
        ...(options.id && { id: options.id }),
        ...(options.email && { email: options.email }),
        ...(options.organizationId && { organizationId: options.organizationId }),
      },
    });
    return rows.map((r: any) => this.toDomain(r));
  }

  async create(data: CreateUserData): Promise<User> {
    const row = await this.prisma.user.create({
      data: {
        name: data.name,
        email: data.email,
        role: data.role,
        password: data.password,
        companyId: data.companyId,
        organizationId: data.organizationId,
        phone: data.phone,
        department: data.department,
      },
    });
    return this.toDomain(row);
  }

  async update(id: string, data: Partial<CreateUserData>): Promise<User | null> {
    const row = await this.prisma.user.update({
      where: { id },
      data: {
        ...(data.name && { name: data.name }),
        ...(data.email && { email: data.email }),
        ...(data.role && { role: data.role }),
        ...(data.password && { password: data.password }),
        ...(data.companyId !== undefined && { companyId: data.companyId }),
        ...(data.organizationId !== undefined && { organizationId: data.organizationId }),
        ...(data.phone && { phone: data.phone }),
        ...(data.department && { department: data.department }),
      },
    });
    return row ? this.toDomain(row) : null;
  }

  async delete(id: string): Promise<boolean> {
    await this.prisma.user.delete({ where: { id } });
    return true;
  }

  private toDomain(row: any): User {
    return {
      id: row.id,
      name: row.name,
      email: row.email,
      role: row.role,
      avatar: row.avatar,
      companyId: row.companyId,
      permissions: row.permissions,
      isActive: row.isActive,
      lastLogin: row.lastLogin,
      password: row.password,
      phone: row.phone,
      department: row.department,
      birthDate: row.birthDate,
      organizationId: row.organizationId,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }
}

