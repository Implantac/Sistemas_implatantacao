// @vitest-environment node
import {afterAll,beforeAll,describe,expect,it,vi} from 'vitest';
import {Pool} from 'pg';
import {randomUUID} from 'crypto';
import request from 'supertest';
import jwt from 'jsonwebtoken';
const url=process.env.PHASE_TEST_DATABASE_URL;
if(url){const u=new URL(url);if(u.pathname!=='/erp_phase_test'||!['localhost','127.0.0.1','::1','[::1]'].includes(u.hostname))throw new Error('Somente banco local descartável erp_phase_test é permitido.');}
const suite=url?describe:describe.skip;
suite('contenções de autorização com PostgreSQL real',()=>{
 let pool:Pool,app:any,adminToken:string,managerToken:string;
 const org=randomUUID(),other=randomUUID(),admin=randomUUID(),manager=randomUUID(),target=randomUUID(),company=randomUUID();
 beforeAll(async()=>{
  process.env.DATABASE_URL=url;pool=new Pool({connectionString:url});app=(await import('../../server')).app;
  const {getJwtSecret}=await import('../../lib/authConfig');
  adminToken=jwt.sign({id:admin,organizationId:org,role:'admin_saas',permissions:['all']},getJwtSecret(),{algorithm:'HS256'});
  managerToken=jwt.sign({id:manager,organizationId:org,role:'project_manager',permissions:[]},getJwtSecret(),{algorithm:'HS256'});
  await pool.query("INSERT INTO organizations(id,name,slug) VALUES($1,'Tenant fictício',$2),($3,'Outro tenant',$4)",[org,`review-${org}`,other,`review-${other}`]);
  await pool.query("INSERT INTO companies(id,organization_id,name,fantasy_name,cnpj,email,phone) VALUES($1,$2,'Empresa fictícia','Empresa fictícia',$3,'review@example.invalid','0')",[company,org,`review-${company}`]);
  await pool.query("INSERT INTO users(id,organization_id,company_id,name,email,role,is_active) VALUES($1,$4,$5,'Admin',$6,'admin_saas',true),($2,$4,$5,'Gestor',$7,'project_manager',true),($3,$4,$5,'Consultor',$8,'consultant',true)",[admin,manager,target,org,company,`admin-${admin}@example.invalid`,`gestor-${manager}@example.invalid`,`consultor-${target}@example.invalid`]);
  await pool.query("INSERT INTO organization_memberships(organization_id,user_id,role) VALUES($1,$2,'gestor'),($1,$3,'consultor')",[org,manager,target]);
 });
 afterAll(async()=>{if(pool)await pool.end();delete process.env.DATABASE_URL});
 it('bloqueia cadastro público sem criar usuário',async()=>{
  const email=`publico-${randomUUID()}@example.invalid`;
  const res=await request(app).post('/api/v1/auth/register').set('X-Organization-Id',org).send({name:'Teste',email,password:'SenhaFicticiaSegura',confirmPassword:'SenhaFicticiaSegura',role:'admin_saas'});
  expect(res.status).toBe(503);expect((await pool.query('SELECT 1 FROM users WHERE email=$1',[email])).rowCount).toBe(0);
 });
 it('impede promoção pelo gestor e preserva o vínculo no banco',async()=>{
  const res=await request(app).post(`/api/v1/platform/organizations/${org}/memberships`).set('Authorization',`Bearer ${managerToken}`).send({email:`gestor-${manager}@example.invalid`,role:'admin'});
  expect(res.status).toBe(503);expect((await pool.query('SELECT role FROM organization_memberships WHERE organization_id=$1 AND user_id=$2',[org,manager])).rows[0].role).toBe('gestor');
 });
 it('não lista membros de outro tenant usando JWT do tenant original',async()=>{
  const res=await request(app).get(`/api/v1/platform/organizations/${other}/memberships`).set('Authorization',`Bearer ${managerToken}`);expect(res.status).toBe(403);
 });
 it('nega mutação usando JWT antigo quando administrador é desativado',async()=>{
  await pool.query('UPDATE users SET is_active=false WHERE id=$1',[admin]);
  try {const res=await request(app).put(`/api/v1/users/${target}`).set('Authorization',`Bearer ${adminToken}`).send({name:'Não deve alterar'});
   expect(res.status).toBe(403);expect((await pool.query('SELECT name FROM users WHERE id=$1',[target])).rows[0].name).toBe('Consultor');
  } finally {await pool.query('UPDATE users SET is_active=true WHERE id=$1',[admin]);}
 });
 it('confirma edição por administrador ativo e registra auditoria',async()=>{
  const res=await request(app).put(`/api/v1/users/${target}`).set('Authorization',`Bearer ${adminToken}`).send({name:'Consultor atualizado'});
  expect(res.status).toBe(200);expect((await pool.query('SELECT name FROM users WHERE id=$1',[target])).rows[0].name).toBe('Consultor atualizado');
  expect((await pool.query("SELECT 1 FROM audit_logs WHERE organization_id=$1 AND user_id=$2 AND resource_id=$3 AND action='update_user'",[org,admin,target])).rowCount).toBeGreaterThan(0);
 });
 it('reverte a edição quando a auditoria falha',async()=>{
  const {AuditLogRepository}=await import('../../repositories/AuditLogRepository');
  const spy=vi.spyOn(AuditLogRepository.prototype,'create').mockRejectedValueOnce(new Error('auditoria indisponível'));
  const before=(await pool.query('SELECT name FROM users WHERE id=$1',[target])).rows[0].name;
  try {
   const res=await request(app).put(`/api/v1/users/${target}`).set('Authorization',`Bearer ${adminToken}`).send({name:'Não deve persistir'});
   expect(res.status).toBe(500);expect((await pool.query('SELECT name FROM users WHERE id=$1',[target])).rows[0].name).toBe(before);
  } finally {spy.mockRestore();}
 });
 it('reverte criação quando a auditoria falha',async()=>{
  const {AuditLogRepository}=await import('../../repositories/AuditLogRepository');const spy=vi.spyOn(AuditLogRepository.prototype,'create').mockRejectedValueOnce(new Error('auditoria indisponível'));
  const email=`rollback-${randomUUID()}@example.invalid`;
  try {const res=await request(app).post('/api/v1/users').set('Authorization',`Bearer ${adminToken}`).send({name:'Teste',email,password:'SenhaFicticiaSegura',role:'consultant',companyId:company});
   expect(res.status).toBe(500);expect((await pool.query('SELECT 1 FROM users WHERE email=$1',[email])).rowCount).toBe(0);
  } finally {spy.mockRestore();}
 });
 it('reverte exclusão quando a auditoria falha',async()=>{
  const {AuditLogRepository}=await import('../../repositories/AuditLogRepository');const spy=vi.spyOn(AuditLogRepository.prototype,'create').mockRejectedValueOnce(new Error('auditoria indisponível'));
  try {const res=await request(app).delete(`/api/v1/users/${target}`).set('Authorization',`Bearer ${adminToken}`);
   expect(res.status).toBe(500);expect((await pool.query('SELECT 1 FROM users WHERE id=$1',[target])).rowCount).toBe(1);
  } finally {spy.mockRestore();}
 });
 it('aguarda a revogação concorrente antes de decidir sobre a alteração',async()=>{
  const locked=await pool.connect();await locked.query('BEGIN');await locked.query('UPDATE users SET is_active=false WHERE id=$1',[admin]);
  try {
   let finished=false;const operation=request(app).put(`/api/v1/users/${target}`).set('Authorization',`Bearer ${adminToken}`).send({name:'Não autorizado'}).then(r=>{finished=true;return r});
   await new Promise(resolve=>setTimeout(resolve,150));expect(finished).toBe(false);
   await locked.query('COMMIT');const res=await operation;expect(res.status).toBe(403);expect((await pool.query('SELECT name FROM users WHERE id=$1',[target])).rows[0].name).not.toBe('Não autorizado');
  } finally {await locked.query('ROLLBACK').catch(()=>{});locked.release();await pool.query('UPDATE users SET is_active=true WHERE id=$1',[admin]);}
 });
 it('mantém bloqueio do ator até operação e auditoria confirmarem',async()=>{
  const {AuditLogRepository}=await import('../../repositories/AuditLogRepository');const original=AuditLogRepository.prototype.create;
  let entered!:()=>void,release!:()=>void;const enteredPromise=new Promise<void>(resolve=>{entered=resolve});const releasePromise=new Promise<void>(resolve=>{release=resolve});
  const spy=vi.spyOn(AuditLogRepository.prototype,'create').mockImplementationOnce(async function(this: InstanceType<typeof AuditLogRepository>,...args){entered();await releasePromise;return original.apply(this,args)});
  let revoke:Promise<any>|undefined;
  try {
   const operation=request(app).put(`/api/v1/users/${target}`).set('Authorization',`Bearer ${adminToken}`).send({name:'Alteração confirmada'}).then(r=>r);
   await enteredPromise;let revocationDone=false;revoke=pool.query('UPDATE users SET is_active=false WHERE id=$1',[admin]).then(r=>{revocationDone=true;return r});
   await new Promise(resolve=>setTimeout(resolve,150));expect(revocationDone).toBe(false);
   release();expect((await operation).status).toBe(200);await revoke;expect(revocationDone).toBe(true);
  } finally {release();if(revoke)await revoke.catch(()=>{});spy.mockRestore();await pool.query('UPDATE users SET is_active=true WHERE id=$1',[admin]);}
 });
 it('pagina notificações com empates, sem misturar usuários ou organizações',async()=>{
  const ids=Array.from({length:105},()=>randomUUID()), nullId=randomUUID(), otherId=randomUUID();
  await pool.query(`INSERT INTO notifications(id,organization_id,user_id,type,title,message,is_read,created_at)
    SELECT id,$2,$3,'info','Teste de página','Teste',false,'2025-01-01 12:00:00.123456+00'::timestamptz FROM unnest($1::uuid[]) id`,[ids,org,manager]);
  await pool.query("INSERT INTO notifications(id,organization_id,user_id,type,title,message,is_read,created_at) VALUES($1,$3,$4,'info','Sem data','A',false,NULL),($2,$3,$5,'info','Outro usuário','B',false,now())",[nullId,otherId,org,manager,admin]);
  const base=`/api/v1/platform/organizations/${org}/notifications`, auth={Authorization:`Bearer ${managerToken}`};
  const first=await request(app).get(base).set(auth);expect(first.status).toBe(200);expect(first.body).toHaveLength(50);
  const newest=randomUUID();await pool.query("INSERT INTO notifications(id,organization_id,user_id,type,title,message,is_read,created_at) VALUES($1,$2,$3,'info','Nova','N',false,now())",[newest,org,manager]);
  const second=await request(app).get(`${base}/older`).query({before:first.body.at(-1).id}).set(auth);expect(second.status).toBe(200);expect(second.body).toHaveLength(50);
  const third=await request(app).get(`${base}/older`).query({before:second.body.at(-1).id}).set(auth);expect(third.status).toBe(200);expect(third.body).toHaveLength(6);
  const combined=[...first.body,...second.body,...third.body].map((r:any)=>r.id);expect(new Set(combined).size).toBe(106);expect(combined).toEqual(expect.arrayContaining([...ids,nullId]));expect(combined).not.toContain(newest);expect(combined).not.toContain(otherId);
  const end=await request(app).get(`${base}/older`).query({before:nullId}).set(auth);expect(end.status).toBe(200);expect(end.body).toEqual([]);
  expect((await request(app).get(`${base}/older`).query({before:otherId}).set(auth)).status).toBe(409);
  expect((await request(app).get(`${base}/older`).query({before:'invalido'}).set(auth)).status).toBe(400);
  expect((await request(app).get(`/api/v1/platform/organizations/${other}/notifications/older`).query({before:ids[0]}).set(auth)).status).toBe(403);
  await pool.query('DELETE FROM notifications WHERE id=$1',[nullId]);expect((await request(app).get(`${base}/older`).query({before:nullId}).set(auth)).status).toBe(409);
  await pool.query('UPDATE users SET is_active=false WHERE id=$1',[manager]);
  try {expect((await request(app).get(`${base}/older`).query({before:ids[0]}).set(auth)).status).toBe(403);} finally {await pool.query('UPDATE users SET is_active=true WHERE id=$1',[manager]);}
 });
 it('portal somente leitura isola cliente, projeto, tenant e revogações atuais',async()=>{
  const clientUser=randomUUID(),clientA=randomUUID(),clientB=randomUUID(),companyB=randomUUID(),projectA=randomUUID(),projectA2=randomUUID(),projectB=randomUUID(),ticketA=randomUUID(),ticketB=randomUUID(),grant=randomUUID();
  await pool.query("INSERT INTO companies(id,organization_id,name,fantasy_name,cnpj,email,phone) VALUES($1,$2,'Empresa B','Empresa B',$3,'b@example.invalid','0')",[companyB,org,`b-${companyB}`]);
  await pool.query("INSERT INTO users(id,organization_id,name,email,role,is_active) VALUES($1,$2,'Cliente A',$3,'client_director',true)",[clientUser,org,`client-${clientUser}@example.invalid`]);
  await pool.query("INSERT INTO organization_memberships(organization_id,user_id,role) VALUES($1,$2,'cliente')",[org,clientUser]);
  await pool.query("INSERT INTO clients(id,organization_id,legacy_company_id,company) VALUES($1,$3,$4,'Cliente A'),($2,$3,$5,'Cliente B')",[clientA,clientB,org,company,companyB]);
  await pool.query("INSERT INTO projects(id,organization_id,company_id,client_id,name,description,start_date,end_date) VALUES($1,$4,$5,$5,'Projeto A','',CURRENT_DATE,CURRENT_DATE),($2,$4,$5,$5,'Projeto A2','',CURRENT_DATE,CURRENT_DATE),($3,$4,$6,$6,'Projeto B','',CURRENT_DATE,CURRENT_DATE)",[projectA,projectA2,projectB,org,company,companyB]);
  await pool.query("INSERT INTO support_tickets(id,organization_id,client_id,project_id,title,description,metadata) VALUES($1,$3,$4,$6,'Chamado A','INFORMAÇÃO INTERNA', '{\"segredo\":true}'),($2,$3,$5,$7,'Chamado B','outro','{}')",[ticketA,ticketB,org,clientA,clientB,projectA,projectB]);
  await pool.query("INSERT INTO client_portal_access_profiles(id,organization_id,user_id,client_id,profile,project_scope) VALUES($1,$2,$3,$4,'client_manager','client')",[grant,org,clientUser,clientA]);
  const {getJwtSecret}=await import('../../lib/authConfig');const token=jwt.sign({id:clientUser,organizationId:org,role:'client_director'},getJwtSecret(),{algorithm:'HS256'});
  const call=(which=org)=>request(app).get(`/api/v1/platform/organizations/${which}/portal/overview`).set('Authorization',`Bearer ${token}`);
  let r=await call();expect(r.status).toBe(200);expect(r.body.projects.map((p:any)=>p.id)).toEqual(expect.arrayContaining([projectA,projectA2]));expect(r.body.projects.map((p:any)=>p.id)).not.toContain(projectB);expect(r.body.tickets.map((t:any)=>t.id)).toEqual([ticketA]);expect(JSON.stringify(r.body)).not.toContain('INFORMAÇÃO INTERNA');expect(JSON.stringify(r.body)).not.toContain('segredo');
  expect((await call(other)).status).toBe(403);
  await pool.query("UPDATE client_portal_access_profiles SET project_scope='assigned_projects',project_ids=$2::jsonb WHERE id=$1",[grant,JSON.stringify([projectA])]);
  r=await call();expect(r.status).toBe(200);expect(r.body.projects.map((p:any)=>p.id)).toEqual([projectA]);expect(r.body.tickets.map((p:any)=>p.id)).toEqual([ticketA]);
  await pool.query("UPDATE client_portal_access_profiles SET project_ids=$2::jsonb WHERE id=$1",[grant,JSON.stringify({[projectA]:true})]);
  r=await call();expect(r.status).toBe(200);expect(r.body.projects).toEqual([]);expect(r.body.tickets).toEqual([]);
  await pool.query("UPDATE client_portal_access_profiles SET project_scope='client',project_ids='[]'::jsonb WHERE id=$1",[grant]);
  await pool.query('UPDATE client_portal_access_profiles SET is_active=false WHERE id=$1',[grant]);expect((await call()).status).toBe(403);await pool.query('UPDATE client_portal_access_profiles SET is_active=true WHERE id=$1',[grant]);
  await pool.query('UPDATE users SET is_active=false WHERE id=$1',[clientUser]);expect((await call()).status).toBe(403);await pool.query('UPDATE users SET is_active=true WHERE id=$1',[clientUser]);
  await pool.query("UPDATE users SET role='consultant' WHERE id=$1",[clientUser]);expect((await call()).status).toBe(403);await pool.query("UPDATE users SET role='client_director' WHERE id=$1",[clientUser]);
  await pool.query('DELETE FROM organization_memberships WHERE organization_id=$1 AND user_id=$2',[org,clientUser]);expect((await call()).status).toBe(403);
 });
 it('criação de chamado confirma registro, histórico e notificações ou reverte tudo',async()=>{
  const auth={Authorization:`Bearer ${managerToken}`};const url='/api/v1/platform/support/tickets';
  const title=`Chamado atômico ${randomUUID()}`;
  const created=await request(app).post(url).set(auth).send({organizationId:org,title,description:'Teste',assignedTo:manager});
  expect(created.status).toBe(201);const id=created.body.id;
  expect((await pool.query('SELECT 1 FROM support_tickets WHERE id=$1',[id])).rowCount).toBe(1);
  expect((await pool.query('SELECT 1 FROM ticket_interactions WHERE ticket_id=$1',[id])).rowCount).toBe(1);
  expect((await pool.query("SELECT count(*)::int AS n FROM notifications WHERE metadata->>'ticketId'=$1",[id])).rows[0].n).toBeGreaterThan(0);
  await pool.query("CREATE FUNCTION journey_fail_interaction() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'falha de teste'; END $$");
  await pool.query('CREATE TRIGGER journey_fail_interaction BEFORE INSERT ON ticket_interactions FOR EACH ROW EXECUTE FUNCTION journey_fail_interaction()');
  const failedTitle=`Reversão histórico ${randomUUID()}`;
  try {const r=await request(app).post(url).set(auth).send({organizationId:org,title:failedTitle,assignedTo:manager});expect(r.status).toBe(500);expect((await pool.query('SELECT 1 FROM support_tickets WHERE title=$1',[failedTitle])).rowCount).toBe(0);}
  finally {await pool.query('DROP TRIGGER journey_fail_interaction ON ticket_interactions');await pool.query('DROP FUNCTION journey_fail_interaction()');}
  await pool.query("CREATE FUNCTION journey_fail_notification() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'falha de teste'; END $$");
  await pool.query('CREATE TRIGGER journey_fail_notification BEFORE INSERT ON notifications FOR EACH ROW EXECUTE FUNCTION journey_fail_notification()');
  const failedNotification=`Reversão notificação ${randomUUID()}`;
  try {const r=await request(app).post(url).set(auth).send({organizationId:org,title:failedNotification,assignedTo:manager});expect(r.status).toBe(500);expect((await pool.query('SELECT 1 FROM support_tickets WHERE title=$1',[failedNotification])).rowCount).toBe(0);expect((await pool.query("SELECT 1 FROM ticket_interactions i JOIN support_tickets t ON t.id=i.ticket_id WHERE t.title=$1",[failedNotification])).rowCount).toBe(0);}
  finally {await pool.query('DROP TRIGGER journey_fail_notification ON notifications');await pool.query('DROP FUNCTION journey_fail_notification()');}
  await pool.query('UPDATE users SET is_active=false WHERE id=$1',[manager]);
  try {expect((await request(app).post(url).set(auth).send({organizationId:org,title:'Negado'})).status).toBe(403);} finally {await pool.query('UPDATE users SET is_active=true WHERE id=$1',[manager]);}
 });
 it('recusa referências de outra organização sem gravar chamado',async()=>{
  const foreignClient=randomUUID(), foreignProduct=randomUUID(), title=`Referência externa ${randomUUID()}`;
  await pool.query("INSERT INTO clients(id,organization_id,company) VALUES($1,$2,'Cliente estrangeiro')",[foreignClient,other]);
  await pool.query("INSERT INTO products(id,organization_id,name,code) VALUES($1,$2,'Produto estrangeiro',$3)",[foreignProduct,other,`p-${foreignProduct}`]);
  const auth={Authorization:`Bearer ${managerToken}`}, path='/api/v1/platform/support/tickets';
  for(const refs of [{clientId:foreignClient},{productId:foreignProduct}]){
   const r=await request(app).post(path).set(auth).send({organizationId:org,title,assignedTo:manager,...refs});expect(r.status).toBe(409);
  }
  expect((await pool.query('SELECT 1 FROM support_tickets WHERE title=$1',[title])).rowCount).toBe(0);
 });
 it('aguarda revogação concorrente da conta antes de criar chamado',async()=>{
  const locked=await pool.connect(),title=`Revogação concorrente ${randomUUID()}`;
  await locked.query('BEGIN');await locked.query('UPDATE users SET is_active=false WHERE id=$1',[manager]);
  try {
   let finished=false;const operation=request(app).post('/api/v1/platform/support/tickets').set('Authorization',`Bearer ${managerToken}`).send({organizationId:org,title,assignedTo:manager}).then(r=>{finished=true;return r});
   await new Promise(resolve=>setTimeout(resolve,150));expect(finished).toBe(false);
   await locked.query('COMMIT');expect((await operation).status).toBe(403);expect((await pool.query('SELECT 1 FROM support_tickets WHERE title=$1',[title])).rowCount).toBe(0);
  } finally {await locked.query('ROLLBACK').catch(()=>{});locked.release();await pool.query('UPDATE users SET is_active=true WHERE id=$1',[manager]);}
 });
 it('aguarda revogação concorrente do vínculo antes de criar chamado',async()=>{
  const locked=await pool.connect(),title=`Revogação de vínculo ${randomUUID()}`;
  await locked.query('BEGIN');await locked.query('DELETE FROM organization_memberships WHERE organization_id=$1 AND user_id=$2',[org,manager]);
  try {
   let finished=false;const operation=request(app).post('/api/v1/platform/support/tickets').set('Authorization',`Bearer ${managerToken}`).send({organizationId:org,title,assignedTo:manager}).then(r=>{finished=true;return r});
   await new Promise(resolve=>setTimeout(resolve,150));expect(finished).toBe(false);
   await locked.query('COMMIT');expect((await operation).status).toBe(403);expect((await pool.query('SELECT 1 FROM support_tickets WHERE title=$1',[title])).rowCount).toBe(0);
  } finally {await locked.query('ROLLBACK').catch(()=>{});locked.release();await pool.query("INSERT INTO organization_memberships(organization_id,user_id,role) VALUES($1,$2,'gestor') ON CONFLICT (organization_id,user_id) DO NOTHING",[org,manager]);}
 });

 it('catálogo mínimo de suporte pagina, isola tenant e revalida identidade',async()=>{
  const support=randomUUID(), client=randomUUID(), foreign=randomUUID(), product=randomUUID();
  await pool.query("INSERT INTO users(id,organization_id,name,email,role,is_active) VALUES($1,$2,'Suporte',$3,'support',true)",[support,org,`support-${support}@example.invalid`]);
  await pool.query("INSERT INTO organization_memberships(organization_id,user_id,role) VALUES($1,$2,'suporte')",[org,support]);
  await pool.query("INSERT INTO clients(id,organization_id,company) VALUES($1,$3,'Cliente catálogo'),($2,$4,'Cliente outro tenant')",[client,foreign,org,other]);
  await pool.query("INSERT INTO products(id,organization_id,name,code,description) VALUES($1,$2,'Produto catálogo',$3,'segredo interno')",[product,org,`product-${product}`]);
  const extra=Array.from({length:105},()=>randomUUID());
  await pool.query("INSERT INTO clients(id,organization_id,company) SELECT id,$2,'Mesmo nome' FROM unnest($1::uuid[]) id",[extra,org]);
  const {getJwtSecret}=await import('../../lib/authConfig');const token=jwt.sign({id:support,organizationId:org,role:'support'},getJwtSecret(),{algorithm:'HS256'});
  const base=`/api/v1/platform/organizations/${org}/support/intake-catalog`,auth={Authorization:`Bearer ${token}`};
  const first=await request(app).get(base).query({kind:'clients'}).set(auth);expect(first.status).toBe(200);expect(first.body.items).toHaveLength(100);expect(first.body.nextCursor).toBeTruthy();
  const second=await request(app).get(base).query({kind:'clients',after:first.body.nextCursor}).set(auth);expect(second.status).toBe(200);expect(second.body.nextCursor).toBeNull();
  const ids=[...first.body.items,...second.body.items].map((x:any)=>x.id);expect(new Set(ids).size).toBe(ids.length);expect(ids).toEqual(expect.arrayContaining([client,...extra]));expect(ids).not.toContain(foreign);
  for(const item of [...first.body.items,...second.body.items])expect(Object.keys(item).sort()).toEqual(['id','name']);
  const products=await request(app).get(base).query({kind:'products'}).set(auth);expect(products.status).toBe(200);expect(products.body.items).toEqual(expect.arrayContaining([{id:product,name:'Produto catálogo'}]));expect(JSON.stringify(products.body)).not.toContain('segredo interno');
  expect((await request(app).get(`/api/v1/platform/organizations/${other}/support/intake-catalog`).query({kind:'clients'}).set(auth)).status).toBe(403);
  const created=await request(app).post('/api/v1/platform/support/tickets').set(auth).send({organizationId:org,title:'Chamado com catálogo reduzido',clientId:client,productId:product,assignedTo:support});
  expect(created.status).toBe(201);expect(created.body.clientId).toBe(client);expect(created.body.productId).toBe(product);
  expect((await request(app).get(base).query({kind:'clients',after:'inválido'}).set(auth)).status).toBe(400);
  expect((await request(app).get(base).query({kind:'products'}).set('Authorization',`Bearer ${managerToken}`)).status).toBe(403);
  await pool.query('UPDATE users SET is_active=false WHERE id=$1',[support]);expect((await request(app).get(base).query({kind:'clients'}).set(auth)).status).toBe(403);await pool.query('UPDATE users SET is_active=true WHERE id=$1',[support]);
  await pool.query("UPDATE users SET role='consultant' WHERE id=$1",[support]);expect((await request(app).get(base).query({kind:'clients'}).set(auth)).status).toBe(403);await pool.query("UPDATE users SET role='support' WHERE id=$1",[support]);
  await pool.query('DELETE FROM organization_memberships WHERE user_id=$1 AND organization_id=$2',[support,org]);expect((await request(app).get(base).query({kind:'clients'}).set(auth)).status).toBe(403);
 });

});
