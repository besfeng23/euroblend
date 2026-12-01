(function () {
'use strict';
const kb = window.EuroblendKnowledge;
if (!kb) return;
const catalogue = window.EuroblendCatalogue;
const track = (name, properties = {}) => { try { window.EuroblendAnalytics?.track(name, properties); } catch {} };
const root = document.createElement('div'); root.className = 'eb-concierge';
root.innerHTML = `<button class="eb-launch" type="button" aria-expanded="false" aria-controls="eb-panel"><span class="eb-launch-icon" aria-hidden="true">✳</span><span>Ask Euroblend<small>Product &amp; order guide</small></span></button>
<section id="eb-panel" class="eb-panel" role="dialog" aria-modal="false" aria-labelledby="eb-title" hidden>
 <header class="eb-head"><div class="eb-emblem"><img src="/euroblend-mark.svg" alt="" width="36" height="38"></div><div><strong id="eb-title">Euroblend Concierge</strong><small id="eb-mode">Product guide</small></div><button class="eb-close" type="button" aria-label="Close concierge">×</button></header>
 <div class="eb-body" tabindex="0" aria-label="Scroll conversation and language options">
  <div class="eb-language" role="group" aria-label="Answer language"><button type="button" data-lang="en" aria-pressed="true" lang="en">English</button><button type="button" data-lang="fil" aria-pressed="false" lang="fil">Filipino / Taglish</button><button class="eb-reset" type="button">Clear chat</button></div>
  <div class="eb-stream" role="log" aria-live="polite" aria-label="Conversation" aria-relevant="additions"></div>
  <div class="eb-suggestions" aria-label="Suggested questions"></div>
  <div class="eb-guidance"><p>Please keep personal and payment details out of chat.</p><a class="eb-human" href="/#enquiries">Prepare an enquiry for our team <span aria-hidden="true"><svg class="icon" aria-hidden="true" focusable="false" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7M7 7h10v10"/></svg></span></a></div>
 </div>
 <form class="eb-form"><label class="eb-sr" for="eb-question">Ask Euroblend a question</label><input id="eb-question" autocomplete="off" maxlength="600" placeholder="Ask about flavors, prices, orders…" required><button type="submit" aria-label="Send question"><svg class="icon" aria-hidden="true" focusable="false" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5m-6 6 6-6 6 6"/></svg></button></form>
 <div class="eb-footer"><span>Automated product guidance</span><a class="eb-privacy" href="/privacy">Privacy</a></div>
</section>`;
document.body.append(root);
const $ = selector => root.querySelector(selector);
const panel = $('.eb-panel'), launch = $('.eb-launch'), close = $('.eb-close');
const body = $('.eb-body'), stream = $('.eb-stream'), suggestions = $('.eb-suggestions');
const input = $('#eb-question'), form = $('.eb-form'), mode = $('#eb-mode'), send = form.querySelector('button');
let lang = 'en', busy = false, version = 0, lastAsked = 0, context = {}, activeRequest = null;
const texts = {
 en: {welcome: 'Hi! Welcome to Euroblend. Explore our eight flavors, prepare an order enquiry, or ask about hospitality and trade.', questions: ['Explore the flavors', 'Help me choose a flavor', 'Prices and ordering', 'Preparation and ingredients', 'Become a reseller'], placeholder: 'Ask about flavors, prices, orders…', working: 'Finding the right information…', guide: 'Product guide', ai: 'Assisted product guide', local: 'Product guide · offline', links: {collection: 'Explore collection', trade: 'Business enquiries', contact: 'Prepare my enquiry'}},
 fil: {welcome: 'Hi! Welcome sa Euroblend. Tingnan ang walong flavors, maghanda ng enquiry, o magtanong tungkol sa hospitality at trade.', questions: ['Ano ang mga variants?', 'Alin ang puwedeng subukan?', 'Magkano at paano bumili?', 'Paano timplahin at ano ang sangkap?', 'Paano maging reseller?'], placeholder: 'Magtanong tungkol sa flavors, presyo, orders…', working: 'Hinahanap ang tamang impormasyon…', guide: 'Gabay sa mga produkto', ai: 'Gabay sa mga produkto', local: 'Gabay sa mga produkto · offline', links: {collection: 'Tingnan ang collection', trade: 'Business enquiries', contact: 'Ihanda ang enquiry'}}
};
const destinations = {collection: '/#flavors', trade: '/trade', contact: '/#enquiries'};
function handoffData() {
 const product = catalogue?.findProduct(context.product);
 return {product: product?.key, goal: context.goal === 'business' ? 'business' : 'personal', quantity: Number.isInteger(context.quantity) && context.quantity >= 1 && context.quantity <= 9999 ? context.quantity : undefined};
}
function contactURL() {
 const detail = handoffData(), params = new URLSearchParams();
 if (detail.product) params.set('flavor', detail.product);
 if (detail.goal === 'business') params.set('enquiry', 'trade');
 if (detail.quantity) params.set('quantity', String(detail.quantity));
 return '/' + (params.size ? '?' + params : '') + '#enquiries';
}
function handoff(event) {
 const detail = handoffData();
 if (window.EuroblendEnquiry) {
  event.preventDefault(); setOpen(false, false); window.EuroblendEnquiry.prepare(detail);
 } else { track('enquiry_start', {flavor: detail.product, goal: detail.goal}); event.currentTarget.href = contactURL(); setOpen(false, false); }
}
function message(role, text, actions = [], replyLanguage = lang) {
 const box = document.createElement('div'); box.className = 'eb-message eb-' + role;
 const label = document.createElement('span'); label.className = 'eb-speaker'; label.lang = 'en'; label.textContent = role === 'user' ? 'YOU' : 'EUROBLEND'; box.append(label);
 const paragraph = document.createElement('p'); paragraph.lang = kb.language(replyLanguage); paragraph.textContent = String(text).slice(0, 6000); box.append(paragraph);
 if (Array.isArray(actions) && actions.length) {
  const links = document.createElement('div'); links.className = 'eb-links';
  for (const action of [...new Set(actions)].slice(0, 3)) {
   if (!Object.hasOwn(destinations, action)) continue;
   const link = document.createElement('a'); link.href = action === 'contact' ? contactURL() : destinations[action]; link.lang = kb.language(replyLanguage);
   link.textContent = texts[kb.language(replyLanguage)].links[action] + ' ';
   const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
   for (const [name, value] of Object.entries({class: 'icon', 'aria-hidden': 'true', focusable: 'false', width: '16', height: '16', viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.8', 'stroke-linecap': 'round', 'stroke-linejoin': 'round'})) icon.setAttribute(name, value);
   const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
   path.setAttribute('d', 'M7 17 17 7M7 7h10v10'); icon.append(path); link.append(icon);
   link.addEventListener('click', action === 'contact' ? handoff : () => setOpen(false, false));
   links.append(link);
  }
  box.append(links);
 }
 stream.append(box);
 while (stream.children.length > 25) stream.firstElementChild.remove();
 body.scrollTop = body.scrollHeight;
 return box;
}
function setOpen(open, restoreFocus = true) {
 panel.hidden = !open; root.classList.toggle('is-open', open); launch.setAttribute('aria-expanded', String(open));
 if (open) { updateViewport(); input.focus({preventScroll: true}); body.scrollTop = body.scrollHeight; track('concierge_open'); }
 else if (restoreFocus) launch.focus({preventScroll: true});
}
function renderSuggestions(replyLanguage = lang) {
 suggestions.replaceChildren(); suggestions.lang = kb.language(replyLanguage);
 for (const question of kb.suggestionsFor(context, replyLanguage)) {
  const button = document.createElement('button'); button.type = 'button'; button.textContent = question;
  button.addEventListener('click', () => ask(question)); suggestions.append(button);
 }
}
function reset() {
 version++; activeRequest?.abort(); activeRequest = null; context = {}; lastAsked = 0; busy = false; send.disabled = false;
 stream.replaceChildren(); stream.removeAttribute('aria-busy'); mode.textContent = texts[lang].guide; mode.lang = lang;
 input.value = ''; input.placeholder = texts[lang].placeholder; input.lang = lang;
 const greeting = kb.respond('Hi', lang); context = kb.contextOf(greeting.context);
 message('assistant', greeting.reply, greeting.actions); renderSuggestions(); $('.eb-human').href = '/#enquiries'; body.scrollTop = 0;
}
async function ask(raw) {
 const question = String(raw || '').trim().slice(0, 600);
 if (!question || busy || Date.now() - lastAsked < 800) return;
 lastAsked = Date.now(); busy = true; send.disabled = true; input.value = ''; suggestions.replaceChildren(); message('user', question);
 const pending = message('assistant', texts[lang].working), turn = version, language = lang;
 stream.setAttribute('aria-busy', 'true');
 let result, offline = false;
 const controller = new AbortController(); activeRequest = controller;
 const timeout = setTimeout(() => controller.abort(), 11000);
 try {
  const response = await fetch('/api/concierge', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({message: question, language, context}), signal: controller.signal});
  if (!response.ok) throw Error('Unavailable');
  result = await response.json();
  if (typeof result.reply !== 'string' || !result.reply.trim() || !Array.isArray(result.actions)) throw Error('Invalid response');
 } catch { offline = true; result = kb.respond(question, language, context); }
 finally { clearTimeout(timeout); }
 if (turn !== version) return;
 activeRequest = null; context = kb.contextOf(result.context); pending.remove(); stream.removeAttribute('aria-busy');
 message('assistant', result.reply, result.actions, result.language || lang); renderSuggestions(result.language || lang); body.scrollTop = body.scrollHeight;
 mode.textContent = offline ? texts[lang].local : result.mode === 'ai' ? texts[lang].ai : texts[lang].guide;
 $('.eb-human').href = contactURL(); busy = false; send.disabled = false;
 if (!panel.hidden) input.focus({preventScroll: true});
}
function updateViewport() {
 const viewport = window.visualViewport;
 root.style.setProperty('--eb-viewport-height', viewport ? viewport.height + 'px' : '100dvh');
 root.style.setProperty('--eb-viewport-bottom', viewport ? Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop) + 'px' : '0px');
}
window.visualViewport?.addEventListener('resize', updateViewport);
window.visualViewport?.addEventListener('scroll', updateViewport);
window.addEventListener('resize', updateViewport);
launch.addEventListener('click', () => setOpen(panel.hidden)); close.addEventListener('click', () => setOpen(false));
root.addEventListener('keydown', event => { if (event.key === 'Escape' && !panel.hidden) { event.preventDefault(); event.stopPropagation(); setOpen(false); } });
form.addEventListener('submit', event => { event.preventDefault(); ask(input.value); });
root.querySelectorAll('[data-lang]').forEach(button => button.addEventListener('click', () => {
 if (lang === button.dataset.lang) return;
 lang = kb.language(button.dataset.lang);
 root.querySelectorAll('[data-lang]').forEach(control => control.setAttribute('aria-pressed', String(control.dataset.lang === lang)));
 reset();
}));
$('.eb-reset').addEventListener('click', reset); $('.eb-human').addEventListener('click', handoff);
updateViewport(); reset();
})();
