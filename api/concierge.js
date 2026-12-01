'use strict';
const {createHmac}=require('node:crypto');
const {isIP}=require('node:net');
const kb=require('../concierge-knowledge.js');
const catalogue=require('../catalogue.js');
const MAX_BODY_BYTES=4096;
const discoveryTopics=new Set(['catalog','recommend','trade','clarify','unknown']);
// All three limits are checked before ANY counter changes. A blocked client
// cannot use up the shared daily allowance. EVAL makes check + reserve atomic.
const limitScript=`
local limits={tonumber(ARGV[1]),tonumber(ARGV[2]),tonumber(ARGV[3])}
for i=1,3 do
 local current=tonumber(redis.call('GET',KEYS[i]) or '0')
 if not current or current<0 or current~=math.floor(current) or current>=limits[i] then return 0 end
end
for i=1,3 do
 local count=redis.call('INCR',KEYS[i])
 if count==1 then redis.call('EXPIRE',KEYS[i],i==3 and 120 or 172800) end
end
return 1`;
function quotaLimits(env){
 const daily=Number(env.CONCIERGE_DAILY_LIMIT);
 const clientDaily=Number(env.CONCIERGE_CLIENT_DAILY_LIMIT??Math.min(daily,20));
 const clientMinute=Number(env.CONCIERGE_CLIENT_MINUTE_LIMIT??Math.min(clientDaily,4));
 if(!Number.isSafeInteger(daily)||daily<1||daily>500||!Number.isSafeInteger(clientDaily)||clientDaily<1||clientDaily>100||!Number.isSafeInteger(clientMinute)||clientMinute<1||clientMinute>10)return null;
 return {daily,clientDaily:Math.min(daily,clientDaily),clientMinute:Math.min(daily,clientDaily,clientMinute)};
}
const redisConfigured=env=>env.CONCIERGE_REDIS_URL!==undefined||env.CONCIERGE_REDIS_TOKEN!==undefined;
const supabaseConfigured=env=>env.CONCIERGE_QUOTA_SUPABASE_URL!==undefined||env.CONCIERGE_QUOTA_SUPABASE_KEY!==undefined||env.CONCIERGE_QUOTA_TOKEN!==undefined;
function quotaConfig(env){
 const limits=quotaLimits(env);
 if(!limits)return null;
 // Exactly one quota backend may be configured. Ambiguity fails closed.
 if(redisConfigured(env)===supabaseConfigured(env))return null;
 if(redisConfigured(env)){
  if(typeof env.CONCIERGE_REDIS_URL!=='string'||typeof env.CONCIERGE_REDIS_TOKEN!=='string'||!env.CONCIERGE_REDIS_TOKEN)return null;
  try{
   const url=new URL(env.CONCIERGE_REDIS_URL);
   if(url.protocol!=='https:'||!url.hostname.endsWith('.upstash.io')||url.username||url.password||url.port||url.search||url.hash||url.pathname!=='/')return null;
   return {backend:'redis',url:url.origin,...limits};
  }catch{return null}
 }
 // Supabase backend: a public project key plus a single-purpose reservation
 // token. The database stores only the token's SHA-256 verifier, and the
 // token can do nothing except call the reservation function.
 if(typeof env.CONCIERGE_QUOTA_SUPABASE_URL!=='string'||typeof env.CONCIERGE_QUOTA_SUPABASE_KEY!=='string'||!/^[A-Za-z0-9._-]{20,1024}$/.test(env.CONCIERGE_QUOTA_SUPABASE_KEY)||typeof env.CONCIERGE_QUOTA_TOKEN!=='string'||!/^[A-Za-z0-9_-]{43,128}$/.test(env.CONCIERGE_QUOTA_TOKEN))return null;
 try{
  const url=new URL(env.CONCIERGE_QUOTA_SUPABASE_URL);
  if(url.protocol!=='https:'||!/^[a-z0-9]{20}\.supabase\.co$/.test(url.hostname)||url.username||url.password||url.port||url.search||url.hash||url.pathname!=='/')return null;
  return {backend:'supabase',url:url.origin+'/rest/v1/rpc/euroblend_concierge_reserve',...limits};
 }catch{return null}
}
// Keyed digest secret for the daily rotating client identity.
const identityKey=env=>redisConfigured(env)?env.CONCIERGE_REDIS_TOKEN:env.CONCIERGE_QUOTA_TOKEN;
function clientNetwork(address){
 if(typeof address!=='string'||address.length>64)return null;
 const raw=address.trim();
 if(!isIP(raw)||raw.includes('%'))return null;
 if(isIP(raw)===4)return raw;
 // Canonicalize IPv6 spelling and use its /64 network to resist address rotation.
 const canonical=new URL('http://['+raw+']').hostname.slice(1,-1);
 const halves=canonical.split('::'),left=halves[0]?halves[0].split(':'):[],right=halves[1]?halves[1].split(':'):[];
 const words=halves.length===2?[...left,...Array(8-left.length-right.length).fill('0'),...right]:left;
 if(words.length!==8)return null;
 const values=words.map(word=>parseInt(word,16));
 // Treat IPv4-mapped IPv6 addresses as their IPv4 address, not a shared /64.
 if(values.slice(0,5).every(value=>value===0)&&values[5]===65535)return [values[6]>>8,values[6]&255,values[7]>>8,values[7]&255].join('.');
 return words.slice(0,4).map(word=>word.padStart(4,'0')).join(':')+'::/64';
}
function clientIdentity(req,env=process.env,now=new Date()){
 const key=identityKey(env);
 if(typeof key!=='string'||!key||!(now instanceof Date)||!Number.isFinite(now.getTime()))return null;
 // Vercel provides this header. Outside Vercel, use the socket peer only;
 // never accept a browser-supplied forwarding header as a quota identity.
 const address=env.VERCEL==='1'?req.headers?.['x-vercel-forwarded-for']:req.socket?.remoteAddress;
 const network=clientNetwork(address);
 if(!network)return null;
 return createHmac('sha256',key).update('euroblend-concierge-client-v1\0'+now.toISOString().slice(0,10)+'\0'+network).digest('hex');
}
async function reserveQuota(env,fetcher,clientScope,now=new Date()){
 const config=quotaConfig(env);
 if(!config||typeof clientScope!=='string'||!/^[a-f0-9]{64}$/.test(clientScope)||!(now instanceof Date)||!Number.isFinite(now.getTime()))return false;
 try{
  if(config.backend==='supabase'){
   // The database derives the UTC day and minute from its own clock, holds a
   // transaction-scoped lock and checks all three caps before any increment.
   const r=await fetcher(config.url,{method:'POST',redirect:'error',headers:{apikey:env.CONCIERGE_QUOTA_SUPABASE_KEY,Authorization:'Bearer '+env.CONCIERGE_QUOTA_SUPABASE_KEY,'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({p_token:env.CONCIERGE_QUOTA_TOKEN,p_client:clientScope,p_daily:config.daily,p_client_daily:config.clientDaily,p_client_minute:config.clientMinute}),signal:AbortSignal.timeout(2500)});
   if(!r.ok)return false;
   return (await r.json())===true;
  }
  const day=now.toISOString().slice(0,10),minute=Math.floor(now.getTime()/60000);
  const keys=['euroblend:concierge:'+day,'euroblend:concierge:client:'+day+':'+clientScope,'euroblend:concierge:minute:'+minute+':'+clientScope];
  const r=await fetcher(config.url,{method:'POST',redirect:'error',headers:{Authorization:'Bearer '+env.CONCIERGE_REDIS_TOKEN,'Content-Type':'application/json'},body:JSON.stringify(['EVAL',limitScript,3,...keys,config.daily,config.clientDaily,config.clientMinute]),signal:AbortSignal.timeout(2500)});
  if(!r.ok)return false;
  const data=await r.json();
  return data?.result===1&&!data.error;
 }catch{return false}
}
// Gemini 3 models think by default. With a 128-token output cap, default
// thinking consumed the budget and ended with MAX_TOKENS (measured 1 Dec 2026),
// so routing silently fell back to guide mode. Routing needs no reasoning.
function thinkingFor(model){
 return /^gemini-3/i.test(model||'')?{thinkingConfig:{thinkingLevel:'minimal'}}:{};
}
// Supabase proxy: one RPC validates the request, atomically reserves quota and
// only then calls Gemini with the Vault-held key. Anything but an explicit
// reserved 200 response is treated as failure.
async function routeViaSupabase(env,fetcher,clientScope,request){
 const config=quotaConfig(env);
 if(!config||config.backend!=='supabase'||typeof clientScope!=='string'||!/^[a-f0-9]{64}$/.test(clientScope))return null;
 try{
  const r=await fetcher(config.url.replace(/euroblend_concierge_reserve$/,'euroblend_concierge_route'),{method:'POST',redirect:'error',headers:{apikey:env.CONCIERGE_QUOTA_SUPABASE_KEY,Authorization:'Bearer '+env.CONCIERGE_QUOTA_SUPABASE_KEY,'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({p_token:env.CONCIERGE_QUOTA_TOKEN,p_client:clientScope,p_daily:config.daily,p_client_daily:config.clientDaily,p_client_minute:config.clientMinute,p_model:env.GEMINI_MODEL,p_request:request}),signal:AbortSignal.timeout(4000)});
  if(!r.ok)return null;
  const data=await r.json();
  if(!data||typeof data!=='object'||Array.isArray(data)||data.reserved!==true||data.status!==200||!data.body||typeof data.body!=='object')return null;
  return data.body;
 }catch{return null}
}
function parseRoute(data,routing){
 const candidate=data?.candidates?.[0];
 if(candidate?.finishReason!=='STOP'||!Array.isArray(candidate.content?.parts))return null;
 const text=candidate.content.parts.filter(part=>!part.thought&&typeof part.text==='string').map(part=>part.text).join('');
 if(!text||text.length>2048)return null;
 let parsed;
 try{parsed=JSON.parse(text)}catch{return null}
 if(!parsed||typeof parsed!=='object'||Array.isArray(parsed)||Object.keys(parsed).sort().join(',')!=='productKey,topics')return null;
 if(!Array.isArray(parsed.topics)||parsed.topics.length<1||parsed.topics.length>2||new Set(parsed.topics).size!==parsed.topics.length||parsed.topics.some(topic=>!routing.candidateTopics.includes(topic)))return null;
 if(typeof parsed.productKey!=='string'||(parsed.productKey!=='none'&&!routing.productKeys.includes(parsed.productKey)))return null;
 return parsed;
}
async function resolve(message,lang,env=process.env,fetcher=fetch,context={},clientScope=null,now=new Date()){
 const fallback={...kb.respond(message,lang,context),mode:'guide'};
 // Explicit activation, the existing approved model/key and a functioning
 // atomic quota store are all required. No additional provider is introduced.
 // Two provider paths, never both: a server-side GEMINI_API_KEY, or the
 // Supabase proxy where the key stays in Vault and the database reserves quota
 // atomically before it calls Gemini.
 const proxy=env.CONCIERGE_GEMINI_PROXY==='supabase';
 if(env.CONCIERGE_AI_ENABLED!=='true'||!/^gemini-[a-z0-9][a-z0-9.-]{1,70}$/i.test(env.GEMINI_MODEL||''))return fallback;
 if(proxy?env.GEMINI_API_KEY!==undefined:(typeof env.GEMINI_API_KEY!=='string'||!env.GEMINI_API_KEY))return fallback;
 if(env.CONCIERGE_GEMINI_PROXY!==undefined&&!proxy)return fallback;
 if(!fallback.topics.every(topic=>discoveryTopics.has(topic)))return fallback;
 const routing=kb.routingInput(message,lang,context,fallback);
 // Do not spend model calls on an empty projection or an unambiguous answer.
 if(!routing.signals.length||routing.candidateTopics.length<2)return fallback;
 try{
  const system='Route a Euroblend enquiry using only these fixed semantic categories. Select one or two candidateTopics and a productKey from productKeys, or none. A business audience usually needs trade guidance; an expressed named preference usually needs recommend; an explicit request for a suggestion or recommendation (the discovery signal) also needs recommend, even without a product. If the supplied cues do not resolve intent, choose clarify. Product names are not evidence of ingredients, taste, health, price or availability. Return only JSON with topics and productKey. Never generate customer-facing prose or add fields.';
  const request={systemInstruction:{parts:[{text:system}]},contents:[{role:'user',parts:[{text:JSON.stringify(routing)}]}],generationConfig:{temperature:0,maxOutputTokens:128,...thinkingFor(env.GEMINI_MODEL),responseMimeType:'application/json',responseSchema:{type:'OBJECT',properties:{topics:{type:'ARRAY',items:{type:'STRING',enum:routing.candidateTopics},minItems:1,maxItems:2},productKey:{type:'STRING',enum:['none',...routing.productKeys]}},required:['topics','productKey']}}};
  let data;
  if(proxy){
   data=await routeViaSupabase(env,fetcher,clientScope,request);
   if(!data)return fallback;
  }else{
   if(!await reserveQuota(env,fetcher,clientScope,now))return fallback;
   const r=await fetcher('https://generativelanguage.googleapis.com/v1beta/models/'+env.GEMINI_MODEL+':generateContent',{
    method:'POST',redirect:'error',headers:{'x-goog-api-key':env.GEMINI_API_KEY,'Content-Type':'application/json'},
    body:JSON.stringify(request),
    signal:AbortSignal.timeout(6500)
   });
   if(!r.ok)return fallback;
   data=await r.json();
  }
  const route=parseRoute(data,routing);
  if(!route)return fallback;
  const selectedContext=kb.contextOf(context);
  if(route.productKey!=='none')selectedContext.product=catalogue.byKey[route.productKey].name;
  // Every displayed word comes from local approved templates and catalogue data.
  // A model reply field, including seemingly harmless prose, is never accepted.
  return {...kb.respond(message,lang,selectedContext,route.topics),mode:'ai'};
 }catch{return fallback}
}
function validate(body){
 if(!body||typeof body!=='object'||Array.isArray(body)||typeof body.message!=='string')return null;
 const message=body.message.trim();
 if(!message||message.length>600||Buffer.byteLength(message,'utf8')>2400||/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(message))return null;
 return {message,lang:kb.language(body.language),...(body.context?{context:kb.contextOf(body.context)}:{})};
}
async function handler(req,res){
 res.setHeader('Cache-Control','no-store');
 res.setHeader('Content-Type','application/json; charset=utf-8');
 res.setHeader('X-Content-Type-Options','nosniff');
 if(req.method!=='POST'){res.setHeader('Allow','POST');return res.status(405).json({error:'Method not allowed'})}
 const headers=req.headers||{};
 if(typeof headers['content-type']!=='string'||!/^application\/json(?:\s*;|$)/i.test(headers['content-type']))return res.status(415).json({error:'Use JSON'});
 const declaredLength=headers['content-length'];
 if(declaredLength!==undefined&&(typeof declaredLength!=='string'||!/^\d{1,12}$/.test(declaredLength)))return res.status(400).json({error:'Invalid content length'});
 if(Number(declaredLength||0)>MAX_BODY_BYTES)return res.status(413).json({error:'Message too large'});
 // Origin is a browser boundary, not a replacement for server-side spending limits.
 const origin=headers.origin,host=headers.host;
 const local=process.env.VERCEL!=='1'&&process.env.NODE_ENV!=='production'&&typeof host==='string'&&/^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/.test(host);
 if(origin!==undefined&&(typeof origin!=='string'||(origin!=='https://'+host&&!(local&&origin==='http://'+host))))return res.status(403).json({error:'Origin not allowed'});
 let body=req.body;
 try{
  const raw=typeof body==='string'?body:JSON.stringify(body);
  if(typeof raw!=='string')return res.status(400).json({error:'Invalid JSON'});
  if(Buffer.byteLength(raw,'utf8')>MAX_BODY_BYTES)return res.status(413).json({error:'Message too large'});
  if(typeof body==='string')body=JSON.parse(body);
 }catch{return res.status(400).json({error:'Invalid JSON'})}
 const input=validate(body);
 if(!input)return res.status(400).json({error:'Enter a message of 1 to 600 characters'});
 const now=new Date(),scope=clientIdentity(req,process.env,now);
 const result=await resolve(input.message,input.lang,process.env,fetch,input.context,scope,now);
 return res.status(200).json(result);
}
module.exports=handler;
module.exports.resolve=resolve;
module.exports.validate=validate;
module.exports.reserveQuota=reserveQuota;
module.exports.clientIdentity=clientIdentity;
module.exports.limitScript=limitScript;
module.exports.quotaConfig=quotaConfig;
module.exports.thinkingFor=thinkingFor;
module.exports.routeViaSupabase=routeViaSupabase;
