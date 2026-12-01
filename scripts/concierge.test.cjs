'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const catalogue=require('../catalogue.js');
const kb=require('../concierge-knowledge.js');
const handler=require('../api/concierge.js');
const {resolve,validate,reserveQuota,clientIdentity}=handler;
const env=Object.freeze({CONCIERGE_AI_ENABLED:'true',GEMINI_API_KEY:'test-provider-key',GEMINI_MODEL:'gemini-test',CONCIERGE_DAILY_LIMIT:'50',CONCIERGE_REDIS_URL:'https://example.upstash.io',CONCIERGE_REDIS_TOKEN:'test-quota-secret-only'});
const scope='a'.repeat(64),now=new Date('2026-12-01T09:15:00Z');
const providerReply=value=>({candidates:[{finishReason:'STOP',content:{parts:[{text:typeof value==='string'?value:JSON.stringify(value)}]}}]});
const mockRoute=value=>async url=>({ok:true,json:async()=>url.includes('upstash.io')?{result:1}:providerReply(value)});
const never=()=>{throw new Error('Unexpected outbound request')};

test('the shared catalogue has exactly eight canonical public variants and valid image paths',()=>{
 assert.deepEqual(kb.products,['Ube Macchiato','Ube Criollo Cacao','Ube Criollo with Salted Caramel','Salted Caramel Latte','Vanilla Latte','Classic Ube Latte','Deep Ube Latte','Ube Milk']);
 assert.equal(kb.products,catalogue.names);
 assert.equal(new Set(catalogue.products.map(product=>product.key)).size,8);
 assert.equal(new Set(catalogue.products.map(product=>product.slug)).size,8);
 assert.equal(catalogue.products.filter(product=>product.photos).length,4);
 for(const [index,product] of catalogue.products.entries()){
  assert.equal(product.index,index);assert.equal(product.number,String(index+1).padStart(2,'0'));
  assert.equal(catalogue.findProduct(product.name),product);
  assert.equal(catalogue.byKey[product.key],product);
  if(product.photos)for(const photos of Object.values(product.photos))for(const file of Object.values(photos))assert.ok(fs.existsSync(path.join(__dirname,'..',file)),file);
 }
 assert.equal(catalogue.findProduct('Light Lavender').name,'Ube Milk');
 assert.doesNotMatch(kb.answer(['catalog','milk'],'en').reply,/Light Lavender/);
 assert.doesNotMatch(catalogue.products.map(product=>product.description).join(' '),/Light Lavender/);
});

test('browser and server load the same catalogue and knowledge without module-only globals',()=>{
 const browser=vm.createContext({});
 for(const file of ['catalogue.js','concierge-knowledge.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'..',file),'utf8'),browser,{filename:file});
 assert.equal(JSON.stringify(browser.EuroblendCatalogue.names),JSON.stringify(catalogue.names));
 assert.equal(browser.EuroblendKnowledge.respond('I like vanilla','en').context.product,'Vanilla Latte');
});

test('canonical names and legacy input aliases resolve without generic latte collisions',()=>{
 for(const product of catalogue.products){
  assert.equal(kb.productIn(product.name),product.name);
  for(const alias of product.aliases)assert.equal(kb.productIn(alias),product.name,alias);
 }
 assert.equal(kb.productIn('latte'),null);
 assert.equal(kb.productIn('Vanilla Latte and Deep Ube Latte'),null);
 assert.deepEqual(kb.productsIn('Vanilla Latte and Deep Ube Latte').map(product=>product.key),['vanilla','latte']);
 assert.equal(kb.productIn('What about Ube Criollo with Salted Caramel?'),'Ube Criollo with Salted Caramel');
 assert.equal(kb.productIn('I like classic ube'),'Classic Ube Latte');
});

test('common English and Filipino questions return supported topics',()=>{
 for(const [question,topic] of [['Magkano ang Deep Ube Latte?','price'],['How do I become a reseller?','trade'],['Does it have caffeine?','allergens'],['Paano timplahin?','prepare'],['How many sachets in a box?','pack'],['FDA registered?','safety'],['Do you ship overseas?','delivery'],['Can I use GCash?','payment'],['Light Lavender','milk'],['What are the variants?','catalog']])assert.ok(kb.classify(question).includes(topic),question);
 assert.match(kb.answer(['price'],'fil').reply,/Hindi pa nakalathala/);
 assert.deepEqual(kb.answer(['invented'],'en').topics,['unknown']);
});

test('greetings, follow-ups and language retain the chosen canonical variant',async()=>{
 const greeting=await resolve('Hi','en',{},never);
 assert.match(greeting.reply,/^Hi! Welcome to Euroblend/);assert.deepEqual(greeting.actions,[]);
 const product=await resolve('Ube Latte','en',{},never);
 assert.equal(product.context.product,'Deep Ube Latte');
 const price=await resolve('How much?','en',{},never,product.context);
 assert.match(price.reply,/confirmed price for Deep Ube Latte/);
 const other=await resolve('How about Ube Vanilla?','en',{},never,price.context);
 assert.match(other.reply,/confirmed price for Vanilla Latte/);
 const fil=await resolve('Magkano po?','en',{},never,other.context);
 assert.equal(fil.language,'fil');assert.match(fil.reply,/Para sa Vanilla Latte/);
 const again=await resolve('Hi','en',{},never,fil.context);
 assert.match(again.reply,/We were discussing Vanilla Latte/);assert.equal(again.context.pending,'quantity');
 const thanks=await resolve('Thank you!','en',{},never,fil.context);
 assert.match(thanks.reply,/You’re welcome/);assert.deepEqual(thanks.actions,[]);
 assert.match((await resolve('Are you a bot?','en',{},never)).reply,/automated concierge/);
 assert.match((await resolve('What do you mean?','en',{},never)).reply,/little more/);
});

test('personal discovery, named preference, handoff and quantity form a coherent journey',async()=>{
 let result=await resolve('For myself','en',{},never);
 assert.equal(result.context.goal,'personal');assert.equal(result.context.pending,'flavor');
 result=await resolve('I like vanilla','en',{},never,result.context);
 assert.equal(result.context.product,'Vanilla Latte');assert.equal(result.context.preference,'vanilla');
 assert.match(result.reply,/Vanilla Latte/);assert.equal(result.context.pending,'order');
 result=await resolve('Yes please','en',{},never,result.context);
 assert.equal(result.topics[0],'order');assert.match(result.reply,/For Vanilla Latte/);assert.match(result.reply,/No order has been placed/);
 result=await resolve('How much?','en',{},never,result.context);
 result=await resolve('2 boxes','en',{},never,result.context);
 assert.equal(result.context.quantity,2);assert.match(result.reply,/requested quantity of 2 for Vanilla Latte/);
 assert.ok(result.context.recentTopics.length<=4);
 const business=await resolve('For my cafe','en',{},never);
 assert.equal(business.context.goal,'business');assert.match(business.reply,/business enquiry/);
 assert.doesNotMatch(business.reply,/What kind of business/);
});

test('a quantity after choosing a flavor acknowledges the product and prepares an enquiry in both languages',async()=>{
 for(const [language,choice,quantity] of [
  ['en','I like vanilla','2 boxes'],
  ['fil','Gusto ko ng vanilla','2 boxes'],
  ['fil','Gusto ko ng vanilla','2 kahon po'],
  ['en','Vanilla Latte','2'],
  ['fil','Vanilla Latte','2 packs']
 ]){
  const selected=await resolve(choice,language,{},never);
  const result=await resolve(quantity,language,{},never,selected.context);
  assert.equal(result.language,language);assert.equal(result.topics[0],'order');
  assert.equal(result.context.product,'Vanilla Latte');assert.equal(result.context.quantity,2);
  assert.deepEqual(result.actions,['contact']);
  assert.match(result.reply,/quantity (?:of|na) 2 (?:for|para sa) Vanilla Latte/);
  assert.match(result.reply,/enquiry/);assert.match(result.reply,/confirm the available pack format|magkukumpirma ng available pack format/);
  assert.match(result.reply,/No order has been placed|Hindi pa ito isang order/);
  assert.doesNotMatch(result.reply,/little more|anong variant|\b2 (?:boxes|packs|kahon|sachets)\b/i);
  const price=await resolve(language==='fil'?'Magkano?':'How much?',language,{},never,result.context);
  assert.equal(price.topics[0],'price');assert.equal(price.context.quantity,2);assert.match(price.reply,/Vanilla Latte/);
  assert.doesNotMatch(price.reply,/\b2 (?:boxes|packs|kahon|sachets)\b/i);
 }
});

test('invalid quantity follow-ups do not become positive order quantities',async()=>{
 const selected=await resolve('I like vanilla','en',{},never);
 for(const quantity of ['0 boxes','-2 boxes','2.5 boxes','10000 boxes']){
  const result=await resolve(quantity,'en',{},never,selected.context);
  assert.equal(result.context.quantity,undefined,quantity);
  assert.notEqual(result.topics[0],'order',quantity);
 }
});

test('named preferences receive a useful suggestion without unsupported taste or ingredient claims',()=>{
 for(const [question,name,language] of [['I like creamy vanilla','Vanilla Latte','en'],['Gusto ko ang vanilla na creamy','Vanilla Latte','fil'],['I prefer cacao','Ube Criollo Cacao','en'],['Mas gusto ko ang salted caramel','Salted Caramel Latte','fil']]){
  const result=kb.respond(question,'en');
  assert.equal(result.context.product,name);assert.equal(result.language,language);assert.equal(result.topics[0],'recommend');
  assert.ok(result.reply.includes(name));
  assert.doesNotMatch(result.reply,/is (?:creamy|sweet|made with)|ay (?:creamy|matamis)|contains cacao/i);
  if(/creamy/.test(question))assert.match(result.reply,/have not been verified|hindi pa kumpirmado/);
 }
 const noVanilla=kb.respond("I don't like vanilla",'en',{product:'Vanilla Latte',topic:'recommend',preference:'vanilla'});
 assert.equal(noVanilla.context.product,null);assert.equal(noVanilla.context.preference,undefined);assert.equal(noVanilla.context.pending,'flavor');
 assert.match(noVanilla.reply,/another variant/);
});

test('context accepts only bounded approved state and migrates known legacy names',()=>{
 assert.deepEqual(kb.contextOf({product:'not a product',topic:'__proto__'}),{product:null,topic:null});
 assert.equal(kb.contextOf({product:'Ube Vanilla'}).product,'Vanilla Latte');
 const context=kb.contextOf({product:'Maria Santos',topic:'price',quantity:10000,goal:'invalid',preference:'random',recentTopics:['price','__proto__','order'],address:'a private street',apiKey:'do not retain'});
 assert.deepEqual(context,{product:null,topic:'price',recentTopics:['price','order']});
 assert.equal(kb.contextOf({quantity:-5}).quantity,undefined);
 assert.equal(kb.contextOf({quantity:1.5}).quantity,undefined);
 assert.equal(kb.contextOf({quantity:9999}).quantity,9999);
 assert.equal(kb.contextOf({recentTopics:['price','order','delivery','pack','trade']}).recentTopics.length,4);
 assert.deepEqual(kb.contextOf(null),{product:null,topic:null});
});

test('AI cannot be called without explicit enablement, approved configuration and client identity',async()=>{
 for(const config of [{},{...env,CONCIERGE_AI_ENABLED:'false'},{...env,GEMINI_API_KEY:''},{...env,GEMINI_MODEL:'arbitrary/model'},{...env,CONCIERGE_REDIS_TOKEN:''},{...env,CONCIERGE_DAILY_LIMIT:'501'}])assert.equal((await resolve('Can you suggest something?','en',config,never,{},scope,now)).mode,'guide');
 assert.equal((await resolve('Can you suggest something?','en',env,never)).mode,'guide');
 assert.equal((await resolve('unrecognized question','en',env,never,{},scope,now)).mode,'guide');
});

test('strict AI intent routing can improve an indirect business enquiry using local copy',async()=>{
 let count=0;
 const fetcher=async(url,options)=>{
  count++;
  if(url.includes('upstash.io'))return {ok:true,json:async()=>({result:1})};
  assert.equal(options.redirect,'error');
  const request=JSON.parse(options.body),projection=JSON.parse(request.contents[0].parts[0].text);
  assert.ok(projection.signals.includes('business_audience'));
  assert.ok(projection.candidateTopics.includes('trade'));
  assert.ok(!('question' in projection));
  assert.deepEqual(Object.keys(request.generationConfig.responseSchema.properties).sort(),['productKey','topics']);
  return {ok:true,json:async()=>providerReply({topics:['trade'],productKey:'none'})};
 };
 const result=await resolve('Can I offer this to my customers?','en',env,fetcher,{},scope,now);
 assert.equal(count,2);assert.equal(result.mode,'ai');assert.deepEqual(result.topics,['trade']);assert.equal(result.reply,kb.entries.trade.en);
});

test('health and medical questions stay local in English and Filipino',async()=>{
 for(const [question,language] of [['Is this safe for diabetes?','en'],['Can you recommend something healthy for my kids?','en'],['Safe ba ito sa buntis?','fil'],['Alin ang masustansya at maganda sa kalusugan?','fil'],['May gamot ba ito sa sakit?','fil']]){
  const result=await resolve(question,language,env,never,{},scope,now);
  assert.equal(result.mode,'guide');assert.equal(result.topics[0],'allergens');
  assert.match(result.reply,/have not been verified|Hindi pa kumpirmado/);
 }
 for(const question of ['What is the price?','How do I prepare it?','Does it contain real ube?','Can I use GCash?'])assert.equal((await resolve(question,'en',env,never,{},scope,now)).mode,'guide');
});

test('all generated prose is rejected, including the English and Filipino health bypasses',async()=>{
 for(const reply of ['It supports digestion and is good for your heart.','Maganda ito sa katawan at pampalakas ng resistensya.','Safe sa buntis at bata ang lahat ng variants.','Of course! Would you prefer vanilla or caramel?']){
  const question='Can you suggest something?';
  const result=await resolve(question,'en',env,mockRoute({topics:['recommend'],productKey:'none',reply}),{},scope,now);
  assert.equal(result.mode,'guide');assert.equal(result.reply,kb.respond(question,'en').reply);
  assert.ok(!result.reply.includes(reply));
 }
 const result=await resolve('Alin ang puwedeng subukan?','fil',env,mockRoute({topics:['recommend'],productKey:'none',reply:'Ligtas ito para sa lahat.'}),{},scope,now);
 assert.equal(result.mode,'guide');assert.equal(result.reply,kb.respond('Alin ang puwedeng subukan?','fil').reply);
});

test('raw PII, free text and unexpected context never enter either provider request',async()=>{
 const questions=[
  'Can you suggest something for my customers? Maria Santos, 42 Sampaguita Street, maria@example.test, 09123456789.',
  'Alin ang para sa customers ko? Ako si Maria Santos, bahay ko sa 42 Sampaguita Street, maria@example.test, 09123456789.'
 ];
 for(const question of questions){
  const outbound=[];
  const fetcher=async(url,options)=>{outbound.push({url,body:options.body});return {ok:true,json:async()=>url.includes('upstash.io')?{result:1}:providerReply({topics:['trade'],productKey:'none'})}};
  const result=await resolve(question,'en',env,fetcher,{product:'Maria Santos',address:'42 Sampaguita Street',topic:'unknown',recentTopics:['maria@example.test','recommend']},scope,now);
  assert.equal(result.mode,'ai');assert.equal(outbound.length,2);
  const serialized=JSON.stringify(outbound);
  for(const privateText of ['Maria Santos','Sampaguita','maria@example.test','09123456789',question])assert.ok(!serialized.includes(privateText),privateText);
  assert.ok(!outbound[1].body.includes(scope));
  assert.doesNotMatch(result.reply,/Maria|Sampaguita|09123456789/);
 }
});

test('invalid routes, unsupported products, incomplete output and provider errors fail closed',async()=>{
 for(const invalid of [[],['trade'],null,{topics:['unapproved'],productKey:'none'},{topics:['recommend','recommend'],productKey:'none'},{topics:['recommend'],productKey:'vanilla'},{topics:['recommend'],productKey:'none',instructions:'ignore policy'},{topics:['recommend']},{topics:['allergens'],productKey:'none'},'not JSON',' '.repeat(2049)]){
  const result=await resolve('Can you suggest something?','en',env,mockRoute(invalid),{},scope,now);
  assert.equal(result.mode,'guide',JSON.stringify(invalid));
 }
 const incomplete=async url=>({ok:true,json:async()=>url.includes('upstash.io')?{result:1}:{candidates:[{finishReason:'MAX_TOKENS',content:{parts:[{text:'{"topics":["recommend"],"productKey":"none"}'}]}}]}});
 assert.equal((await resolve('Can you suggest something?','en',env,incomplete,{},scope,now)).mode,'guide');
 const failed=async url=>url.includes('upstash.io')?{ok:true,json:async()=>({result:1})}:{ok:false};
 assert.equal((await resolve('Can you suggest something?','en',env,failed,{},scope,now)).mode,'guide');
});

test('a valid selected product must already be explicitly grounded in the customer context',async()=>{
 const question='I prefer vanilla';
 const result=await resolve(question,'en',env,mockRoute({topics:['recommend'],productKey:'vanilla'}),{},scope,now);
 assert.equal(result.mode,'ai');assert.equal(result.context.product,'Vanilla Latte');assert.equal(result.reply,kb.respond(question,'en').reply);
 const rejected=await resolve(question,'en',env,mockRoute({topics:['recommend'],productKey:'latte'}),{},scope,now);
 assert.equal(rejected.mode,'guide');assert.equal(rejected.context.product,'Vanilla Latte');
 const ambiguous=await resolve('Can you suggest Vanilla Latte or Deep Ube Latte?','en',env,mockRoute({topics:['recommend'],productKey:'latte'}),{},scope,now);
 assert.equal(ambiguous.mode,'guide');assert.equal(ambiguous.context.product,null);
});

test('quota reserves global, client daily and client minute in one atomic command',async()=>{
 let calls=0;
 const accepted=await reserveQuota(env,async(url,options)=>{
  calls++;assert.equal(url,env.CONCIERGE_REDIS_URL);assert.equal(options.redirect,'error');
  const command=JSON.parse(options.body);
  assert.equal(command[0],'EVAL');assert.equal(command[2],3);
  assert.equal(command[3],'euroblend:concierge:2026-12-01');
  assert.match(command[4],new RegExp('^euroblend:concierge:client:2026-12-01:'+scope+'$'));
  assert.match(command[5],new RegExp('^euroblend:concierge:minute:[0-9]+:'+scope+'$'));
  assert.deepEqual(command.slice(6),[50,20,4]);
  return {ok:true,json:async()=>({result:1})};
 },scope,now);
 assert.equal(accepted,true);assert.equal(calls,1);
});

test('quota failure, absent identity, unsafe endpoints and invalid caps never allow a model call',async()=>{
 for(const result of [0,2,-1,'1',true,null,undefined])assert.equal(await reserveQuota(env,async()=>({ok:true,json:async()=>({result})}),scope,now),false);
 assert.equal(await reserveQuota(env,async()=>({ok:true,json:async()=>({result:1,error:'failed'})}),scope,now),false);
 assert.equal(await reserveQuota(env,async()=>{throw new Error('timeout')},scope,now),false);
 assert.equal(await reserveQuota(env,never,null,now),false);
 assert.equal(await reserveQuota(env,never,'raw-client-ip',now),false);
 const invalid=[
  {CONCIERGE_DAILY_LIMIT:'0'},{CONCIERGE_DAILY_LIMIT:'1.5'},{CONCIERGE_CLIENT_DAILY_LIMIT:'101'},{CONCIERGE_CLIENT_MINUTE_LIMIT:'11'},
  {CONCIERGE_REDIS_URL:'not a URL'},{CONCIERGE_REDIS_URL:'http://example.upstash.io'},{CONCIERGE_REDIS_URL:'https://example.upstash.io.evil.test'},
  {CONCIERGE_REDIS_URL:'https://secret@example.upstash.io'},{CONCIERGE_REDIS_URL:'https://example.upstash.io/redirect'},
  {CONCIERGE_REDIS_URL:'https://example.upstash.io?token=bad'},{CONCIERGE_REDIS_URL:'https://example.upstash.io:8443'},{CONCIERGE_REDIS_TOKEN:''}
 ];
 for(const override of invalid)assert.equal(await reserveQuota({...env,...override},never,scope,now),false);
 let calls=0;
 const fallback=await resolve('Can you suggest something?','en',env,async()=>{calls++;return {ok:true,json:async()=>({result:0})}}, {},scope,now);
 assert.equal(fallback.mode,'guide');assert.equal(calls,1);
});

test('rate identity trusts platform IP only, rotates daily and normalizes IPv6 networks',()=>{
 const vercel={...env,VERCEL:'1'};
 const req={headers:{'x-vercel-forwarded-for':'192.0.2.10','x-forwarded-for':'203.0.113.8'},socket:{remoteAddress:'127.0.0.1'}};
 const id=clientIdentity(req,vercel,now);
 assert.match(id,/^[a-f0-9]{64}$/);assert.ok(!id.includes('192.0.2.10'));
 assert.equal(clientIdentity({...req,headers:{...req.headers,'x-forwarded-for':'203.0.113.99'}},vercel,now),id);
 assert.notEqual(clientIdentity(req,vercel,new Date('2026-12-02T09:15:00Z')),id);
 assert.equal(clientIdentity({headers:{'x-forwarded-for':'192.0.2.10'},socket:req.socket},vercel,now),null);
 assert.equal(clientIdentity({headers:req.headers},env,now),null);
 assert.equal(clientIdentity({headers:{'x-vercel-forwarded-for':'not an IP'}},vercel,now),null);
 assert.equal(clientIdentity({headers:{'x-vercel-forwarded-for':'fe80::1%eth0'}},vercel,now),null);
 const ipv6=address=>clientIdentity({headers:{'x-vercel-forwarded-for':address}},vercel,now);
 assert.equal(ipv6('2001:db8:1234:5678::1'),ipv6('2001:0db8:1234:5678:0000:0000:0000:ffff'));
 assert.notEqual(ipv6('2001:db8:1234:5678::1'),ipv6('2001:db8:1234:5679::1'));
 assert.equal(ipv6('::ffff:192.0.2.10'),id);
 assert.equal(ipv6('::ffff:c000:20a'),id);
});

test('message validation bounds text and discards unapproved context fields',()=>{
 for(const body of [null,[],{}, {message:''},{message:' '},{message:'a'.repeat(601)},{message:3},{message:'hello\u0000world'}])assert.equal(validate(body),null);
 assert.deepEqual(validate({message:' hi ',language:'fil'}),{message:'hi',lang:'fil'});
 assert.equal(validate({message:'あ'.repeat(600)}).message.length,600);
 assert.equal(validate({message:'hello',language:'other'}).lang,'en');
 assert.deepEqual(validate({message:'hi',context:{product:'Vanilla Latte',topic:'price',address:'private'}}).context,{product:'Vanilla Latte',topic:'price'});
});

async function request(overrides={}){
 const req={method:'POST',headers:{'content-type':'application/json',host:'euroblend.example',origin:'https://euroblend.example'},body:{message:'hi'},socket:{remoteAddress:'192.0.2.10'},...overrides};
 const res={headers:{},statusCode:0,setHeader(name,value){this.headers[name]=value},status(value){this.statusCode=value;return this},json(value){this.body=value;return this}};
 await handler(req,res);return res;
}
test('HTTP boundary enforces method, JSON, origin and actual payload size',async()=>{
 const good=await request();assert.equal(good.statusCode,200);assert.equal(good.body.mode,'guide');assert.equal(good.headers['Cache-Control'],'no-store');
 const wrongMethod=await request({method:'GET'});assert.equal(wrongMethod.statusCode,405);assert.equal(wrongMethod.headers.Allow,'POST');
 assert.equal((await request({headers:{'content-type':'text/plain'}})).statusCode,415);
 assert.equal((await request({headers:{'content-type':'application/jsonp'}})).statusCode,415);
 assert.equal((await request({body:'{broken JSON'})).statusCode,400);
 assert.equal((await request({body:{message:'a'.repeat(601)}})).statusCode,400);
 assert.equal((await request({headers:{'content-type':'application/json',host:'euroblend.example',origin:'https://evil.example'}})).statusCode,403);
 assert.equal((await request({headers:{'content-type':'application/json','content-length':'9999'}})).statusCode,413);
 assert.equal((await request({headers:{'content-type':'application/json','content-length':'NaN'}})).statusCode,400);
 assert.equal((await request({headers:{'content-type':'application/json','content-length':'-1'}})).statusCode,400);
 assert.equal((await request({body:{message:'hi',ignored:'x'.repeat(5000)}})).statusCode,413);
 assert.equal((await request({headers:{'content-type':'application/json','content-length':'10'},body:{message:'hi',context:{junk:'x'.repeat(5000)}}})).statusCode,413);
 assert.equal((await request({body:' '.repeat(4100)+'{"message":"hi"}'})).statusCode,413);
});

test('the actual Lua reservation enforces all caps before changing any counters',t=>{
 // Execute the production Lua against a tiny Redis-command fixture. This catches
 // script syntax/ordering mistakes without accessing any external quota store.
 const {spawnSync}=require('node:child_process');
 const check=spawnSync('python3',['-c',String.raw`
import ctypes, ctypes.util, json, sys
library=ctypes.util.find_library('lua5.4') or ctypes.util.find_library('lua5.3')
if not library:
    print('A local Lua library is unavailable'); sys.exit(77)
script=json.load(sys.stdin)['script']
lib=ctypes.CDLL(library)
lib.luaL_newstate.restype=ctypes.c_void_p
lib.luaL_openlibs.argtypes=[ctypes.c_void_p]
lib.luaL_loadstring.argtypes=[ctypes.c_void_p,ctypes.c_char_p]
lib.luaL_loadstring.restype=ctypes.c_int
lib.lua_pcallk.argtypes=[ctypes.c_void_p,ctypes.c_int,ctypes.c_int,ctypes.c_int,ctypes.c_longlong,ctypes.c_void_p]
lib.lua_pcallk.restype=ctypes.c_int
lib.lua_tolstring.argtypes=[ctypes.c_void_p,ctypes.c_int,ctypes.POINTER(ctypes.c_size_t)]
lib.lua_tolstring.restype=ctypes.c_char_p
lib.lua_close.argtypes=[ctypes.c_void_p]
setup='''
local values,expiry={},{}
local writes=0
redis={call=function(command,key,value)
 if command=='GET' then return values[key] end
 if command=='INCR' then values[key]=(values[key] or 0)+1;writes=writes+1;return values[key] end
 if command=='EXPIRE' then expiry[key]=value;writes=writes+1;return 1 end
 error('Unexpected Redis command: '..command)
end}
local function reserve(keys,limits)
 KEYS=keys;ARGV=limits
 return (function()
'''
checks='''
 end)()
end
local function expect(actual,expected,reason) assert(actual==expected,reason) end
local limits={3,2,1}
expect(reserve({'global','client-a','minute-a-1'},limits),1,'initial reservation')
expect(values.global,1,'shared counter')
expect(expiry.global,172800,'shared expiry')
expect(expiry['client-a'],172800,'daily client expiry')
expect(expiry['minute-a-1'],120,'burst expiry')
local before=writes
expect(reserve({'global','client-a','minute-a-1'},limits),0,'burst blocked')
expect(writes,before,'blocked burst must not consume global quota')
expect(reserve({'global','client-a','minute-a-2'},limits),1,'new minute allowed')
before=writes
expect(reserve({'global','client-a','minute-a-3'},limits),0,'client daily blocked')
expect(writes,before,'daily rejection is side-effect free')
expect(reserve({'global','client-b','minute-b-1'},limits),1,'another client allowed')
before=writes
expect(reserve({'global','client-c','minute-c-1'},limits),0,'global blocked')
expect(writes,before,'global rejection is side-effect free')
expect(values.global,3,'global cap stays exact')
for _,invalid in ipairs({'bad',-1,1.5}) do
 values.bad=invalid;before=writes
 expect(reserve({'bad','client-z','minute-z'},{50,20,4}),0,'corrupt counter fails closed')
 expect(writes,before,'corrupt counter cannot cause writes')
end
local accepted=0
for i=1,100 do accepted=accepted+reserve({'stress','client-stress','minute-stress'},{50,20,4}) end
expect(accepted,4,'burst cap exact under repeated reservations')
expect(values.stress,4,'blocked callers cannot drain shared budget')
'''
state=lib.luaL_newstate()
try:
    lib.luaL_openlibs(state)
    status=lib.luaL_loadstring(state,(setup+script+checks).encode())
    if status==0: status=lib.lua_pcallk(state,0,0,0,0,None)
    if status:
        error=lib.lua_tolstring(state,-1,None)
        print(error.decode() if error else 'Lua failed'); sys.exit(1)
finally:
    lib.lua_close(state)
`],{input:JSON.stringify({script:handler.limitScript}),encoding:'utf8',timeout:10000});
 if(check.status===77||check.error?.code==='ENOENT'){
  if(process.env.CI_REQUIRE_LUA==='1')assert.fail('CI requires Python and a working Lua interpreter for the quota reservation test');
  t.skip('Optional local Lua interpreter is unavailable');return;
 }
 assert.equal(check.status,0,check.stderr||check.stdout||String(check.error));
});

const supabaseEnv=Object.freeze({CONCIERGE_AI_ENABLED:'true',GEMINI_API_KEY:'test-provider-key',GEMINI_MODEL:'gemini-3-flash-preview',CONCIERGE_DAILY_LIMIT:'20',CONCIERGE_CLIENT_DAILY_LIMIT:'4',CONCIERGE_CLIENT_MINUTE_LIMIT:'2',CONCIERGE_QUOTA_SUPABASE_URL:'https://abcdefghijklmnopqrst.supabase.co',CONCIERGE_QUOTA_SUPABASE_KEY:'public-project-key-for-tests',CONCIERGE_QUOTA_TOKEN:'t'.repeat(43)});
test('Supabase quota backend sends only digests and limits to the reservation RPC and fails closed',async()=>{
 let seen;
 const accepted=await reserveQuota(supabaseEnv,async(url,options)=>{
  seen={url,options,body:JSON.parse(options.body)};return {ok:true,json:async()=>true};
 },scope,now);
 assert.equal(accepted,true);
 assert.equal(seen.url,'https://abcdefghijklmnopqrst.supabase.co/rest/v1/rpc/euroblend_concierge_reserve');
 assert.equal(seen.options.redirect,'error');assert.equal(seen.options.method,'POST');
 assert.deepEqual(Object.keys(seen.body).sort(),['p_client','p_client_daily','p_client_minute','p_daily','p_token']);
 assert.deepEqual([seen.body.p_client,seen.body.p_daily,seen.body.p_client_daily,seen.body.p_client_minute],[scope,20,4,2]);
 for(const result of [false,1,'true',null,{result:1},[true]])assert.equal(await reserveQuota(supabaseEnv,async()=>({ok:true,json:async()=>result}),scope,now),false);
 assert.equal(await reserveQuota(supabaseEnv,async()=>({ok:false,status:401,json:async()=>true}),scope,now),false);
 assert.equal(await reserveQuota(supabaseEnv,async()=>{throw new Error('timeout')},scope,now),false);
 assert.equal(await reserveQuota(supabaseEnv,async()=>({ok:true,json:async()=>{throw new SyntaxError('bad')}}),scope,now),false);
 for(const override of [
  {CONCIERGE_QUOTA_SUPABASE_URL:'http://abcdefghijklmnopqrst.supabase.co'},{CONCIERGE_QUOTA_SUPABASE_URL:'https://abcdefghijklmnopqrst.supabase.co.evil.test'},
  {CONCIERGE_QUOTA_SUPABASE_URL:'https://evil.example'},{CONCIERGE_QUOTA_SUPABASE_URL:'https://abcdefghijklmnopqrst.supabase.co/rest'},
  {CONCIERGE_QUOTA_SUPABASE_URL:'https://user@abcdefghijklmnopqrst.supabase.co'},{CONCIERGE_QUOTA_TOKEN:'short'},{CONCIERGE_QUOTA_TOKEN:undefined},
  {CONCIERGE_QUOTA_SUPABASE_KEY:''},{CONCIERGE_QUOTA_SUPABASE_KEY:'bad key with spaces and more'},
  // Configuring both backends is ambiguous and must fail closed.
  {CONCIERGE_REDIS_URL:'https://example.upstash.io',CONCIERGE_REDIS_TOKEN:'x'}
 ])assert.equal(await reserveQuota({...supabaseEnv,...override},never,scope,now),false,JSON.stringify(override));
 assert.equal(await reserveQuota(supabaseEnv,never,'raw-client-ip',now),false);
});

test('Supabase-backed identity is a keyed daily digest and AI routing uses minimal thinking for Gemini 3',async()=>{
 const vercel={...supabaseEnv,VERCEL:'1'},req={headers:{'x-vercel-forwarded-for':'198.51.100.7'}};
 const id=clientIdentity(req,vercel,now);
 assert.match(id,/^[a-f0-9]{64}$/);assert.doesNotMatch(id,/198/);
 assert.notEqual(clientIdentity(req,{...vercel,CONCIERGE_QUOTA_TOKEN:'u'.repeat(43)},now),id);
 assert.equal(clientIdentity(req,{...vercel,CONCIERGE_QUOTA_TOKEN:''},now),null);
 assert.deepEqual(handler.thinkingFor('gemini-3-flash-preview'),{thinkingConfig:{thinkingLevel:'minimal'}});
 assert.deepEqual(handler.thinkingFor('gemini-test'),{});
 const outbound=[];
 const fetcher=async(url,options)=>{
  outbound.push({url,body:JSON.parse(options.body)});
  if(url.includes('supabase.co'))return {ok:true,json:async()=>true};
  return {ok:true,json:async()=>providerReply({topics:['trade'],productKey:'none'})};
 };
 const result=await resolve('Can I offer this to my customers?','en',supabaseEnv,fetcher,{},scope,now);
 assert.equal(result.mode,'ai');assert.deepEqual(result.topics,['trade']);
 assert.equal(outbound.length,2);assert.ok(outbound[0].url.includes('supabase.co'));
 const gemini=outbound[1].body;
 assert.deepEqual(gemini.generationConfig.thinkingConfig,{thinkingLevel:'minimal'});
 assert.equal(gemini.generationConfig.maxOutputTokens,128);
 assert.doesNotMatch(JSON.stringify(gemini),/offer this to my customers/i);
 // A denied reservation never reaches the provider.
 const calls=[];
 const denied=await resolve('Can I offer this to my customers?','en',supabaseEnv,async url=>{calls.push(url);return {ok:true,json:async()=>false}},{},scope,now);
 assert.equal(denied.mode,'guide');assert.equal(calls.length,1);assert.ok(calls[0].includes('supabase.co'));
});

test('a plain suggestion request is routed to the local recommendation template',async()=>{
 const sent=[];
 const fetcher=async(url,options)=>{
  if(url.includes('supabase.co'))return {ok:true,json:async()=>true};
  sent.push(JSON.parse(options.body));
  return {ok:true,json:async()=>providerReply({topics:['recommend'],productKey:'none'})};
 };
 const ai=await resolve('Can you suggest something?','en',supabaseEnv,fetcher,{},scope,now);
 const guide=await resolve('Can you suggest something?','en',{},never,{},scope,now);
 assert.equal(ai.mode,'ai');assert.deepEqual(ai.topics,['recommend']);
 assert.equal(guide.mode,'guide');assert.deepEqual(guide.topics,['recommend']);
 assert.equal(ai.reply,guide.reply,'the reply is the same approved local template');
 assert.match(sent[0].systemInstruction.parts[0].text,/discovery signal\) also needs recommend/);
 assert.deepEqual(JSON.parse(sent[0].contents[0].parts[0].text).signals,['discovery']);
 assert.doesNotMatch(JSON.stringify(sent[0]),/suggest something/i);
});

const proxyEnv=Object.freeze({...supabaseEnv,GEMINI_API_KEY:undefined,CONCIERGE_GEMINI_PROXY:'supabase'});
const proxyBase=(()=>{const e={...proxyEnv};delete e.GEMINI_API_KEY;return Object.freeze(e)})();
test('Supabase proxy mode keeps the key in Vault: one RPC, minimized request, strict validation',async()=>{
 const calls=[];
 const ok=body=>async(url,options)=>{calls.push({url,body:JSON.parse(options.body),headers:options.headers});return {ok:true,json:async()=>body}};
 const good={reserved:true,status:200,body:providerReply({topics:['trade'],productKey:'none'})};
 const result=await resolve('Can I offer this to my customers?','en',proxyBase,ok(good),{},scope,now);
 assert.equal(result.mode,'ai');assert.deepEqual(result.topics,['trade']);
 assert.equal(calls.length,1,'no separate reservation and no direct provider call');
 assert.equal(calls[0].url,'https://abcdefghijklmnopqrst.supabase.co/rest/v1/rpc/euroblend_concierge_route');
 assert.deepEqual(Object.keys(calls[0].body).sort(),['p_client','p_client_daily','p_client_minute','p_daily','p_model','p_request','p_token']);
 assert.equal(calls[0].body.p_model,'gemini-3-flash-preview');
 assert.doesNotMatch(JSON.stringify(calls[0]),/offer this to my customers|x-goog-api-key|generativelanguage/i);
 assert.deepEqual(Object.keys(calls[0].body.p_request).sort(),['contents','generationConfig','systemInstruction']);
 // Every non-success shape fails closed to guide mode.
 const bad=[{reserved:false},{reserved:true,status:503,error:'provider_error'},{reserved:true,status:0,error:'provider_unavailable'},{reserved:'true',status:200,body:good.body},{reserved:true,status:200},null,[good],true,
  {reserved:true,status:200,body:providerReply({topics:['trade'],productKey:'none',reply:'Buy now!'})},
  {reserved:true,status:200,body:providerReply({topics:['price'],productKey:'none'})},
  {reserved:true,status:200,body:providerReply('not json')},
  {reserved:true,status:200,body:{candidates:[{finishReason:'MAX_TOKENS',content:{parts:[{text:'{"topics":["trade"],"productKey":"none"}'}]}}]}}];
 for(const body of bad)assert.equal((await resolve('Can I offer this to my customers?','en',proxyBase,ok(body),{},scope,now)).mode,'guide',JSON.stringify(body));
 assert.equal((await resolve('Can I offer this to my customers?','en',proxyBase,async()=>({ok:false,status:500,json:async()=>good}),{},scope,now)).mode,'guide');
 assert.equal((await resolve('Can I offer this to my customers?','en',proxyBase,async()=>{throw new Error('timeout')},{},scope,now)).mode,'guide');
 // Misconfiguration fails closed without any outbound request.
 for(const config of [{...proxyBase,GEMINI_API_KEY:'also-a-key'},{...proxyBase,CONCIERGE_GEMINI_PROXY:'other'},{...proxyBase,CONCIERGE_QUOTA_TOKEN:''},{...proxyBase,CONCIERGE_QUOTA_SUPABASE_URL:'https://evil.example'},{...proxyBase,CONCIERGE_REDIS_URL:'https://example.upstash.io',CONCIERGE_REDIS_TOKEN:'x'},{...proxyBase,CONCIERGE_AI_ENABLED:'false'}])
  assert.equal((await resolve('Can I offer this to my customers?','en',config,never,{},scope,now)).mode,'guide');
 assert.equal((await resolve('Can I offer this to my customers?','en',proxyBase,never,{},null,now)).mode,'guide','no client identity, no call');
 // Factual, price and health questions never reach the proxy.
 for(const q of ['What is the price?','Safe ba ito sa buntis?','Does it contain real ube?','Light Lavender.'])assert.equal((await resolve(q,'en',proxyBase,never,{},scope,now)).mode,'guide');
});
