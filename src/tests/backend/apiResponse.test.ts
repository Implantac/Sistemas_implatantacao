import { describe, it, expect, vi } from 'vitest';
import { success, error, notFound, unauthorized, forbidden, conflict } from '../../utils/ApiResponse';
import type { Response } from 'express';

function mockRes(): Response {
  const res: any = {};
  res.status = vi.fn().mockReturnValue(res);
  res.json = vi.fn().mockReturnValue(res);
  return res as Response;
}

describe('ApiResponse', () => {
  it('success returns 200 with data', () => {
    const res = mockRes();
    success(res, { id: '1' });
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith({ success: true, data: { id: '1' } });
  });

  it('success returns 201 with meta', () => {
    const res = mockRes();
    success(res, [], 201, { page: 1, limit: 10, total: 0, totalPages: 0 });
    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith({
      success: true,
      data: [],
      meta: { page: 1, limit: 10, total: 0, totalPages: 0 }
    });
  });

  it('error returns 500 by default', () => {
    const res = mockRes();
    error(res, 'Erro interno');
    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({ success: false, message: 'Erro interno', code: 'INTERNAL_ERROR' });
  });

  it('notFound returns 404', () => {
    const res = mockRes();
    notFound(res, 'Recurso nao encontrado');
    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith({ success: false, message: 'Recurso nao encontrado', code: 'NOT_FOUND' });
  });

  it('unauthorized returns 401', () => {
    const res = mockRes();
    unauthorized(res, 'Token invalido');
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ success: false, message: 'Token invalido', code: 'UNAUTHORIZED' });
  });

  it('forbidden returns 403', () => {
    const res = mockRes();
    forbidden(res, 'Acesso negado');
    expect(res.status).toHaveBeenCalledWith(403);
    expect(res.json).toHaveBeenCalledWith({ success: false, message: 'Acesso negado', code: 'FORBIDDEN' });
  });

  it('conflict returns 409', () => {
    const res = mockRes();
    conflict(res, 'Conflito de dados');
    expect(res.status).toHaveBeenCalledWith(409);
    expect(res.json).toHaveBeenCalledWith({ success: false, message: 'Conflito de dados', code: 'CONFLICT' });
  });
});

