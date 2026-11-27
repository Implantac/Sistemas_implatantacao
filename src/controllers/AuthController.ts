import type { Request, Response } from 'express';
import { z } from 'zod';
import { AuthService } from '../services/AuthService';
import { success, error, badRequest, unauthorized } from '../utils/ApiResponse';
import { validateBody } from '../middlewares/validateRequest';
import { asyncHandler } from '../utils/asyncHandler';
import type { AuthenticatedRequest } from '../middlewares/requireAuth';
import { USER_ROLE_VALUES } from '../utils/userRoles';
import { blockToken } from '../lib/tokenBlocklist';

const loginSchema = z.object({
  email: z.string().email('Email invalido'),
  password: z.string().min(1, 'Senha obrigatoria'),
});

const registerSchema = z.object({
  name: z.string().min(1, 'Nome obrigatorio'),
  email: z.string().email('Email invalido'),
  password: z.string().min(8, 'Senha deve ter no minimo 8 caracteres'),
  confirmPassword: z.string().min(1, 'Confirmacao de senha obrigatoria'),
  role: z.enum(USER_ROLE_VALUES),
  companyId: z.string().optional(),
});

const forgotPasswordSchema = z.object({
  email: z.string().email('Email invalido'),
});

const resetPasswordSchema = z.object({
  token: z.string().min(1, 'Token obrigatorio'),
  password: z.string().min(8, 'Senha deve ter no minimo 8 caracteres'),
});

export class AuthController {
  private service = new AuthService();

  login = [
    validateBody(loginSchema),
    asyncHandler(async (req: Request, res: Response) => {
      const { email, password } = req.body;
      const result = await this.service.authenticate(email, password);
      if (!result) {
        unauthorized(res, 'Email ou senha invalidos');
        return;
      }
      success(res, {
        token: result.token,
        user: {
          id: result.user.id,
          name: result.user.name,
          email: result.user.email,
          role: result.user.role,
          companyId: result.user.companyId,
          organizationId: result.organizationId,
          avatar: result.user.avatar,
          isActive: result.user.isActive,
          lastLogin: result.user.lastLogin,
        },
        organizationId: result.organizationId,
      });
    }),
  ];

  register = [
    validateBody(registerSchema),
    asyncHandler(async (req: Request, res: Response) => {
      const orgId = req.headers['x-organization-id'] as string | undefined;
      if (!orgId || orgId.trim() === '') {
        badRequest(res, 'OrganizationId obrigatorio no header X-Organization-Id');
        return;
      }
      const { confirmPassword, ...data } = req.body;
      const result = await this.service.register({ ...data, confirmPassword }, orgId);
      success(res, { user: result.user, token: result.token, organizationId: result.organizationId }, 201);
    }),
  ];

  me = asyncHandler(async (req: Request, res: Response) => {
    const user = (req as AuthenticatedRequest).user;
    const me = await this.service.getMe(user.id, user.organizationId);
    // Reject stale sessions when the account is inactive or its global role
    // no longer matches the role embedded in the token.
    if (!me || me.isActive !== true || me.role !== user.role) {
      unauthorized(res, 'Sessão inválida ou usuário indisponível');
      return;
    }
    success(res, me);
  });

  logout = asyncHandler(async (req: Request, res: Response) => {
    const user = (req as AuthenticatedRequest).user;
    if (user?.jti && user?.exp) {
      blockToken(user.jti, user.exp);
    }
    success(res, { message: 'Logout realizado com sucesso' });
  });

  forgotPassword = [
    validateBody(forgotPasswordSchema),
    asyncHandler(async (req: Request, res: Response) => {
      await this.service.forgotPassword(req.body.email);
      success(res, { message: 'Se o email estiver cadastrado, voce recebera as instrucoes de redefinicao de senha' });
    }),
  ];

  resetPassword = [
    validateBody(resetPasswordSchema),
    asyncHandler(async (req: Request, res: Response) => {
      const ok = await this.service.resetPassword(req.body.token, req.body.password);
      if (!ok) {
        error(res, 'Token invalido ou expirado', 400, 'INVALID_TOKEN');
        return;
      }
      success(res, { message: 'Senha redefinida com sucesso' });
    }),
  ];
}

