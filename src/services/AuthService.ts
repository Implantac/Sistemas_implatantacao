import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { randomUUID, createHash } from 'crypto';
import { getJwtSecret } from '../lib/authConfig';
import { UserRepository } from '../repositories/UserRepository';
import { logError } from '../config/logger';
import { query } from '../lib/database';
import { sendPasswordResetEmail } from './emailService';
import type { JwtPayload } from '../types/api';
import type { User } from '../types';

const JWT_SECRET = getJwtSecret();
const TOKEN_EXPIRY = '24h';

function resolveOrganizationId(user: User): string {
  const orgId = user.organizationId || user.companyId;
  if (!orgId || orgId.trim() === '') {
    throw new Error('Usuario sem organizacao vinculada');
  }
  return orgId;
}

export class AuthService {
  private userRepo = new UserRepository();

  async authenticate(email: string, password: string): Promise<{ user: User; token: string; organizationId: string } | null> {
    const user = await this.userRepo.findByEmail(email);
    if (!user) return null;
    if (!user.isActive) return null;

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) return null;

    await this.userRepo.updateLastLogin(user.id);

    const organizationId = resolveOrganizationId(user);
    const token = this.generateToken(user);
    const { password: _, ...userWithoutPassword } = user;
    return { user: userWithoutPassword as User, token, organizationId };
  }

  async register(data: Omit<User, 'id' | 'createdAt' | 'updatedAt'> & { password: string; confirmPassword: string }, organizationId: string): Promise<{ user: User; token: string; organizationId: string }> {
    if (data.password !== data.confirmPassword) {
      throw new Error('Senhas nao coincidem');
    }
    if (data.password.length < 8) {
      throw new Error('Senha deve ter pelo menos 8 caracteres');
    }

    const exists = await this.userRepo.existsEmail(data.email);
    if (exists) {
      throw new Error('Email ja cadastrado');
    }

    const user = await this.userRepo.create(data, organizationId);
    const token = this.generateToken(user);
    return { user, token, organizationId: resolveOrganizationId(user) };
  }

  async getMe(userId: string, organizationId: string): Promise<User | null> {
    return this.userRepo.findById(userId, organizationId);
  }

  private generateToken(user: User): string {
    const orgId = resolveOrganizationId(user);
    const payload: JwtPayload = {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      companyId: user.companyId || orgId,
      organizationId: orgId,
      permissions: user.permissions || [],
      tenantId: orgId,
      jti: randomUUID(),
    };

    return jwt.sign(payload, JWT_SECRET, { expiresIn: TOKEN_EXPIRY, algorithm: 'HS256' });
  }

  verifyToken(token: string): JwtPayload | null {
    try {
      return jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] }) as JwtPayload;
    } catch (err) {
      logError(err as Error, { context: 'verifyToken' });
      return null;
    }
  }

  async forgotPassword(email: string): Promise<void> {
    const user = await this.userRepo.findByEmail(email);
    if (!user) return;

    const rawToken = randomUUID();
    const tokenHash = createHash('sha256').update(rawToken).digest('hex');
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000);

    await query(
      'UPDATE password_reset_tokens SET used_at = NOW() WHERE user_id = $1 AND used_at IS NULL',
      [user.id]
    );
    await query(
      'INSERT INTO password_reset_tokens (user_id, token_hash, expires_at) VALUES ($1, $2, $3)',
      [user.id, tokenHash, expiresAt]
    );

    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5175';
    const resetUrl = `${frontendUrl.replace(/\/$/, '')}/reset-password?resetToken=${encodeURIComponent(rawToken)}`;

    await sendPasswordResetEmail({ to: user.email, resetUrl, expiresInMinutes: 30 });
  }

  async resetPassword(rawToken: string, newPassword: string): Promise<boolean> {
    if (!newPassword || newPassword.length < 8) {
      throw new Error('Senha deve ter pelo menos 8 caracteres');
    }

    const tokenHash = createHash('sha256').update(rawToken).digest('hex');

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    // Consume the token and update the password in one statement so simultaneous
    // requests cannot both use the same token.
    const { rows } = await query(
      `WITH consumed AS (
         UPDATE password_reset_tokens SET used_at = NOW()
         WHERE token_hash = $1 AND expires_at > NOW() AND used_at IS NULL
         RETURNING user_id
       )
       UPDATE users SET password = $2, updated_at = NOW()
       WHERE id IN (SELECT user_id FROM consumed)
       RETURNING id`,
      [tokenHash, hashedPassword]
    );
    return rows.length > 0;
  }
}

