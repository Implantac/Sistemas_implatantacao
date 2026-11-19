import { describe, it, expect } from 'vitest';
import { validateUserCreate } from '../lib/validation';

describe('validateUserCreate', () => {
  it('accepts a valid payload with confirmPassword', () => {
    const payload = {
      name: 'Teste Usuário',
      email: 'valid.user@example.com',
      role: 'consultant',
      companyId: null,
      password: 'Password1',
      confirmPassword: 'Password1'
    };
    const res = validateUserCreate(payload as any);
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.email).toBe('valid.user@example.com');
    }
  });

  it('accepts payload when confirmPassword is omitted (schema permissive)', () => {
    const payload = {
      name: 'Sem Confirm',
      email: 'no.confirm@example.com',
      role: 'trainee',
      companyId: 'saas_company',
      password: 'Password1'
    };
    const res = validateUserCreate(payload as any);
    expect(res.success).toBe(true);
  });

  it('rejects invalid email format', () => {
    const payload = {
      name: 'Bad Email',
      email: 'not-an-email',
      role: 'consultant',
      companyId: null,
      password: 'Password1',
      confirmPassword: 'Password1'
    };
    const res = validateUserCreate(payload as any);
    expect(res.success).toBe(false);
    if (!res.success) {
      expect((res as { success: false; error: any }).error.issues.some((i: any) => i.message.includes('Email inválido') || i.message.includes('Formato'))).toBeTruthy();
    }
  });

  it('rejects weak/short passwords', () => {
    const payload = {
      name: 'Weak Pass',
      email: 'weak.pass@example.com',
      role: 'consultant',
      companyId: null,
      password: 'short',
      confirmPassword: 'short'
    };
    const res = validateUserCreate(payload as any);
    expect(res.success).toBe(false);
    if (!res.success) {
      expect((res as { success: false; error: any }).error.issues.length).toBeGreaterThan(0);
    }
  });

  it('allows companyId null explicitly', () => {
    const payload = {
      name: 'Null Company',
      email: 'null.company@example.com',
      role: 'project_manager',
      companyId: null,
      password: 'Password1',
      confirmPassword: 'Password1'
    };
    const res = validateUserCreate(payload as any);
    expect(res.success).toBe(true);
  });
});
