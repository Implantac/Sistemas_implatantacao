import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { logger, logRequest } from './config/logger';
import { errorHandler } from './middlewares/errorHandler';
import { requestIdMiddleware } from './middlewares/requestId';
import { requireAuth } from './middlewares/requireAuth';
import authRoutes from './routes/auth.routes';
import auditLogRoutes from './routes/auditLogs.routes';
import cnpjRoutes from './routes/cnpj.routes';
import companyRoutes from './routes/companies.routes';
import dashboardRoutes from './routes/dashboard.routes';
import userRoutes from './routes/users.routes';
import projectRoutes from './routes/projects.routes';
import taskRoutes from './routes/tasks.routes';
import riskRoutes from './routes/risks.routes';
import visitRoutes from './routes/visits.routes';
import messageRoutes from './routes/messages.routes';
import notificationRoutes from './routes/notifications.routes';
import trainingRoutes from './routes/training.routes';
import feedbackRoutes from './routes/feedbacks.routes';
import healthRoutes from './routes/health.routes';
import radarRoutes from './routes/radar.routes';
import microAutomationRoutes from './routes/microAutomation.routes';
import platformRoutes from './routes/platform.routes';
import { apiLimiter, loginLimiter } from './middlewares/rateLimit';
import { microAutomationService } from './services/MicroAutomationService';

const app = express();
const PORT = parseInt(process.env.PORT || '3001', 10);
const API_PREFIX = '/api/v1';

const allowedOriginPatterns = [
  /^http:\/\/localhost(?::\d+)?$/,
  /^http:\/\/127\.0\.0\.1(?::\d+)?$/,
  /^http:\/\/\[::1\](?::\d+)?$/,
];

app.use(helmet());
app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOriginPatterns.some((pattern) => pattern.test(origin))) {
      callback(null, true);
      return;
    }
    callback(new Error(`Origin not allowed by CORS: ${origin}`));
  },
  credentials: true,
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(requestIdMiddleware);
app.use(API_PREFIX, apiLimiter);

app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    logRequest({ method: req.method, url: req.url, ip: req.ip, requestId: (req as any).requestId }, start);
  });
  next();
});

// Public routes (no auth required)
app.use(`${API_PREFIX}/cnpj`, cnpjRoutes);

// Sensitive public endpoints receive a stricter limiter on top of the global API limiter.
app.use(`${API_PREFIX}/auth/login`, loginLimiter);
app.use(`${API_PREFIX}/auth/forgot-password`, loginLimiter);
app.use(`${API_PREFIX}/auth/reset-password`, loginLimiter);

// Global auth middleware (allows public paths through)
app.use(requireAuth);

// API routes
app.use(`${API_PREFIX}/auth`, authRoutes);
app.use(`${API_PREFIX}/audit-logs`, auditLogRoutes);
app.use(`${API_PREFIX}/companies`, companyRoutes);
app.use(`${API_PREFIX}/dashboard`, dashboardRoutes);
app.use(`${API_PREFIX}/users`, userRoutes);
app.use(`${API_PREFIX}/projects`, projectRoutes);
app.use(`${API_PREFIX}/tasks`, taskRoutes);
app.use(`${API_PREFIX}/risks`, riskRoutes);
app.use(`${API_PREFIX}/visits`, visitRoutes);
app.use(`${API_PREFIX}/messages`, messageRoutes);
app.use(`${API_PREFIX}/notifications`, notificationRoutes);
app.use(`${API_PREFIX}/training-modules`, trainingRoutes);
app.use(`${API_PREFIX}/feedback`, feedbackRoutes);
app.use(`${API_PREFIX}/health`, healthRoutes);
app.use(`${API_PREFIX}/radar`, radarRoutes);
app.use(`${API_PREFIX}/micro-automation`, microAutomationRoutes);

app.use(`${API_PREFIX}/platform`, platformRoutes);

// 404 handler
app.use((_req, res) => {
  res.status(404).json({ success: false, message: 'Rota nao encontrada', code: 'ROUTE_NOT_FOUND' });
});

// Global error handler
app.use(errorHandler);

// Initialize micro-automation listeners
microAutomationService.initialize();

if (process.env.NODE_ENV !== 'test') {
  const server = app.listen(PORT, '0.0.0.0', () => {
    logger.info(`Servidor ERP SaaS rodando na porta ${PORT} | Ambiente: ${process.env.NODE_ENV || 'development'}`);
  });

  server.on('error', (err) => {
    logger.fatal({ err }, 'Erro critico no servidor');
    process.exit(1);
  });

  process.on('uncaughtException', (err) => {
    logger.fatal({ err }, 'Excecao nao tratada');
    process.exit(1);
  });

  process.on('unhandledRejection', (reason) => {
    logger.fatal({ reason }, 'Promise rejeitada nao tratada');
    process.exit(1);
  });
}

export { app };
