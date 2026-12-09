import { afterEach, describe, expect, it, vi } from 'vitest';
import { api } from '../services/api';
describe('contrato de criação de visita',()=>{
 afterEach(()=>vi.unstubAllGlobals());
 it('envia o identificador do responsável e extrai a visita criada do envelope',async()=>{
  const fetchMock=vi.fn().mockResolvedValue(new Response(JSON.stringify({success:true,data:{id:'visit-1',organization_id:'org',scheduled_date:'2026-11-17T09:00:00',status:'scheduled',created_at:'now',updated_at:'now'}}),{status:201,headers:{'content-type':'application/json'}}));
  vi.stubGlobal('fetch',fetchMock);
  const visit=await api.visits.create({title:'Treino',companyId:'company',scheduledDate:'2026-11-17T09:00:00',assignedTo:{id:'user'},createdBy:{id:'creator'}} as any);
  expect(JSON.parse(fetchMock.mock.calls[0][1].body).assignedTo).toBe('user');expect(visit.id).toBe('visit-1');expect(visit.organizationId).toBe('org');
 });
});
