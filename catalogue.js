(function(root,factory){
 'use strict';
 const catalogue=factory();
 if(typeof module==='object'&&module.exports)module.exports=catalogue;
 else root.EuroblendCatalogue=catalogue;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 // Canonical public names. Legacy names are input aliases only, never extra variants.
 // A product name is not evidence of ingredients, taste, nutrition or availability.
 const definitions=[
  {key:'macchiato',slug:'ube-macchiato',name:'Ube Macchiato',family:'cafe',eyebrow:'THE MACCHIATO EDIT',aliases:['Macchiato'],image:'ube-macchiato',width:760},
  {key:'criollo-cacao',slug:'ube-criollo-cacao',name:'Ube Criollo Cacao',family:'cafe',eyebrow:'THE CRIOLLO CACAO EDIT',aliases:['Ube Criollo','Criollo Cacao','Criollo','Cacao'],image:'ube-criollo-cacao',width:760},
  {key:'criollo-salted-caramel',slug:'ube-criollo-with-salted-caramel',name:'Ube Criollo with Salted Caramel',family:'cafe',eyebrow:'THE CRIOLLO CARAMEL EDIT',aliases:['Ube Criollo Salted Caramel','Criollo with Salted Caramel','Criollo Salted Caramel'],image:'ube-criollo-salted-caramel',width:760},
  {key:'salted-caramel',slug:'salted-caramel-latte',name:'Salted Caramel Latte',family:'velvet',eyebrow:'THE SALTED CARAMEL EDIT',aliases:['Ube Salted Caramel','Salted Caramel']},
  {key:'vanilla',slug:'vanilla-latte',name:'Vanilla Latte',family:'velvet',eyebrow:'THE VANILLA EDIT',aliases:['Ube Vanilla','Vanilla']},
  {key:'classic',slug:'classic-ube-latte',name:'Classic Ube Latte',family:'signature',eyebrow:'THE CLASSIC UBE EDIT',aliases:['Ube Classic','Classic Ube','Classic']},
  {key:'latte',slug:'deep-ube-latte',name:'Deep Ube Latte',family:'signature',eyebrow:'THE DEEP UBE EDIT',aliases:['Ube Latte','Deep Ube'],image:'ube-latte',width:760},
  {key:'milk',slug:'ube-milk',name:'Ube Milk',family:'milk',eyebrow:'THE UBE MILK EDIT',aliases:['Light Lavender']}
 ];
 function photoPaths(stem){return Object.freeze({small:'/images/editorial-'+stem+'-480.webp',large:'/images/editorial-'+stem+'-800.webp'})}
 const products=Object.freeze(definitions.map((product,index)=>Object.freeze({
  ...product,index,number:String(index+1).padStart(2,'0'),
  description:'The '+product.name+' variant in the Euro Blend collection.',
  aliases:Object.freeze(product.aliases),image:product.image||null,width:product.width||null,
  photos:product.image?Object.freeze({carton:photoPaths(product.image),sachet:photoPaths(product.image+'-sachet')}):null
 })));
 const groups=Object.freeze([
  Object.freeze({key:'cafe',name:'The Café Collection',label:'The Café Collection'}),
  Object.freeze({key:'velvet',name:'Vanilla & Caramel',label:'Vanilla & Caramel'}),
  Object.freeze({key:'signature',name:'The Ube Collection',label:'The Ube Collection'}),
  Object.freeze({key:'milk',name:'Ube Milk',label:'Ube Milk'})
 ]);
 const byKey=Object.freeze(Object.fromEntries(products.map(product=>[product.key,product])));
 const bySlug=Object.freeze(Object.fromEntries(products.map(product=>[product.slug,product])));
 const names=Object.freeze(products.map(product=>product.name));
 const normalise=value=>String(value||'').normalize('NFKC').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
 const lookup=new Map(products.flatMap(product=>[product.key,product.slug,product.name,...product.aliases].map(alias=>[normalise(alias),product])));
 function findProduct(value){return typeof value==='string'?lookup.get(normalise(value))||null:null}
 return Object.freeze({version:1,approvedAt:'2026-11-29',products,groups,byKey,bySlug,names,findProduct});
});
