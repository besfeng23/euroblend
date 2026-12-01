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
 sql(rollback);sql(migration);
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
 setup();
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
