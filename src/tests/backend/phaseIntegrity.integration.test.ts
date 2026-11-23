// @vitest-environment node
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { Pool, type PoolClient } from 'pg';
import { randomUUID, createHash } from 'crypto';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { approvePhase, updatePhase } from '../../services/phaseWorkflow';

// Run only against a deliberately named, disposable local database; never against the application's database.
const url = process.env.PHASE_TEST_DATABASE_URL;
if (url) {
  const parsed = new URL(url);
  if (parsed.pathname !== '/erp_phase_test' || !['localhost', '127.0.0.1', '::1', '[::1]'].includes(parsed.hostname)) {
    throw new Error('PHASE_TEST_DATABASE_URL must point to local disposable database erp_phase_test');
  }
}
const suite = url ? describe : describe.skip;

suite('phase integrity against PostgreSQL', () => {
  let pool: Pool;
  const org = randomUUID(), company = randomUUID(), user = randomUUID(), consultant = randomUUID(), outsider = randomUUID(), developer = randomUUID(), client = randomUUID(), viewer = randomUUID(), clientAccount = randomUUID(), manager = randomUUID();
  let app: any, token: string, consultantToken: string, outsiderToken: string, developerToken: string, clientToken: string, viewerToken: string, managerToken: string;
  let storageDir: string;
  let project: string, phase: string, checklist: string, task: string, training: string;

  beforeAll(async () => {
    process.env.DATABASE_URL = url;
    storageDir = await fs.mkdtemp(path.resolve('tmp-phase-doc-test-'));
    process.env.PRIVATE_DOCUMENT_DIR = storageDir;
    pool = new Pool({ connectionString: url });
    app = (await import('../../server')).app;
    const { getJwtSecret } = await import('../../lib/authConfig');
    token = jwt.sign({ id: user, role: 'admin_saas', organizationId: org, permissions: ['all'] }, getJwtSecret(), { algorithm: 'HS256' });
    await pool.query("INSERT INTO organizations(id,name,slug) VALUES($1,'Integration fixture',$2)", [org, `phase-test-${org}`]);
    await pool.query("INSERT INTO users(id,organization_id,name,email,role) VALUES($1,$2,'Phase test',$3,'admin_saas')", [user, org, `phase-${user}@example.test`]);
    await pool.query("INSERT INTO users(id,organization_id,name,email,role) VALUES($1,$2,'Consultor',$3,'consultant'),($4,$2,'Sem vinculo',$5,'consultant')", [consultant,org,`consultant-${consultant}@example.test`,outsider,`outsider-${outsider}@example.test`]);
    await pool.query("INSERT INTO organization_memberships(id,organization_id,user_id,role,is_primary) VALUES($1,$2,$3,'consultor',true)", [randomUUID(),org,consultant]);
    await pool.query("INSERT INTO users(id,organization_id,name,email,role) VALUES($1,$2,'Dev',$3,'developer'),($4,$2,'Cliente',$5,'client_director')", [developer,org,`dev-${developer}@example.test`,client,`client-${client}@example.test`]);
    await pool.query("INSERT INTO organization_memberships(id,organization_id,user_id,role) VALUES($1,$2,$3,'desenvolvimento'),($4,$2,$5,'consultor')", [randomUUID(),org,developer,randomUUID(),client]);
    await pool.query("INSERT INTO users(id,organization_id,name,email,role) VALUES($1,$2,'Gestor',$3,'project_manager')", [manager,org,`manager-${manager}@example.test`]);
    await pool.query("INSERT INTO organization_memberships(id,organization_id,user_id,role) VALUES($1,$2,$3,'gestor')", [randomUUID(),org,manager]);
    managerToken = jwt.sign({ id: manager, role: 'project_manager', organizationId: org, permissions: [] }, getJwtSecret(), { algorithm: 'HS256' });
    developerToken = jwt.sign({ id: developer, role: 'developer', organizationId: org, permissions: [] }, getJwtSecret(), { algorithm: 'HS256' });
    clientToken = jwt.sign({ id: client, role: 'client_director', organizationId: org, permissions: [] }, getJwtSecret(), { algorithm: 'HS256' });
    consultantToken = jwt.sign({ id: consultant, role: 'consultant', organizationId: org, permissions: [] }, getJwtSecret(), { algorithm: 'HS256' });
    outsiderToken = jwt.sign({ id: outsider, role: 'consultant', organizationId: org, permissions: [] }, getJwtSecret(), { algorithm: 'HS256' });
    await pool.query("INSERT INTO companies(id,organization_id,name,fantasy_name,cnpj,email,phone) VALUES($1,$2,'Fixture','Fixture',$3,'test@example.test','0')", [company, org, `test-${company}`]);
    await pool.query("INSERT INTO users(id,organization_id,name,email,role) VALUES($1,$2,'Leitor',$3,'client_director')", [viewer,org,`viewer-${viewer}@example.test`]);
    await pool.query("INSERT INTO organization_memberships(id,organization_id,user_id,role) VALUES($1,$2,$3,'cliente')", [randomUUID(),org,viewer]);
    await pool.query("INSERT INTO clients(id,organization_id,legacy_company_id,company) VALUES($1,$2,$3,'Cliente fixture')", [clientAccount,org,company]);
    await pool.query("INSERT INTO client_portal_access_profiles(id,organization_id,user_id,client_id,profile,project_scope) VALUES($1,$2,$3,$4,'client_manager','client'),($5,$2,$6,$4,'client_user','client')", [randomUUID(),org,client,clientAccount,randomUUID(),viewer]);
    viewerToken = jwt.sign({ id: viewer, role: 'client_director', organizationId: org, permissions: [] }, getJwtSecret(), { algorithm: 'HS256' });
  });
  beforeEach(async () => {
    project = randomUUID(); phase = randomUUID(); checklist = randomUUID(); task = randomUUID(); training = randomUUID();
    await pool.query("INSERT INTO projects(id,organization_id,company_id,client_id,name,description,start_date,end_date) VALUES($1,$2,$3,$3,'Fixture','',CURRENT_DATE,CURRENT_DATE)", [project,org,company]);
    await pool.query("INSERT INTO project_memberships(organization_id,project_id,user_id) VALUES($1,$2,$3),($1,$2,$4)",[org,project,consultant,developer]);
    await pool.query("INSERT INTO project_phases(id,organization_id,project_id,name,phase_order,status) VALUES($1,$2,$3,'Fase',1,'in_progress')", [phase,org,project]);
    await pool.query("INSERT INTO project_checklists(id,organization_id,project_id,project_phase_id,title,is_completed) VALUES($1,$2,$3,$4,'Item',true)", [checklist,org,project,phase]);
    await pool.query("INSERT INTO tasks(id,organization_id,project_id,phase_id,title,description,due_date,status) VALUES($1,$2,$3,$4,'Tarefa','',CURRENT_DATE,'completed')", [task,org,project,phase]);
    await pool.query("INSERT INTO trainings(id,organization_id,project_id,project_phase_id,module_name,training_date,duration_hours,status) VALUES($1,$2,$3,$4,'Modulo',CURRENT_DATE,1,'completed')", [training,org,project,phase]);
  });
  afterAll(async () => {
    if (pool) {
      // Fixtures remain only in the explicitly disposable database; append-only audit prevents destructive teardown.
      await pool.end();
    }
    if (storageDir) await fs.rm(storageDir, { recursive: true, force: true });
    delete process.env.PRIVATE_DOCUMENT_DIR;
  });
  const transact = async (client: PoolClient, f: () => Promise<void>) => {
    await client.query('BEGIN');
    try { await f(); await client.query('COMMIT'); }
    catch (e) { await client.query('ROLLBACK'); throw e; }
  };

  it('fences legacy product governance and prevents unverified client approval and production transitions', async () => {
    const product=randomUUID(),otherProduct=randomUUID(),sprint=randomUUID(),backlog=randomUUID(),otherBacklog=randomUUID(),quality=randomUUID(),ticket=randomUUID(),incident=randomUUID(),supportUser=randomUUID();
    const {getJwtSecret}=await import('../../lib/authConfig');
    const supportToken=jwt.sign({id:supportUser,role:'support',organizationId:org,permissions:[]},getJwtSecret(),{algorithm:'HS256'});
    await pool.query("INSERT INTO users(id,organization_id,name,email,role) VALUES($1,$2,'Suporte',$3,'support')",[supportUser,org,`${supportUser}@example.test`]);
    await pool.query("INSERT INTO organization_memberships(organization_id,user_id,role) VALUES($1,$2,'suporte')",[org,supportUser]);
    await pool.query("INSERT INTO products(id,organization_id,name,code) VALUES($1,$3,'Governança',$1::uuid::text),($2,$3,'Outro produto',$2::uuid::text)",[product,otherProduct,org]);
    await pool.query("INSERT INTO product_sprints(id,organization_id,product_id,name,start_date,end_date) VALUES($1,$2,$3,'Sprint',CURRENT_DATE,CURRENT_DATE)",[sprint,org,product]);
    await pool.query("INSERT INTO product_backlog_items(id,organization_id,product_id,project_id,title,status) VALUES($1,$3,$4,$6,'Homologação','homologation'),($2,$3,$5,$6,'Outro produto','backlog')",[backlog,otherBacklog,org,product,otherProduct,project]);
    await pool.query("INSERT INTO product_quality_checks(id,organization_id,product_id,backlog_item_id,stage,status) VALUES($1,$2,$3,$4,'homologation','approved')",[quality,org,product,backlog]);
    await pool.query("INSERT INTO support_tickets(id,organization_id,project_id,title,priority,status,metadata) VALUES($1,$2,$3,'Incidente reservado','critical','new','{\"environment\":\"production\"}')",[ticket,org,project]);
    await pool.query("INSERT INTO dev_fire_incidents(id,organization_id,ticket_id,product_id,impact_summary) VALUES($1,$2,$3,$4,'Impacto')",[incident,org,ticket,product]);
    const tokenHeader=(t:string)=>`Bearer ${t}`;
    const get=(t:string,p:string)=>request(app).get(p).set('Authorization',tokenHeader(t));
    const post=(t:string,p:string,body:any)=>request(app).post(p).set('Authorization',tokenHeader(t)).send(body);
    const patch=(t:string,p:string,body:any)=>request(app).patch(p).set('Authorization',tokenHeader(t)).send(body);
    const base=`/api/v1/platform/organizations/${org}`;
    for (const roleToken of [consultantToken,developerToken,clientToken]) {
      for (const suffix of ['product-planning','product-quality','dev-fire']) expect((await get(roleToken,`${base}/${suffix}`)).status).toBe(403);
      expect((await patch(roleToken,`/api/v1/platform/product-sprints/${sprint}`,{name:'Invadida'})).status).toBe(403);
      expect((await post(roleToken,`/api/v1/platform/product-sprints/${sprint}/items`,{backlogItemId:backlog})).status).toBe(403);
      expect((await post(roleToken,`/api/v1/platform/product-backlog/${backlog}/quality-checks`,{stage:'qa'})).status).toBe(403);
      expect((await patch(roleToken,`/api/v1/platform/product-quality-checks/${quality}`,{status:'failed'})).status).toBe(403);
      expect((await post(roleToken,`/api/v1/platform/support/tickets/${ticket}/dev-fire`,{})).status).toBe(403);
      expect((await patch(roleToken,`/api/v1/platform/dev-fire/${incident}`,{status:'resolved'})).status).toBe(403);
      expect((await post(roleToken,`/api/v1/platform/products/${product}/releases`,{version:'v2',title:'Negada'})).status).toBe(403);
      expect((await post(roleToken,`/api/v1/platform/products/${product}/sprints`,{name:'Negada',startDate:'2026-01-01',endDate:'2026-01-02'})).status).toBe(403);
      expect((await post(roleToken,`/api/v1/platform/products/${product}/roadmap`,{title:'Negada'})).status).toBe(403);
    }
    expect((await pool.query('SELECT name FROM product_sprints WHERE id=$1',[sprint])).rows[0].name).toBe('Sprint');
    expect((await get(supportToken,`${base}/dev-fire`)).status).toBe(200);
    expect((await get(supportToken,`${base}/product-quality`)).status).toBe(403);
    expect((await get(managerToken,`${base}/product-planning`)).status).toBe(200);
    const qualitySnapshot=await get(managerToken,`${base}/product-quality`);expect(qualitySnapshot.status).toBe(200);expect(qualitySnapshot.body.summary.qualityScore).toBeNull();
    expect((await post(managerToken,`/api/v1/platform/product-sprints/${sprint}/items`,{backlogItemId:otherBacklog})).body.code).toBe('SPRINT_PRODUCT_MISMATCH');
    expect((await post(managerToken,`/api/v1/platform/product-backlog/${backlog}/quality-checks`,{stage:'homologation',status:'approved'})).body.code).toBe('CLIENT_APPROVAL_UNAVAILABLE');
    expect((await patch(managerToken,`/api/v1/platform/product-quality-checks/${quality}`,{status:'approved'})).body.code).toBe('CLIENT_APPROVAL_UNAVAILABLE');
    expect((await patch(managerToken,`/api/v1/platform/product-backlog/${backlog}`,{status:'production'})).body.code).toBe('PRODUCTION_TRANSITION_UNAVAILABLE');
    expect((await post(managerToken,`/api/v1/platform/products/${product}/backlog`,{title:'Falso',status:'production'})).body.code).toBe('PRODUCTION_TRANSITION_UNAVAILABLE');
    expect((await patch(managerToken,`/api/v1/platform/product-quality-checks/${quality}`,{testPlan:'Atualização legado'})).status).toBe(200);
    expect((await pool.query('SELECT status FROM product_backlog_items WHERE id=$1',[backlog])).rows[0].status).toBe('homologation');
    const otherOrg=randomUUID();await pool.query("INSERT INTO organizations(id,name,slug) VALUES($1,'Isolada',$1::uuid::text)",[otherOrg]);
    expect((await get(managerToken,`/api/v1/platform/organizations/${otherOrg}/product-planning`)).status).toBe(403);
    await pool.query("UPDATE organization_memberships SET role='consultor' WHERE organization_id=$1 AND user_id=$2",[org,manager]);
    try {expect((await get(managerToken,`${base}/product-quality`)).status).toBe(403);} finally {await pool.query("UPDATE organization_memberships SET role='gestor' WHERE organization_id=$1 AND user_id=$2",[org,manager]);}
  });

  it('scopes embedded product backlog and mutations to assigned projects, with tenant-safe references', async () => {
    const product=randomUUID(),other=randomUUID(),hiddenProject=randomUUID(),visible=randomUUID(),hidden=randomUUID(),unbound=randomUUID(),badLink=randomUUID(),ticket=randomUUID(),foreignOrg=randomUUID(),foreignProduct=randomUUID();
    await pool.query("INSERT INTO organizations(id,name,slug) VALUES($1,'Outro produto',$1::uuid::text)",[foreignOrg]);
    await pool.query("INSERT INTO products(id,organization_id,name,code) VALUES($1,$2,'Teste backlog',$1::uuid::text),($3,$4,'Outro tenant',$3::uuid::text)",[product,org,foreignProduct,foreignOrg]);
    await pool.query("INSERT INTO product_releases(organization_id,product_id,version,title,release_notes) VALUES($1,$2,'v1','Release confidencial','Notas reservadas')",[org,product]);
    await pool.query("INSERT INTO projects(id,organization_id,company_id,name,description,start_date,end_date) VALUES($1,$2,$3,'Projeto oculto','',CURRENT_DATE,CURRENT_DATE)",[hiddenProject,org,company]);
    await pool.query("INSERT INTO support_tickets(id,organization_id,project_id,title,status,priority) VALUES($1,$2,$3,'Chamado oculto','new','medium')",[ticket,org,hiddenProject]);
    await pool.query(`INSERT INTO product_backlog_items(id,organization_id,product_id,project_id,source_ticket_id,title) VALUES
      ($1,$5,$6,$7,NULL,'Permitido'),($2,$5,$6,$8,NULL,'Oculto'),($3,$5,$6,NULL,NULL,'Sem projeto'),($4,$5,$6,$7,$9,'Origem divergente')`,[visible,hidden,unbound,badLink,org,product,project,hiddenProject,ticket]);
    const get=(auth:string,o=org)=>request(app).get(`/api/v1/platform/products?organizationId=${o}`).set('Authorization',`Bearer ${auth}`);
    const managerResponse=await get(managerToken),consultantResponse=await get(consultantToken),devResponse=await get(developerToken);
    expect([managerResponse.status,consultantResponse.status,devResponse.status]).toEqual([200,200,200]);
    expect(managerResponse.body.find((p:any)=>p.id===product).releases).toHaveLength(1);
    expect(consultantResponse.body.find((p:any)=>p.id===product).releases).toHaveLength(0);
    expect(devResponse.body.find((p:any)=>p.id===product).releases).toHaveLength(0);
    const items=(r:any)=>r.body.find((p:any)=>p.id===product).backlogItems.map((x:any)=>x.id);
    expect(items(managerResponse)).toEqual(expect.arrayContaining([visible,hidden,unbound,badLink]));
    for (const r of [consultantResponse,devResponse]) {expect(items(r)).toContain(visible);expect(items(r)).not.toContain(hidden);expect(items(r)).not.toContain(unbound);expect(items(r)).not.toContain(badLink);}
    expect((await get(clientToken)).status).toBe(403);expect((await get(managerToken,foreignOrg)).status).toBe(403);
    const patch=(id:string,auth:string,data:any)=>request(app).patch(`/api/v1/platform/product-backlog/${id}`).set('Authorization',`Bearer ${auth}`).send(data);
    expect((await patch(visible,consultantToken,{status:'development'})).status).toBe(404);
    expect((await patch(visible,developerToken,{status:'development'})).status).toBe(200);
    expect((await patch(hidden,developerToken,{status:'development'})).status).toBe(404);
    expect((await patch(badLink,developerToken,{status:'development'})).status).toBe(404);
    expect((await patch(unbound,managerToken,{status:'development'})).status).toBe(200);
    expect((await patch(visible,managerToken,{responsibleUserId:outsider})).status).toBe(404);
    expect((await pool.query('SELECT status FROM product_backlog_items WHERE id=$1',[hidden])).rows[0].status).toBe('backlog');
    const create=(auth:string,data:any)=>request(app).post(`/api/v1/platform/products/${product}/backlog`).set('Authorization',`Bearer ${auth}`).send({title:'Criado',...data});
    expect((await create(developerToken,{projectId:project})).status).toBe(201);
    expect((await create(developerToken,{projectId:hiddenProject})).status).toBe(409);
    expect((await create(developerToken,{})).status).toBe(409);
    expect((await create(managerToken,{})).status).toBe(201);
    expect((await create(managerToken,{sourceTicketId:ticket})).body.code).toBe('USE_SUPPORT_HANDOFF');
    expect((await create(managerToken,{projectId:other})).status).toBe(409);
    await pool.query('DELETE FROM project_memberships WHERE organization_id=$1 AND project_id=$2 AND user_id=$3',[org,project,developer]);
    expect((await patch(visible,developerToken,{status:'qa'})).status).toBe(404);
  });

  it('scopes support queue, interactions and edits to assigned projects and validates creation references', async () => {
    const visible=randomUUID(),hidden=randomUUID(),standalone=randomUUID(),hiddenProject=randomUUID(),foreignOrg=randomUUID(),foreignProduct=randomUUID();
    await pool.query("INSERT INTO projects(id,organization_id,company_id,client_id,name,description,start_date,end_date) VALUES($1,$2,$3,$3,'Reservado suporte','',CURRENT_DATE,CURRENT_DATE)",[hiddenProject,org,company]);
    await pool.query("INSERT INTO support_tickets(id,organization_id,project_id,title,status,priority) VALUES($1,$4,$5,'Permitido','new','medium'),($2,$4,$6,'Oculto','new','medium'),($3,$4,NULL,'Sem projeto','new','medium')",[visible,hidden,standalone,org,project,hiddenProject]);
    await pool.query("INSERT INTO ticket_interactions(organization_id,ticket_id,interaction_type,content,is_internal) VALUES($1,$2,'internal_note','Segredo permitido',true),($1,$3,'internal_note','Segredo oculto',true)",[org,visible,hidden]);
    const base='/api/v1/platform/support/tickets', auth=(token:string)=>`Bearer ${token}`;
    const list=(token:string)=>request(app).get(`${base}?organizationId=${org}`).set('Authorization',auth(token));
    const managerResponse=await list(managerToken),consultantResponse=await list(consultantToken);
    expect(managerResponse.status).toBe(200); expect(consultantResponse.status).toBe(200);
    expect(managerResponse.body.map((x:any)=>x.id)).toEqual(expect.arrayContaining([visible,hidden,standalone]));
    expect(consultantResponse.body.map((x:any)=>x.id)).toContain(visible);
    expect(consultantResponse.body.map((x:any)=>x.id)).not.toContain(hidden);expect(consultantResponse.body.map((x:any)=>x.id)).not.toContain(standalone);
    expect((await list(clientToken)).status).toBe(403);expect((await list(developerToken)).status).toBe(403);
    expect((await request(app).get(`${base}/${visible}/interactions`).set('Authorization',auth(consultantToken))).body[0].content).toBe('Segredo permitido');
    expect((await request(app).get(`${base}/${hidden}/interactions`).set('Authorization',auth(consultantToken))).status).toBe(404);
    expect((await request(app).post(`${base}/${hidden}/interactions`).set('Authorization',auth(consultantToken)).send({content:'Intruso'})).status).toBe(404);
    expect((await request(app).patch(`${base}/${hidden}`).set('Authorization',auth(consultantToken)).send({title:'Mudança indevida'})).status).toBe(404);
    expect((await request(app).patch(`${base}/${visible}`).set('Authorization',auth(consultantToken)).send({title:'Alterado'})).status).toBe(200);
    expect((await pool.query('SELECT title FROM support_tickets WHERE id=$1',[hidden])).rows[0].title).toBe('Oculto');
    expect((await request(app).patch(`${base}/${visible}`).set('Authorization',auth(managerToken)).send({assignedTo:outsider})).status).toBe(404);
    await pool.query("INSERT INTO organizations(id,name,slug) VALUES($1,'Suporte externo',$1::uuid::text)",[foreignOrg]);
    await pool.query("INSERT INTO products(id,organization_id,name,code) VALUES($1,$2,'Produto externo',$1::uuid::text)",[foreignProduct,foreignOrg]);
    const create=(token:string,payload:any)=>request(app).post(base).set('Authorization',auth(token)).send({organizationId:org,title:'Teste criacao',...payload});
    expect((await create(consultantToken,{projectId:hiddenProject})).status).toBe(409);
    expect((await create(consultantToken,{})).status).toBe(409);
    expect((await create(managerToken,{productId:foreignProduct})).status).toBe(409);
    expect((await create(managerToken,{assignedTo:outsider})).status).toBe(409);
    expect((await create(managerToken,{})).status).toBe(201);
    expect((await create(consultantToken,{projectId:project,assignedTo:consultant})).status).toBe(201);
    expect((await request(app).get(`${base}?organizationId=${foreignOrg}`).set('Authorization',auth(managerToken))).status).toBe(403);
    await pool.query('DELETE FROM project_memberships WHERE organization_id=$1 AND project_id=$2 AND user_id=$3',[org,project,consultant]);
    expect((await request(app).get(`${base}/${visible}/interactions`).set('Authorization',auth(consultantToken))).status).toBe(404);
  });

  it('hands off support to development atomically with authorization, idempotency and tenant checks', async () => {
    const product=randomUUID(), ticket=randomUUID(), hiddenProject=randomUUID(), hiddenTicket=randomUUID(), noProduct=randomUUID(), broken=randomUUID(), foreignOrg=randomUUID(), foreignProduct=randomUUID();
    await pool.query("INSERT INTO products(id,organization_id,name,code) VALUES($1,$2,'Produto de teste',$1::uuid::text)",[product,org]);
    await pool.query("INSERT INTO projects(id,organization_id,company_id,client_id,name,description,start_date,end_date) VALUES($1,$2,$3,$3,'Reservado','',CURRENT_DATE,CURRENT_DATE)",[hiddenProject,org,company]);
    await pool.query("INSERT INTO organizations(id,name,slug) VALUES($1,'Externo',$1::uuid::text)",[foreignOrg]);
    await pool.query("INSERT INTO products(id,organization_id,name,code) VALUES($1,$2,'Produto externo',$1::uuid::text)",[foreignProduct,foreignOrg]);
    await pool.query(`INSERT INTO support_tickets(id,organization_id,client_id,product_id,project_id,title,category,priority,status) VALUES
      ($1,$5,$6,$7,$8,'Falha','bug','high','triage'),($2,$5,$6,$7,$9,'Reservado','bug','high','triage'),
      ($3,$5,$6,NULL,$8,'Sem produto','bug','high','triage'),($4,$5,$6,$10,$8,'Produto externo','bug','high','triage')`,[ticket,hiddenTicket,noProduct,broken,org,clientAccount,product,project,hiddenProject,foreignProduct]);
    const handoff=(id:string,auth=managerToken)=>request(app).post(`/api/v1/platform/support/tickets/${id}/development`).set('Authorization',`Bearer ${auth}`).send({failedModuleName:'Teste'});
    expect((await handoff(hiddenTicket,consultantToken)).status).toBe(404);
    expect((await handoff(ticket,developerToken)).status).toBe(403);
    expect((await handoff(ticket,clientToken)).status).toBe(403);
    expect((await handoff(noProduct)).body.code).toBe('HANDOFF_PRODUCT_REQUIRED');
    expect((await handoff(broken)).body.code).toBe('HANDOFF_REFERENCE_CONFLICT');
    expect((await request(app).patch(`/api/v1/platform/support/tickets/${ticket}`).set('Authorization',`Bearer ${managerToken}`).send({status:'waiting_development'})).body.code).toBe('USE_DEVELOPMENT_HANDOFF');
    const results=await Promise.all([handoff(ticket,consultantToken),handoff(ticket,managerToken)]);
    expect(results.map(r=>r.status)).toEqual([200,200]);expect(results.map(r=>r.body.alreadyLinked).sort()).toEqual([false,true]);
    expect(results[0].body.backlogItemId).toBe(results[1].body.backlogItemId);
    const state=(await pool.query(`SELECT t.status,(SELECT count(*)::int FROM product_backlog_items b WHERE b.source_ticket_id=t.id) AS backlog,
      (SELECT count(*)::int FROM ticket_interactions i WHERE i.ticket_id=t.id AND i.metadata ? 'backlogItemId') AS history,
      (SELECT count(*)::int FROM audit_logs a WHERE a.resource_id=t.id::text AND a.action='support_development_handoff') AS audits FROM support_tickets t WHERE t.id=$1`,[ticket])).rows[0];
    expect(state).toEqual({status:'waiting_development',backlog:1,history:1,audits:1});
    await pool.query("UPDATE support_tickets SET status='resolved' WHERE id=$1",[ticket]);
    const repeat=await handoff(ticket);expect(repeat.body.alreadyLinked).toBe(true);expect(repeat.body.status).toBe('resolved');
    expect((await pool.query('SELECT status FROM support_tickets WHERE id=$1',[ticket])).rows[0].status).toBe('resolved');
    const rollback=randomUUID();await pool.query("INSERT INTO support_tickets(id,organization_id,client_id,product_id,project_id,title,category,priority,status) VALUES($1,$2,$3,$4,$5,'Rollback','bug','high','triage')",[rollback,org,clientAccount,product,project]);
    await pool.query("CREATE FUNCTION fixture_handoff_failure() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW.action='support_development_handoff' THEN RAISE EXCEPTION 'audit failure'; END IF; RETURN NEW; END $$");
    await pool.query('CREATE TRIGGER fixture_handoff_failure BEFORE INSERT ON audit_logs FOR EACH ROW EXECUTE FUNCTION fixture_handoff_failure()');
    try {
      expect((await handoff(rollback)).status).toBe(500);
      expect((await pool.query("SELECT status FROM support_tickets WHERE id=$1",[rollback])).rows[0].status).toBe('triage');
      expect((await pool.query("SELECT count(*)::int n FROM product_backlog_items WHERE source_ticket_id=$1",[rollback])).rows[0].n).toBe(0);
      expect((await pool.query("SELECT count(*)::int n FROM ticket_interactions WHERE ticket_id=$1",[rollback])).rows[0].n).toBe(0);
    } finally {await pool.query('DROP TRIGGER fixture_handoff_failure ON audit_logs');await pool.query('DROP FUNCTION fixture_handoff_failure()');}
  });

  it('scopes operational dashboard by assignment and refuses organization-wide panels to scoped roles', async () => {
    const hidden=randomUUID();
    await pool.query("INSERT INTO projects(id,organization_id,company_id,name,description,start_date,end_date,status,forecast_date,updated_at) VALUES($1,$2,$3,'Reservado dashboard','',CURRENT_DATE,CURRENT_DATE,'delayed',CURRENT_DATE-1,NOW()+INTERVAL '1 hour')",[hidden,org,company]);
    await pool.query("UPDATE projects SET updated_at=NOW()+INTERVAL '2 hours' WHERE id=$1",[project]);
    await pool.query("INSERT INTO tasks(id,organization_id,project_id,phase_id,title,description,due_date,status) VALUES($1,$2,$3,$4,'Bloqueada','',CURRENT_DATE-1,'blocked')",[randomUUID(),org,project,phase]);
    await pool.query("INSERT INTO time_logs(organization_id,project_id,activity_type,work_date,hours) VALUES($1,$2,'implantacao',CURRENT_DATE,2),($1,$3,'implantacao',CURRENT_DATE,37)",[org,project,hidden]);
    const path=`/api/v1/platform/organizations/${org}/dashboard`,get=(auth:string,p=path)=>request(app).get(p).set('Authorization',`Bearer ${auth}`);
    const [m,c,d]=await Promise.all([get(managerToken),get(consultantToken),get(developerToken)]);
    expect([m.status,c.status,d.status]).toEqual([200,200,200]);
    expect(m.body.fullAccess).toBe(true);expect(c.body.fullAccess).toBe(false);expect(d.body.fullAccess).toBe(false);
    expect(m.body.executiveProjects.map((x:any)=>x.projectId)).toContain(hidden);
    for (const r of [c,d]) {
      expect(r.body.executiveProjects.map((x:any)=>x.projectId)).toContain(project);
      expect(r.body.executiveProjects.map((x:any)=>x.projectId)).not.toContain(hidden);
      const current=r.body.executiveProjects.find((x:any)=>x.projectId===project);
      expect(current.blockedTasks).toBe(1);expect(current.delayedTasks).toBe(1);
      const userId=r===c?consultant:developer;
      const expected=(await pool.query("SELECT count(*)::int n FROM projects p JOIN project_memberships pm ON pm.project_id=p.id AND pm.organization_id=p.organization_id WHERE pm.user_id=$1 AND p.organization_id=$2 AND p.status NOT IN ('completed','cancelled')",[userId,org])).rows[0].n;
      expect(r.body.activeProjects).toBe(expected);
      expect(r.body.loggedHours).toBe(2);
      expect(r.body).not.toHaveProperty('operationalIntelligence');
    }
    expect(m.body.loggedHours).toBeGreaterThanOrEqual(39);
    expect((await get(clientToken)).status).toBe(403);
    for (const suffix of ['noc','automation-queue','operational-playbooks','executive-daily-report']) {
      expect((await get(consultantToken,`/api/v1/platform/organizations/${org}/${suffix}`)).status).toBe(403);
      expect((await get(developerToken,`/api/v1/platform/organizations/${org}/${suffix}`)).status).toBe(403);
    }
    const report=await get(managerToken,`/api/v1/platform/organizations/${org}/executive-daily-report`);
    expect(report.status).toBe(503);expect(report.body.code).toBe('EXECUTIVE_REPORT_UNAVAILABLE');
    await pool.query('DELETE FROM project_memberships WHERE organization_id=$1 AND project_id=$2 AND user_id=$3',[org,project,consultant]);
    const revoked=await get(consultantToken);expect(revoked.body.executiveProjects.map((x:any)=>x.projectId)).not.toContain(project);
  });

  it('limits executive counters to current managers and reports real tenant-scoped data without fabricated scores', async () => {
    const foreignOrg=randomUUID(), foreignCo=randomUUID(), foreignProject=randomUUID();
    await pool.query("INSERT INTO organizations(id,name,slug) VALUES($1,'Outro BI',$1::uuid::text)",[foreignOrg]);
    await pool.query("INSERT INTO companies(id,organization_id,name,fantasy_name,cnpj,email,phone) VALUES($1,$2,'Outro','Outro',$1::uuid::text,'bi@example.test','0')",[foreignCo,foreignOrg]);
    await pool.query("INSERT INTO projects(id,organization_id,company_id,name,description,start_date,end_date,status) VALUES($1,$2,$3,'Outro BI','',CURRENT_DATE,CURRENT_DATE,'delayed')",[foreignProject,foreignOrg,foreignCo]);
    await pool.query("INSERT INTO support_tickets(id,organization_id,title,status,priority,sla_due_at) VALUES($1,$4,'SLA vencido','new','medium',NOW()-INTERVAL '1 hour'),($2,$4,'Sem SLA','new','medium',NULL),($3,$4,'SLA encerrado','closed','medium',NOW()-INTERVAL '1 hour')",[randomUUID(),randomUUID(),randomUUID(),org]);
    const base=`/api/v1/platform/organizations/${org}/executive-control-tower`;
    const get=(auth:string,path=base)=>request(app).get(path).set('Authorization',`Bearer ${auth}`);
    const expected=(await pool.query(`SELECT count(*) FILTER (WHERE status NOT IN ('completed','cancelled'))::int active,
      count(*) FILTER (WHERE status NOT IN ('completed','cancelled') AND (status='delayed' OR forecast_date<CURRENT_DATE))::int delayed,
      count(*) FILTER (WHERE status NOT IN ('completed','cancelled') AND forecast_date IS NULL)::int no_date FROM projects WHERE organization_id=$1`,[org])).rows[0];
    const r=await get(managerToken); expect(r.status).toBe(200); expect(r.body.organizationId).toBe(org);
    expect(r.body.metrics.activeProjects).toBe(expected.active); expect(r.body.metrics.delayedProjects).toBe(expected.delayed);
    expect(r.body.metrics.projectsWithoutForecast).toBe(expected.no_date);
    const tickets=(await pool.query(`SELECT count(*) FILTER (WHERE status NOT IN ('resolved','closed'))::int open,
      count(*) FILTER (WHERE status NOT IN ('resolved','closed') AND sla_due_at<NOW())::int overdue,
      count(*) FILTER (WHERE status NOT IN ('resolved','closed') AND sla_due_at IS NULL)::int no_sla FROM support_tickets WHERE organization_id=$1`,[org])).rows[0];
    expect(r.body.metrics.openTickets).toBe(tickets.open); expect(r.body.metrics.overdueTickets).toBe(tickets.overdue);
    expect(r.body.metrics.ticketsWithoutSla).toBe(tickets.no_sla); expect(tickets.overdue).toBeGreaterThan(0); expect(tickets.no_sla).toBeGreaterThan(0);
    expect(r.body.metrics.openBacklog).toBe((await pool.query("SELECT count(*)::int n FROM product_backlog_items WHERE organization_id=$1 AND status NOT IN ('production','cancelled')",[org])).rows[0].n);
    expect(r.body).not.toHaveProperty('companyScore'); expect(r.body).not.toHaveProperty('sectorScores');
    expect((await get(consultantToken)).status).toBe(403); expect((await get(developerToken)).status).toBe(403);
    expect((await get(clientToken)).status).toBe(403);
    expect((await get(managerToken,`/api/v1/platform/organizations/${foreignOrg}/executive-control-tower`)).status).toBe(403);
    const adminEmptyOrg=randomUUID(); await pool.query("INSERT INTO organizations(id,name,slug) VALUES($1,'Vazio',$1::uuid::text)",[adminEmptyOrg]);
    const empty=await get(token,`/api/v1/platform/organizations/${adminEmptyOrg}/executive-control-tower`);
    expect(empty.status).toBe(200); expect(Object.values(empty.body.metrics)).toEqual([0,0,0,0,0,0,0]);
    await pool.query("UPDATE organization_memberships SET role='consultor' WHERE user_id=$1 AND organization_id=$2",[manager,org]);
    try {expect((await get(managerToken)).status).toBe(403);} finally {await pool.query("UPDATE organization_memberships SET role='gestor' WHERE user_id=$1 AND organization_id=$2",[manager,org]);}
  });

  it('links clients explicitly with tenant isolation, authorization, idempotency and audit', async () => {
    const c=randomUUID(), c2=randomUUID(), co=randomUUID(), co2=randomUUID(), foreignOrg=randomUUID(), foreignCo=randomUUID();
    await pool.query("INSERT INTO clients(id,organization_id,company) VALUES($1,$3,'Novo'),($2,$3,'Outro')",[c,c2,org]);
    await pool.query("INSERT INTO companies(id,organization_id,name,fantasy_name,cnpj,email,phone) VALUES($1,$3,'Nova','Nova',$1::uuid::text,'a@example.test','0'),($2,$3,'Nova 2','Nova 2',$2::uuid::text,'b@example.test','0')",[co,co2,org]);
    await pool.query("INSERT INTO organizations(id,name,slug) VALUES($1,'Estranha',$1::uuid::text)",[foreignOrg]);
    await pool.query("INSERT INTO companies(id,organization_id,name,fantasy_name,cnpj,email,phone) VALUES($1,$2,'Estranha','Estranha',$1::uuid::text,'c@example.test','0')",[foreignCo,foreignOrg]);
    const link=(clientId:string, companyId:string, auth=managerToken)=>request(app).post(`/api/v1/platform/clients/${clientId}/company-link`).set('Authorization',`Bearer ${auth}`).send({companyId});
    expect((await link(c,co,consultantToken)).status).toBe(403);
    expect((await link(c,co,developerToken)).status).toBe(403);
    expect((await link(c,foreignCo)).status).toBe(404);
    expect((await pool.query('SELECT legacy_company_id FROM clients WHERE id=$1',[c])).rows[0].legacy_company_id).toBeNull();
    const results=await Promise.all([link(c,co),link(c,co)]);
    expect(results.map(r=>r.status)).toEqual([200,200]);
    expect(results.map(r=>r.body.alreadyLinked).sort()).toEqual([false,true]);
    expect((await link(c,co2)).status).toBe(409);
    expect((await link(c2,co)).status).toBe(409);
    expect((await pool.query("SELECT count(*)::int n FROM audit_logs WHERE resource_id=$1 AND action='link_client_company'",[c])).rows[0].n).toBe(1);
    expect((await pool.query('SELECT legacy_company_id FROM clients WHERE id=$1',[c2])).rows[0].legacy_company_id).toBeNull();
    await expect(pool.query('UPDATE clients SET legacy_company_id=$1 WHERE id=$2',[foreignCo,c2])).rejects.toMatchObject({code:'23503',constraint:'clients_legacy_company_tenant_fk'});
  });

  it('uses the legacy client bridge and scopes client 360 project data', async () => {
    const other=randomUUID(), otherOrg=randomUUID(), otherCompany=randomUUID(), unrelated=randomUUID();
    await pool.query("INSERT INTO projects(id,organization_id,company_id,client_id,name,description,start_date,end_date,status) VALUES($1,$2,$3,$3,'Reservado 360','',CURRENT_DATE,CURRENT_DATE,'delayed')",[other,org,company]);
    await pool.query("INSERT INTO organizations(id,name,slug) VALUES($1,'Isolado',$2)",[otherOrg,otherOrg]);
    await pool.query("INSERT INTO companies(id,organization_id,name,fantasy_name,cnpj,email,phone) VALUES($1,$2,'Isolada','Isolada',$3,'other@example.test','0')",[otherCompany,otherOrg,otherCompany]);
    await pool.query("INSERT INTO projects(id,organization_id,company_id,client_id,name,description,start_date,end_date) VALUES($1,$2,$3,$3,'Outro tenant','',CURRENT_DATE,CURRENT_DATE)",[unrelated,otherOrg,otherCompany]);
    await pool.query("INSERT INTO support_tickets(id,organization_id,client_id,project_id,title,status,priority) VALUES($1,$2,$3,$4,'Permitido 360','new','medium'),($5,$2,$3,$6,'Reservado 360','new','medium')",[randomUUID(),org,clientAccount,project,randomUUID(),other]);
    const url=`/api/v1/platform/clients/${clientAccount}/360`;
    const get=(auth:string,path=url)=>request(app).get(path).set('Authorization',`Bearer ${auth}`);
    const managerResponse=await get(managerToken), consultantResponse=await get(consultantToken);
    expect(managerResponse.status).toBe(200); expect(managerResponse.body.projects.map((x:any)=>x.id)).toEqual(expect.arrayContaining([project,other]));
    expect(managerResponse.body.projects.map((x:any)=>x.id)).not.toContain(unrelated);
    expect(consultantResponse.status).toBe(403);
    expect((await get(developerToken)).status).toBe(403);
    expect((await get(clientToken)).status).toBe(403);
    const health=await get(managerToken,`/api/v1/platform/organizations/${org}/customer-health`);
    expect(health.status).toBe(200);expect(health.body.clients.find((x:any)=>x.client.id===clientAccount).delayedProjects).toBeGreaterThanOrEqual(1);
    const scopedHealth=await get(consultantToken,`/api/v1/platform/organizations/${org}/customer-health`);
    expect(scopedHealth.status).toBe(403);
    expect((await get(developerToken,`/api/v1/platform/organizations/${org}/customer-health`)).status).toBe(403);
    expect((await get(clientToken,`/api/v1/platform/organizations/${org}/customer-health`)).status).toBe(403);
    expect((await get(managerToken,`/api/v1/platform/organizations/${otherOrg}/customer-health`)).status).toBe(403);
    await pool.query("UPDATE organization_memberships SET role='consultor' WHERE organization_id=$1 AND user_id=$2",[org,manager]);
    try { expect((await get(managerToken)).status).toBe(403); expect((await get(managerToken,`/api/v1/platform/organizations/${org}/customer-health`)).status).toBe(403); }
    finally { await pool.query("UPDATE organization_memberships SET role='gestor' WHERE organization_id=$1 AND user_id=$2",[org,manager]); }
  });

  it('does not seed monitors or playbooks on read or simulate health checks', async () => {
    const base=`/api/v1/platform/organizations/${org}`;
    const emptyOrg=randomUUID(); await pool.query("INSERT INTO organizations(id,name,slug) VALUES($1,'Sem clientes',$2)",[emptyOrg,emptyOrg]);
    await pool.query("INSERT INTO organization_memberships(organization_id,user_id,role) VALUES($1,$2,'gestor')",[emptyOrg,manager]);
    const emptyHealth=await request(app).get(`/api/v1/platform/organizations/${emptyOrg}/customer-health`).set('Authorization',`Bearer ${managerToken}`);
    expect(emptyHealth.status).toBe(200); expect(emptyHealth.body.summary.averageHealthScore).toBeNull();
    const before=await pool.query('SELECT (SELECT count(*) FROM integration_monitors WHERE organization_id=$1)::int AS monitors,(SELECT count(*) FROM operational_playbooks WHERE organization_id=$1)::int AS playbooks',[org]);
    const noc=await request(app).get(`${base}/noc`).set('Authorization',`Bearer ${managerToken}`);
    expect(noc.status).toBe(200); expect(noc.body.summary.totalMonitors).toBe(0); expect(noc.body.nocScore).toBeNull(); expect(noc.body.summary.averageUptimePercent).toBeNull();
    const books=await request(app).get(`${base}/operational-playbooks`).set('Authorization',`Bearer ${managerToken}`); expect(books.status).toBe(200);
    const after=await pool.query('SELECT (SELECT count(*) FROM integration_monitors WHERE organization_id=$1)::int AS monitors,(SELECT count(*) FROM operational_playbooks WHERE organization_id=$1)::int AS playbooks',[org]);
    expect(after.rows).toEqual(before.rows);
    const check=await request(app).post(`/api/v1/platform/noc/monitors/${randomUUID()}/check`).set('Authorization',`Bearer ${managerToken}`).send({});
    expect(check.status).toBe(503);expect(check.body.code).toBe('NOC_CHECK_UNAVAILABLE');
  });

  it('isolates notifications by current recipient and organization across both APIs', async () => {
    const mine=randomUUID(),mine2=randomUUID(),other=randomUUID(),foreignOrg=randomUUID(),foreignNote=randomUUID();
    await pool.query("INSERT INTO organizations(id,name,slug) VALUES($1,'Outro tenant notificações',$1::uuid::text)",[foreignOrg]);
    await pool.query("INSERT INTO notifications(id,organization_id,user_id,type,title,message,is_read) VALUES($1,$4,$5,'info','Minha A','A',false),($2,$4,$5,'info','Minha B','B',false),($3,$4,$6,'info','Privada gestor','C',false),($7,$8,$5,'info','Outro tenant','D',false)",[mine,mine2,other,org,consultant,manager,foreignNote,foreignOrg]);
    const auth=(value:string)=>({Authorization:`Bearer ${value}`});
    const base='/api/v1/notifications',platform=`/api/v1/platform/organizations/${org}/notifications`;
    const generic=await request(app).get(base).set(auth(consultantToken));expect(generic.status).toBe(200);
    expect(generic.body.data.map((n:any)=>n.id)).toEqual(expect.arrayContaining([mine,mine2]));
    expect(generic.body.data.map((n:any)=>n.id)).not.toContain(other);
    expect(generic.body.meta.total).toBe((await pool.query('SELECT count(*)::int AS n FROM notifications WHERE organization_id=$1 AND user_id=$2',[org,consultant])).rows[0].n);
    const list=await request(app).get(platform).set(auth(consultantToken));expect(list.status).toBe(200);expect(list.body.map((n:any)=>n.id)).toEqual(expect.arrayContaining([mine,mine2]));expect(list.body.map((n:any)=>n.id)).not.toContain(other);
    expect((await request(app).get(`${base}/${other}`).set(auth(consultantToken))).status).toBe(404);
    expect((await request(app).delete(`${base}/${other}`).set(auth(consultantToken))).status).toBe(404);
    expect((await request(app).patch(`${base}/${other}/read`).set(auth(consultantToken))).status).toBe(404);
    expect((await request(app).patch(`${platform}/${other}/read`).set(auth(consultantToken))).status).toBe(404);
    expect((await request(app).get(`/api/v1/platform/organizations/${foreignOrg}/notifications`).set(auth(consultantToken))).status).toBe(403);
    expect((await request(app).post(base).set(auth(consultantToken)).send({userId:manager,companyId:company,title:'A',type:'info',message:'B'})).status).toBe(503);
    const single=await request(app).patch(`${platform}/${mine}/read`).set(auth(consultantToken));expect(single.status).toBe(200);expect(single.body).toMatchObject({id:mine,title:'Minha A',isRead:true});
    expect((await request(app).patch(`${platform}/read-all`).set(auth(consultantToken))).status).toBe(200);
    expect((await pool.query('SELECT is_read FROM notifications WHERE id=$1',[other])).rows[0].is_read).toBe(false);
    expect((await pool.query('SELECT is_read FROM notifications WHERE id=$1',[mine2])).rows[0].is_read).toBe(true);
    await pool.query('UPDATE users SET is_active=false WHERE id=$1',[consultant]);
    try {expect((await request(app).get(base).set(auth(consultantToken))).status).toBe(403);expect((await request(app).get(platform).set(auth(consultantToken))).status).toBe(403);}
    finally {await pool.query('UPDATE users SET is_active=true WHERE id=$1',[consultant]);}
    expect((await request(app).delete(`${base}/${mine}`).set(auth(consultantToken))).status).toBe(200);
  });

  it('preserves visit evidence and deletes eligible visits with transactional audit on both routes', async () => {
    const clean=randomUUID(), withHistory=randomUUID(), withComments=randomUUID(), withFiles=randomUUID(), rollback=randomUUID(), genericClean=randomUUID();
    for (const id of [clean,withHistory,withComments,withFiles,rollback,genericClean])
      await pool.query("INSERT INTO visits(id,organization_id,company_id,project_id,title,client_name,address,scheduled_date,created_by,status) VALUES($1,$2,$3,$4,'Teste de exclusão','Cliente','Rua',NOW(),$5,'scheduled')",[id,org,company,project,manager]);
    await pool.query("INSERT INTO visit_history(visit_id,user_id,action,description) VALUES($1,$2,'created','Criado')",[withHistory,manager]);
    await pool.query("INSERT INTO visit_comments(visit_id,user_id,content) VALUES($1,$2,'Evidência')",[withComments,manager]);
    await pool.query("UPDATE visits SET attachments=$1::jsonb WHERE id=$2",[JSON.stringify([{name:'comprovante'}]),withFiles]);
    const platform=(id:string,auth=managerToken)=>request(app).delete(`/api/v1/platform/visits/${id}`).set('Authorization',`Bearer ${auth}`);
    const generic=(id:string,auth=managerToken)=>request(app).delete(`/api/v1/visits/${id}`).set('Authorization',`Bearer ${auth}`);
    for (const id of [withHistory,withComments,withFiles]) {
      const a=await platform(id);expect(a.status).toBe(409);expect(a.body.code).toBe('VISIT_HISTORY_PRESERVED');
      expect((await generic(id)).status).toBe(409);
      expect((await pool.query('SELECT id FROM visits WHERE id=$1',[id])).rowCount).toBe(1);
    }
    expect((await platform(clean,consultantToken)).status).toBe(403);
    await pool.query(`CREATE FUNCTION fixture_visit_delete_audit_failure() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW.action='visit.delete' THEN RAISE EXCEPTION 'audit failure'; END IF; RETURN NEW; END $$`);
    await pool.query('CREATE TRIGGER fixture_visit_delete_audit_failure BEFORE INSERT ON audit_logs FOR EACH ROW EXECUTE FUNCTION fixture_visit_delete_audit_failure()');
    try {
      expect((await platform(rollback)).status).toBe(500);
      expect((await pool.query('SELECT id FROM visits WHERE id=$1',[rollback])).rowCount).toBe(1);
      expect((await pool.query("SELECT id FROM audit_logs WHERE resource='visits' AND resource_id=$1 AND action='visit.delete'",[rollback])).rowCount).toBe(0);
    } finally {await pool.query('DROP TRIGGER fixture_visit_delete_audit_failure ON audit_logs');await pool.query('DROP FUNCTION fixture_visit_delete_audit_failure()');}
    expect((await platform(clean)).status).toBe(200);expect((await generic(genericClean)).status).toBe(200);
    for (const id of [clean,genericClean]) {
      expect((await pool.query('SELECT id FROM visits WHERE id=$1',[id])).rowCount).toBe(0);
      const audit=await pool.query("SELECT user_id,details FROM audit_logs WHERE resource='visits' AND resource_id=$1 AND action='visit.delete'",[id]);
      expect(audit.rowCount).toBe(1);expect(audit.rows[0]).toMatchObject({user_id:manager,details:{status:'scheduled'}});
    }
    expect((await platform(clean)).status).toBe(404);
  });

  it('changes platform visit status with atomic audit, identity recheck and retry-safe no-op', async () => {
    const visit=randomUUID();
    await pool.query("INSERT INTO visits(id,organization_id,company_id,project_id,title,client_name,address,scheduled_date,created_by,assigned_to,status) VALUES($1,$2,$3,$4,'Visita auditada','Cliente','Rua',NOW(),$5,$6,'scheduled')",[visit,org,company,project,manager,consultant]);
    const route=`/api/v1/platform/visits/${visit}`;
    const change=(auth:string,data:any)=>request(app).patch(route).set('Authorization',`Bearer ${auth}`).send(data);
    expect((await change(consultantToken,{status:'confirmed'})).status).toBe(403);
    expect((await change(managerToken,{status:'errado'})).status).toBe(400);
    expect((await change(managerToken,{status:'confirmed',title:'Alteração não suportada'})).status).toBe(400);
    const both=await Promise.all([change(managerToken,{status:'confirmed'}),change(managerToken,{status:'confirmed'})]);
    expect(both.map(x=>x.status)).toEqual([200,200]);
    expect(both[0].body).toMatchObject({id:visit,status:'confirmed',assignedTo:consultant,projectId:project});
    let records=await pool.query("SELECT action,details FROM audit_logs WHERE resource='visits' AND resource_id=$1",[visit]);
    expect(records.rows).toHaveLength(1);expect(records.rows[0]).toMatchObject({action:'visit.status_changed',details:{from:'scheduled',to:'confirmed'}});
    await pool.query(`CREATE FUNCTION fixture_visit_status_audit_failure() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW.action='visit.status_changed' THEN RAISE EXCEPTION 'audit failure'; END IF; RETURN NEW; END $$`);
    await pool.query('CREATE TRIGGER fixture_visit_status_audit_failure BEFORE INSERT ON audit_logs FOR EACH ROW EXECUTE FUNCTION fixture_visit_status_audit_failure()');
    try {
      expect((await change(managerToken,{status:'in_progress'})).status).toBe(500);
      expect((await pool.query('SELECT status FROM visits WHERE id=$1',[visit])).rows[0].status).toBe('confirmed');
      records=await pool.query("SELECT action FROM audit_logs WHERE resource='visits' AND resource_id=$1",[visit]);expect(records.rows).toHaveLength(1);
    } finally {await pool.query('DROP TRIGGER fixture_visit_status_audit_failure ON audit_logs');await pool.query('DROP FUNCTION fixture_visit_status_audit_failure()');}
    expect((await change(managerToken,{status:'in_progress'})).status).toBe(200);
    await pool.query("UPDATE organization_memberships SET role='consultor' WHERE organization_id=$1 AND user_id=$2",[org,manager]);
    try {expect((await change(managerToken,{status:'completed'})).status).toBe(403);}
    finally {await pool.query("UPDATE organization_memberships SET role='gestor' WHERE organization_id=$1 AND user_id=$2",[org,manager]);}
  });

  it('contains both legacy visit APIs and checks tenant references before generic writes', async () => {
    const foreignOrg=randomUUID(),foreignCompany=randomUUID(),foreignProject=randomUUID(),foreignVisit=randomUUID();
    await pool.query("INSERT INTO organizations(id,name,slug) VALUES($1,'Visitas externas',$1::uuid::text)",[foreignOrg]);
    await pool.query("INSERT INTO companies(id,organization_id,name,fantasy_name,cnpj,email,phone) VALUES($1,$2,'Externa','Externa',$1::uuid::text,'f@example.test','0')",[foreignCompany,foreignOrg]);
    await pool.query("INSERT INTO projects(id,organization_id,company_id,client_id,name,description,start_date,end_date) VALUES($1,$2,$3,$3,'Externo','',CURRENT_DATE,CURRENT_DATE)",[foreignProject,foreignOrg,foreignCompany]);
    await pool.query("INSERT INTO visits(id,organization_id,company_id,title,client_name,address,scheduled_date,created_by) VALUES($1,$2,$3,'Visita externa','Externo','Rua',NOW(),$4)",[foreignVisit,foreignOrg,foreignCompany,user]);
    const base='/api/v1/visits', platform='/api/v1/platform/visits';
    const headers=(token:string)=>({Authorization:`Bearer ${token}`});
    const payload={title:'Visita teste',clientName:'Cliente',address:'Rua teste',companyId:company,projectId:project,scheduledDate:'2026-11-17T09:00:00',assignedTo:consultant};
    for (const auth of [consultantToken,developerToken,clientToken]) {
      expect((await request(app).get(base).set(headers(auth))).status).toBe(403);
      expect((await request(app).post(base).set(headers(auth)).send(payload)).status).toBe(403);
      expect((await request(app).get(`${base}/${foreignVisit}/comments`).set(headers(auth))).status).toBe(403);
      expect((await request(app).get(`${platform}?organizationId=${org}`).set(headers(auth))).status).toBe(403);
      expect((await request(app).patch(`${platform}/${foreignVisit}`).set(headers(auth)).send({status:'completed'})).status).toBe(403);
    }
    expect((await request(app).get(`${platform}?organizationId=${foreignOrg}`).set(headers(managerToken))).status).toBe(403);
    expect((await request(app).patch(`${platform}/${foreignVisit}`).set(headers(managerToken)).send({status:'completed'})).status).toBe(403);
    expect((await request(app).delete(`${platform}/${foreignVisit}`).set(headers(managerToken))).status).toBe(403);
    expect((await request(app).post(platform).set(headers(managerToken)).send({organizationId:org})).status).toBe(503);
    expect((await request(app).post(base).set(headers(managerToken)).send({...payload,companyId:foreignCompany})).status).toBe(404);
    expect((await request(app).post(base).set(headers(managerToken)).send({...payload,projectId:foreignProject})).status).toBe(404);
    expect((await request(app).post(base).set(headers(managerToken)).send({...payload,assignedTo:outsider})).status).toBe(400);
    const local=await request(app).post(base).set(headers(managerToken)).send(payload); expect(local.status).toBe(201);
    expect((await request(app).put(`${base}/${local.body.data.id}`).set(headers(managerToken)).send({projectId:foreignProject})).status).toBe(409);
    expect((await request(app).patch(`${platform}/${local.body.data.id}`).set(headers(managerToken)).send({status:'confirmed'})).status).toBe(200);
    await pool.query("UPDATE organization_memberships SET role='consultor' WHERE organization_id=$1 AND user_id=$2",[org,manager]);
    try { expect((await request(app).get(base).set(headers(managerToken))).status).toBe(403); expect((await request(app).get(`${platform}?organizationId=${org}`).set(headers(managerToken))).status).toBe(403); }
    finally { await pool.query("UPDATE organization_memberships SET role='gestor' WHERE organization_id=$1 AND user_id=$2",[org,manager]); }
    expect((await pool.query('SELECT title FROM visits WHERE id=$1',[foreignVisit])).rows[0].title).toBe('Visita externa');
  });

  it('explains that a pending phase must enter progress before completion', async () => {
    const pending=randomUUID();
    await pool.query("INSERT INTO project_phases(id,organization_id,project_id,name,phase_order,status) VALUES($1,$2,$3,'Fase pendente',2,'pending')",[pending,org,project]);
    const response=await request(app).patch(`/api/v1/platform/project-phases/${pending}`).set('Authorization',`Bearer ${managerToken}`).send({status:'completed'});
    expect(response.status).toBe(409);expect(response.body.message).toMatch(/primeiro coloque-a em andamento/);
    expect((await pool.query('SELECT status FROM project_phases WHERE id=$1',[pending])).rows[0].status).toBe('pending');
  });

  it('contains legacy appointment and time-log access, unsafe writes and unverified insights', async () => {
    const appt=randomUUID(), log=randomUUID();
    await pool.query("INSERT INTO appointments(id,organization_id,project_id,consultant_id,type,appointment_date,appointment_time,duration_minutes,status) VALUES($1,$2,$3,$4,'treinamento','2027-02-01','10:00',60,'scheduled')",[appt,org,project,manager]);
    await pool.query("INSERT INTO time_logs(id,organization_id,project_id,consultant_id,activity_type,work_date,hours,description) VALUES($1,$2,$3,$4,'implantacao','2027-02-01',1.5,'fixture')",[log,org,project,manager]);
    const base='/api/v1/platform', auth=(v:string)=>({Authorization:`Bearer ${v}`});
    const agenda=await request(app).get(`${base}/appointments?organizationId=${org}`).set(auth(managerToken));
    expect(agenda.status).toBe(200);expect(agenda.body.find((x:any)=>x.id===appt)).toMatchObject({appointmentDate:'2027-02-01',conflictCount:null,conflicts:null});
    const hours=await request(app).get(`${base}/time-logs?organizationId=${org}`).set(auth(managerToken));
    expect(hours.status).toBe(200);expect(hours.body.find((x:any)=>x.id===log).approvalStatus).toBeNull();
    for(const path of ['/appointments','/time-logs','/time-logs/insights']) expect((await request(app).get(`${base}${path}?organizationId=${org}`).set(auth(consultantToken))).status).toBe(403);
    expect((await request(app).get(`${base}/time-logs/insights?organizationId=${org}`).set(auth(managerToken))).status).toBe(503);
    for(const [method,path] of [['post','/appointments'],['patch',`/appointments/${appt}`],['delete',`/appointments/${appt}`],['post','/time-logs'],['patch',`/time-logs/${log}/approval`]] as const) {
      const res=await request(app)[method](`${base}${path}`).set(auth(managerToken)).send({approvalStatus:'approved'});
      expect(res.status).toBe(503);expect(res.body.code).toBe('OPERATIONS_WRITE_UNAVAILABLE');
    }
    expect((await pool.query('SELECT status FROM appointments WHERE id=$1',[appt])).rows[0].status).toBe('scheduled');
    expect((await pool.query('SELECT hours FROM time_logs WHERE id=$1',[log])).rowCount).toBe(1);
    await pool.query("UPDATE organization_memberships SET role='consultor' WHERE organization_id=$1 AND user_id=$2",[org,manager]);
    try {expect((await request(app).get(`${base}/time-logs?organizationId=${org}`).set(auth(managerToken))).status).toBe(403);}
    finally {await pool.query("UPDATE organization_memberships SET role='gestor' WHERE organization_id=$1 AND user_id=$2",[org,manager]);}
  });

  it('audits comment edits and safe deletion atomically while preserving replies and attachments', async () => {
    const visit=randomUUID(), parent=randomUUID(), reply=randomUUID(), attachment=randomUUID(), editable=randomUUID(), rollback=randomUUID(), manager2=randomUUID();
    await pool.query("INSERT INTO users(id,organization_id,name,email,role) VALUES($1,$2,'Outro gestor',$3,'project_manager')",[manager2,org,`${manager2}@example.test`]);
    await pool.query("INSERT INTO organization_memberships(organization_id,user_id,role) VALUES($1,$2,'gestor')",[org,manager2]);
    const {getJwtSecret}=await import('../../lib/authConfig');const otherToken=jwt.sign({id:manager2,role:'project_manager',organizationId:org,permissions:[]},getJwtSecret(),{algorithm:'HS256'});
    await pool.query("INSERT INTO visits(id,organization_id,company_id,project_id,title,client_name,address,scheduled_date,created_by,status) VALUES($1,$2,$3,$4,'Comentários edição','Cliente','Rua',NOW(),$5,'scheduled')",[visit,org,company,project,manager]);
    await pool.query("INSERT INTO visit_comments(id,visit_id,user_id,content) VALUES($1,$6,$7,'Pai'),($2,$6,$7,'Resposta'),($3,$6,$7,'Anexo'),($4,$6,$7,'Original'),($5,$6,$7,'Rollback')",[parent,reply,attachment,editable,rollback,visit,manager]);
    await pool.query('UPDATE visit_comments SET parent_id=$1 WHERE id=$2',[parent,reply]);
    await pool.query('UPDATE visit_comments SET attachments=$1::jsonb WHERE id=$2',[JSON.stringify([{name:'anexo'}]),attachment]);
    const path=(id:string)=>`/api/v1/visits/${visit}/comments/${id}`;
    const update=(id:string,token:string,content:string)=>request(app).put(path(id)).set('Authorization',`Bearer ${token}`).send({content});
    const remove=(id:string,token=managerToken)=>request(app).delete(path(id)).set('Authorization',`Bearer ${token}`);
    expect((await update(editable,consultantToken,'Negado')).status).toBe(403);
    expect((await update(editable,otherToken,'Outro autor')).status).toBe(404);
    expect((await remove(editable,otherToken)).status).toBe(404);
    const parentResult=await remove(parent);expect(parentResult.status).toBe(409);expect(parentResult.body.code).toBe('VISIT_COMMENT_EVIDENCE_PRESERVED');
    expect((await remove(attachment)).status).toBe(409);
    expect((await pool.query('SELECT id FROM visit_comments WHERE id=$1',[reply])).rowCount).toBe(1);
    const edited=await update(editable,managerToken,'Editado');expect(edited.status).toBe(200);expect(edited.body.data.content).toBe('Editado');expect(edited.body.data.isEdited).toBe(true);
    const audit=await pool.query("SELECT details FROM audit_logs WHERE resource='visit' AND resource_id=$1 AND action='visit.comment_update'",[visit]);
    expect(audit.rowCount).toBe(1);expect(audit.rows[0].details).toMatchObject({commentId:editable});expect(JSON.stringify(audit.rows)).not.toContain('Editado');
    await pool.query(`CREATE FUNCTION fixture_visit_comment_mutation_audit_failure() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW.action IN ('visit.comment_update','visit.comment_delete') THEN RAISE EXCEPTION 'audit failure'; END IF; RETURN NEW; END $$`);
    await pool.query('CREATE TRIGGER fixture_visit_comment_mutation_audit_failure BEFORE INSERT ON audit_logs FOR EACH ROW EXECUTE FUNCTION fixture_visit_comment_mutation_audit_failure()');
    try {
      expect((await update(rollback,managerToken,'Falha auditoria')).status).toBe(500);expect((await remove(rollback)).status).toBe(500);
      expect((await pool.query('SELECT content FROM visit_comments WHERE id=$1',[rollback])).rows[0].content).toBe('Rollback');
    } finally {await pool.query('DROP TRIGGER fixture_visit_comment_mutation_audit_failure ON audit_logs');await pool.query('DROP FUNCTION fixture_visit_comment_mutation_audit_failure()');}
    await pool.query(`CREATE FUNCTION fixture_visit_comment_mutation_history_failure() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW.action IN ('comment_updated','comment_deleted') THEN RAISE EXCEPTION 'history failure'; END IF; RETURN NEW; END $$`);
    await pool.query('CREATE TRIGGER fixture_visit_comment_mutation_history_failure BEFORE INSERT ON visit_history FOR EACH ROW EXECUTE FUNCTION fixture_visit_comment_mutation_history_failure()');
    try {
      expect((await update(rollback,managerToken,'Falha histórico')).status).toBe(500);expect((await remove(rollback)).status).toBe(500);
      expect((await pool.query('SELECT content FROM visit_comments WHERE id=$1',[rollback])).rows[0].content).toBe('Rollback');
      expect((await pool.query("SELECT id FROM audit_logs WHERE resource='visit' AND resource_id=$1 AND action='visit.comment_delete'",[visit])).rowCount).toBe(0);
    } finally {await pool.query('DROP TRIGGER fixture_visit_comment_mutation_history_failure ON visit_history');await pool.query('DROP FUNCTION fixture_visit_comment_mutation_history_failure()');}
    expect((await remove(editable)).status).toBe(200);expect((await pool.query('SELECT id FROM visit_comments WHERE id=$1',[editable])).rowCount).toBe(0);
    expect((await pool.query("SELECT id FROM visit_history WHERE visit_id=$1 AND action='comment_deleted'",[visit])).rowCount).toBe(1);
    const {VisitService}=await import('../../services/VisitService');
    await pool.query("UPDATE organization_memberships SET role='consultor' WHERE organization_id=$1 AND user_id=$2",[org,manager]);
    try {await expect(new VisitService().deleteComment(visit,rollback,org,manager)).rejects.toMatchObject({status:403,code:'VISIT_FORBIDDEN'});}
    finally {await pool.query("UPDATE organization_memberships SET role='gestor' WHERE organization_id=$1 AND user_id=$2",[org,manager]);}
  });

  it('rejects unverified comment attachments without writing while preserving legacy data', async () => {
    const visit=randomUUID(), legacy=randomUUID();
    await pool.query("INSERT INTO visits(id,organization_id,company_id,project_id,title,client_name,address,scheduled_date,created_by,status) VALUES($1,$2,$3,$4,'Anexos','Cliente','Rua',NOW(),$5,'scheduled')",[visit,org,company,project,manager]);
    const attachments=[{id:randomUUID(),name:'externo',url:'https://example.invalid/documento'}];
    await pool.query("INSERT INTO visit_comments(id,visit_id,user_id,content,attachments) VALUES($1,$2,$3,'Legado',$4::jsonb)",[legacy,visit,manager,JSON.stringify(attachments)]);
    const add=(payload:any)=>request(app).post(`/api/v1/visits/${visit}/comments`).set('Authorization',`Bearer ${managerToken}`).send(payload);
    const blocked=await add({content:'Não gravar',attachments});
    expect(blocked.status).toBe(503);expect(blocked.body.code).toBe('VISIT_COMMENT_ATTACHMENTS_UNAVAILABLE');
    expect((await pool.query("SELECT id FROM visit_comments WHERE visit_id=$1 AND content='Não gravar'",[visit])).rowCount).toBe(0);
    expect((await pool.query("SELECT id FROM audit_logs WHERE resource='visit' AND resource_id=$1 AND action='visit.comment_create'",[visit])).rowCount).toBe(0);
    expect((await pool.query("SELECT id FROM visit_history WHERE visit_id=$1 AND action='comment_added'",[visit])).rowCount).toBe(0);
    expect((await add({content:'Sem anexos',attachments:[]})).status).toBe(201);
    const listed=await request(app).get(`/api/v1/visits/${visit}/comments`).set('Authorization',`Bearer ${managerToken}`);
    expect(listed.status).toBe(200);expect(listed.body.data.find((x:any)=>x.id===legacy).attachments).toEqual(attachments);
    const {VisitService}=await import('../../services/VisitService');
    await expect(new VisitService().createComment(visit,{content:'Interno',attachments} as any,org,manager)).rejects.toMatchObject({status:503,code:'VISIT_COMMENT_ATTACHMENTS_UNAVAILABLE'});
    expect((await pool.query('SELECT attachments FROM visit_comments WHERE id=$1',[legacy])).rows[0].attachments).toEqual(attachments);
  });

  it('creates visit comments, history and audit atomically with current membership and tenant mentions', async () => {
    const visit=randomUUID(),otherVisit=randomUUID(),foreignOrg=randomUUID(),foreignUser=randomUUID();
    for (const id of [visit,otherVisit]) await pool.query("INSERT INTO visits(id,organization_id,company_id,project_id,title,client_name,address,scheduled_date,created_by,status) VALUES($1,$2,$3,$4,'Comentários','Cliente','Rua',NOW(),$5,'scheduled')",[id,org,company,project,manager]);
    await pool.query("INSERT INTO organizations(id,name,slug) VALUES($1,'Menção externa',$1::uuid::text)",[foreignOrg]);
    await pool.query("INSERT INTO users(id,organization_id,name,email,role) VALUES($1,$2,'Externo',$3,'consultant')",[foreignUser,foreignOrg,`${foreignUser}@example.test`]);
    await pool.query("INSERT INTO organization_memberships(organization_id,user_id,role) VALUES($1,$2,'consultor')",[foreignOrg,foreignUser]);
    const add=(token:string,id:string,data:any)=>request(app).post(`/api/v1/visits/${id}/comments`).set('Authorization',`Bearer ${token}`).send(data);
    expect((await add(consultantToken,visit,{content:'Negado'})).status).toBe(403);
    const invalid=await add(managerToken,visit,{content:'Externo',mentions:[foreignUser]});expect(invalid.status).toBe(400);expect(invalid.body.code).toBe('VISIT_COMMENT_MENTION_INVALID');
    const base=await add(managerToken,visit,{content:'Comentário da gestão',mentions:[consultant]});expect(base.status).toBe(201);const parent=base.body.data.id;
    const reply=await add(managerToken,visit,{content:'Resposta',parentId:parent});expect(reply.status).toBe(201);expect(reply.body.data.parentId).toBe(parent);
    expect((await add(managerToken,otherVisit,{content:'Pai incorreto',parentId:parent})).status).toBe(404);
    const audit=await pool.query("SELECT details FROM audit_logs WHERE organization_id=$1 AND resource='visit' AND resource_id=$2 AND action='visit.comment_create' ORDER BY timestamp",[org,visit]);
    expect(audit.rowCount).toBe(2);expect(audit.rows[0].details).toMatchObject({commentId:parent,parentId:null});expect(JSON.stringify(audit.rows)).not.toContain('Comentário da gestão');
    expect((await pool.query("SELECT id FROM visit_history WHERE visit_id=$1 AND action='comment_added'",[visit])).rowCount).toBe(2);
    await pool.query(`CREATE FUNCTION fixture_visit_comment_audit_failure() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW.action='visit.comment_create' THEN RAISE EXCEPTION 'audit failure'; END IF; RETURN NEW; END $$`);
    await pool.query('CREATE TRIGGER fixture_visit_comment_audit_failure BEFORE INSERT ON audit_logs FOR EACH ROW EXECUTE FUNCTION fixture_visit_comment_audit_failure()');
    try {expect((await add(managerToken,visit,{content:'Falha auditoria comentário'})).status).toBe(500);expect((await pool.query("SELECT id FROM visit_comments WHERE visit_id=$1 AND content='Falha auditoria comentário'",[visit])).rowCount).toBe(0);}
    finally {await pool.query('DROP TRIGGER fixture_visit_comment_audit_failure ON audit_logs');await pool.query('DROP FUNCTION fixture_visit_comment_audit_failure()');}
    await pool.query(`CREATE FUNCTION fixture_visit_comment_history_failure() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW.action='comment_added' THEN RAISE EXCEPTION 'history failure'; END IF; RETURN NEW; END $$`);
    await pool.query('CREATE TRIGGER fixture_visit_comment_history_failure BEFORE INSERT ON visit_history FOR EACH ROW EXECUTE FUNCTION fixture_visit_comment_history_failure()');
    try {
      expect((await add(managerToken,visit,{content:'Falha histórico comentário'})).status).toBe(500);
      expect((await pool.query("SELECT id FROM visit_comments WHERE visit_id=$1 AND content='Falha histórico comentário'",[visit])).rowCount).toBe(0);
      expect((await pool.query("SELECT id FROM audit_logs WHERE organization_id=$1 AND resource='visit' AND resource_id=$2 AND action='visit.comment_create'",[org,visit])).rowCount).toBe(2);
    } finally {await pool.query('DROP TRIGGER fixture_visit_comment_history_failure ON visit_history');await pool.query('DROP FUNCTION fixture_visit_comment_history_failure()');}
    const {VisitService}=await import('../../services/VisitService');
    await pool.query("UPDATE organization_memberships SET role='consultor' WHERE organization_id=$1 AND user_id=$2",[org,manager]);
    try {await expect(new VisitService().createComment(visit,{content:'Vínculo rebaixado'},org,manager)).rejects.toMatchObject({status:403,code:'VISIT_FORBIDDEN'});}
    finally {await pool.query("UPDATE organization_memberships SET role='gestor' WHERE organization_id=$1 AND user_id=$2",[org,manager]);}
  });

  it('updates generic visits with atomic audit and history and locks current permissions', async () => {
    const id=randomUUID();
    await pool.query("INSERT INTO visits(id,organization_id,company_id,project_id,title,client_name,address,scheduled_date,created_by,assigned_to,status) VALUES($1,$2,$3,$4,'Antes edição','Cliente','Rua',NOW(),$5,$6,'scheduled')",[id,org,company,project,manager,consultant]);
    const change=(auth:string,payload:any)=>request(app).put(`/api/v1/visits/${id}`).set('Authorization',`Bearer ${auth}`).send(payload);
    expect((await change(consultantToken,{title:'Negado'})).status).toBe(403);
    expect((await change(managerToken,{assignedTo:outsider})).status).toBe(400);
    const changed=await change(managerToken,{title:'Depois edição',assignedTo:consultant});expect(changed.status).toBe(200);expect(changed.body.data.title).toBe('Depois edição');
    const events=await pool.query("SELECT id FROM audit_logs WHERE action='visit.update' AND resource='visit' AND resource_id=$1",[id]);expect(events.rowCount).toBe(1);
    const history=await pool.query("SELECT old_value,new_value FROM visit_history WHERE action='updated' AND visit_id=$1",[id]);expect(history.rowCount).toBe(1);
    expect(JSON.parse(history.rows[0].old_value).title).toBe('Antes edição');expect(JSON.parse(history.rows[0].new_value).title).toBe('Depois edição');
    await pool.query(`CREATE FUNCTION fixture_visit_update_audit_failure() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW.action='visit.update' THEN RAISE EXCEPTION 'audit failure'; END IF; RETURN NEW; END $$`);
    await pool.query('CREATE TRIGGER fixture_visit_update_audit_failure BEFORE INSERT ON audit_logs FOR EACH ROW EXECUTE FUNCTION fixture_visit_update_audit_failure()');
    try { expect((await change(managerToken,{title:'Falha auditoria edição'})).status).toBe(500);expect((await pool.query('SELECT title FROM visits WHERE id=$1',[id])).rows[0].title).toBe('Depois edição'); }
    finally { await pool.query('DROP TRIGGER fixture_visit_update_audit_failure ON audit_logs');await pool.query('DROP FUNCTION fixture_visit_update_audit_failure()'); }
    await pool.query(`CREATE FUNCTION fixture_visit_update_history_failure() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW.action='updated' THEN RAISE EXCEPTION 'history failure'; END IF; RETURN NEW; END $$`);
    await pool.query('CREATE TRIGGER fixture_visit_update_history_failure BEFORE INSERT ON visit_history FOR EACH ROW EXECUTE FUNCTION fixture_visit_update_history_failure()');
    try {
      expect((await change(managerToken,{title:'Falha histórico edição'})).status).toBe(500);
      expect((await pool.query('SELECT title FROM visits WHERE id=$1',[id])).rows[0].title).toBe('Depois edição');
      expect((await pool.query("SELECT id FROM audit_logs WHERE action='visit.update' AND resource_id=$1",[id])).rowCount).toBe(1);
    } finally {await pool.query('DROP TRIGGER fixture_visit_update_history_failure ON visit_history');await pool.query('DROP FUNCTION fixture_visit_update_history_failure()');}
    const {VisitService}=await import('../../services/VisitService');
    await pool.query("UPDATE organization_memberships SET role='consultor' WHERE organization_id=$1 AND user_id=$2",[org,manager]);
    try {await expect(new VisitService().update(id,{title:'Sem gestão'},org,manager)).rejects.toMatchObject({status:403,code:'VISIT_FORBIDDEN'});}
    finally {await pool.query("UPDATE organization_memberships SET role='gestor' WHERE organization_id=$1 AND user_id=$2",[org,manager]);}
    await pool.query('DELETE FROM project_memberships WHERE organization_id=$1 AND project_id=$2 AND user_id=$3',[org,project,consultant]);
    try {await expect(new VisitService().update(id,{assignedTo:consultant},org,manager)).rejects.toMatchObject({status:400,code:'VISIT_ASSIGNEE_INVALID'});}
    finally {await pool.query('INSERT INTO project_memberships(organization_id,project_id,user_id) VALUES($1,$2,$3)',[org,project,consultant]);}
  });

  it('creates visits, history and audit atomically and rechecks identity and assignment', async () => {
    const url='/api/v1/visits';
    const make=(title:string)=>request(app).post(url).set('Authorization',`Bearer ${managerToken}`).send({title,companyId:company,projectId:project,clientName:'Cliente',address:'Rua',scheduledDate:'2026-11-17T09:00:00',assignedTo:consultant});
    const created=await make('Criação transacional');expect(created.status).toBe(201);const id=created.body.data.id;
    expect((await pool.query("SELECT id FROM audit_logs WHERE resource='visit' AND action='visit.create' AND resource_id=$1",[id])).rowCount).toBe(1);
    expect((await pool.query("SELECT id FROM visit_history WHERE visit_id=$1 AND action='created'",[id])).rowCount).toBe(1);
    await pool.query(`CREATE FUNCTION fixture_visit_create_audit_failure() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW.action='visit.create' THEN RAISE EXCEPTION 'audit failure'; END IF; RETURN NEW; END $$`);
    await pool.query('CREATE TRIGGER fixture_visit_create_audit_failure BEFORE INSERT ON audit_logs FOR EACH ROW EXECUTE FUNCTION fixture_visit_create_audit_failure()');
    try { expect((await make('Rollback de auditoria visita')).status).toBe(500); expect((await pool.query("SELECT id FROM visits WHERE organization_id=$1 AND title='Rollback de auditoria visita'",[org])).rowCount).toBe(0); }
    finally { await pool.query('DROP TRIGGER fixture_visit_create_audit_failure ON audit_logs');await pool.query('DROP FUNCTION fixture_visit_create_audit_failure()'); }
    await pool.query(`CREATE FUNCTION fixture_visit_create_history_failure() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW.action='created' THEN RAISE EXCEPTION 'history failure'; END IF; RETURN NEW; END $$`);
    await pool.query('CREATE TRIGGER fixture_visit_create_history_failure BEFORE INSERT ON visit_history FOR EACH ROW EXECUTE FUNCTION fixture_visit_create_history_failure()');
    try {
      expect((await make('Rollback de histórico visita')).status).toBe(500);
      expect((await pool.query("SELECT id FROM visits WHERE organization_id=$1 AND title='Rollback de histórico visita'",[org])).rowCount).toBe(0);
      expect((await pool.query("SELECT id FROM audit_logs WHERE action='visit.create' AND details->>'title'='Rollback de histórico visita' AND organization_id=$1",[org])).rowCount).toBe(0);
    } finally {await pool.query('DROP TRIGGER fixture_visit_create_history_failure ON visit_history');await pool.query('DROP FUNCTION fixture_visit_create_history_failure()');}
    const {VisitService}=await import('../../services/VisitService');
    await pool.query("UPDATE organization_memberships SET role='consultor' WHERE organization_id=$1 AND user_id=$2",[org,manager]);
    try {await expect(new VisitService().create({title:'Revogado',companyId:company,projectId:project,scheduledDate:'2026-11-17T09:00:00'},org,manager)).rejects.toMatchObject({status:403,code:'VISIT_FORBIDDEN'});}
    finally {await pool.query("UPDATE organization_memberships SET role='gestor' WHERE organization_id=$1 AND user_id=$2",[org,manager]);}
    const lockingClient=await pool.connect();
    try {
      await lockingClient.query('BEGIN');
      await lockingClient.query("UPDATE organization_memberships SET role='consultor' WHERE organization_id=$1 AND user_id=$2",[org,manager]);
      const attempt=new VisitService().create({title:'Revogação concorrente',companyId:company,projectId:project,scheduledDate:'2026-11-17T09:00:00'},org,manager)
        .then(()=>({status:200})).catch((err:any)=>({status:err.status,code:err.code}));
      await new Promise(resolve=>setTimeout(resolve,100));
      await lockingClient.query('COMMIT');
      expect(await attempt).toMatchObject({status:403,code:'VISIT_FORBIDDEN'});
      expect((await pool.query("SELECT id FROM visits WHERE organization_id=$1 AND title='Revogação concorrente'",[org])).rowCount).toBe(0);
    } finally {
      await lockingClient.query('ROLLBACK').catch(()=>{});lockingClient.release();
      await pool.query("UPDATE organization_memberships SET role='gestor' WHERE organization_id=$1 AND user_id=$2",[org,manager]);
    }
    await pool.query('DELETE FROM project_memberships WHERE organization_id=$1 AND project_id=$2 AND user_id=$3',[org,project,consultant]);
    try {await expect(new VisitService().create({title:'Sem atribuição',companyId:company,projectId:project,scheduledDate:'2026-11-17T09:00:00',assignedTo:consultant},org,manager)).rejects.toMatchObject({status:400,code:'VISIT_ASSIGNEE_INVALID'});}
    finally {await pool.query('INSERT INTO project_memberships(organization_id,project_id,user_id) VALUES($1,$2,$3)',[org,project,consultant]);}
  });

  it('creates a scheduled visit using the authenticated creator and assigned user id', async () => {
    const res=await request(app).post('/api/v1/visits').set('Authorization',`Bearer ${managerToken}`).send({
      title:'Visita treinamento',companyId:company,projectId:project,clientName:'Fixture',address:'Rua teste',scheduledDate:'2026-11-17T09:00:00',duration:60,assignedTo:consultant,createdBy:outsider
    });
    expect(res.status).toBe(201); expect(res.body.data.id).toBeTruthy();
    const stored=await pool.query('SELECT created_by,assigned_to,project_id FROM visits WHERE id=$1',[res.body.data.id]);
    expect(stored.rows[0]).toMatchObject({created_by:manager,assigned_to:consultant,project_id:project});
  });

  it('validates training responsible and rolls back writes if auditing fails', async () => {
    const base='/api/v1/training-modules', auth=`Bearer ${managerToken}`, other=randomUUID();
    await pool.query("INSERT INTO organization_memberships(organization_id,user_id,role) VALUES($1,$2,'consultor') ON CONFLICT DO NOTHING",[org,outsider]);
    await pool.query("INSERT INTO projects(id,organization_id,company_id,client_id,name,description,start_date,end_date) VALUES($1,$2,$3,$3,'Segundo','',CURRENT_DATE,CURRENT_DATE)",[other,org,company]);
    const payload={title:'Treino auditado',companyId:company,projectId:project,responsibleUserId:outsider};
    const invalid=await request(app).post(base).set('Authorization',auth).send(payload);
    expect(invalid.status).toBe(409); expect(invalid.body.code).toBe('TRAINING_RESPONSIBLE_CONFLICT');
    expect(Number((await pool.query("SELECT COUNT(*) FROM training_modules WHERE title='Treino auditado' AND organization_id=$1",[org])).rows[0].count)).toBe(0);
    const created=await request(app).post(base).set('Authorization',auth).send({...payload,responsibleUserId:consultant});
    expect(created.status).toBe(201); const id=created.body.data.id;
    const moved=await request(app).put(`${base}/${id}`).set('Authorization',auth).send({projectId:other});
    expect(moved.status).toBe(409); expect((await pool.query('SELECT project_id FROM training_modules WHERE id=$1',[id])).rows[0].project_id).toBe(project);
    expect((await request(app).put(`${base}/${id}`).set('Authorization',auth).send({responsibleUserId:null,projectId:other})).status).toBe(200);
    expect((await request(app).put(`${base}/${id}`).set('Authorization',auth).send({responsibleUserId:outsider})).status).toBe(409);
    expect((await request(app).put(`${base}/${id}`).set('Authorization',auth).send({projectId:null,responsibleUserId:outsider})).status).toBe(200);
    let events=await pool.query("SELECT action,details FROM audit_logs WHERE resource='training_modules' AND resource_id=$1 ORDER BY timestamp,id",[id]);
    expect(events.rows.map((e:any)=>e.action)).toEqual(['create_training_module','update_training_module','update_training_module']);
    expect(JSON.stringify(events.rows)).not.toContain('Treino auditado');
    await pool.query(`CREATE FUNCTION fixture_training_audit_failure() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW.resource='training_modules' THEN RAISE EXCEPTION 'audit failure'; END IF; RETURN NEW; END $$`);
    await pool.query('CREATE TRIGGER fixture_training_audit_failure BEFORE INSERT ON audit_logs FOR EACH ROW EXECUTE FUNCTION fixture_training_audit_failure()');
    try {
      expect((await request(app).put(`${base}/${id}`).set('Authorization',auth).send({title:'Alteracao revertida'})).status).toBe(500);
      expect((await pool.query('SELECT title FROM training_modules WHERE id=$1',[id])).rows[0].title).toBe('Treino auditado');
      expect((await request(app).delete(`${base}/${id}`).set('Authorization',auth)).status).toBe(500);
      expect((await pool.query('SELECT id FROM training_modules WHERE id=$1',[id])).rowCount).toBe(1);
      expect((await request(app).post(base).set('Authorization',auth).send({title:'Criacao revertida',companyId:company})).status).toBe(500);
      expect((await pool.query("SELECT id FROM training_modules WHERE title='Criacao revertida' AND organization_id=$1",[org])).rowCount).toBe(0);
    } finally {await pool.query('DROP TRIGGER fixture_training_audit_failure ON audit_logs'); await pool.query('DROP FUNCTION fixture_training_audit_failure()');}
    expect((await request(app).delete(`${base}/${id}`).set('Authorization',auth)).status).toBe(200);
    events=await pool.query("SELECT action FROM audit_logs WHERE resource='training_modules' AND resource_id=$1 ORDER BY timestamp,id",[id]);
    expect(events.rows.map((e:any)=>e.action)).toEqual(['create_training_module','update_training_module','update_training_module','delete_training_module']);
    await pool.query('DELETE FROM organization_memberships WHERE organization_id=$1 AND user_id=$2',[org,outsider]);
  });

  it('enforces organization-consistent training references even for direct SQL', async () => {
    const otherOrg=randomUUID(), otherCompany=randomUUID(), otherProject=randomUUID(), otherModule=randomUUID(), ownModule=randomUUID();
    await pool.query("INSERT INTO organizations(id,name,slug) VALUES($1,'Other tenant',$2)",[otherOrg,otherOrg]);
    await pool.query("INSERT INTO companies(id,organization_id,name,fantasy_name,cnpj,email,phone) VALUES($1,$2,'Other','Other',$3,'other@example.test','0')",[otherCompany,otherOrg,otherCompany]);
    await pool.query("INSERT INTO projects(id,organization_id,company_id,client_id,name,description,start_date,end_date) VALUES($1,$2,$3,$3,'Other','',CURRENT_DATE,CURRENT_DATE)",[otherProject,otherOrg,otherCompany]);
    await pool.query("INSERT INTO training_modules(id,organization_id,company_id,title,module,description,type,content) VALUES($1,$2,$3,'own','M','','',''),($4,$5,$6,'other','M','','','')",[ownModule,org,company,otherModule,otherOrg,otherCompany]);
    await expect(pool.query("INSERT INTO training_modules(organization_id,company_id,title,module,description,type,content) VALUES($1,$2,'invalid','M','','','')",[org,otherCompany])).rejects.toMatchObject({code:'23503',constraint:'training_modules_company_tenant_fk'});
    await expect(pool.query('UPDATE training_modules SET project_id=$1 WHERE id=$2',[otherProject,ownModule])).rejects.toMatchObject({code:'23503',constraint:'training_modules_project_tenant_fk'});
    await expect(pool.query('INSERT INTO training_progress(user_id,module_id,organization_id) VALUES($1,$2,$3)',[consultant,otherModule,org])).rejects.toMatchObject({code:'23503',constraint:'training_progress_module_tenant_fk'});
    await expect(pool.query('INSERT INTO training_progress(user_id,module_id,organization_id,company_id) VALUES($1,$2,$3,$4)',[consultant,ownModule,org,otherCompany])).rejects.toMatchObject({code:'23503',constraint:'training_progress_company_tenant_fk'});
    expect((await pool.query('INSERT INTO training_progress(user_id,module_id,organization_id) VALUES($1,$2,$3) RETURNING id',[consultant,ownModule,org])).rowCount).toBe(1);
  });

  it('preserves training progress on direct and parent deletes and serializes concurrent inserts', async () => {
    const base='/api/v1/training-modules', id=randomUUID(), competitor=randomUUID();
    await pool.query(`INSERT INTO training_modules(id,organization_id,company_id,project_id,title,module,description,type,content) VALUES ($1,$2,$3,$4,'Protegido','M','','',''),($5,$2,$3,$4,'Sem progresso','M','','','')`,[id,org,company,project,competitor]);
    const a=await pool.connect(),b=await pool.connect();
    try {
      await a.query('BEGIN');
      await a.query("INSERT INTO training_progress(user_id,module_id,organization_id,status) VALUES($1,$2,$3,'in_progress')",[consultant,id,org]);
      await b.query('BEGIN'); await b.query("SET LOCAL lock_timeout='250ms'");
      await expect(b.query('DELETE FROM training_modules WHERE id=$1',[id])).rejects.toMatchObject({code:'55P03'});
      await b.query('ROLLBACK'); await a.query('COMMIT');
    } finally { await a.query('ROLLBACK').catch(()=>{});await b.query('ROLLBACK').catch(()=>{});a.release();b.release(); }
    const result=await request(app).delete(`${base}/${id}`).set('Authorization',`Bearer ${managerToken}`);
    expect(result.status).toBe(409); expect(result.body.code).toBe('TRAINING_PROGRESS_PRESERVED');
    expect((await pool.query('SELECT id FROM training_progress WHERE module_id=$1',[id])).rowCount).toBe(1);
    expect((await pool.query("SELECT id FROM audit_logs WHERE resource='training_modules' AND resource_id=$1 AND action='delete_training_module'",[id])).rowCount).toBe(0);
    await expect(pool.query('DELETE FROM projects WHERE id=$1',[project])).rejects.toMatchObject({code:'P0001',constraint:'training_progress_preserved'});
    expect((await pool.query('SELECT id FROM projects WHERE id=$1',[project])).rowCount).toBe(1);
    expect((await pool.query('SELECT id FROM training_modules WHERE id=$1',[competitor])).rowCount).toBe(1);
    expect((await request(app).delete(`${base}/${competitor}`).set('Authorization',`Bearer ${managerToken}`)).status).toBe(200);
  });

  it('scopes training modules by project while keeping standalone modules accessible', async () => {
    const base='/api/v1/training-modules', other=randomUUID(), linked=randomUUID(), hidden=randomUUID(), standalone=randomUUID();
    await pool.query("INSERT INTO projects(id,organization_id,company_id,client_id,name,description,start_date,end_date) VALUES($1,$2,$3,$3,'Outro','',CURRENT_DATE,CURRENT_DATE)",[other,org,company]);
    await pool.query(`INSERT INTO training_modules(id,organization_id,company_id,project_id,title,module,description,type,content) VALUES
      ($1,$2,$3,$4,'Permitido','M','','',''),($5,$2,$3,$6,'Oculto','M','','',''),($7,$2,$3,NULL,'Avulso','M','','','')`,[linked,org,company,project,hidden,other,standalone]);
    const auth=(t:string)=>`Bearer ${t}`;
    const list=await request(app).get(base).set('Authorization',auth(consultantToken));
    expect(list.status).toBe(200); expect(list.body.data.map((x:any)=>x.id)).toEqual(expect.arrayContaining([linked,standalone]));
    expect(list.body.data.map((x:any)=>x.id)).not.toContain(hidden);
    const filtered=await request(app).get(base).query({projectId:other}).set('Authorization',auth(consultantToken));
    expect(filtered.status).toBe(200); expect(filtered.body.data).toEqual([]); expect(filtered.body.meta.total).toBe(0);
    expect((await request(app).get(`${base}/${hidden}`).set('Authorization',auth(consultantToken))).status).toBe(404);
    expect((await request(app).put(`${base}/${hidden}`).set('Authorization',auth(consultantToken)).send({title:'Alterado'})).status).toBe(404);
    expect((await request(app).put(`${base}/${linked}`).set('Authorization',auth(consultantToken)).send({projectId:other})).status).toBe(404);
    expect((await request(app).delete(`${base}/${hidden}`).set('Authorization',auth(consultantToken))).status).toBe(403);
    expect((await request(app).get(`${base}/${hidden}`).set('Authorization',auth(managerToken))).status).toBe(200);
    expect((await request(app).get(`${base}/${linked}`).set('Authorization',auth(developerToken))).status).toBe(200);
    expect((await request(app).put(`${base}/${linked}`).set('Authorization',auth(developerToken)).send({title:'Alterado'})).status).toBe(403);
    expect((await request(app).get(base).set('Authorization',auth(clientToken))).status).toBe(403);
    expect((await request(app).post(base).set('Authorization',auth(consultantToken)).send({title:'Negado',companyId:company,projectId:other})).status).toBe(404);
    expect((await request(app).post(base).set('Authorization',auth(consultantToken)).send({title:'Criado',companyId:company,projectId:project})).status).toBe(201);
    expect((await request(app).post(base).set('Authorization',auth(consultantToken)).send({title:'Avulso criado',companyId:company})).status).toBe(201);
    expect((await request(app).post(base).set('Authorization',auth(consultantToken)).send({title:'Outro tenant',companyId:randomUUID()})).status).toBe(404);
    expect((await request(app).post(base).set('Authorization',auth(consultantToken)).send({title:'Responsavel invalido',companyId:company,responsibleUserId:randomUUID()})).status).toBe(404);
    expect((await request(app).put(`${base}/${standalone}`).set('Authorization',auth(consultantToken)).send({projectId:project})).status).toBe(200);
    expect((await request(app).put(`${base}/${standalone}`).set('Authorization',auth(consultantToken)).send({projectId:null})).status).toBe(200);
    expect((await request(app).delete(`${base}/${hidden}`).set('Authorization',auth(managerToken))).status).toBe(200);
    expect((await request(app).get(base).query({projectId:'invalid'}).set('Authorization',auth(managerToken))).status).toBe(400);
  });

  it('requires a real explicit date when creating training from the project', async () => {
    const endpoint=`/api/v1/platform/projects/${project}/trainings`;
    const send=(date:unknown)=>request(app).post(endpoint).set('Authorization',`Bearer ${managerToken}`).send({moduleName:'Sem data implícita',projectPhaseId:phase,...(date===undefined?{}:{trainingDate:date})});
    for (const value of [undefined, null, '', '2027-02-30', '2027-1-02', '2027-01-02T00:00:00Z']) {
      const response=await send(value);expect(response.status).toBe(400);
    }
    expect((await pool.query("SELECT id FROM trainings WHERE project_id=$1 AND module_name='Sem data implícita'",[project])).rowCount).toBe(0);
    const valid=await send('2027-02-01');expect(valid.status).toBe(201);
    const persisted=await pool.query("SELECT training_date::text AS training_date FROM trainings WHERE project_id=$1 AND module_name='Sem data implícita'",[project]);
    expect(persisted.rows).toEqual([{training_date:'2027-02-01'}]);
    expect((await pool.query('SELECT id FROM appointments WHERE project_id=$1',[project])).rowCount).toBe(0);
  });

  it('exposes a useful conflict through the API and creates project training', async () => {
    const base = '/api/v1/platform';
    const created = await request(app).post(`${base}/projects/${project}/trainings`).set('Authorization', `Bearer ${token}`)
      .send({ moduleName: 'Pela API', projectPhaseId: phase, trainingDate: '2026-11-17' });
    expect(created.status).toBe(201);
    const added = created.body.trainings.find((t: any) => t.moduleName === 'Pela API');
    expect(added).toBeTruthy();
    expect((await request(app).patch(`${base}/project-trainings/${added.id}`).set('Authorization', `Bearer ${token}`).send({ status: 'completed' })).status).toBe(200);
    expect((await request(app).patch(`${base}/project-phases/${phase}`).set('Authorization', `Bearer ${token}`).send({ status: 'completed' })).status).toBe(200);
    const blocked = await request(app).patch(`${base}/project-checklists/${checklist}`).set('Authorization', `Bearer ${token}`).send({ isCompleted: false });
    expect(blocked.status).toBe(409);
    expect(blocked.body.code).toBe('PHASE_INTEGRITY_CONFLICT');
    expect(blocked.body.message).toContain('Fase concluida');
  });

  it('reopens with justification, preserves prior approval and requires a new acceptance', async () => {
    const base = '/api/v1/platform';
    expect((await request(app).patch(`${base}/project-phases/${phase}`).set('Authorization', `Bearer ${token}`).send({ status: 'completed' })).status).toBe(200);
    expect((await request(app).patch(`${base}/portal/projects/${project}/phases/${phase}/approve`).set('Authorization', `Bearer ${clientToken}`)).status).toBe(200);
    const reopen = () => request(app).post(`${base}/project-phases/${phase}/reopen`).set('Authorization', `Bearer ${token}`).send({ reason: 'Ajustar configuracao do cliente' });
    const results = await Promise.all([reopen(), reopen()]);
    expect(results.map(r => r.status).sort()).toEqual([200, 409]);
    const state = await pool.query('SELECT status, progress_percentual, completed_at, client_approval_status, client_approved_by, client_approved_at FROM project_phases WHERE id=$1', [phase]);
    expect(state.rows[0]).toMatchObject({ status: 'in_progress', progress_percentual: 0, completed_at: null, client_approval_status: 'pending', client_approved_by: null, client_approved_at: null });
    const events = await pool.query("SELECT user_id, metadata FROM project_phase_history WHERE project_phase_id=$1 AND action='phase_reopened'", [phase]);
    expect(events.rowCount).toBe(1);
    expect(events.rows[0].user_id).toBe(user);
    expect(events.rows[0].metadata).toMatchObject({ reason: 'Ajustar configuracao do cliente', previousApprovalStatus: 'approved', previousApprovedBy: client });
    expect((await request(app).patch(`${base}/project-checklists/${checklist}`).set('Authorization', `Bearer ${token}`).send({ isCompleted: false })).status).toBe(200);
    expect((await request(app).patch(`${base}/project-phases/${phase}`).set('Authorization', `Bearer ${token}`).send({ status: 'completed' })).status).toBe(409);
    expect((await request(app).patch(`${base}/project-checklists/${checklist}`).set('Authorization', `Bearer ${token}`).send({ isCompleted: true })).status).toBe(200);
    expect((await request(app).patch(`${base}/project-phases/${phase}`).set('Authorization', `Bearer ${token}`).send({ status: 'completed' })).status).toBe(200);
    expect((await pool.query('SELECT client_approval_status FROM project_phases WHERE id=$1', [phase])).rows[0].client_approval_status).toBe('pending');
  });

  it('denies reopening without proper permissions or valid justification', async () => {
    const base = '/api/v1/platform';
    expect((await request(app).patch(`${base}/project-phases/${phase}`).set('Authorization', `Bearer ${token}`).send({ status: 'completed' })).status).toBe(200);
    const send = (auth: string, reason: string) => request(app).post(`${base}/project-phases/${phase}/reopen`).set('Authorization', `Bearer ${auth}`).send({ reason });
    expect((await send(consultantToken, 'Justificativa valida')).status).toBe(403);
    expect((await send(outsiderToken, 'Justificativa valida')).status).toBe(403);
    expect((await send(token, 'curta')).status).toBe(400);
    expect((await pool.query('SELECT status FROM project_phases WHERE id=$1', [phase])).rows[0].status).toBe('completed');
  });

  it('refuses reopening if a later phase has started or the project is finished', async () => {
    const base = '/api/v1/platform';
    expect((await request(app).patch(`${base}/project-phases/${phase}`).set('Authorization', `Bearer ${token}`).send({ status: 'completed' })).status).toBe(200);
    const later = randomUUID();
    await pool.query("INSERT INTO project_phases(id,organization_id,project_id,name,phase_order,status) VALUES($1,$2,$3,'Posterior',2,'in_progress')", [later,org,project]);
    const send = () => request(app).post(`${base}/project-phases/${phase}/reopen`).set('Authorization', `Bearer ${token}`).send({ reason: 'Motivo de teste valido' });
    expect((await send()).status).toBe(409);
    await pool.query("UPDATE project_phases SET status='pending' WHERE id=$1", [later]);
    await pool.query("UPDATE projects SET status='completed' WHERE id=$1", [project]);
    expect((await send()).status).toBe(409);
  });

  it('separates internal read, operational write and external portal permissions', async () => {
    const base = '/api/v1/platform';
    expect((await request(app).get(`${base}/projects/${project}/workspace`).set('Authorization', `Bearer ${developerToken}`)).status).toBe(200);
    expect((await request(app).patch(`${base}/project-checklists/${checklist}`).set('Authorization', `Bearer ${developerToken}`).send({ isCompleted: false })).status).toBe(403);
    expect((await request(app).get(`${base}/projects/${project}/workspace`).set('Authorization', `Bearer ${clientToken}`)).status).toBe(403);
    expect((await request(app).get(`${base}/documents`).set('Authorization', `Bearer ${clientToken}`)).status).toBe(403);
    expect((await request(app).patch(`${base}/project-checklists/${checklist}`).set('Authorization', `Bearer ${consultantToken}`).send({ isCompleted: false })).status).toBe(200);
  });

  it('validates and audits workspace task assignment and revocation', async () => {
    const base='/api/v1/platform';
    const candidates=await request(app).get(`${base}/projects/${project}/task-assignees`).set('Authorization',`Bearer ${consultantToken}`);
    expect(candidates.status).toBe(200); expect(candidates.body).toEqual(expect.arrayContaining([expect.objectContaining({id:consultant}),expect.objectContaining({id:developer}),expect.objectContaining({id:manager})]));
    expect(candidates.body.map((x:any)=>x.id)).not.toContain(outsider); expect(candidates.body.map((x:any)=>x.id)).not.toContain(client);
    const create=(assigneeId:any)=>request(app).post(`${base}/projects/${project}/tasks`).set('Authorization',`Bearer ${consultantToken}`).send({title:'Responsavel testado',phaseId:phase,assigneeId});
    expect((await create(outsider)).status).toBe(409); expect((await create(client)).status).toBe(409); expect((await create('not-a-uuid')).status).toBe(400);
    const created=await create(developer); expect(created.status).toBe(201);
    const added=created.body.tasks.find((x:any)=>x.title==='Responsavel testado'); expect(added).toMatchObject({assigneeId:developer,assigneeName:'Dev'});
    const patch=(assigneeId:any,auth=consultantToken)=>request(app).patch(`${base}/project-tasks/${added.id}`).set('Authorization',`Bearer ${auth}`).send({assigneeId});
    expect((await patch(outsider)).status).toBe(409); expect((await patch(consultant,developerToken)).status).toBe(403);
    const changed=await patch(consultant); expect(changed.status).toBe(200); expect(changed.body.tasks.find((x:any)=>x.id===added.id)).toMatchObject({assigneeId:consultant,assigneeName:'Consultor'});
    const cleared=await patch(null); expect(cleared.status).toBe(200); expect(cleared.body.tasks.find((x:any)=>x.id===added.id).assigneeId).toBeNull();
    const history=await pool.query("SELECT action,metadata FROM project_phase_history WHERE project_id=$1 AND metadata->>'taskId'=$2 ORDER BY created_at,id",[project,added.id]);
    expect(history.rows.map((x:any)=>x.action)).toEqual(['task_created','task_assignment_changed','task_assignment_changed']);
    expect(history.rows[1].metadata).toMatchObject({previousAssigneeId:developer,newAssigneeId:consultant});
    expect(history.rows[2].metadata).toMatchObject({previousAssigneeId:consultant,newAssigneeId:null});
    await pool.query(`CREATE FUNCTION fixture_task_history_failure() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW.action='task_assignment_changed' THEN RAISE EXCEPTION 'history failure'; END IF; RETURN NEW; END $$`);
    await pool.query('CREATE TRIGGER fixture_task_history_failure BEFORE INSERT ON project_phase_history FOR EACH ROW EXECUTE FUNCTION fixture_task_history_failure()');
    try { expect((await patch(developer)).status).toBe(500); expect((await pool.query('SELECT assignee_id FROM tasks WHERE id=$1',[added.id])).rows[0].assignee_id).toBeNull(); }
    finally {await pool.query('DROP TRIGGER fixture_task_history_failure ON project_phase_history'); await pool.query('DROP FUNCTION fixture_task_history_failure()');}
  });

  it('locks the responsible assignment until validation transaction commits', async () => {
    const {assertTaskAssignee}=await import('../../services/taskAssignee');
    const a=await pool.connect(), b=await pool.connect();
    try {
      await a.query('BEGIN'); await assertTaskAssignee(a,org,project,consultant);
      await b.query('BEGIN'); await b.query("SET LOCAL lock_timeout='200ms'");
      await expect(b.query('DELETE FROM project_memberships WHERE organization_id=$1 AND project_id=$2 AND user_id=$3',[org,project,consultant])).rejects.toMatchObject({code:'55P03'});
      await b.query('ROLLBACK'); await a.query('COMMIT');
      await b.query('DELETE FROM project_memberships WHERE organization_id=$1 AND project_id=$2 AND user_id=$3',[org,project,consultant]);
    } finally { await a.query('ROLLBACK').catch(()=>{}); await b.query('ROLLBACK').catch(()=>{}); a.release(); b.release(); }
  });

  it('scopes generic tasks, validates assignees, rolls back audit failures and rejects cross-tenant links', async () => {
    const base='/api/v1/tasks', other=randomUUID(), otherTask=randomUUID(), foreignOrg=randomUUID(), foreignCo=randomUUID(), foreignProject=randomUUID();
    await pool.query("INSERT INTO projects(id,organization_id,company_id,name,description,start_date,end_date) VALUES($1,$2,$3,'Outro projeto','',CURRENT_DATE,CURRENT_DATE)",[other,org,company]);
    await pool.query("INSERT INTO tasks(id,organization_id,project_id,title,description,due_date) VALUES($1,$2,$3,'Outra tarefa','',CURRENT_DATE)",[otherTask,org,other]);
    await pool.query("INSERT INTO organizations(id,name,slug) VALUES($1,'Outra',$2)",[foreignOrg,`task-foreign-${foreignOrg}`]);
    await pool.query("INSERT INTO companies(id,organization_id,name,fantasy_name,cnpj,email,phone) VALUES($1,$2,'Outra','Outra',$3,'test@example.test','0')",[foreignCo,foreignOrg,`task-${foreignCo}`]);
    await pool.query("INSERT INTO projects(id,organization_id,company_id,name,description,start_date,end_date) VALUES($1,$2,$3,'Estranho','',CURRENT_DATE,CURRENT_DATE)",[foreignProject,foreignOrg,foreignCo]);
    const get=(auth:string,url=base)=>request(app).get(url).set('Authorization',`Bearer ${auth}`);
    const list=await get(consultantToken); expect(list.status).toBe(200); expect(list.body.data.map((t:any)=>t.id)).toContain(task); expect(list.body.data.map((t:any)=>t.id)).not.toContain(otherTask);
    const scoped=await get(consultantToken,`${base}?projectId=${other}`); expect(scoped.status).toBe(200); expect(scoped.body.data).toEqual([]); expect(scoped.body.meta.total).toBe(0);
    expect((await get(consultantToken,`${base}/${otherTask}`)).status).toBe(404);
    expect((await get(managerToken,`${base}/${otherTask}`)).status).toBe(200);
    expect((await get(clientToken)).status).toBe(403);
    expect((await request(app).put(`${base}/${otherTask}`).set('Authorization',`Bearer ${consultantToken}`).send({title:'proibido'})).status).toBe(404);
    const body={title:'Tarefa real',description:'Teste',projectId:project,dueDate:'2026-12-31',assigneeId:consultant,reporterId:manager};
    const send=(auth:string,payload:any)=>request(app).post(base).set('Authorization',`Bearer ${auth}`).send(payload);
    expect((await send(consultantToken,{...body,projectId:other})).status).toBe(404);
    expect((await send(managerToken,{...body,projectId:foreignProject})).status).toBe(404);
    expect((await send(managerToken,{...body,assigneeId:outsider})).status).toBe(409);
    expect((await send(managerToken,{...body,projectId:other})).status).toBe(409);
    expect((await send(developerToken,body)).status).toBe(403);
    const created=await send(consultantToken,body); expect(created.status).toBe(201); const id=created.body.data.id;
    expect((await pool.query('SELECT assignee_id,reporter_id FROM tasks WHERE id=$1',[id])).rows[0]).toEqual({assignee_id:consultant,reporter_id:manager});
    expect((await request(app).put(`${base}/${id}`).set('Authorization',`Bearer ${consultantToken}`).send({projectId:other})).status).toBe(404);
    expect((await request(app).put(`${base}/${id}`).set('Authorization',`Bearer ${managerToken}`).send({projectId:other})).status).toBe(409);
    await expect(pool.query("INSERT INTO tasks(organization_id,project_id,title,description,due_date) VALUES($1,$2,'Invalida','',CURRENT_DATE)",[org,foreignProject])).rejects.toMatchObject({constraint:'tasks_project_tenant_fk'});
    await pool.query(`CREATE FUNCTION fixture_task_audit_failure() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW.action='create_task' THEN RAISE EXCEPTION 'audit failure'; END IF; RETURN NEW; END $$`);
    await pool.query('CREATE TRIGGER fixture_task_audit_failure BEFORE INSERT ON audit_logs FOR EACH ROW EXECUTE FUNCTION fixture_task_audit_failure()');
    try { expect((await send(consultantToken,{...body,title:'Nao persiste'})).status).toBe(500); expect((await pool.query("SELECT count(*)::int AS n FROM tasks WHERE title='Nao persiste' AND organization_id=$1",[org])).rows[0].n).toBe(0); }
    finally {await pool.query('DROP TRIGGER fixture_task_audit_failure ON audit_logs'); await pool.query('DROP FUNCTION fixture_task_audit_failure()');}
    await pool.query('DELETE FROM project_memberships WHERE organization_id=$1 AND project_id=$2 AND user_id=$3',[org,project,consultant]);
    expect((await get(consultantToken,`${base}/${id}`)).status).toBe(404);
    expect((await get(developerToken,`${base}/${id}`)).status).toBe(200);
    expect((await request(app).delete(`${base}/${id}`).set('Authorization',`Bearer ${managerToken}`)).status).toBe(200);
  });

  it('filters document access by project assignment in center, governance, client 360, portal and downloads', async () => {
    const base='/api/v1/platform', other=randomUUID();
    await pool.query("INSERT INTO projects(id,organization_id,company_id,client_id,name,description,start_date,end_date) VALUES($1,$2,$3,$3,'Projeto reservado','',CURRENT_DATE,CURRENT_DATE)",[other,org,company]);
    const link=(name:string,projectId?:string)=>request(app).post(`${base}/documents`).set('Authorization',`Bearer ${managerToken}`).send({organizationId:org,projectId,clientId:clientAccount,title:name,fileUrl:'https://example.test/'+name,isClientVisible:true});
    const allowed=await link('permitido',project), denied=await link('reservado',other), general=await link('geral');
    expect([allowed.status,denied.status,general.status]).toEqual([201,201,201]);
    const upload=await request(app).post(`${base}/documents/upload`).set('Authorization',`Bearer ${managerToken}`).field('organizationId',org).field('projectId',other).attach('file',Buffer.from('segredo'),'segredo.txt');
    expect(upload.status).toBe(201); const fileId=upload.body.id;
    const get=(auth:string,url:string)=>request(app).get(url).set('Authorization',`Bearer ${auth}`);
    const list=await get(consultantToken,`${base}/documents?organizationId=${org}`); expect(list.status).toBe(200);
    expect(list.body.map((d:any)=>d.id)).toContain(allowed.body.id); expect(list.body.map((d:any)=>d.id)).not.toContain(denied.body.id); expect(list.body.map((d:any)=>d.id)).not.toContain(general.body.id); expect(list.body.map((d:any)=>d.id)).not.toContain(fileId);
    const governance=await get(consultantToken,`${base}/organizations/${org}/document-governance`); expect(governance.status).toBe(200);
    expect(governance.body.projects.map((p:any)=>p.projectId)).toContain(project); expect(governance.body.projects.map((p:any)=>p.projectId)).not.toContain(other);
    const c360=await get(consultantToken,`${base}/clients/${clientAccount}/360`); expect(c360.status).toBe(403);
    const manager360=await get(managerToken,`${base}/clients/${clientAccount}/360`); expect(manager360.status).toBe(200);
    expect(manager360.body.documents.map((d:any)=>d.id)).toEqual(expect.arrayContaining([allowed.body.id,denied.body.id,general.body.id]));
    expect((await get(consultantToken,`${base}/documents/${denied.body.id}/acceptance-history`)).status).toBe(403);
    expect((await get(consultantToken,`${base}/documents/${fileId}/download`)).status).toBe(403);
    expect((await get(consultantToken,`${base}/portal/projects/${other}`)).status).toBe(403);
    expect((await request(app).patch(`${base}/documents/${denied.body.id}`).set('Authorization',`Bearer ${consultantToken}`).send({title:'Nao autorizado'})).status).toBe(403);
    const createDenied=(projectId?:string)=>request(app).post(`${base}/documents`).set('Authorization',`Bearer ${consultantToken}`).send({organizationId:org,projectId,title:'Nao permitido',fileUrl:'https://example.test/new'});
    expect((await createDenied(other)).status).toBe(403); expect((await createDenied()).status).toBe(403);
    expect((await request(app).post(`${base}/documents/upload`).set('Authorization',`Bearer ${consultantToken}`).field('organizationId',org).field('projectId',other).attach('file',Buffer.from('x'),'x.txt')).status).toBe(403);
    const managerList=await get(managerToken,`${base}/documents?organizationId=${org}`); expect(managerList.body.map((d:any)=>d.id)).toEqual(expect.arrayContaining([allowed.body.id,denied.body.id,general.body.id,fileId]));
    expect((await get(clientToken,`${base}/portal/projects/${other}`)).status).toBe(200);
    await pool.query('INSERT INTO project_memberships(organization_id,project_id,user_id) VALUES($1,$2,$3)',[org,other,consultant]);
    expect((await get(consultantToken,`${base}/documents/${fileId}/download`)).status).toBe(200);
    await pool.query('DELETE FROM project_memberships WHERE organization_id=$1 AND project_id=$2 AND user_id=$3',[org,other,consultant]);
    expect((await get(consultantToken,`${base}/documents/${fileId}/download`)).status).toBe(403);
    await pool.query("UPDATE users SET role='consultant' WHERE id=$1",[user]);
    expect((await get(token,`${base}/documents?organizationId=${org}`)).status).toBe(403);
    await pool.query("UPDATE users SET role='admin_saas' WHERE id=$1",[user]);
  });

  it('enforces separate document permissions and masks portal metadata from internal roles without view', async () => {
    const base = '/api/v1/platform';
    const data={organizationId:org,projectId:project,projectPhaseId:phase,title:'Evidencia',category:'geral',fileUrl:'https://example.test/evidence',isClientVisible:true};
    const create=(auth:string)=>request(app).post(`${base}/documents`).set('Authorization',`Bearer ${auth}`).send(data);
    expect((await create(developerToken)).status).toBe(403);
    expect((await create(clientToken)).status).toBe(403);
    expect((await request(app).post(`${base}/documents/upload`).set('Authorization',`Bearer ${developerToken}`).attach('file',Buffer.from('x'),'x.txt')).status).toBe(403);
    const consultantUpload=await request(app).post(`${base}/documents/upload`).set('Authorization',`Bearer ${consultantToken}`).field('organizationId',org).field('projectId',project).attach('file',Buffer.from('x'),'x.txt');
    expect(consultantUpload.status).toBe(201);
    const created=await create(consultantToken); expect(created.status).toBe(201);
    const id=created.body.id;
    expect((await request(app).get(`${base}/documents?organizationId=${org}`).set('Authorization',`Bearer ${consultantToken}`)).status).toBe(200);
    expect((await request(app).get(`${base}/documents?organizationId=${org}`).set('Authorization',`Bearer ${outsiderToken}`)).status).toBe(403);
    expect((await request(app).patch(`${base}/documents/${id}`).set('Authorization',`Bearer ${consultantToken}`).send({title:'Editado'})).status).toBe(200);
    expect((await request(app).patch(`${base}/documents/${id}/approval`).set('Authorization',`Bearer ${consultantToken}`).send({approvalStatus:'approved'})).status).toBe(403);
    expect((await request(app).delete(`${base}/documents/${id}`).set('Authorization',`Bearer ${consultantToken}`)).status).toBe(403);
    expect((await request(app).patch(`${base}/documents/${id}/approval`).set('Authorization',`Bearer ${managerToken}`).send({})).status).toBe(400);
    expect((await request(app).patch(`${base}/documents/${id}/approval`).set('Authorization',`Bearer ${managerToken}`).send({approvalStatus:'approved'})).status).toBe(200);
    expect((await request(app).patch(`${base}/portal/documents/${id}/approve`).set('Authorization',`Bearer ${clientToken}`)).status).toBe(200);
    expect((await request(app).patch(`${base}/documents/${id}/approval`).set('Authorization',`Bearer ${managerToken}`).send({approvalStatus:'rejected'})).status).toBe(409);
    expect((await pool.query('SELECT approval_status,client_approval_status FROM documents WHERE id=$1',[id])).rows[0]).toMatchObject({approval_status:'approved',client_approval_status:'approved'});
    const developerPortal=await request(app).get(`${base}/portal/projects/${project}`).set('Authorization',`Bearer ${developerToken}`);
    expect(developerPortal.status).toBe(200); expect(developerPortal.body.documents).toEqual([]);
    const consultantPortal=await request(app).get(`${base}/portal/projects/${project}`).set('Authorization',`Bearer ${consultantToken}`);
    expect(consultantPortal.body.documents).toEqual(expect.arrayContaining([expect.objectContaining({id})]));
    const clientPortal=await request(app).get(`${base}/portal/projects/${project}`).set('Authorization',`Bearer ${clientToken}`);
    expect(clientPortal.body.documents).toEqual(expect.arrayContaining([expect.objectContaining({id})]));
    expect((await request(app).get(`${base}/organizations/${org}/document-governance`).set('Authorization',`Bearer ${clientToken}`)).status).toBe(403);
    expect((await request(app).delete(`${base}/documents/${id}`).set('Authorization',`Bearer ${managerToken}`)).status).toBe(409);
  });

  it('redacts all history details without document read permission across workspace responses', async () => {
    const base='/api/v1/platform', eventId=randomUUID(), secret='https://private.example.test/arquivo-secret-482';
    await pool.query(`INSERT INTO project_phase_history(id,organization_id,project_id,project_phase_id,user_id,action,description,metadata)
      VALUES($1,$2,$3,$4,$5,'unknown_future_event',$6,$7::jsonb)`,
      [eventId,org,project,phase,user,`Referencia: ${secret}`,JSON.stringify({nested:{documentUrl:secret},other:'arquivo-secret-482'})]);
    const get=(auth:string)=>request(app).get(`${base}/projects/${project}/workspace`).set('Authorization',`Bearer ${auth}`);
    const dev=await get(developerToken); expect(dev.status).toBe(200);
    const hidden=dev.body.history.find((entry:any)=>entry.id===eventId);
    expect(hidden).toMatchObject({id:eventId,action:'unknown_future_event',description:'Detalhes restritos.',metadata:null});
    expect(JSON.stringify(dev.body.history)).not.toContain('arquivo-secret-482');
    const consultantResult=await get(consultantToken);
    expect(consultantResult.body.history.find((entry:any)=>entry.id===eventId)).toMatchObject({description:`Referencia: ${secret}`,metadata:{nested:{documentUrl:secret}}});
    // No destructive sanitization: original data remains available to authorized roles.
    expect((await pool.query('SELECT description, metadata FROM project_phase_history WHERE id=$1',[eventId])).rows[0].metadata.nested.documentUrl).toBe(secret);
    // Permission is evaluated afresh after a role change, not based on the JWT role.
    await pool.query("UPDATE organization_memberships SET role='desenvolvimento' WHERE user_id=$1 AND organization_id=$2",[consultant,org]);
    try {
      const changed=await get(consultantToken);
      expect(changed.status).toBe(200); expect(JSON.stringify(changed.body.history)).not.toContain('arquivo-secret-482');
    } finally { await pool.query("UPDATE organization_memberships SET role='consultor' WHERE user_id=$1 AND organization_id=$2",[consultant,org]); }
    expect((await get(clientToken)).status).toBe(403);
    expect((await get(outsiderToken)).status).toBe(403);
  });

  it('audits acceptance and manager review, freezes changes and requires both approvals again', async () => {
    const base='/api/v1/platform';
    const created=await request(app).post(`${base}/documents`).set('Authorization',`Bearer ${consultantToken}`)
      .send({organizationId:org,projectId:project,projectPhaseId:phase,title:'Contrato teste',category:'contrato',fileUrl:'https://example.test/contrato',isClientVisible:true});
    expect(created.status).toBe(201); const id=created.body.id;
    const approveInternal=()=>request(app).patch(`${base}/documents/${id}/approval`).set('Authorization',`Bearer ${managerToken}`).send({approvalStatus:'approved'});
    const accept=()=>request(app).patch(`${base}/portal/documents/${id}/approve`).set('Authorization',`Bearer ${clientToken}`);
    const review=(auth:string,reason:string)=>request(app).post(`${base}/documents/${id}/request-review`).set('Authorization',`Bearer ${auth}`).send({reason});
    expect((await approveInternal()).status).toBe(200);
    const concurrent=await Promise.all([accept(),accept()]); expect(concurrent.map(r=>r.status).sort()).toEqual([200,409]);
    const state=await pool.query('SELECT client_approval_verified,client_approved_by FROM documents WHERE id=$1',[id]);
    expect(state.rows[0]).toMatchObject({client_approval_verified:true,client_approved_by:client});
    expect((await request(app).patch(`${base}/documents/${id}`).set('Authorization',`Bearer ${consultantToken}`).send({title:'Nao permitido'})).status).toBe(409);
    await expect(pool.query("UPDATE documents SET title='Tentativa direta' WHERE id=$1",[id])).rejects.toMatchObject({constraint:'document_client_accepted'});
    await expect(pool.query("UPDATE documents SET client_approval_status='pending',client_approval_verified=false,client_approved_by=NULL,client_approved_at=NULL,approval_status='pending',approved_by=NULL,approved_at=NULL WHERE id=$1",[id])).rejects.toMatchObject({constraint:'document_client_accepted'});
    expect((await review(consultantToken,'Necessario alterar documento')).status).toBe(403);
    expect((await review(managerToken,'curto')).status).toBe(400);
    expect((await request(app).get(`${base}/documents/${id}/acceptance-history`).set('Authorization',`Bearer ${clientToken}`)).status).toBe(403);
    const results=await Promise.all([review(managerToken,'Corrigir informacoes do contrato'),review(managerToken,'Corrigir informacoes do contrato')]);
    expect(results.map(r=>r.status).sort()).toEqual([200,409]);
    const history=await request(app).get(`${base}/documents/${id}/acceptance-history`).set('Authorization',`Bearer ${managerToken}`);
    expect(history.status).toBe(200); expect(history.body).toHaveLength(2);
    const reviewed=history.body.find((e:any)=>e.eventType==='review_requested');
    expect(reviewed).toMatchObject({reason:'Corrigir informacoes do contrato',actorId:manager,snapshot:{clientApprovedBy:client,clientApprovalVerified:true,title:'Contrato teste'}});
    const accepted=history.body.find((e:any)=>e.eventType==='client_accepted'); expect(accepted).toMatchObject({actorId:client,snapshot:{fileUrl:'https://example.test/contrato'}});
    await expect(pool.query('UPDATE document_acceptance_events SET reason=$2 WHERE id=$1',[reviewed.id,'alteracao'])).rejects.toMatchObject({constraint:'document_event_immutable'});
    expect((await request(app).delete(`${base}/documents/${id}`).set('Authorization',`Bearer ${managerToken}`)).status).toBe(409);
    expect((await accept()).status).toBe(409);
    expect((await request(app).patch(`${base}/documents/${id}`).set('Authorization',`Bearer ${consultantToken}`).send({title:'Contrato corrigido'})).status).toBe(200);
    expect((await approveInternal()).status).toBe(200);
    expect((await accept()).status).toBe(200);
    expect((await request(app).get(`${base}/documents/${id}/acceptance-history`).set('Authorization',`Bearer ${managerToken}`)).body).toHaveLength(3);
  });

  it('requires phase reopening before reviewing its accepted document', async () => {
    const base='/api/v1/platform';
    const doc=await request(app).post(`${base}/documents`).set('Authorization',`Bearer ${token}`).send({organizationId:org,projectId:project,projectPhaseId:phase,title:'Item',fileUrl:'https://example.test/item',isClientVisible:true});
    const id=doc.body.id;
    expect((await request(app).patch(`${base}/documents/${id}/approval`).set('Authorization',`Bearer ${token}`).send({approvalStatus:'approved'})).status).toBe(200);
    expect((await request(app).patch(`${base}/portal/documents/${id}/approve`).set('Authorization',`Bearer ${clientToken}`)).status).toBe(200);
    expect((await request(app).patch(`${base}/project-phases/${phase}`).set('Authorization',`Bearer ${token}`).send({status:'completed'})).status).toBe(200);
    expect((await request(app).patch(`${base}/portal/projects/${project}/phases/${phase}/approve`).set('Authorization',`Bearer ${clientToken}`)).status).toBe(200);
    const review=()=>request(app).post(`${base}/documents/${id}/request-review`).set('Authorization',`Bearer ${managerToken}`).send({reason:'Documento precisa de correcao'});
    expect((await review()).status).toBe(409);
    expect((await pool.query("SELECT count(*)::int AS n FROM document_acceptance_events WHERE document_id=$1 AND event_type='review_requested'",[id])).rows[0].n).toBe(0);
    expect((await request(app).post(`${base}/project-phases/${phase}/reopen`).set('Authorization',`Bearer ${managerToken}`).send({reason:'Necessario corrigir documento'})).status).toBe(200);
    expect((await review()).status).toBe(200);
  });

  it('blocks individual acceptance of a corrupted local file', async () => {
    const base='/api/v1/platform';
    const doc=await request(app).post(`${base}/documents/upload`).set('Authorization',`Bearer ${token}`).field('organizationId',org).field('projectId',project).field('isClientVisible','true').attach('file',Buffer.from('original'),'prova.txt');
    expect(doc.status).toBe(201); const id=doc.body.id;
    expect((await request(app).patch(`${base}/documents/${id}/approval`).set('Authorization',`Bearer ${token}`).send({approvalStatus:'approved'})).status).toBe(200);
    const key=(await pool.query('SELECT storage_key FROM documents WHERE id=$1',[id])).rows[0].storage_key;
    await fs.writeFile(path.join(storageDir,key),'alterado');
    expect((await request(app).patch(`${base}/portal/documents/${id}/approve`).set('Authorization',`Bearer ${clientToken}`)).status).toBe(409);
    expect((await pool.query('SELECT count(*)::int AS n FROM document_acceptance_events WHERE document_id=$1',[id])).rows[0].n).toBe(0);
  });

  it('requires a complete and well-formed local storage reference for inserts and updates', async () => {
    const key = randomUUID(), digest = createHash('sha256').update('fixture').digest('hex');
    const insert = (storageKey: string | null, sha: string | null) => pool.query(
      `INSERT INTO documents(id,organization_id,project_id,title,category,file_name,file_url,storage_key,content_sha256)
       VALUES($1,$2,$3,'Fixture','geral','f','https://example.test/f',$4,$5) RETURNING id`,
      [randomUUID(),org,project,storageKey,sha]);
    const link = await insert(null,null); expect(link.rows[0].id).toBeTruthy();
    const local = await insert(key,digest); expect(local.rows[0].id).toBeTruthy();
    for (const [storageKey, sha] of [[null,digest],[randomUUID(),null],['../fora',digest],[randomUUID(),'f'.repeat(63)],[randomUUID(),'F'.repeat(64)],[randomUUID(),'f'.repeat(64)+'\n'],[randomUUID()+'\n',digest]] as Array<[string | null,string | null]>) {
      await expect(insert(storageKey,sha)).rejects.toMatchObject({code:'23514',constraint:'documents_storage_fields_check'});
    }
    await expect(pool.query('UPDATE documents SET content_sha256=NULL WHERE id=$1',[local.rows[0].id])).rejects.toMatchObject({code:'23514',constraint:'documents_storage_fields_check'});
    await expect(pool.query('UPDATE documents SET storage_key=NULL WHERE id=$1',[local.rows[0].id])).rejects.toMatchObject({code:'23514',constraint:'documents_storage_fields_check'});
    expect((await pool.query('SELECT storage_key,content_sha256 FROM documents WHERE id=$1',[local.rows[0].id])).rows[0]).toMatchObject({storage_key:key,content_sha256:digest});
  });

  it('rolls back member assignment when audit fails and deletes projects with a valid audit company', async () => {
    const clean=randomUUID(); await pool.query("INSERT INTO projects(id,organization_id,company_id,name,description,start_date,end_date) VALUES($1,$2,$3,'Limpo','',CURRENT_DATE,CURRENT_DATE)",[clean,org,company]);
    await pool.query(`CREATE FUNCTION fixture_member_audit_failure() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW.resource='project_memberships' THEN RAISE EXCEPTION 'audit failure'; END IF; RETURN NEW; END $$`);
    await pool.query('CREATE TRIGGER fixture_member_audit_failure BEFORE INSERT ON audit_logs FOR EACH ROW EXECUTE FUNCTION fixture_member_audit_failure()');
    try {
      expect((await request(app).put(`/api/v1/projects/${clean}/members/${consultant}`).set('Authorization',`Bearer ${managerToken}`)).status).toBe(500);
      expect((await pool.query('SELECT count(*)::int AS n FROM project_memberships WHERE project_id=$1',[clean])).rows[0].n).toBe(0);
    } finally {await pool.query('DROP TRIGGER fixture_member_audit_failure ON audit_logs'); await pool.query('DROP FUNCTION fixture_member_audit_failure()');}
    expect((await request(app).delete(`/api/v1/projects/${clean}`).set('Authorization',`Bearer ${managerToken}`)).status).toBe(200);
    expect((await pool.query("SELECT count(*)::int AS n FROM audit_logs WHERE action='delete_project' AND resource_id=$1 AND company_id=$2",[clean,company])).rows[0].n).toBe(1);
  });

  it('enforces project assignment, allows managers to manage members, and revokes scoped access', async () => {
    const base='/api/v1/projects', other=randomUUID();
    await pool.query("INSERT INTO projects(id,organization_id,company_id,name,description,start_date,end_date) VALUES($1,$2,$3,'Nao atribuido','',CURRENT_DATE,CURRENT_DATE)",[other,org,company]);
    const get=(auth:string,url:string)=>request(app).get(url).set('Authorization',`Bearer ${auth}`);
    const visible=await get(consultantToken,base); expect(visible.status).toBe(200);
    expect(visible.body.data.map((p:any)=>p.id)).toContain(project); expect(visible.body.data.map((p:any)=>p.id)).not.toContain(other);
    expect((await get(consultantToken,`${base}/${other}`)).status).toBe(404);
    expect((await get(consultantToken,`/api/v1/platform/projects/${other}/workspace`)).status).toBe(403);
    expect((await get(managerToken,`${base}/${other}`)).status).toBe(200);
    const manage=`${base}/${other}/members/${consultant}`;
    expect((await request(app).put(manage).set('Authorization',`Bearer ${consultantToken}`)).status).toBe(403);
    expect((await request(app).put(`${base}/${other}/members/${client}`).set('Authorization',`Bearer ${managerToken}`)).status).toBe(400);
    expect((await request(app).put(manage).set('Authorization',`Bearer ${managerToken}`)).status).toBe(200);
    expect((await request(app).put(manage).set('Authorization',`Bearer ${managerToken}`)).status).toBe(200);
    expect((await get(consultantToken,`${base}/${other}`)).status).toBe(200);
    expect((await get(consultantToken,`/api/v1/platform/projects/${other}/workspace`)).status).toBe(200);
    const members=await get(managerToken,`${base}/${other}/members`); expect(members.status).toBe(200);
    expect(members.body.data).toEqual(expect.arrayContaining([expect.objectContaining({id:consultant,assigned:true})]));
    expect((await request(app).delete(manage).set('Authorization',`Bearer ${managerToken}`)).status).toBe(200);
    expect((await get(consultantToken,`${base}/${other}`)).status).toBe(404);
    expect((await get(consultantToken,`/api/v1/platform/projects/${other}/workspace`)).status).toBe(403);
    const audit=await pool.query("SELECT action FROM audit_logs WHERE resource='project_memberships' AND resource_id=$1 ORDER BY timestamp",[other]);
    expect(audit.rows.map((x:any)=>x.action)).toEqual(['project_member_assigned','project_member_removed']);
  });

  it('restricts generic project endpoints by current organization role and masks financial columns', async () => {
    const base='/api/v1/projects';
    await pool.query('UPDATE projects SET budget=1000, spent=200 WHERE id=$1',[project]);
    const get=(auth:string,url=base)=>request(app).get(url).set('Authorization',`Bearer ${auth}`);
    const managerList=await get(managerToken); expect(managerList.status).toBe(200);
    expect(managerList.body.data.find((p:any)=>p.id===project)).toMatchObject({budget:'1000',spent:'200'});
    for (const auth of [consultantToken,developerToken]) {
      const list=await get(auth); expect(list.status).toBe(200);
      const row=list.body.data.find((p:any)=>p.id===project); expect(row).toBeTruthy(); expect(row).not.toHaveProperty('budget'); expect(row).not.toHaveProperty('spent');
      const detail=await get(auth,`${base}/${project}`); expect(detail.status).toBe(200); expect(detail.body.data).not.toHaveProperty('budget');
    }
    for (const auth of [clientToken,viewerToken,outsiderToken]) {
      expect((await get(auth)).status).toBe(403); expect((await get(auth,`${base}/${project}`)).status).toBe(403);
    }
    expect((await request(app).put(`${base}/${project}`).set('Authorization',`Bearer ${consultantToken}`).send({budget:1})).status).toBe(403);
    const consultCreate=await request(app).post(base).set('Authorization',`Bearer ${consultantToken}`).send({name:'Projeto consultor',description:'Teste',companyId:company,startDate:'2026-01-01',endDate:'2026-12-31'});
    expect(consultCreate.status).toBe(201); expect(consultCreate.body.data).not.toHaveProperty('budget');
    expect((await pool.query('SELECT budget FROM projects WHERE id=$1',[consultCreate.body.data.id])).rows[0].budget).toBe('0');
    const edit=await request(app).put(`${base}/${project}`).set('Authorization',`Bearer ${consultantToken}`).send({description:'Operacao'});
    expect(edit.status).toBe(200); expect(edit.body.data).not.toHaveProperty('spent');
    expect((await request(app).put(`${base}/${project}`).set('Authorization',`Bearer ${developerToken}`).send({name:'Proibido'})).status).toBe(403);
    expect((await request(app).delete(`${base}/${project}`).set('Authorization',`Bearer ${consultantToken}`)).status).toBe(403);
    await pool.query("UPDATE organization_memberships SET role='suporte' WHERE organization_id=$1 AND user_id=$2",[org,consultant]);
    expect((await get(consultantToken)).status).toBe(403);
    await pool.query("UPDATE organization_memberships SET role='consultor' WHERE organization_id=$1 AND user_id=$2",[org,consultant]);
    await pool.query('UPDATE users SET is_active=false WHERE id=$1',[consultant]);
    expect((await get(consultantToken)).status).toBe(403);
    await pool.query('UPDATE users SET is_active=true WHERE id=$1',[consultant]);
    await pool.query("UPDATE users SET role='consultant' WHERE id=$1",[user]);
    expect((await get(token)).status).toBe(403);
    await pool.query("UPDATE users SET role='admin_saas' WHERE id=$1",[user]);
    const otherOrg=randomUUID(),otherCompany=randomUUID(),otherProject=randomUUID();
    await pool.query("INSERT INTO organizations(id,name,slug) VALUES($1,'Outro',$2)",[otherOrg,`auth-other-${otherOrg}`]);
    await pool.query("INSERT INTO companies(id,organization_id,name,fantasy_name,cnpj,email,phone) VALUES($1,$2,'Outra','Outra',$3,'other@example.test','0')",[otherCompany,otherOrg,`auth-${otherCompany}`]);
    await pool.query("INSERT INTO projects(id,organization_id,company_id,name,description,start_date,end_date) VALUES($1,$2,$3,'Outro','',CURRENT_DATE,CURRENT_DATE)",[otherProject,otherOrg,otherCompany]);
    expect((await get(managerToken,`${base}/${otherProject}`)).status).toBe(404);
  });

  it('rolls back project mutations when audit insertion fails', async () => {
    const triggerName='fixture_project_audit_failure';
    await pool.query(`CREATE FUNCTION fixture_project_audit_failure() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW.resource='projects' AND NEW.user_agent='fixture-audit-failure' THEN RAISE EXCEPTION 'Audit fixture failure'; END IF; RETURN NEW; END $$`);
    await pool.query(`CREATE TRIGGER ${triggerName} BEFORE INSERT ON audit_logs FOR EACH ROW EXECUTE FUNCTION fixture_project_audit_failure()`);
    try {
      const post=await request(app).post('/api/v1/projects').set('Authorization',`Bearer ${token}`).set('User-Agent','fixture-audit-failure').send({name:'Nao deve persistir',description:'',companyId:company,startDate:'2026-01-01',endDate:'2026-12-31'});
      expect(post.status).toBe(500); expect((await pool.query("SELECT count(*)::int AS n FROM projects WHERE name='Nao deve persistir' AND organization_id=$1",[org])).rows[0].n).toBe(0);
      const update=await request(app).put(`/api/v1/projects/${project}`).set('Authorization',`Bearer ${token}`).set('User-Agent','fixture-audit-failure').send({name:'Alteracao cancelada'});
      expect(update.status).toBe(500); expect((await pool.query('SELECT name FROM projects WHERE id=$1',[project])).rows[0].name).toBe('Fixture');
    } finally { await pool.query(`DROP TRIGGER ${triggerName} ON audit_logs`); await pool.query('DROP FUNCTION fixture_project_audit_failure()'); }
  });

  it('enforces tenant references and persists project manager through the real HTTP schema', async () => {
    const otherOrg=randomUUID(), otherCompany=randomUUID(), foreignUser=randomUUID(), method=randomUUID();
    await pool.query("INSERT INTO organizations(id,name,slug) VALUES($1,'Outra',$2)",[otherOrg,`tenant-${otherOrg}`]);
    await pool.query("INSERT INTO companies(id,organization_id,name,fantasy_name,cnpj,email,phone) VALUES($1,$2,'Outra','Outra',$3,'other@example.test','0')",[otherCompany,otherOrg,`cnpj-${otherCompany}`]);
    await pool.query("INSERT INTO users(id,organization_id,name,email,role) VALUES($1,$2,'Outro',$3,'consultant')",[foreignUser,otherOrg,`${foreignUser}@example.test`]);
    await pool.query("INSERT INTO organization_memberships(id,organization_id,user_id,role) VALUES($1,$2,$3,'consultor')",[randomUUID(),otherOrg,foreignUser]);
    await pool.query("INSERT INTO implementation_methodologies(id,organization_id,name) VALUES($1,$2,'Outro')",[method,otherOrg]);
    const payload={name:'Projeto valido',description:'Teste',companyId:company,clientId:company,startDate:'2026-01-01',endDate:'2026-12-31',managerId:manager,consultantResponsibleId:consultant};
    const send=(body:any)=>request(app).post('/api/v1/projects').set('Authorization',`Bearer ${token}`).send(body);
    for (const bad of [{companyId:otherCompany},{clientId:otherCompany},{managerId:foreignUser},{consultantResponsibleId:foreignUser},{methodologyId:method}]) {
      const response=await send({...payload,...bad}); expect(response.status).toBe(409); expect(response.body.code).toBe('PROJECT_REFERENCE_CONFLICT');
    }
    const result=await send(payload); expect(result.status).toBe(201);
    const projectId=result.body.data.id;
    expect((await pool.query('SELECT manager_id,consultant_responsible_id FROM projects WHERE id=$1',[projectId])).rows[0]).toEqual({manager_id:manager,consultant_responsible_id:consultant});
    expect((await request(app).put(`/api/v1/projects/${projectId}`).set('Authorization',`Bearer ${token}`).send({managerId:foreignUser})).status).toBe(409);
    expect((await pool.query('SELECT manager_id FROM projects WHERE id=$1',[projectId])).rows[0].manager_id).toBe(manager);
    await expect(pool.query('DELETE FROM organization_memberships WHERE organization_id=$1 AND user_id=$2',[org,manager])).rejects.toMatchObject({constraint:'projects_manager_membership_fk'});
  });

  it('creates a real project with legacy client mapping and makes generated phases visible in the client portal', async () => {
    const base='/api/v1/platform';
    const createdProject=await request(app).post('/api/v1/projects').set('Authorization',`Bearer ${token}`).send({
      name:'Projeto real',description:'Fluxo de implantacao',companyId:company,clientId:company,startDate:'2026-01-01',endDate:'2026-12-31',budget:100,status:'planning'
    });
    expect(createdProject.status).toBe(201); const newProject=createdProject.body.data.id;
    const template=await request(app).post(`${base}/templates`).set('Authorization',`Bearer ${managerToken}`).send({organizationId:org,name:'Modelo do projeto',category:'geral',tasks:[{phaseName:'Inicio',title:'Kickoff',checklistPayload:['Planejamento']}]});
    expect(template.status).toBe(201);
    const applied=await request(app).post(`${base}/projects/${newProject}/bootstrap-template`).set('Authorization',`Bearer ${managerToken}`).send({templateId:template.body.id});
    expect(applied.status).toBe(200); expect(applied.body.phases).toHaveLength(1);
    const portal=await request(app).get(`${base}/portal/projects/${newProject}`).set('Authorization',`Bearer ${clientToken}`);
    expect(portal.status).toBe(200); expect(portal.body.phases).toEqual(expect.arrayContaining([expect.objectContaining({name:'Inicio',status:'pending'})]));
    expect((await request(app).get(`${base}/portal/projects/${newProject}`).set('Authorization',`Bearer ${outsiderToken}`)).status).toBe(403);
  });

  it('creates template tasks atomically and applies once under concurrent requests', async () => {
    const base='/api/v1/platform', newProject=randomUUID();
    await pool.query("INSERT INTO projects(id,organization_id,company_id,client_id,name,description,start_date,end_date) VALUES($1,$2,$3,$3,'Novo projeto','',CURRENT_DATE,CURRENT_DATE)",[newProject,org,company]);
    const templateBody={organizationId:org,name:'Template real',category:'implantacao',tasks:[
      {phaseName:'Diagnostico',title:'Reuniao inicial',priority:'high',estimatedHours:2,sequence:1,checklistPayload:['Escopo confirmado']},
      {phaseName:'Configuracao',title:'Preparar sistema',priority:'medium',estimatedHours:4,sequence:2,checklistPayload:['Validar ambiente']},
    ]};
    const created=await request(app).post(`${base}/templates`).set('Authorization',`Bearer ${managerToken}`).send(templateBody);
    expect(created.status).toBe(201); expect(created.body.tasks).toHaveLength(2);
    const id=created.body.id;
    const loaded=await request(app).get(`${base}/templates?organizationId=${org}`).set('Authorization',`Bearer ${managerToken}`);
    expect(loaded.body.find((item:any)=>item.id===id).tasks).toHaveLength(2);
    const run=()=>request(app).post(`${base}/projects/${newProject}/bootstrap-template`).set('Authorization',`Bearer ${managerToken}`).send({templateId:id});
    const [one,two]=await Promise.all([run(),run()]);
    expect([one.status,two.status]).toEqual([200,200]);
    expect([one.body.templateApplication.state,two.body.templateApplication.state].sort()).toEqual(['already_applied','applied']);
    const state=await pool.query(`SELECT (SELECT count(*)::int FROM project_phases WHERE project_id=$1) AS phases,
      (SELECT count(*)::int FROM tasks WHERE project_id=$1) AS tasks,
      (SELECT count(*)::int FROM project_checklists WHERE project_id=$1) AS checklist,
      (SELECT count(*)::int FROM project_template_bootstraps WHERE project_id=$1) AS applications,
      (SELECT count(*)::int FROM project_phase_history WHERE project_id=$1 AND action='template_applied') AS history`,[newProject]);
    expect(state.rows[0]).toEqual({phases:2,tasks:2,checklist:2,applications:1,history:1});
    const tasks=await pool.query('SELECT status,assignee_id,due_date=CURRENT_DATE+7 AS default_due FROM tasks WHERE project_id=$1',[newProject]);
    expect(tasks.rows.every((row:any)=>row.status==='pending' && row.assignee_id===null && row.default_due)).toBe(true);
    const other=await request(app).post(`${base}/templates`).set('Authorization',`Bearer ${managerToken}`).send({...templateBody,name:'Outro template'});
    expect((await request(app).post(`${base}/projects/${newProject}/bootstrap-template`).set('Authorization',`Bearer ${managerToken}`).send({templateId:other.body.id})).status).toBe(409);
    await expect(pool.query('UPDATE projects SET template_id=$2 WHERE id=$1',[newProject,other.body.id])).rejects.toMatchObject({constraint:'project_template_frozen'});
    await expect(pool.query('UPDATE projects SET template_id=NULL WHERE id=$1',[newProject])).rejects.toMatchObject({constraint:'project_template_frozen'});
    await expect(pool.query('UPDATE projects SET methodology_id=$2 WHERE id=$1',[newProject,randomUUID()])).rejects.toMatchObject({constraint:'project_template_frozen'});
  });

  it('rejects empty, malformed, unsupported and cross-tenant templates without partial creation', async () => {
    const base='/api/v1/platform', otherOrg=randomUUID(), otherTemplate=randomUUID(), foreignMethod=randomUUID();
    await pool.query("INSERT INTO organizations(id,name,slug) VALUES($1,'Other tenant',$2)",[otherOrg,`bootstrap-${otherOrg}`]);
    await pool.query("INSERT INTO implementation_templates(id,organization_id,name,category) VALUES($1,$2,'Private','test')",[otherTemplate,otherOrg]);
    await pool.query("INSERT INTO implementation_methodologies(id,organization_id,name) VALUES($1,$2,'Private method')",[foreignMethod,otherOrg]);
    const valid={organizationId:org,name:'Teste de validade',category:'geral',tasks:[{phaseName:'Fase A',title:'Atividade'}]};
    const create=(body:any,auth=managerToken)=>request(app).post(`${base}/templates`).set('Authorization',`Bearer ${auth}`).send(body);
    expect((await create(valid,consultantToken)).status).toBe(403);
    expect((await create({...valid,tasks:[]})).status).toBe(400);
    expect((await create({...valid,methodologyId:foreignMethod})).status).toBe(400);
    expect((await create({...valid,tasks:[{phaseName:'Fase',title:'Tarefa',trainingPayload:{moduleName:'Treinamento'}}]})).status).toBe(400);
    expect((await create({...valid,tasks:[...valid.tasks,...valid.tasks]})).status).toBe(400);
    expect((await pool.query("SELECT count(*)::int AS n FROM implementation_templates WHERE organization_id=$1 AND name='Teste de validade'",[org])).rows[0].n).toBe(0);
    const newProject=randomUUID();
    await pool.query("INSERT INTO projects(id,organization_id,company_id,client_id,name,description,start_date,end_date) VALUES($1,$2,$3,$3,'Sem estrutura','',CURRENT_DATE,CURRENT_DATE)",[newProject,org,company]);
    const apply=(projectId:string,id:string)=>request(app).post(`${base}/projects/${projectId}/bootstrap-template`).set('Authorization',`Bearer ${managerToken}`).send({templateId:id});
    expect((await apply(newProject,otherTemplate)).status).toBe(409);
    await expect(pool.query('UPDATE projects SET template_id=$2 WHERE id=$1',[newProject,otherTemplate])).rejects.toMatchObject({constraint:'project_template_mismatch'});
    expect((await apply(project,otherTemplate)).status).toBe(409);
    expect((await pool.query('SELECT template_id FROM projects WHERE id=$1',[newProject])).rows[0].template_id).toBeNull();
    const emptyTemplate=randomUUID();
    await pool.query("INSERT INTO implementation_templates(id,organization_id,name,category) VALUES($1,$2,'Antigo sem tarefas','geral')",[emptyTemplate,org]);
    expect((await apply(newProject,emptyTemplate)).status).toBe(409);
    const legitimate=await create(valid); expect(legitimate.status).toBe(201);
    await pool.query("UPDATE projects SET phases='[{\"name\":\"Legado\"}]'::jsonb WHERE id=$1",[newProject]);
    expect((await apply(newProject,legitimate.body.id)).status).toBe(409);
    await pool.query("UPDATE projects SET phases='[]'::jsonb WHERE id=$1",[newProject]);
    await pool.query("INSERT INTO template_phase_tasks(id,template_id,organization_id,phase_name,title) VALUES($1,$2,$3,'Fase','Dado estranho')",[randomUUID(),legitimate.body.id,otherOrg]);
    expect((await apply(newProject,legitimate.body.id)).status).toBe(409);
    expect((await pool.query('SELECT count(*)::int AS n FROM project_phases WHERE project_id=$1',[newProject])).rows[0].n).toBe(0);
    await pool.query('DELETE FROM template_phase_tasks WHERE template_id=$1 AND organization_id=$2',[legitimate.body.id,otherOrg]);
    expect((await apply(project,legitimate.body.id)).status).toBe(409); // Existing operational structure is never implicitly merged.
    expect((await pool.query('SELECT count(*)::int AS n FROM project_template_bootstraps WHERE project_id=$1',[project])).rows[0].n).toBe(0);
  });

  it('refuses a template from a different methodology without creating structure', async () => {
    const base='/api/v1/platform', projectId=randomUUID(), methodA=randomUUID(), methodB=randomUUID();
    await pool.query("INSERT INTO implementation_methodologies(id,organization_id,name) VALUES($1,$3,'Metodo A'),($2,$3,'Metodo B')",[methodA,methodB,org]);
    await pool.query("INSERT INTO projects(id,organization_id,company_id,client_id,name,description,start_date,end_date,methodology_id) VALUES($1,$2,$3,$3,'Projeto metodologico','',CURRENT_DATE,CURRENT_DATE,$4)",[projectId,org,company,methodA]);
    const template=await request(app).post(`${base}/templates`).set('Authorization',`Bearer ${managerToken}`).send({organizationId:org,methodologyId:methodB,name:'Metodo errado',category:'geral',tasks:[{phaseName:'Fase',title:'Tarefa'}]});
    expect(template.status).toBe(201);
    const result=await request(app).post(`${base}/projects/${projectId}/bootstrap-template`).set('Authorization',`Bearer ${managerToken}`).send({templateId:template.body.id});
    expect(result.status).toBe(409);
    expect((await pool.query('SELECT count(*)::int AS n FROM project_phases WHERE project_id=$1',[projectId])).rows[0].n).toBe(0);
  });

  it('rolls back template creation if one template task cannot be stored', async () => {
    const base='/api/v1/platform';
    await pool.query(`CREATE FUNCTION fixture_template_failure() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW.title='Falha no template' THEN RAISE EXCEPTION 'Falha simulada'; END IF; RETURN NEW; END $$`);
    await pool.query('CREATE TRIGGER fixture_template_failure BEFORE INSERT ON template_phase_tasks FOR EACH ROW EXECUTE FUNCTION fixture_template_failure()');
    try {
      const response=await request(app).post(`${base}/templates`).set('Authorization',`Bearer ${managerToken}`).send({organizationId:org,name:'Template rollback',category:'geral',tasks:[{phaseName:'A',title:'Primeira'},{phaseName:'B',title:'Falha no template'}]});
      expect(response.status).toBe(500);
      expect((await pool.query("SELECT count(*)::int AS n FROM implementation_templates WHERE organization_id=$1 AND name='Template rollback'",[org])).rows[0].n).toBe(0);
    } finally { await pool.query('DROP TRIGGER fixture_template_failure ON template_phase_tasks'); await pool.query('DROP FUNCTION fixture_template_failure()'); }
  });

  it('rolls back all phases and tasks if checklist insertion fails', async () => {
    const base='/api/v1/platform', newProject=randomUUID();
    await pool.query("INSERT INTO projects(id,organization_id,company_id,client_id,name,description,start_date,end_date) VALUES($1,$2,$3,$3,'Rollback fixture','',CURRENT_DATE,CURRENT_DATE)",[newProject,org,company]);
    const created=await request(app).post(`${base}/templates`).set('Authorization',`Bearer ${managerToken}`).send({organizationId:org,name:'Rollback template',category:'geral',tasks:[{phaseName:'Primeira',title:'Primeira tarefa'},{phaseName:'Segunda',title:'Segunda tarefa',checklistPayload:['Falha simulada']} ]});
    expect(created.status).toBe(201);
    await pool.query(`CREATE FUNCTION fixture_bootstrap_failure() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW.title='Falha simulada' THEN RAISE EXCEPTION 'Falha simulada'; END IF; RETURN NEW; END $$`);
    await pool.query('CREATE TRIGGER fixture_bootstrap_failure BEFORE INSERT ON project_checklists FOR EACH ROW EXECUTE FUNCTION fixture_bootstrap_failure()');
    try {
      const result=await request(app).post(`${base}/projects/${newProject}/bootstrap-template`).set('Authorization',`Bearer ${managerToken}`).send({templateId:created.body.id});
      expect(result.status).toBe(500);
      const state=await pool.query(`SELECT (SELECT count(*)::int FROM project_phases WHERE project_id=$1) AS phases,
        (SELECT count(*)::int FROM tasks WHERE project_id=$1) AS tasks,(SELECT count(*)::int FROM project_checklists WHERE project_id=$1) AS checklists,
        (SELECT count(*)::int FROM project_template_bootstraps WHERE project_id=$1) AS applications,(SELECT template_id FROM projects WHERE id=$1) AS template`,[newProject]);
      expect(state.rows[0]).toEqual({phases:0,tasks:0,checklists:0,applications:0,template:null});
    } finally { await pool.query('DROP TRIGGER fixture_bootstrap_failure ON project_checklists'); await pool.query('DROP FUNCTION fixture_bootstrap_failure()'); }
  });

  it('validates comments and rejects document links to another organization', async () => {
    const base = '/api/v1/platform';
    const otherOrg = randomUUID(), otherCompany = randomUUID(), otherProject = randomUUID(), otherPhase = randomUUID();
    await pool.query("INSERT INTO organizations(id,name,slug) VALUES($1,'Other',$2)", [otherOrg, `other-${otherOrg}`]);
    try {
      await pool.query("INSERT INTO companies(id,organization_id,name,fantasy_name,cnpj,email,phone) VALUES($1,$2,'Other','Other',$3,'other@example.test','0')", [otherCompany,otherOrg,`other-${otherCompany}`]);
      await pool.query("INSERT INTO projects(id,organization_id,company_id,name,description,start_date,end_date) VALUES($1,$2,$3,'Other','',CURRENT_DATE,CURRENT_DATE)", [otherProject,otherOrg,otherCompany]);
      await pool.query("INSERT INTO project_phases(id,organization_id,project_id,name,phase_order) VALUES($1,$2,$3,'Other',1)", [otherPhase,otherOrg,otherProject]);
      const comment = (body: any) => request(app).post(`${base}/projects/${project}/comments`).set('Authorization', `Bearer ${token}`).send(body);
      expect((await comment({ content:'  ' })).status).toBe(400);
      expect((await comment({ content:'Comentário válido', projectPhaseId:otherPhase })).status).toBe(400);
      expect((await comment({ content:'Comentário válido', projectPhaseId:phase })).status).toBe(201);
      const doc = (body: any) => request(app).post(`${base}/documents`).set('Authorization', `Bearer ${token}`).send(body);
      expect((await doc({ organizationId:org, title:'Inválido', projectId:otherProject, fileUrl:'https://example.test/doc' })).status).toBe(400);
      expect((await doc({ organizationId:org, title:'Válido', projectId:project, fileUrl:'https://example.test/doc' })).status).toBe(201);
    } finally { await pool.query('DELETE FROM organizations WHERE id=$1', [otherOrg]); }
  });

  it('only allows a scoped client manager to accept, and freezes linked document metadata', async () => {
    const base = '/api/v1/platform';
    const create = await request(app).post(`${base}/documents`).set('Authorization', `Bearer ${token}`)
      .send({ organizationId: org, projectId: project, projectPhaseId: phase, title: 'Evidencia', fileUrl:'https://example.test/evidence.pdf', isClientVisible:true });
    expect(create.status).toBe(201);
    const docId = create.body.id;
    expect((await pool.query('SELECT project_phase_id FROM documents WHERE id=$1',[docId])).rows[0].project_phase_id).toBe(phase);
    expect((await request(app).patch(`${base}/project-phases/${phase}`).set('Authorization', `Bearer ${token}`).send({ status:'completed' })).status).toBe(200);
    const approve = (auth: string) => request(app).patch(`${base}/portal/projects/${project}/phases/${phase}/approve`).set('Authorization', `Bearer ${auth}`);
    expect((await approve(token)).status).toBe(403);
    expect((await approve(viewerToken)).status).toBe(403);
    expect((await approve(outsiderToken)).status).toBe(403);
    const snap = await request(app).get(`${base}/portal/projects/${project}`).set('Authorization', `Bearer ${clientToken}`);
    expect(snap.body.permissions.canApprovePhase).toBe(true);
    expect((await approve(clientToken)).status).toBe(200);
    const history = await pool.query("SELECT user_id,metadata FROM project_phase_history WHERE project_phase_id=$1 AND action='phase_approved'",[phase]);
    expect(history.rows[0].user_id).toBe(client);
    expect(history.rows[0].metadata.visibleDocuments).toEqual(expect.arrayContaining([expect.objectContaining({id:docId,fileUrl:'https://example.test/evidence.pdf'})]));
    const edits: [string, unknown[]][] = [
      ["UPDATE documents SET title='Editado' WHERE id=$1", [docId]],
      ['DELETE FROM documents WHERE id=$1', [docId]],
      ["INSERT INTO documents(id,organization_id,project_id,project_phase_id,title,file_name,file_url) VALUES($1,$2,$3,$4,'Novo','n','https://example.test/x')", [randomUUID(),org,project,phase]],
    ];
    for (const [sql, values] of edits) await expect(pool.query(sql,values)).rejects.toMatchObject({constraint:'phase_document_frozen'});
    expect((await request(app).patch(`${base}/documents/${docId}`).set('Authorization', `Bearer ${token}`).send({title:'Alterado'})).status).toBe(409);
    expect((await request(app).post(`${base}/project-phases/${phase}/reopen`).set('Authorization', `Bearer ${token}`).send({reason:'Corrigir o documento associado'})).status).toBe(200);
    expect((await request(app).patch(`${base}/documents/${docId}`).set('Authorization', `Bearer ${token}`).send({title:'Alterado'})).status).toBe(200);
  });

  it('preserves legacy approval but requires authorized reconfirmation before advancing', async () => {
    const base='/api/v1/platform', later=randomUUID();
    expect((await request(app).patch(`${base}/project-phases/${phase}`).set('Authorization',`Bearer ${token}`).send({status:'completed'})).status).toBe(200);
    await pool.query("UPDATE project_phases SET client_approval_status='approved',client_approved_by=$1,client_approved_at=NOW(),client_approval_verified=false WHERE id=$2",[user,phase]);
    await pool.query("INSERT INTO project_phases(id,organization_id,project_id,name,phase_order,status) VALUES($1,$2,$3,'Posterior',2,'pending')",[later,org,project]);
    expect((await request(app).post(`${base}/project-phases/${phase}/promote`).set('Authorization',`Bearer ${token}`)).status).toBe(409);
    const snap=await request(app).get(`${base}/portal/projects/${project}`).set('Authorization',`Bearer ${clientToken}`);
    expect(snap.body.phases[0]).toMatchObject({clientApprovalStatus:'approved',clientApprovalVerified:false});
    expect((await request(app).patch(`${base}/portal/projects/${project}/phases/${phase}/approve`).set('Authorization',`Bearer ${clientToken}`)).status).toBe(200);
    const updated=await pool.query('SELECT client_approval_status,client_approval_verified,client_approved_by FROM project_phases WHERE id=$1',[phase]);
    expect(updated.rows[0]).toMatchObject({client_approval_status:'approved',client_approval_verified:true,client_approved_by:client});
    expect((await request(app).post(`${base}/project-phases/${phase}/promote`).set('Authorization',`Bearer ${token}`)).status).toBe(200);
  });

  it('enforces the client scope of the specific project', async () => {
    const comp2=randomUUID(), project2=randomUUID(), phase2=randomUUID(), client2=randomUUID();
    await pool.query("INSERT INTO companies(id,organization_id,name,fantasy_name,cnpj,email,phone) VALUES($1,$2,'Other','Other',$3,'other@example.test','0')",[comp2,org,`other-${comp2}`]);
    await pool.query("INSERT INTO clients(id,organization_id,legacy_company_id,company) VALUES($1,$2,$3,'Outro cliente')",[client2,org,comp2]);
    await pool.query("INSERT INTO projects(id,organization_id,company_id,client_id,name,description,start_date,end_date) VALUES($1,$2,$3,$3,'Outro','',CURRENT_DATE,CURRENT_DATE)",[project2,org,comp2]);
    await pool.query("INSERT INTO project_phases(id,organization_id,project_id,name,phase_order,status) VALUES($1,$2,$3,'Fase',1,'completed')",[phase2,org,project2]);
    const r=await request(app).patch(`/api/v1/platform/portal/projects/${project2}/phases/${phase2}/approve`).set('Authorization',`Bearer ${clientToken}`);
    expect(r.status).toBe(403);
  });

  it('serializes document changes with phase acceptance', async () => {
    const docId=randomUUID();
    await pool.query("INSERT INTO documents(id,organization_id,project_id,project_phase_id,title,category,file_name,file_url,is_client_visible) VALUES($1,$2,$3,$4,'Original','geral','x','https://example.test/x',true)",[docId,org,project,phase]);
    const transition=await pool.connect(), edit=await pool.connect();
    try {
      await transact(transition, () => updatePhase(transition,project,phase,{status:'completed'},user));
      await edit.query('BEGIN');
      await edit.query("UPDATE documents SET title='Atualizado' WHERE id=$1",[docId]);
      await transition.query('BEGIN');
      const approval=approvePhase(transition,project,phase,client).then(()=>null,e=>e);
      await new Promise(r=>setTimeout(r,100));
      await edit.query('COMMIT');
      expect(await approval).toBeNull();
      await transition.query('COMMIT');
      const history=await pool.query("SELECT metadata FROM project_phase_history WHERE project_phase_id=$1 AND action='phase_approved'",[phase]);
      expect(history.rows[0].metadata.visibleDocuments).toEqual(expect.arrayContaining([expect.objectContaining({id:docId,title:'Atualizado'})]));
      await expect(pool.query("UPDATE documents SET title='Tardia' WHERE id=$1",[docId])).rejects.toMatchObject({constraint:'phase_document_frozen'});
    } finally { transition.release(); edit.release(); }
  });

  it('stores and downloads private documents with access control and integrity checks', async () => {
    const base='/api/v1/platform', content=Buffer.from('conteudo de teste em UTF-8');
    const uploaded=await request(app).post(`${base}/projects/${project}/comments`).set('Authorization',`Bearer ${token}`).send({content:'Registro operacional'});
    expect(uploaded.status).toBe(201);
    const created=await request(app).post(`${base}/documents/upload`).set('Authorization',`Bearer ${token}`)
      .field('organizationId',org).field('projectId',project).field('clientId',clientAccount).field('projectPhaseId',phase)
      .field('isClientVisible','true').field('title','Teste privado').attach('file',content,'prova.txt');
    expect(created.status).toBe(201);
    const doc=created.body;
    expect(doc.projectPhaseId).toBe(phase);
    expect(doc.contentSha256).toBe(createHash('sha256').update(content).digest('hex'));
    const dbDoc=(await pool.query('SELECT storage_key FROM documents WHERE id=$1',[doc.id])).rows[0];
    expect((await fs.stat(path.join(storageDir,dbDoc.storage_key))).mode & 0o777).toBe(0o600);
    const download=(auth?: string) => { const r=request(app).get(`${base}/documents/${doc.id}/download`); return auth ? r.set('Authorization',`Bearer ${auth}`) : r; };
    expect((await download()).status).toBe(401);
    expect((await download(outsiderToken)).status).toBe(403);
    const clientDownload=await download(clientToken);
    expect(clientDownload.status).toBe(200);
    expect(Buffer.from(clientDownload.body)).toEqual(content);
    expect(clientDownload.headers['content-type']).toMatch(/application\/octet-stream/);
    expect(clientDownload.headers['content-disposition']).toMatch(/^attachment/);
    expect(clientDownload.headers['cache-control']).toBe('no-store');
    expect((await request(app).patch(`${base}/documents/${doc.id}`).set('Authorization',`Bearer ${token}`).send({isClientVisible:false})).status).toBe(200);
    expect((await download(clientToken)).status).toBe(403);
    expect((await download(token)).status).toBe(200);
    expect((await request(app).patch(`${base}/documents/${doc.id}`).set('Authorization',`Bearer ${token}`).send({isClientVisible:true})).status).toBe(200);
    expect((await request(app).delete(`${base}/documents/${doc.id}`).set('Authorization',`Bearer ${token}`)).status).toBe(409);
    await fs.writeFile(path.join(storageDir,dbDoc.storage_key),'alteracao indevida');
    expect((await download(clientToken)).status).toBe(409);
    expect((await request(app).patch(`${base}/project-phases/${phase}`).set('Authorization',`Bearer ${token}`).send({status:'completed'})).status).toBe(200);
    expect((await request(app).patch(`${base}/portal/projects/${project}/phases/${phase}/approve`).set('Authorization',`Bearer ${clientToken}`)).status).toBe(409);
    expect((await pool.query('SELECT client_approval_status FROM project_phases WHERE id=$1',[phase])).rows[0].client_approval_status).toBe('pending');
  });

  it('rejects spoofed, oversized and unauthorized uploads without writing files', async () => {
    const base='/api/v1/platform'; const countBefore=(await fs.readdir(storageDir)).length;
    expect((await request(app).post(`${base}/documents/upload`).set('Authorization',`Bearer ${token}`).field('organizationId',org).attach('file',Buffer.from('nao e pdf'),'invalido.pdf')).status).toBe(400);
    expect((await request(app).post(`${base}/documents/upload`).set('Authorization',`Bearer ${token}`).field('organizationId',org).attach('file',Buffer.alloc(10 * 1024 * 1024 + 1, 65),'grande.txt')).status).toBe(413);
    expect((await request(app).post(`${base}/portal/projects/${project}/documents/upload`).set('Authorization',`Bearer ${outsiderToken}`).attach('file',Buffer.from('x'),'x.txt')).status).toBe(403);
    expect((await fs.readdir(storageDir)).length).toBe(countBefore);
  });

  it('allows scoped portal upload and returns a valid snapshot on comment', async () => {
    const base='/api/v1/platform', content=Buffer.from('documento enviado pelo cliente');
    const result=await request(app).post(`${base}/portal/projects/${project}/documents/upload`).set('Authorization',`Bearer ${clientToken}`)
      .field('projectPhaseId',phase).field('title','Do cliente').attach('file',content,'cliente.txt');
    expect(result.status).toBe(201);
    const doc=result.body.documents.find((d: any)=>d.title==='Do cliente');
    expect(doc.contentSha256).toBe(createHash('sha256').update(content).digest('hex'));
    expect((await request(app).get(`${base}/documents/${doc.id}/download`).set('Authorization',`Bearer ${clientToken}`)).status).toBe(200);
    const commented=await request(app).post(`${base}/portal/projects/${project}/comments`).set('Authorization',`Bearer ${clientToken}`).send({content:'Comentario do cliente'});
    expect(commented.status).toBe(201);
    expect(commented.body.projectId).toBe(project);
    expect(commented.body.comments).toEqual(expect.arrayContaining([expect.objectContaining({content:'Comentario do cliente'})]));
    expect((await request(app).patch(`${base}/project-phases/${phase}`).set('Authorization',`Bearer ${token}`).send({status:'completed'})).status).toBe(200);
    expect((await request(app).patch(`${base}/portal/projects/${project}/phases/${phase}/approve`).set('Authorization',`Bearer ${clientToken}`)).status).toBe(200);
    const history=await pool.query("SELECT metadata FROM project_phase_history WHERE project_phase_id=$1 AND action='phase_approved'",[phase]);
    expect(history.rows[0].metadata.visibleDocuments).toEqual(expect.arrayContaining([expect.objectContaining({id:doc.id,contentSha256:doc.contentSha256})]));
    const devWorkspace=await request(app).get(`${base}/projects/${project}/workspace`).set('Authorization',`Bearer ${developerToken}`);
    expect(devWorkspace.status).toBe(200);
    expect(JSON.stringify(devWorkspace.body.history)).not.toContain(doc.contentSha256);
    expect(devWorkspace.body.history.find((entry:any)=>entry.action==='phase_approved')).toMatchObject({metadata:null,description:'Detalhes restritos.'});
    const authorizedWorkspace=await request(app).get(`${base}/projects/${project}/workspace`).set('Authorization',`Bearer ${consultantToken}`);
    expect(authorizedWorkspace.body.history.find((entry:any)=>entry.action==='phase_approved').metadata.visibleDocuments).toEqual(expect.arrayContaining([expect.objectContaining({id:doc.id,contentSha256:doc.contentSha256})]));
    const fileCountBeforeRejection=(await fs.readdir(storageDir)).length;
    const rejected=await request(app).post(`${base}/portal/projects/${project}/documents/upload`).set('Authorization',`Bearer ${clientToken}`).field('projectPhaseId',phase).attach('file',content,'novo.txt');
    expect(rejected.status).toBe(409);
    expect((await fs.readdir(storageDir)).length).toBe(fileCountBeforeRejection);
  });

  it('blocks insertion, editing and deletion of all three item types after completion', async () => {
    const db = await pool.connect();
    try { await transact(db, () => updatePhase(db, project, phase, { status: 'completed' }, null)); }
    finally { db.release(); }
    const operations: [string, unknown[]][] = [
      ['UPDATE tasks SET status = $1 WHERE id = $2', ['pending',task]],
      ['DELETE FROM tasks WHERE id = $1', [task]],
      ["INSERT INTO tasks(id,organization_id,project_id,phase_id,title,description,due_date) VALUES($1,$2,$3,$4,'x','',CURRENT_DATE)", [randomUUID(),org,project,phase]],
      ['UPDATE project_checklists SET is_completed = false WHERE id = $1', [checklist]],
      ['DELETE FROM project_checklists WHERE id = $1', [checklist]],
      ["INSERT INTO project_checklists(id,organization_id,project_id,project_phase_id,title) VALUES($1,$2,$3,$4,'x')", [randomUUID(),org,project,phase]],
      ["UPDATE trainings SET status = 'scheduled' WHERE id = $1", [training]],
      ['DELETE FROM trainings WHERE id = $1', [training]],
      ["INSERT INTO trainings(id,organization_id,project_id,project_phase_id,module_name,training_date,duration_hours) VALUES($1,$2,$3,$4,'x',CURRENT_DATE,1)", [randomUUID(),org,project,phase]],
    ];
    for (const [sql, params] of operations) await expect(pool.query(sql, params)).rejects.toMatchObject({ constraint: 'phase_item_frozen' });
  });

  it('rejects moving an item to a phase of another project', async () => {
    const other = randomUUID();
    await pool.query("INSERT INTO projects(id,organization_id,company_id,name,description,start_date,end_date) VALUES($1,$2,$3,'Outro','',CURRENT_DATE,CURRENT_DATE)", [other,org,company]);
    await expect(pool.query('UPDATE project_checklists SET project_id=$1 WHERE id=$2', [other,checklist])).rejects.toMatchObject({ constraint: 'phase_project_mismatch' });
  });

  it('sees an item made pending before completion when transactions overlap', async () => {
    const edit = await pool.connect(), transition = await pool.connect();
    try {
      await edit.query('BEGIN');
      await edit.query('UPDATE project_checklists SET is_completed=false WHERE id=$1', [checklist]);
      await transition.query('BEGIN');
      const result = updatePhase(transition, project, phase, { status:'completed' }, null).then(() => null, (e) => e);
      await new Promise(r => setTimeout(r, 100));
      await edit.query('COMMIT');
      const error = await result;
      expect(error?.statusCode).toBe(409);
      await transition.query('ROLLBACK');
      const {rows} = await pool.query('SELECT status FROM project_phases WHERE id=$1', [phase]);
      expect(rows[0].status).toBe('in_progress');
    } finally { edit.release(); transition.release(); }
  });

  it('rejects an item edit waiting behind a successful completion', async () => {
    const transition = await pool.connect(), edit = await pool.connect();
    try {
      await transition.query('BEGIN');
      await updatePhase(transition, project, phase, { status:'completed' }, null);
      const result = edit.query('UPDATE project_checklists SET is_completed=false WHERE id=$1', [checklist]).then(() => null, e => e);
      await new Promise(r => setTimeout(r, 100));
      await transition.query('COMMIT');
      expect((await result)?.constraint).toBe('phase_item_frozen');
      const {rows} = await pool.query('SELECT is_completed FROM project_checklists WHERE id=$1', [checklist]);
      expect(rows[0].is_completed).toBe(true);
    } finally { transition.release(); edit.release(); }
  });
});
