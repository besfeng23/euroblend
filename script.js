(() => {
'use strict';
const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const catalogue = window.EuroblendCatalogue;
const track = (name, properties = {}) => { try { window.EuroblendAnalytics?.track(name, properties); } catch {} };
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const scrollTo = node => node?.scrollIntoView({behavior: reducedMotion.matches ? 'auto' : 'smooth', block: 'start'});
const menu = $('#mobile-menu'), nav = $('#site-nav');
if (menu && nav) {
  const close = restoreFocus => {
    const focusWasInMenu = nav.contains(document.activeElement);
    menu.setAttribute('aria-expanded', 'false');
    menu.setAttribute('aria-label', 'Open menu');
    nav.classList.remove('is-open');
    if (restoreFocus && focusWasInMenu) menu.focus({preventScroll: true});
  };
  menu.addEventListener('click', () => {
    const open = menu.getAttribute('aria-expanded') !== 'true';
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    nav.classList.toggle('is-open', open);
  });
  nav.querySelectorAll('a').forEach(link => link.addEventListener('click', () => close(false)));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
      event.preventDefault(); close(true);
    }
  });
  document.addEventListener('click', event => {
    if (!nav.contains(event.target) && !menu.contains(event.target)) close(false);
  });
  window.matchMedia('(min-width: 961px)').addEventListener('change', event => { if (event.matches) close(false); });
}
const year = $('#year');
if (year) year.textContent = String(new Date().getFullYear());

// The full film is fetched only after an explicit play request.
const film = $('#brand-film-video'), filmPlay = $('#brand-film-play');
if (film && filmPlay) {
  filmPlay.addEventListener('click', async () => {
    filmPlay.hidden = true;
    film.controls = true;
    film.tabIndex = 0;
    if (!film.getAttribute('src')) { film.src = '/videos/euroblend-web.mp4'; film.load(); }
    film.focus({preventScroll: true});
    try { await film.play(); } catch { filmPlay.hidden = false; filmPlay.focus({preventScroll: true}); }
  });
  film.addEventListener('error', () => { filmPlay.hidden = false; });
}

// Poster-first on small screens or when reduced motion / data saving is requested.
const ambient = $('#flagship-hero-video'), motion = $('#flagship-motion');
if (ambient && motion) {
  const smallScreen = window.matchMedia('(max-width: 760px)');
  const connection = navigator.connection;
  let userIntent = null;
  let inView = ambient.parentElement.getBoundingClientRect().top < window.innerHeight;
  let pendingPlay = false;
  const syncControl = () => {
    const playing = !ambient.paused;
    motion.textContent = playing ? 'Pause background film' : 'Play background film';
    motion.setAttribute('aria-pressed', String(playing));
  };
  const mayPlay = () => userIntent === true || (userIntent === null && !smallScreen.matches && !reducedMotion.matches && !connection?.saveData);
  const updateMotion = async () => {
    if (!inView || document.hidden || !mayPlay()) { ambient.pause(); syncControl(); return; }
    if (pendingPlay || !ambient.paused) return;
    if (!ambient.getAttribute('src')) { ambient.src = '/videos/euroblend-hero.mp4'; ambient.load(); }
    pendingPlay = true;
    try { await ambient.play(); } catch { /* Poster and explicit play control remain usable. */ }
    pendingPlay = false;
    if (!inView || document.hidden || !mayPlay()) ambient.pause();
    syncControl();
  };
  motion.hidden = false;
  motion.addEventListener('click', () => { userIntent = ambient.paused; updateMotion(); });
  ambient.addEventListener('play', syncControl);
  ambient.addEventListener('pause', syncControl);
  document.addEventListener('visibilitychange', updateMotion);
  reducedMotion.addEventListener('change', () => { if (reducedMotion.matches) userIntent = null; updateMotion(); });
  smallScreen.addEventListener('change', updateMotion);
  connection?.addEventListener?.('change', updateMotion);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(entries => {
      inView = entries[0].isIntersecting && entries[0].intersectionRatio > .08;
      updateMotion();
    }, {threshold: [0, .08]}).observe(ambient.parentElement);
  } else updateMotion();
}

if (!catalogue || !$('#flavor-showcase')) return;
const products = catalogue.products;
const byKey = catalogue.byKey;
const showcase = $('#flavor-showcase');
const productImage = $('#flavor-image'), identity = $('#flavor-identity');
const title = $('#flavor-title'), buttons = $$('.flavor-rail__option');
const familyButtons = $$('.flight-groups__tab');
const selectionList = $('#tasting-list'), selectionStatus = $('#tasting-status');
const productStatus = $('#copy-status'), addButton = $('#add-to-flight');
const checkboxes = $$('#enquiry-products input');
const quantity = $('#enquiry-quantity'), summary = $('#enquiry-summary');
const enquiryStatus = $('#enquiry-status'), refresh = $('#enquiry-refresh');
const storageKey = 'euroblend.enquiry.v1';
const validQuantity = value => /^\d{1,4}$/.test(String(value ?? '')) && Number(value) >= 1 && Number(value) <= 9999 ? String(Number(value)) : '';
let state = {products: [], type: 'personal', quantity: ''};
try {
  const stored = JSON.parse(sessionStorage.getItem(storageKey) || 'null');
  if (stored?.version === 1 && Number.isFinite(stored.updatedAt) && stored.updatedAt <= Date.now() && Date.now() - stored.updatedAt < 86400000) {
    state = {
      products: Array.isArray(stored.products) ? [...new Set(stored.products.filter(key => typeof key === 'string' && Object.hasOwn(byKey, key)))].slice(0, 3) : [],
      type: stored.type === 'trade' ? 'trade' : 'personal',
      quantity: validQuantity(stored.quantity)
    };
  }
} catch { /* Storage is optional; the composer still works without it. */ }
const persist = () => {
  try { sessionStorage.setItem(storageKey, JSON.stringify({version: 1, updatedAt: Date.now(), ...state})); } catch {}
};
const goal = () => state.type === 'trade' ? 'business' : 'personal';
let selected = products[0], packView = 'carton', summaryEdited = false, lastGeneratedSummary = '';
const enquiryText = () => {
  const flavorLine = state.products.length ? state.products.map(key => byKey[key].name).join(', ') : 'the Euro Blend collection';
  const lines = [state.type === 'trade' ? 'Hello Euro Blend! I would like to make a hospitality / trade enquiry.' : 'Hello Euro Blend! I would like to make a personal enquiry.', '', 'Flavors: ' + flavorLine + '.'];
  if (state.quantity) lines.push('Approximate quantity: ' + state.quantity + ' packs (please confirm the available format).');
  lines.push('', state.type === 'trade' ? 'Please share current availability, pack sizes, business pricing, minimum quantities and delivery or supply terms.' : 'Please share current availability, pack sizes, prices and delivery options.', 'Thank you.');
  return lines.join('\n');
};
const updateSummary = () => {
  const generated = enquiryText();
  if (!summaryEdited) { summary.value = generated; lastGeneratedSummary = generated; }
  refresh.hidden = !summaryEdited;
  $('#summary-hint').textContent = summaryEdited && generated !== lastGeneratedSummary ? 'Your selection has changed since you edited this message. Review it, or update it from your selection before sharing.' : 'You can edit this message before sharing. Please keep payment details out of it.';
};
function renderSelection() {
  selectionList.replaceChildren();
  if (!state.products.length) {
    const empty = document.createElement('span'); empty.className = 'tasting-edit__empty';
    empty.textContent = 'No flavors selected yet.'; selectionList.append(empty);
  }
  state.products.forEach((key, index) => {
    const chip = document.createElement('button'); chip.type = 'button'; chip.className = 'tasting-edit__chip';
    chip.setAttribute('aria-label', 'Remove ' + byKey[key].name + ' from your selection');
    chip.append(document.createTextNode(byKey[key].name));
    const icon = document.createElement('span'); icon.textContent = '×'; icon.setAttribute('aria-hidden', 'true'); chip.append(icon);
    chip.addEventListener('click', () => {
      state.products = state.products.filter(product => product !== key);
      selectionStatus.textContent = byKey[key].name + ' removed.';
      updateSelection();
      (selectionList.querySelectorAll('button')[Math.min(index, state.products.length - 1)] || $('#tasting-email')).focus({preventScroll: true});
    });
    selectionList.append(chip);
  });
  const included = state.products.includes(selected.key);
  addButton.setAttribute('aria-pressed', String(included));
  addButton.firstChild.textContent = included ? 'Remove from my selection ' : 'Add to my selection ';
  checkboxes.forEach(input => {
    input.checked = state.products.includes(input.value);
    input.disabled = !input.checked && state.products.length === 3;
  });
  $('#enquiry-selection-note').textContent = state.products.length === 3 ? 'Three flavors selected. Remove one to choose a different flavor.' : state.products.length ? state.products.length + ' of 3 flavors selected.' : 'You can also enquire without choosing a flavor.';
  $('#enquiry-personal').setAttribute('aria-pressed', String(state.type === 'personal'));
  $('#enquiry-trade').setAttribute('aria-pressed', String(state.type === 'trade'));
  $('#enquiry-personal').classList.toggle('is-active', state.type === 'personal');
  $('#enquiry-trade').classList.toggle('is-active', state.type === 'trade');
  quantity.value = state.quantity;
  updateSummary();
}
function updateSelection() { persist(); renderSelection(); }
function addProduct(product) {
  if (state.products.includes(product.key)) return true;
  if (state.products.length >= 3) {
    const text = 'Your selection has three flavors. Remove one to add ' + product.name + '.';
    selectionStatus.textContent = text; enquiryStatus.textContent = text; return false;
  }
  state.products.push(product.key);
  selectionStatus.textContent = product.name + ' added to your selection.';
  updateSelection(); return true;
}
function setPack(kind) {
  packView = kind === 'sachet' ? 'sachet' : 'carton';
  if (selected.photos) {
    const photo = selected.photos[packView];
    identity.hidden = true; productImage.hidden = false;
    productImage.srcset = photo.small + ' 456w, ' + photo.large + ' 760w';
    productImage.src = photo.large;
    productImage.alt = selected.name + ' ' + packView + ' packaging on natural linen';
  } else {
    productImage.hidden = true;
    $('#flavor-identity-name').textContent = selected.name;
    identity.setAttribute('aria-label', 'Euro Blend ' + selected.name + ' name artwork');
    identity.hidden = false;
  }
  $('#pack-view').hidden = !selected.photos;
  for (const kind of ['carton', 'sachet']) {
    const control = $('#pack-' + kind), active = kind === packView;
    control.classList.toggle('is-active', active); control.setAttribute('aria-pressed', String(active));
  }
}
function showProduct(product, options = {}) {
  if (!product) return;
  selected = product;
  showcase.dataset.flavor = product.key;
  title.textContent = product.name;
  $('#flavor-eyebrow').textContent = product.eyebrow;
  $('#flavor-description').textContent = product.description;
  $('#flavor-count').textContent = product.number + ' / 08';
  $('#flavor-enquire').setAttribute('aria-label', 'Prepare an enquiry about ' + product.name);
  $('#flavor-permalink').href = '/products/' + product.slug;
  buttons.forEach(button => {
    const active = Number(button.dataset.index) === product.index;
    button.classList.toggle('is-selected', active); button.setAttribute('aria-pressed', String(active));
  });
  familyButtons.forEach(button => {
    const active = button.dataset.family === product.family;
    button.classList.toggle('is-active', active); button.setAttribute('aria-pressed', String(active));
  });
  $$('.menu-family').forEach(node => node.classList.toggle('is-current', node.dataset.menuFamily === product.family));
  $('.showcase__bottom').hidden = products.filter(item => item.family === product.family).length < 2;
  productStatus.textContent = '';
  setPack('carton'); renderSelection();
  if (options.updateURL) {
    const url = new URL(location.href); url.hash = 'flavor=' + product.slug; url.searchParams.delete('flavor');
    history.replaceState(null, '', url.pathname + url.search + url.hash);
  }
  if (options.focus) { title.focus({preventScroll: true}); scrollTo(showcase); }
  if (options.track) track('product_select', {flavor: product.key, goal: goal()});
}
const openProduct = product => showProduct(product, {focus: true, updateURL: true, track: true});
buttons.forEach(button => button.addEventListener('click', () => openProduct(products[Number(button.dataset.index)])));
$$('[data-feature-flavor]').forEach(button => button.addEventListener('click', () => openProduct(products[Number(button.dataset.featureFlavor)])));
familyButtons.forEach(button => button.addEventListener('click', () => openProduct(selected.family === button.dataset.family ? selected : products.find(product => product.family === button.dataset.family))));
$('#pack-carton').addEventListener('click', () => setPack('carton'));
$('#pack-sachet').addEventListener('click', () => setPack('sachet'));
const rotate = step => {
  const family = products.filter(product => product.family === selected.family);
  showProduct(family[(family.indexOf(selected) + step + family.length) % family.length], {updateURL: true, track: true});
};
$('#prev-flavor').addEventListener('click', () => rotate(-1));
$('#next-flavor').addEventListener('click', () => rotate(1));
$('.flavor-rail').addEventListener('keydown', event => {
  const index = buttons.indexOf(event.target);
  if (index < 0 || !['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
  event.preventDefault();
  const next = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 : (index + (['ArrowRight', 'ArrowDown'].includes(event.key) ? 1 : -1) + buttons.length) % buttons.length;
  buttons[next].focus();
});
addButton.addEventListener('click', () => {
  if (state.products.includes(selected.key)) {
    state.products = state.products.filter(key => key !== selected.key);
    selectionStatus.textContent = selected.name + ' removed.'; updateSelection();
  } else if (!addProduct(selected)) productStatus.textContent = 'You can choose up to three flavors. Remove one from your selection first.';
  else productStatus.textContent = selected.name + ' added to your selection.';
});
const copyText = async text => {
  try { await navigator.clipboard.writeText(text); return true; } catch { return false; }
};
$('#copy-flavor').addEventListener('click', async () => {
  const url = location.origin + '/products/' + selected.slug;
  const copied = await copyText(url);
  productStatus.textContent = copied ? 'Product link copied.' : 'Copy is unavailable here. Open the product page to share its address.';
});
function prepareEnquiry(detail = {}) {
  const product = catalogue.findProduct(detail.product);
  if (detail.goal === 'business' || detail.goal === 'trade') state.type = 'trade';
  else if (detail.goal === 'personal') state.type = 'personal';
  const requested = validQuantity(detail.quantity);
  if (requested) state.quantity = requested;
  const added = product ? addProduct(product) : true;
  updateSelection();
  track('enquiry_start', {flavor: product?.key || selected.key, goal: goal()});
  if (added) enquiryStatus.textContent = '';
  scrollTo($('#enquiries'));
  summary.focus({preventScroll: true});
  return added;
}
window.EuroblendEnquiry = Object.freeze({prepare: prepareEnquiry});
$('#flavor-enquire').addEventListener('click', event => { event.preventDefault(); prepareEnquiry({product: selected.key}); });
$('#tasting-email').addEventListener('click', event => { event.preventDefault(); prepareEnquiry(); });
$$('a[href="#enquiries"]').filter(link => !['flavor-enquire', 'tasting-email'].includes(link.id)).forEach(link => link.addEventListener('click', () => track('enquiry_start', {goal: goal()})));
checkboxes.forEach(input => input.addEventListener('change', () => {
  if (input.checked) addProduct(byKey[input.value]);
  else { state.products = state.products.filter(key => key !== input.value); updateSelection(); }
}));
for (const type of ['personal', 'trade']) $('#enquiry-' + type).addEventListener('click', () => { state.type = type; updateSelection(); });
quantity.addEventListener('input', () => { state.quantity = validQuantity(quantity.value); persist(); updateSummary(); });
quantity.addEventListener('change', () => {
  if (quantity.value && !validQuantity(quantity.value)) {
    quantity.setCustomValidity('Use a whole number from 1 to 9,999, or leave the quantity blank.'); quantity.reportValidity();
  } else quantity.setCustomValidity('');
});
quantity.addEventListener('input', () => quantity.setCustomValidity(''));
summary.addEventListener('input', () => { summaryEdited = summary.value !== enquiryText(); updateSummary(); });
refresh.addEventListener('click', () => { summaryEdited = false; updateSummary(); enquiryStatus.textContent = 'Message updated from your current selection.'; summary.focus({preventScroll: true}); });
const messageReady = () => {
  if (quantity.value && !validQuantity(quantity.value)) { quantity.reportValidity(); return false; }
  if (!summary.value.trim()) { enquiryStatus.textContent = 'Add a message, or use Update message from my selection.'; summary.focus({preventScroll: true}); return false; }
  return true;
};
$('#enquiry-copy').addEventListener('click', async () => {
  if (!messageReady()) return;
  const copied = await copyText(summary.value.trim());
  if (copied) { enquiryStatus.textContent = 'Enquiry copied. Open Euro Blend Facebook and paste it into your message to the team.'; track('message_copy', {goal: goal()}); }
  else { summary.focus({preventScroll: true}); summary.select(); enquiryStatus.textContent = 'Your browser could not copy automatically. The message is selected; use Copy, then paste it into your message to Euro Blend.'; }
});
const share = $('#enquiry-share');
if (typeof navigator.share === 'function') {
  share.hidden = false;
  share.addEventListener('click', async () => {
    if (!messageReady()) return;
    try {
      await navigator.share({title: 'My Euro Blend enquiry', text: summary.value.trim()});
      enquiryStatus.textContent = 'Your message was shared with the app you chose. Confirm it was sent there; Euro Blend has not received an order through this website.';
      track('message_share', {goal: goal()});
    } catch (error) {
      if (error?.name === 'AbortError') return;
      enquiryStatus.textContent = 'Sharing is unavailable here. Use Copy enquiry, then open Euro Blend Facebook.';
    }
  });
}
$('#enquiry-action').addEventListener('click', () => {
  enquiryStatus.textContent = 'Facebook opens in a new tab. Paste your enquiry into a message to the Euro Blend team.';
  track('contact_open', {goal: goal()});
});
$('#enquiry-form').addEventListener('submit', event => event.preventDefault());
$('#enquiry-reset').addEventListener('click', () => {
  state = {products: [], type: 'personal', quantity: ''};
  summaryEdited = false;
  lastGeneratedSummary = '';
  quantity.setCustomValidity('');
  try { sessionStorage.removeItem(storageKey); } catch {}
  // Remove initial enquiry prefills so a reload cannot restore the cleared choices.
  const url = new URL(location.href);
  for (const key of ['flavor', 'enquiry', 'quantity']) url.searchParams.delete(key);
  if (url.hash.startsWith('#flavor=')) url.hash = 'enquiries';
  history.replaceState(null, '', url.pathname + url.search + url.hash);
  renderSelection();
  productStatus.textContent = '';
  selectionStatus.textContent = 'Your flavor selection has been cleared.';
  enquiryStatus.textContent = 'Your saved selection, quantity and edited message have been cleared from this tab. A fresh personal enquiry is ready.';
});

const readLinkedProduct = () => {
  const hash = location.hash.startsWith('#flavor=') ? new URLSearchParams(location.hash.slice(1)).get('flavor') : null;
  return catalogue.findProduct(hash || new URLSearchParams(location.search).get('flavor'));
};
const params = new URLSearchParams(location.search);
const linkedProduct = readLinkedProduct();
if (params.get('enquiry') === 'trade') state.type = 'trade';
else if (params.get('enquiry') === 'personal') state.type = 'personal';
if (validQuantity(params.get('quantity'))) state.quantity = validQuantity(params.get('quantity'));
if (linkedProduct && location.hash === '#enquiries') addProduct(linkedProduct);
showProduct(linkedProduct || selected);
persist();
if (linkedProduct && location.hash !== '#enquiries') requestAnimationFrame(() => scrollTo(showcase));
window.addEventListener('hashchange', () => { const product = readLinkedProduct(); if (product && location.hash.startsWith('#flavor=')) showProduct(product, {focus: true, track: true}); });
})();
