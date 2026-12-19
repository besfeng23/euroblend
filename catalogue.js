(function(root,factory){
 'use strict';
 const catalogue=factory();
 if(typeof module==='object'&&module.exports)module.exports=catalogue;
 else root.EuroblendCatalogue=catalogue;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 // Single source of truth mirrored from catalog.config.json (verified in scripts/brand-check.mjs).
 // Canonical public names. Legacy names are input aliases only, never extra variants.
 // A product name is not evidence of ingredients, taste, nutrition or availability.
 const config=(typeof require==='function'&&typeof module==='object'&&module.exports)
  ?require('./catalog.config.json')
  :{"version":"2026-12-19","site":{"origin":"https://drinkeuroblend.com","brandName":"Euro Blend","alternateName":"Euroblend","collectionName":"The Ube Collection","tagline":"The art of ube.","location":"Parañaque, Metro Manila, Philippines","shareImage":"/euroblend-share.png?v=2","shareImagePath":"/euroblend-share.png","shareImageWidth":1200,"shareImageHeight":630,"resellerPitchCard":"/reseller-pitch-card.png"},"channels":{"whatsappNumber":"+63 968 182 7464","whatsappUrl":"https://wa.me/639681827464","whatsappRetailUrl":"https://wa.me/639681827464?text=Hi%20Euroblend!%20I%27d%20like%20to%20order%20retail%20packs.%20Please%20share%20current%20flavors%2C%20bundles%2C%20and%20prices.","whatsappResellerUrl":"https://wa.me/639681827464?text=Hi%20Euroblend!%20I%27m%20interested%20in%20becoming%20a%20reseller%20%2F%20wholesale%20partner.%20Please%20share%20starter%20packs%20and%20reseller%20terms.","messengerUrl":"https://m.me/61596273827792","facebookPageId":"61596273827792","facebookPageUrl":"https://www.facebook.com/profile.php?id=61596273827792","facebookShareUrl":"https://www.facebook.com/share/1deLJW2QHp/","phone":"+63 917 100 8669"},"packSpecNote":"Sachet net weight (25g vs 30g) and finalized SKU count pending owner confirmation; current pricing, MOQs, and reseller margins are confirmed directly via official enquiry channels.","groups":[{"key":"cafe","name":"The Café Collection","label":"The Café Collection"},{"key":"velvet","name":"Vanilla & Caramel","label":"Vanilla & Caramel"},{"key":"signature","name":"The Ube Collection","label":"The Ube Collection"},{"key":"milk","name":"Ube Milk","label":"Ube Milk"}],"products":[{"key":"macchiato","slug":"ube-macchiato","name":"Ube Macchiato","family":"cafe","eyebrow":"THE MACCHIATO EDIT","aliases":["Macchiato"],"image":"ube-macchiato","width":760},{"key":"criollo-cacao","slug":"ube-criollo-cacao","name":"Ube Criollo Cacao","family":"cafe","eyebrow":"THE CRIOLLO CACAO EDIT","aliases":["Ube Criollo","Criollo Cacao","Criollo","Cacao"],"image":"ube-criollo-cacao","width":760},{"key":"criollo-salted-caramel","slug":"ube-criollo-with-salted-caramel","name":"Ube Criollo with Salted Caramel","family":"cafe","eyebrow":"THE CRIOLLO CARAMEL EDIT","aliases":["Ube Criollo Salted Caramel","Criollo with Salted Caramel","Criollo Salted Caramel"],"image":"ube-criollo-salted-caramel","width":760},{"key":"salted-caramel","slug":"salted-caramel-latte","name":"Salted Caramel Latte","family":"velvet","eyebrow":"THE SALTED CARAMEL EDIT","aliases":["Ube Salted Caramel","Salted Caramel"]},{"key":"vanilla","slug":"vanilla-latte","name":"Vanilla Latte","family":"velvet","eyebrow":"THE VANILLA EDIT","aliases":["Ube Vanilla","Vanilla"]},{"key":"classic","slug":"classic-ube-latte","name":"Classic Ube Latte","family":"signature","eyebrow":"THE CLASSIC UBE EDIT","aliases":["Ube Classic","Classic Ube","Classic"]},{"key":"latte","slug":"deep-ube-latte","name":"Deep Ube Latte","family":"signature","eyebrow":"THE DEEP UBE EDIT","aliases":["Ube Latte","Deep Ube"],"image":"ube-latte","width":760},{"key":"milk","slug":"ube-milk","name":"Ube Milk","family":"milk","eyebrow":"THE UBE MILK EDIT","aliases":["Light Lavender"]}]};
 function photoPaths(stem){return Object.freeze({small:'/images/editorial-'+stem+'-480.webp',large:'/images/editorial-'+stem+'-800.webp'})}
 const site=Object.freeze({...config.site});
 const channels=Object.freeze({...config.channels});
 const packSpecNote=config.packSpecNote;
 const products=Object.freeze(config.products.map((product,index)=>Object.freeze({
  ...product,index,number:String(index+1).padStart(2,'0'),
  description:'The '+product.name+' variant in the Euro Blend collection.',
  aliases:Object.freeze([...product.aliases]),image:product.image||null,width:product.width||null,
  photos:product.image?Object.freeze({carton:photoPaths(product.image),sachet:photoPaths(product.image+'-sachet')}):null
 })));
 const groups=Object.freeze(config.groups.map(g=>Object.freeze({...g})));
 const byKey=Object.freeze(Object.fromEntries(products.map(product=>[product.key,product])));
 const bySlug=Object.freeze(Object.fromEntries(products.map(product=>[product.slug,product])));
 const names=Object.freeze(products.map(product=>product.name));
 const normalise=value=>String(value||'').normalize('NFKC').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
 const lookup=new Map(products.flatMap(product=>[product.key,product.slug,product.name,...product.aliases].map(alias=>[normalise(alias),product])));
 function findProduct(value){return typeof value==='string'?lookup.get(normalise(value))||null:null}
 return Object.freeze({version:1,approvedAt:'2026-11-29',site,channels,packSpecNote,products,groups,byKey,bySlug,names,findProduct});
});
