import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { AuthController } from '../controllers/auth.controller';
import { LoginUseCase } from '../../application/use-cases/login.use-case';
import { PrismaUserRepository } from '../../infra/prisma/repositories/prisma-user.repository';
import { IUserRepository } from '../../domain/repositories/user.repository.interface';
import { PrismaModule } from '../../infra/prisma/prisma.module';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import { TenantGuard } from '../guards/tenant.guard';

const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET?.trim();
  if (!secret || secret.length < 64) {
    // IMPORTANT: don't crash the whole API if JWT_SECRET is missing.
    // This avoids Vite seeing `ERR_CONNECTION_REFUSED` when the backend fails to boot.
    // For production security, JWT_SECRET must be provided with sufficient length.
    const fallback = 'dev_fallback_jwt_secret_change_me_dev_only_dev_fallback';
    // eslint-disable-next-line no-console
    console.error(
      `[auth] JWT_SECRET is missing or too short (len=${secret?.length ?? 0}). Using DEV fallback secret. ` +
        `Set JWT_SECRET (>= 64 chars) to secure auth.`
    );
    return fallback;
  }
  return secret;
};


@Module({
  imports: [
    PrismaModule,
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.registerAsync({
      useFactory: () => ({
        secret: getJwtSecret(),
        signOptions: { expiresIn: 86400 },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [
    LoginUseCase,
    {
      provide: 'IUserRepository',
      useClass: PrismaUserRepository,
    },
    JwtAuthGuard,
    TenantGuard,
  ],
  exports: [JwtAuthGuard, TenantGuard, JwtModule, 'IUserRepository'],
})
export class AuthModule {}

