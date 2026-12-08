(() => {
  const root = document.querySelector('#market-content');
  const status = document.querySelector('#market-status');
  const page = document.body.dataset.marketPage;
  const config = window.marketConfig;
  const query = new URLSearchParams(location.search);
  const uuidPattern = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
  const listingId = uuidPattern.test(query.get('id') || '') ? query.get('id') : null;
  const modes = ['Buy Now','Hire','Auction'];
  let pendingListingIds = new Set();
  let listingStats = new Map();
  function visitorId() {
    try {
      let value = localStorage.getItem('cj-visitor');
      if (!/^[0-9a-f-]{36}$/.test(value || '')) { value = crypto.randomUUID(); localStorage.setItem('cj-visitor',value); }
      return value;
    } catch { return crypto.randomUUID(); }
  }
  async function loadListingStats(ids) {
    const wanted = ids.filter(id=>uuidPattern.test(String(id)));
    if (!wanted.length) return;
    const result = await api.rpc('my_listing_stats',{p_ids:wanted.slice(0,200)});
    for (const item of result.data || []) listingStats.set(item.listing_id,item);
  }
  const statsLine = id => { const item = listingStats.get(id); return item ? `${item.views} views · ${item.clicks} clicks · ${item.saves} saved · ${item.enquiries} enquir${item.enquiries===1?'y':'ies'}` : ''; };
  const reportLink = id => `<a href="/report/?id=${esc(id)}">Performance report</a>`;
  const stockChoices = ['In stock','In transit','Pre-sale'];
  const dayText = value => { const [y,m,d] = String(value).split('-').map(Number); return new Intl.DateTimeFormat('en-AU',{dateStyle:'medium',timeZone:'UTC'}).format(new Date(Date.UTC(y,m-1,d))); };
  const todayIso = () => { const now = new Date(); return `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`; };
  // Returns {label,arrived}: label for a container that has not arrived yet, arrived when its date has passed.
  function stockInfo(specs) {
    const stock = specs?.stock, arrival = specs?.arrival;
    if (!stock || stock === 'In stock' || !arrival) return null;
    if (arrival <= todayIso()) return {arrived:true,label:''};
    return {arrived:false,label:`${stock === 'Pre-sale' ? 'Pre-sale' : 'In transit'} · arriving ${dayText(arrival)}`};
  }
  const stockPill = row => { const info = stockInfo(row.specs); return !info ? '' : info.arrived ? ' <span class="admin-pill" data-listing-status="pending">Arrival date passed: update stock status</span>' : ` <span class="admin-pill">${esc(info.label)}</span>`; };
  const pendingPill = id => pendingListingIds.has(id) ? ' <span class="admin-pill" data-listing-status="pending">Changes awaiting review</span>' : '';
  async function loadPendingListings() {
    const result = await api.rpc('my_listing_pending');
    pendingListingIds = new Set((result.data || []).map(item=>item.listing_id));
  }
  const channels = ['Contact Us','Container Transport','Container Inspection','Customs Brokers'];
  const states = ['WA','NSW','VIC','QLD','SA','TAS','NT','ACT'];
  // Choices for the listing form. Admins and sellers pick these instead of typing them.
  const hireTerms = ['1 week','2 weeks','4 weeks','8 weeks','12 weeks','6 months','12 months'];
  const specChoices = {
    colour:['Blue','Green','Red','Brown','Grey','White','Orange','Yellow','Black','Multi-coloured'],
    doors:['Standard double doors at one end','Doors at both ends','Side door','Roller door','Open side','No doors'],
    floor:['Plywood','Bamboo','Steel','Hardwood','Other'],
    grade:['Cargo-worthy','Wind and water tight','As-is, sold for storage'],
    age:['Under 2 years','2 to 5 years','5 to 10 years','Over 10 years','Unknown'],
    gst:['Price includes GST','Price plus GST','GST not applicable'],
    features:['Valid CSC plate','Forklift pockets','Lockable lockbox','Ventilation','Power and lighting','Shelving fitted','Insulated','Recently repainted','Container number visible','Photos show the actual unit'],
    handling:['Delivery available','Pickup welcome','Inspection welcome','Forklift on site','Truck access for semi-trailers','Open weekdays only']
  };
  const specLabels = {colour:'Colour',doors:'Doors',floor:'Floor',grade:'Grade',age:'Age',gst:'GST',availability:'Availability',billing:'Billing',bond:'Bond',increment:'Bid increment',stock:'Stock status',arrival:'Expected arrival',port:'Nearest port'};
  const modeSpecs = {
    'Buy Now':{selects:[],terms:['Price negotiable','Deposit accepted','Multiple units available','Pickup within 7 days']},
    Hire:{selects:[['availability','Availability',['Available now','Within 1 week','Within 2 weeks','Made to order']],['billing','Billing',['Weekly','Fortnightly','Monthly']],['bond','Bond',['No bond','One week bond','Four weeks bond']]],
      terms:['Delivery and collection included','Delivery and collection extra','Insurance required','Site access check required','Modifications allowed']},
    Auction:{selects:[['increment','Bid increment (AUD)',['25','50','100','250','500']]],terms:['Payment before pickup','Bank transfer only','Buyer arranges transport','Seller can assist with loading']}
  };
  const quoteGroups = {'Container Transport':'carriers','Container Inspection':'inspectors','Customs Brokers':'brokers'};
  const quoteLabels = {service:'Service needed',inspectionType:'Inspection type',containerSize:'Container size',quantity:'Quantity',loadStatus:'Loaded or empty',weight:'Approximate weight',
    origin:'From',destination:'To',containerLocation:'Container location',listingLink:'Listing or link',accessArranged:'Access arranged',arrivalPort:'Arrival port',shipmentType:'Shipment type',
    commodity:'Commodity',documentsReady:'Documents ready',deliveryPostcode:'Delivery postcode',unloading:'Unloading method',siteAccess:'Site access',timeWindow:'Preferred times',requiredBy:'Needed by',notes:'Notes'};
  // One definition drives the request form, what is sent, and how the provider and admin read it. Every key is allowed by send_directory_quote (migration 046).
  const sizeChoices = ['10 ft','20 ft','40 ft','Other'], quantityChoices = [...Array.from({length:10},(_,index)=>String(index+1)),'11 to 25','26 to 50','More than 50'];
  const quoteSchemas = {
    carriers:[
      {key:'containerSize',label:'Container size',select:sizeChoices,hint:'Optional'},
      {key:'quantity',label:'How many containers',select:quantityChoices,hint:'Optional'},
      {key:'loadStatus',label:'Loaded or empty',select:['Empty','Loaded','Not sure']},
      {key:'weight',label:'Approximate weight',placeholder:'e.g. 18,000 kg loaded',hint:'Optional'},
      {key:'origin',label:'Pickup address or suburb',placeholder:'Street, suburb and postcode, or port or depot',list:'au-places',required:true},
      {key:'destination',label:'Delivery address or suburb',placeholder:'Street, suburb and postcode',list:'au-places',required:true},
      {key:'unloading',label:'Unloading at the delivery site',select:['Tilt tray, placed on the ground','Crane or forklift on site','Tail lift needed','Not sure'],hint:'Optional'},
      {key:'siteAccess',label:'Site access',placeholder:'e.g. gravel track, gate width, low wires, steep driveway',hint:'Optional',wide:true},
      {key:'timeWindow',label:'Preferred pickup and delivery times',placeholder:'e.g. weekdays 7am to 3pm',hint:'Optional'},
      {key:'requiredBy',label:'Needed by',type:'date',hint:'Optional'}],
    inspectors:[
      {key:'inspectionType',label:'What do you need?',select:['Pre-purchase check before paying','CSC plate inspection','Condition report with photos','Other']},
      {key:'containerSize',label:'Container size',select:sizeChoices,hint:'Optional'},
      {key:'quantity',label:'How many containers',select:quantityChoices,hint:'Optional'},
      {key:'containerLocation',label:'Where is the container?',placeholder:'Street, suburb and postcode, or depot',list:'au-places',required:true,wide:true},
      {key:'listingLink',label:'Listing link or lot number',placeholder:'Paste the listing link or enter the lot reference',hint:'Optional',wide:true},
      {key:'accessArranged',label:'Has the seller agreed to access?',select:['Yes, the seller agreed','Not yet','Not sure']},
      {key:'requiredBy',label:'Inspection needed by',type:'date',hint:'Optional'}],
    brokers:[
      {key:'service',label:'Service needed',select:['Customs clearance','Sea freight','Quarantine and biosecurity','Import documentation','Not sure']},
      {key:'arrivalPort',label:'Arrival port',select:['Fremantle (Perth)','Port Botany (Sydney)','Melbourne','Brisbane','Adelaide','Darwin','Hobart','Other or not sure'],required:true},
      {key:'requiredBy',label:'Expected arrival',type:'date',hint:'Optional'},
      {key:'shipmentType',label:'Shipment size',select:['Full container (FCL)','Shared container (LCL)','Not sure']},
      {key:'containerSize',label:'Container size',select:sizeChoices,hint:'Optional'},
      {key:'quantity',label:'How many containers',select:quantityChoices,hint:'Optional'},
      {key:'origin',label:'Origin country and city',placeholder:'e.g. Shanghai, China',hint:'Optional'},
      {key:'commodity',label:'What are you importing?',placeholder:'e.g. consumer goods, building materials',hint:'Optional'},
      {key:'documentsReady',label:'Documents ready',placeholder:'e.g. commercial invoice, packing list, bill of lading',hint:'Optional',wide:true},
      {key:'deliveryPostcode',label:'Delivery postcode',placeholder:'e.g. 6000',hint:'Optional'}]
  };
  const types = ['General purpose','High cube','Side opening','Refrigerated','Double door','Dangerous goods storage','Flat rack','Open top','ISO tank','Other'];
  const money = new Intl.NumberFormat('en-AU',{style:'currency',currency:'AUD'});
  const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);
  const options = values => values.map(value => `<option>${esc(value)}</option>`).join('');
  // Suggestions for free-text place fields: people can still type any suburb.
  const australianPlaces = ['Perth','Fremantle','Kwinana','Rockingham','Mandurah','Bunbury','Geraldton','Kalgoorlie','Karratha','Port Hedland','Broome','Sydney','Newcastle','Wollongong','Port Botany','Dubbo','Wagga Wagga','Albury','Melbourne','Geelong','Ballarat','Bendigo','Brisbane','Gold Coast','Sunshine Coast','Toowoomba','Townsville','Cairns','Mackay','Rockhampton','Gladstone','Adelaide','Port Adelaide','Hobart','Launceston','Devonport','Darwin','Alice Springs','Canberra'];
  const placeList = extra => `<datalist id="au-places">${options([...new Set([...australianPlaces,...(extra || [])].filter(Boolean))].sort())}</datalist>`;
  const reasonChoices = ['Please add clearer photos of the exterior, doors and interior.','Please add the container size, grade and condition details.','Please check the price and pricing terms.','Please add the exact pickup location and access details.','Please expand the description with useful detail.','Please confirm you have authority to list this container.','Please check the auction start, close and reserve details.'];
  const stateZones = {WA:'Australia/Perth',NT:'Australia/Darwin',SA:'Australia/Adelaide',QLD:'Australia/Brisbane',NSW:'Australia/Sydney',ACT:'Australia/Sydney',VIC:'Australia/Melbourne',TAS:'Australia/Hobart'};
  const world = () => window.cjWorld;
  const listingZone = source => {
    const get = name => source.elements ? source.elements[name]?.value : source[name];
    return get('time_zone') || (world() ? world().zoneFor(get('country') || 'AU',get('state')) : stateZones[get('state')] || stateZones.WA);
  };
  const nativeMoney = (value,row) => world() ? world().fmt(value,row?.currency || 'AUD') : money.format(value);
  const shownPrice = (value,row) => world() ? world().price(value,row?.currency || 'AUD') : money.format(value);
  const listedAt = (value,row) => world() ? world().listedNote(value,row?.currency || 'AUD') : '';
  const regionList = country => `<datalist id="region-list">${options(world()?.regions[country] || [])}</datalist>`;
  const wideLabel = country => (world() ? world().countryName(country || 'AU') : 'Australia')+'-wide';
  const coverageChoices = country => [wideLabel(country),...(world()?.regions[country || 'AU'] || [])].map(value=>`<label><input type="checkbox" value="${esc(value)}"> ${esc(value)}</label>`).join('');
  function syncLocale(form,trigger) {
    const w = world();
    if (!w || !form.elements.country) return;
    const country = form.elements.country.value;
    const regions = w.regions[country] || [];
    const list = form.querySelector('#region-list');
    if (list) list.innerHTML = options(regions);
    const state = form.elements.state;
    if (state && state.tagName === 'INPUT') {
      if (trigger === 'country' && regions.length && !regions.includes(state.value)) state.value = '';
      state.setCustomValidity(regions.length && state.value && !regions.includes(state.value) ? 'Choose a region from the list.' : '');
    }
    if (trigger === 'country') {
      const currency = form.elements.currency;
      if (currency && !currency.dataset.touched) currency.value = w.currencyFor(country);
    }
    const picks = form.querySelector('[data-coverage-picks]');
    if (picks && trigger === 'country') {
      picks.querySelectorAll('label').forEach(label=>label.remove());
      picks.insertAdjacentHTML('beforeend',coverageChoices(country));
    }
    const zone = form.elements.time_zone;
    if (zone && !zone.dataset.touched) zone.value = w.zoneFor(country,state?.value);
  }
  function bindLocale(form) {
    syncLocale(form);
    form.elements.country.addEventListener('change',()=>{ syncLocale(form,'country'); form.elements.state?.dispatchEvent(new Event('change',{bubbles:true})); });
    form.elements.state?.addEventListener('input',()=>syncLocale(form));
    for (const name of ['currency','time_zone']) form.elements[name]?.addEventListener('change',event=>{ event.target.dataset.touched = '1'; if (name==='currency') form.dispatchEvent(new Event('currency-change')); });
  }
  const zoneOffsetMs = (zone,ms) => {
    const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:zone,hourCycle:'h23',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit'}).formatToParts(new Date(ms)).filter(part=>part.type!=='literal').map(part=>[part.type,Number(part.value)]));
    return Date.UTC(parts.year,parts.month-1,parts.day,parts.hour,parts.minute,parts.second)-ms;
  };
  // The listing form takes wall-clock times in the pickup state's time zone and stores a UTC instant.
  const zonedToIso = (local,zone) => {
    const [day,time] = local.split('T');
    const [year,month,dayOfMonth] = day.split('-').map(Number);
    const [hour,minute] = time.split(':').map(Number);
    const guess = Date.UTC(year,month-1,dayOfMonth,hour,minute);
    return new Date(guess-zoneOffsetMs(zone,guess-zoneOffsetMs(zone,guess))).toISOString();
  };
  const isoToZonedInput = (iso,zone) => {
    const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:zone,hourCycle:'h23',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'}).formatToParts(new Date(iso)).filter(part=>part.type!=='literal').map(part=>[part.type,part.value]));
    return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`;
  };
  const zoneName = zone => new Intl.DateTimeFormat('en-AU',{timeZone:zone,timeZoneName:'short'}).formatToParts(new Date()).find(part=>part.type==='timeZoneName')?.value || zone;
  const zonedDate = (value,state,country,zoneName_) => { const zone = zoneName_ || (world() ? world().zoneFor(country || 'AU',state) : stateZones[state] || stateZones.WA); return new Intl.DateTimeFormat('en-AU',{dateStyle:'medium',timeStyle:'short',timeZone:zone}).format(new Date(value))+' '+zoneName(zone); };
  const exclusiveTerms = [['Delivery and collection included','Delivery and collection extra']];
  const reasonChecks = () => `<fieldset class="spec-checks" data-reasons><legend>Common reasons <small>Tick to add to the note</small></legend>${reasonChoices.map(reason=>`<label><input type="checkbox" value="${esc(reason)}"> ${esc(reason)}</label>`).join('')}</fieldset>`;
  const section = (title,body) => `<section class="market-panel"><h2>${title}</h2>${body}</section>`;
  const listingUrl = id => '/market/listing/?id=' + encodeURIComponent(id);
  const date = value => new Intl.DateTimeFormat('en-AU',{dateStyle:'medium',timeStyle:'short'}).format(new Date(value));
  const formData = form => Object.fromEntries(new FormData(form));
  const setStatus = (message, error = false) => {
    status.textContent = message;
    status.classList.toggle('market-status-error', error);
  };

  if (!config?.supabaseUrl || !config.publishableKey || !window.supabase) {
    root.innerHTML = section('Marketplace setup in progress','<p>Live accounts and listings will open after the database is connected.</p><a class="outline" href="/sea-containers/">Browse the site preview</a>');
    root.removeAttribute('aria-busy');
    return;
  }

  const api = window.supabase.createClient(config.supabaseUrl,config.publishableKey,{auth:{flowType:'pkce'}});
  let user, role, profile, draftId = listingId;
  let crmSync = null;
  // Plain-English versions of the sign-up and sign-in errors people are most likely to meet.
  function friendlyAuthError(message='') {
    const text = message.toLowerCase();
    if (text.includes('invalid login credentials')) return 'That email and password do not match. Check them and try again, or reset your password.';
    if (text.includes('rate limit') || text.includes('only request this after') || text.includes('too many')) return 'Too many attempts. Please wait a few minutes and try again.';
    if (text.includes('password should be') || text.includes('weak password')) return 'Choose a stronger password: at least 8 characters, ideally with letters and numbers.';
    if (text.includes('unable to validate email') || text.includes('invalid email')) return 'Enter a valid email address.';
    if (text.includes('already registered')) return 'An account with that email already exists. Sign in, or reset your password.';
    if (text.includes('signups not allowed')) return 'New sign-ups are paused. Please try again later or contact us.';
    return message;
  }
  async function unwrap(operation) {
    const {data,error} = await operation;
    if (error) throw new Error(friendlyAuthError(error.message));
    return data;
  }

  // Human check on email sign-up, sign-in, reset and resend (Cloudflare Turnstile, verified by Supabase CAPTCHA protection).
  // Off until authCaptchaEnabled and turnstileSiteKey are set in market-config.js. Turn it on only together with the Supabase setting.
  const captchaOn = config.authCaptchaEnabled === true && Boolean(config.turnstileSiteKey);
  let captchaToken = '', captchaWidget = null, turnstileReady = null;
  function loadTurnstile() {
    if (window.turnstile) return Promise.resolve();
    turnstileReady ||= new Promise((resolve,reject)=>{
      const script = document.createElement('script');
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      script.async = true;
      script.onload = resolve;
      script.onerror = () => { turnstileReady = null; reject(new Error('The human check could not load.')); };
      document.head.append(script);
    });
    return turnstileReady;
  }
  async function mountCaptcha() {
    if (captchaWidget !== null && window.turnstile) { try { window.turnstile.remove(captchaWidget); } catch { /* already gone */ } }
    captchaWidget = null; captchaToken = '';
    const holder = root.querySelector('[data-captcha]');
    if (!captchaOn || !holder) return;
    try {
      await loadTurnstile();
      captchaWidget = window.turnstile.render(holder,{
        sitekey:config.turnstileSiteKey,
        callback:token=>{ captchaToken = token; },
        'expired-callback':()=>{ captchaToken = ''; },
        'error-callback':()=>{ captchaToken = ''; }
      });
    } catch (error) { setStatus('The human check could not load. Check your connection and refresh the page.',true); }
  }
  function captchaOptions() {
    if (!captchaOn) return {};
    if (!captchaToken) throw new Error('Please complete the human check first.');
    return {captchaToken};
  }
  const resetCaptcha = () => { captchaToken = ''; if (captchaWidget !== null && window.turnstile) { try { window.turnstile.reset(captchaWidget); } catch { /* widget removed */ } } };
  const captchaHolder = captchaOn ? '<div class="market-captcha" data-captcha></div>' : '';

  // Admin "log in as this user". The admin's own session is kept in this tab (sessionStorage) so one click returns to admin.
  async function startImpersonation(target,name) {
    const session = (await api.auth.getSession()).data.session;
    if (!session) throw new Error('Sign in again.');
    setStatus('Switching…');
    const {data,error} = await api.functions.invoke('admin-impersonate',{body:{target}});
    if (error || !data?.token_hash) {
      let detail = ''; try { detail = (await error.context.json()).error; } catch { /* no body */ }
      throw new Error(detail || 'Could not switch to this user.');
    }
    sessionStorage.setItem('cj-admin-return',JSON.stringify({access_token:session.access_token,refresh_token:session.refresh_token,target,name}));
    const {error:otpError} = await api.auth.verifyOtp({token_hash:data.token_hash,type:'magiclink'});
    if (otpError) { sessionStorage.removeItem('cj-admin-return'); throw new Error('Could not switch to this user.'); }
    location.assign('/account/');
  }
  function impersonationState() {
    try { const saved = JSON.parse(sessionStorage.getItem('cj-admin-return') || 'null'); return saved && user && saved.target === user.id ? saved : null; } catch { return null; }
  }
  function showImpersonationBanner(saved) {
    if (document.querySelector('.impersonation-bar')) return;
    const bar = document.createElement('div');
    bar.className = 'impersonation-bar'; bar.setAttribute('role','status');
    bar.innerHTML = `<span>You are signed in as <strong>${esc(saved.name || user.email)}</strong> (admin switch). Actions you take here happen as this user.</span><button type="button">Return to admin</button>`;
    bar.querySelector('button').addEventListener('click',async event=>{
      event.currentTarget.disabled = true;
      const {error} = await api.auth.setSession({access_token:saved.access_token,refresh_token:saved.refresh_token});
      sessionStorage.removeItem('cj-admin-return');
      if (error) { await api.auth.signOut(); location.assign('/admin/'); return; }
      await api.rpc('admin_end_impersonation',{p_target:saved.target});
      location.assign('/admin/');
    });
    document.body.prepend(bar);
  }

  function accountLine() {
    const type = accountTypes[user?.user_metadata?.account_type];
    return `<p class="market-account-line">Signed in as <strong>${esc(user?.email || '')}</strong> · Account type: <strong>${esc(type ? type.label : 'Not chosen yet')}</strong> · <a href="/submit-listing/?changetype=1">${type ? 'Change' : 'Choose'}</a></p>`;
  }
  function typeChooser() {
    return section('What do you want to do on Container Junction?',`<p>Choose the option that fits you best. This sets up your member area, and you can change it later.</p>
      <div class="market-type-grid">${Object.entries(accountTypes).map(([key,type])=>`<button type="button" class="market-type-card" data-choose-type="${key}"><strong>${esc(type.label)}</strong><span>${esc(type.steps[0])}</span></button>`).join('')}</div>`);
  }
  async function createMemberProfile(type) {
    if (profile) return true;
    const meta = user.user_metadata || {};
    const name = (meta.name || user.email.split('@')[0]).slice(0,120).trim() || 'Member';
    const {error} = await api.from('profiles').upsert({id:user.id,display_name:name,seller_type:type.seller_type,country:'AU'});
    if (error) return false;
    profile = await unwrap(api.from('profiles').select('*').eq('id',user.id).maybeSingle());
    return true;
  }
  function signedInPanel() {
    const adminLink = role === 'superadmin' || role === 'reviewer' ? '<a class="outline" href="/admin/">Admin</a>' : '';
    return accountLine() + `<div class="market-actions"><a class="outline" href="/account/">My Account</a><a class="outline" href="/submit-listing/">Submit Listing</a>${adminLink}<button type="button" class="outline" data-sign-out>Sign Out</button></div>`;
  }

  const mode = query.get('mode');
  const signup = mode === 'signup' && page !== 'admin';
  const resetRequested = page === 'account' && mode === 'reset';
  const forgotPassword = mode === 'forgot' || resetRequested;
  const isStaff = () => ['superadmin', 'reviewer'].includes(role);
  const accountUrl = mode => location.pathname + '?' + new URLSearchParams({...Object.fromEntries(query), mode});
  // A half-finished quote request is kept for a day so sign-in or sign-up never loses it.
  const draftKey = 'cj-request-draft';
  const taskUrl = () => { const params = new URLSearchParams(location.search); params.delete('mode'); params.delete('type'); const text = params.toString(); return location.pathname + (text ? '?' + text : ''); };
  const readDraft = () => { try { const draft = JSON.parse(localStorage.getItem(draftKey) || 'null'); if (!draft || Date.now() - draft.saved > 864e5) { localStorage.removeItem(draftKey); return null; } return draft; } catch { return null; } };
  const saveDraft = form => { try { const values = {}; for (const [key,value] of new FormData(form)) if (value !== '') values[key] = String(value).slice(0,3000); localStorage.setItem(draftKey,JSON.stringify({url:taskUrl(),saved:Date.now(),values})); } catch { /* storage unavailable */ } };
  const clearDraft = () => { try { localStorage.removeItem(draftKey); } catch { /* storage unavailable */ } };
  const verificationUrl = new URL('/account/',location.origin).href;
  const recoveryUrl = new URL('/account/?mode=reset',location.origin).href;

  // Sign-up account types. The choice is saved with the account and used after email confirmation to set up the member area.
  const accountTypes = {
    buyer:{label:'Buy containers',seller_type:'Private Seller',next:'/market/',welcome:'Welcome to Container Junction.',steps:['Browse containers for sale and hire','Save favourites and compare them','Send enquiries to sellers and providers'],cta:'Browse containers'},
    seller:{label:'Sell or hire out containers',seller_type:'Private Seller',next:'/submit-listing/',welcome:'Welcome to Container Junction.',steps:['Add your seller details','Create your first listing with photos and price','Our team reviews it before it goes live, usually within 1 business day'],cta:'Create my first listing'},
    broker:{label:'Customs broker',seller_type:'Business Seller',next:'/account/?view=directory&new=1&group=brokers',welcome:'Welcome to Container Junction.',steps:['Create your customs broker profile','Add your licence details so we can verify you (private)','Receive quote requests in your member area'],cta:'Create my profile'},
    carrier:{label:'Transport provider',seller_type:'Business Seller',next:'/account/?view=directory&new=1&group=carriers',welcome:'Welcome to Container Junction.',steps:['Create your transport profile','Add your licence and insurance details so we can verify you (private)','Receive quote requests in your member area'],cta:'Create my profile'},
    inspector:{label:'Container inspector',seller_type:'Business Seller',next:'/account/?view=directory&new=1&group=inspectors',welcome:'Welcome to Container Junction.',steps:['Create your inspector profile','Add your accreditation details so we can verify you (private)','Receive inspection requests in your member area'],cta:'Create my profile'}
  };
  function bindResend(email) {
    const resend = root.querySelector('[data-resend]');
    mountCaptcha();
    resend?.addEventListener('click',async ()=>{
      let human;
      try { human = captchaOptions(); } catch (error) { setStatus(error.message,true); return; }
      resend.disabled = true;
      const {error} = await api.auth.resend({type:'signup',email,options:{emailRedirectTo:verificationUrl,...human}});
      resetCaptcha();
      setStatus(error ? friendlyAuthError(error.message) : 'We sent the email again.',Boolean(error));
      setTimeout(()=>{ resend.disabled = false; },30000);
    });
  }
  function confirmationCard(email) {
    return `<div class="market-auth-card">${section('Check your email',`
      <p class="market-confirm-lead">We sent a confirmation link to <strong>${esc(email)}</strong>.</p>
      <ol class="market-confirm-steps"><li>Open the email from Container Junction.</li><li>Select the confirmation link in it.</li><li>You return here signed in, and we set up your member area for you.</li></ol>
      <p class="market-auth-hint">Not there after a few minutes? Check your spam or junk folder. Already have an account? <a href="${esc(accountUrl('signin'))}">Sign in</a> or <a href="${esc(accountUrl('forgot'))}">reset your password</a>.</p>
      ${captchaHolder}
      <div class="market-actions"><button type="button" class="outline" data-resend>Resend the email</button><a class="outline" href="${esc(accountUrl('signup'))}">Use a different email</a></div>`)}</div>`;
  }
  // First visit after confirmation: create the profile and send the person to the right starting point.
  async function onboardNewMember() {
    const meta = user?.user_metadata || {};
    const type = accountTypes[meta.account_type];
    if (!user || profile || !type) return false;
    if (!(await createMemberProfile(type))) return false;
    root.innerHTML = `<div class="market-auth-card">${section('Your email is confirmed',`
      <p class="market-confirm-lead"><strong>${esc(type.welcome)}</strong> Your member area is ready.</p>
      <p class="market-auth-hint">Next steps for ${esc(type.label.toLowerCase())}:</p>
      <ol class="market-confirm-steps">${type.steps.map(step=>`<li>${esc(step)}</li>`).join('')}</ol>
      <div class="market-actions"><a class="btn" href="${esc(type.next)}">${esc(type.cta)}</a><a class="outline" href="/account/?view=overview">Go to my member area</a></div>`)}</div>`;
    root.removeAttribute('aria-busy');
    return true;
  }
  // A confirmation or reset link that has expired or was already used comes back with an error in the address.
  function linkProblem() {
    const params = new URLSearchParams(location.search + '&' + location.hash.replace(/^#/,''));
    return params.get('error_code') || params.get('error') ? (params.get('error_code') || params.get('error')) : '';
  }
  function expiredLinkCard() {
    return `<div class="market-auth-card">${section('That link has expired or was already used',`
      <p>Confirmation links work once and expire after an hour. If you already confirmed, just sign in. Otherwise we can send a new link.</p>
      <form id="market-resend-link"><label>Email address<input type="email" name="email" autocomplete="email" required></label>${captchaHolder}<button class="btn">Send a new link</button></form>
      <div class="market-actions"><a class="outline" href="${esc(accountUrl('signin'))}">Sign in</a><a class="outline" href="${esc(accountUrl('signup'))}">Start again</a></div>`)}</div>`;
  }

  // Coming back from Google: apply the account type chosen on the Sign Up tab, then return to the task the person started.
  async function finishGoogleReturn() {
    let type = '', back = '';
    try {
      type = localStorage.getItem('cj-google-type') || ''; back = localStorage.getItem('cj-oauth-return') || '';
      localStorage.removeItem('cj-google-type'); localStorage.removeItem('cj-oauth-return');
    } catch { /* storage unavailable */ }
    if (!type && !back) return false;
    if (accountTypes[type] && !profile && !accountTypes[user.user_metadata?.account_type]) {
      const {data} = await api.auth.updateUser({data:{account_type:type}});
      user = data?.user || user;
    }
    const onboarding = !profile && accountTypes[user.user_metadata?.account_type];
    if (onboarding || !/^\/(?!\/)/.test(back) || back.startsWith('/account/')) return false;
    location.replace(back);
    return true;
  }

  function signIn() {
    const title = signup ? 'Create your account' : forgotPassword ? 'Reset your password' : page === 'admin' ? 'Sign in to Marketplace Admin' : 'Sign in';
    const names = signup ? `<div class="market-fields">
      <label>First name<input name="firstName" autocomplete="given-name" maxlength="60" required></label>
      <label>Last name<input name="lastName" autocomplete="family-name" maxlength="60" required></label>
    </div>
    <label>What do you want to do?<select name="accountType" required><option value="">Choose one</option>${Object.entries(accountTypes).map(([key,type])=>`<option value="${key}"${key===query.get('type')?' selected':''}>${esc(type.label)}</option>`).join('')}</select></label>` : '';
    const password = forgotPassword ? '' : `<label>Password<input type="password" name="password"
      autocomplete="${signup ? 'new-password' : 'current-password'}" ${signup ? 'minlength="8"' : ''} required></label>`;
    const buttonLabel = signup ? 'Create Account' : forgotPassword ? 'Send Reset Link' : 'Sign In';
    const tabs = page === 'admin' ? '' : `<nav class="market-auth-tabs" aria-label="Account options">
      <a href="${esc(accountUrl('signin'))}"${!signup && !forgotPassword ? ' aria-current="page"' : ''}>Sign In</a>
      <a href="${esc(accountUrl('signup'))}"${signup ? ' aria-current="page"' : ''}>Sign Up</a>
    </nav>`;
    const kept = page === 'request' && readDraft() ? '<p class="market-note" role="status">Your request details are saved. Sign in or create a free account and we bring you straight back to it.</p>' : '';
    const googleOn = config.googleSignInEnabled === true && page !== 'admin' && !forgotPassword;
    const google = googleOn ? `<button type="button" class="outline market-google" data-google><svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg><span>${signup ? 'Sign up with Google' : 'Sign in with Google'}</span></button>
      <p class="market-auth-divider"><span>or use your email</span></p>` : '';
    return `<div class="market-auth-card">${section(title,`${tabs}${kept}${google}
      <form id="market-login">${names}
        <label>Email address<input type="email" name="email" autocomplete="email" required></label>
        ${password}${signup ? '<p class="market-auth-hint">Use at least 8 characters.</p>' : ''}
        ${captchaHolder}
        <button class="btn">${buttonLabel}</button>
      </form>
      ${!signup && !forgotPassword ? `<p><a href="${esc(accountUrl('forgot'))}">Forgot password?</a></p>` : forgotPassword ? `<p><a href="${esc(accountUrl('signin'))}">Back to sign in</a></p>` : ''}
    `)}</div>`;
  }

  function updatePasswordForm() {
    return `<div class="market-auth-card">${section('Choose a new password', `
      <form id="market-reset">
        <label>New password<input type="password" name="password" autocomplete="new-password" minlength="8" required></label>
        <p class="market-auth-hint">Use at least 8 characters.</p>
        <button class="btn">Update Password</button>
      </form>`)}</div>`;
  }

  async function finishSignIn() {
    role = await unwrap(api.rpc('market_role'));
    if (isStaff()) location.replace('/admin/');
    else location.replace(taskUrl());
  }

  function syncContact() {
    if (crmSync || !config.syncContactEnabled) return;
    crmSync = api.functions.invoke('sync-contact').then(({error}) => {
      if (error) setStatus('Your account is saved. CRM sync could not be confirmed.', true);
    }).finally(() => { crmSync = null; });
  }

  const typedConfirm = what => prompt(what+'\n\nThis permanently deletes the data and cannot be undone. Type DELETE to confirm.') === 'DELETE';

  function bind(selector, event, handler) {
    const element = root.querySelector(selector);
    if (!element) return;
    element.addEventListener(event, async e => {
      e.preventDefault();
      const buttons = element.matches('form') ? [...element.querySelectorAll('button')] : element.matches('button') ? [element] : [];
      buttons.forEach(button => { button.disabled = true; });
      setStatus('');
      try { await handler(element,e); }
      catch (error) {
        setStatus(error.message || 'Something went wrong.', true);
        status.scrollIntoView({block:'nearest'});
      }
      finally { buttons.forEach(button => { button.disabled = false; }); }
    });
  }

  function profilePanel() {
    return section('Your seller profile', `<form id="market-profile">
      <div class="market-fields">
      <label>Display name or business name<input name="display_name" maxlength="120" value="${esc(profile?.display_name || user.user_metadata?.name)}" required></label>
      <label>Seller type<select name="seller_type">${options(['Private Seller','Business Seller'])}</select></label>
      <label>Mobile number <small>Optional, with country code</small><input type="tel" name="mobile" autocomplete="tel" placeholder="+61412345678" pattern="\\+[1-9][0-9]{7,14}" title="Use the international format, for example +61412345678" value="${esc(profile?.mobile)}"></label>
      <label>Suburb or city <small>Optional</small><input name="city" maxlength="100" list="au-places" value="${esc(profile?.city)}"></label>${placeList()}
      <label>Country<select name="country">${world() ? world().countryOptions(profile?.country || world().country()) : '<option value="AU">Australia</option>'}</select></label>
      <label>State, province or region <small>Optional</small><input name="state" list="region-list" maxlength="60" value="${esc(profile?.state)}"></label>${regionList(profile?.country || world()?.country() || 'AU')}
      <label>Postcode or ZIP <small>Optional</small><input name="postcode" maxlength="16" value="${esc(profile?.postcode)}"></label>
      </div><label><input type="checkbox" name="show_mobile" ${profile?.show_mobile ? 'checked' : ''}> Show my mobile number to visitors on my published listings</label>
      <button class="btn">Save Profile</button></form>`);
  }

  const statusPill = value => `<span class="admin-pill">${esc(titleCase(value || 'new'))}</span>`;
  function quoteDetails(details) {
    const entries = Object.keys(quoteLabels).filter(key => details?.[key]).map(key => [key,details[key]]);
    return entries.length ? `<dl class="profile-specs">${entries.map(([key,value])=>`<div><dt>${quoteLabels[key]}</dt><dd>${esc(value)}</dd></div>`).join('')}</dl>` : '';
  }

  async function enquiriesPanel() {
    const selectedChannel = query.get('channel');
    const columns = 'id,listing_id,author_id,seller_id,recipient_user_id,recipient_kind,channel,body,details,status,share_contact,created_at';
    const legacyColumns = 'id,listing_id,author_id,seller_id,channel,body,created_at';
    const build = fields => {
      let request = api.from('market_enquiries').select(fields).order('created_at',{ascending:false}).limit(50);
      if (channels.includes(selectedChannel)) request = request.eq('channel',selectedChannel);
      return request;
    };
    // Falls back to the original columns if enquiry routing migration 012 has not been applied yet.
    let found = await build(columns);
    const routed = !found.error;
    if (!routed) found = await build(legacyColumns);
    const messages = await unwrap(found);
    const replies = messages.length ? await unwrap(api.from('market_enquiry_replies').select('enquiry_id,author_id,body,created_at')
      .in('enquiry_id',messages.map(row=>row.id)).order('created_at',{ascending:true}).limit(200)) : [];
    const shared = new Map();
    await Promise.all(messages.filter(row=>routed && row.share_contact && row.recipient_user_id===user.id).map(async row=>{
      const {data} = await api.rpc('enquiry_sender_contact',{p_enquiry:row.id});
      if (data?.length) shared.set(row.id,data[0]);
    }));
    return section(channels.includes(selectedChannel) ? selectedChannel + ' enquiries' : 'Enquiries', messages.length ? `<ul class="market-enquiry-list">${messages.map(row => {
      const thread = replies.filter(reply=>reply.enquiry_id===row.id);
      const isRecipient = routed && row.recipient_user_id === user.id;
      const canReply = user.id === row.author_id || user.id === row.seller_id || isRecipient || (!row.seller_id && !row.recipient_user_id && role === 'superadmin');
      const contact = shared.get(row.id);
      return `<li><details><summary><strong>${esc(row.channel)}</strong> · ${esc(date(row.created_at))}${routed ? ' · ' + statusPill(row.status) : ''}</summary>
      ${row.listing_id ? `<a href="${listingUrl(row.listing_id)}">View listing</a>` : ''}
      ${routed ? quoteDetails(row.details) : ''}
      <p class="market-note"><strong>${row.author_id===user.id ? 'You' : 'Enquiry'}</strong><br>${esc(row.body)}</p>
      ${contact ? `<p class="market-note"><strong>Contact details shared with you</strong><br>${esc(contact.name)}${contact.mobile ? ' · ' + esc(contact.mobile) : ''} · ${esc(contact.email)}</p>`
        : isRecipient && row.recipient_kind==='provider' ? '<p class="market-note">The sender kept their contact details private. Reply here to respond.</p>' : ''}
      ${thread.map(reply=>`<p class="market-note"><strong>${reply.author_id===user.id ? 'You' : 'Reply'}</strong> · ${esc(date(reply.created_at))}<br>${esc(reply.body)}</p>`).join('')}
      ${isRecipient ? `<div class="market-actions">${row.status==='new' ? `<button type="button" class="outline" data-enquiry-status="${row.id}" data-status="read">Mark as read</button>` : ''}${row.status!=='closed' ? `<button type="button" class="outline" data-enquiry-status="${row.id}" data-status="closed">Close request</button>` : ''}</div>` : ''}
      ${canReply ? `<form data-reply="${row.id}"><label>Reply<textarea name="body" minlength="2" maxlength="3000" rows="2" required></textarea></label><button class="outline">Send Reply</button></form>` : ''}
      </details></li>`;
    }).join('')}</ul>` : '<p>No enquiries yet.</p>');
  }

  // Super admin inbox: Contact Us messages, signed-in contact enquiries and directory requests waiting for triage.
  const stars = n => `<span class="review-stars" role="img" aria-label="${Number(n)} out of 5 stars">${'★'.repeat(Number(n))}${'☆'.repeat(5-Number(n))}</span>`;
  async function verificationQueue() {
    const {data,error} = await api.rpc('admin_provider_verifications',{p_status:'submitted'});
    if (error) return '';
    const names = {brokers:'Customs broker',carriers:'Transport provider',inspectors:'Container inspector'};
    return section(`Verification requests · ${data.length}`,adminTable(['Provider','Type','Owner','Submitted','Action'],data.map(row=>[
      esc(row.label || row.record_id),esc(names[row.group_name] || row.group_name),esc(row.owner_email || ''),esc(date(row.submitted_at)),
      `<a href="${recordEditHref('/admin/','demo',row.record_id,row.group_name)}">Review</a>`]),'No verification requests are waiting.'));
  }

  async function adminReviewsPanel() {
    const tabs = [['pending','Pending'],['reported','Reported'],['published','Published'],['rejected','Rejected or removed']];
    const tab = tabs.some(([key])=>key===query.get('tab')) ? query.get('tab') : 'pending';
    const kind = ['listing','carriers','inspectors','brokers'].includes(query.get('kind')) ? query.get('kind') : '';
    const rating = [1,2,3,4,5].includes(Number(query.get('rating'))) ? Number(query.get('rating')) : null;
    const q = (query.get('q') || '').slice(0,80);
    const {data,error} = await api.rpc('admin_list_reviews',{p_status:tab,p_kind:kind||null,p_rating:rating,p_q:q||null});
    if (error || !data) return '<p class="admin-notice">Reviews are unavailable. Check the reviews migration (202612060036) and the database connection.</p>';
    const kindNames = {listing:'Listing',carriers:'Transport provider',inspectors:'Container inspector',brokers:'Customs broker'};
    const counts = data.counts || {};
    const nav = `<nav class="admin-period" aria-label="Review queues">${tabs.map(([key,label])=>`<a href="${adminHref('reviews','&tab='+key)}"${key===tab?' aria-current="page"':''}>${label}<span class="admin-count-link">${counts[key]||0}</span></a>`).join('')}</nav>`;
    const filters = `<form class="admin-filters review-filters" method="get" action="/admin/"><input type="hidden" name="view" value="reviews"><input type="hidden" name="tab" value="${tab}">
      <label>Reviewing<select name="kind"><option value="">Everything</option>${Object.entries(kindNames).map(([key,label])=>`<option value="${key}"${key===kind?' selected':''}>${label}</option>`).join('')}</select></label>
      <label>Rating<select name="rating"><option value="">Any</option>${[5,4,3,2,1].map(n=>`<option value="${n}"${n===rating?' selected':''}>${n} star${n===1?'':'s'}</option>`).join('')}</select></label>
      <label>Search<input type="search" name="q" value="${esc(q)}" maxlength="80" placeholder="Words or reviewer email"></label>
      <button class="outline" type="submit">Apply</button></form>`;
    const reasonNames = {spam:'Spam',offensive:'Offensive',fake:'Fake or conflict of interest',personal_info:'Personal information',other:'Other'};
    const card = row => {
      const target = row.target_kind==='listing' ? (row.listing_title ? `<a href="${listingUrl(row.target_id)}">${esc(row.listing_title)} ↗</a>` : 'Listing no longer available') : esc(row.profile_label || row.target_id);
      const reports = (row.reports||[]).map(item=>`<li><strong>${esc(reasonNames[item.reason]||item.reason)}</strong>${item.note?': '+esc(item.note):''}</li>`).join('');
      const live = row.status==='published';
      return `<article class="review-card" data-review-id="${esc(row.id)}">
        <header><div>${stars(row.rating)} <strong>${esc(row.title || 'No title')}</strong></div><span class="admin-pill">${esc(titleCase(row.status))}</span></header>
        <p class="review-meta">${esc(kindNames[row.target_kind]||row.target_kind)} · ${target} · by ${esc(row.reviewer||'')}${row.reviewer_email && row.reviewer_email!==row.reviewer ? ' ('+esc(row.reviewer_email)+')' : ''} · ${esc(date(row.created_at))}${row.verified?' · <span class="admin-pill">Contacted the seller</span>':''}</p>
        <p class="review-body">${esc(row.body)}</p>
        ${row.reply?`<p class="review-reply"><strong>Reply:</strong> ${esc(row.reply)}</p>`:''}
        ${row.open_reports?`<div class="review-reports"><strong>${row.open_reports} open report${row.open_reports===1?'':'s'}</strong><ul>${reports}</ul></div>`:''}
        ${row.moderation_note?`<p class="review-meta">Moderator note: ${esc(row.moderation_note)}</p>`:''}
        <label class="review-note">Note <small>Required to reject or remove: say which policy it breaks. The reviewer sees it.</small><input type="text" maxlength="500" data-review-note></label>
        <div class="market-actions">
          ${row.status!=='published'?'<button type="button" class="btn" data-review-act="publish">Approve</button>':''}
          ${row.status==='pending'?'<button type="button" class="outline" data-review-act="reject">Reject</button>':''}
          ${live?'<button type="button" class="outline" data-review-act="remove">Remove</button>':''}
          ${row.open_reports?'<button type="button" class="outline" data-review-act="dismiss_reports">Dismiss reports</button>':''}
        </div></article>`;
    };
    return nav + filters + `<p class="admin-result-count">${data.rows.length} review${data.rows.length===1?'':'s'}</p>` +
      `<div class="review-list">${data.rows.map(card).join('') || '<p class="admin-empty">No reviews in this queue.</p>'}</div>` +
      '<p class="admin-notice">Policy: reviews must reflect a genuine experience, be plain text, and not contain personal details, abuse or spam. Disagreement alone is not a reason to remove a review.</p>';
  }

  function bindAdminReviews() {
    for (const button of root.querySelectorAll('[data-review-act]')) {
      button.addEventListener('click',async ()=>{
        const card = button.closest('[data-review-id]');
        const action = button.dataset.reviewAct;
        const note = card.querySelector('[data-review-note]').value.trim();
        if (['reject','remove'].includes(action) && !note) { setStatus('Add a note saying which policy the review breaks.',true); card.querySelector('[data-review-note]').focus(); return; }
        button.disabled = true;
        try { await unwrap(api.rpc('admin_moderate_review',{p_id:card.dataset.reviewId,p_action:action,p_note:note||null})); await start(); setStatus('Review updated.'); }
        catch (error) { button.disabled = false; setStatus(error.message || 'Could not update the review.',true); }
      });
    }
  }

  async function adminInboxPanel() {
    const filters = [['','All'],['new','New'],['read','Read'],['replied','Replied'],['closed','Closed']];
    const statusFilter = filters.some(([value])=>value && value===query.get('status')) ? query.get('status') : null;
    const channelFilter = channels.includes(query.get('channel')) ? query.get('channel') : '';
    const pageNumber = Math.min(10000,Math.max(0,Math.trunc(Number(query.get('p')) || 0)));
    const [inbox,summary,catalogue] = await Promise.all([
      api.rpc('admin_inbox',{p_status:statusFilter,p_page:pageNumber}),
      api.rpc('admin_notification_summary'),
      catalogueRecords()
    ]);
    if (inbox.error) {
      return '<p class="admin-notice">The admin inbox needs enquiry routing migration 012. Showing the basic enquiry list instead.</p>' + await enquiriesPanel();
    }
    if (catalogue.data) window.marketDemo.apply(catalogue.data);
    const rows = inbox.data.slice(0,25).filter(row=>!channelFilter || (channelFilter==='Contact Us' ? row.source==='contact' || row.label==='Contact Us' : row.label===channelFilter));
    const nav = `<nav class="admin-period" aria-label="Filter inbox by status">${filters.map(([value,label])=>`<a href="${adminHref('enquiries',(value?'&status='+value:'')+(channelFilter?'&channel='+encodeURIComponent(channelFilter):''))}"${(value||null)===statusFilter?' aria-current="page"':''}>${label}</a>`).join('')}</nav>`;
    const delivery = {queued:'Waiting to send',pending:'Waiting to send',sending:'Sending',retry:'Will retry',sent:'Sent',dead:'Failed',suppressed:'Address blocked'};
    const table = adminTable(['Received','Type','Route','Status','Delivery','Preview','Action'],rows.map(row=>[
      esc(date(row.created_at)), esc(row.label), esc(titleCase(row.route)), statusPill(row.status),
      row.delivery ? esc(delivery[row.delivery] || row.delivery) : 'Not queued', esc(row.preview),
      `<button type="button" class="outline" data-open-inbox="${esc(row.source)}" data-id="${esc(row.id)}">Open</button>`
    ]),'No messages match this filter.');
    const paging = `<p class="admin-result-count">${pageNumber>0?`<a href="${adminHref('enquiries','&p='+(pageNumber-1)+(statusFilter?'&status='+statusFilter:''))}">Newer</a> · `:''}Page ${pageNumber+1}${inbox.data.length>25?` · <a href="${adminHref('enquiries','&p='+(pageNumber+1)+(statusFilter?'&status='+statusFilter:''))}">Older</a>`:''}</p>`;
    let deliveryPanel = '';
    if (summary.data) {
      const counts = summary.data.counts || {};
      deliveryPanel = section('Notification delivery',
        metricCards([
          ['Waiting or retrying',(counts.pending||0)+(counts.retry||0)+(counts.sending||0),adminHref('enquiries'),'Queued emails'],
          ['Failed',counts.dead||0,adminHref('enquiries'),'Need attention'],
          ['Unanswered over 1 day',summary.data.unanswered_over_1_day,adminHref('enquiries','&status=new'),'Admin and triage requests']
        ]) + (summary.data.dead.length ? adminTable(['Notification','Type','Attempts','Last error','Action'],summary.data.dead.map(item=>[
          esc(String(item.id)),esc(titleCase(item.kind)),esc(String(item.attempts)),esc(item.last_error || ''),
          `<button type="button" class="outline" data-retry-notification="${esc(String(item.id))}">Retry</button>`
        ]),'') : '<p class="admin-empty">No failed notifications.</p>'));
    }
    return nav + section('Inbox',table + paging) + '<div id="inbox-detail" role="region" aria-live="polite" aria-label="Selected message"></div>' + deliveryPanel;
  }

  async function adminCrmPanel() {
    const statuses = [['','All'],['pending','Waiting'],['retry','Retrying'],['synced','Synced'],['dead','Failed'],['skipped','Skipped']];
    const statusFilter = statuses.some(([value])=>value && value===query.get('status')) ? query.get('status') : null;
    const pageNumber = Math.min(10000,Math.max(0,Math.trunc(Number(query.get('p')) || 0)));
    const [summary,list] = await Promise.all([api.rpc('admin_crm_sync_summary'),api.rpc('admin_crm_sync_list',{p_status:statusFilter,p_page:pageNumber})]);
    if (summary.error || list.error) return section('CRM Sync','<p class="admin-notice">CRM sync needs migration 049 (GoHighLevel sync) to be applied to this database.</p>');
    const counts = summary.data.counts || {};
    const flags = summary.data.flags || {};
    const rows = list.data.slice(0,25);
    const labels = {pending:'Waiting',syncing:'Syncing',retry:'Retrying',synced:'Synced',dead:'Failed',skipped:'Skipped'};
    const nav = `<nav class="admin-period" aria-label="Filter CRM sync by status">${statuses.map(([value,label])=>`<a href="${adminHref('crm',value?'&status='+value:'')}"${(value||null)===statusFilter?' aria-current="page"':''}>${label}</a>`).join('')}</nav>`;
    const table = adminTable(['Person','Type','Status','Tags in GHL','Last synced','Detail','Action'],rows.map(row=>[
      `<strong>${esc(row.label || row.email || 'Unknown')}</strong><br><small>${esc(row.email || '')}</small>`,
      row.kind==='contact' ? 'Contact Us sender' : 'Member',
      `<span class="admin-pill">${esc(labels[row.status] || row.status)}</span>`,
      (row.tags||[]).length ? `<span class="crm-tags">${row.tags.map(tag=>`<code>${esc(tag)}</code>`).join(' ')}</span>` : '—',
      row.synced_at ? esc(date(row.synced_at)) : 'Not yet',
      esc(row.last_error || (row.attempts>1 ? 'Attempt '+row.attempts : '')) || '—',
      ['dead','retry'].includes(row.status) ? `<button type="button" class="outline" data-crm-retry="${esc(row.key)}">Retry</button>` : '—'
    ]),'No people match this filter.');
    const paging = `<p class="admin-result-count">${pageNumber>0?`<a href="${adminHref('crm','&p='+(pageNumber-1)+(statusFilter?'&status='+statusFilter:''))}">Newer</a> · `:''}Page ${pageNumber+1}${list.data.length>25?` · <a href="${adminHref('crm','&p='+(pageNumber+1)+(statusFilter?'&status='+statusFilter:''))}">Older</a>`:''}</p>`;
    const state = flags.ghl_sync ? 'on' : 'off';
    return section('GoHighLevel sync',`<p>The CRM sync is <strong>${state}</strong>${flags.ghl_sync ? '' : '. Nothing is queued or sent while it is off. Turn it on in Settings after the owner steps are done.'}${flags.ghl_sync_contact_us ? ' Contact Us senders are included.' : ''}</p>` +
      metricCards([
        ['Synced',counts.synced||0,adminHref('crm','&status=synced'),'Saved in GHL with tags'],
        ['Waiting or retrying',(counts.pending||0)+(counts.retry||0)+(counts.syncing||0),adminHref('crm','&status=pending'),'Queued'],
        ['Failed',counts.dead||0,adminHref('crm','&status=dead'),'Need a retry'],
        ['Skipped',counts.skipped||0,adminHref('crm','&status=skipped'),'Staff, sample or unconfirmed']
      ]) + `<div class="market-actions"><button type="button" class="outline" data-crm-retry-all${counts.dead?'':' disabled'}>Retry all failed</button>
        <button type="button" class="outline" data-crm-backfill${flags.ghl_sync?'':' disabled'}>Queue existing members</button></div>
        <p class="market-note">Queue existing members sends every confirmed member to GHL once. Staff and sample accounts are skipped. Message text, listing text and bid amounts are never sent.</p>`) +
      nav + section('People',table + paging);
  }

  async function showInboxItem(source,id) {
    const holder = root.querySelector('#inbox-detail');
    if (source === 'contact') {
      const message = await unwrap(api.rpc('admin_open_contact_message',{p_id:id}));
      holder.innerHTML = section('Contact message',`<dl class="profile-specs">
        <div><dt>From</dt><dd>${esc(message.name)}</dd></div>
        <div><dt>Email</dt><dd><a href="mailto:${esc(message.email)}">${esc(message.email)}</a></dd></div>
        <div><dt>Topic</dt><dd>${esc(message.topic)}</dd></div>
        ${message.reference ? `<div><dt>Reference</dt><dd>${esc(message.reference)}</dd></div>` : ''}
        <div><dt>Received</dt><dd>${esc(date(message.created_at))}</dd></div></dl>
        <p class="market-note">${esc(message.message)}</p>
        <p class="market-note">Reply to the sender by email. Opening a message marks it as read.</p>`);
    } else {
      const item = await unwrap(api.rpc('admin_open_enquiry',{p_id:id}));
      const thread = await unwrap(api.from('market_enquiry_replies').select('author_id,body,created_at').eq('enquiry_id',id).order('created_at',{ascending:true}).limit(100));
      const group = item.provider_group || quoteGroups[item.channel];
      const providers = group ? window.marketDemo.all(group).filter(record=>record.live && !record.hidden) : [];
      holder.innerHTML = section(esc(item.channel),`<dl class="profile-specs">
        <div><dt>From</dt><dd>${esc(item.author_name || item.author_email)} (${esc(item.author_email)})</dd></div>
        <div><dt>Received</dt><dd>${esc(date(item.created_at))}</dd></div>
        <div><dt>Route</dt><dd>${esc(titleCase(item.recipient_kind))}</dd></div>
        ${item.provider_id ? `<div><dt>Chosen provider</dt><dd>${esc((group ? window.marketDemo.all(group).find(record=>record.id===item.provider_id)?.name : '') || item.provider_id)}</dd></div>` : ''}
        <div><dt>Contact sharing</dt><dd>${item.share_contact ? 'Sender agreed to share contact details with the provider' : 'Not shared'}</dd></div></dl>
        ${quoteDetails(item.details)}
        <p class="market-note">${esc(item.body)}</p>
        ${thread.map(reply=>`<p class="market-note"><strong>${reply.author_id===user.id ? 'You' : 'Reply'}</strong> · ${esc(date(reply.created_at))}<br>${esc(reply.body)}</p>`).join('')}
        ${item.recipient_kind==='admin_triage' && providers.length ? `<form id="inbox-route"><label>Route this request to a provider<select name="provider" required><option value="">Choose a live provider</option>${providers.map(record=>`<option value="${esc(record.id)}">${esc(record.name)}</option>`).join('')}</select></label><button class="btn">Route Request</button></form>`
          : item.recipient_kind==='admin_triage' ? '<p class="admin-notice">No live, published provider is available to route this request to.</p>' : ''}
        <form data-inbox-reply="${esc(id)}"><label>Reply to the sender<textarea name="body" minlength="2" maxlength="3000" rows="2" required></textarea></label><button class="outline">Send Reply</button></form>`);
      bind(`[data-inbox-reply="${id}"]`,'submit',async form=>{
        await unwrap(api.rpc('reply_to_market_enquiry',{p_id:id,p_body:form.elements.body.value}));
        await showInboxItem(source,id);
        setStatus('Reply sent.');
      });
      bind('#inbox-route','submit',async form=>{
        await unwrap(api.rpc('route_enquiry',{p_enquiry:id,p_group:group,p_provider_id:form.elements.provider.value}));
        await start();
        setStatus('Request routed to the provider.');
      });
    }
    holder.scrollIntoView({block:'nearest'});
  }

  async function flagsPanel() {
    const {data,error} = await api.rpc('get_feature_flags');
    if (error) return section('Enquiry routing switches','<p class="admin-notice">Enquiry routing migration 012 has not been applied to this database.</p>');
    const info = {
      contact_us:'Accept Contact Us messages from the website and queue email for the info mailbox.',
      ghl_sync:'Save members to GoHighLevel as contacts with tags. The CRM Sync view shows status. Also needs the ghl-sync worker and GHL secrets.',
      ghl_sync_contact_us:'Also save anonymous Contact Us senders (name and email only, no message) to GoHighLevel.',
      listing_notifications:'Queue email notifications for listing enquiries, replies and directory quotes.',
      auction_bidding:'Let signed-in members with a confirmed email place bids on live auctions. No payment is taken; winner and seller continue in Enquiries.',
      directory_quotes:'Accept directory quote requests and route them to providers or admin triage.',
      require_verified_email:'Block enquiries and quotes from accounts whose email is not confirmed. Turn on only after Confirm email is enabled in Supabase Authentication.'
    };
    return section('Enquiry routing switches','<p>All switches start off. No email is sent until a delivery worker and an email provider are configured.</p>' +
      adminTable(['Switch','What it does','State','Action'],Object.keys(info).map(name=>[
        esc(titleCase(name)),esc(info[name]),data[name] ? 'On' : 'Off',
        `<button type="button" class="outline" data-flag="${name}" data-enabled="${data[name] ? 'false' : 'true'}">${data[name] ? 'Turn off' : 'Turn on'}</button>`
      ]),''));
  }

  function auditNote(note) {
    if (!note || note === '{}') return '—';
    try {
      const value = JSON.parse(note);
      const text = Object.values(value).filter(item=>item!==null && item!=='').join(' · ');
      return text || '—';
    } catch { return note; }
  }

  async function aiConnectionPanel() {
    const result = await api.rpc('list_ai_tokens');
    if (result.error) return section('Connect your AI assistant','<p class="admin-notice">AI connections need the latest database update (migration 031).</p>');
    const url = config.supabaseUrl + '/functions/v1/cj-mcp';
    const rows = (result.data || []).map(token=>{
      const active = !token.revoked_at && new Date(token.expires_at) > new Date();
      return [esc(token.name),`<code>${esc(token.prefix)}…</code>`,esc(date(token.created_at)),token.last_used_at ? esc(date(token.last_used_at)) : 'Never',
        token.revoked_at ? 'Revoked' : active ? 'Active' : 'Expired',
        active ? `<button type="button" class="text-btn" data-revoke-ai="${esc(token.id)}">Revoke</button>` : '—'];
    });
    return section('Connect your AI assistant',`<p>Let your own Claude read your Container Junction account and answer questions like “how many enquiries are new?” or “which of my listings are still pending?”. It can only <strong>read</strong>, and only what you can already see. Create a connection, then add it to Claude as a custom connector.</p>
      <ol class="market-steps"><li>Create a connection below and copy the token. It is shown once.</li>
      <li>In Claude, add a custom connector with this address: <code class="ai-url">${esc(url)}</code> and enter the token as the bearer token (API key) when asked.</li>
      <li>In Claude Code: <code>claude mcp add --transport http container-junction ${esc(url)} --header "Authorization: Bearer YOUR_TOKEN"</code></li></ol>
      <p class="market-note">ChatGPT connectors currently need a sign-in flow we do not offer yet, so they are not supported. Revoke a connection at any time and it stops working immediately.</p>
      <form id="ai-token-create" class="market-inline-form"><label>Name this connection<input name="name" maxlength="60" required placeholder="My Claude"></label><button class="btn">Create connection</button></form>
      <div id="ai-token-new" aria-live="polite"></div>
      ${adminTable(['Name','Token','Created','Last used','Status','Action'],rows,'No AI connections yet.')}`);
  }

  async function memberReviewsPanel() {
    const kindNames = {listing:'Listing',carriers:'Transport provider',inspectors:'Container inspector',brokers:'Customs broker'};
    const kind = query.get('kind'), target = query.get('target');
    const [mine,about,catalogue] = await Promise.all([api.rpc('my_reviews'),api.rpc('reviews_for_me'),catalogueRecords()]);
    if (mine.error || about.error) return section('Reviews','<p class="admin-notice">Reviews are unavailable. Check the reviews migration and the database connection.</p>');
    if (catalogue.data) window.marketDemo.apply(catalogue.data);
    const listingIds = [...new Set([...(mine.data||[]),...(about.data||[])].filter(row=>row.target_kind==='listing').map(row=>row.target_id))];
    const titles = new Map();
    if (listingIds.length) {
      const {data:found} = await api.from('market_listings').select('id,title').in('id',listingIds);
      for (const row of found||[]) titles.set(String(row.id),row.title);
    }
    const nameFor = (k,id) => k==='listing' ? titles.get(String(id)) || 'A listing' : window.marketDemo.all(k).find(record=>String(record.id)===String(id))?.name || id;
    const link = (k,id) => k==='listing' ? `<a href="${listingUrl(id)}">${esc(nameFor(k,id))}</a>` : esc(nameFor(k,id));
    let writer = '';
    if (kindNames[kind] && /^[A-Za-z0-9_-]{1,80}$/.test(target||'')) {
      const already = (mine.data||[]).some(row=>row.target_kind===kind && row.target_id===target);
      const shownName = kind==='listing' ? nameFor(kind,target) : (nameFor(kind,target)!==target ? nameFor(kind,target) : (query.get('name')||target).slice(0,100));
      writer = already
        ? section('Write a review',`<p>You have already reviewed <strong>${esc(shownName)}</strong>. Your review is listed below.</p>`)
        : section('Write a review',`<form id="review-form" data-kind="${esc(kind)}" data-target="${esc(target)}">
          <p>${esc(kindNames[kind])}: <strong>${esc(shownName)}</strong></p>
          <fieldset class="review-rating"><legend>Your rating</legend>${[5,4,3,2,1].map(n=>`<label><input type="radio" name="rating" value="${n}" required> ${n} star${n===1?'':'s'}</label>`).join('')}</fieldset>
          <label>Headline <small>Optional</small><input name="title" maxlength="100"></label>
          <label>Your review <small>10 to 1500 characters, plain text. Describe your own experience; no personal details or contact information.</small><textarea name="body" rows="6" minlength="10" maxlength="1500" required></textarea></label>
          <p class="market-note">Our team checks every review before it appears. Reviews written in exchange for payment or gifts, or by the owner or their associates, are not allowed.</p>
          <div class="market-actions"><button class="btn">Submit review</button></div></form>`);
    }
    const statusText = {pending:'Waiting for approval',published:'Published',rejected:'Not published',removed:'Removed'};
    const written = section('Reviews you wrote',(mine.data||[]).length ? (mine.data).map(row=>`<article class="review-card">
        <header><div>${stars(row.rating)} <strong>${esc(row.title || 'No headline')}</strong></div><span class="admin-pill" data-listing-status="${row.status==='published'?'published':'pending'}">${esc(statusText[row.status]||row.status)}</span></header>
        <p class="review-meta">${esc(kindNames[row.target_kind]||row.target_kind)} · ${link(row.target_kind,row.target_id)} · ${esc(date(row.created_at))}</p>
        <p class="review-body">${esc(row.body)}</p>
        ${row.reply?`<p class="review-reply"><strong>Reply:</strong> ${esc(row.reply)}</p>`:''}
        ${row.moderation_note?`<p class="admin-notice">Message from our team: ${esc(row.moderation_note)}</p>`:''}</article>`).join('') : '<p class="admin-empty">You have not written any reviews yet. Open a listing or provider page and choose Write a review.</p>');
    const received = section('Reviews about your listings and profiles',(about.data||[]).length ? (about.data).map(row=>`<article class="review-card" data-review-id="${esc(row.id)}">
        <header><div>${stars(row.rating)} <strong>${esc(row.title || 'No headline')}</strong></div></header>
        <p class="review-meta">${link(row.target_kind,row.target_id)} · by ${esc(row.reviewer)} · ${esc(date(row.created_at))}</p>
        <p class="review-body">${esc(row.body)}</p>
        ${row.reply ? `<p class="review-reply"><strong>Your reply:</strong> ${esc(row.reply)}</p>`
          : `<form data-review-reply="${esc(row.id)}"><label>Public reply <small>One reply per review, up to 1000 characters. Be polite and factual; a reply cannot be edited later.</small><textarea name="reply" rows="3" maxlength="1000" required></textarea></label><div class="market-actions"><button class="outline">Post reply</button></div></form>`}
        <p class="market-note">Think this review breaks the rules? Open it on the public page and use Report this review. We remove reviews only when they break the policy, not because they are negative.</p></article>`).join('') : '<p class="admin-empty">No reviews about your listings or profiles yet.</p>');
    return writer + received + written;
  }

  function bindMemberReviews() {
    const form = root.querySelector('#review-form');
    form?.addEventListener('submit',async event=>{
      event.preventDefault();
      const data = formData(form);
      const button = form.querySelector('button'); button.disabled = true;
      try {
        await unwrap(api.rpc('submit_review',{p_kind:form.dataset.kind,p_target:form.dataset.target,p_rating:Number(data.rating),p_title:data.title||null,p_body:data.body}));
        const next = new URLSearchParams(location.search); ['kind','target','name'].forEach(key=>next.delete(key));
        history.replaceState(null,'','?'+next.toString());
        await start(); setStatus('Thank you. Your review is waiting for approval and will appear once our team has checked it.');
      } catch (error) { button.disabled = false; setStatus(error.message || 'Could not submit your review.',true); }
    });
    for (const replyForm of root.querySelectorAll('[data-review-reply]')) {
      replyForm.addEventListener('submit',async event=>{
        event.preventDefault();
        const button = replyForm.querySelector('button'); button.disabled = true;
        try { await unwrap(api.rpc('reply_to_review',{p_id:replyForm.dataset.reviewReply,p_reply:replyForm.elements.reply.value.trim()})); await start(); setStatus('Reply posted.'); }
        catch (error) { button.disabled = false; setStatus(error.message || 'Could not post the reply.',true); }
      });
    }
  }

  async function favouritesPanel() {
    const result = await api.rpc('my_favourites');
    if (result.error) return section('Saved listings','<p class="admin-notice">Saved listings need the latest database update (migration 032).</p>');
    const rows = result.data || [];
    return section('Saved listings',`<p>Listings you are watching. We do not tell sellers who saved their listing, only how many people did.</p>` + adminTable(['Listing','Type','Price','Location','Saved','Action'],rows.map(item=>{
      const live = item.status === 'published';
      const info = stockInfo({stock:item.stock,arrival:item.arrival});
      return [live ? `<a href="${listingUrl(item.listing_id)}"><strong>${esc(item.title)}</strong></a>${info?.label ? `<br><small>${esc(info.label)}</small>` : ''}` : `<strong>${esc(item.title)}</strong><br><small>No longer available</small>`,
        esc(item.mode),shownPrice(item.price,item),esc(item.city+', '+item.state),esc(date(item.saved_at)),
        `<button type="button" class="text-btn" data-unsave="${esc(item.listing_id)}">Remove</button>`];
    }),'You have not saved any listings yet. Use the heart on a listing to add it here.'));
  }

  async function settingsPanel() {
    if (impersonationState()) return section('Account settings','<p>Account settings, password and deletion are not available while you are signed in as another user. Use Return to admin first.</p>');
    const deletion = await api.rpc('my_deletion_request');
    const state = deletion.error ? null : deletion.data;
    const unavailable = deletion.error ? '<p class="admin-notice">Data export and account deletion need the latest database update.</p>' : '';
    const current = user.user_metadata?.account_type;
    const typeSection = section('Account type',`<p>This sets what your member area focuses on. Changing it does not delete anything you have already created.</p>
      <form id="market-account-type"><label>What do you want to do?<select name="accountType" required>${current ? '' : '<option value="">Choose one</option>'}${Object.entries(accountTypes).map(([key,type])=>`<option value="${key}"${key===current?' selected':''}>${esc(type.label)}</option>`).join('')}</select></label>
      <button class="btn">Save account type</button></form><p class="admin-sub" data-account-type-next></p>`);
    return typeSection + section('Sign-in and password',`<p>Signed in as <strong>${esc(user.email)}</strong>.</p>
      <form id="market-password-change"><label>New password<input type="password" name="password" minlength="10" autocomplete="new-password" required></label>
      <label>Confirm new password<input type="password" name="confirm" minlength="10" autocomplete="new-password" required></label>
      <button class="btn">Change password</button></form>
      <div class="market-actions"><button class="outline" type="button" data-sign-out-everywhere>Sign out of all devices</button></div>`) +
      await aiConnectionPanel() +
      section('Your data',`${unavailable}<p>Download a copy of your profile, listings and messages as a file.</p>
        <div class="market-actions"><button class="outline" type="button" id="market-export"${deletion.error?' disabled':''}>Download my data</button></div>`) +
      section('Delete my account',state==='open'
        ? '<p>Your deletion request is with our team. We will confirm by email once it is handled.</p>'
        : `<p>Ask us to close your account and remove your personal data. Listings and messages may be kept where the law requires. Our team reviews every request.</p>
          <form id="market-delete-request"><label>Reason <small>Optional</small><textarea name="reason" maxlength="1000" rows="3"></textarea></label>
          <button class="outline"${deletion.error?' disabled':''}>Request account deletion</button></form>`);
  }

  const reportStatuses = [['draft','Draft'],['pending','Awaiting review'],['changes_requested','Changes requested'],['published','Live'],['archived','Archived / ended']];
  let portfolioData = null;
  async function portfolioPanel(base,admin) {
    const iso = value => value.toISOString().slice(0,10);
    const today = new Date();
    const daysAgo = n => { const d = new Date(today); d.setDate(d.getDate()-n); return iso(d); };
    const preset = query.get('range') || '30';
    let from = null, to = iso(today);
    if (preset === 'custom') { from = /^\d{4}-\d{2}-\d{2}$/.test(query.get('from')||'') ? query.get('from') : daysAgo(30); to = /^\d{4}-\d{2}-\d{2}$/.test(query.get('to')||'') ? query.get('to') : to; }
    else if (preset === 'month') from = iso(new Date(today.getFullYear(),today.getMonth(),1));
    else if (preset === 'all') from = null;
    else from = daysAgo(['7','30','90','365'].includes(preset) ? Number(preset)-1 : 29);
    const picked = query.getAll('status').filter(value=>reportStatuses.some(([key])=>key===value));
    const filters = {to, sort:['views','clicks','saves','enquiries','title','listed'].includes(query.get('sort')) ? query.get('sort') : 'views'};
    if (from) filters.from = from;
    if (picked.length) filters.status = picked;
    for (const key of ['mode','size','condition']) if (query.get(key)) filters[key] = query.get(key);
    const text = (query.get('q')||'').trim().slice(0,120);
    if (text) filters.q = text;
    let sellers = [];
    if (admin) {
      if (uuidPattern.test(query.get('owner')||'')) filters.owner = query.get('owner');
      sellers = (await unwrap(api.from('profiles').select('id,display_name').order('display_name').limit(300)).catch(()=>[])) || [];
    }
    const result = await api.rpc('listing_portfolio_report',{p_filters:filters});
    if (result.error) return section('Performance report','<p class="admin-notice">'+esc(result.error.message.includes('does not exist') ? 'Reports need the latest database update (migration 034).' : result.error.message)+'</p>');
    const data = portfolioData = result.data;
    const rows = data.rows || [];
    const label = value => dayText(value);
    const change = (now,before) => before === null || before === undefined ? '' : before === 0 ? (now ? '<small>New activity</small>' : '<small>No change</small>') : `<small>${now>=before?'▲':'▼'} ${Math.abs(Math.round((now-before)/before*100))}% vs previous period</small>`;
    const prev = data.previous;
    const tile = (name,key) => `<div><dt>${name}</dt><dd>${data.totals[key]}</dd>${change(data.totals[key],prev?prev[key]:null)}</div>`;
    const daily = data.daily || [];
    const peak = Math.max(1,...daily.map(day=>day.views));
    const chart = daily.length ? `<div class="report-chart" role="img" aria-label="Views per day">${daily.map(day=>`<span class="report-bar" style="height:${Math.max(4,Math.round(day.views/peak*100))}%" title="${esc(label(day.day))}: ${day.views} views, ${day.clicks} clicks"></span>`).join('')}</div>
      <p class="report-axis"><span>${esc(label(daily[0].day))}</span><span>${esc(label(daily[daily.length-1].day))}</span></p>` : '<p class="market-note">No daily activity in this period.</p>';
    const rangeLabel = data.from ? `${label(data.from)} to ${label(data.to)}` : `All time to ${label(data.to)}`;
    const pick = (name,labelText,values,current) => `<label>${labelText}<select name="${name}"><option value="">All</option>${values.map(value=>`<option${value===current?' selected':''}>${esc(value)}</option>`).join('')}</select></label>`;
    const presets = [['7','Last 7 days'],['30','Last 30 days'],['90','Last 90 days'],['month','This month'],['365','Last 12 months'],['all','All time'],['custom','Custom dates']];
    const form = `<form class="admin-filter-bar no-print" method="get" id="portfolio-filters"><input type="hidden" name="view" value="${admin?'reports':'performance'}">
      <label>Date range<select name="range">${presets.map(([key,name])=>`<option value="${key}"${key===preset?' selected':''}>${name}</option>`).join('')}</select></label>
      <label>From<input type="date" name="from" value="${esc(from||'')}"></label><label>To<input type="date" name="to" value="${esc(to)}"></label>
      <fieldset class="report-status"><legend>Status</legend>${reportStatuses.map(([key,name])=>`<label class="check"><input type="checkbox" name="status" value="${key}"${picked.includes(key)?' checked':''}> ${name}</label>`).join('')}</fieldset>
      ${pick('mode','Type',modes,query.get('mode')||'')}${pick('size','Size',['10 ft','20 ft','40 ft'],query.get('size')||'')}${pick('condition','Condition',['New','Used'],query.get('condition')||'')}
      ${admin?`<label>Seller<select name="owner"><option value="">All sellers</option>${sellers.map(item=>`<option value="${esc(item.id)}"${item.id===filters.owner?' selected':''}>${esc(item.display_name||item.id)}</option>`).join('')}</select></label>`:''}
      <label>Title contains<input type="search" name="q" value="${esc(text)}" maxlength="120" placeholder="Listing title"></label>
      <label>Sort by<select name="sort">${[['views','Most views'],['clicks','Most clicks'],['saves','Most saved'],['enquiries','Most enquiries'],['listed','Newest listed'],['title','Title A–Z']].map(([key,name])=>`<option value="${key}"${key===filters.sort?' selected':''}>${name}</option>`).join('')}</select></label>
      <button class="btn">Apply</button><a href="${base}">Reset</a></form>`;
    const statusName = key => (reportStatuses.find(([k])=>k===key)||[0,key])[1];
    const table = adminTable(['Listing','Type','Status','Listed','Views','Clicks','Saved','Enquiries'],rows.map(item=>[
      `<a href="/report/?id=${esc(item.id)}"><strong>${esc(item.title)}</strong></a><br><small>${esc(item.size)} · ${esc(item.condition)} · ${esc(item.city)}, ${esc(item.state)}</small>`,
      esc(item.mode),`<span class="admin-pill" data-listing-status="${esc(item.status)}">${esc(statusName(item.status))}</span>`,item.listed_at?esc(dayText(item.listed_at.slice(0,10))):'—',item.views,item.clicks,item.saves,item.enquiries]),'No listings match these filters.');
    return `<article class="listing-report portfolio-report">
      <div class="market-actions no-print"><button type="button" class="btn" data-print-report>Download PDF</button><button type="button" class="outline" data-portfolio-csv>Download CSV</button></div>
      ${form}
      <header class="report-head"><div><p class="eyebrow">Listing performance</p><h2>${admin?'All listings':'My listings'}</h2>
      <p class="market-note">${esc(rangeLabel)} · ${data.listing_count} listing${data.listing_count===1?'':'s'}${data.listing_count>=500?' (first 500 shown, narrow the filters)':''} · Generated ${esc(date(data.generated_at))}</p></div></header>
      <dl class="stat-tiles report-tiles">${tile('Views','views')}${tile('Clicks','clicks')}${tile('Saved','saves')}${tile('Enquiries','enquiries')}</dl>
      <h3>Views per day</h3>${chart}
      <h3>Listings</h3>${table}
      <p class="report-foot">Views count one per visitor per day and exclude the seller's own visits. Saved counts show how many people saved a listing, never who. Bids are not tracked until online bidding is enabled. Figures for earlier periods only count activity recorded since tracking began.</p></article>`;
  }
  const csvCell = value => { const text = String(value ?? ''); return /^[=+\-@\t\r]/.test(text) ? "'"+text : text; };
  const downloadPortfolioCsv = () => {
    if (!portfolioData) return;
    const head = ['Title','Type','Status','Size','Condition','Price','Currency','City','State','Created','Listed','Views','Clicks','Saved','Enquiries','Views (all time)'];
    const lines = [head,...(portfolioData.rows||[]).map(r=>[r.title,r.mode,r.status,r.size,r.condition,r.price,r.currency,r.city,r.state,r.created_at,r.listed_at,r.views,r.clicks,r.saves,r.enquiries,r.views_total])]
      .map(row=>row.map(cell=>'"'+csvCell(cell).replace(/"/g,'""')+'"').join(','));
    const blob = new Blob(['﻿'+lines.join('\r\n')],{type:'text/csv;charset=utf-8'});
    const link = document.createElement('a'); link.href = URL.createObjectURL(blob);
    link.download = `listing-performance-${portfolioData.from||'all'}-to-${portfolioData.to}.csv`; document.body.append(link); link.click(); link.remove(); setTimeout(()=>URL.revokeObjectURL(link.href),1000);
  };

  async function accountPage() {
    const sections = {overview:'Overview',listings:'My Listings',enquiries:'Enquiries',directory:'My Directory Profiles',performance:'Performance',favourites:'Saved Listings',reviews:'Reviews',profile:'Seller Profile',settings:'Account Settings'};
    const view = Object.hasOwn(sections,query.get('view')) ? query.get('view') : 'overview';
    const href = key => '/account/?view='+key;
    let content;

    if (view === 'profile') {
      content = profilePanel();
    } else if (view === 'enquiries') {
      content = await enquiriesPanel();
    } else if (view === 'performance') {
      content = await portfolioPanel('/account/?view=performance',false);
    } else if (view === 'favourites') {
      content = await favouritesPanel();
    } else if (view === 'reviews') {
      content = await memberReviewsPanel();
    } else if (view === 'settings') {
      content = await settingsPanel();
    } else if (view === 'directory') {
      const [owned, catalogue] = await Promise.all([unwrap(api.rpc('my_directory_profiles')),catalogueRecords()]);
      if (catalogue.data) window.marketDemo.apply(catalogue.data);
      const profiles = (owned || []).map(({group_name,record_id})=>[group_name,window.marketDemo.all(group_name).find(record=>record.id===record_id)]).filter(([,record])=>record);
      if (query.has('new')) {
        content = directoryCreation(query.get('group'),true);
      } else if (query.has('edit')) {
        const selected = profiles.find(([group,record])=>group===query.get('group') && record.id===query.get('edit'));
        content = selected ? catalogueEditor(selected[1],selected[0],true) : section('Profile unavailable','<p>This profile is not assigned to your account.</p>');
      } else {
        content = section('Directory profiles',adminTable(['Provider','Type','Location','Status','Actions'],profiles.map(([group,record])=>[
          `<span class="admin-record-name">${adminPhoto(record,group)}${record.hidden ? esc(record.name) : `<a href="${profilePublicUrl(group,record)}">${esc(record.name)}</a>`}</span>`,esc(directoryChannels.find(([,,key])=>key===group)?.[0] || group),esc(record.town+', '+record.state),
          `<span class="admin-pill" data-listing-status="${record.hidden?'pending':'published'}">${record.hidden?'Awaiting review':'Published'}</span>${!record.hidden && record.pendingReview ? ' <span class="admin-pill" data-listing-status="pending">Changes awaiting review</span>' : ''}`,
          `<a href="${recordEditHref('/account/','directory',record.id,group)}">Edit profile</a>${record.hidden?'':` · <a href="${profilePublicUrl(group,record)}">View public page</a>`}`
        ]),'You have no directory profiles yet. Choose Add Directory Profile to create one.')+'<p class="market-note">A new profile stays hidden until our team approves it, usually within 1 business day. Once it is published, it stays live while we review your changes.</p>');
      }
    } else {
      const listings = () => api.from('market_listings').select('id,title,mode,status,created_at,size,kind,condition,price,currency,country,city,state,description,pickup,hire_term,starts_at,closes_at,photo_path,gallery,specs,owner_id')
        .eq('owner_id',user.id).eq('demo',false).order('created_at',{ascending:false});
      const statusFilter = ['draft','pending','changes_requested','published','archived'].includes(query.get('status')) ? query.get('status') : '';
      let request = listings();
      const editing = view === 'listings' && query.has('edit');
      if (editing) {
        const id = query.get('edit');
        request = uuidPattern.test(id) ? api.from('market_listings').select('*').eq('owner_id',user.id).eq('demo',false).eq('id',id) : null;
      } else if (view === 'listings' && statusFilter) request = request.eq('status',statusFilter);
      const rows = request ? await unwrap(request) : [];
      let sampleOwned = [];
      if (!editing) {
        const [mine,catalogueResult] = await Promise.all([api.rpc('my_sample_listings'),catalogueRecords()]);
        if (catalogueResult.data) window.marketDemo.apply(catalogueResult.data);
        sampleOwned = (mine.data || []).map(item=>window.marketDemo.all('listings').find(record=>String(record.id)===item.record_id)).filter(Boolean);
      }
      await loadListingStats(rows.map(row=>row.id));
      if (!editing) await loadPendingListings();
      const sampleTable = adminTable(['Listing','Type','Status','Location','Action'],sampleOwned.map(record=>[
        record.hidden ? `<strong>${esc(record.title)}</strong>` : `<strong><a href="${demoListingUrl(record)}">${esc(record.title)}</a></strong>`,esc(record.mode),`<span class="admin-pill" data-listing-status="${record.hidden?'pending':'published'}">${record.hidden?'Hidden':'Published'}</span>`,esc(record.city+', '+record.state),
        record.hidden ? '—' : `<a href="${demoListingUrl(record)}">View listing ↗</a>`]),'');
      const table = records => adminTable(['Listing','Type','Status','Created','Performance','Action'],records.map(row=>[
        row.status==='published' ? `<strong><a href="${listingUrl(row.id)}">${esc(row.title)}</a></strong>` : `<strong>${esc(row.title)}</strong>`,esc(row.mode),`<span class="admin-pill" data-listing-status="${row.status}">${esc(titleCase(row.status))}</span>${pendingPill(row.id)}${stockPill(row)}`,
        esc(date(row.created_at)),['published','archived'].includes(row.status) ? `${esc(statsLine(row.id)) || '—'}<br>${reportLink(row.id)}` : '—',(['draft','changes_requested'].includes(row.status)
          ? `<a href="/submit-listing/?id=${row.id}">Edit listing</a>` + (row.status==='changes_requested' ? ` <button type="button" class="text-btn" data-withdraw="${row.id}">Withdraw</button>` : '')
          : row.status==='published' ? `<a href="${listingUrl(row.id)}">View listing ↗</a> <a href="${recordEditHref('/account/','listings',row.id)}">Edit page</a> <button type="button" class="text-btn" data-withdraw="${row.id}">Withdraw</button>`
          : row.status==='pending' ? `<button type="button" class="text-btn" data-withdraw="${row.id}">Withdraw</button>`
          : row.status==='archived' ? `<button type="button" class="text-btn" data-relist="${row.id}">Relist as draft</button>` : '—'
        ) + ` <button type="button" class="text-btn" data-duplicate-listing="${row.id}" data-owner="${esc(row.owner_id)}">Duplicate</button>`
      ]),'No listings to show.');
      if (editing) {
        content = rows.length ? await listingContentForm(rows[0],true) : section('Listing unavailable','<p>This listing is not available in your account.</p>');
      } else if (view === 'listings') {
        const entries = [['','All statuses'],['draft','Draft'],['pending','Awaiting review'],['changes_requested','Changes requested'],['published','Published'],['archived','Archived']];
        content = `<nav class="admin-period" aria-label="Filter listings by status">${entries.map(([value,label])=>`<a href="${href(view)}${value?'&status='+value:''}"${value===statusFilter?' aria-current="page"':''}>${label}</a>`).join('')}</nav>` +
          section('Listing records',table(rows)) + (sampleOwned.length ? section(`Website listings linked to your account · ${sampleOwned.length}`,'<p class="admin-sub">These listings on the website belong to your account. Our team edits them.</p>'+sampleTable) : '');
      } else {
        const counted = await api.rpc('my_enquiry_counts');
        const counts = counted.error ? null : counted.data;
        const enquiries = counts ? null : await api.from('market_enquiries').select('id',{count:'exact',head:true});
        content = metricCards([
          ['My listings',rows.length+sampleOwned.length,href('listings'),sampleOwned.length ? 'Includes '+sampleOwned.length+' sample listing'+(sampleOwned.length===1?'':'s') : 'All your listings'],
          ['Awaiting review',rows.filter(row=>row.status==='pending').length,href('listings')+'&status=pending','Submitted for approval'],
          ['Published',rows.filter(row=>row.status==='published').length,href('listings')+'&status=published','Visible on the marketplace'],
          counts ? ['Unread enquiries',counts.unread,href('enquiries'),counts.received+' received · '+counts.sent+' sent']
                 : ['Enquiries',enquiries.count,href('enquiries'),'Your marketplace conversations']
        ]) + section('Recent listings',table(rows.slice(0,5))) +
          (!profile ? section('Seller profile','<p>Add your seller details before submitting your first listing.</p><div class="market-actions"><a class="outline" href="/account/?view=profile">Set up seller profile</a></div>') : '');
      }
    }
    return workspaceShell({area:'Member area',roleLabel:'Member',base:'/account/',view,sections,href,content,
      heading:query.has('new')?({brokers:'Join as a Customs Broker',carriers:'Join as a Transport Provider',inspectors:'Join as a Container Inspector'}[query.get('group')] || 'Join the Directory'):query.has('edit') ? (view==='directory'?'Edit Directory Profile':'Edit Listing') : sections[view],
      action:query.has('edit')||query.has('new')?'':view==='directory'?'<a class="btn" href="/account/?view=directory&new=1">Add Directory Profile</a>':'<a class="btn" href="/submit-listing/">Submit Listing</a>'});
  }

  async function submitPage() {
    const chosen = accountTypes[user.user_metadata?.account_type];
    if (query.has('changetype') || (!profile && !chosen)) return signedInPanel() + typeChooser();
    if (!profile && !(await createMemberProfile(chosen))) return signedInPanel() + `<p class="listing-step-intro"><strong>Step 1 of 2.</strong> Tell buyers who you are. Save your seller details and the listing form opens next.</p>` + profilePanel();
    let record = modes.includes(query.get('type')) ? {mode:query.get('type')} : {};
    if (listingId) {
      record = await unwrap(api.from('market_listings').select('*').eq('id',listingId).eq('owner_id',user.id).single());
      if (!['draft','changes_requested'].includes(record.status)) return signedInPanel() + section('Listing under review','<p>You can track its status in My Account.</p>');
    }
    const activity = listingId ? await unwrap(api.rpc('listing_activity',{p_id:listingId})) : [];
    return (activity.find(row=>row.note)?.note ? section('Reviewer note',`<p>${esc(activity.find(row=>row.note).note)}</p>`) : '') +
      await listingContentForm(record,!isStaff(),true);
  }

  function configureListingFields(form) {
    const auction = form.elements.mode.value === 'Auction';
    const hire = form.elements.mode.value === 'Hire';
    root.querySelector('#market-auction-fields').hidden = !auction;
    root.querySelector('#market-hire-term').hidden = !hire;
    for (const group of form.querySelectorAll('[data-spec-mode]')) group.hidden = group.dataset.specMode !== form.elements.mode.value;
    form.elements.starts_at.required = auction;
    form.elements.closes_at.required = auction;
    form.elements.hire_term.required = hire;
    const zone = listingZone(form);
    for (const note of form.querySelectorAll('[data-zone-note]')) note.textContent = `(${zoneName(zone)}, pickup state time)`;
    const cur = form.elements.currency?.value || 'AUD';
    root.querySelector('#market-price-label').textContent = auction ? `Opening bid (${cur})` : hire ? `Weekly rate (${cur})` : `Price (${cur})`;
    for (const note of form.querySelectorAll('[data-currency-label]')) note.textContent = cur;
  }

  async function saveLocale(id,data) {
    if (!data.country || !data.currency) return;
    const result = await api.rpc('set_listing_locale',{p_id:id,p_country:data.country,p_currency:data.currency,p_time_zone:data.time_zone || null});
    if (result.error) throw new Error(result.error.message.includes('Could not find the function') ? 'Country and currency need migration 023.' : result.error.message);
  }

  async function uploadListingPhoto(photo, folder = 'listings') {
    const extension = {'image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[photo.type];
    if (!extension || photo.size > 8388608) throw new Error('Use a JPEG, PNG or WebP photo no larger than 8 MB.');
    const path = `${user.id}/${folder}/${crypto.randomUUID()}.${extension}`;
    await unwrap(api.storage.from('listing-photos').upload(path,photo,{contentType:photo.type}));
    return path;
  }

  function listingProblems(form) {
    const data = formData(form);
    const mode = data.mode;
    const errors = [];
    const warnings = [];
    if (!data.title || data.title.trim().length<5) errors.push('Add a listing title of at least 5 characters.');
    if (!(Number(data.price)>0)) errors.push('Enter a price greater than zero.');
    if (!data.description || data.description.trim().length<20) errors.push('Write a description of at least 20 characters.');
    if (!data.city?.trim()) errors.push('Enter the pickup suburb or city.');
    if (!data.pickup || data.pickup.trim().length<4) errors.push('Add inspection and pickup instructions.');
    if (mode==='Hire' && !data.hire_term) errors.push('Choose a minimum hire term.');
    const photos = form.querySelectorAll('[data-directory-gallery] li .admin-thumb').length;
    if (!photos) errors.push('Add at least one photo.');
    else if (photos<3) warnings.push('Listings with 3 or more photos get more enquiries.');
    if (mode==='Auction') {
      const zone = listingZone(data);
      if (!data.starts_at || !data.closes_at) errors.push('Choose the auction opening and closing times.');
      else {
        const start = new Date(zonedToIso(data.starts_at,zone));
        const close = new Date(zonedToIso(data.closes_at,zone));
        if (close<=start) errors.push('The auction must close after it opens.');
        else if (start<=new Date()) errors.push('Choose an auction opening time in the future.');
        else if (start-new Date()<172800000) warnings.push('Review can take a business day. Open the auction at least 2 days from now so it can still start on time.');
      }
    }
    const stockSpecs = collectSpecs(form,mode);
    if (stockSpecs.stock && stockSpecs.stock !== 'In stock') {
      if (!stockSpecs.arrival) errors.push('Add the expected arrival date for an in-transit or pre-sale container.');
      else if (stockSpecs.arrival <= todayIso()) warnings.push('The arrival date is today or in the past. Change the stock status to In stock if the container has arrived.');
    }
    if (!Object.entries(collectSpecs(form,mode)).some(([key,value])=>key!=='stock' && key!=='arrival' && (Array.isArray(value)?value.length:value))) warnings.push('Add container specifications (colour, doors, floor, grade) so buyers can compare.');
    if (form.elements.authority && !form.elements.authority.checked) errors.push('Confirm you have authority to list this container.');
    return {errors,warnings};
  }

  function enhanceListingForm(form) {
    const sections = [...form.querySelectorAll(':scope > details')];
    const stepDefs = [['Basics and specs',[0,1]],['Price, details and pickup',[2,3,4]],['Photos',[5]],['Review and send',[]]];
    const last = stepDefs.length-1;
    let step = 0;
    const nav = document.createElement('ol');
    nav.className = 'listing-steps';
    nav.innerHTML = stepDefs.map(([label],index)=>`<li><span>${index+1}</span> ${label}</li>`).join('');
    form.prepend(nav);
    const authority = form.querySelector('.record-editor-check');
    const actions = form.querySelector('.record-editor-actions');
    const review = document.createElement('section');
    review.className = 'listing-review';
    form.insertBefore(review,authority);
    const pager = document.createElement('div');
    pager.className = 'listing-pager';
    pager.innerHTML = '<button type="button" class="outline" data-step-back>Back</button><button type="button" class="btn" data-step-next>Next</button>';
    form.insertBefore(pager,actions);
    const submitButton = actions.querySelector('button[value=submit]');
    const hide = (node,hidden) => node.classList.toggle('step-hidden',hidden);
    function renderReview() {
      const {errors,warnings} = listingProblems(form);
      const data = formData(form);
      const row = {...data,specs:collectSpecs(form,data.mode)};
      const zone = listingZone(data);
      const thumbs = [...form.querySelectorAll('[data-directory-gallery] li .admin-thumb')].map(node=>node.outerHTML).join('');
      const items = [...errors.map(text=>`<li class="is-error">✗ ${esc(text)}</li>`),...warnings.map(text=>`<li class="is-warning">! ${esc(text)}</li>`)];
      review.innerHTML = `<h2>Review your listing</h2>
        <ul class="listing-checklist" role="status">${items.length ? items.join('') : '<li class="is-ok">✓ Everything needed is filled in.</li>'}</ul>
        <article class="listing-preview"><p class="admin-sub">This is how buyers will see your listing.</p>
        <h3>${esc(row.title)}</h3><p>${esc(row.mode)} · ${esc(row.condition)} · ${esc(row.city)}, ${esc(row.state)}</p>
        ${thumbs ? `<div class="listing-preview-photos">${thumbs}</div>` : ''}
        <p><strong>${nativeMoney(Number(row.price)||0,row)}</strong> ${row.mode==='Hire' ? 'per week · '+esc(row.hire_term) : row.mode==='Auction' ? 'opening bid' : ''}</p>
        ${row.mode==='Auction' && row.starts_at && row.closes_at ? `<p>Opens ${esc(zonedDate(zonedToIso(row.starts_at,zone),row.state,row.country,row.time_zone))} · Closes ${esc(zonedDate(zonedToIso(row.closes_at,zone),row.state,row.country,row.time_zone))}</p>` : ''}
        ${publicSpecs(row)}<p class="market-note">${esc(row.description)}</p><h4>Inspection and pickup</h4><p class="market-note">${esc(row.pickup)}</p></article>`;
    }
    function show(next) {
      step = next;
      sections.forEach((section,index)=>{ const inStep = stepDefs[step][1].includes(index); hide(section,!inStep); if(inStep) section.open = true; });
      hide(review,step!==last); hide(authority,step!==last); hide(submitButton,step!==last);
      hide(pager.querySelector('[data-step-back]'),step===0); hide(pager.querySelector('[data-step-next]'),step===last);
      nav.querySelectorAll('li').forEach((item,index)=>{ item.dataset.state = index<step?'done':index===step?'current':'todo'; });
      if (step===last) renderReview();
      nav.scrollIntoView({block:'start',behavior:'smooth'});
    }
    pager.addEventListener('click',event=>{
      if (event.target.closest('[data-step-back]')) { show(step-1); return; }
      if (!event.target.closest('[data-step-next]')) return;
      const fields = [...form.elements].filter(field=>field.name && stepDefs[step][1].some(index=>sections[index].contains(field)));
      for (const field of fields) if (!field.checkValidity()) { field.reportValidity(); return; }
      show(step+1);
    });
    form.addEventListener('invalid',event=>{
      const index = sections.findIndex(section=>section.contains(event.target));
      const target = stepDefs.findIndex(([,list])=>list.includes(index));
      if (target>=0 && target!==step) show(target);
    },true);

    // Sensible defaults from the seller profile and the chosen type.
    const {mode,size,kind,condition,city,state,title,starts_at,closes_at,spec_increment} = form.elements;
    const incrementField = [...form.querySelectorAll('[name="spec_increment"]')][0] || spec_increment;
    const autoTitle = () => { if (!title.value || title.value===form.dataset.autoTitle) suggestTitle(form); };
    const setDefaults = () => {
      if (mode.value!=='Auction') return;
      const zone = listingZone(form);
      if (!starts_at.value) starts_at.value = isoToZonedInput(new Date(Date.now()+3*86400000).toISOString(),zone).slice(0,10)+'T09:00';
      if (!closes_at.value) closes_at.value = isoToZonedInput(new Date(Date.now()+10*86400000).toISOString(),zone).slice(0,10)+'T17:00';
      if (incrementField && !incrementField.value) incrementField.value = '50';
    };
    const draftKey = 'cj-listing-draft-'+user.id;
    const restorable = !listingId;
    let restored = false;
    if (restorable) {
      try {
        const saved = JSON.parse(localStorage.getItem(draftKey) || 'null');
        if (saved?.values?.title || saved?.values?.description) {
          mode.value = saved.values.mode || mode.value;
          configureListingFields(form);
          for (const [name,value] of Object.entries(saved.values)) { const field = form.elements[name]; if (field?.tagName && !['checkbox','file'].includes(field.type)) field.value = value; }
          for (const box of form.querySelectorAll('input[type=checkbox][name^="spec_"]')) box.checked = (saved.checks?.[box.name] || []).includes(box.value);
          configureListingFields(form);
          const note = document.createElement('p');
          note.className = 'listing-restore';
          note.setAttribute('role','status');
          note.innerHTML = `Restored your unsaved details from ${esc(new Intl.DateTimeFormat('en-AU',{timeStyle:'short'}).format(new Date(saved.savedAt)))}. Photos are not kept, so add them again. <button type="button" class="text-btn">Start over</button>`;
          note.querySelector('button').addEventListener('click',()=>{ try { localStorage.removeItem(draftKey); } catch { /* storage unavailable */ } location.reload(); });
          form.prepend(note);
          restored = true;
        }
      } catch { /* ignore a damaged saved draft */ }
    }
    if (!restored && !listingId) {
      if (profile?.city) city.value = profile.city;
      if (profile?.country && form.elements.country) { form.elements.country.value = profile.country; syncLocale(form,'country'); }
      if (profile?.state) state.value = profile.state;
      syncLocale(form);
    }
    configureListingFields(form);
    autoTitle();
    setDefaults();
    for (const control of [mode,size,kind,condition]) control.addEventListener('change',()=>{ autoTitle(); setDefaults(); });
    city.addEventListener('input',autoTitle);
    state.addEventListener('change',()=>configureListingFields(form));
    form.addEventListener('currency-change',()=>configureListingFields(form));
    form.elements.time_zone?.addEventListener('change',()=>configureListingFields(form));
    starts_at.addEventListener('change',()=>{
      if (!starts_at.value) return;
      const zone = listingZone(form);
      if (!closes_at.value || zonedToIso(closes_at.value,zone)<=zonedToIso(starts_at.value,zone)) {
        closes_at.value = isoToZonedInput(new Date(new Date(zonedToIso(starts_at.value,zone)).getTime()+7*86400000).toISOString(),zone);
      }
    });
    // Options that contradict each other cannot both be ticked.
    form.addEventListener('change',event=>{
      const box = event.target;
      if (box.name!=='spec_terms' || !box.checked) return;
      for (const [first,second] of exclusiveTerms) {
        const other = box.value===first ? second : box.value===second ? first : null;
        if (other) for (const peer of box.closest('fieldset').querySelectorAll('input[type=checkbox]')) if (peer.value===other) peer.checked = false;
      }
    });
    if (restorable) {
      let timer;
      const saveDraft = () => {
        clearTimeout(timer);
        timer = setTimeout(()=>{
          const values = {};
          for (const field of form.elements) if (field.name && !['checkbox','file','submit','button','fieldset'].includes(field.type) && field.tagName!=='FIELDSET') values[field.name] = field.value;
          const checks = {};
          for (const box of form.querySelectorAll('input[type=checkbox][name^="spec_"]:checked')) (checks[box.name] ||= []).push(box.value);
          try { localStorage.setItem(draftKey,JSON.stringify({values,checks,savedAt:Date.now()})); } catch { /* storage unavailable */ }
        },600);
      };
      form.addEventListener('input',saveDraft);
      form.addEventListener('change',saveDraft);
    }
    show(0);
  }

  function directoryProblems(form) {
    const errors = [];
    const warnings = [];
    const value = name => (form.elements[name]?.value || '').trim();
    if (value('label').length<2) errors.push('Add the provider name.');
    if (!value('town')) errors.push('Enter the suburb or city.');
    if (!value('state')) errors.push('Choose the state or territory.');
    if (value('coverage').length<5) errors.push('Describe the service area.');
    if (!form.querySelector('[data-directory-choice="services"] input:checked')) errors.push('Choose at least one service.');
    if (value('description').length<20) errors.push('Write an overview of at least 20 characters.');
    if (!form.querySelector('[data-directory-gallery] li .admin-thumb')) warnings.push('Profiles with photos get more enquiries. Add at least one.');
    if (!value('example')) warnings.push('Add an example job so customers know what to ask for.');
    return {errors,warnings};
  }

  function enhanceDirectoryForm(form) {
    const sections = [...form.querySelectorAll(':scope > details')];
    const titleOf = section => section.querySelector('summary')?.textContent.trim().replace(/ [0-9]+ selected$/,'') || '';
    const allSteps = [['Provider and location',['Business and location']],['Services and coverage',['Coverage and services','Transport routes and fleet','Trade lanes']],['About and credentials',['Credentials and trust','Provider overview','Jobs and enquiries']],['Verify your business',['Verification (private)']],['Photos and send',['Profile gallery','Visibility']]];
    const stepDefs = allSteps.filter(([,titles])=>sections.some(section=>titles.includes(titleOf(section))));
    const stepOf = section => { const index = stepDefs.findIndex(([,titles])=>titles.includes(titleOf(section))); return index<0 ? 0 : index; };
    const last = stepDefs.length-1;
    let step = 0;
    const nav = document.createElement('ol');
    nav.className = 'listing-steps';
    nav.innerHTML = stepDefs.map(([label],index)=>`<li><span>${index+1}</span> ${label}</li>`).join('');
    form.prepend(nav);
    const actions = form.querySelector('.record-editor-actions');
    const review = document.createElement('section');
    review.className = 'listing-review';
    form.insertBefore(review,actions);
    const pager = document.createElement('div');
    pager.className = 'listing-pager';
    pager.innerHTML = '<button type="button" class="outline" data-step-back>Back</button><button type="button" class="btn" data-step-next>Next</button>';
    form.insertBefore(pager,actions);
    const hide = (node,hidden) => node.classList.toggle('step-hidden',hidden);
    function show(next) {
      step = next;
      sections.forEach(section=>{ const inStep = stepOf(section)===step; hide(section,!inStep); if (inStep) section.open = true; });
      hide(review,step!==last); hide(actions,step!==last);
      hide(pager.querySelector('[data-step-back]'),step===0); hide(pager.querySelector('[data-step-next]'),step===last);
      nav.querySelectorAll('li').forEach((item,index)=>{ item.dataset.state = index<step?'done':index===step?'current':'todo'; });
      if (step===last) {
        const {errors,warnings} = directoryProblems(form);
        const items = [...errors.map(text=>`<li class="is-error">✗ ${esc(text)}</li>`),...warnings.map(text=>`<li class="is-warning">! ${esc(text)}</li>`)];
        review.innerHTML = `<h2>Before you send</h2><ul class="listing-checklist" role="status">${items.length ? items.join('') : '<li class="is-ok">✓ Everything needed is filled in.</li>'}</ul>`;
      }
      nav.scrollIntoView({block:'start',behavior:'smooth'});
    }
    pager.addEventListener('click',event=>{
      if (event.target.closest('[data-step-back]')) { show(step-1); return; }
      if (!event.target.closest('[data-step-next]')) return;
      const fields = [...form.elements].filter(field=>field.name && sections.some(section=>stepOf(section)===step && section.contains(field)));
      for (const field of fields) if (!field.checkValidity()) { field.reportValidity(); return; }
      show(step+1);
    });
    form.addEventListener('invalid',event=>{
      const section = sections.find(item=>item.contains(event.target));
      if (section && stepOf(section)!==step) show(stepOf(section));
    },true);
    form.addEventListener('submit',event=>{
      if (event.defaultPrevented) return;
      const {errors} = directoryProblems(form);
      if (errors.length && step===last) { event.stopImmediatePropagation(); event.preventDefault(); setStatus('Please fix: '+errors[0],true); }
    },true);
    show(0);
  }

  // Keeps a half-filled new provider profile in this browser so a refresh does not lose it.
  function bindDirectoryAutosave(form) {
    const key = 'cj-directory-draft-'+user.id+'-'+form.dataset.group;
    try {
      const saved = JSON.parse(localStorage.getItem(key) || 'null');
      if (saved?.values?.label || saved?.values?.description) {
        for (const [name,value] of Object.entries(saved.values)) { const field = form.elements[name]; if (field?.tagName && !['checkbox','file'].includes(field.type)) field.value = value; }
        for (const picker of form.querySelectorAll('[data-directory-choice]')) {
          const picked = saved.checks?.[picker.dataset.directoryChoice] || [];
          for (const box of picker.querySelectorAll('input')) box.checked = picked.includes(box.value);
          picker.querySelector('[data-choice-count]').textContent = picker.querySelectorAll('input:checked').length+' selected';
        }
        const note = document.createElement('p');
        note.className = 'listing-restore';
        note.setAttribute('role','status');
        note.innerHTML = 'Restored your unsaved details. Photos are not kept, so add them again. <button type="button" class="text-btn">Start over</button>';
        note.querySelector('button').addEventListener('click',()=>{ try { localStorage.removeItem(key); } catch { /* storage unavailable */ } location.reload(); });
        form.prepend(note);
      }
    } catch { /* ignore a damaged saved draft */ }
    let timer;
    const save = () => {
      clearTimeout(timer);
      timer = setTimeout(()=>{
        const values = {};
        for (const field of form.elements) if (field.name && !['checkbox','file','submit','button','fieldset'].includes(field.type) && field.tagName!=='FIELDSET') values[field.name] = field.value;
        const checks = {};
        for (const picker of form.querySelectorAll('[data-directory-choice]')) checks[picker.dataset.directoryChoice] = [...picker.querySelectorAll('input:checked')].map(box=>box.value);
        try { localStorage.setItem(key,JSON.stringify({values,checks,savedAt:Date.now()})); } catch { /* storage unavailable */ }
      },600);
    };
    form.addEventListener('input',save);
    form.addEventListener('change',save);
  }

  async function saveListing(form,event,saveGallery,creating) {
    const data = formData(form);
    const specs = collectSpecs(form,data.mode);
    for (const key of Object.keys(data)) if (key.startsWith('spec_')) delete data[key];
    const wantsReview = event.submitter?.value === 'submit';
    if (creating && wantsReview && !form.elements.authority.checked) throw new Error('Confirm your authority to list this container.');
    const auction = data.mode === 'Auction';
    if (creating && wantsReview) {
      const {errors} = listingProblems(form);
      if (errors.length) throw new Error(`Please fix ${errors.length} item${errors.length===1?'':'s'} in the checklist: ${errors[0]}`);
    }
    const zone = listingZone(data);
    const startIso = auction && data.starts_at ? zonedToIso(data.starts_at,zone) : '';
    const closeIso = auction && data.closes_at ? zonedToIso(data.closes_at,zone) : '';
    if (auction && new Date(closeIso) <= new Date(startIso)) throw new Error('Choose an opening time before the closing time.');
    if (auction && (wantsReview || page==='account') && new Date(startIso) <= new Date()) throw new Error('Choose an auction opening time in the future.');
    const reserve = auction && data.reserve ? Number(data.reserve) : null;
    delete data.reserve;
    delete data.authority;
    data.starts_at = startIso;
    data.closes_at = closeIso;
    const activeGallery = form.querySelector('[data-directory-gallery]');
    if (wantsReview && !activeGallery.querySelector('li .admin-thumb')) throw new Error('Add at least one photo before sending your listing for review.');
    const gallery = await saveGallery();
    const payload = {p_data:data,p_reserve:reserve,p_gallery:gallery===null?null:JSON.parse(gallery)};
    if (creating) {
      draftId = await unwrap(api.rpc('save_listing_with_gallery',{...payload,p_id:draftId,p_send_for_review:wantsReview}));
      await saveListingSpecs(draftId,specs);
      await saveLocale(draftId,data);
      try { localStorage.removeItem('cj-listing-draft-'+user.id); } catch { /* storage unavailable */ }
      const listUrl = isStaff()?'/admin/?view=listings':'/account/?view=listings';
      root.innerHTML = signedInPanel() + section(wantsReview?'Listing sent for review':'Draft saved',
        (wantsReview ? '<p>Our team usually reviews new listings within 1 business day. You will see the result under My Account. If changes are needed we add a note so you can fix it and send it again.</p>'
          : '<p>Your draft is saved. Finish it and send it for review whenever you are ready.</p>')+
        `<div class="market-actions"><a class="btn" href="${listUrl}">View my listings</a>${wantsReview?'':`<a class="outline" href="${location.pathname}?id=${esc(draftId)}">Continue this draft</a>`}<a class="outline" href="${location.pathname}">Add another listing</a></div>`);
      window.scrollTo({top:0});
    } else {
      await unwrap(api.rpc('edit_listing_with_gallery',{...payload,p_id:form.dataset.listingId}));
      await saveLocale(form.dataset.listingId,data);
      await saveListingSpecs(form.dataset.listingId,specs);
      await start();
      setStatus(page==='account'?'Changes sent for review. If your listing is live it stays as it is until we approve them. You will see the result under My Listings.':'Listing changes saved.');
    }
  }

  const adminSections = {
    overview: 'Overview', listings: 'Listings', enquiries: 'Enquiries', directory: 'Directory', reviews: 'Reviews',
    members: 'Users', crm: 'CRM Sync', reports: 'Reports', team: 'Team Access', audit: 'Audit Log', settings: 'Settings'
  };
  const directoryNames = {carriers:'Transport provider',inspectors:'Container inspector',brokers:'Customs broker'};
  const directoryChannels = [
    ['Customs Brokers','/directory/customs-brokers/','brokers'],
    ['Container Transport','/directory/container-transport/','carriers'],
    ['Container Inspection','/directory/container-inspection/','inspectors']
  ];
  const catalogueView = group => group === 'listings' ? 'listings' : 'directory';
  const adminHref = (view, params = '') => {
    const route = view === 'demo' ? catalogueView(new URLSearchParams(params).get('group')) : view;
    return '/admin/?view=' + route + params;
  };
  const adminViews = () => role === 'superadmin' ? Object.keys(adminSections) : ['overview','listings'];
  const adminView = () => {
    const view = query.get('view');
    const group = query.get('group');
    const isDirectoryGroup = directoryChannels.some(([, ,key])=>key===group);
    if (role === 'superadmin') {
      if (view==='directory' && !isDirectoryGroup && !query.has('new')) query.set('group',directoryChannels[0][2]);
      if ((view==='directory' || view==='demo') && (isDirectoryGroup || (view==='directory' && !query.has('new')))) return 'demo';
      if ((view==='listings' || view==='demo') && group==='listings' && query.has('edit')) return 'demo';
      if (view==='demo') return 'listings';
    }
    return adminViews().includes(view) ? view : 'overview';
  };
  const adminDays = [7,30,90].includes(Number(query.get('days'))) ? Number(query.get('days')) : 30;
  const reportUnavailable = '<p class="admin-notice">Reporting is unavailable. Check the reporting migration and database connection.</p>';
  const titleCase = value => value.replaceAll('_',' ').replace(/^./, char => char.toUpperCase());

  const demoListingUrl = row => row.mode === 'Auction'
    ? '/sea-containers/auction/?lot=' + row.id
    : '/sea-containers/sample/?item=' + row.id;

  const adminLayout = query.get('layout') === 'cards' ? 'cards' : 'list';
  function layoutSwitch() {
    return `<nav class="admin-layout-switch" aria-label="Display mode">${['list','cards'].map(layout=>{
      const params = new URLSearchParams(query);
      params.set('layout',layout);
      return `<a href="/admin/?${params}"${layout===adminLayout?' aria-current="page"':''}>${layout==='list'?'List':'Cards'}</a>`;
    }).join('')}</nav>`;
  }

  function adminRecords(headers, rows, empty) {
    if (adminLayout !== 'cards' || !rows.length) return adminTable(headers,rows,empty);
    return `<div class="workspace-record-grid">${rows.map(([name,...details])=>`<article class="workspace-record-card">
      <h3>${name}</h3><dl>${details.map((value,index)=>`<div><dt>${headers[index+1]}</dt><dd>${value}</dd></div>`).join('')}</dl>
    </article>`).join('')}</div>`;
  }

  // Duplicate a listing (Etsy "Copy", eBay "Sell similar", Shopify "Duplicate"): the copy is always a draft.
  // Photos are copied as new files so deleting one listing never removes the other's pictures.
  async function duplicateListing(id) {
    const created = await unwrap(api.rpc('duplicate_listing',{p_id:id}));
    const copied = [];
    for (const photo of created.photos || []) {
      const extension = String(photo.path).split('.').pop();
      if (!['jpg','png','webp'].includes(extension)) continue;
      const path = `${user.id}/listings/${crypto.randomUUID()}.${extension}`;
      const {error} = await api.storage.from('listing-photos').copy(photo.path,path);
      if (!error) copied.push({path,label:photo.label || ''});
    }
    if (copied.length) await unwrap(api.rpc('set_duplicate_photos',{p_id:created.id,p_gallery:copied}));
    return {id:created.id,photos:copied.length,total:(created.photos || []).length};
  }

  // The database returns the Storage paths of a deleted listing or user; the Storage API removes the files.
  async function removeFiles(paths) {
    const list = Array.isArray(paths) ? paths.filter(Boolean) : [];
    for (let index = 0; index < list.length; index += 100) {
      const {error} = await api.storage.from('listing-photos').remove(list.slice(index,index+100));
      if (error) { setStatus('Deleted, but some photo files could not be removed: '+error.message,true); return; }
    }
  }

  async function catalogueRecords() {
    // Editors (owners and admins) read their own unapproved version too; public pages never do.
    let result = await api.rpc('market_catalogue_editor_records');
    if (result.error?.code === 'PGRST202') result = await api.rpc('market_catalogue_records');
    return result.error?.code === 'PGRST202' ? {...await api.rpc('market_demo_display'),legacy:true} : result;
  }

  function recordEditHref(base,view,id,group) {
    const route = view === 'demo' ? catalogueView(group) : view;
    const params = new URLSearchParams({view:route,edit:String(id)});
    if (group) params.set('group',group);
    for (const key of ['layout','q','seller','type','queue','status','visibility']) {
      if (query.get('view') === route && query.has(key)) params.set(key,query.get(key));
    }
    return base + '?' + params;
  }

  function editorBackHref(base) {
    const params = new URLSearchParams(query);
    for (const key of ['edit','panel','new']) params.delete(key);
    if (base === '/admin/' && (params.get('view')==='demo' || params.get('group')==='listings')) {
      params.set('view',catalogueView(params.get('group')));
      if (params.get('group')==='listings') params.delete('group');
    }
    return base + '?' + params;
  }

  function profilePublicUrl(group,record) {
    return group === 'listings' ? demoListingUrl(record) : {
      carriers:'/directory/container-transport/profile/?carrier=',
      inspectors:'/directory/container-inspection/profile/?inspector=',
      brokers:'/directory/customs-brokers/profile/?broker='
    }[group]+encodeURIComponent(record.id);
  }

  function editorHeader(record,group,back,publicUrl) {
    const name = record.title || record.name;
    return `<div class="record-editor-heading">
      <a class="record-editor-back" href="${esc(back)}">← Back to list</a>
      <div class="record-editor-identity">
        ${group || record.photo_path ? adminPhoto(record,group) : ''}
        <div><h2>${esc(name)}</h2><p>${esc([record.city || record.town,record.state].filter(Boolean).join(', '))}</p></div>
        <div class="record-editor-meta">
          <span class="admin-pill">${group ? (record.hidden?'Hidden':'Published') : esc(titleCase(record.status))}</span>${group && record.pendingReview ? '<span class="admin-pill" data-listing-status="pending">Changes awaiting review</span>' : ''}
          ${publicUrl ? `<a class="outline" href="${publicUrl}" target="_blank" rel="noopener">Preview website ↗</a>` : ''}
        </div>
      </div></div>`;
  }

  function editorAccordion(title,body,open=true) {
    return `<details class="market-panel record-editor-section"${open?' open':''}>
      <summary>${title}</summary><div class="record-editor-section-body">${body}</div></details>`;
  }

  function comparisonFacts(items) {
    return `<dl class="editor-facts">${items.filter(([,value])=>value !== '' && value != null).map(([label,value])=>
      `<div><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`).join('')}</dl>`;
  }

  // Editable specification block for sample listings. Values are stored in the record's content.
  function sampleSpecsEditor(record,info,auction) {
    const content = record.content || {};
    const select = (key,label,values,current) => `<label>${label}<select name="${key}" data-content-field${Object.hasOwn(content,key)?'':' data-inherited'}>
      <option value="">Select</option>${[...new Set([...values,current].filter(Boolean))].map(value=>`<option${value===current?' selected':''}>${esc(value)}</option>`).join('')}</select></label>`;
    const checks = (key,legend,values) => {
      const current = window.marketDemo.specsOf(content)[key];
      return `<fieldset class="spec-checks" data-listing-choice="${key}"><legend>${legend}</legend>${[...new Set([...values,...current])].map(value=>
        `<label><input type="checkbox" value="${esc(value)}"${current.includes(value)?' checked':''}> ${esc(value)}</label>`).join('')}</fieldset>`;
    };
    const own = window.marketDemo.specsOf(content);
    const mode = modeSpecs[record.mode];
    return `<p class="admin-sub">Listing type: <strong>${esc(record.mode)}</strong>. The type of this listing is fixed because its page and schedule depend on it. Create a real listing to use a different type.</p>
      <div class="market-fields">
        ${select('size','Container size',['10 ft','20 ft','40 ft'],record.size+' ft')}
        ${select('condition','Condition',['New','Used'],record.condition)}
        ${select('kind','Container type',types,auction ? info.type : content.kind)}
        ${select('colour','Colour',specChoices.colour,auction ? info.finish : own.colour)}
        <label>Pickup suburb or city<input name="city" maxlength="100" list="au-places" data-content-field${Object.hasOwn(content,'city')?'':' data-inherited'} value="${esc(record.city)}"></label>
        ${select('state','State or territory',states,record.state)}
        ${record.mode==='Hire' ? select('hireTerm','Minimum hire term',hireTerms,info.hireTerm) : ''}
        ${['doors','floor','grade','age','gst'].map(key=>select(key,specLabels[key],specChoices[key],own[key])).join('')}
        ${mode.selects.map(([key,label,values])=>select(key,label,values,key==='increment' ? String(info.increment || '') : own[key])).join('')}
      </div>
      ${placeList(window.marketDemo.all('listings').map(item=>item.city))}
      ${checks('features','Features',specChoices.features)}${checks('handling','Delivery, pickup and access',specChoices.handling)}
      ${checks('terms',record.mode==='Hire'?'Hire terms':record.mode==='Auction'?'Auction terms':'Sale terms',mode.terms)}`;
  }

  function galleryPreview(photos,group) {
    return `<ul class="editor-gallery">${photos.map(([style,label],index)=>`<li>
      <span class="admin-thumb ${style || `admin-thumb-${group} p${index+1}`}" aria-hidden="true"></span>
      <span>${esc(label)}</span></li>`).join('')}</ul>`;
  }

  // Sample photos are illustrative stock images: captions and the cover photo are editable.
  function samplePhotosEditor(record,auction,stored) {
    if (!auction) {
      return `<div class="market-fields"><label>Cover photo<select name="coverImage" data-content-field${Object.hasOwn(stored,'coverImage')?'':' data-inherited'}>${[1,2,3,4].map(number=>`<option value="${number}"${number===Number(record.image)?' selected':''}>Photo ${number}</option>`).join('')}</select></label></div>
        <ul class="editor-gallery"><li><span class="admin-thumb admin-thumb-stock p${record.image}" aria-hidden="true"></span><span>Current cover photo</span></li></ul>`;
    }
    let labels = [];
    try { labels = JSON.parse(stored.photoLabels || '[]'); } catch { labels = []; }
    const base = window.marketDemo.basePhotos[record.id];
    const cover = Number(stored.coverPhoto) || 1;
    return `<div class="market-fields"><label>Cover photo<select name="coverPhoto" data-content-field${Object.hasOwn(stored,'coverPhoto')?'':' data-inherited'}>${base.map((photo,index)=>`<option value="${index+1}"${index+1===cover?' selected':''}>Photo ${index+1}</option>`).join('')}</select></label></div>
      <ul class="editor-gallery" data-photo-labels data-stored="${Object.hasOwn(stored,'photoLabels')?'1':'0'}">${base.map(([style,label],index)=>`<li>
        <span class="admin-thumb ${style}" aria-hidden="true"></span>
        <label>Caption for photo ${index+1}<input data-photo-label maxlength="160" value="${esc(labels[index] || label)}"></label></li>`).join('')}</ul>`;
  }

  function storefrontFacts(record,group) {
    if (group==='listings') {
      const auction = record.mode==='Auction';
      const info = auction ? window.marketDemo.auctionInfo(record) : window.marketDemo.fixedInfo(record);
      const facts = [['Listing type',record.mode],['Size',record.size+' ft'],['Condition',record.condition],['Location',record.city+', '+record.state]];
      if (auction) facts.push(['Container type',info.type],['Colour',info.finish],['Lot number',window.marketDemo.auctionLotNumber(record.id)]);
      else if (info.hireTerm) facts.push(['Minimum hire',info.hireTerm]);
      const photos = auction ? window.marketDemo.auctionPhotos[record.id] : [[`admin-thumb-stock p${record.image}`,'Container cover photo']];
      const stored = record.content || {};
      const field = (key,label,value,extraAttrs='') => `<label>${label}<input name="${key}" data-content-field${Object.hasOwn(stored,key)?'':' data-inherited'} value="${esc(value)}" ${extraAttrs}></label>`;
      const ownerSelect = record.sellerOptions ? `<label>Seller account <small>The user who owns this listing</small><select name="ownerId" data-sample-owner="${esc(record.id)}"><option value=""${record.ownerId?'':' selected'}>No account linked</option>${record.sellerOptions.map(item=>`<option value="${esc(item.id)}"${item.id===record.ownerId?' selected':''}>${esc(item.display_name)}</option>`).join('')}</select></label>` : '';
      let extra = editorAccordion('Seller',`<div class="market-fields">${ownerSelect}${field('sellerName','Seller name',record.sellerName || '','maxlength="100"')}</div>`);
      if (auction) {
        const local = value => value ? String(value).slice(0,16) : '';
        extra = editorAccordion('Seller details',`<div class="market-fields">${ownerSelect}${field('sellerName','Seller name',record.sellerName || '','maxlength="100"')}
          <label>Seller type<select name="sellerType" data-content-field${Object.hasOwn(stored,'sellerType')?'':' data-inherited'}>${[...new Set(['Business seller','Private seller',info.seller.type])].map(value=>`<option${value===info.seller.type?' selected':''}>${esc(value)}</option>`).join('')}</select></label>
          ${field('sellerLocation','Seller location',info.seller.location,'maxlength="100"')}</div>
          <label>About the seller<textarea name="sellerAbout" data-content-field${Object.hasOwn(stored,'sellerAbout')?'':' data-inherited'} rows="3" maxlength="600">${esc(info.seller.about)}</textarea></label>`) +
          editorAccordion('Auction schedule and reserve',`<div class="market-fields">
          <label>Starts (${esc(record.timeZone || 'Australia/Perth')})<input type="datetime-local" name="startsAt" data-content-field${Object.hasOwn(stored,'startsAt')?'':' data-inherited'} value="${esc(local(record.startsAt))}"></label>
          <label>Closes (${esc(record.timeZone || 'Australia/Perth')})<input type="datetime-local" name="closesAt" data-content-field${Object.hasOwn(stored,'closesAt')?'':' data-inherited'} value="${esc(local(record.closesAt))}"></label>
          <label>Reserve status<select name="reserveStatus" data-content-field${Object.hasOwn(stored,'reserveStatus')?'':' data-inherited'}>${[...new Set(['Reserve not met','Reserve met','No reserve',info.reserve.status])].map(value=>`<option${value===info.reserve.status?' selected':''}>${esc(value)}</option>`).join('')}</select></label>
          <label>Published reserve (AUD)<input type="number" min="1" step="1" name="reserveAmount" data-content-field${Object.hasOwn(stored,'reserveAmount')?'':' data-inherited'} value="${info.reserve.disclosedAmount ?? ''}"></label></div>`);
      }
      return editorAccordion('Listing specifications',sampleSpecsEditor(record,info,auction)) + editorAccordion('Listing photos',samplePhotosEditor(record,auction,stored)) + extra;
    }
    if(record.live) return '';
    const info = window.marketDemo.directoryInfo(group,record);
    const rating = (info.reviews.reduce((sum,review)=>sum+review.rating,0) / info.reviews.length).toFixed(1);
    return editorAccordion(`Sample reviews · ${rating} / 5`,adminTable(['Reviewer','Rating','Review'],info.reviews.map(review=>[
        esc(review.author || review.initial),esc(review.rating),`${review.title?`<strong>${esc(review.title)}</strong><br>`:''}${esc(review.text || review.quote)}`
      ]),'No sample reviews.'),false);
  }

  // Full choice lists so providers are not limited to what existing profiles happen to use.
  const directoryCatalogue = {
    carriers:{companyType:['Asset-based carrier','Transport broker','Owner-operator','Specialist heavy haulage'],
      services:['Port pickup','Site delivery','Empty returns','Interstate haulage','Container relocation','Container unpacking support','Depot storage','Same-day delivery'],
      equipment:['Sidelifter','Skel trailer','Tilt tray','Flatbed','Crane truck','Forklift','Side loader'],
      shipments:['Port-to-site','Site-to-port','Depot transfers','Site-to-site','Interstate'],
      freight:['Empty containers','Loaded containers','High cube containers','Refrigerated containers','Dangerous goods','Oversize or heavy loads'],
      sizes:['10 ft','20 ft','40 ft','45 ft']},
    brokers:{companyType:['Customs brokerage','Freight forwarder with customs services','Customs and quarantine consultant'],
      services:['Customs clearance','Sea freight','Quarantine and biosecurity','Import documentation','Freight forwarding','Tariff classification','Port-to-door service','Duty and GST advice','Import permits','Dangerous goods documentation','Export documentation'],
      commodities:['Consumer goods','Retail stock','Building materials','Electronics','Machinery and equipment','Furniture','Automotive parts','Food and beverages','Chemicals','Textiles and clothing','Timber and wood products','Medical supplies','Mining equipment']},
    inspectors:{services:['Pre-purchase photo report','Damage and repair assessment','On-hire / off-hire condition survey','Shipping / CSC survey','Container grading','Water-tightness check','Refrigeration unit check','Damage report for insurance'],
      equipment:['Standard dry container','High cube','Refrigerated','Open top / flat rack','Side opening','ISO tank'],
      attendance:['Depot visit','Mobile site visit','Remote photo review']}
  };
  const directoryChoices = {
    carriers: {companyType:'Provider type', services:'Services', equipment:'Equipment', shipments:'Shipment types', freight:'Freight', sizes:'Container sizes'},
    inspectors: {services:'Services', equipment:'Container equipment', attendance:'Attendance'},
    brokers: {companyType:'Provider type', services:'Broker services', commodities:'Commodity specialisations'}
  };

  const credentialCopy = {
    brokers:{certs:'Licences and memberships',hint:'e.g. Corporate customs broker licence; CBFCA member'},
    carriers:{certs:'Accreditations and memberships',hint:'e.g. NHVAS Maintenance accreditation; state trucking association member'},
    inspectors:{certs:'Qualifications and standards',hint:'e.g. IICL-trained inspector; CSC and ACEP examiner'}
  };
  function directoryCredentials(record,group) {
    const stored = record.content || {};
    const copy = credentialCopy[group];
    const field = (key,label,type='text',extra='') => `<label>${label}<input name="${key}" type="${type}" maxlength="${type==='url'?200:300}" ${extra} data-content-field${Object.hasOwn(stored,key)?'':' data-inherited'} value="${esc(record[key] ?? '')}"></label>`;
    return editorAccordion('Credentials and trust',`<p class="admin-sub">Shown on your public profile. Customers check these before they get in touch.</p><div class="market-fields">
      ${field('yearsTrading','Years trading','number','min="0" max="200"')}
      ${field('certifications',copy.certs,'text',`placeholder="${esc(copy.hint)}"`)}
      ${field('hours','Opening hours','text','placeholder="e.g. Mon to Fri 7am to 5pm AWST"')}
      ${field('languages','Languages spoken','text','placeholder="e.g. English, Mandarin"')}
      ${field('ports','Ports and depots served','text','placeholder="e.g. Fremantle, Port Botany"')}
      ${field('website','Website','url','placeholder="https://"')}</div>`);
  }

  const verificationCopy = {
    brokers:{licence:'Licence type',types:['Corporate customs broker licence','Sole trader customs broker licence','Nominee customs broker (employed by a licensed brokerage)','Overseas licence or registration'],number:'Customs broker licence number',expiry:'Licence expiry date',policies:['Professional indemnity'],
      help:'In Australia a customs broker must hold a licence from the Australian Border Force and keep professional indemnity insurance. Licences are renewed on a three-year cycle. Outside Australia, give your local licence.'},
    carriers:{licence:'Accreditation',types:['NHVAS Maintenance Management accreditation','NHVAS Mass Management accreditation','Heavy vehicle operator without accreditation','Overseas operator licence'],number:'Accreditation or operator number',expiry:'Accreditation expiry date',policies:['Goods in transit','Public liability','Goods in transit and public liability'],
      help:'Everyone in the transport chain shares responsibility for vehicle and load safety. Tell us about any heavy vehicle accreditation and the cover you hold for goods in transit and public liability.'},
    inspectors:{licence:'Qualification or standard',types:['IICL-trained inspector','CSC and ACEP examiner','Marine or cargo surveyor','Other recognised qualification'],number:'Certificate or membership number',expiry:'Certificate expiry date',policies:['Professional indemnity','Public liability','Professional indemnity and public liability'],
      help:'There is usually no single national licence for container inspectors, so tell us the training or standard you inspect to, plus your insurance. We may ask for evidence.'}
  };
  function verificationFields(group,d={}) {
    const c = verificationCopy[group];
    const f = (key,label,type='text',extra='') => `<label>${label}<input name="${key}" type="${type}" maxlength="300" ${extra} data-verification-field value="${esc(d[key] || '')}"></label>`;
    const sel = (key,label,values) => `<label>${label}<select name="${key}" data-verification-field><option value="">Choose</option>${values.map(value=>`<option${value===d[key]?' selected':''}>${esc(value)}</option>`).join('')}</select></label>`;
    return `<p class="admin-notice">${esc(c.help)}</p><p class="admin-sub"><strong>Private.</strong> Only our verification team sees these details. They are never shown on the website. A Verified badge appears on your profile once our team has checked them.</p>
      <div class="market-fields">${f('business_name','Registered business name')}${f('abn','ABN or business registration number','text','required')}
      ${sel('licence_type',c.licence,c.types)}${f('licence_number',c.number)}${f('licence_expiry',c.expiry,'date')}
      ${f('insurer','Insurer')}${sel('policy_type','Insurance cover',c.policies)}${f('policy_expiry','Insurance expiry date','date')}
      ${f('contact_name','Verification contact name','text','required')}${f('contact_phone','Contact phone','tel')}${f('contact_email','Contact email','email','required')}
      <label>Anything else we should know<textarea name="notes" rows="3" maxlength="300" data-verification-field>${esc(d.notes || '')}</textarea></label></div>`;
  }
  const collectVerification = container => Object.fromEntries([...container.querySelectorAll('[data-verification-field]')].map(field=>[field.name,field.value.trim()]).filter(([,value])=>value));
  const verificationLabels = {abn:'ABN or registration number',business_name:'Registered business name',licence_type:'Licence, accreditation or qualification',licence_number:'Licence or certificate number',licence_expiry:'Expiry date',insurer:'Insurer',policy_type:'Insurance cover',policy_expiry:'Insurance expiry',contact_name:'Contact name',contact_phone:'Contact phone',contact_email:'Contact email',notes:'Notes'};
  const verificationStatus = {submitted:'Submitted, waiting for our team',verified:'Verified',needs_info:'More information needed'};


  const dayOnly = value => new Intl.DateTimeFormat('en-AU',{dateStyle:'medium'}).format(new Date(value));
  const docKinds = {licence:'Licence or certificate',insurance:'Insurance certificate',other:'Other'};
  const docTypes = {'application/pdf':'pdf','image/jpeg':'jpg','image/png':'png','image/webp':'webp'};
  function expiryNotes(details={}) {
    const today = new Date(new Date().toISOString().slice(0,10));
    return [['licence_expiry','Licence or accreditation'],['policy_expiry','Insurance']].map(([key,label])=>{
      const value = details[key]; if (!value) return '';
      const days = Math.round((new Date(value)-today)/86400000);
      if (Number.isNaN(days)) return '';
      if (days < 0) return `<p class="admin-notice" role="alert"><strong>${label} expired on ${esc(dayOnly(value))}.</strong> Update the expiry date and upload the new document, then resubmit.</p>`;
      if (days <= 30) return `<p class="admin-notice"><strong>${label} expires in ${days} day${days===1?'':'s'} (${esc(dayOnly(value))}).</strong> Update it before then to keep your Verified badge.</p>`;
      return '';
    }).join('');
  }
  async function renderVerificationDocs(box,group,id,admin) {
    const {data} = await api.rpc('list_verification_documents',{p_group:group,p_id:id});
    const docs = data || [];
    const items = await Promise.all(docs.map(async doc=>{
      let link = esc(doc.filename);
      if (admin) {
        const signed = await api.storage.from('verification-docs').createSignedUrl(doc.path,300);
        if (signed.data?.signedUrl) link = `<a href="${esc(signed.data.signedUrl)}" target="_blank" rel="noopener noreferrer">${esc(doc.filename)} ↗</a>`;
      }
      return `<li>${link} <span class="admin-sub">${esc(docKinds[doc.kind] || doc.kind)} · ${esc(date(doc.created_at))}</span>${admin?'':` <button type="button" class="outline" data-doc-remove="${esc(doc.id)}">Remove</button>`}</li>`;
    }));
    const upload = admin ? '' : `<form data-doc-form class="market-fields"><label>Document type<select name="kind">${Object.entries(docKinds).map(([key,label])=>`<option value="${key}">${label}</option>`).join('')}</select></label>
      <label>File <small>PDF, JPEG, PNG or WebP, up to 8 MB</small><input type="file" name="file" accept="application/pdf,image/jpeg,image/png,image/webp" required></label>
      <div class="market-actions"><button class="outline">Upload document</button></div></form>`;
    box.innerHTML = `<h4>Documents</h4>${items.length?`<ul class="verification-docs">${items.join('')}</ul>`:`<p class="admin-sub">${admin?'No documents uploaded.':'No documents uploaded yet. Add a copy of your licence and insurance certificate to speed up checking.'}</p>`}${upload}<p class="admin-sub" data-doc-message role="status"></p>`;
    const message = box.querySelector('[data-doc-message]');
    for (const button of box.querySelectorAll('[data-doc-remove]')) button.addEventListener('click',async ()=>{
      button.disabled = true;
      try { await unwrap(api.rpc('remove_verification_document',{p_id:button.dataset.docRemove})); await renderVerificationDocs(box,group,id,admin); }
      catch (error) { button.disabled = false; message.textContent = error.message || 'Could not remove.'; }
    });
    box.querySelector('[data-doc-form]')?.addEventListener('submit',async event=>{
      event.preventDefault();
      const form = event.currentTarget, file = form.file.files[0], button = form.querySelector('button');
      const ext = docTypes[file?.type];
      if (!file || !ext) { message.textContent = 'Choose a PDF, JPEG, PNG or WebP file.'; return; }
      if (file.size > 8*1024*1024) { message.textContent = 'That file is over 8 MB.'; return; }
      button.disabled = true; message.textContent = 'Uploading…';
      try {
        const session = (await api.auth.getSession()).data.session;
        const path = `${session.user.id}/${group}/${id}/${crypto.randomUUID()}.${ext}`;
        await unwrap(api.storage.from('verification-docs').upload(path,file,{contentType:file.type}));
        await unwrap(api.rpc('add_verification_document',{p_group:group,p_id:id,p_kind:form.kind.value,p_path:path,p_filename:file.name.replace(/[^\w .()-]/g,'').slice(0,120) || 'document'}));
        await renderVerificationDocs(box,group,id,admin);
      } catch (error) { button.disabled = false; message.textContent = error.message || 'Could not upload.'; }
    });
  }
  async function expiringList() {
    const {data,error} = await api.rpc('admin_verification_expiries',{p_days:30});
    if (error || !data) return '';
    return section(`Verification expiring soon · ${data.length}`,adminTable(['Provider','Document','Expires','Days left','Owner'],data.map(row=>[
      `<a href="${recordEditHref('/admin/','demo',row.record_id,row.group_name)}">${esc(row.label || row.record_id)}</a>`,esc(row.kind),esc(dayOnly(row.expires)),esc(row.days_left<0?'Expired':row.days_left),esc(row.owner_email || '')]),'Nothing expires in the next 30 days.'));
  }

  async function loadVerificationPanels() {
    if (root.querySelector('[data-verification-panel]')) await api.rpc('refresh_verification_status');
    for (const panel of root.querySelectorAll('[data-verification-panel]')) {
      const group = panel.dataset.group, id = panel.dataset.id, admin = panel.dataset.admin === 'true';
      const {data} = await api.rpc('my_provider_verification',{p_group:group,p_id:id});
      const state = data?.status;
      const head = state ? `<p><span class="admin-pill" data-listing-status="${state==='verified'?'published':'pending'}">${esc(verificationStatus[state])}</span>${data.note?` <span class="admin-sub">${esc(data.note)}</span>`:''}</p>` : `<p class="admin-sub">${admin?'The owner has not submitted verification details.':'You have not submitted verification details yet.'}</p>`;
      if (admin) {
        const rows = Object.entries(data?.details || {}).map(([key,value])=>`<div><dt>${esc(verificationLabels[key] || titleCase(key))}</dt><dd>${esc(value)}</dd></div>`).join('');
        panel.innerHTML = head + expiryNotes(data?.details) + (rows ? `<dl class="profile-specs">${rows}</dl>
          <label>Note to the provider <small>Required when asking for more information</small><input type="text" maxlength="500" data-verification-note></label>
          <div class="market-actions"><button type="button" class="btn" data-verify-action="verify">Mark as verified</button><button type="button" class="outline" data-verify-action="needs_info">Ask for more information</button>${state==='verified'?'<button type="button" class="outline" data-verify-action="revoke">Remove Verified</button>':''}</div>` : '') + '<div data-verification-docs></div>';
        for (const button of panel.querySelectorAll('[data-verify-action]')) button.addEventListener('click',async ()=>{
          const note = panel.querySelector('[data-verification-note]').value.trim();
          if (button.dataset.verifyAction==='needs_info' && !note) { setStatus('Say what is missing.',true); return; }
          button.disabled = true;
          try { await unwrap(api.rpc('admin_review_provider_verification',{p_group:group,p_id:id,p_action:button.dataset.verifyAction,p_note:note||null})); await start(); setStatus('Verification updated.'); }
          catch (error) { button.disabled = false; setStatus(error.message || 'Could not update.',true); }
        });
      } else {
        panel.innerHTML = head + expiryNotes(data?.details) + `<form data-verification-form>${verificationFields(group,data?.details || {})}<div class="market-actions"><button class="btn">${state?'Update and resubmit':'Submit for verification'}</button></div>${state==='verified'?'<p class="admin-sub">Changing these details removes the Verified badge until our team checks them again.</p>':''}</form><div data-verification-docs></div>`;
        panel.querySelector('[data-verification-form]').addEventListener('submit',async event=>{
          event.preventDefault();
          const form = event.currentTarget; const button = form.querySelector('button'); button.disabled = true;
          try { await unwrap(api.rpc('submit_provider_verification',{p_group:group,p_id:id,p_details:collectVerification(form)})); await start(); setStatus('Thank you. Our team will check your details, usually within 1 business day.'); }
          catch (error) { button.disabled = false; setStatus(error.message || 'Could not save your details.',true); }
        });
      }
      const docsBox = panel.querySelector('[data-verification-docs]');
      if (docsBox && (state || !admin)) renderVerificationDocs(docsBox,group,id,admin);
    }
  }

  function directoryFields(record,group,creating=false) {
    const peers = window.marketDemo.all(group);
    const fields = directoryChoices[group];
    const select = (key,label,values,current) => `<label>${label}<select name="${key}" data-content-field${Object.hasOwn(record.content || {},key)?'':' data-inherited'}>${
      [...new Set([...values,current].filter(Boolean))].map(value=>`<option${value===current?' selected':''}>${esc(value)}</option>`).join('')
    }</select></label>`;
    const choices = Object.entries(fields).map(([key,label])=>{
      const known = directoryCatalogue[group]?.[key] || [];
      if (key==='companyType') return select(key,label,[...known,...peers.map(peer=>peer[key])],record[key]);
      const current = record[key] || [];
      const values = [...new Set([...known,...peers.flatMap(peer=>peer[key] || []),...current])].sort();
      return `<details class="editor-picker" data-directory-choice="${key}"><summary>${label} <span data-choice-count>${current.length} selected</span></summary>
        <fieldset aria-label="${label}">${values.map(value=>`<label class="record-editor-check"><input type="checkbox" value="${esc(value)}"${current.includes(value)?' checked':''}> ${esc(value)}</label>`).join('')}</fieldset></details>`;
    }).join('');
    const input = (key,label,type='text')=>`<label>${label}<input name="${key}" type="${type}" ${type==='number'?'min="0" max="100000"':key==='town'?'maxlength="100" required list="au-places"':'maxlength="400"'} data-content-field${Object.hasOwn(record.content || {},key)?'':' data-inherited'} value="${esc(record[key])}"></label>`;
    return editorAccordion('Business and location',`<div class="market-fields">${input('town','Suburb or city')}
      <label>Country<select name="country" data-content-field${Object.hasOwn(record.content || {},'country')?'':' data-inherited'}>${world() ? world().countryOptions(record.country || 'AU') : '<option value="AU">Australia</option>'}</select></label>
      <label>State, province or region<input name="state" list="region-list" maxlength="60" required data-content-field${Object.hasOwn(record.content || {},'state')?'':' data-inherited'} value="${esc(record.state)}"></label></div>${regionList(record.country || 'AU')}${placeList(peers.map(peer=>peer.town))}`) +
      editorAccordion('Coverage and services',`<div class="market-fields">
        <label>Service area<input name="coverage" list="directory-coverage" minlength="5" maxlength="400" ${creating?'required':''} data-content-field${Object.hasOwn(record.content || {},'coverage')?'':' data-inherited'} value="${esc(record.coverage)}">
          <datalist id="directory-coverage">${options([...new Set([wideLabel(record.country),...peers.map(peer=>peer.coverage)].filter(Boolean))])}</datalist>
        </label>
        <fieldset class="spec-checks" data-coverage-picks><legend>Quick pick for the service area <small>Tick to fill the field above</small></legend>${coverageChoices(record.country)}</fieldset>
        ${choices}</div>`) +
      (group==='brokers'?editorAccordion('Trade lanes',`<div class="market-fields">${input('route','Example trade lane')}</div>`):group==='carriers'?editorAccordion('Transport routes and fleet',`<div class="market-fields">${input('origins','Pickup areas')}${input('destinations','Delivery areas')}${input('route','Example route')}${input('fleet','Fleet size','number')}</div>`):'') + directoryCredentials(record,group);
  }

  const listingPhotos = row => row.gallery || (row.photo_path ? [{path:row.photo_path,label:'Cover photo'}] : []);

  function photoEditor(photos,group) {
    return editorAccordion(group==='containers'?'Listing photos':'Profile gallery',`<div data-directory-gallery data-group="${group}" data-photos="${esc(JSON.stringify(photos))}">
      <label class="btn editor-upload">Upload Photos<input type="file" accept="image/jpeg,image/png,image/webp" multiple></label>
      <p>Up to 8 photos in JPEG, PNG or WebP. Large photos are resized for you. The first image is the cover photo; drag photos to reorder them.</p>
      <p class="admin-sub">Good photos to add: the outside, the doors, the inside, the floor and the CSC plate.</p>
      <p role="status" data-gallery-message></p><ul class="editor-gallery"></ul></div>`);
  }

  // Large phone photos are scaled down in the browser before upload.
  async function shrinkPhoto(file) {
    try {
      const bitmap = await createImageBitmap(file);
      const scale = Math.min(1,2000/Math.max(bitmap.width,bitmap.height));
      if (scale===1 && file.size<1500000) return file;
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(bitmap.width*scale);
      canvas.height = Math.round(bitmap.height*scale);
      canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);
      const blob = await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',0.85));
      if (!blob || blob.size>=file.size && file.size<=8388608) return file;
      return new File([blob],file.name.replace(/[.][a-z]+$/i,'')+'.jpg',{type:'image/jpeg'});
    } catch { return file; }
  }

  function bindPhotoEditor(gallery) {
    const photos = JSON.parse(gallery.dataset.photos);
    const files = new Map();
    const list = gallery.querySelector('ul');
    const message = gallery.querySelector('[data-gallery-message]');
    const picker = gallery.querySelector('input[type=file]');
    let changed = false;
    function render() {
      list.innerHTML = photos.map((photo,index)=>`<li data-drop="${index}">
        <span class="editor-drag" draggable="true" data-drag="${index}" title="Drag to reorder">⠿ Drag</span>
        ${index===0?'<strong class="editor-cover-tag">Cover photo</strong>':''}
        ${photo.stock!=null?`<span class="admin-thumb admin-thumb-${gallery.dataset.group} p${photo.stock+1}" aria-hidden="true"></span>`
          : `<img class="admin-thumb" alt="" ${photo.preview?`src="${esc(photo.preview)}"`:`data-photo-path="${esc(photo.path)}"`}>`}
        <label>Caption<input data-caption-index="${index}" maxlength="160" value="${esc(photo.label)}"></label>
        <div class="editor-photo-actions">${index?`<button class="outline" type="button" data-cover="${index}">Make cover</button>`:''}
        ${index?`<button class="outline" type="button" data-move="${index}" aria-label="Move photo ${index+1} earlier">↑</button>`:''}
        <button class="outline" type="button" data-remove="${index}">Remove</button></div></li>`).join('') || '<li>No gallery photos.</li>';
      for (const image of list.querySelectorAll('[data-photo-path]')) {
        renderPhoto(image,image.dataset.photoPath);
      }
    }
    picker.addEventListener('change',async ()=>{
      const chosen = [...picker.files];
      picker.value = '';
      if (chosen.length+photos.length>8) { message.textContent='Remove a photo or select fewer files. Maximum 8 photos.'; return; }
      if(chosen.some(file=>!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>31457280)) {
        message.textContent='Choose JPEG, PNG or WebP photos up to 30 MB. Large photos are resized for you.'; return;
      }
      message.textContent='Preparing photos…';
      const ready = await Promise.all(chosen.map(shrinkPhoto));
      if (ready.some(file=>file.size>8388608)) { message.textContent='A photo is still larger than 8 MB after resizing. Choose a smaller one.'; return; }
      for(const file of ready) {
        const preview = URL.createObjectURL(file);
        files.set(preview,file);
        photos.push({preview,label:''});
      }
      changed ||= ready.length>0;
      message.textContent='Save the page to apply gallery changes.';
      render();
    });
    let dragged = null;
    list.addEventListener('dragstart',event=>{ if(event.target.dataset.drag!==undefined) { dragged=Number(event.target.dataset.drag); event.dataTransfer.effectAllowed='move'; } });
    list.addEventListener('dragover',event=>{ if(dragged!==null) event.preventDefault(); });
    list.addEventListener('drop',event=>{
      const target = event.target.closest('[data-drop]');
      if(dragged===null || !target) return;
      event.preventDefault();
      const [photo] = photos.splice(dragged,1);
      photos.splice(Number(target.dataset.drop),0,photo);
      dragged=null; changed=true;
      message.textContent='Save the page to apply gallery changes.';
      render();
    });
    list.addEventListener('input',event=>{
      if(event.target.dataset.captionIndex===undefined) return;
      photos[Number(event.target.dataset.captionIndex)].label=event.target.value;
      changed=true;
    });
    list.addEventListener('click',event=>{
      const {remove,cover,move} = event.target.dataset;
      if(remove===undefined && cover===undefined && move===undefined) return;
      const [photo] = photos.splice(Number(remove ?? cover ?? move),1);
      if (cover!==undefined) photos.unshift(photo);
      else if(move!==undefined) photos.splice(Number(move)-1,0,photo);
      else if(photo.preview) { URL.revokeObjectURL(photo.preview); files.delete(photo.preview); }
      changed=true;
      message.textContent='Save the page to apply gallery changes.';
      render();
    });
    render();
    return async ()=>{
      if(!changed) return null;
      if (gallery.dataset.group!=='containers' && photos.some(photo=>/[<>&"]/u.test(photo.label))) throw new Error('Use plain text in photo captions.');
      const saved = [];
      for(const photo of photos) {
        if(photo.preview && !photo.path) photo.path=await uploadListingPhoto(files.get(photo.preview),gallery.dataset.group==='containers'?'listings':'directory');
        saved.push(photo.stock!=null?{stock:photo.stock,label:photo.label}:{path:photo.path,label:photo.label});
      }
      return JSON.stringify(saved);
    };
  }

  function catalogueContentFields(record,group) {
    const stored = record.content || {};
    const groups = group === 'listings'
      ? [['Container details',[['description','Listing description'],['conditionNotes','Condition notes']]],['Inspection and pickup',[['pickup','Inspection and pickup instructions']]]]
      : [['Provider overview',[['description','About the provider']]],
         ['Jobs and enquiries',[['example','Example job'],['notes','What to include in an enquiry']]]];
    const listing = group==='listings' ? (record.mode==='Auction' ? window.marketDemo.auctionInfo(record) : window.marketDemo.fixedInfo(record)) : null;
    const fallback = listing ? {
      description:listing.description,conditionNotes:listing.condition,pickup:listing.pickup
    } : {
      description:(record.id?window.marketDemo.directoryInfo(group,record).about:[]).filter(Boolean).join('\n\n'),
      coverage:record.coverage,services:record.services?.join(', '),example:record.example,notes:record.notes
    };
    const hints = {description:'What you do, who you help and where. For example: "Container transport from Fremantle Port across Perth metro with sidelifters and tilt trays."',example:'For example: 20 ft container from Fremantle Port to a depot in Welshpool.',notes:'For example: container size and weight, site access, preferred dates.'};
    const creating = !record.id && group!=='listings';
    return groups.map(([heading,fields])=>editorAccordion(heading,fields.map(([key,label])=>
      `<label>${label}<textarea name="${key}"${group!=='listings'?` placeholder="${esc(hints[key] || '')}"`:''}${creating&&key==='description'?' required minlength="20"':''} data-content-field${Object.hasOwn(stored,key)?'':' data-inherited'} rows="${key==='description'?7:4}" maxlength="3000"${group==='listings'?' placeholder="Leave blank to use the current text"':''}>${esc(stored[key] ?? fallback[key] ?? '')}</textarea></label>`
    ).join(''))).join('');
  }

  function catalogueEditor(record,group,member=false) {
    const back = editorBackHref(member?'/account/':'/admin/');
    const listing = group==='listings';
    const settings = member ? editorAccordion('Provider identity',`<label>Provider name<input name="label" minlength="2" maxlength="140" required value="${esc(record.name)}"></label>`) : editorAccordion('Listing settings',`
      <div class="market-fields">
        <label>${listing?'Listing title':'Provider name'}<input name="label" maxlength="140" minlength="2" required value="${esc(record.title || record.name)}"></label>
        ${listing?`<label>${record.mode==='Hire'?'Weekly rate (AUD)':record.mode==='Auction'?'Opening bid (AUD)':'Price (AUD)'}<input name="price" type="number" min="0.01" max="999999999.99" step="0.01" required value="${record.price}"></label>`:''}
      </div>
      ${listing?'':`<label class="record-editor-check"><input type="checkbox" name="featured" ${record.featured?'checked':''}> Featured in the directory</label>`}
      <label class="record-editor-check"><input type="checkbox" name="hidden" ${record.hidden?'checked':''}> Hide from the website</label>`);
    const access = listing || member ? '' : editorAccordion('Member editing access',`
      <form class="record-editor-form" data-directory-owner="${esc(record.id)}" data-group="${group}">
        <label>Verified member email<input name="email" type="email" autocomplete="off"></label>
        <p>To remove editing access, leave the email blank.</p><button class="outline">Update Member Access</button>
      </form>`,false);
    const pendingPanel = !member && !listing && record.pendingReview ? `<div class="admin-notice" data-pending-review><strong>The owner sent changes for review.</strong> The website still shows the approved version. The form below shows the proposed version.
      <div class="record-editor-actions"><button type="button" class="btn" data-review-profile="approve" data-group="${esc(group)}" data-id="${esc(record.id)}">Approve changes</button>
      <button type="button" class="outline" data-review-profile="discard" data-group="${esc(group)}" data-id="${esc(record.id)}">Discard changes</button></div></div>` : '';
    return `<div class="record-editor">${editorHeader(record,group,back,record.hidden?'':profilePublicUrl(group,record))}${pendingPanel}
      <form class="record-editor-form" data-catalogue-content="${esc(record.id)}" data-group="${esc(group)}">
        ${settings}${catalogueContentFields(record,group)}${listing?storefrontFacts(record,group):directoryFields(record,group)+photoEditor(window.marketDemo.directoryGallery(group,record),group)+storefrontFacts(record,group)}
        <div class="record-editor-actions"><button class="btn">${member?'Submit for Review':'Save All Changes'}</button>${!member&&!listing&&record.hidden?'<button class="outline" value="publish">Publish Profile</button>':''}
        ${member?`<span>${record.hidden?'The profile is hidden until an admin approves it.':'Your published profile stays live while an admin reviews your changes.'}</span>`:''}</div>
      </form>${listing?'':editorAccordion('Verification'+(member?' (private)':''),`<div data-verification-panel data-group="${esc(group)}" data-id="${esc(record.id)}" data-admin="${member?'false':'true'}"><p class="admin-sub">Loading…</p></div>`,false)}${access}</div>`;
  }

  const specSelect = (name,label,values,current) => `<label>${label}<select name="spec_${name}"><option value="">Select</option>${[...new Set([...values,current].filter(Boolean))].map(value=>
    `<option${value===current?' selected':''}>${esc(value)}</option>`).join('')}</select></label>`;
  const specChecks = (name,legend,values,current=[]) => `<fieldset class="spec-checks"><legend>${legend}</legend>${[...new Set([...values,...current])].map(value=>
    `<label><input type="checkbox" name="spec_${name}" value="${esc(value)}"${current.includes(value)?' checked':''}> ${esc(value)}</label>`).join('')}</fieldset>`;
  const auPorts = ['Port of Fremantle','Port Hedland','Dampier','Port of Brisbane','Gladstone','Townsville','Cairns','Port Botany (Sydney)','Newcastle','Port Kembla','Port of Melbourne','Geelong','Port Adelaide','Port of Hobart','Burnie','Devonport','Darwin','Port of Auckland','Tauranga','Singapore','Shanghai','Ningbo','Shenzhen','Hong Kong','Los Angeles','Rotterdam'];
  const portList = () => `<datalist id="port-list">${auPorts.map(name=>`<option value="${esc(name)}">`).join('')}</datalist>`;
  function specFields(specs,mode) {
    const own = specs || {};
    const modeGroup = ([key,config]) => `<div data-spec-mode="${key}" hidden><div class="market-fields">${config.selects.map(([name,label,values])=>specSelect(name,label,values,own[name])).join('')}</div>
      ${specChecks('terms',key==='Hire'?'Hire terms':key==='Auction'?'Auction terms':'Sale terms',config.terms,own.terms || [])}</div>`;
    const stockBlock = `<div class="market-fields stock-fields"><label>Stock status<select name="spec_stock">${stockChoices.map(value=>`<option${(own.stock||'In stock')===value?' selected':''}>${value}</option>`).join('')}</select></label>
      <label>Expected arrival date <small>Only for in transit or pre-sale. Buyers see it on the listing.</small><input type="date" name="spec_arrival" value="${esc(own.arrival||'')}" min="${todayIso()}"></label></div>`;
    return `${stockBlock}<div class="market-fields">${['colour','doors','floor','grade','age','gst'].map(name=>specSelect(name,specLabels[name],specChoices[name],own[name])).join('')}</div>
      ${specChecks('features','Features',specChoices.features,own.features || [])}${specChecks('handling','Delivery, pickup and access',specChoices.handling,own.handling || [])}
      ${Object.entries(modeSpecs).map(modeGroup).join('')}`;
  }
  function collectSpecs(form,mode) {
    const specs = {};
    for (const element of form.elements) {
      if (!element.name?.startsWith('spec_') || element.closest('[data-spec-mode]') && element.closest('[data-spec-mode]').dataset.specMode !== mode) continue;
      const key = element.name.slice(5);
      if (element.type === 'checkbox') { if (element.checked) (specs[key] ||= []).push(element.value); }
      else if (element.value) specs[key] = element.value;
    }
    return specs;
  }
  function suggestTitle(form) {
    const {mode,size,kind,condition,city} = form.elements;
    const lead = [size.value === 'Other' ? '' : size.value, kind.value && kind.value !== 'General purpose' ? kind.value : '', condition.value === 'Used' ? 'Used' : 'New', 'Container'].filter(Boolean).join(' ');
    const title = lead + (mode.value === 'Hire' ? ' for hire' : mode.value === 'Auction' ? ' auction' : ' for sale') + (city.value.trim() ? ' in '+city.value.trim() : '');
    form.dataset.autoTitle = title;
    form.elements.title.value = title;
  }
  async function saveListingSpecs(id,specs) {
    const {error} = await api.rpc('set_listing_specs',{p_id:id,p_specs:specs});
    if (error?.code === 'PGRST202') {
      if (Object.keys(specs).length) throw new Error('Your listing was saved, but the specification choices need the latest database update (migration 014).');
      return;
    }
    if (error) throw error;
  }

  function performancePanel(row,creating) {
    const item = !creating && row.id ? listingStats.get(row.id) : null;
    if (!item) return '';
    return `<section class="listing-performance" aria-label="Listing performance"><h3>Performance</h3>
      <dl class="stat-tiles"><div><dt>Views</dt><dd>${item.views}</dd></div><div><dt>Last 7 days</dt><dd>${item.views_7d}</dd></div><div><dt>Clicks</dt><dd>${item.clicks}</dd></div><div><dt>Saved</dt><dd>${item.saves}</dd></div><div><dt>Enquiries</dt><dd>${item.enquiries}</dd></div></dl>
      <p>${reportLink(row.id)} · views count each person once per day and exclude you. Clicks are taps from the listings pages.</p></section>`;
  }

  async function listingContentForm(row,member=false,creating=false) {
    if (!creating && row.id && !listingStats.has(row.id)) await loadListingStats([row.id]);
    const base = member?'/account/':'/admin/';
    // A published listing stays live while the owner's edits wait for review; editors see the proposed version.
    let pending = null;
    if (!creating && row.id && row.status==='published') {
      const found = await api.rpc('my_listing_pending',{p_id:row.id});
      pending = found.data?.[0] || null;
    }
    const liveRow = row;
    if (member && pending) row = {...row,...pending.data,gallery:pending.gallery ?? row.gallery,photo_path:pending.gallery?.[0]?.path ?? row.photo_path,
      country:pending.country || row.country,currency:pending.currency || row.currency,time_zone:pending.country ? pending.time_zone : row.time_zone,specs:pending.specs || row.specs};
    const canEdit = creating || ['draft','pending','published','changes_requested'].includes(row.status) && (!member || row.status==='published');
    const selected = (values,current) => [...new Set([...values,current].filter(Boolean))].map(value=>
      `<option${value===current?' selected':''}>${esc(value)}</option>`).join('');
    const rowCountry = row.country || profile?.country || 'AU';
    const rowCurrency = row.currency || (world() ? world().currencyFor(rowCountry) : 'AUD');
    const zone = row.time_zone || (world() ? world().zoneFor(rowCountry,row.state || profile?.state) : stateZones.WA);
    const dateInput = value => value ? isoToZonedInput(value,zone) : '';
    const reserve = member && pending ? pending.reserve : canEdit && row.id && row.mode==='Auction' ? await unwrap(api.rpc('my_listing_reserve',{p_id:row.id})) : null;
    const changeLabels = [['title','Title'],['mode','Type'],['size','Size'],['kind','Container type'],['condition','Condition'],['price','Price'],['city','City'],['state','State or region'],['hire_term','Hire term'],['starts_at','Starts'],['closes_at','Closes'],['description','Description'],['pickup','Pickup notes']];
    const changed = !member && pending ? changeLabels.filter(([key])=>String(pending.data[key] ?? '')!==String(liveRow[key] ?? '') && !(key==='price' && Number(pending.data.price)===Number(liveRow.price)) && !(['starts_at','closes_at'].includes(key) && Date.parse(pending.data[key])===Date.parse(liveRow[key]))) : [];
    const shorten = value => { const text = String(value ?? '—'); return esc(text.length>90 ? text.slice(0,90)+'…' : text); };
    const reviewPanel = !member && pending ? `<div class="admin-notice" data-listing-changes><strong>The owner sent changes for review.</strong> The website still shows the approved version. Saving the form below replaces the proposed changes.
      <ul>${changed.map(([key,label])=>`<li><strong>${label}:</strong> ${shorten(liveRow[key])} → ${shorten(pending.data[key])}</li>`).join('')}${pending.gallery ? `<li><strong>Photos:</strong> ${pending.gallery.length} in the proposed gallery</li>` : ''}${pending.country ? `<li><strong>Country and currency:</strong> ${esc(pending.country)} · ${esc(pending.currency)}</li>` : ''}${pending.specs ? '<li><strong>Specifications</strong> were updated.</li>' : ''}</ul>
      <label>Note <small>Optional</small><input data-listing-changes-note maxlength="2000"></label>
      <div class="record-editor-actions"><button type="button" class="btn" data-review-listing="approve" data-id="${esc(row.id)}">Approve changes</button>
      <button type="button" class="outline" data-review-listing="discard" data-id="${esc(row.id)}">Discard changes</button></div></div>` : '';
    const body = canEdit ? `<form class="record-editor-form" id="market-edit-page" data-create="${creating}" data-listing-id="${esc(row.id)}">
      ${editorAccordion('Listing basics',`<div class="market-fields">
        <label>Listing title<input name="title" value="${esc(row.title)}" minlength="5" maxlength="140" required></label>
        <label>Listing type<select name="mode">${selected(modes,row.mode)}</select></label>
        <label>Container size<select name="size">${selected(['10 ft','20 ft','40 ft','Other'],row.size)}</select></label>
        <label>Container type<select name="kind">${selected(types,row.kind)}</select></label>
        <label>Condition<select name="condition">${selected(['New / one-trip','Used'],row.condition)}</select></label>
      </div><p><button type="button" class="text-btn" data-suggest-title>Reset the title from these choices</button></p>`)}
      ${editorAccordion('Container specifications',specFields(row.specs || {},row.mode))}
      ${editorAccordion('Pricing and terms',`
        <div class="market-fields">
        <label>Currency <small>The currency buyers pay in</small><select name="currency">${world() ? world().currencyOptions(rowCurrency,true) : '<option>AUD</option>'}</select></label>
        <label><span id="market-price-label">Price (${rowCurrency})</span><input name="price" type="number" min="0.01" max="999999999.99" step="0.01" value="${esc(row.price)}" required></label></div>
        <div class="market-fields" id="market-auction-fields" hidden>
          <label>Starts <small data-zone-note>(${esc(zoneName(zone))})</small><input type="datetime-local" name="starts_at" value="${esc(dateInput(row.starts_at))}"></label>
          <label>Closes <small data-zone-note>(${esc(zoneName(zone))})</small><input type="datetime-local" name="closes_at" value="${esc(dateInput(row.closes_at))}"></label>
          <label>Auction time zone<select name="time_zone">${world() ? world().zoneOptions(zone) : '<option>Australia/Perth</option>'}</select></label>
          <label>Private reserve (<span data-currency-label>${rowCurrency}</span>)<input name="reserve" type="number" min="0.01" max="999999999.99" step="0.01" value="${esc(reserve)}"></label>
        </div>
        <label id="market-hire-term" hidden>Minimum hire term<select name="hire_term"><option value="">Select a term</option>${selected(hireTerms,row.hire_term)}</select></label>`)}
      ${editorAccordion('Container details',`<label>Listing description and condition notes<textarea name="description" minlength="20" maxlength="5000" rows="7" required>${esc(row.description)}</textarea></label>`)}
      ${editorAccordion('Location and pickup',`<div class="market-fields">
        <label>Country<select name="country">${world() ? world().countryOptions(rowCountry) : '<option value="AU">Australia</option>'}</select></label>
        <label>Pickup suburb or city<input name="city" maxlength="100" list="au-places" value="${esc(row.city)}" required>${placeList()}</label>
        <label>State, province or region<input name="state" list="region-list" maxlength="60" value="${esc(row.state || (creating ? profile?.state : '') || '')}" required></label>${regionList(rowCountry)}</div>
        <label>Nearest port or depot <small>Optional. Helps buyers and transport providers plan delivery.</small><input name="spec_port" maxlength="80" list="port-list" autocomplete="off" value="${esc((row.specs||{}).port||'')}" placeholder="e.g. Port of Fremantle">${portList()}</label>
        <label>Inspection and pickup instructions<textarea name="pickup" minlength="4" maxlength="1800" rows="4" required>${esc(row.pickup || (creating ? 'Pickup by appointment. Please confirm access and loading with the seller.' : ''))}</textarea></label>`)}
      ${photoEditor(listingPhotos(row),'containers')}
      ${creating?`<label class="record-editor-check"><input type="checkbox" name="authority"> I have authority to list this container and confirm the details are accurate.</label>`:''}
      <div class="record-editor-actions">${creating?
        '<button class="outline" value="draft">Save Draft</button><button class="btn" value="submit">Send for Review</button>':
        `<button class="btn">${member?'Send Changes for Review':'Save All Changes'}</button><button type="button" class="outline" data-duplicate-listing="${esc(row.id)}" data-owner="${esc(row.owner_id)}">Duplicate listing</button>`}
      ${member&&!creating?`<span>${pending?'Your changes are awaiting review. The live listing is unchanged until they are approved.':'Your listing stays live while an admin reviews your changes.'}</span>`:''}</div></form>`
      : section('Listing submitted','<p>You can edit this page again after it is published, or edit a draft if changes are requested.</p>');
    const statusLabels = [['draft','Draft'],['pending','Awaiting review'],['changes_requested','Changes requested'],['published','Published'],['archived','Archived']];
    const sellers = row.sellerOptions || [];
    const sellerList = sellers.some(seller=>seller.id===row.owner_id) ? sellers : [{id:row.owner_id,display_name:row.sellerName || 'Current seller'},...sellers];
    const statusPanel = !member && row.id ? editorAccordion('Seller and status',`<form data-listing-admin="${esc(row.id)}" data-status="${esc(row.status)}" data-owner="${esc(row.owner_id)}">
      <div class="market-fields">
        <label>Seller<select name="owner">${sellerList.map(seller=>`<option value="${esc(seller.id)}"${seller.id===row.owner_id?' selected':''}>${esc(seller.display_name)}</option>`).join('')}</select></label>
        <label>Status<select name="status">${statusLabels.map(([value,label])=>`<option value="${value}"${value===row.status?' selected':''}>${label}</option>`).join('')}</select></label>
      </div>
      ${reasonChecks()}<label>Note for the seller <small>Required when requesting changes</small><textarea name="note" maxlength="2000" rows="2"></textarea></label>
      <p class="admin-sub">Created ${esc(date(row.created_at))}. Approve, request changes and archive keep working as before. Other status changes are recorded in the audit log.</p>
      <div class="market-actions"><button class="btn">Apply Seller and Status</button></div></form>
      <div class="market-actions"><button type="button" class="outline danger" data-delete-listing="${esc(row.id)}" data-title="${esc(row.title)}" data-after="${base}?view=listings">Delete this listing</button></div>`) : '';
    return `<div class="record-editor">${editorHeader(row.id?row:{title:'New Container Listing',status:'draft'},null,creating?base+'?view=listings':editorBackHref(base),row.id?listingUrl(row.id):'')}${reviewPanel}${performancePanel(row,creating)}${statusPanel}${body}</div>`;
  }

  function directoryCreation(group,member=false) {
    const base = member?'/account/':'/admin/';
    const selected = directoryChannels.some(([, ,key])=>key===group);
    const route = base+'?view=directory&new=1';
    if (!selected) return section('Choose a directory',`<div class="admin-directory-grid">${directoryChannels.map(([label,,key])=>
      `<a class="outline" href="${route}&group=${key}">${label}</a>`).join('')}</div>`);
    const category = directoryChannels.find(([,,key])=>key===group)[0];
    const record = {content:{},state:'',services:[]};
    return `<div class="record-editor"><a class="record-editor-back" href="${route}">← Choose a different directory</a>
      <form id="market-directory-create" class="record-editor-form" data-group="${group}">
      ${editorAccordion(category,`<label>Provider name<input name="label" minlength="2" maxlength="140" required></label>`)}
      ${directoryFields(record,group,true)}
      ${catalogueContentFields(record,group)}
      ${photoEditor([],group)}
      ${member?editorAccordion('Verification (private)',verificationFields(group),false):''}
      ${member?'':editorAccordion('Visibility','<label class="record-editor-check"><input type="checkbox" name="featured"> Feature this provider</label>')}
      <div class="record-editor-actions">${member?'<button class="btn">Send for Review</button>':'<button class="outline" value="hidden">Save Hidden</button><button class="btn" value="publish">Publish Profile</button>'}</div>
      </form></div>`;
  }

  function adminTable(headers, rows, empty) {
    return rows.length ? `<div class="admin-table-wrap"><table class="admin-table">
      <thead><tr>${headers.map(label=>`<th scope="col">${label}</th>`).join('')}</tr></thead>
      <tbody>${rows.map(cells=>`<tr>${cells.map((cell,index)=>`<td data-label="${esc(String(headers[index] ?? '').replace(/<[^>]*>/g,''))}"><span class="cell">${cell}</span></td>`).join('')}</tr>`).join('')}</tbody></table></div>`
      : `<p class="admin-empty">${empty}</p>`;
  }

  function metricCards(metrics) {
    return `<div class="admin-metrics" style="--cols:${metrics.length<=4?metrics.length:3}">${metrics.map(([label,count,url,description])=>
      `<a href="${url}" class="admin-metric"><span>${label}</span><strong>${count ?? '—'}</strong><small>${description}</small><span class="admin-metric-arrow" aria-hidden="true">↗</span></a>`
    ).join('')}</div>`;
  }

  function reportBars(title, rows, href, linkText) {
    const maximum = Math.max(1,...rows.map(([,count])=>count));
    return section(title,`<ul class="admin-bars">${rows.map(([label,count])=>`<li><div><span>${esc(label)}</span><strong>${count}</strong></div>
      <span class="admin-bar-track" aria-hidden="true"><span style="width:${count/maximum*100}%"></span></span></li>`).join('')}</ul>
      <a class="admin-panel-link" href="${href}">${linkText} ↗</a>`);
  }

  const workspaceIcons = {
    overview:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
    listings:'M3 6h18v13H3z M7 9v7m5-7v7m5-7v7',
    enquiries:'M4 5h16v11H8l-4 4z M8 9h8m-8 3h5',
    directory:'M3 5h7l2 2h9v12H3z',
    favourites:'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z',
    reviews:'M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.5 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z',
    members:'M15 19v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2m18 0v-2a4 4 0 0 0-3-4 M12 7a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
    reports:'M4 19h16 M7 16v-4m5 4V7m5 9V4',
    crm:'M4 7h16 M4 12h16 M4 17h10 M18 15l2 2 3-4',
    performance:'M4 19h16 M7 16v-4m5 4V7m5 9V4',
    team:'M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z M9 12l2 2 4-4',
    audit:'M6 3h12v18H6z M9 8h6m-6 4h6m-6 4h4',
    settings:'M4 6h16M4 12h16M4 18h16M9 4v4m6 2v4m-6 2v4',
    profile:'M5 20v-2a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v2 M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0'
  };
  const workspaceIcon = key => `<svg class="workspace-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${workspaceIcons[key]}"/></svg>`;

  const rowIconPaths = {
    profile:workspaceIcons.profile, reviewer:workspaceIcons.team,
    suspend:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M5.6 5.6l12.8 12.8',
    reactivate:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M8 12l3 3 5-6',
    delete:'M4 7h16 M9 7V4h6v3 M6 7l1 13h10l1-13 M10 11v6m4-6v6',
    switch:'M15 4h5v16h-5 M10 8l-4 4 4 4 M6 12h10'
  };
  // Icon-only action: always has a text label for screen readers and a hover title.
  const rowIcon = (kind,label,attrs='',tag='button',extra='') => {
    const svg = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${rowIconPaths[kind]}"/></svg>`;
    const cls = `icon-action${extra?' '+extra:''}`;
    return tag==='a' ? `<a class="${cls}" ${attrs} title="${esc(label)}" aria-label="${esc(label)}">${svg}</a>` : `<button type="button" class="${cls}" ${attrs} title="${esc(label)}" aria-label="${esc(label)}">${svg}</button>`;
  };

  function workspaceShell({area,roleLabel,base,view,sections,href,content,action='',heading=sections[view]}) {
    const staff = base === '/admin/';
    const listingLinks = staff
      ? [['All listings',href('listings')], ['Awaiting review',href('listings','&queue=review')], ...modes.map(mode=>[mode,href('listings','&type='+encodeURIComponent(mode))])]
      : [['All listings',href('listings')],['Drafts',href('listings')+'&status=draft'],['Awaiting review',href('listings')+'&status=pending'],
         ['Changes requested',href('listings')+'&status=changes_requested'],['Published',href('listings')+'&status=published']];
    const enquiryLinks = [['All enquiries',href('enquiries')], ...directoryChannels.map(([label])=>[label,href('enquiries')+'&channel='+encodeURIComponent(label)])];
    const submenus = {
      listings: listingLinks,
      enquiries: enquiryLinks,
      ...(staff ? {directory: [...directoryChannels.map(([label,,group])=>[label,href('demo','&group='+group)])]} : {})
    };
    const match = url => {
      const target = new URL(url,location.origin).searchParams;
      const routeKeys = ['view','status','queue','type','channel','group'];
      const sampleListingEdit = staff && view==='demo' && query.get('group')==='listings';
      return routeKeys.every(key => {
        if (sampleListingEdit && key==='group') return !target.has(key);
        const value = key==='view' && staff && view==='demo' ? catalogueView(query.get('group')) : query.get(key);
        return (value || (key==='view' ? 'overview' : null)) === target.get(key);
      });
    };
    const navigation = Object.entries(sections).map(([key,label])=>{
      const links = submenus[key];
      const directoryProfile = view === 'demo' && directoryChannels.some(([, ,group])=>group===query.get('group'));
      if (!links) return `<a href="${href(key)}"${key===view && !(key==='demo' && directoryProfile)?' aria-current="page"':''}>${workspaceIcon(key)}<span>${label}</span></a>`;
      const active = key===view || (key==='directory' && directoryProfile) || (key==='listings' && view==='demo' && !directoryProfile);
      return `<details class="workspace-submenu"${active?' open':''}><summary>${workspaceIcon(key)}<span>${label}</span></summary>
        <div class="workspace-submenu-links">${links.map(([name,url])=>`<a href="${url}"${match(url)?' aria-current="page"':''}>${name}</a>`).join('')}</div></details>`;
    }).join('');
    document.body.classList.add('admin-console-active');
    return `<div class="admin-console"><aside class="admin-sidebar"><div class="admin-identity"><a class="brand" href="${base}"><i aria-hidden="true"></i><span>Container Junction</span></a><small>${area}</small></div>
      <details class="workspace-menu" open><summary>Workspace navigation</summary>
      <nav aria-label="${area} navigation">${navigation}</nav></details>
      <div class="admin-sidebar-end"><a href="/">View website ↗</a><button type="button" data-sign-out>Sign Out</button></div></aside>
      <div class="admin-main"><header class="admin-topline"><span class="workspace-location">${area} / ${heading}</span>
      <div class="workspace-account"><span class="workspace-avatar" aria-hidden="true">${esc(user.email?.slice(0,1).toUpperCase() || 'U')}</span><span class="workspace-account-details"><strong>${roleLabel}</strong><span>${esc(user.email)}</span></span></div></header>
      <div class="workspace-heading"><h1>${heading}</h1>${action}</div>${content}</div></div>`;
  }

  function adminPhoto(record, group) {
    const galleryCover=group && group!=='listings' ? window.marketDemo.directoryGallery(group,record)[0] : null;
    const path=record.photo_path || galleryCover?.path;
    if (path) return `<img class="admin-thumb" data-path="${esc(path)}" alt="" hidden>`;
    if (!group || record.live && !galleryCover) return '';
    if (group === 'listings') {
      const tile = record.mode === 'Auction' && record.id >= 7
        ? `admin-thumb-specialty specialty-photo-${(record.id-7)*2}`
        : `admin-thumb-stock p${record.image}`;
      return `<span class="admin-thumb ${tile}" aria-hidden="true"></span>`;
    }
    return `<span class="admin-thumb admin-thumb-${group} p${Number(galleryCover?.stock ?? record.photo ?? 0)+1}" aria-hidden="true"></span>`;
  }

  async function adminPage() {
    if (!isStaff()) return signedInPanel() + section('Access restricted','<p>This account does not have marketplace admin access.</p>');
    const view = adminView();
    const superadmin = role === 'superadmin';
    const currentRole = superadmin ? 'Super admin' : 'Listing reviewer';
    let content;
    const editId = query.get('edit');
    if (superadmin && view === 'listings' && editId) {
      const row = uuidPattern.test(editId) ? await unwrap(api.from('market_listings').select('*')
        .eq('id',editId).eq('demo',false).maybeSingle()) : null;
      if (row) row.sellerName = (await unwrap(api.from('profiles').select('display_name').eq('id',row.owner_id).maybeSingle()))?.display_name || null;
      if (row) row.sellerOptions = (await unwrap(api.from('profiles').select('id,display_name').order('display_name').limit(300)).catch(()=>[])) || [];
      content = row ? await listingContentForm(row) : section('Listing unavailable','<p>This listing could not be found.</p>');
    } else if (view === 'overview') {
      const listings = api.from('market_listings');
      const [pending, published, report] = await Promise.all([
        listings.select('id',{count:'exact',head:true}).eq('status','pending'),
        listings.select('id',{count:'exact',head:true}).eq('status','published'),
        superadmin ? api.rpc('market_admin_report',{p_days:adminDays}) : {data:null}
      ]);
      const metrics = [
        ['Pending review',pending.count,adminHref('listings'),'Listings awaiting a decision'],
        ['Published listings',published.count == null ? null : published.count + window.marketDemo.visible('listings').length,adminHref('listings'),'Currently visible listings']
      ];
      if (superadmin) metrics.push(
        ['Users',report.data?.members,adminHref('members'),'Registered accounts'],
        ['New enquiries',report.data ? Object.values(report.data.channels).reduce((sum,value)=>sum+value,0) : null,adminHref('enquiries'),'Past '+adminDays+' days']
      );
      if (superadmin) {
        const delivery = await api.rpc('admin_notification_summary');
        if (delivery.data) metrics.push(
          ['Unanswered over 1 day',delivery.data.unanswered_over_1_day,adminHref('enquiries','&status=new'),'Admin and triage requests'],
          ['Failed notifications',delivery.data.counts?.dead || 0,adminHref('enquiries'),'Emails that could not be delivered']
        );
      }
      const periods = superadmin ? `<nav class="admin-period" aria-label="Overview date range">${[7,30,90].map(days=>`<a href="${adminHref('overview','&days='+days)}"${days===adminDays?' aria-current="page"':''}>Last ${days} days</a>`).join('')}</nav>` : '';
      content = periods + metricCards(metrics);
      if (superadmin) {
        const reports = report.data;
        content += reports ? `<div class="admin-report-grid">
          ${reportBars('Enquiries by channel',['Seller',...new Set(channels)].map(channel=>[channel,reports.channels[channel] || 0]),adminHref('enquiries'),'Open enquiries')}
          ${reportBars('Published inventory by type',modes.map(mode=>[mode,(reports.listing_types[mode] || 0) + window.marketDemo.visible('listings').filter(record=>record.mode===mode).length]),adminHref('listings'),'Open listings')}
        </div>` + section('Recent listing activity',activityTable(reports.activity)) : reportUnavailable;
      }
    } else if (view === 'listings') {
      const typeFilter = modes.includes(query.get('type')) ? query.get('type') : '';
      const sizeFilter = ['10 ft','20 ft','40 ft'].includes(query.get('size')) ? query.get('size') : '';
      const conditionFilter = ['New','Used'].includes(query.get('condition')) ? query.get('condition') : '';
      const sizeText = value => value ? (/ft/i.test(String(value)) ? String(value) : value + ' ft') : '';
      const search = (query.get('q') || '').trim().slice(0,120);
      const sellerSearch = (query.get('seller') || '').trim().slice(0,120);
      const pageSize = 25;
      const pageNumber = Math.min(400,Math.max(0,Math.trunc(Number(query.get('p')) || 0)));
      const matchingOwners = sellerSearch ? await unwrap(api.from('profiles').select('id,display_name')
        .ilike('display_name','%'+sellerSearch+'%')) : null;
      let request = api.from('market_listings').select('id,title,mode,status,demo,city,state,country,currency,price,photo_path,owner_id,description,pickup,size,condition,hire_term,starts_at,closes_at,created_at,specs')
        .in('status',!superadmin ? ['pending','published'] : ['pending','published','draft','changes_requested','archived']).order('created_at',{ascending:false}).limit(200);
      if (typeFilter) request = request.eq('mode',typeFilter);
      if (sizeFilter) request = request.eq('size',sizeFilter);
      if (conditionFilter) request = request.eq('condition',conditionFilter);
      if (search) request = request.ilike('title','%'+search+'%');
      if (matchingOwners?.length) request = request.in('owner_id',matchingOwners.map(row=>row.id));
      const [rows, demoResult, sampleOwnersResult] = await Promise.all([
        matchingOwners?.length === 0 ? [] : unwrap(request),
        superadmin ? catalogueRecords() : null,
        superadmin ? api.rpc('admin_catalogue_owners') : null
      ]);
      await loadPendingListings();
      await loadListingStats(rows.filter(row=>!row.demo).map(row=>row.id));
      const sampleOwner = new Map((sampleOwnersResult?.data || []).filter(item=>item.group_name==='listings').map(item=>[item.record_id,item]));
      const ownerIds = [...new Set(rows.map(row=>row.owner_id))];
      const owners = matchingOwners || (ownerIds.length ? await unwrap(api.from('profiles').select('id,display_name').in('id',ownerIds)) : []);
      const ownerNames = new Map(owners.map(row=>[row.id,row.display_name]));
      if (demoResult?.data) window.marketDemo.apply(demoResult.data);
      const samples = superadmin && demoResult?.data ? window.marketDemo.all('listings').filter(row=>
        (!typeFilter || row.mode===typeFilter) && (!sizeFilter || sizeText(row.size)===sizeFilter) && (!conditionFilter || row.condition===conditionFilter) &&
        row.title.toLowerCase().includes(search.toLowerCase()) && (row.sellerName || '').toLowerCase().includes(sellerSearch.toLowerCase())) : [];
      const groups = {
        review: rows.filter(row=>row.status==='pending'),
        published: rows.filter(row=>row.status==='published'),
        drafts: rows.filter(row=>['draft','changes_requested'].includes(row.status)),
        archived: rows.filter(row=>row.status==='archived')
      };
      const tabDefs = [['review','Awaiting review',groups.review.length],['published','Published',groups.published.length],
        ...(superadmin ? [['drafts','Drafts and changes',groups.drafts.length],['archived','Archived',groups.archived.length],['samples','Website listings',samples.length]] : [])];
      const requested = query.get('queue') === 'review' ? 'review' : query.get('tab');
      const tab = tabDefs.some(([key])=>key===requested) ? requested : groups.review.length ? 'review' : groups.published.length || !samples.length ? 'published' : 'samples';
      const filterParams = () => (typeFilter?'&type='+encodeURIComponent(typeFilter):'')+(sizeFilter?'&size='+encodeURIComponent(sizeFilter):'')+(conditionFilter?'&condition='+encodeURIComponent(conditionFilter):'')+
        (search?'&q='+encodeURIComponent(search):'')+(sellerSearch?'&seller='+encodeURIComponent(sellerSearch):'');
      const tabHref = key => adminHref('listings','&tab='+key+filterParams()+'&layout='+adminLayout);
      const priceLabel = row => nativeMoney(row.price,row) + (row.mode==='Hire' ? ' per week' : row.mode==='Auction' ? ' opening bid' : '');
      const specs = row => [sizeText(row.size),row.condition].filter(Boolean).join(' · ') + (row.mode==='Auction' && row.closes_at ? ` · closes ${date(row.closes_at)}` : '') + (stockInfo(row.specs)?.label ? ` · ${stockInfo(row.specs).label}` : '');
      const thumb = row => row.photo_path ? adminPhoto(row) : '<span class="admin-thumb admin-thumb-empty" aria-hidden="true"></span>';
      const sellerName = row => esc(ownerNames.get(row.owner_id) || 'Seller profile unavailable');
      const statusPill = row => `<span class="admin-pill" data-listing-status="${row.status}">${esc(titleCase(row.status))}</span>${pendingPill(row.id)}`;
      const rowActions = row => {
        const links = [];
        if (row.status==='published') links.push(`<a href="${listingUrl(row.id)}">View ↗</a>`);
        if (row.status==='archived') links.push(`<a href="${listingUrl(row.id)}">Preview</a>`);
        if (superadmin) links.push(row.owner_id===user.id && ['draft','changes_requested'].includes(row.status)
          ? `<a href="/submit-listing/?id=${row.id}">Continue listing</a>` : `<a href="${recordEditHref('/admin/','listings',row.id)}">Edit page</a>`);
        if (row.status==='published') links.push(`<button type="button" class="text-btn" data-archive="${row.id}">Archive</button>`);
        if (superadmin) links.push(`<button type="button" class="text-btn" data-duplicate-listing="${row.id}" data-owner="${esc(row.owner_id)}">Duplicate</button>`);
        if (['published','archived'].includes(row.status)) links.push(reportLink(row.id));
        if (row.status==='pending') links.push(`<a href="${tabHref('review')}">Review</a>`);
        return links.join(' ');
      };
      const columns = ['Listing','Seller','Type','Location','Price','Status','Created','Actions'];
      const toRow = row => [
        `<span class="admin-record-name">${thumb(row)}<span><strong>${row.status==='published' ? `<a href="${listingUrl(row.id)}">${esc(row.title)}</a>` : esc(row.title)}</strong><small class="admin-sub">${esc(specs(row))}</small></span></span>`,
        sellerName(row),esc(row.mode),esc(row.city+', '+row.state),priceLabel(row),statusPill(row),esc(new Intl.DateTimeFormat('en-AU',{dateStyle:'medium'}).format(new Date(row.created_at))),rowActions(row)
      ];
      const sampleRow = row => [
        `<span class="admin-record-name">${adminPhoto(row,'listings')}<span><strong>${row.hidden ? esc(row.title) : `<a href="${demoListingUrl(row)}">${esc(row.title)}</a>`}</strong><small class="admin-sub">${esc(specs(row))}</small></span></span>`,
        (sampleOwner.get(String(row.id))?.owner_id ? `<a href="${adminHref('members','&user='+sampleOwner.get(String(row.id)).owner_id)}">${esc(sampleOwner.get(String(row.id)).owner_name || row.sellerName)}</a>` : esc(row.sellerName || 'No seller account')),esc(row.mode),esc(row.city+', '+row.state),priceLabel(row),
        `<span class="admin-pill">${row.hidden ? 'Hidden' : 'Published'}</span>`,'—',
        `<a href="${recordEditHref('/admin/','demo',row.id,'listings')}">Edit listing</a>`
      ];
      const reviewCards = list => `<div class="admin-review-grid">${list.map(row=>`<article class="admin-review-card">
          <div class="admin-review-head">${thumb(row)}<div class="admin-review-title"><h3>${esc(row.title)}</h3>
          <p class="admin-review-price">${priceLabel(row)}</p>
          <p class="admin-chips"><span>${esc(row.mode)}</span>${specs(row) ? specs(row).split(' · ').map(part=>`<span>${esc(part)}</span>`).join('') : ''}<span>${esc(row.city+', '+row.state)}</span></p></div></div>
          <p class="admin-sub">By ${sellerName(row)} · Submitted ${esc(date(row.created_at))}</p>${statsLine(row.id) ? `<p class="admin-sub">${esc(statsLine(row.id))}</p>` : ''}
          ${row.description ? `<p class="admin-review-desc">${esc(row.description.length>220 ? row.description.slice(0,220)+'…' : row.description)}</p>` : ''}
          <p class="admin-review-links"><a href="${listingUrl(row.id)}" target="_blank" rel="noopener">Open full listing ↗</a>${superadmin && !row.demo ? `<a href="${recordEditHref('/admin/','listings',row.id)}">Edit page content</a>${reportLink(row.id)}<button type="button" class="text-btn" data-duplicate-listing="${row.id}" data-owner="${esc(row.owner_id)}">Duplicate</button>` : ''}</p>
          <form data-review="${row.id}">${reasonChecks()}<label>Review note <small>Required when requesting changes</small><textarea name="note" maxlength="2000" rows="2"></textarea></label>
          <div class="market-actions"><button class="btn" name="action" value="published">Approve and Publish</button><button class="outline" name="action" value="changes_requested">Request Changes</button></div></form>
        </article>`).join('')}</div>`;
      const chosen = tab==='samples' ? samples : groups[tab === 'drafts' ? 'drafts' : tab];
      const pageRows = chosen.slice(pageNumber*pageSize,(pageNumber+1)*pageSize);
      const pageLink = index => adminHref('listings','&tab='+tab+filterParams()+'&layout='+adminLayout+'&p='+index);
      const pager = chosen.length > pageSize ? `<nav class="admin-period" aria-label="Listing pages">${pageNumber ? `<a href="${pageLink(pageNumber-1)}">Previous</a>` : ''}
        <span class="admin-sub">Page ${pageNumber+1} of ${Math.ceil(chosen.length/pageSize)}</span>${(pageNumber+1)*pageSize < chosen.length ? `<a href="${pageLink(pageNumber+1)}">Next</a>` : ''}</nav>` : '';
      const select = (name,label,values,current) => `<label>${label}<select name="${name}"><option value="">All</option>${values.map(value=>`<option${value===current?' selected':''}>${esc(value)}</option>`).join('')}</select></label>`;
      const searchForm = `<form class="admin-search workspace-filter" action="/admin/">
        <input type="hidden" name="view" value="listings"><input type="hidden" name="layout" value="${adminLayout}"><input type="hidden" name="tab" value="${tab}">
        <label>Search listings<input type="search" name="q" value="${esc(search)}" placeholder="Listing title" maxlength="120"></label>
        <label>Seller name<input type="search" name="seller" list="admin-sellers" value="${esc(sellerSearch)}" placeholder="Person or business" maxlength="120"><datalist id="admin-sellers">${options([...new Set([...ownerNames.values(),...window.marketDemo.all('listings').map(record=>record.sellerName)].filter(Boolean))].sort())}</datalist></label>
        ${select('type','Type',modes,typeFilter)}${select('size','Size',['10 ft','20 ft','40 ft'],sizeFilter)}${select('condition','Condition',['New','Used'],conditionFilter)}
        <button class="btn">Filter</button>${filterParams() ? `<a href="${adminHref('listings','&tab='+tab+'&layout='+adminLayout)}">Clear</a>` : ''}</form>`;
      const tabNav = `<nav class="admin-period admin-tabs" aria-label="Listing queues">${tabDefs.map(([key,label,count])=>`<a href="${tabHref(key)}"${key===tab?' aria-current="page"':''}>${label} <span class="admin-count">${count}</span></a>`).join('')}</nav>`;
      const emptyText = {review:'Nothing is waiting for review.',published:'No published listings match.',drafts:'No drafts or requested changes.',archived:'No archived listings.',samples:'No website listings.'}[tab];
      const tableTitle = {review:'Awaiting review',published:'Published listings',drafts:'Drafts and requested changes',archived:'Archived listings',samples:'Website listings'}[tab];
      content = searchForm + tabNav + (tab==='review'
        ? section(tableTitle,(reviewCards(pageRows) || `<p class="admin-empty">${emptyText}</p>`)+pager)
        : layoutSwitch() + section(tableTitle,`<p class="admin-result-count">${chosen.length} listing${chosen.length===1?'':'s'}</p>`+adminRecords(columns,pageRows.map(tab==='samples'?sampleRow:toRow),emptyText)+pager)) +
        (demoResult?.error ? '<p class="admin-notice">Website listings could not be loaded.</p>' : '') +
        (rows.length>=200 ? '<p class="admin-notice">Showing the latest 200 listings. Use the filters to narrow the list.</p>' : '');
    } else if (view === 'enquiries') {
      content = superadmin ? await adminInboxPanel() : await enquiriesPanel();
    } else if (view === 'crm') {
      content = await adminCrmPanel();
    } else if (view === 'reviews') {
      content = await adminReviewsPanel();
    } else if (view === 'directory' || view === 'reports') {
      const {data:report} = await api.rpc('market_admin_report',{p_days:adminDays});
      const period = `<nav class="admin-period" aria-label="Report date range">${[7,30,90].map(days=>`<a href="${adminHref(view,'&days='+days)}"${days===adminDays?' aria-current="page"':''}>Last ${days} days</a>`).join('')}</nav>`;
      if (view === 'directory') {
        const {data:directoryRecords} = await catalogueRecords();
        if (directoryRecords) window.marketDemo.apply(directoryRecords);
        content = query.has('new') ? directoryCreation(query.get('group')) : period + `<div class="admin-directory-grid">${directoryChannels.map(([label,url,group])=>{
          const all = window.marketDemo.all(group);
          const visible = all.filter(record=>!record.hidden);
          return `<section class="market-panel admin-directory-card">
            <div class="admin-directory-image admin-thumb-${group}" aria-hidden="true"></div><h2>${label}</h2><dl><div><dt>Visible profiles</dt><dd>${visible.length}</dd></div>
            <div><dt>Hidden profiles</dt><dd>${all.length-visible.length}</dd></div>
            <div><dt>Visible featured</dt><dd>${visible.filter(record=>record.featured).length}</dd></div>
            <div><dt>Enquiries</dt><dd>${report ? report.channels[label] || 0 : '—'}</dd></div></dl>
            <div class="market-actions"><a class="outline" href="${adminHref('demo','&group='+group)}">Manage Profiles</a><a href="${url}">View Directory ↗</a></div></section>`;
        }).join('')}</div>` + await verificationQueue();
      } else {
        const types = report ? modes.map(mode=>[mode,(report.listing_types[mode] || 0) + window.marketDemo.visible('listings').filter(record=>record.mode===mode).length]) : [];
        const enquiryRows = report ? ['Seller',...channels].map(channel=>[channel,report.channels[channel] || 0]) : [];
        content = period + (report ? `<div class="admin-stat-strip">${[['Accounts created',report.joined],['Signed in',report.signed_in],['Registered accounts',report.members],
          ['Enquiries',enquiryRows.reduce((sum,[,count])=>sum+count,0)]].map(([label,value])=>`<div><span>${label}</span><strong>${value}</strong></div>`).join('')}</div>
          <div class="admin-report-grid">${reportBars('Enquiries by channel',enquiryRows,adminHref('enquiries'),'Open enquiries')}${reportBars('Published inventory by type',types,adminHref('listings'),'Open listings')}</div>` +
          section('Recent listing activity',activityTable(report.activity)) : reportUnavailable) + await portfolioPanel('/admin/?view=reports',true);
      }
    } else if (view === 'members' && /^[0-9a-f-]{36}$/.test(query.get('user') || '')) {
      const {data:detail,error:detailError} = await api.rpc('admin_user_detail',{p_id:query.get('user')});
      if (detailError || !detail) {
        content = section('User',`<p class="admin-notice">${detailError ? 'User details need the latest database update.' : 'That user no longer exists.'}</p><a href="${adminHref('members')}">Back to users</a>`);
      } else {
        const {account,profile,listings:userListings,directory:userDirectory,enquiries:counts,sample_listings:userSamples=[]} = detail;
        window.marketDemo.apply((await catalogueRecords()).data || []);
        const nameOf = row => window.marketDemo.all(row.group_name).find(record=>String(record.id)===row.record_id)?.name || row.label || row.record_id;
        const title = profile?.display_name || account.email || 'User';
        const locked = account.role !== 'Member' || account.id === user.id;
        const field = (label,value) => `<div><span>${label}</span><strong>${esc(value || '—')}</strong></div>`;
        content = `<p><a href="${adminHref('members')}">← Back to users</a></p>` + section(esc(title),
          `<div class="admin-stat-strip admin-facts">${field('Email',account.email)}${field('Role',account.role)}${field('Account',account.suspended?'Suspended':'Active')}${field('Email verified',account.verified?'Yes':'No')}${field('Joined',date(account.created_at))}${field('Last signed in',account.last_sign_in_at?date(account.last_sign_in_at):'Never')}</div>
          <div class="admin-stat-strip admin-facts">${field('Seller type',profile?.seller_type)}${field('Location',[profile?.city,profile?.state,profile?.postcode].filter(Boolean).join(', '))}${field('Mobile',profile?.mobile)}${field('Enquiries sent',counts?.sent)}${field('Enquiries received',counts?.received)}</div>
          ${account.placeholder ? '<p class="admin-notice">Account created by Container Junction for a provider or seller. It cannot sign in.</p>' : ''}`) +
          section(`Listings · ${userListings.length}`,adminTable(['Listing','Type','Location','Price','Status','Actions'],userListings.map(item=>[
            item.status==='published' ? `<a href="${listingUrl(item.id)}">${esc(item.title)}</a>` : esc(item.title),esc(item.mode),esc(item.city+', '+item.state),esc(nativeMoney(item.price,item)),`<span class="admin-pill" data-listing-status="${esc(item.status)}">${esc(String(item.status).replaceAll('_',' '))}</span>`,
            `<a href="${recordEditHref('/admin/','listings',item.id)}">Edit</a> · <button type="button" class="text-btn danger" data-delete-listing="${esc(item.id)}" data-title="${esc(item.title)}">Delete</button>`]),'This user has no listings.')) +
          (userSamples.length ? section(`Website listings · ${userSamples.length}`,adminTable(['Listing','Type','Location','Price','Status','Actions'],userSamples.map(item=>{
            const record = window.marketDemo.all('listings').find(entry=>String(entry.id)===item.record_id);
            return record ? [item.hidden ? esc(record.title) : `<a href="${demoListingUrl(record)}">${esc(record.title)}</a>`,esc(record.mode),esc(record.city+', '+record.state),esc(money.format(record.price)),`<span class="admin-pill" data-listing-status="${item.hidden?'pending':'published'}">${item.hidden?'Hidden':'Published'}</span>`,
              `<a href="${recordEditHref('/admin/','demo',record.id,'listings')}">Edit</a>`] : [esc('Listing '+item.record_id),'','','','',''];
          }),'')) : '') +
          section(`Directory profiles · ${userDirectory.length}`,adminTable(['Profile','Type','Status','Actions'],userDirectory.map(item=>{
            const rec = window.marketDemo.all(item.group_name).find(record=>String(record.id)===item.record_id);
            return [rec && !item.hidden ? `<a href="${profilePublicUrl(item.group_name,rec)}">${esc(nameOf(item))}</a>` : esc(nameOf(item)),esc(directoryNames[item.group_name] || item.group_name),`<span class="admin-pill" data-listing-status="${item.hidden?'pending':'published'}">${item.hidden?'Hidden':'Published'}</span>`,
            `<a href="${recordEditHref('/admin/','demo',item.record_id,item.group_name)}">Edit profile</a>`];}),'No directory profiles are linked to this user.')) +
          section('Actions',`<div class="admin-actions-grid">
            ${locked ? '' : `<div class="admin-action-box"><h3>${account.suspended?'Account suspended':'Suspend'}</h3><p class="admin-sub">${account.suspended ? 'This account cannot sign in, and its published listings and directory profiles are offline. Reactivating restores exactly what was taken offline.' : 'Blocks sign-in and takes their published listings and directory profiles offline. Nothing is deleted, and reactivating restores it all.'}</p>
              <button type="button" class="outline" data-suspend="${esc(account.id)}" data-suspended="${account.suspended?'false':'true'}">${account.suspended?'Reactivate account':'Suspend account'}</button></div>`}
            ${locked || account.suspended ? '' : `<div class="admin-action-box"><h3>Log in as this user</h3><p class="admin-sub">Opens their member area exactly as they see it, to help with a problem. The switch is recorded in the audit log. Use the banner at the top to return to admin.</p>
              <button type="button" class="outline" data-impersonate="${esc(account.id)}" data-name="${esc(title)}">${rowIcon('switch','Log in as this user')} Log in as this user</button></div>`}
            <div class="admin-action-box"><h3>Delete</h3>${locked ? `<p class="admin-sub">${account.id===user.id ? 'You cannot delete your own account.' : 'Remove this account\'s admin or reviewer access before deleting it.'}</p>` :
              `<p class="admin-sub">Permanently deletes the account, profile and all ${userListings.length} real listing${userListings.length===1?'':'s'} (website-managed listings are unlinked, not deleted), plus enquiries this user sent and replies they wrote. Unlinks or removes their directory profiles. Use Suspend instead if you may need the account back.</p>
              <button type="button" class="outline danger" data-delete-user="${esc(account.id)}" data-name="${esc(title)}" data-listings="${userListings.length}">Delete user and listings</button>`}</div></div>`);
      }
    } else if (view === 'members') {
      const search = (query.get('q') || '').trim().slice(0,120);
      const pageNumber = Math.min(10000,Math.max(0,Math.trunc(Number(query.get('p')) || 0)));
      const [membersResult,catalogue,ownersResult] = await Promise.all([
        api.rpc('market_admin_members',{p_query:search,p_page:pageNumber}),catalogueRecords(),api.rpc('admin_catalogue_owners')
      ]);
      const ownerOf = new Map((ownersResult.data || []).map(row=>[row.group_name+':'+row.record_id,row]));
      const {data:members} = membersResult;
      const listingCounts = new Map();
      if (members?.length) {
        const owned = await unwrap(api.from('market_listings').select('owner_id').eq('demo',false).in('owner_id',members.slice(0,25).map(member=>member.id)).limit(5000)).catch(()=>[]) || [];
        for (const row of owned) listingCounts.set(row.owner_id,(listingCounts.get(row.owner_id) || 0)+1);
        for (const row of ownersResult.data || []) if (row.group_name === 'listings' && row.owner_id) listingCounts.set(row.owner_id,(listingCounts.get(row.owner_id) || 0)+1);
      }
      const directoryCounts = new Map();
      for (const row of ownersResult.data || []) if (row.group_name !== 'listings' && row.owner_id) directoryCounts.set(row.owner_id,(directoryCounts.get(row.owner_id) || 0)+1);
      const typeNames = {listings:'Seller',inspectors:'Inspector',brokers:'Broker',carriers:'Carrier'};
      const typesOf = new Map();
      const addType = (id,type) => { if (!typesOf.has(id)) typesOf.set(id,new Set()); typesOf.get(id).add(type); };
      for (const row of ownersResult.data || []) if (row.owner_id && typeNames[row.group_name]) addType(row.owner_id,typeNames[row.group_name]);
      for (const [id,count] of listingCounts) if (count) addType(id,'Seller');
      const typePills = member => { const found = [...(typesOf.get(member.id) || [])]; const extra = member.role && member.role !== 'Member' ? [member.role] : [];
        return [...found,...extra].map(name=>rolePill(name)).join(' ') || '<span class="admin-sub">No listings or profiles yet</span>'; };
      const listingCountLink = member => { const count = (listingCounts.get(member.id) || 0) + (directoryCounts.get(member.id) || 0); return `<a class="admin-count-link" href="${adminHref('members','&user='+encodeURIComponent(member.id))}" title="Show this user's listings and directory profiles" aria-label="${count} listing${count===1?'':'s'} for ${esc(member.display_name || member.email || 'this user')}">${count} listing${count===1?'':'s'}</a>`; };
      if (catalogue.data) window.marketDemo.apply(catalogue.data);
      const identityRows = [];
      const sampleListings = window.marketDemo.all('listings');
      const sellerNames = new Set(sampleListings.map(record=>record.sellerName).filter(Boolean));
      for (const name of sellerNames) {
        const owned = sampleListings.filter(record=>record.sellerName===name);
        identityRows.push([name,'Seller',[...new Set(owned.map(record=>record.city+', '+record.state))].slice(0,2).join(' · '),`${owned.length} listing${owned.length===1?'':'s'}`,
          (() => { const own = ownerOf.get('listings:'+owned[0].id); return own?.owner_id ? `<a href="${adminHref('members','&user='+own.owner_id)}">${esc(own.owner_name || own.owner_email)}</a>` : '<span class="admin-sub">No account linked. Set it on each listing.</span>'; })(),`<a href="/admin/?view=listings&seller=${encodeURIComponent(name)}">View listings</a>`]);
      }
      for (const [, ,group] of directoryChannels) {
        for (const record of window.marketDemo.all(group)) {
          const owner = ownerOf.get(group+':'+record.id);
          identityRows.push([record.hidden ? esc(record.name) : `<a href="${profilePublicUrl(group,record)}">${esc(record.name)}</a>`,directoryNames[group],record.town+', '+record.state,
            `<span class="admin-pill" data-listing-status="${record.hidden?'pending':'published'}">${record.hidden?'Hidden':'Published'}</span>`,
            `<form class="admin-inline-form" data-directory-owner="${esc(record.id)}" data-group="${group}"><input name="email" type="email" aria-label="Verified account email for ${esc(record.name)}" placeholder="No account linked" autocomplete="off" value="${esc(owner?.owner_email || '')}"><button class="outline">Save</button></form>`,
            `<a href="${recordEditHref('/admin/','demo',record.id,group)}">Edit profile</a> · <a href="${profilePublicUrl(group,record)}">View</a>`]);
        }
      }
      const authors = new Set([...window.marketDemo.sampleReviews,...window.marketDemo.brokerReviews,...window.marketDemo.inspectorReviews].map(review=>review.author || review.initial));
      for (const name of authors) identityRows.push([name,'Reviewer','','','—','—']);
      const samples = identityRows.filter(([name,type])=>`${String(name).replace(/<[^>]*>/g,'')} ${type}`.toLowerCase().includes(search.toLowerCase()));
      const memberPage = index => adminHref(view,'&tab=accounts&q='+encodeURIComponent(search)+'&p='+index);
      const userTab = query.get('tab') === 'samples' ? 'samples' : 'accounts';
      const initials = member => esc(String(member.display_name || member.email || '?').trim().slice(0,1).toUpperCase());
      const rolePill = role => `<span class="admin-pill" data-role="${esc(String(role).toLowerCase().replaceAll(' ','-'))}">${esc(role)}</span>`;
      const accountRows = (members || []).slice(0,25);
      const tabNav = `<nav class="admin-period admin-tabs" aria-label="User lists"><a href="${adminHref(view,'&tab=accounts&q='+encodeURIComponent(search))}"${userTab==='accounts'?' aria-current="page"':''}>Accounts</a>
        <a href="${adminHref(view,'&tab=samples&q='+encodeURIComponent(search))}"${userTab==='samples'?' aria-current="page"':''}>Sellers and providers <span class="admin-count">${samples.length}</span></a></nav>`;
      const strip = members ? `<div class="admin-stat-strip">${[['Accounts on this page',accountRows.length],['Active',accountRows.filter(member=>!member.suspended).length],
        ['Suspended',accountRows.filter(member=>member.suspended).length],['Unverified email',accountRows.filter(member=>!member.verified).length]].map(([label,value])=>`<div><span>${label}</span><strong>${value}</strong></div>`).join('')}</div>` : '';
      const searchForm = `<form class="admin-search workspace-filter admin-filter-compact" action="/admin/"><input type="hidden" name="view" value="members"><input type="hidden" name="tab" value="${userTab}">
        <label>Search by name or email<input type="search" name="q" value="${esc(search)}" maxlength="120"></label><span></span><button class="btn">Search</button>${search ? `<a href="${adminHref(view,'&tab='+userTab)}">Clear</a>` : '<span></span>'}</form>`;
      const accounts = members ? section('User accounts',`<p class="admin-result-count">Showing ${accountRows.length} account${accountRows.length===1?'':'s'}${pageNumber ? ' · page '+(pageNumber+1) : ''}</p>` + adminTable(['User','Type','Email','Account','Joined','Last signed in','Actions'],accountRows.map(member=>[
          `<span class="admin-record-name"><span class="admin-avatar" aria-hidden="true">${initials(member)}</span><span><strong><a href="${adminHref('members','&user='+encodeURIComponent(member.id))}">${esc(member.display_name || member.email || 'Account')}</a></strong> ${listingCountLink(member)}<small class="admin-sub">${esc(member.display_name ? member.email : '')}</small></span></span>`,typePills(member),
          `<span class="admin-pill" data-listing-status="${member.verified?'published':'pending'}">${member.verified ? 'Verified' : 'Unverified'}</span>`,
          member.suspended ? '<span class="admin-pill" data-listing-status="changes_requested">Suspended</span>' : '<span class="admin-pill" data-listing-status="published">Active</span>',esc(date(member.created_at)),member.last_sign_in_at ? esc(date(member.last_sign_in_at)) : 'Never',
          '<span class="icon-actions">'+([rowIcon('profile','Profile and listings',`href="${adminHref('members','&user='+encodeURIComponent(member.id))}"`,'a'),
            member.verified && member.email && member.role !== 'Super admin' ? rowIcon('reviewer','Reviewer access',`href="${adminHref('team','&email='+encodeURIComponent(member.email))}"`,'a') : '',
            member.role === 'Member' && !member.suspended && member.id !== user.id && !String(member.email||'').endsWith('.invalid') ? rowIcon('switch','Log in as this user',`data-impersonate="${esc(member.id)}" data-name="${esc(member.display_name || member.email || 'this user')}"`) : '',
            member.role !== 'Super admin' ? rowIcon(member.suspended?'reactivate':'suspend',member.suspended?'Reactivate account':'Suspend account',`data-suspend="${esc(member.id)}" data-suspended="${member.suspended?'false':'true'}"`) : '',
            member.role === 'Member' && member.id !== user.id ? rowIcon('delete','Delete user',`data-delete-user="${esc(member.id)}" data-name="${esc(member.display_name || member.email || 'this user')}"`,'button','danger') : ''].filter(Boolean).join('') || '—')+'</span>'
        ]),'No matching accounts.') +
        `<nav class="admin-period" aria-label="User result pages">${pageNumber ? `<a href="${memberPage(pageNumber-1)}">Previous</a>` : ''}${members.length > 25 ? `<a href="${memberPage(pageNumber+1)}">Next</a>` : ''}</nav>`) : section('User accounts',reportUnavailable);
      content = searchForm + tabNav + (userTab==='accounts' ? strip + accounts : section('Sellers and providers on the website',
          '<p class="admin-notice">Every seller, provider and reviewer shown on the website. Link a directory profile to a verified account to give that person editing access and route enquiries to them. Leave the email blank to unlink.</p>' +
          adminTable(['Name','Role','Location','Status','Linked account','Actions'],samples.map(([name,type,place,status,owner,link])=>[esc(name),esc(type),esc(place),status,owner,link]),'Nothing matches this search.')));
    } else if (view === 'demo') {
      const {data,error,legacy} = await catalogueRecords();
      if (data) window.marketDemo.apply(data);
      const groups = {listings:'Container listings',...Object.fromEntries(directoryChannels.map(([label,,key])=>[key,label]))};
      const group = Object.hasOwn(groups,query.get('group')) ? query.get('group') : 'listings';
      const records = window.marketDemo.all(group);
      const search = (query.get('q') || '').trim().slice(0,120);
      const visibility = ['visible','hidden','featured'].includes(query.get('visibility')) ? query.get('visibility') : '';
      const matching = records.filter(record =>
        (!visibility || (visibility === 'featured' ? record.featured : visibility === 'hidden' ? record.hidden : !record.hidden)) &&
        [record.title || record.name, record.city || record.town, record.state, record.mode].join(' ').toLowerCase().includes(search.toLowerCase())
      );
      const tabs = directoryChannels.map(([label,,key])=>`<a href="${adminHref('demo','&group='+key)}"${key===group?' aria-current="page"':''}>${label} <span class="admin-count">${window.marketDemo.all(key).length}</span></a>`).join('');
      const listing = group === 'listings';
      const channelLabel = groups[group];
      const stats = !listing && !editId && !query.has('new') ? (await api.rpc('market_admin_report',{p_days:30})).data : null;
      const chips = values => { const list = (values || []).filter(Boolean); return list.length ? `<span class="admin-chips">${list.slice(0,3).map(value=>`<span>${esc(value)}</span>`).join('')}${list.length>3?`<span>+${list.length-3}</span>`:''}</span>` : '—'; };
      const strip = !listing && !editId && !query.has('new') ? `<div class="admin-stat-strip">${[['Visible profiles',records.filter(record=>!record.hidden).length],['Hidden profiles',records.filter(record=>record.hidden).length],
        ['Featured',records.filter(record=>!record.hidden && record.featured).length],['Enquiries · 30 days',stats ? stats.channels[channelLabel] || 0 : '—']].map(([label,value])=>`<div><span>${label}</span><strong>${value}</strong></div>`).join('')}</div>` : '';
      const recordRows = matching.map(record=>{
        const name = esc(record.title || record.name);
        const publicUrl = profilePublicUrl(group,record);
        const edit = `<a href="${recordEditHref('/admin/','demo',record.id,group)}">Edit page</a>`;
        const view = record.hidden ? '' : `<a href="${publicUrl}">View ↗</a> `;
        const sub = listing ? '' : `<small class="admin-sub">${esc([record.companyType,record.route].filter(Boolean).join(' · '))}</small>`;
        return [
          `<span class="admin-record-name">${adminPhoto(record,group)}<span><strong>${name}</strong>${sub}</span></span>`,
          esc((record.city || record.town) + ', ' + record.state),
          listing ? money.format(record.price) : chips(record.services),
          `<span class="admin-pill" data-listing-status="${record.hidden?'hidden':'published'}">${record.hidden?'Hidden':'Published'}</span>${record.pendingReview?' <span class="admin-pill" data-listing-status="pending">Changes pending</span>':''}${record.featured?' <span class="admin-pill admin-pill-featured">★ Featured</span>':''}`,view+edit
        ];
      });
      const groupUrl = adminHref('demo','&group='+group);
      const creation = !listing && query.has('new') ? directoryCreation(group) : '';
      const selected = editId && records.find(record=>String(record.id)===editId);
      if (selected && listing) {
        const [ownersResult,profileResult] = await Promise.all([api.rpc('admin_catalogue_owners'),api.from('profiles').select('id,display_name').order('display_name').limit(300)]);
        selected.ownerId = (ownersResult.data || []).find(item=>item.group_name==='listings' && item.record_id===String(selected.id))?.owner_id || '';
        selected.sellerOptions = profileResult.data || [];
      }
      content = editId ? (selected && !error && !legacy ? catalogueEditor(selected,group) : section('Record unavailable','<p>This record could not be opened.</p>'))
        : creation || (listing ? '' : `<nav class="admin-period admin-tabs" aria-label="Directory groups">${tabs}</nav>${strip}${!editId && !query.has('new') ? await verificationQueue() + await expiringList() : ''}`) +
        (error ? '<p class="admin-notice">The catalogue could not connect to the database.</p>' : legacy && !listing ? '<p class="admin-notice">Adding profiles requires the directory listing migration.</p>' : '') +
        `<form class="admin-search workspace-filter admin-filter-compact" action="/admin/">
          <input type="hidden" name="view" value="directory"><input type="hidden" name="group" value="${group}"><input type="hidden" name="layout" value="${adminLayout}">
          <label>Search records<input type="search" name="q" value="${esc(search)}" maxlength="120"></label>
          <label>Visibility<select name="visibility">${[['','All records'],['visible','Visible'],['hidden','Hidden'],...(listing?[]:[['featured','Featured']])].map(([value,label])=>`<option value="${value}"${value===visibility?' selected':''}>${label}</option>`).join('')}</select></label>
          <button class="btn">Filter</button><a href="${groupUrl}&layout=${adminLayout}">Clear</a></form>` + layoutSwitch() +
        section(listing ? groups[group] : channelLabel + ' profiles',`<p class="admin-result-count">${matching.length} of ${records.length} profiles</p>` +
          adminRecords([listing?'Listing':'Provider','Location',listing?'Price':'Services','Status','Actions'],recordRows,'No records match these filters.'));
    } else if (view === 'audit') {
      const [log,requests,switches] = await Promise.all([api.rpc('admin_audit_log',{p_limit:100,p_offset:0}),api.rpc('admin_deletion_requests'),api.rpc('admin_impersonation_log',{p_limit:100})]);
      const missing = '<p class="admin-notice">This screen needs the latest database update (migration 013).</p>';
      const actionLabels = {user_suspended:'User suspended',user_reactivated:'User reactivated',super_admin_granted:'Super admin granted',super_admin_removed:'Super admin removed',
        deletion_requested:'Deletion requested',deletion_approved:'Deletion approved',deletion_declined:'Deletion declined',impersonation_started:'Admin switched into an account',impersonation_ended:'Admin returned to admin'};
      content = section('Account deletion requests',requests.error ? missing : adminTable(['Requested','Account','Reason','Status','Action'],requests.data.map(item=>[
        esc(date(item.requested_at)),esc(item.display_name ? item.display_name+' · '+item.email : item.email),esc(item.reason || '—'),esc(titleCase(item.status)),
        item.status==='open' ? `<button type="button" class="text-btn" data-deletion="${item.id}" data-action="approved">Approve and suspend</button> <button type="button" class="text-btn" data-deletion="${item.id}" data-action="declined">Decline</button>` : esc(date(item.handled_at))
      ]),'No deletion requests.')) +
        section(`Admin switches · ${switches.error ? 0 : (switches.data||[]).filter(item=>item.action==='impersonation_started').length}`,switches.error ? '<p class="admin-notice">This list needs the latest database update (migration 043).</p>' : '<p class="admin-sub">Every time an admin signed in as a user to help with a problem.</p>' + adminTable(['When','Admin','What happened','Account','Reason'],(switches.data||[]).map(item=>[
          esc(date(item.created_at)),esc(item.admin_email || 'Unknown'),item.action==='impersonation_started' ? 'Switched into the account' : 'Returned to admin',
          /^[0-9a-f-]{36}$/i.test(item.target_id||'') ? `<a href="${adminHref('members','&user='+encodeURIComponent(item.target_id))}">${esc(item.target)}</a>` : esc(item.target || '—'),esc(item.reason || '—')
        ]),'No admin has switched into an account.')) +
        section('Audit log',log.error ? missing : adminTable(['When','Source','Action','By','Target','Note'],log.data.map(item=>[
          esc(date(item.created_at)),esc(titleCase(item.source)),esc(actionLabels[item.action] || titleCase(String(item.action).replaceAll('_',' '))),esc(item.actor || 'System'),esc(item.target || '—'),esc(auditNote(item.note))
        ]),'No activity recorded yet.'));
    } else if (view === 'team') {
      const email = esc((query.get('email') || '').slice(0,254));
      const {data:teamMembers} = await api.rpc('market_admin_members',{p_query:'',p_page:0});
      const team = (teamMembers || []).filter(member=>member.role !== 'Member');
      content = section(`Team members · ${team.length}`,teamMembers ? '<p class="admin-sub">Among the 25 most recently created accounts. Use Users to search others.</p>' + adminTable(['Member','Role','Email','Joined'],team.map(member=>[
        `<span class="admin-record-name"><span class="admin-avatar" aria-hidden="true">${esc(String(member.display_name || member.email || '?').slice(0,1).toUpperCase())}</span><span><strong>${esc(member.display_name || member.email)}</strong></span></span>`,
        `<span class="admin-pill" data-role="${esc(String(member.role).toLowerCase().replaceAll(' ','-'))}">${esc(member.role)}</span>`,esc(member.email || ''),esc(date(member.created_at))]),'No team members yet.') : reportUnavailable) +
      section('Roles and permissions',adminTable(['Role','Access'],[
        ['Super admin','Marketplace administration, reports, demo data and reviewer access'],
        ['Listing reviewer','Review and manage listing submissions'],
        ['Member','Manage their own profile, listings and enquiries']
      ],'')) + section('Super admins',`<p>Super admins have full access. The last super admin cannot be removed. Every change is recorded in the audit log.</p>
        <form id="market-superadmin"><label>Verified account email<input type="email" name="email" autocomplete="off" required></label>
        <div class="market-actions"><button class="btn" value="grant">Make super admin</button><button class="outline" value="revoke">Remove super admin</button></div></form>`) +
      section('Listing reviewer access',`<form id="market-reviewer"><label>Verified team member email<input type="email" name="email" autocomplete="off" value="${email}" required></label><div class="market-actions"><button class="btn" value="grant">Grant Listing Reviewer</button><button class="outline" value="revoke">Revoke Listing Reviewer</button></div></form>`);
    } else {
      content = section('Website catalogue',`<p>Show puts the container listings and directory profiles that Container Junction manages on the website. Hide withdraws them from the website and keeps them available to show again.</p>
        <div class="market-actions"><button class="btn" type="button" data-demo-visibility="show">Show on Website</button><button class="outline" type="button" data-demo-visibility="hide">Hide from Website</button></div>`) +
        section('Website pages',adminTable(['Page','Preview'],[['Homepage','/'],['Container catalogue','/sea-containers/'],['Contact','/contact/'],['Terms and conditions','/terms/'],['Privacy policy','/privacy/']].map(([label,url])=>[label,`<a href="${url}">Open page ↗</a>`]),'') + '<p class="admin-notice">Page content is deployed from the site source.</p>');
      content += await flagsPanel() + await aiConnectionPanel();
    }

    const sections = Object.fromEntries(adminViews().map(key=>[key,adminSections[key]]));
    const directoryGroup = directoryChannels.find(([, ,key])=>key===query.get('group'));
    const action = editId || query.has('new') ? '' : view === 'overview' ? '<a class="outline" href="/admin/?view=listings">Manage Listings</a>'
      : view === 'listings' && superadmin ? '<a class="btn" href="/submit-listing/">Add Listing</a>'
      : view === 'directory' || (view === 'demo' && directoryGroup)
        ? `<a class="btn" href="${view==='directory'?adminHref('directory','&new=1'):adminHref('demo','&group='+directoryGroup[2]+'&new=1')}">Add Directory Listing</a>` : '';
    return workspaceShell({area:'Marketplace admin',roleLabel:currentRole,base:'/admin/',view,sections,href:adminHref,content,action,
      heading:editId ? (directoryGroup ? 'Edit ' + directoryGroup[0] + ' Profile' : 'Edit Listing') : query.has('new') ? 'Add Directory Listing' : view==='demo' && directoryGroup ? 'Directory' : sections[view]});
  }

  function activityTable(events) {
    return adminTable(['Listing','Action','Date'],events.map(event=>[
      esc(event.title),esc(titleCase(event.action)),esc(date(event.created_at))
    ]),'No listing activity yet.');
  }

  async function renderPhoto(node, path) {
    if (!path) return;
    const result = await api.storage.from('listing-photos').createSignedUrl(path,300);
    if (result.data?.signedUrl) {
      node.src = result.data.signedUrl;
      node.hidden = false;
    }
  }

  async function marketPage() {
    let request = api.from('market_listings').select('id,title,mode,size,price,currency,country,city,state,demo,photo_path')
      .eq('status','published').order('created_at',{ascending:false}).limit(100);
    const mode = modes.includes(query.get('mode')) ? query.get('mode') : '';
    const sizes = ['10 ft','20 ft','40 ft'], conditions = ['New','Used'], states = ['WA','NSW','VIC','QLD','SA','TAS','NT','ACT'];
    const size = sizes.includes(query.get('size')) ? query.get('size') : '';
    const condition = conditions.includes(query.get('condition')) ? query.get('condition') : '';
    const state = states.includes(query.get('state')) ? query.get('state') : '';
    const q = (query.get('q') || '').replace(/[^\p{L}\p{N} \-]/gu,' ').replace(/\s+/g,' ').trim().slice(0,60);
    const port = (query.get('port') || '').replace(/[^\p{L}\p{N} \-()]/gu,' ').replace(/\s+/g,' ').trim().slice(0,60);
    if (mode) request = request.eq('mode',mode);
    if (size) request = request.eq('size',size);
    if (condition) request = request.eq('condition',condition);
    if (state) request = request.eq('state',state);
    if (port) request = request.ilike('specs->>port',`%${port.replace(/[()]/g,'')}%`);
    if (q) request = request.or(`title.ilike.*${q}*,city.ilike.*${q}*`);
    const records = await unwrap(request);
    const filtered = Boolean(size || condition || state || q || port);
    const option = (value,current) => `<option value="${esc(value)}"${value===current?' selected':''}>${esc(value)}</option>`;
    const tabLink = (label,value) => { const params = new URLSearchParams(); if (value) params.set('mode',value); for (const [k,v] of Object.entries({q,size,condition,state,port})) if (v) params.set(k,v); const text = params.toString(); return `<a class="outline" href="/market/${text ? '?'+text : ''}"${value===mode ? ' aria-current="page"' : ''}>${label}</a>`; };
    return `<div class="market-actions">${tabLink('All Listings','')}${modes.map(value=>tabLink(value,value)).join('')}${user ? '<a class="btn" href="/account/">My Account</a>' : '<a class="btn" href="/account/">Join or Sign In</a>'}</div>
      <form class="market-filters" method="get" action="/market/" role="search" aria-label="Filter listings">
        ${mode ? `<input type="hidden" name="mode" value="${esc(mode)}">` : ''}
        <label>Search<input type="search" name="q" value="${esc(q)}" maxlength="60" placeholder="Title or town"></label>
        <label>Size<select name="size"><option value="">Any size</option>${sizes.map(v=>option(v,size)).join('')}</select></label>
        <label>Condition<select name="condition"><option value="">Any condition</option>${conditions.map(v=>option(v,condition)).join('')}</select></label>
        <label>State<select name="state"><option value="">Any state</option>${states.map(v=>option(v,state)).join('')}</select></label>
        <label>Port<input type="search" name="port" value="${esc(port)}" maxlength="60" list="port-list" autocomplete="off" placeholder="e.g. Fremantle">${portList()}</label>
        <button class="btn" type="submit">Search</button>${filtered ? `<a class="outline" href="${mode ? '/market/?mode='+encodeURIComponent(mode) : '/market/'}">Clear filters</a>` : ''}
      </form>
      <p class="market-result-count" role="status">${records.length} ${records.length===1 ? 'listing' : 'listings'}${filtered ? ' match your search' : ''}${records.length===100 ? ' (showing the newest 100)' : ''}</p>
      <div class="market-list">${records.map(record=>`<article class="market-panel"><img class="market-photo" data-path="${esc(record.photo_path)}" alt="Photo for ${esc(record.title)}">
      <h2>${esc(record.title)}</h2><p>${esc(record.mode)} · ${esc(record.city)}, ${esc(record.state)}${record.demo ? ' · Demo' : ''}</p>
      <p><strong>${shownPrice(record.price,record)}</strong>${record.mode==='Hire' ? ' per week' : record.mode==='Auction' ? ' opening bid' : ''}${listedAt(record.price,record) ? `<br><small>${esc(listedAt(record.price,record))}</small>` : ''}</p>
      <a class="outline" href="${listingUrl(record.id)}">View Listing</a></article>`).join('') || `<p>${filtered ? 'No listings match those filters. Try a different size or state, or clear the filters.' : 'No published listings in this category yet.'}</p>`}</div>`;
  }

  function publicListingGallery(row) {
    const photos=listingPhotos(row);
    if (!photos.length) return '';
    return `<figure class="public-listing-gallery">
      <img class="market-photo" data-path="${esc(photos[0].path)}" alt="${esc(photos[0].label || row.title)}">
      <figcaption aria-live="polite">${esc(photos[0].label)}</figcaption>
      ${photos.length>1?`<div class="public-listing-thumbs" aria-label="Listing photos">${photos.map((photo,index)=>
        `<button class="outline" type="button" data-public-photo="${esc(photo.path)}" data-caption="${esc(photo.label)}" aria-pressed="${index===0}">
          <img data-path="${esc(photo.path)}" alt="${esc(photo.label || 'Photo '+(index+1))}" hidden></button>`).join('')}</div>`:''}
      </figure>`;
  }

  function publicSpecs(row) {
    const specs = row.specs || {};
    const facts = [['Size',row.size],['Type',row.kind],['Condition',row.condition],...Object.keys(specLabels).filter(key=>specs[key] && !(key==='stock' && specs.stock==='In stock') && !(key==='arrival' && stockInfo(specs)?.arrived)).map(key=>[specLabels[key],key==='increment'?'$'+specs[key]+' AUD':key==='arrival'?dayText(specs[key]):specs[key]]),
      ...(row.mode==='Hire' && row.hire_term ? [['Minimum hire',row.hire_term]] : []),['Location',row.city+', '+row.state]];
    const chips = (title,list) => list?.length ? `<h3>${title}</h3><ul class="listing-chips">${list.map(item=>`<li>${esc(item)}</li>`).join('')}</ul>` : '';
    const incoming = stockInfo(specs);
    const banner = incoming && !incoming.arrived ? `<p class="market-note stock-note"><strong>${esc(incoming.label)}.</strong> This container has not arrived yet. Send an enquiry to reserve it; the seller will confirm timing and next steps.</p>` : '';
    return banner + `<dl class="listing-facts">${facts.filter(([,value])=>value).map(([label,value])=>`<div><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`).join('')}</dl>` +
      chips('Features',specs.features) + chips('Delivery, pickup and access',specs.handling) + chips(row.mode==='Hire'?'Hire terms':row.mode==='Auction'?'Auction terms':'Sale terms',specs.terms);
  }

  // Live auction bidding panel. The database enforces every rule; this only explains the state and sends the bid.
  function auctionPanel(row, st, history) {
    const currency = row.currency || 'AUD';
    const amount = value => new Intl.NumberFormat('en-AU',{style:'currency',currency,maximumFractionDigits:2}).format(Number(value));
    const mine = row.owner_id === user?.id;
    const reserve = !st.reserve_set ? 'No reserve' : st.reserve_met ? 'Reserve met' : 'Reserve not met';
    let status = '';
    if (st.state === 'closed') status = st.you_leading && st.reserve_met ? '<p class="market-confirm-card"><strong>You won this auction.</strong> Message the seller below to arrange payment and pickup. Container Junction does not take payment.</p>' : '<p class="market-note"><strong>This auction has closed.</strong></p>';
    else if (st.you_leading) status = '<p class="market-confirm-card"><strong>You are the highest bidder.</strong></p>';
    else if (st.you_bid) status = '<p class="market-note market-error"><strong>You have been outbid.</strong> Place a higher bid to get back in.</p>';
    let action = '';
    if (st.state === 'open' && !mine) {
      action = !user ? signIn() : `<form id="bid-form" class="market-fields">
        <label>Your bid (${esc(currency)})<input name="amount" type="number" inputmode="decimal" min="${esc(st.min_next)}" step="0.01" required placeholder="${esc(st.min_next)}"></label>
        <p class="market-note">Minimum next bid: ${esc(amount(st.min_next))} (increments of ${esc(amount(st.increment))}).</p>
        <label class="reminder-consent"><input type="checkbox" name="commit" required> I understand a winning bid is a commitment to buy. Container Junction does not take payment; I arrange payment and pickup with the seller.</label>
        <button class="btn">Place bid</button></form>`;
    } else if (st.state === 'upcoming') action = '<p class="market-note">Bidding opens at the start time above.</p>';
    else if (mine && st.state === 'open') action = '<p class="market-note">You cannot bid on your own listing.</p>';
    const rows = history.length ? `<table class="market-table"><thead><tr><th>Bidder</th><th>Bid</th><th>When</th></tr></thead><tbody>${history.map(b=>`<tr><td>${esc(b.bidder)}</td><td>${esc(amount(b.amount))}</td><td>${esc(new Intl.DateTimeFormat('en-AU',{dateStyle:'medium',timeStyle:'short'}).format(new Date(b.created_at)))}</td></tr>`).join('')}</tbody></table>` : '<p class="market-note">No bids yet.</p>';
    return `<div class="auction-live" id="auction-live"><h3>${st.bid_count ? 'Current bid' : 'Opening bid'}: ${esc(amount(st.current))}</h3>
      <p><span class="tag auction">${esc(reserve)}</span> · ${st.bid_count} bid${st.bid_count === 1 ? '' : 's'}</p>${status}${action}
      <h4>Bid history</h4>${rows}</div>`;
  }

  async function listingPage() {
    if (!listingId) return section('Listing unavailable','<a href="/market/">Browse Marketplace</a>');
    const row = await unwrap(api.from('market_listings').select('*').eq('id',listingId).maybeSingle());
    if (!row) return section('Listing unavailable','<a href="/market/">Browse Marketplace</a>');
    const seller = (await unwrap(api.rpc('public_seller',{p_id:row.id})))?.[0];
    const enquire = row.status === 'published' && !row.demo && row.owner_id !== user?.id;
    const live = row.status === 'published' && !row.demo;
    let pub = null, saved = false;
    if (live) {
      if (row.owner_id !== user?.id) await api.rpc('record_listing_event',{p_id:row.id,p_kind:'view',p_visitor:visitorId()});
      const [stats,favourite] = await Promise.all([api.rpc('listing_public_stats',{p_ids:[row.id]}),user && row.owner_id !== user.id ? api.rpc('is_favourite',{p_id:row.id}) : null]);
      pub = stats.data?.[0] || null;
      saved = favourite?.data === true;
    }
    let bidState = null, bidHistory = [];
    if (live && row.mode === 'Auction') {
      const [stateResult, historyResult] = await Promise.all([api.rpc('auction_state',{p_id:row.id}), api.rpc('auction_bid_history',{p_id:row.id})]);
      bidState = stateResult.data || null;
      bidHistory = historyResult.data || [];
    }
    const social = pub ? `<p class="listing-social"><span>${pub.views} view${pub.views===1?'':'s'}</span> · <span data-watchers>${pub.watchers} watching</span></p>` : '';
    const saveButton = live && row.owner_id !== user?.id ? `<button type="button" class="outline favourite-btn" data-favourite="${esc(row.id)}" aria-pressed="${saved}">${saved ? '♥ Saved' : '♡ Save'}</button>` : '';
    let ownerPanel = '';
    if (user && live === true || user && row.status === 'archived') {
      if (row.owner_id === user.id || isStaff()) { await loadListingStats([row.id]); ownerPanel = performancePanel(row,false); }
    }
    return `<div class="market-actions"><a class="outline" href="/sea-containers/">Browse Marketplace</a></div>` + ownerPanel +
      section(esc(row.title),`<p>${esc(row.mode)} · ${esc(row.condition)} · ${esc(row.city)}, ${esc(row.state)}${row.demo ? ' · Demo' : ''}</p>${social}${saveButton}
      ${publicListingGallery(row)}
      <p><strong>${shownPrice(row.price,row)}</strong> ${row.mode === 'Hire' ? 'per week · ' + esc(row.hire_term) : row.mode === 'Auction' ? 'opening bid' : ''}${listedAt(row.price,row) ? `<br><small>${esc(listedAt(row.price,row))}. Converted prices are approximate; you pay in ${esc(row.currency || 'AUD')}.</small>` : ''}</p>
      ${row.mode === 'Auction' ? `<p>Opens ${esc(zonedDate(row.starts_at,row.state,row.country,row.time_zone))} · Closes ${esc(zonedDate(row.closes_at,row.state,row.country,row.time_zone))}. These are the seller’s planned dates.</p>${bidState?.enabled ? auctionPanel(row,bidState,bidHistory) : '<p class="market-note"><strong>How this auction works.</strong> Bidding is not open on Container Junction yet. Register your interest below. The seller replies in your account and decides who they sell to.</p>'}` : ''}
      ${publicSpecs(row)}<p class="market-note">${esc(row.description)}</p>
      <h3>Inspection and Pickup</h3><p class="market-note">${esc(row.pickup)}</p>`) +
      (seller ? section('Seller Details',`<p><strong>${esc(seller.display_name)}</strong> · ${esc(seller.seller_type)}</p>${seller.mobile ? `<a href="tel:${esc(seller.mobile)}">Call ${esc(seller.mobile)}</a>` : ''}`) : '') +
      (enquire ? section(row.mode === 'Auction' ? (bidState?.enabled ? 'Ask the seller a question' : 'Register your interest') : 'Contact Seller',user ? '<form id="market-enquiry"><label>Your message<textarea name="body" minlength="5" maxlength="3000" required rows="4"></textarea></label><button class="btn">Send Enquiry</button></form>' : signIn()) : '');
  }

  // Printable listing performance report for owners, agents and admins ("Save as PDF" uses the browser's print dialog).
  async function reportPage() {
    if (!listingId) return section('Report unavailable','<p>Open a report from a listing in your account or the admin area.</p>');
    const result = await api.rpc('listing_report',{p_id:listingId});
    if (result.error) return section('Report unavailable','<p>This report is only available to the listing owner and our team.</p>');
    const report = result.data, item = report.listing;
    const when = value => value ? new Intl.DateTimeFormat('en-AU',{dateStyle:'long'}).format(new Date(value)) : '—';
    const days = report.daily || [];
    const peak = Math.max(1,...days.map(day=>day.views));
    const finished = report.ended_at ? when(report.ended_at) : item.status === 'published' ? 'Still live' : item.status === 'archived' ? 'Date not recorded' : '—';
    const bars = days.length ? `<div class="report-chart" role="img" aria-label="Views per day">${days.map(day=>`<span class="report-bar" style="height:${Math.max(4,Math.round(day.views/peak*100))}%" title="${esc(dayText(day.day))}: ${day.views} views"></span>`).join('')}</div>
      <p class="report-axis"><span>${esc(dayText(days[0].day))}</span><span>${esc(dayText(days[days.length-1].day))}</span></p>` : '<p class="market-note">No daily views recorded yet.</p>';
    let bidCount = report.bids;
    if (item.mode === 'Auction' && bidCount == null) { const st = (await api.rpc('auction_state',{p_id:item.id})).data; if (st?.enabled) bidCount = st.bid_count; }
    const bidsTile = item.mode === 'Auction' ? `<div><dt>Bids</dt><dd>${bidCount ?? 'n/a'}</dd><small>${bidCount == null ? 'Online bidding is not enabled yet' : ''}</small></div>` : '';
    const incoming = stockInfo({stock:item.stock,arrival:item.arrival});
    return `<article class="listing-report">
      <div class="market-actions no-print"><button type="button" class="btn" data-print-report>Download PDF</button><button type="button" class="outline" data-copy-report-link>Copy link</button><a class="outline" href="${page === 'report' && isStaff() ? '/admin/?view=listings' : '/account/?view=listings'}">Back to listings</a></div>
      <p class="no-print market-note">“Download PDF” opens your browser's print window. Choose “Save as PDF” as the destination, then email the file to your client.</p>
      <header class="report-head"><div><p class="report-kicker">Container Junction · Listing performance report</p><h1>${esc(item.title)}</h1>
        <p>${esc(item.mode)} · ${esc(item.size || '')} · ${esc(item.condition || '')} · ${esc(item.city)}, ${esc(item.state)}</p>
        <p><strong>${esc(new Intl.NumberFormat('en-AU',{style:'currency',currency:item.currency || 'AUD',maximumFractionDigits:0}).format(item.price))} ${esc(item.currency || 'AUD')}</strong>${item.mode==='Hire' ? ' per week' : item.mode==='Auction' ? ' opening bid' : ''}${incoming?.label ? ` · ${esc(incoming.label)}` : ''}</p></div>
        ${item.photo_path ? `<img class="report-photo" data-path="${esc(item.photo_path)}" alt="" hidden>` : ''}</header>
      <dl class="stat-tiles report-tiles"><div><dt>Views</dt><dd>${report.views}</dd><small>${report.views_7d} in the last 7 days</small></div>
        <div><dt>Clicks</dt><dd>${report.clicks}</dd><small>from the listings pages</small></div>
        <div><dt>Saved</dt><dd>${report.saves}</dd><small>people watching</small></div>
        <div><dt>Enquiries</dt><dd>${report.enquiries}</dd></div>${bidsTile}</dl>
      <h2>Timeline</h2>
      <dl class="report-timeline"><div><dt>Listed</dt><dd>${esc(when(report.started_at))}</dd></div><div><dt>Finished</dt><dd>${esc(finished)}</dd></div>
        <div><dt>Days live</dt><dd>${report.days_live ?? '—'}</dd></div><div><dt>Status</dt><dd>${esc(titleCase(item.status))}</dd></div>
        ${item.mode === 'Auction' ? `<div><dt>Auction opened</dt><dd>${esc(when(item.starts_at))}</dd></div><div><dt>Auction closes</dt><dd>${esc(when(item.closes_at))}</dd></div>` : ''}</dl>
      <h2>Views per day</h2>${bars}
      <p class="report-foot">Prepared ${esc(when(report.generated_at))}${report.seller ? ` for ${esc(report.seller)}` : ''}. Views count each visitor once per day and exclude the seller. Clicks are taps from the listing pages. The number of people who saved the listing is shown; their identities are never shared.</p>
    </article>`;
  }

  // Confirmation after a request: what was sent, to whom, the reference, and where replies appear.
  function showRequestSent(form,id,recipient,prefix,shared = false) {
    const ref = 'CJ-' + prefix + '-' + String(id || '').replace(/-/g,'').slice(0,6).toUpperCase();
    const panel = document.createElement('div');
    panel.className = 'market-confirm-card';
    panel.setAttribute('role','status');
    panel.tabIndex = -1;
    panel.innerHTML = `<h3>Request sent</h3>
      <p>Your reference is <strong>${esc(ref)}</strong>. We sent it to ${esc(recipient)}.</p>
      <ol class="market-confirm-steps"><li>${prefix === 'Q' ? 'The provider reads your request and replies, or asks a question, in your account.' : 'We read your message and reply in your account.'}</li><li>Replies appear under Enquiries. You can also reply there.</li></ol>
      <p class="market-auth-hint">${shared ? 'You chose to share your phone and email with the provider who receives this request.' : 'Your phone and email stay private unless you choose to share them.'}</p>
      <div class="market-actions"><a class="btn" href="/account/?view=enquiries">Go to Enquiries</a><a class="outline" href="${esc(location.pathname)}">Send another request</a></div>`;
    form.replaceWith(panel);
    panel.focus();
  }

  async function requestPage() {
    const channel = channels.includes(query.get('channel')) ? query.get('channel') : channels[0];
    const group = quoteGroups[channel];
    let provider = null;
    if (group && query.get('provider')) {
      const {data} = await catalogueRecords();
      if (data) window.marketDemo.apply(data);
      provider = window.marketDemo.all(group).find(record=>record.id===query.get('provider') && record.live && !record.hidden) || null;
    }
    const quoteField = field => {
      const optional = field.required ? '' : ' <small>Optional</small>';
      const wide = field.wide ? ' class="market-field-wide"' : '';
      if (field.select) return `<label${wide}>${field.label}${optional}<select name="${field.key}"${field.required ? ' required' : ''}><option value="">${field.required ? 'Select' : 'Select if known'}</option>${options(field.select)}</select></label>`;
      return `<label${wide}>${field.label}${optional}<input name="${field.key}" type="${field.type || 'text'}" maxlength="300"${field.list ? ` list="${field.list}"` : ''}${field.placeholder ? ` placeholder="${esc(field.placeholder)}"` : ''}${field.required ? ' required' : ''}></label>`;
    };
    const quoteFields = group ? `<div class="market-form-grid">${quoteSchemas[group].map(quoteField).join('')}</div>${placeList()}` : '';
    const intro = provider ? `<p>Request a quote from <strong>${esc(provider.name)}</strong>.</p>`
      : group ? '<p>You have not chosen a provider. Our team will review your request and pass it to a suitable provider.</p>' : '';
    return (user ? signedInPanel() : '') + section(group ? 'Request a Quote' : 'Contact Container Junction',`<form id="market-request">
      <label>Service<select name="channel">${options([channel,...channels.filter(item=>item!==channel)])}</select></label>
      ${provider ? `<input type="hidden" name="provider" value="${esc(provider.id)}" data-name="${esc(provider.name)}">` : ''}
      ${intro}${quoteFields}
      <label>Listing or lot reference <small>Optional</small><input name="reference" maxlength="120" value="${esc(query.get('lot') || '')}"></label>
      <label>${group ? 'Anything else the provider should know' : 'Tell us what you need'}<textarea name="body" minlength="5" maxlength="2800" rows="5" required></textarea></label>
      ${group ? `<label><input type="checkbox" name="share"> Share my phone number and email with ${provider ? esc(provider.name) : 'the provider who receives this request'}</label>
      <p class="market-note">Leave this unticked to keep your contact details private. Replies stay in your Container Junction account.</p>` : ''}
      <p>${user ? 'Your request is saved in your Container Junction account. Follow replies under Enquiries.' : 'Next you sign in or create a free account, then we bring you back here with these details kept.'}</p>
      <button class="btn">${user ? 'Send Request' : 'Continue to send'}</button></form>`);
  }

  async function start() {
    user = (await api.auth.getSession()).data.session?.user;
    role = user ? await unwrap(api.rpc('market_role')) : null;
    if (page === 'account' && isStaff() && !resetRequested) {
      location.replace('/admin/');
      return;
    }
    profile = user ? await unwrap(api.from('profiles').select('*').eq('id',user.id).maybeSingle()) : null;
    const impersonating = impersonationState();
    if (impersonating) showImpersonationBanner(impersonating);
    if (user && !resetRequested && await finishGoogleReturn()) return;
    if (page === 'account' && !resetRequested && await onboardNewMember()) return;
    const choices = {account:accountPage,submit:submitPage,admin:adminPage,market:marketPage,listing:listingPage,request:requestPage,report:reportPage};
    root.innerHTML = user && resetRequested ? updatePasswordForm() : !user && page === 'account' && linkProblem() ? expiredLinkCard() : !user && ['account','submit','admin','request','report'].includes(page) && !(page === 'request' && !['signin','signup','forgot'].includes(mode)) ? signIn() : await choices[page]();
    if (window.matchMedia('(max-width: 900px)').matches) root.querySelector('.workspace-menu')?.removeAttribute('open');
    root.removeAttribute('aria-busy');
    mountCaptcha();
    try { const flash = sessionStorage.getItem('cj-flash'); if (flash) { sessionStorage.removeItem('cj-flash'); setStatus(flash); } } catch { /* storage unavailable */ }
    for (const node of root.querySelectorAll('[data-path]')) renderPhoto(node,node.dataset.path);
    for (const form of root.querySelectorAll('form')) if (form.elements.country?.tagName === 'SELECT') bindLocale(form);
    for(const form of root.querySelectorAll('.record-editor-form')) {
      form.addEventListener('invalid',event=>{
        for(let item=event.target.closest('details');item;item=item.parentElement.closest('details')) item.open=true;
      },true);
    }
    for(const gallery of root.querySelectorAll('.public-listing-gallery')) {
      gallery.addEventListener('click',event=>{
        const active=event.target.closest('[data-public-photo]');
        if(!active) return;
        const image=gallery.querySelector('.market-photo');
        const thumbnail=active.querySelector('img');
        if(thumbnail.hidden) return;
        image.src=thumbnail.src;
        image.alt=thumbnail.alt;
        gallery.querySelector('figcaption').textContent=active.dataset.caption;
        gallery.querySelectorAll('button').forEach(button=>button.setAttribute('aria-pressed',String(button===active)));
      });
    }
    if (profile) {
      const form = root.querySelector('#market-profile');
      if (form) {
        form.elements.seller_type.value = profile.seller_type;
        form.elements.state.value = profile.state || '';
        if (profile.country && form.elements.country) form.elements.country.value = profile.country;
      }
    }
    if (page === 'request') {
      const draft = readDraft(), requestForm = root.querySelector('#market-request');
      if (draft && requestForm && draft.url === taskUrl()) {
        for (const [key,value] of Object.entries(draft.values)) {
          const field = requestForm.elements[key];
          if (!field || ['channel','provider'].includes(key)) continue;
          if (field.type === 'checkbox') field.checked = true; else field.value = value;
        }
        if (user) requestForm.insertAdjacentHTML('afterbegin','<p class="market-note" role="status">We kept the details you entered. Check them, then press Send Request.</p>');
      }
    }
    if (page === 'account' && user && readDraft()) root.insertAdjacentHTML('afterbegin',`<p class="market-note" role="status">You have an unsent request. <a href="${esc(readDraft().url)}">Finish it</a>.</p>`);
    if (user) syncContact();
    const submitLogin = async (form,human) => {
      const email = form.elements.email.value.trim();
      if (forgotPassword) {
        await unwrap(api.auth.resetPasswordForEmail(email,{redirectTo:recoveryUrl,...human}));
        setStatus('If your account exists, check your email for the password reset link.');
        return;
      }
      const password = form.elements.password.value;
      if (signup) {
        const first_name = form.elements.firstName.value.trim();
        const last_name = form.elements.lastName.value.trim();
        if (!first_name || !last_name) throw new Error('Enter your first and last name.');
        const account_type = form.elements.accountType.value;
        if (!accountTypes[account_type]) throw new Error('Choose what you want to do on Container Junction.');
        const result = await unwrap(api.auth.signUp({email,password,options:{
          emailRedirectTo:verificationUrl,
          data:{first_name,last_name,name:first_name + ' ' + last_name,account_type},
          ...human
        }}));
        if (!result.session) {
          root.innerHTML = confirmationCard(email);
          bindResend(email);
          return;
        }
      } else {
        const {error} = await api.auth.signInWithPassword({email,password,options:human});
        if (error && /not confirmed/i.test(error.message)) {
          root.innerHTML = confirmationCard(email);
          bindResend(email);
          setStatus('Your email address is not confirmed yet. Open the email we sent you, or resend it below.',true);
          return;
        }
        if (error) throw new Error(friendlyAuthError(error.message));
      }
      await finishSignIn();
    };
    bind('#market-login','submit',async form=>{
      const human = captchaOptions();
      try { await submitLogin(form,human); } finally { resetCaptcha(); }
    });
    bind('[data-google]','click',async ()=>{
      try {
        const chosen = root.querySelector('#market-login [name="accountType"]')?.value;
        if (accountTypes[chosen]) localStorage.setItem('cj-google-type',chosen);
        localStorage.setItem('cj-oauth-return',taskUrl());
      } catch { /* storage unavailable */ }
      const {error} = await api.auth.signInWithOAuth({provider:'google',options:{redirectTo:verificationUrl}});
      if (error) throw new Error(friendlyAuthError(error.message));
    });
    for (const key of Object.keys(accountTypes)) bind(`[data-choose-type="${key}"]`,'click',async ()=>{
      const {data,error} = await api.auth.updateUser({data:{account_type:key}});
      if (error) throw new Error(friendlyAuthError(error.message));
      user = data.user || user;
      if (!(await createMemberProfile(accountTypes[key]))) throw new Error('Could not set up your member area. Please try again.');
      location.assign(accountTypes[key].next);
    });
    bind('#market-account-type','submit',async form=>{
      const key = form.elements.accountType.value;
      const type = accountTypes[key];
      if (!type) throw new Error('Choose an account type.');
      const {data,error} = await api.auth.updateUser({data:{account_type:key}});
      if (error) throw new Error(friendlyAuthError(error.message));
      user = data.user || user;
      if (profile) { await unwrap(api.from('profiles').update({seller_type:type.seller_type}).eq('id',user.id)); profile.seller_type = type.seller_type; }
      else if (!(await createMemberProfile(type))) throw new Error('Could not set up your member area. Please try again.');
      form.parentElement.querySelector('[data-account-type-next]').innerHTML = `Next: <a href="${esc(type.next)}">${esc(type.cta)}</a>`;
      setStatus('Account type saved: '+type.label+'.');
    });
    for (const node of root.querySelectorAll('[data-impersonate]')) node.addEventListener('click',()=>startImpersonation(node.dataset.impersonate,node.dataset.name).catch(error=>setStatus(error.message || 'Could not switch to this user.',true)));
    bind('#market-resend-link','submit',async form=>{
      const email = form.elements.email.value.trim();
      const human = captchaOptions();
      const {error} = await api.auth.resend({type:'signup',email,options:{emailRedirectTo:verificationUrl,...human}});
      resetCaptcha();
      if (error) throw new Error(friendlyAuthError(error.message));
      root.innerHTML = confirmationCard(email);
      bindResend(email);
    });
    bind('#market-reset','submit',async form=>{
      await unwrap(api.auth.updateUser({password:form.elements.password.value}));
      await finishSignIn();
    });
    bind('[data-sign-out]','click',async ()=>{await unwrap(api.auth.signOut());location.reload();});
    bind('#market-profile','submit',async form=>{
      const values = formData(form);
      const mobile = values.mobile.trim().replace(/[\s()-]/g,'').replace(/^04/,'+614');
      if (mobile && !/^\+[1-9][0-9]{7,14}$/.test(mobile)) throw new Error('Enter a mobile in international format, such as +61412345678.');
      if (values.show_mobile && !mobile) throw new Error('Enter a mobile number before displaying it on your listings.');
      await unwrap(api.from('profiles').upsert({
        id:user.id,display_name:values.display_name.trim(),seller_type:values.seller_type,
        mobile:mobile || null,show_mobile:Boolean(values.show_mobile),city:values.city.trim() || null,state:values.state.trim() || null,country:values.country || 'AU',postcode:values.postcode.trim() || null
      }));
      profile = await unwrap(api.from('profiles').select('*').eq('id',user.id).single());
      if (page === 'submit') location.reload();
      setStatus('Seller profile saved.');
      await crmSync;
      syncContact();
    });
    bind('#bid-form','submit',async form=>{
      const bid = Number(form.elements.amount.value);
      await unwrap(api.rpc('place_bid',{p_listing:listingId,p_amount:bid}));
      setStatus('Your bid was placed. You are the highest bidder.');
      setTimeout(() => location.reload(), 900);
    });
    bind('#market-enquiry','submit',async form=>{
      await unwrap(api.rpc('send_market_enquiry',{p_listing:listingId,p_channel:'Seller',p_body:form.elements.body.value}));
      form.reset();
      setStatus('Your enquiry is in the seller’s Container Junction inbox.');
    });
    bind('#market-request','submit',async form=>{
      if (!user) { saveDraft(form); location.assign(accountUrl('signin')); return; }
      const details = formData(form);
      const group = quoteGroups[details.channel];
      const reference = details.reference.trim();
      if (!group) {
        const body = (reference ? 'Reference: ' + reference + '\n\n' : '') + details.body.trim();
        const sent = await unwrap(api.rpc('send_market_enquiry',{p_listing:null,p_channel:details.channel,p_body:body}));
        clearDraft();
        showRequestSent(form,sent,'the Container Junction team','M');
        return;
      }
      const extra = {};
      for (const field of quoteSchemas[group]) if (details[field.key]?.trim()) extra[field.key] = details[field.key].trim();
      if (reference) extra.notes = 'Reference: ' + reference;
      const sentId = await unwrap(api.rpc('send_directory_quote',{
        p_group:group,p_provider_id:details.provider || null,p_body:details.body.trim(),
        p_details:Object.keys(extra).length ? extra : null,p_share_contact:form.elements.share?.checked === true
      }));
      const chosen = form.elements.provider?.dataset.name;
      clearDraft();
      showRequestSent(form,sentId,chosen || 'the Container Junction team, who will pass it to a suitable provider','Q',form.elements.share?.checked === true);
    });
    root.querySelector('#market-request [name="channel"]')?.addEventListener('change',event=>{
      location.assign('/market/request/?channel=' + encodeURIComponent(event.target.value));
    });
    for (const node of root.querySelectorAll('[data-reply]')) bind(`[data-reply="${node.dataset.reply}"]`,'submit',async form=>{
      const id = form.dataset.reply;
      await unwrap(api.rpc('reply_to_market_enquiry',{p_id:id,p_body:form.elements.body.value}));
      await start();
      const thread = root.querySelector(`[data-reply="${id}"]`);
      if (thread) thread.closest('details').open = true;
      setStatus('Reply sent in the marketplace inbox.');
    });
    for (const node of root.querySelectorAll('[data-review]')) bind(`[data-review="${node.dataset.review}"]`,'submit',async (form,event)=>{
      await unwrap(api.rpc('review_listing',{p_id:form.dataset.review,p_action:event.submitter?.value,p_note:form.elements.note.value.trim()}));
      await start();
      setStatus('Listing review saved.');
    });
    for (const node of root.querySelectorAll('[data-archive]')) bind(`[data-archive="${node.dataset.archive}"]`,'click',async button=>{
      if (!confirm('Archive this listing? It will no longer be public.')) return;
      await unwrap(api.rpc('review_listing',{p_id:button.dataset.archive,p_action:'archived'}));
      await start();
      setStatus('Listing archived.');
    });
    for (const node of root.querySelectorAll('[data-listing-admin]')) bind(`[data-listing-admin="${node.dataset.listingAdmin}"]`,'submit',async form=>{
      const id = form.dataset.listingAdmin;
      const {status,owner,note} = form.elements;
      const statusChanged = status.value!==form.dataset.status;
      const ownerChanged = owner.value!==form.dataset.owner;
      if (!statusChanged && !ownerChanged) throw new Error('Choose a different seller or status first.');
      const needsMigration = error => { throw /Could not find the function/i.test(error?.message || '') ? new Error('This change needs migration 016 applied to the database first.') : error; };
      if (ownerChanged) await unwrap(api.rpc('admin_set_listing_owner',{p_id:id,p_owner:owner.value})).catch(needsMigration);
      if (statusChanged) {
        const from = form.dataset.status;
        const review = from==='pending' && ['published','changes_requested'].includes(status.value) || from==='published' && status.value==='archived';
        await unwrap(api.rpc(review?'review_listing':'admin_set_listing_status',review
          ? {p_id:id,p_action:status.value,p_note:note.value.trim()} : {p_id:id,p_status:status.value,p_note:note.value.trim()})).catch(needsMigration);
      }
      await start();
      setStatus('Listing updated.');
    });
    bindAdminReviews();
    bindMemberReviews();
    loadVerificationPanels();
    for (const action of ['show','hide']) bind(`[data-demo-visibility="${action}"]`,'click',async ()=>{
      if (action==='hide' && !confirm('Hide the managed listings and directory profiles from the website? You can restore them using Install Demo Data.')) return;
      await unwrap(api.rpc('set_marketplace_demo_enabled',{p_enabled:action==='show'}));
      await start();
      setStatus(action==='hide'?'Demo listings and profiles removed from the website.':'Demo listings and profiles installed.');
    });
    for (const group of root.querySelectorAll('[data-reasons]')) {
      group.addEventListener('change',()=>{
        const note = group.closest('form').elements.note;
        const reasons = [...group.querySelectorAll('input')].map(box=>box.value);
        const typed = note.value.split('\n').filter(line=>line.trim() && !reasons.includes(line.trim()));
        note.value = [...group.querySelectorAll('input:checked')].map(box=>box.value).concat(typed).join('\n').slice(0,2000);
      });
    }
    for (const picker of root.querySelectorAll('[data-directory-choice]')) {
      picker.addEventListener('change',()=>{
        picker.querySelector('[data-choice-count]').textContent=picker.querySelectorAll('input:checked').length+' selected';
      });
    }
    for (const form of root.querySelectorAll('[data-catalogue-content]')) {
      const gallery = form.querySelector('[data-directory-gallery]');
      const saveGallery = gallery && bindPhotoEditor(gallery);
      bind(`[data-catalogue-content="${form.dataset.catalogueContent}"]`,'submit',async (element,event)=>{
        const content = Object.fromEntries([...element.querySelectorAll('[data-content-field]')]
          .filter(field=>!field.hasAttribute('data-inherited') || field.value!==(field.tagName==='SELECT'?[...field.options].find(option=>option.defaultSelected)?.value:field.defaultValue))
          .map(field=>[field.name,field.value.trim()]).filter(([,value])=>value));
        for (const fieldset of element.querySelectorAll('[data-listing-choice]')) {
          const picked = [...fieldset.querySelectorAll('input:checked')].map(box=>box.value);
          if (picked.length) content[fieldset.dataset.listingChoice] = JSON.stringify(picked);
        }
        const captions = element.querySelector('[data-photo-labels]');
        if (captions) {
          const inputs = [...captions.querySelectorAll('[data-photo-label]')];
          if (captions.dataset.stored==='1' || inputs.some(input=>input.value!==input.defaultValue)) content.photoLabels = JSON.stringify(inputs.map(input=>input.value.trim()));
        }
        if(gallery) {
          const current = window.marketDemo.all(element.dataset.group).find(row=>row.id===element.dataset.catalogueContent);
          for(const picker of element.querySelectorAll('[data-directory-choice]')) {
            const boxes = [...picker.querySelectorAll('input')];
            const key=picker.dataset.directoryChoice;
            if(boxes.some(box=>box.checked!==box.defaultChecked)) content[key]=JSON.stringify(boxes.filter(box=>box.checked).map(box=>box.value));
            else if(Object.hasOwn(current.content || {},key)) content[key]=current.content[key];
          }
          const photos=await saveGallery();
          if(photos!==null) content.gallery=photos;
          else if(Object.hasOwn(current.content || {},'gallery')) content.gallery=current.content.gallery;
        }
        const payload = {p_group:element.dataset.group,p_id:element.dataset.catalogueContent,p_content:content};
        if (page==='admin') {
          const fields = element.elements;
          await unwrap(api.rpc('save_catalogue_page',{
            ...payload,p_label:fields.label.value.trim(),p_hidden:event.submitter?.value==='publish'?false:fields.hidden.checked,
            p_price:fields.price ? Number(fields.price.value) : null,p_featured:fields.featured?.checked ?? null
          }));
        } else {
          await unwrap(api.rpc('submit_directory_profile_changes',{...payload,p_name:element.elements.label.value.trim()}));
        }
        await start();
        setStatus(page==='account'?'Profile submitted for review.':'Listing changes saved.');
      });
    }
    for (const form of root.querySelectorAll('[data-directory-owner]')) bind(`[data-directory-owner="${form.dataset.directoryOwner}"]`,'submit',async element=>{
      await unwrap(api.rpc('assign_directory_profile',{p_group:element.dataset.group,p_id:element.dataset.directoryOwner,p_email:element.elements.email.value.trim()}));
      await start();
      setStatus('Linked account updated.');
    });
    const fullListingForm = root.querySelector('#market-edit-page');
    if (fullListingForm) {
      configureListingFields(fullListingForm);
      fullListingForm.querySelector('[data-suggest-title]')?.addEventListener('click',()=>suggestTitle(fullListingForm));
      fullListingForm.elements.mode.addEventListener('change',()=>configureListingFields(fullListingForm));
      const saveGallery=bindPhotoEditor(fullListingForm.querySelector('[data-directory-gallery]'));
      if (fullListingForm.dataset.create==='true') enhanceListingForm(fullListingForm);
      else fullListingForm.elements.state.addEventListener('change',()=>configureListingFields(fullListingForm));
      bind('#market-edit-page','submit',(form,event)=>saveListing(form,event,saveGallery,form.dataset.create==='true'));
    }
    for (const picks of root.querySelectorAll('[data-coverage-picks]')) {
      const form = picks.closest('form');
      picks.addEventListener('change',()=>{
        const coverage = form.elements.coverage;
        const chosen = [...picks.querySelectorAll('input:checked')].map(box=>box.value);
        const value = chosen.find(item=>item.endsWith('-wide')) || chosen.join(', ');
        if (!coverage.value || coverage.value===coverage.dataset.auto) { coverage.value = value; coverage.dataset.auto = value; coverage.dispatchEvent(new Event('input',{bubbles:true})); }
      });
    }
    const directoryForm = root.querySelector('#market-directory-create');
    if(directoryForm) {
      bindDirectoryAutosave(directoryForm);
      enhanceDirectoryForm(directoryForm);
      const saveGallery=bindPhotoEditor(directoryForm.querySelector('[data-directory-gallery]'));
      bind('#market-directory-create','submit',async (form,event)=>{
        const fields=form.elements;
        const group=form.dataset.group;
        const content=Object.fromEntries([...form.querySelectorAll('[data-content-field]')].map(field=>[field.name,field.value.trim()]).filter(([,value])=>value));
        for(const picker of form.querySelectorAll('[data-directory-choice]')) {
          content[picker.dataset.directoryChoice]=JSON.stringify([...picker.querySelectorAll('input:checked')].map(box=>box.value));
        }
        if(content.services==='[]') throw new Error('Select at least one service.');
        content.gallery=await saveGallery() || '[]';
        const id=await unwrap(api.rpc('create_directory_profile',{
          p_group:group,p_name:fields.label.value,p_town:fields.town.value,p_state:fields.state.value,p_content:content,
          p_featured:fields.featured?.checked ?? false,p_publish:event.submitter?.value==='publish'
        }));
        const verification = collectVerification(form);
        let verificationNote = '';
        if (Object.keys(verification).length) {
          try { await unwrap(api.rpc('submit_provider_verification',{p_group:group,p_id:id,p_details:verification})); }
          catch (error) { verificationNote = ' Your verification details could not be saved: '+(error.message||'please add them from the profile page.'); }
        }
        try { localStorage.removeItem('cj-directory-draft-'+user.id+'-'+group); } catch { /* storage unavailable */ }
        try { sessionStorage.setItem('cj-flash',page==='account' ? 'Profile sent for review. Our team usually reviews new profiles within 1 business day and it goes live once approved.'+verificationNote : event.submitter?.value==='publish' ? 'Profile published.' : 'Profile saved as hidden. Publish it when you are ready.'); } catch { /* storage unavailable */ }
        location.assign(recordEditHref(page==='account'?'/account/':'/admin/','directory',id,group));
      });
    }
    for (const node of root.querySelectorAll('[data-enquiry-status]')) {
      bind(`[data-enquiry-status="${node.dataset.enquiryStatus}"][data-status="${node.dataset.status}"]`,'click',async button=>{
        await unwrap(api.rpc('set_enquiry_status',{p_id:button.dataset.enquiryStatus,p_status:button.dataset.status}));
        await start();
        setStatus(button.dataset.status==='closed' ? 'Request closed.' : 'Marked as read.');
      });
    }
    for (const node of root.querySelectorAll('[data-open-inbox]')) {
      bind(`[data-open-inbox="${node.dataset.openInbox}"][data-id="${node.dataset.id}"]`,'click',async button=>{
        await showInboxItem(button.dataset.openInbox,button.dataset.id);
      });
    }
    for (const node of root.querySelectorAll('[data-retry-notification]')) {
      bind(`[data-retry-notification="${node.dataset.retryNotification}"]`,'click',async button=>{
        await unwrap(api.rpc('retry_notification',{p_id:Number(button.dataset.retryNotification)}));
        await start();
        setStatus('Notification queued to retry.');
      });
    }
    for (const node of root.querySelectorAll('[data-crm-retry]')) {
      bind(`[data-crm-retry="${node.dataset.crmRetry}"]`,'click',async button=>{
        await unwrap(api.rpc('admin_crm_retry',{p_key:button.dataset.crmRetry}));
        await start();
        setStatus('Queued to retry.');
      });
    }
    bind('[data-crm-retry-all]','click',async ()=>{
      const count = await unwrap(api.rpc('admin_crm_retry_failed'));
      await start();
      setStatus(count + ' failed sync' + (count===1?'':'s') + ' queued to retry.');
    });
    bind('[data-crm-backfill]','click',async ()=>{
      if (!confirm('Send every confirmed member to GoHighLevel? Only do this after the owner has approved the first live sync.')) return;
      const count = await unwrap(api.rpc('admin_crm_backfill'));
      await start();
      setStatus(count + ' member' + (count===1?'':'s') + ' queued to sync.');
    });
    for (const node of root.querySelectorAll('[data-flag]')) {
      bind(`[data-flag="${node.dataset.flag}"]`,'click',async button=>{
        const enable = button.dataset.enabled === 'true';
        if (!confirm((enable ? 'Turn on ' : 'Turn off ') + button.dataset.flag.replaceAll('_',' ') + '?')) return;
        await unwrap(api.rpc('set_feature_flag',{p_name:button.dataset.flag,p_enabled:enable}));
        await start();
        setStatus('Switch updated.');
      });
    }
    for (const node of root.querySelectorAll('[data-withdraw]')) bind(`[data-withdraw="${node.dataset.withdraw}"]`,'click',async button=>{
      if (!confirm('Withdraw this listing? It will no longer be public. You can relist it as a draft later.')) return;
      await unwrap(api.rpc('withdraw_listing',{p_id:button.dataset.withdraw}));
      await start();
      setStatus('Listing withdrawn.');
    });
    for (const node of root.querySelectorAll('[data-relist]')) bind(`[data-relist="${node.dataset.relist}"]`,'click',async button=>{
      await unwrap(api.rpc('relist_listing',{p_id:button.dataset.relist}));
      await start();
      setStatus('Listing moved back to drafts. Edit it and submit for review.');
    });
    bind('#market-password-change','submit',async form=>{
      if (form.elements.password.value !== form.elements.confirm.value) throw new Error('The two passwords do not match.');
      await unwrap(api.auth.updateUser({password:form.elements.password.value}));
      form.reset();
      setStatus('Password changed.');
    });
    bind('[data-sign-out-everywhere]','click',async ()=>{
      await unwrap(api.auth.signOut({scope:'global'}));
      location.reload();
    });
    bind('#ai-token-create','submit',async form=>{
      const created = await unwrap(api.rpc('create_ai_token',{p_name:form.elements.name.value}));
      const holder = root.querySelector('#ai-token-new');
      holder.innerHTML = `<div class="admin-notice"><p><strong>Copy your token now.</strong> For your security it will not be shown again.</p><p><code class="ai-token">${esc(created.token)}</code></p><button type="button" class="outline" data-copy-ai-token>Copy token</button></div>`;
      holder.querySelector('[data-copy-ai-token]').addEventListener('click',async ()=>{ try { await navigator.clipboard.writeText(created.token); setStatus('Token copied.'); } catch { setStatus('Select the token and copy it by hand.',true); } });
      form.reset();
    });
    for (const node of root.querySelectorAll('[data-revoke-ai]')) bind(`[data-revoke-ai="${node.dataset.revokeAi}"]`,'click',async button=>{
      if (!confirm('Revoke this connection? Any AI using it will stop working immediately.')) return;
      await unwrap(api.rpc('revoke_ai_token',{p_id:button.dataset.revokeAi}));
      location.reload();
    });
    for (const node of root.querySelectorAll('[data-unsave]')) bind(`[data-unsave="${node.dataset.unsave}"]`,'click',async button=>{
      await unwrap(api.rpc('toggle_favourite',{p_id:button.dataset.unsave}));
      location.reload();
    });
    bind('[data-print-report]','click',async ()=>{ window.print(); });
    bind('[data-portfolio-csv]','click',async ()=>{ downloadPortfolioCsv(); });
    bind('[data-copy-report-link]','click',async ()=>{ try { await navigator.clipboard.writeText(location.href); setStatus('Link copied. It only opens for the listing owner and our team after sign-in.'); } catch { setStatus('Copy the address from your browser.',true); } });
    bind('[data-favourite]','click',async button=>{
      if (!user) { location.assign('/account/'); return; }
      const saved = await unwrap(api.rpc('toggle_favourite',{p_id:button.dataset.favourite}));
      button.setAttribute('aria-pressed',String(saved));
      button.textContent = saved ? '♥ Saved' : '♡ Save';
      const stats = await api.rpc('listing_public_stats',{p_ids:[button.dataset.favourite]});
      const watchers = stats.data?.[0]?.watchers ?? 0;
      const holder = root.querySelector('[data-watchers]');
      if (holder) holder.textContent = `${watchers} watching`;
      setStatus(saved ? 'Saved to your watchlist.' : 'Removed from your watchlist.');
    });
    bind('#market-export','click',async ()=>{
      const data = await unwrap(api.rpc('export_my_data'));
      const link = document.createElement('a');
      const url = URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
      link.href = url; link.download = 'container-junction-my-data.json';
      document.body.append(link); link.click(); link.remove();
      setTimeout(()=>URL.revokeObjectURL(url),1000);
      setStatus('Your data file has been downloaded.');
    });
    bind('#market-delete-request','submit',async form=>{
      if (!confirm('Ask us to delete your account? Our team will review the request.')) return;
      await unwrap(api.rpc('request_account_deletion',{p_reason:form.elements.reason.value.trim()}));
      await start();
      setStatus('Deletion request sent.');
    });
    for (const node of root.querySelectorAll('[data-suspend]')) bind(`[data-suspend="${node.dataset.suspend}"]`,'click',async button=>{
      const suspend = button.dataset.suspended === 'true';
      const reason = suspend ? prompt('Reason for suspending this account (kept in the audit log):') : '';
      if (suspend && reason === null) return;
      await unwrap(api.rpc('set_user_suspended',{p_user:button.dataset.suspend,p_suspended:suspend,p_reason:reason||null}));
      await start();
      setStatus(suspend ? 'Account suspended.' : 'Account reactivated.');
    });
    for (const select of root.querySelectorAll('[data-sample-owner]')) select.addEventListener('change',async()=>{
      if (!select.value) { setStatus('Choose a seller account. Every listing needs an owner.',true); return; }
      try {
        await unwrap(api.rpc('admin_set_sample_listing_owner',{p_id:select.dataset.sampleOwner,p_owner:select.value}));
        const name = select.selectedOptions[0].textContent;
        const nameInput = select.form?.elements.sellerName;
        if (nameInput && nameInput.value !== name) { nameInput.value = name; nameInput.removeAttribute('data-inherited'); setStatus('Seller account saved. The seller name now matches; click Save All Changes to show it on the website.'); }
        else setStatus('Seller account saved.');
      } catch (error) { setStatus(error.message || 'Could not change the seller account.',true); }
    });
    for (const node of root.querySelectorAll('[data-duplicate-listing]')) bind(`[data-duplicate-listing="${node.dataset.duplicateListing}"]`,'click',async button=>{
      setStatus('Creating a draft copy…');
      const copy = await duplicateListing(button.dataset.duplicateListing);
      const photoNote = copy.total ? (copy.photos===copy.total ? ` ${copy.photos} photo${copy.photos===1?'':'s'} copied.` : ` ${copy.photos} of ${copy.total} photos copied; add the rest by hand.`) : '';
      try { sessionStorage.setItem('cj-flash',`Draft copy created.${photoNote} Change what is different, then ${page==='admin' && button.dataset.owner!==user.id ? 'save or publish it' : 'send it for review'}.`); } catch { /* storage unavailable */ }
      location.assign(page==='admin' && button.dataset.owner!==user.id ? recordEditHref('/admin/','listings',copy.id) : `/submit-listing/?id=${copy.id}`);
    });
    for (const node of root.querySelectorAll('[data-review-listing]')) bind(`[data-review-listing="${node.dataset.reviewListing}"]`,'click',async button=>{
      const approve = button.dataset.reviewListing === 'approve';
      if (!approve && !confirm('Discard the proposed changes? The owner keeps the approved listing.')) return;
      const note = root.querySelector('[data-listing-changes-note]')?.value.trim() || null;
      await unwrap(api.rpc('review_listing_changes',{p_id:button.dataset.id,p_approve:approve,p_note:note}));
      await start();
      setStatus(approve ? 'Changes approved and published.' : 'Changes discarded.');
    });
    for (const node of root.querySelectorAll('[data-review-profile]')) bind(`[data-review-profile="${node.dataset.reviewProfile}"]`,'click',async button=>{
      const approve = button.dataset.reviewProfile === 'approve';
      if (!approve && !confirm('Discard the proposed changes? The owner keeps the approved version.')) return;
      await unwrap(api.rpc('review_profile_changes',{p_group:button.dataset.group,p_id:button.dataset.id,p_approve:approve}));
      await start();
      setStatus(approve ? 'Changes approved and published.' : 'Changes discarded.');
    });
    for (const node of root.querySelectorAll('[data-delete-listing]')) bind(`[data-delete-listing="${node.dataset.deleteListing}"]`,'click',async button=>{
      if (!typedConfirm(`Delete the listing "${button.dataset.title}"? Enquiries about it are deleted too.`)) return;
      await removeFiles(await unwrap(api.rpc('admin_delete_listing',{p_id:button.dataset.deleteListing,p_reason:'Deleted from admin'})));
      if (button.dataset.after) { location.assign(button.dataset.after); return; }
      await start();
      setStatus('Listing deleted.');
    });
    for (const node of root.querySelectorAll('[data-delete-user]')) bind(`[data-delete-user="${node.dataset.deleteUser}"]`,'click',async button=>{
      const extra = button.dataset.listings ? ` and their ${button.dataset.listings} listing${button.dataset.listings==='1'?'':'s'}` : ' and all their listings';
      if (!typedConfirm(`Delete ${button.dataset.name}${extra}? Enquiries they sent are deleted too.`)) return;
      await removeFiles(await unwrap(api.rpc('admin_delete_user',{p_id:button.dataset.deleteUser,p_reason:'Deleted from admin'})));
      if (query.get('user')) { location.assign(adminHref('members')); return; }
      await start();
      setStatus('User and listings deleted.');
    });
    for (const node of root.querySelectorAll('[data-deletion]')) bind(`[data-deletion="${node.dataset.deletion}"][data-action="${node.dataset.action}"]`,'click',async button=>{
      if (!confirm(button.dataset.action==='approved' ? 'Approve and suspend this account? Erasing data stays a manual step.' : 'Decline this request?')) return;
      await unwrap(api.rpc('handle_deletion_request',{p_id:Number(button.dataset.deletion),p_action:button.dataset.action}));
      await start();
      setStatus('Request updated.');
    });
    bind('#market-superadmin','submit',async (form,event)=>{
      const grant = event.submitter?.value==='grant';
      if (!confirm(grant ? 'Give this account full super admin access?' : 'Remove super admin access from this account?')) return;
      await unwrap(api.rpc('set_super_admin',{p_email:form.elements.email.value,p_enable:grant}));
      form.reset();
      setStatus('Super admin access updated.');
    });
    bind('#market-reviewer','submit',async (form,event)=>{
      await unwrap(api.rpc('set_listing_reviewer',{p_email:form.elements.email.value,p_enabled:event.submitter?.value==='grant'}));
      form.reset();
      setStatus('Reviewer access updated.');
    });
  }

  start().catch(error => {
    root.removeAttribute('aria-busy');
    root.textContent = '';
    setStatus(error.message || 'The marketplace could not load.',true);
  });
})();
