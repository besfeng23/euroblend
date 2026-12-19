import {readFileSync,existsSync} from 'node:fs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const catalogue=require('../catalogue.js');
const problems=[];
const expected=['Ube Macchiato','Ube Criollo Cacao','Ube Criollo with Salted Caramel','Salted Caramel Latte','Vanilla Latte','Classic Ube Latte','Deep Ube Latte','Ube Milk'];
const same=(label,a,b)=>{if(JSON.stringify(a)!==JSON.stringify(b))problems.push(label+': approved lineup mismatch')};
same('catalogue',catalogue.names,expected);
const cfg=JSON.parse(readFileSync('catalog.config.json','utf8'));
same('catalog.config.json',cfg.products.map(p=>p.name),expected);
if(catalogue.site?.origin!=='https://drinkeuroblend.com')problems.push('catalogue.site.origin must be https://drinkeuroblend.com');
if(catalogue.products.length!==8||new Set(catalogue.products.map(p=>p.key)).size!==8||new Set(catalogue.products.map(p=>p.slug)).size!==8)problems.push('Catalogue must have exactly eight unique variants');
const retired=new RegExp('\\b'+[1,0,6,4].join('')+'\\b');
const misspelled=['cro','illo'].join('');
const publicFiles=['index.html','links.html','links.css','trade.html','script.js','concierge.js','concierge.css','style.css','flagship.css','pages.css','pages.js','analytics.js','privacy.html','trade-sheet.html','404.html','site.webmanifest','sitemap.xml',...catalogue.products.map(p=>'products/'+p.slug+'.html')];
for(const file of publicFiles){
 if(!existsSync(file)){problems.push(file+': missing');continue}
 const source=readFileSync(file,'utf8');
 if(retired.test(source))problems.push(file+': retired brand prefix');
 if(source.toLowerCase().includes(misspelled))problems.push(file+': incorrect Criollo spelling');
 if(/(?:https?:\/\/)?(?:www\.)?\beuroblend\.com\b/i.test(source))problems.push(file+': unrelated custom domain');
 if(source.includes('mailto:'))problems.push(file+': unapproved email contact');
}
const home=readFileSync('index.html','utf8');
const trade=readFileSync('trade.html','utf8');
const script=readFileSync('script.js','utf8');
const rail=[...home.matchAll(/<button[^>]*class="flavor-rail__option[^>]*data-family="([^"]+)" data-index="(\d+)"[^>]*><span>(\d+)<\/span><strong>([^<]+)<\/strong><\/button>/g)];
same('home selector',rail.map(m=>[m[1],Number(m[2]),m[4]]),catalogue.products.map(p=>[p.family,p.index,p.name]));
const list=JSON.parse(home.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)?.[1]||'{}')['@graph']?.find(item=>item['@type']==='ItemList');
same('home structured data',list?.itemListElement?.map(p=>p.name),expected);
if(list?.numberOfItems!==8)problems.push('Structured data must identify eight products');
const tradeBlock=trade.match(/<div class="trade-list">([\s\S]*?)<\/div>/)?.[1]||'';
same('trade catalogue',[...tradeBlock.matchAll(/<strong>([^<]+)<\/strong>/g)].map(m=>m[1]),expected);
for(const page of [home,trade]){
 if(page.indexOf('src="/catalogue.js"')>page.indexOf('src="/analytics.js"'))problems.push('Catalogue must load before analytics');
 if(!page.includes('/privacy'))problems.push('Public privacy link missing');
}
if(!script.includes('EuroblendCatalogue'))problems.push('Storefront must use shared catalogue');
if(!home.includes('id="flavor-identity"'))problems.push('Truthful image fallback missing');
if(!script.includes('prefers-reduced-motion: reduce')||!script.includes('saveData'))problems.push('Motion/data preferences missing');
if(/\$\([^\n]+?\)\.forEach\(/.test(script.replace(/\$\$/g,'__all__')))problems.push('Single-element selector used as a collection');
for(const product of catalogue.products){for(const view of Object.values(product.photos||{}))for(const src of Object.values(view))if(!existsSync('.'+src))problems.push(src+': missing verified image');}
if(problems.length){console.error(problems.join('\n'));process.exit(1)}
console.log('Approved eight-product catalogue, published names, contact, domain and motion guards passed.');
