import {afterEach,describe,expect,it,vi} from 'vitest';
import {api} from '../services/api';

describe('marcação de notificação pela API',()=>{
 afterEach(()=>vi.restoreAllMocks());
 it('envia uma única mutação e retorna a confirmação',async()=>{
  const response={id:'notification',isRead:true};const fetch=vi.spyOn(globalThis,'fetch').mockResolvedValue(new Response(JSON.stringify(response),{status:200}));
  await expect(api.platform.markNotificationAsRead('org','notification')).resolves.toEqual(response);
  expect(fetch).toHaveBeenCalledTimes(1);expect(fetch.mock.calls[0][0]).toBe('/api/v1/platform/organizations/org/notifications/notification/read');expect(fetch.mock.calls[0][1]?.method).toBe('PATCH');expect(fetch.mock.calls[0][1]?.redirect).toBe('error');
 });
 it('não repete a mutação após falha de rede',async()=>{
  const fetch=vi.spyOn(globalThis,'fetch').mockRejectedValue(new TypeError('falha de rede'));
  await expect(api.platform.markNotificationAsRead('org','notification')).rejects.toThrow('falha de rede');expect(fetch).toHaveBeenCalledTimes(1);
 });
});
