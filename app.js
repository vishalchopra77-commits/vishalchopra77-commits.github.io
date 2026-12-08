const inventory = window.marketDemo.visible("listings");

const money = new Intl.NumberFormat('en-AU', {style: 'currency', currency: 'AUD', maximumFractionDigits: 0});
const priceText = item => window.cjWorld ? window.cjWorld.price(item.price,item.currency || 'AUD') : money.format(item.price) + ' AUD';
const auctionPhotos = window.marketDemo.auctionPhotos;
const auctionLotNumber = window.marketDemo.auctionLotNumber;
const auctionPriceLabel = item => item.id <= 5 ? 'Example bid' : 'Opening bid';
const auctionTime = (item, value, short = false) => new Intl.DateTimeFormat('en-AU', {
  timeZone: item.timeZone, weekday: short ? 'short' : 'long', day: 'numeric', month: short ? 'short' : 'long',
  ...(short ? {} : {year: 'numeric'}), hour: 'numeric', minute: '2-digit', timeZoneName: 'short'
}).format(new Date(value));

const auctionClock = item => item.mode === 'Auction' && item.closesAt
  ? `<span class="auction-countdown" data-auction-start="${item.startsAt}" data-auction-end="${item.closesAt}"><span class="auction-clock-icon" aria-hidden="true"></span><span data-auction-label>Closing in</span><strong data-auction-remaining></strong></span>`
  : '';
let auctionClockInterval;

function updateAuctionClocks(now = Date.now()) {
  let openAuctions = false;
  for (const clock of document.querySelectorAll('[data-auction-end]')) {
    const opens = Date.parse(clock.dataset.auctionStart);
    const closes = Date.parse(clock.dataset.auctionEnd);
    const upcoming = now < opens;
    const closed = now >= closes;
    const remaining = (upcoming ? opens : closes) - now;
    const seconds = Math.max(0, Math.ceil(remaining / 1000));
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor(seconds % 86400 / 3600);
    const minutes = Math.floor(seconds % 3600 / 60);
    const label = clock.querySelector('[data-auction-label]');
    const value = clock.querySelector('[data-auction-remaining]');
    const secondText = String(seconds % 60).padStart(2, '0');
    const text = closed ? '' : days ? `${days}d ${hours}h ${minutes}m ${secondText}s` : hours ? `${hours}h ${minutes}m ${secondText}s` : `${minutes}m ${secondText}s`;
    if (value.textContent !== text) value.textContent = text;
    const phase = closed ? 'closed' : upcoming ? 'upcoming' : 'open';
    const labelText = closed ? 'Auction closed' : upcoming ? 'Starts in' : 'Closing in';
    if (label.textContent !== labelText) label.textContent = labelText;
    clock.classList.toggle('is-upcoming', upcoming);
    clock.classList.toggle('is-closed', closed);
    clock.classList.toggle('is-closing-soon', !closed && remaining < 86400000);
    if (clock.dataset.phase !== phase) {
      clock.dataset.phase = phase;
      const context = clock.closest('.card, .auction-bid');
      const badge = context?.querySelector('[data-auction-status]');
      if (badge) badge.textContent = upcoming ? 'Upcoming Auction' : closed ? 'Auction Closed' : 'Auction';
      const reminderButton = context?.querySelector('[data-reminder-lot]');
      if (reminderButton) reminderButton.disabled = closed;
      const bidForm = context?.querySelector('#auction-bid-preview');
      if (bidForm) {
        for (const field of bidForm.querySelectorAll('input, button')) field.disabled = phase !== 'open';
        bidForm.querySelector('button').textContent = closed ? 'Auction closed' : upcoming ? 'Bidding not open yet' : 'Preview bid (not placed)';
      }
    }
    if (!closed) openAuctions = true;
  }
  if (!openAuctions && auctionClockInterval) {
    clearInterval(auctionClockInterval);
    auctionClockInterval = undefined;
  }
  return openAuctions;
}

function startAuctionClocks() {
  if (updateAuctionClocks() && !auctionClockInterval) {
    auctionClockInterval = setInterval(updateAuctionClocks, 1000);
  }
}

const escapeCard = value => String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);

function incomingLabel(item) {
  const stock = item.specs?.stock, arrival = item.specs?.arrival;
  if (!stock || stock === 'In stock' || !/^\d{4}-\d{2}-\d{2}$/.test(arrival || '')) return '';
  const now = new Date(), today = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
  if (arrival <= today) return '';
  const [y,m,d] = arrival.split('-').map(Number);
  return `${stock === 'Pre-sale' ? 'Pre-sale' : 'In transit'} · arriving ${new Intl.DateTimeFormat('en-AU',{dateStyle:'medium',timeZone:'UTC'}).format(new Date(Date.UTC(y,m-1,d)))}`;
}

function publishedCard(item) {
  const auction=item.mode==='Auction';
  const label=auction?'Opening bid':item.mode==='Hire'?'per week':'Fixed price';
  return `<article class="card">
    <div class="photo published-card-photo" data-cover-path="${escapeCard(item.photo_path)}" role="img" aria-label="${escapeCard(item.title)}"><span class="tag ${auction?'auction':item.mode==='Hire'?'hire':''}" ${auction?'data-auction-status':''}>${escapeCard(item.mode)}</span></div>
    ${auction?`<div class="auction-card-schedule"><p class="auction-card-start"><strong>Starts</strong> <time datetime="${item.startsAt}">${auctionTime(item,item.startsAt,true)}</time></p>${auctionClock(item)}</div>`:''}
    <div class="card-body"><h3>${escapeCard(item.title)}</h3><p class="card-meta">${escapeCard(item.city)}, ${escapeCard(item.state)} · ${escapeCard(item.condition)}</p>${incomingLabel(item) ? `<p class="stock-badge">${escapeCard(incomingLabel(item))}</p>` : ''}${item.watchers || item.views ? `<p class="card-social">${item.watchers ? `<span>♥ ${item.watchers} watching</span>` : ''}${item.views ? `<span>${item.views} view${item.views===1?'':'s'}</span>` : ''}</p>` : ''}
    <p class="pricing">${priceText(item)} <small>${label}</small></p>
    <div class="auction-card-actions"><button type="button" class="outline card-save" data-card-save="${escapeCard(item.id)}" aria-pressed="${savedIds.has(item.id)}">${savedIds.has(item.id)?'♥ Saved':'♡ Save'}</button><a class="btn listing-action" href="/market/listing/?id=${encodeURIComponent(item.id)}">${auction?'View Auction':'View Details'}</a><button type="button" class="outline" data-reminder-lot="${escapeCard(item.id)}">Add to Calendar</button></div></div>
  </article>`;
}

function cardVisitor() {
  try {
    let value = localStorage.getItem('cj-visitor');
    if (!/^[0-9a-f-]{36}$/.test(value || '')) { value = crypto.randomUUID(); localStorage.setItem('cj-visitor', value); }
    return value;
  } catch { return crypto.randomUUID(); }
}
document.addEventListener('click', event => {
  const link = event.target.closest?.('a.listing-action[href^="/market/listing/?id="]');
  const config = window.marketConfig;
  if (!link || !config?.supabaseUrl || !config.publishableKey) return;
  const id = new URL(link.href, location.origin).searchParams.get('id');
  fetch(config.supabaseUrl + '/rest/v1/rpc/record_listing_event', {
    method: 'POST', keepalive: true,
    headers: {apikey: config.publishableKey, 'content-type': 'application/json'},
    body: JSON.stringify({p_id: id, p_kind: 'click', p_visitor: cardVisitor()})
  }).catch(() => {});
});

// Save (heart) on cards. This page has no sign-in library, so it reads the member's stored session and calls the same database functions.
const savedIds = new Set();
function memberToken() {
  try {
    const ref = new URL(window.marketConfig.supabaseUrl).hostname.split('.')[0];
    const session = JSON.parse(localStorage.getItem(`sb-${ref}-auth-token`) || 'null');
    return session?.access_token && (!session.expires_at || session.expires_at * 1000 > Date.now()) ? session.access_token : null;
  } catch { return null; }
}
const memberRpc = (name, body, token) => fetch(window.marketConfig.supabaseUrl + '/rest/v1/rpc/' + name, {
  method: 'POST', headers: {apikey: window.marketConfig.publishableKey, authorization: 'Bearer ' + token, 'content-type': 'application/json'}, body: JSON.stringify(body)
});
async function loadSavedIds() {
  const token = memberToken();
  if (!token || !window.marketConfig) return;
  try {
    const response = await memberRpc('my_favourites', {}, token);
    if (response.ok) (await response.json()).forEach(row => savedIds.add(row.listing_id));
  } catch {}
}
document.addEventListener('click', async event => {
  const button = event.target.closest?.('[data-card-save]');
  if (!button) return;
  const token = memberToken();
  if (!token) { location.assign('/account/'); return; }
  button.disabled = true;
  try {
    const response = await memberRpc('toggle_favourite', {p_id: button.dataset.cardSave}, token);
    if (response.status === 401) { location.assign('/account/'); return; }
    if (response.ok) {
      const saved = await response.json();
      saved ? savedIds.add(button.dataset.cardSave) : savedIds.delete(button.dataset.cardSave);
      button.setAttribute('aria-pressed', String(saved));
      button.textContent = saved ? '♥ Saved' : '♡ Save';
    } else button.title = 'You cannot save your own listing.';
  } catch {}
  button.disabled = false;
});

const card = item => {
  const type = item.mode === 'Auction' ? 'auction' : item.mode === 'Hire' ? 'hire' : '';
  const label = item.mode === 'Auction' ? auctionPriceLabel(item) : item.mode === 'Hire' ? 'per week' : 'Fixed price';
  return `<article class="card">
    ${item.mode === 'Auction' ? `
      <div class="photo auction-card-photo" data-card-gallery="${item.id}" data-photo-index="0">
        <div class="auction-card-image ${auctionPhotos[item.id][0][0]}" role="img" aria-label="${auctionPhotos[item.id][0][1]}"></div>
        <span class="tag auction" data-auction-status>Auction</span>
        <output class="auction-photo-count" aria-live="polite">1 / ${auctionPhotos[item.id].length}</output>
        <button type="button" class="auction-card-arrow previous" data-gallery-direction="-1" aria-label="Previous photo for ${item.title}">‹</button>
        <button type="button" class="auction-card-arrow next" data-gallery-direction="1" aria-label="Next photo for ${item.title}">›</button>
        <div class="auction-photo-dots" aria-label="Choose a photo">${auctionPhotos[item.id].map(([, label], index) => `<button type="button" data-gallery-index="${index}" aria-label="${label}" aria-pressed="${index === 0}"></button>`).join('')}</div>
      </div>
      <div class="auction-card-schedule"><p class="auction-card-start"><strong>Starts</strong> <time datetime="${item.startsAt}">${auctionTime(item, item.startsAt, true)}</time></p>${auctionClock(item)}</div>` : `<div class="photo p${item.image}"><span class="tag ${type}">${item.mode}</span></div>`}
    <div class="card-body"><p class="sample-flag">Sample listing · not a real container for sale</p><h3>${item.title}</h3><p class="card-meta">${item.city}, ${item.state} · ${item.condition}</p>
    ${item.mode === 'Auction' ? `<p class="auction-card-lot">Lot ${auctionLotNumber(item.id)}</p>` : ''}
    <p class="pricing">${priceText(item)} <small>${label}</small></p>
    ${item.mode === 'Auction'
      ? `<div class="auction-card-actions"><a class="btn listing-action" href="/sea-containers/auction/?lot=${item.id}">View Auction</a><button type="button" class="outline" data-reminder-lot="${item.id}" ${Date.parse(item.closesAt) > Date.now() ? '' : 'disabled'}>Add to Calendar</button></div>`
      : `<div class="auction-card-actions"><a class="btn listing-action" href="/sea-containers/sample/?item=${item.id}">View Details</a><button type="button" class="outline" data-reminder-lot="${item.id}">Add to Calendar</button></div>`}</div>
  </article>`;
};

document.addEventListener('click', event => {
  const button = event.target.closest('[data-gallery-direction], [data-gallery-index]');
  if (!button) return;
  const gallery = button.closest('[data-card-gallery]');
  const photos = auctionPhotos[gallery.dataset.cardGallery];
  const next = button.hasAttribute('data-gallery-index') ? Number(button.dataset.galleryIndex)
    : (Number(gallery.dataset.photoIndex) + Number(button.dataset.galleryDirection) + photos.length) % photos.length;
  const [style, label] = photos[next];
  const image = gallery.querySelector('.auction-card-image');
  gallery.dataset.photoIndex = next;
  image.className = 'auction-card-image ' + style;
  image.setAttribute('aria-label', label);
  gallery.querySelector('.auction-photo-count').textContent = `${next + 1} / ${photos.length}`;
  for (const dot of gallery.querySelectorAll('[data-gallery-index]')) {
    dot.setAttribute('aria-pressed', String(Number(dot.dataset.galleryIndex) === next));
  }
});

const menu = document.querySelector('.menu');
menu.addEventListener('click', () => {
  const opened = document.querySelector('#navigation').classList.toggle('open');
  menu.setAttribute('aria-expanded', String(opened));
});
document.querySelector('#navigation').addEventListener('click', event => {
  if (event.target.closest('a')) {
    document.querySelector('#navigation').classList.remove('open');
    menu.setAttribute('aria-expanded', 'false');
  }
});

const dialog = document.querySelector('#details');
const dialogContent = document.querySelector('#dialog-content');
const serviceContent = {
  sell: '<h2>List a container</h2><p>Choose a fixed price, timed auction or hire listing. You can publish it yourself or ask the admin team to help.</p><p>Have photos, size, condition, location and price ready. Publishing will be available when the marketplace launches.</p><a class="btn" href="/sea-containers/">See Listings</a>',
};
document.addEventListener('click', event => {
  const trigger = event.target.closest('[data-item], [data-service]');
  if (!trigger) return;
  const item = inventory.find(record => record.id === Number(trigger.dataset.item));
  dialogContent.innerHTML = item ? `<h2>${item.title}</h2><p>${item.city}, ${item.state} · ${item.condition} · ${item.size} ft</p><p><strong>${priceText(item)}</strong> ${item.mode === 'Auction' ? 'opening bid' : item.mode === 'Hire' ? 'per week · 4-week minimum' : 'fixed price'}</p><p>Pickup from the listed depot. Delivery would be confirmed with the supplier.</p>` : serviceContent[trigger.dataset.service];
  dialog.showModal();
});
const featured = document.querySelector('#featured');
if (featured) {
  featured.innerHTML = inventory.slice(0, 9).map(card).join('');
  startAuctionClocks();
}

const navigationLinks = [...document.querySelectorAll('#navigation a, .nav-cta')];
const directoryMenu = document.querySelector('.nav-directory');
const buyMenu = document.querySelector('.nav-buy');

function updateCurrentNavigation() {
  const path = location.pathname.replace(/\/+$/, '') || '/';
  const mode = new URLSearchParams(location.search).get('mode');
  let current;
  if (path.startsWith('/sea-containers/auction') || (path === '/sea-containers' && mode === 'Auction')) {
    current = '/sea-containers/?mode=Auction';
  } else if (path === '/sea-containers') {
    current = mode === 'Hire' ? '/sea-containers/?mode=Hire' : '/sea-containers/?mode=Buy+Now';
  } else if (path.startsWith('/directory/')) {
    const category = path.split('/')[2];
    current = `/directory/${category === 'post-a-request' ? 'container-transport' : category}/`;
  } else if (path === '/contact') {
    current = '/contact/';
  } else if (path === '/sell' || path.startsWith('/sell/')) {
    current = '/sell/';
  } else if (path === '/' && location.hash === '#kits') {
    current = '/#kits';
  }
  for (const link of navigationLinks) {
    if (link.getAttribute('href') === current) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
  buyMenu?.classList.toggle('is-current', Boolean(current?.startsWith('/sea-containers/?mode=')));
  directoryMenu?.classList.toggle('is-current', Boolean(current?.startsWith('/directory/')));
}

updateCurrentNavigation();
addEventListener('hashchange', updateCurrentNavigation);
addEventListener('popstate', updateCurrentNavigation);

const filters = document.querySelector('#filters');
if (filters) {
  const tabs = [...document.querySelectorAll('.tab')];
  const categoryFilters = document.querySelectorAll('.category-filter');
  const sort = document.querySelector('#sort');
  const panel = document.querySelector('#filter-panel');
  const results = document.querySelector('#results');
  const zones={WA:'Australia/Perth',NT:'Australia/Darwin',SA:'Australia/Adelaide',QLD:'Australia/Brisbane',VIC:'Australia/Melbourne',TAS:'Australia/Hobart'};
  const published=(window.publishedContainers || []).map(row=>({...row,live:true,size:row.size.replace(' ft',''),category:row.kind==='General purpose'?'':'Specialty',startsAt:row.starts_at,closesAt:row.closes_at,timeZone:row.time_zone||zones[row.state]||(window.cjWorld ? window.cjWorld.zoneFor(row.country||'AU',row.state) : 'Australia/Sydney'),country:row.country||'AU',currency:row.currency||'AUD'}));
  const world = window.cjWorld;
  const stateField = filters.elements.state;
  if (world && stateField && !filters.elements.country) {
    const everything = [...published,...inventory];
    const stateLabel = stateField.closest('label');
    const countryLabel = document.createElement('label');
    countryLabel.innerHTML = `Country<select name="country"><option value="">All countries</option>${[...new Set(everything.map(item=>item.country||'AU'))].sort().map(code=>`<option value="${code}">${world.countryName(code)}</option>`).join('')}</select>`;
    stateLabel.before(countryLabel);
    const fillRegions = () => {
      const chosen = filters.elements.country.value;
      const regions = [...new Set(everything.filter(item=>!chosen || (item.country||'AU')===chosen).map(item=>item.state))].sort();
      const current = stateField.value;
      stateField.innerHTML = '<option value="">All regions</option>'+regions.map(region=>`<option>${region}</option>`).join('');
      stateField.value = regions.includes(current) ? current : '';
      stateLabel.firstChild.textContent = 'State or region';
    };
    fillRegions();
    filters.elements.country.addEventListener('change',fillRegions);
  }
  const values = new URLSearchParams(location.search);
  const mobile = matchMedia('(max-width: 790px)');
  const matchPanel = () => { panel.open = !mobile.matches; };
  mobile.addEventListener('change', matchPanel);
  matchPanel();
  Object.entries(filters.elements).forEach(([name, field]) => {
    if (field.name === name && values.has(name)) field.value = values.get(name);
  });

  function render() {
    const state = Object.fromEntries(new FormData(filters));
    const tags = Object.entries(state).filter(([, value]) => value.trim());
    const query = state.q.trim().toLowerCase();
    const found = [...published,...inventory].filter(item => ['size', 'condition', 'category', 'state', 'mode', 'country'].every(key => !state[key] || (key === 'country' ? (item.country || 'AU') : item[key]) === state[key]) &&
      (!state.availability || (state.availability === 'Arriving soon') === Boolean(incomingLabel(item))) &&
      (!state.port?.trim() || String(item.specs?.port || '').toLowerCase().includes(state.port.trim().toLowerCase())) &&
      (!query || `${item.title} ${item.city} ${item.state}`.toLowerCase().includes(query)));
    if (sort.value === 'size') found.sort((a, b) => Number(a.size) - Number(b.size));
    if (sort.value === 'recent') found.sort((a,b)=>(Date.parse(b.created_at)||Number(b.id))-(Date.parse(a.created_at)||Number(a.id)));
    for (const tab of tabs) tab.setAttribute('aria-pressed', String(tab.dataset.mode === state.mode));
    for (const button of categoryFilters) {
      button.setAttribute('aria-pressed', String(state[button.dataset.filter] === button.dataset.value));
    }
    document.querySelector('#count').textContent = `${found.length} container${found.length === 1 ? '' : 's'}`;
    document.querySelector('#filter-count').textContent = tags.length ? `(${tags.length})` : '';
    const active = document.querySelector('#active-filters');
    active.replaceChildren(...tags.map(([key, value]) => {
      const button = document.createElement('button');
      button.className = 'tag';
      button.style.border = '0';
      button.textContent = `${value}${key === 'size' ? ' ft' : ''} ×`;
      button.setAttribute('aria-label', `Remove ${key} filter ${value}`);
      button.addEventListener('click', () => { filters.elements[key].value = ''; render(); });
      return button;
    }));
    results.innerHTML = found.length ? found.map(item=>item.live?publishedCard(item):card(item)).join('') : '<div class="empty"><p>No containers match these filters.</p><button class="outline" id="reset-results">Clear filters</button></div>';
    results.querySelectorAll('[data-cover-path]').forEach(node=>{ if(node.dataset.coverPath) window.marketDemo.showDirectoryPhoto(node,{path:node.dataset.coverPath},''); });
    startAuctionClocks();
    document.querySelector('#reset-results')?.addEventListener('click', () => filters.reset());
    const search = new URLSearchParams(tags).toString();
    history.replaceState(null, '', location.pathname + (search ? '?' + search : ''));
    updateCurrentNavigation();
  }

  for (const tab of tabs) tab.addEventListener('click', () => { filters.elements.mode.value = tab.dataset.mode; render(); });
  for (const button of categoryFilters) {
    button.addEventListener('click', () => {
      const field = filters.elements[button.dataset.filter];
      const value = button.dataset.value;
      field.value = field.value === value ? '' : value;
      render();
    });
  }
  filters.addEventListener('submit', event => event.preventDefault());
  filters.addEventListener('input', render);
  filters.addEventListener('reset', event => {
    event.preventDefault();
    for (const field of filters.querySelectorAll('input, select')) field.value = '';
    render();
  });
  sort.addEventListener('change', render);
  document.querySelector('.filter-done').addEventListener('click', () => {
    panel.open = false;
    document.querySelector('.results').scrollIntoView({block: 'start'});
    panel.querySelector('summary').focus({preventScroll: true});
  });
  render();
  loadSavedIds().then(() => { if (savedIds.size) render(); });
}

for (const dropdown of document.querySelectorAll('.nav-dropdown')) {
  document.addEventListener('click', event => {
    if (!dropdown.contains(event.target) || event.target.closest('.nav-dropdown-links a')) {
      dropdown.open = false;
    }
  });
  dropdown.addEventListener('keydown', event => {
    if (event.key === 'Escape' && dropdown.open) {
      dropdown.open = false;
      dropdown.querySelector('summary').focus();
    }
  });
}
