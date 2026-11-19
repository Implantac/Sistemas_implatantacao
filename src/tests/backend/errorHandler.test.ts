import { describe, it, expect, vi } from 'vitest';
import { errorHandler } from '../../middlewares/errorHandler';
import type { Request, Response, NextFunction } from 'express';

function mockRes(): any {
  return { status: vi.fn().mockReturnThis(), json: vi.fn().mockReturnThis() };
}

describe('errorHandler middleware', () => {
  it('retorna 500 para erro generico', () => {
    const err = new Error('Algo deu errado');
    const req = {} as Request;
    const res = mockRes();
    const next = vi.fn() as NextFunction;

    errorHandler(err, req, res, next);

    expect(res.status).toHaveBeenCalledWith(500);
    const jsonCall = res.json.mock.calls[0][0];
    expect(jsonCall.success).toBe(false);
    expect(jsonCall.code).toBe('INTERNAL_ERROR');
    expect(jsonCall.message).toBe('Algo deu errado');
    expect(jsonCall.details).toBeDefined();
  });

  it('retorna status customizado quando err.statusCode existe', () => {
    const err: any = new Error('Nao encontrado');
    err.statusCode = 404;
    const req = {} as Request;
    const res = mockRes();
    const next = vi.fn() as NextFunction;

    errorHandler(err, req, res, next);

    expect(res.status).toHaveBeenCalledWith(404);
    const jsonCall = res.json.mock.calls[0][0];
    expect(jsonCall.success).toBe(false);
    expect(jsonCall.code).toBe('INTERNAL_ERROR');
    expect(jsonCall.message).toBe('Nao encontrado');
  });

  it('nao vaza stack trace em producao', () => {
    const originalEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    const err = new Error('Segredo');
    const req = {} as Request;
    const res = mockRes();
    const next = vi.fn() as NextFunction;

    errorHandler(err, req, res, next);

    const jsonCall = res.json.mock.calls[0][0];
    expect(jsonCall.details).toBeUndefined();
    expect(jsonCall.message).toBe('Erro interno do servidor');
    process.env.NODE_ENV = originalEnv;
  });
});
