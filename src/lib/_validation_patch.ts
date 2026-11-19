import { z } from 'zod';
import { USER_ROLE_VALUES } from '../utils/userRoles';

const companyIdSchema = z.string().refine((val) => val === 'saas_company' || /^[0-9a-fA-F-]{36}$/.test(val), {
  message: 'Empresa inválida',
});

export const createUserSchema = z.object({
  name: z.string().min(1, 'Nome é obrigatório'),
  email: z.string().email('Email inválido'),
  role: z.enum(USER_ROLE_VALUES),
  companyId: companyIdSchema,
  permissions: z.array(z.string()).optional(),
  password: z.string().min(8, 'Senha deve ter pelo menos 8 caracteres')
    .regex(/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, 'Senha deve conter maiúscula, minúscula e número'),
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: 'Senhas não coincidem',
  path: ['confirmPassword']
});

export const updateUserSchema = z.object({
  name: z.string().min(1, 'Nome é obrigatório').optional(),
  email: z.string().email('Email inválido').optional(),
  role: z.enum(USER_ROLE_VALUES).optional(),
  companyId: companyIdSchema.optional(),
  permissions: z.array(z.string()).optional(),
  password: z.string().min(8, 'Senha deve ter pelo menos 8 caracteres')
    .regex(/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, 'Senha deve conter maiúscula, minúscula e número')
    .optional(),
  confirmPassword: z.string().optional(),
}).refine((data) => {
  if (data.password || data.confirmPassword) {
    return data.password === data.confirmPassword;
  }
  return true;
}, {
  message: 'Senhas não coincidem',
  path: ['confirmPassword']
});
