'use strict';
// Exercises the Supabase quota migration against a real, disposable PostgreSQL
// database. CONCIERGE_QUOTA_TEST_PG must point at a throwaway database where
// the connecting user is a superuser (CI uses a service container). Never point
// it at a shared or production database: the test drops and recreates objects.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {spawn,spawnSync}=require('node:child_process');
const {createHash,randomBytes}=require('node:crypto');
const path=require('node:path');
const fs=require('node:fs');
const conn=process.env.CONCIERGE_QUOTA_TEST_PG;
const root=path.join(__dirname,'..','supabase');
const migration=fs.readFileSync(path.join(root,'migrations','20261201120000_euroblend_concierge_quota.sql'),'utf8');
const rollback=fs.readFileSync(path.join(root,'rollback','20261201120000_euroblend_concierge_quota_down.sql'),'utf8');
const routeMigration=fs.readFileSync(path.join(root,'migrations','20261201130000_euroblend_concierge_route.sql'),'utf8');
const timeoutMigration=fs.readFileSync(path.join(root,'migrations','20261201140000_euroblend_concierge_route_timeout.sql'),'utf8');
const routeRollbackFile=path.join(root,'rollback','20261201130000_euroblend_concierge_route_down.sql');
function sqlFile(file){
 const r=spawnSync('psql',[conn,'-X','-q','-tA','-v','ON_ERROR_STOP=1','-f',file],{encoding:'utf8',timeout:20000});
 if(r.status!==0)throw new Error(r.stderr||'psql failed');
 return r.stdout.trim();
}
function available(t){
 if(conn&&spawnSync('psql',['--version']).status===0)return true;
 if(process.env.CI_REQUIRE_PG==='1')assert.fail('CI requires psql and CONCIERGE_QUOTA_TEST_PG for the quota database test');
 t.skip('No disposable PostgreSQL database configured');return false;
}
function sql(text){
 const r=spawnSync('psql',[conn,'-X','-q','-tA','-v','ON_ERROR_STOP=1'],{input:text,encoding:'utf8',timeout:20000});
 if(r.status!==0)throw new Error(r.stderr||'psql failed');
 return r.stdout.trim();
}
function sqlAsync(text){
 return new Promise((resolve,reject)=>{
  const p=spawn('psql',[conn,'-X','-q','-tA','-v','ON_ERROR_STOP=1']);let out='',err='';
  p.stdout.on('data',d=>out+=d);p.stderr.on('data',d=>err+=d);
  p.on('close',code=>code===0?resolve(out.trim()):reject(new Error(err)));
  p.stdin.end(text);
 });
}
const token=()=>randomBytes(32).toString('base64url');
const hex=value=>createHash('sha256').update(value).digest('hex');
const client=name=>hex('client:'+name);
const reserveSql=(tok,cl,d,cd,cm)=>`set role anon; select public.euroblend_concierge_reserve('${tok}','${cl}',${d},${cd},${cm});`;
async function awayFromMinuteEdge(){
 const s=new Date().getUTCSeconds();
 if(s>=50)await new Promise(r=>setTimeout(r,(61-s)*1000));
}
function setup(){
 sql(`do $$ begin
  if not exists (select 1 from pg_roles where rolname='anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname='authenticated') then create role authenticated nologin; end if;
  if not exists (select 1 from pg_roles where rolname='service_role') then create role service_role nologin; end if;
 end $$;`);
 sql('drop schema if exists euroblend_concierge_test cascade;');
 sql(rollback);sql(migration);sql(routeMigration);sql(timeoutMigration);
 // Local fixture for the outbound Gemini call: records calls and returns a
 // configured response. Production uses extensions.http with the Vault key.
 sql(`create schema euroblend_concierge_test;
  create table euroblend_concierge_test.fixture(id int primary key default 1, mode text not null default 'ok', calls int not null default 0, last_model text, last_payload text);
  insert into euroblend_concierge_test.fixture default values;
  create or replace function euroblend_concierge.gemini_http(p_model text, p_payload text) returns jsonb language plpgsql security definer set search_path='' as $f$
  declare v_mode text;
  begin
   update euroblend_concierge_test.fixture set calls=calls+1,last_model=p_model,last_payload=p_payload returning mode into v_mode;
   if v_mode='raise' then raise exception 'simulated timeout'; end if;
   if v_mode='503' then return jsonb_build_object('status',503,'body',jsonb_build_object('error',jsonb_build_object('status','UNAVAILABLE'))); end if;
   return jsonb_build_object('status',200,'body',jsonb_build_object('candidates',jsonb_build_array(jsonb_build_object('finishReason','STOP','index',0,'content',jsonb_build_object('role','model','parts',jsonb_build_array(jsonb_build_object('text','{"topics":["trade"],"productKey":"none"}','thoughtSignature','opaque')))),'safetyRatings','[]'::jsonb),'modelVersion',p_model,'responseId','fixture-1','usageMetadata',jsonb_build_object('totalTokenCount',154,'promptTokenCount',144),'echo','AIzaFAKEFAKEFAKEFAKEFAKEFAKE'));
  end $f$;
  revoke all on function euroblend_concierge.gemini_http(text,text) from public, anon, authenticated, service_role;`);
 const preview=token(),production=token(),revoked=token();
 sql(`insert into euroblend_concierge.runtime_tokens(token_sha256,namespace,active) values
  (decode('${hex(preview)}','hex'),'preview',true),(decode('${hex(production)}','hex'),'production',true),(decode('${hex(revoked)}','hex'),'preview',false);`);
 return {preview,production,revoked};
}

test('quota migration grants anon only the reservation function and validates every input',t=>{
 if(!available(t))return;
 const {preview,revoked}=setup();
 assert.equal(sql(reserveSql(preview,client('a'),20,4,2)),'t');
 assert.throws(()=>sql('set role anon; select count(*) from euroblend_concierge.quota_counters;'),/permission denied/);
 assert.throws(()=>sql('set role anon; select count(*) from euroblend_concierge.runtime_tokens;'),/permission denied/);
 assert.throws(()=>sql(`set role authenticated; select public.euroblend_concierge_reserve('${preview}','${client('a')}',20,4,2);`),/permission denied/);
 for(const args of [[revoked,client('a'),20,4,2],[token(),client('a'),20,4,2],['short',client('a'),20,4,2],[preview,'not-hex',20,4,2],[preview,client('a'),0,4,2],[preview,client('a'),501,4,2],[preview,client('a'),20,101,2],[preview,client('a'),20,4,11]])
  assert.equal(sql(reserveSql(...args)),'f',JSON.stringify(args.slice(1)));
 assert.equal(sql(`set role anon; select public.euroblend_concierge_reserve(null,null,null,null,null);`),'f');
 // Counters contain only digests and dates, never raw addresses or messages.
 const buckets=sql('select bucket from euroblend_concierge.quota_counters order by bucket;').split('\n');
 assert.equal(buckets.length,3);for(const b of buckets)assert.match(b,/^(global:\d{4}-\d{2}-\d{2}|client:\d{4}-\d{2}-\d{2}:[a-f0-9]{64}|minute:\d+:[a-f0-9]{64})$/);
 const policy=sql(`select string_agg(coalesce(array_to_string(proconfig,','),'')||'|'||prosecdef::text,';') from pg_proc where proname='euroblend_concierge_reserve';`);
 assert.equal(policy,'search_path=""|true');
});

test('quota caps are checked before any counter changes (minute, client daily, global)',async t=>{
 if(!available(t))return;
 await awayFromMinuteEdge();
 const {preview}=setup();
 const counters=()=>sql(`select coalesce(sum(count),0) from euroblend_concierge.quota_counters;`);
 assert.equal(sql(reserveSql(preview,client('a'),3,2,1)),'t');
 let before=counters();
 assert.equal(sql(reserveSql(preview,client('a'),3,2,1)),'f','per-client minute limit');
 assert.equal(counters(),before,'minute rejection is side-effect free');
 // Next client minute: simulate by expiring the minute counter.
 sql(`update euroblend_concierge.quota_counters set expires_at=now()-interval '1 second' where bucket like 'minute:%';`);
 assert.equal(sql(reserveSql(preview,client('a'),3,2,1)),'t');
 sql(`update euroblend_concierge.quota_counters set expires_at=now()-interval '1 second' where bucket like 'minute:%';`);
 before=sql(`select count from euroblend_concierge.quota_counters where bucket like 'global:%';`);
 assert.equal(sql(reserveSql(preview,client('a'),3,2,1)),'f','per-client daily limit');
 assert.equal(sql(`select count from euroblend_concierge.quota_counters where bucket like 'global:%';`),before,'blocked client cannot drain global');
 assert.equal(sql(reserveSql(preview,client('b'),3,2,1)),'t');
 assert.equal(sql(reserveSql(preview,client('c'),3,2,1)),'f','global daily limit');
 assert.equal(sql(`select count from euroblend_concierge.quota_counters where bucket like 'global:%';`),'3');
});

test('concurrent reservations never exceed the global, client or minute caps',async t=>{
 if(!available(t))return;
 await awayFromMinuteEdge();
 const {preview}=setup();
 // Pilot limits: 20 global, 4 per client per day, 2 per client per minute.
 const distinct=await Promise.all(Array.from({length:40},(_,i)=>sqlAsync(reserveSql(preview,client('c'+i),20,4,2))));
 assert.equal(distinct.filter(v=>v==='t').length,20,'global cap exact under 40 concurrent clients');
 assert.equal(sql(`select count from euroblend_concierge.quota_counters where bucket like 'global:%';`),'20');
 sql('truncate euroblend_concierge.quota_counters;');
 const same=await Promise.all(Array.from({length:30},()=>sqlAsync(reserveSql(preview,client('burst'),20,4,2))));
 assert.equal(same.filter(v=>v==='t').length,2,'per-client minute cap exact under 30 concurrent requests');
 assert.equal(sql(`select count from euroblend_concierge.quota_counters where bucket like 'global:%';`),'2','rejected callers did not consume global allowance');
});

test('preview and production counters are isolated by token namespace',t=>{
 if(!available(t))return;
 const {preview,production}=setup();
 assert.equal(sql(reserveSql(preview,client('x'),1,1,1)),'t');
 assert.equal(sql(reserveSql(preview,client('y'),1,1,1)),'f');
 assert.equal(sql(reserveSql(production,client('y'),1,1,1)),'t','preview usage does not consume production allowance');
 assert.equal(sql(`select string_agg(distinct namespace,',' order by namespace) from euroblend_concierge.quota_counters;`),'preview,production');
});

test('rollback removes only the Euroblend quota objects and the migration re-applies',t=>{
 if(!available(t))return;
 const {preview}=setup();
 sql('drop schema euroblend_concierge_test cascade;');
 sqlFile(routeRollbackFile);
 assert.equal(sql(`select count(*) from pg_proc where proname in ('euroblend_concierge_route','gemini_http','reserve_core');`),'0');
 assert.equal(sql(reserveSql(preview,client('after-route-rollback'),20,4,2)),'t','reservation still works after the route rollback');
 sql(rollback);
 assert.equal(sql(`select count(*) from pg_namespace where nspname='euroblend_concierge';`),'0');
 assert.equal(sql(`select count(*) from pg_proc where proname='euroblend_concierge_reserve';`),'0');
 sql(migration);
 assert.equal(sql(`select count(*) from pg_proc where proname='euroblend_concierge_reserve';`),'1');
 sql(rollback);
});

test('the API quota path reserves through the real database function before any provider call',async t=>{
 if(!available(t))return;
 await awayFromMinuteEdge();
 const {preview}=setup();
 const {resolve}=require('../api/concierge.js');
 const env={CONCIERGE_AI_ENABLED:'true',GEMINI_API_KEY:'test-provider-key',GEMINI_MODEL:'gemini-3-flash-preview',CONCIERGE_DAILY_LIMIT:'20',CONCIERGE_CLIENT_DAILY_LIMIT:'4',CONCIERGE_CLIENT_MINUTE_LIMIT:'2',CONCIERGE_QUOTA_SUPABASE_URL:'https://abcdefghijklmnopqrst.supabase.co',CONCIERGE_QUOTA_SUPABASE_KEY:'public-project-key-for-tests',CONCIERGE_QUOTA_TOKEN:preview};
 let providerCalls=0;
 // Translate the PostgREST RPC call into the same SQL call made as the anon role.
 const fetcher=async(url,options)=>{
  if(url.endsWith('/rest/v1/rpc/euroblend_concierge_reserve')){
   const b=JSON.parse(options.body);
   const v=await sqlAsync(reserveSql(b.p_token,b.p_client,b.p_daily,b.p_client_daily,b.p_client_minute));
   return {ok:true,json:async()=>v==='t'};
  }
  providerCalls++;
  return {ok:true,json:async()=>({candidates:[{finishReason:'STOP',content:{parts:[{text:'{"topics":["trade"],"productKey":"none"}'}]}}]})};
 };
 const c=client('api-path'),modes=[];
 for(let i=0;i<4;i++)modes.push((await resolve('Can I offer this to my customers?','en',env,fetcher,{},c)).mode);
 assert.deepEqual(modes,['ai','ai','guide','guide'],'per-client minute cap of 2 enforced through the API path');
 assert.equal(providerCalls,2,'denied reservations never reach Gemini');
 assert.equal(sql(`select count from euroblend_concierge.quota_counters where bucket like 'global:%';`),'2');
});

const routeReq=JSON.stringify({systemInstruction:{parts:[{text:'Route a Euroblend enquiry.'}]},contents:[{role:'user',parts:[{text:'{"language":"en","signals":["business_audience"],"candidateTopics":["unknown","trade","clarify"],"productKeys":[]}'}]}],generationConfig:{temperature:0,maxOutputTokens:128,thinkingConfig:{thinkingLevel:'minimal'}}});
const routeSql=(tok,cl,limits=[20,4,2],model='gemini-3-flash-preview',req=routeReq)=>`set role anon; select public.euroblend_concierge_route('${tok}','${cl}',${limits.join(',')},'${model}',$r$${req}$r$::jsonb);`;
const calls=()=>Number(sql('select calls from euroblend_concierge_test.fixture;'));
test('route RPC reserves before calling Gemini, sanitizes the response and never returns the key',async t=>{
 if(!available(t))return;
 await awayFromMinuteEdge();
 const {preview,revoked}=setup();
 const first=JSON.parse(sql(routeSql(preview,client('r1'))));
 assert.equal(first.reserved,true);assert.equal(first.status,200);
 assert.deepEqual(first.body.candidates,[{finishReason:'STOP',content:{parts:[{text:'{"topics":["trade"],"productKey":"none"}'}]}}]);
 assert.deepEqual(Object.keys(first.body).sort(),['candidates','modelVersion','responseId','usageMetadata']);
 assert.doesNotMatch(JSON.stringify(first),/AIza|thoughtSignature|echo/);
 assert.equal(calls(),1);
 assert.equal(sql('select last_model from euroblend_concierge_test.fixture;'),'gemini-3-flash-preview');
 // Minute cap 2: the third request is denied and never reaches the provider.
 assert.equal(JSON.parse(sql(routeSql(preview,client('r1')))).reserved,true);
 assert.deepEqual(JSON.parse(sql(routeSql(preview,client('r1')))),{reserved:false});
 assert.equal(calls(),2,'denied reservation did not call Gemini');
 // Forged and revoked tokens are rejected without a provider call or counter change.
 const before=sql('select coalesce(sum(count),0) from euroblend_concierge.quota_counters;');
 for(const tok of [token(),revoked,'x'.repeat(43)])assert.deepEqual(JSON.parse(sql(routeSql(tok,client('r2')))),{reserved:false});
 assert.equal(calls(),2);assert.equal(sql('select coalesce(sum(count),0) from euroblend_concierge.quota_counters;'),before);
});

test('route RPC validates model, request shape, size and content before spending quota',t=>{
 if(!available(t))return;
 const {preview}=setup();
 const big=JSON.stringify({...JSON.parse(routeReq),systemInstruction:{parts:[{text:'x'.repeat(9000)}]}});
 const cases=[
  ['unapproved model',routeSql(preview,client('v'),[20,4,2],'gemini-2.5-pro'),'invalid_request'],
  ['path traversal model',routeSql(preview,client('v'),[20,4,2],'gemini-3-flash-preview:x/../y'),'invalid_request'],
  ['extra field',routeSql(preview,client('v'),[20,4,2],'gemini-3-flash-preview',JSON.stringify({...JSON.parse(routeReq),tools:[]})),'invalid_request'],
  ['huge output cap',routeSql(preview,client('v'),[20,4,2],'gemini-3-flash-preview',JSON.stringify({...JSON.parse(routeReq),generationConfig:{maxOutputTokens:100000}})),'invalid_request'],
  ['oversized',routeSql(preview,client('v'),[20,4,2],'gemini-3-flash-preview',big),'request_too_large'],
  ['email',routeSql(preview,client('v'),[20,4,2],'gemini-3-flash-preview',routeReq.replace('business_audience','me@example.com')),'rejected_content'],
  ['phone',routeSql(preview,client('v'),[20,4,2],'gemini-3-flash-preview',routeReq.replace('business_audience','+63 917 100 8669')),'rejected_content'],
  ['key material',routeSql(preview,client('v'),[20,4,2],'gemini-3-flash-preview',routeReq.replace('business_audience','AIzaSyA1234567890123456789012345')),'rejected_content']
 ];
 for(const [name,q,error] of cases)assert.deepEqual(JSON.parse(sql(q)),{reserved:false,error},name);
 assert.equal(calls(),0);
 assert.equal(sql('select count(*) from euroblend_concierge.quota_counters;'),'0','validation failures consume no quota');
 assert.equal(JSON.parse(sql(`set role anon; select public.euroblend_concierge_route(null,null,null,null,null,null,null);`)).reserved,false);
});

test('route RPC provider failures are sanitized, keep the reservation and grants stay least-privilege',async t=>{
 if(!available(t))return;
 await awayFromMinuteEdge();
 const {preview}=setup();
 sql(`update euroblend_concierge_test.fixture set mode='raise';`);
 assert.deepEqual(JSON.parse(sql(routeSql(preview,client('f')))),{reserved:true,status:0,error:'provider_unavailable'});
 sql(`update euroblend_concierge_test.fixture set mode='503';`);
 assert.deepEqual(JSON.parse(sql(routeSql(preview,client('f')))),{reserved:true,status:503,error:'provider_error'});
 assert.equal(sql(`select count from euroblend_concierge.quota_counters where bucket like 'global:%';`),'2','failed attempts still count');
 assert.throws(()=>sql(`set role authenticated; select public.euroblend_concierge_route('${preview}','${client('g')}',20,4,2,'gemini-3-flash-preview','{}'::jsonb);`),/permission denied/);
 assert.throws(()=>sql(`set role anon; select euroblend_concierge.gemini_http('gemini-3-flash-preview','{}');`),/permission denied/);
 assert.throws(()=>sql(`set role anon; select euroblend_concierge.reserve_core('${preview}','${client('g')}',20,4,2);`),/permission denied/);
 const cfg=sql(`select string_agg(proname||'='||coalesce(array_to_string(proconfig,','),'')||'|'||prosecdef::text,';' order by proname) from pg_proc where proname in ('euroblend_concierge_route','euroblend_concierge_reserve','reserve_core');`);
 assert.equal(cfg,'euroblend_concierge_reserve=search_path=""|true;euroblend_concierge_route=search_path="",lock_timeout=1000ms|true;reserve_core=search_path=""|true');
});

test('concurrent route calls never exceed the caps or call Gemini for denied reservations',async t=>{
 if(!available(t))return;
 await awayFromMinuteEdge();
 const {preview}=setup();
 const results=(await Promise.all(Array.from({length:30},(_,i)=>sqlAsync(routeSql(preview,client('cc'+i),[20,4,2]))))).map(v=>JSON.parse(v));
 assert.equal(results.filter(r=>r.reserved===true).length,20);
 assert.equal(calls(),20,'exactly one provider call per granted reservation');
});

test('the API proxy path routes through the real route function end to end',async t=>{
 if(!available(t))return;
 await awayFromMinuteEdge();
 const {preview}=setup();
 const {resolve}=require('../api/concierge.js');
 const env={CONCIERGE_AI_ENABLED:'true',CONCIERGE_GEMINI_PROXY:'supabase',GEMINI_MODEL:'gemini-3-flash-preview',CONCIERGE_DAILY_LIMIT:'20',CONCIERGE_CLIENT_DAILY_LIMIT:'4',CONCIERGE_CLIENT_MINUTE_LIMIT:'2',CONCIERGE_QUOTA_SUPABASE_URL:'https://abcdefghijklmnopqrst.supabase.co',CONCIERGE_QUOTA_SUPABASE_KEY:'public-project-key-for-tests',CONCIERGE_QUOTA_TOKEN:preview};
 const fetcher=async(url,options)=>{
  assert.ok(url.endsWith('/rest/v1/rpc/euroblend_concierge_route'),url);
  const b=JSON.parse(options.body);
  const out=await sqlAsync(`set role anon; select public.euroblend_concierge_route('${b.p_token}','${b.p_client}',${b.p_daily},${b.p_client_daily},${b.p_client_minute},'${b.p_model}',$r$${JSON.stringify(b.p_request)}$r$::jsonb);`);
  return {ok:true,json:async()=>JSON.parse(out)};
 };
 const c=client('api-proxy'),modes=[];
 for(let i=0;i<3;i++)modes.push((await resolve('Can I offer this to my customers?','en',env,fetcher,{},c)).mode);
 assert.deepEqual(modes,['ai','ai','guide']);
 assert.equal(calls(),2);
 assert.doesNotMatch(sql('select last_payload from euroblend_concierge_test.fixture;'),/offer this|customers\?/i);
});

test('the Gemini HTTP call uses an enforced curl timeout and resets session options',t=>{
 if(!available(t))return;
 setup();
 // Re-apply the real migration (setup replaced gemini_http with a fixture) and inspect it.
 sql(timeoutMigration);
 const def=sql(`select pg_get_functiondef('euroblend_concierge.gemini_http(text,text)'::regprocedure);`);
 assert.match(def,/http_set_curlopt\('CURLOPT_TIMEOUT_MS', '1800'\)/);
 assert.match(def,/http_set_curlopt\('CURLOPT_CONNECTTIMEOUT_MS', '700'\)/);
 assert.equal((def.match(/http_reset_curlopt\(\)/g)||[]).length,2,'reset on success and on failure');
 assert.doesNotMatch(def,/http\.curlopt_timeout_ms/,'the ignored GUC is not relied on');
 assert.doesNotMatch(def,/raise (notice|log|info)/i,'nothing is logged');
});
