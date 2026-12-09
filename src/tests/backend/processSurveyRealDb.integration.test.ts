// @vitest-environment node
import {afterAll,beforeAll,describe,expect,it} from 'vitest';
import {Pool} from 'pg';
import {randomUUID} from 'crypto';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import {readFileSync} from 'fs';
const url=process.env.PHASE_TEST_DATABASE_URL;
if(url){const u=new URL(url);if(u.pathname!=='/erp_phase_test'||!['localhost','127.0.0.1','::1','[::1]'].includes(u.hostname))throw new Error('Somente banco local descartável erp_phase_test.');}
(url?describe:describe.skip)('levantamento em PostgreSQL descartável',()=>{
 let pool:Pool,app:any,managerToken:string,consultantToken:string;
 const org=randomUUID(),other=randomUUID(),manager=randomUUID(),consultant=randomUUID(),company=randomUUID(),project=randomUUID(),foreignCompany=randomUUID(),foreignProject=randomUUID();
 beforeAll(async()=>{
  process.env.DATABASE_URL=url;pool=new Pool({connectionString:url});
  await pool.query(readFileSync('migrations/053_project_process_surveys.sql','utf8'));
  app=(await import('../../server')).app;
  const {getJwtSecret}=await import('../../lib/authConfig');
  managerToken=jwt.sign({id:manager,organizationId:org,role:'project_manager'},getJwtSecret(),{algorithm:'HS256'});
  consultantToken=jwt.sign({id:consultant,organizationId:org,role:'consultant'},getJwtSecret(),{algorithm:'HS256'});
  await pool.query("INSERT INTO organizations(id,name,slug) VALUES($1,'Fictícia',$2),($3,'Outra',$4)",[org,`survey-${org}`,other,`survey-${other}`]);
  await pool.query("INSERT INTO companies(id,organization_id,name,fantasy_name,cnpj,email,phone) VALUES($1,$2,'Empresa','Empresa',$3,'a@example.invalid','0'),($4,$5,'Outra','Outra',$6,'b@example.invalid','0')",[company,org,`c-${company}`,foreignCompany,other,`c-${foreignCompany}`]);
  await pool.query("INSERT INTO users(id,organization_id,company_id,name,email,role,is_active) VALUES($1,$3,$4,'Gestor',$5,'project_manager',true),($2,$3,$4,'Consultor',$6,'consultant',true)",[manager,consultant,org,company,`m-${manager}@example.invalid`,`c-${consultant}@example.invalid`]);
  await pool.query("INSERT INTO organization_memberships(organization_id,user_id,role) VALUES($1,$2,'gestor'),($1,$3,'consultor')",[org,manager,consultant]);
  await pool.query("INSERT INTO projects(id,organization_id,company_id,client_id,name,description,start_date,end_date) VALUES($1,$2,$3,$3,'Projeto','',CURRENT_DATE,CURRENT_DATE),($4,$5,$6,$6,'Outro','',CURRENT_DATE,CURRENT_DATE)",[project,org,company,foreignProject,other,foreignCompany]);
 });
 afterAll(async()=>{await pool?.end();delete process.env.DATABASE_URL});
 const endpoint=()=>`/api/v1/platform/projects/${project}/process-survey`;
 const auth=()=>({Authorization:`Bearer ${managerToken}`});
 it('salva, lê e rejeita conflitos de versão sem sobrescrever',async()=>{
  let r=await request(app).get(endpoint()).set(auth());expect(r.status).toBe(200);expect(r.body.revision).toBe(0);
  r=await request(app).put(endpoint()).set(auth()).send({expectedRevision:0,selected:['estoque'],answers:{vendas:'fictício'}});expect(r.status).toBe(200);expect(r.body.revision).toBe(1);
  r=await request(app).get(endpoint()).set(auth());expect(r.body.answers.vendas).toBe('fictício');
  r=await request(app).put(endpoint()).set(auth()).send({expectedRevision:0,selected:[],answers:{vendas:'sobrescrever'}});expect(r.status).toBe(409);
  expect((await pool.query('SELECT revision,answers FROM project_process_surveys WHERE project_id=$1',[project])).rows[0]).toMatchObject({revision:1,answers:{vendas:'fictício'}});
  expect((await pool.query("SELECT 1 FROM project_phase_history WHERE project_id=$1 AND action='process_survey_saved'",[project])).rowCount).toBe(1);
 });
 it('nega outro tenant, consultor, campos inesperados e usuário desativado',async()=>{
  expect((await request(app).get(`/api/v1/platform/projects/${foreignProject}/process-survey`).set(auth())).status).toBe(403);
  expect((await request(app).get(endpoint()).set('Authorization',`Bearer ${consultantToken}`)).status).toBe(403);
  expect((await request(app).put(endpoint()).set(auth()).send({expectedRevision:1,selected:[],answers:{secret:'x'}})).status).toBe(400);
  await pool.query('UPDATE users SET is_active=false WHERE id=$1',[manager]);
  try {expect((await request(app).put(endpoint()).set(auth()).send({expectedRevision:1,selected:[],answers:{}})).status).toBe(403);} finally {await pool.query('UPDATE users SET is_active=true WHERE id=$1',[manager]);}
 });
 it('reverte atualização quando histórico falha',async()=>{
  await pool.query("CREATE FUNCTION survey_test_fail() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW.action='process_survey_saved' THEN RAISE EXCEPTION 'falha de teste'; END IF; RETURN NEW; END $$");
  await pool.query('CREATE TRIGGER survey_test_fail BEFORE INSERT ON project_phase_history FOR EACH ROW EXECUTE FUNCTION survey_test_fail()');
  try {const r=await request(app).put(endpoint()).set(auth()).send({expectedRevision:1,selected:[],answers:{vendas:'não gravar'}});expect(r.status).toBe(500);expect((await pool.query('SELECT revision,answers FROM project_process_surveys WHERE project_id=$1',[project])).rows[0]).toMatchObject({revision:1,answers:{vendas:'fictício'}});} finally {await pool.query('DROP TRIGGER survey_test_fail ON project_phase_history');await pool.query('DROP FUNCTION survey_test_fail()');}
 });
 it('serializa duas alterações concorrentes da mesma revisão',async()=>{
  const send=(answer:string)=>request(app).put(endpoint()).set(auth()).send({expectedRevision:1,selected:[],answers:{vendas:answer}});
  const results=await Promise.all([send('A'),send('B')]);expect(results.map(r=>r.status).sort()).toEqual([200,409]);
  expect((await pool.query('SELECT revision FROM project_process_surveys WHERE project_id=$1',[project])).rows[0].revision).toBe(2);
 });
 it('espera revogação concorrente antes de salvar e não grava',async()=>{
  const locked=await pool.connect();await locked.query('BEGIN');await locked.query('DELETE FROM organization_memberships WHERE organization_id=$1 AND user_id=$2',[org,manager]);
  try {
   let done=false;const save=request(app).put(endpoint()).set(auth()).send({expectedRevision:2,selected:[],answers:{vendas:'não autorizado'}}).then(r=>{done=true;return r});
   await new Promise(resolve=>setTimeout(resolve,150));expect(done).toBe(false);
   await locked.query('COMMIT');expect((await save).status).toBe(403);expect((await pool.query('SELECT revision FROM project_process_surveys WHERE project_id=$1',[project])).rows[0].revision).toBe(2);
  } finally {await locked.query('ROLLBACK').catch(()=>{});locked.release();await pool.query("INSERT INTO organization_memberships(organization_id,user_id,role) VALUES($1,$2,'gestor') ON CONFLICT (organization_id,user_id) DO NOTHING",[org,manager]);}
 });
 it('o banco impede vínculo de rascunho a projeto de outra organização',async()=>{
  await expect(pool.query("INSERT INTO project_process_surveys(project_id,organization_id,revision,selected_modules,answers) VALUES($1,$2,1,'[]','{}')",[foreignProject,org])).rejects.toMatchObject({code:'23503'});
 });

});
