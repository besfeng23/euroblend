(() => {
 'use strict';
 document.querySelector('[data-print-sheet]')?.addEventListener('click',()=>window.print());
 document.querySelectorAll('[data-product-enquiry]').forEach(link=>link.addEventListener('click',()=>{
  window.EuroblendAnalytics?.track('enquiry_start',{flavor:link.dataset.productEnquiry,goal:link.dataset.goal||'personal'});
 }));
})();
