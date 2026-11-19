import { describe, it, expect, vi } from 'vitest';
import { validateBody, validateParams, validateQuery } from '../../middlewares/validateRequest';
import { z } from 'zod';
import type { Request, Response, NextFunction } from 'express';

function mockRes(): any {
  return { status: vi.fn().mockReturnThis(), json: vi.fn().mockReturnThis() };
}

describe('validateRequest middleware', () => {
  it('chama next quando body e valido', () => {
    const schema = z.object({ name: z.string() });
    const middleware = validateBody(schema);
    const req = { body: { name: 'Joao' } } as Request;
    const res = mockRes();
    const next = vi.fn() as NextFunction;

    middleware(req, res, next);

    expect(next).toHaveBeenCalled();
    expect(res.status).not.toHaveBeenCalled();
  });

  it('retorna 400 quando body e invalido', () => {
    const schema = z.object({ name: z.string() });
    const middleware = validateBody(schema);
    const req = { body: { name: 123 } } as any;
    const res = mockRes();
    const next = vi.fn() as NextFunction;

    middleware(req, res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(400);
    const jsonCall = res.json.mock.calls[0][0];
    expect(jsonCall.success).toBe(false);
    expect(jsonCall.code).toBe('VALIDATION_ERROR');
    expect(jsonCall.details).toBeInstanceOf(Array);
    expect(jsonCall.details.length).toBeGreaterThan(0);
  });

  it('valida params com sucesso', () => {
    const schema = z.object({ id: z.string().uuid() });
    const middleware = validateParams(schema);
    const req = { params: { id: '550e8400-e29b-41d4-a716-446655440000' } } as any;
    const res = mockRes();
    const next = vi.fn() as NextFunction;

    middleware(req, res, next);

    expect(next).toHaveBeenCalled();
  });

  it('valida query com sucesso', () => {
    const schema = z.object({ page: z.string().optional() });
    const middleware = validateQuery(schema);
    const req = { query: { page: '1' } } as any;
    const res = mockRes();
    const next = vi.fn() as NextFunction;

    middleware(req, res, next);

    expect(next).toHaveBeenCalled();
  });
});
