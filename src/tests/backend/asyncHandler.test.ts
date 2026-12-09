import { describe, it, expect, vi } from 'vitest';
import { asyncHandler } from '../../utils/asyncHandler';
import type { Request, Response, NextFunction } from 'express';

describe('asyncHandler', () => {
  it('passa erro para next quando a funcao async rejeita', async () => {
    const err = new Error('Falha');
    const fn = asyncHandler(async (_req: Request, _res: Response, _next: NextFunction) => {
      throw err;
    });

    const req = {} as Request;
    const res = {} as Response;
    const next = vi.fn() as NextFunction;

    await fn(req, res, next);

    expect(next).toHaveBeenCalledWith(err);
  });

  it('nao chama next quando a funcao async resolve', async () => {
    const fn = asyncHandler(async (_req: Request, res: Response, _next: NextFunction) => {
      res.status(200).json({ ok: true });
    });

    const req = {} as Request;
    const res: any = { status: vi.fn().mockReturnThis(), json: vi.fn() };
    const next = vi.fn() as NextFunction;

    await fn(req, res as Response, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(200);
  });
});

