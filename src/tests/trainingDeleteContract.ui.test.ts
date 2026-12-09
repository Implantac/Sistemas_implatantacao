import { afterEach, describe, expect, it, vi } from 'vitest';
import { api } from '../services/api';

describe('exclusão de treinamento', () => {
  afterEach(() => vi.unstubAllGlobals());
  it('transmite a mensagem de preservação de progresso da API', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({success:false, code:'TRAINING_PROGRESS_PRESERVED', message:'Este módulo possui registros de progresso e não pode ser excluído.'}), {status:409, headers:{'content-type':'application/json'}})));
    await expect(api.trainingModules.delete('modulo')).rejects.toThrow('possui registros de progresso');
  });
});
