'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const crypto=require('node:crypto');
const catalogue=require('../catalogue.js');
const root=path.join(__dirname,'..');
const read=file=>fs.readFileSync(path.join(root,file),'utf8');
const pages=['index.html','links.html','trade.html','privacy.html','trade-sheet.html','404.html',...catalogue.products.map(p=>'products/'+p.slug+'.html')];
test('product links resolve to factual, independently shareable pages',()=>{
 const sitemap=read('sitemap.xml');
 for(const p of catalogue.products){
  const html=read('products/'+p.slug+'.html');
  assert.ok(html.includes('<h1>'+p.name+'</h1>'),p.name);
  assert.ok(html.includes('https://drinkeuroblend.com/products/'+p.slug));
  const schema=JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1]);
  assert.equal(schema.name,p.name);assert.equal(schema['@type'],'Product');
  for(const field of ['offers','aggregateRating','nutrition','hasCertification'])assert.ok(!(field in schema));
  assert.ok(html.includes('/?flavor='+p.key+'#enquiries'));
  assert.ok(sitemap.includes('/products/'+p.slug+'</loc>'));
 }
 assert.equal((sitemap.match(/<url>/g)||[]).length,13);
});
test('every local published link, asset and fragment resolves',()=>{
 for(const file of pages){
  const html=read(file);
  for(const m of html.matchAll(/\b(?:src|href|poster)="([^"]+)"/g)){
   const value=m[1].replaceAll('&amp;','&');
   if(/^(?:https?:|tel:|data:)/.test(value))continue;
   // Skip Vercel-provided runtime resources
   if(value.startsWith('/_vercel/'))continue;
   const parsed=new URL(value,'https://drinkeuroblend.com/'+file);
   const pathname=decodeURIComponent(parsed.pathname);
   let destination=pathname==='/'?'index.html':pathname.slice(1);
   if(!path.extname(destination))destination+='.html';
   assert.ok(fs.existsSync(path.join(root,destination)),file+' -> '+value);
   if(parsed.hash&&destination.endsWith('.html')){
    if(parsed.hash.startsWith('#flavor='))continue;
    assert.ok(read(destination).includes('id="'+parsed.hash.slice(1)+'"'),file+' -> missing fragment '+value);
   }
  }
 }
});
test('CSP permits exact structured data but no arbitrary inline scripts or remote execution',()=>{
 const config=JSON.parse(read('vercel.json'));
 const csp=config.headers.find(h=>h.source==='/(.*)').headers.find(h=>h.key==='Content-Security-Policy').value;
 assert.ok(csp.includes("frame-ancestors 'none'"));assert.ok(csp.includes("object-src 'none'"));
 assert.ok(!csp.includes("'unsafe-inline'"));assert.ok(!csp.includes("'unsafe-eval'"));
 assert.ok(csp.includes("connect-src 'self'"));
 for(const file of pages)for(const m of read(file).matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)){
  if(/\bsrc=/.test(m[1])||!m[2].trim())continue;
  const isJsonLd=m[1].includes('application/ld+json');
  const isSpeedInsights=m[2].includes('window.si') || m[2].includes('window.siq');
  assert.ok(isJsonLd || isSpeedInsights,'Unexpected inline script type in '+file);
  assert.ok(csp.includes("'sha256-"+crypto.createHash('sha256').update(m[2]).digest('base64')+"'"));
 }
});
function analytics({hostname='drinkeuroblend.com',doNotTrack,globalPrivacyControl}={}){
 const appended=[],calls=[];
 const context={window:{EuroblendCatalogue:catalogue,va:(...args)=>calls.push(args)},location:{hostname,origin:'https://'+hostname},navigator:{doNotTrack,globalPrivacyControl},document:{head:{appendChild:v=>appended.push(v)},createElement:()=>({})},URL,Set};
 vm.runInNewContext(read('analytics.js'),context);
 return {...context,appended,calls};
}
test('analytics strips private URL content, excludes unknown paths and respects privacy choices',()=>{
 const a=analytics();assert.equal(a.appended.length,1);
 const before=a.calls.find(c=>c[0]==='beforeSend')[1];
 assert.equal(before({type:'pageview',url:'https://drinkeuroblend.com/?email=private@example.com#address'}).url,'https://drinkeuroblend.com/');
 assert.equal(before({type:'pageview',url:'https://drinkeuroblend.com/products/vanilla-latte?token=private'}).url,'https://drinkeuroblend.com/products/vanilla-latte');
 assert.equal(before({type:'pageview',url:'https://drinkeuroblend.com/customer-private-name'}),null);
 assert.equal(before({type:'event',url:'https://drinkeuroblend.com/'}),null);
 assert.equal(a.window.EuroblendAnalytics.track('message_copy',{flavor:'milk',email:'private'}),false);
 assert.equal(analytics({hostname:'preview.vercel.app'}).appended.length,0);
 assert.equal(analytics({doNotTrack:'1'}).appended.length,0);
 assert.equal(analytics({globalPrivacyControl:true}).appended.length,0);
});
test('website media fits delivery budgets without changing supplied master',()=>{
 assert.ok(fs.statSync(path.join(root,'videos/euroblend-hero.mp4')).size<1000000);
 assert.ok(fs.statSync(path.join(root,'videos/euroblend-web.mp4')).size<2000000);
 assert.equal(fs.statSync(path.join(root,'videos/euroblend-clean.mp4')).size,7931782);
 const html=read('index.html');assert.ok(!/\bautoplay\b/.test(html));
 assert.ok(html.indexOf('class="flavor-rail')<html.indexOf('class="editorial-look__photos"'));
});
test('CI and deployment use the same Node major and do not claim anonymous gateway proof',()=>{
 const pkg=JSON.parse(read('package.json'));
 assert.equal(pkg.engines.node,'24.x');assert.ok(read('.github/workflows/euroblend-checks.yml').includes("node-version: '24'"));
 assert.ok(!fs.existsSync(path.join(root,'.github/workflows/concierge-vault-probe.yml')));
 assert.ok(read('.github/workflows/euroblend-checks.yml').includes('git diff --exit-code'));
});
test('production output excludes internal source, records and original film masters',()=>{
 const config=JSON.parse(read('vercel.json'));assert.equal(config.outputDirectory,'dist');
 for(const file of ['README.md','package.json','scripts','docs','api','videos/euroblend-clean.mp4','videos/euroblend-film.mp4','videos/MEDIA-NOTES.md'])assert.ok(!fs.existsSync(path.join(root,'dist',file)),file+' must not be served statically');
 for(const file of [...pages,'catalog.config.json','catalogue.js','links.css','euroblend-share.png','reseller-pitch-card.png','concierge-knowledge.js','videos/euroblend-web.mp4'])assert.ok(fs.existsSync(path.join(root,'dist',file)),file+' missing from output');
});

test('vercel.json 301-redirects legacy vercel.app hosts to drinkeuroblend.com',()=>{
 const config=JSON.parse(read('vercel.json'));
 const redirs=config.redirects||[];
 const legacy=redirs.find(r=>r.has?.some(h=>h.type==='host'&&h.value==='euroblend.vercel.app'));
 assert.ok(legacy,'missing euroblend.vercel.app redirect');
 assert.equal(legacy.destination,'https://drinkeuroblend.com/');
 assert.equal(legacy.statusCode,301);
});
