(() => {
 'use strict';
 // Hobby page views are capped by Vercel. Paid custom events stay disabled.
 const production=location.hostname==='drinkeuroblend.com'||location.hostname==='euroblend.vercel.app';
 const customEventsEnabled=false;
 const allowedEvents=new Set(['product_select','enquiry_start','message_copy','message_share','contact_open','concierge_open']);
 const catalogue=window.EuroblendCatalogue;
 const paths=new Set(['/','/links','/trade','/privacy','/trade-sheet',...(catalogue?.products||[]).map(p=>'/products/'+p.slug)]);
 function cleanEvent(event){
  try{
   const url=new URL(event.url,location.origin);
   if(url.origin!==location.origin||!paths.has(url.pathname)||event.type==='event'&&!customEventsEnabled)return null;
   return {...event,url:url.origin+url.pathname};
  }catch{return null}
 }
 function track(name,properties={}){
  if(!production||!customEventsEnabled||!allowedEvents.has(name)||navigator.doNotTrack==='1'||navigator.globalPrivacyControl)return false;
  const data={};
  if(catalogue?.byKey[properties.flavor])data.flavor=properties.flavor;
  if(['personal','business'].includes(properties.goal))data.goal=properties.goal;
  window.va?.('event',{name,data});
  return true;
 }
 window.EuroblendAnalytics=Object.freeze({track,customEventsEnabled});
 if(!production||navigator.doNotTrack==='1'||navigator.globalPrivacyControl)return;
 window.va=window.va||function(){(window.vaq=window.vaq||[]).push(arguments)};
 window.va('beforeSend',cleanEvent);
 const script=document.createElement('script');
 script.src='/_vercel/insights/script.js';script.defer=true;
 document.head.appendChild(script);
})();
