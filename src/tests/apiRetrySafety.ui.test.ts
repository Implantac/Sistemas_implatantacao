import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiFetch } from '../api/client';

const ok = () => new Response(JSON.stringify({success:true,data:'ok'}),{status:200});
const fail = (status:number) => new Response(JSON.stringify({success:false,message:`erro ${status}`}),{status});
afterEach(()=>{vi.useRealTimers();vi.unstubAllGlobals();vi.restoreAllMocks();});

describe('política de repetição do cliente de API',()=>{
  it.each(['POST','PUT','PATCH','DELETE'])('não repete gravação %s mesmo que retries seja solicitado', async method=>{
    const mock=vi.fn().mockRejectedValue(new TypeError('rede'));vi.stubGlobal('fetch',mock);
    await expect(apiFetch('/api/test',{method,retries:2})).rejects.toThrow('rede');expect(mock).toHaveBeenCalledTimes(1);
  });
  it('repete leitura após falha de rede e retorna sucesso',async()=>{
    vi.useFakeTimers();const mock=vi.fn().mockRejectedValueOnce(new TypeError('rede')).mockResolvedValueOnce(ok());vi.stubGlobal('fetch',mock);
    const result=apiFetch('/api/test');await vi.advanceTimersByTimeAsync(1000);
    await expect(result).resolves.toBe('ok');expect(mock).toHaveBeenCalledTimes(2);
  });
  it('repete leitura temporariamente indisponível',async()=>{
    vi.useFakeTimers();const mock=vi.fn().mockResolvedValueOnce(fail(503)).mockResolvedValueOnce(ok());vi.stubGlobal('fetch',mock);
    const result=apiFetch('/api/test');await vi.advanceTimersByTimeAsync(1000);
    await expect(result).resolves.toBe('ok');expect(mock).toHaveBeenCalledTimes(2);
  });
  it.each([400,403,404,409,422])('não repete recusa HTTP %s',async status=>{
    const mock=vi.fn().mockResolvedValue(fail(status));vi.stubGlobal('fetch',mock);
    await expect(apiFetch('/api/test')).rejects.toThrow(`erro ${status}`);expect(mock).toHaveBeenCalledTimes(1);
  });
  it('encerra a sessão uma vez para 401 e não repete',async()=>{
    localStorage.setItem('token','token-ficticio');const mock=vi.fn().mockResolvedValue(fail(401));vi.stubGlobal('fetch',mock);const handler=vi.fn();window.addEventListener('auth:expired',handler);
    try {await expect(apiFetch('/api/test')).rejects.toThrow('sessao expirou');expect(mock).toHaveBeenCalledTimes(1);expect(handler).toHaveBeenCalledTimes(1);}
    finally {window.removeEventListener('auth:expired',handler);localStorage.clear();}
  });
  it('não repete cancelamento durante espera',async()=>{
    vi.useFakeTimers();const controller=new AbortController();const mock=vi.fn().mockRejectedValue(new TypeError('rede'));vi.stubGlobal('fetch',mock);
    const result=apiFetch('/api/test',{signal:controller.signal});const assertion=expect(result).rejects.toMatchObject({name:'AbortError'});
    await vi.advanceTimersByTimeAsync(0);controller.abort();await assertion;await vi.advanceTimersByTimeAsync(5000);expect(mock).toHaveBeenCalledTimes(1);
  });
  it('limita a duas repetições em leitura mesmo quando solicitado mais',async()=>{
    vi.useFakeTimers();const mock=vi.fn().mockRejectedValue(new TypeError('rede'));vi.stubGlobal('fetch',mock);
    const result=apiFetch('/api/test',{retries:100});const assertion=expect(result).rejects.toThrow('rede');
    await vi.advanceTimersByTimeAsync(3000);await assertion;expect(mock).toHaveBeenCalledTimes(3);
  });
  it('não repete POST que recebeu 503',async()=>{
    const mock=vi.fn().mockResolvedValue(fail(503));vi.stubGlobal('fetch',mock);
    await expect(apiFetch('/api/test',{method:'post',retries:2})).rejects.toThrow('erro 503');expect(mock).toHaveBeenCalledTimes(1);
  });
  it('respeita retries zero em leitura',async()=>{
    const mock=vi.fn().mockRejectedValue(new TypeError('rede'));vi.stubGlobal('fetch',mock);
    await expect(apiFetch('/api/test',{retries:0})).rejects.toThrow('rede');expect(mock).toHaveBeenCalledTimes(1);
  });
});
