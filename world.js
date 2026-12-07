/* Worldwide support: countries, currencies, time zones and the visitor's display currency.
   Listings keep their own (seller) currency. Visitors see prices converted to their chosen currency,
   marked "≈", with the listed price kept alongside. Rates are indicative only (ECB reference rates via
   frankfurter.dev, cached 12 hours, with a built-in approximate fallback when offline). */
(() => {
  const COUNTRIES = [
    ['AU','Australia','AUD','+61'],['NZ','New Zealand','NZD','+64'],['US','United States','USD','+1'],['CA','Canada','CAD','+1'],
    ['GB','United Kingdom','GBP','+44'],['IE','Ireland','EUR','+353'],['DE','Germany','EUR','+49'],['FR','France','EUR','+33'],
    ['NL','Netherlands','EUR','+31'],['BE','Belgium','EUR','+32'],['ES','Spain','EUR','+34'],['IT','Italy','EUR','+39'],
    ['PT','Portugal','EUR','+351'],['AT','Austria','EUR','+43'],['FI','Finland','EUR','+358'],['GR','Greece','EUR','+30'],
    ['SE','Sweden','SEK','+46'],['NO','Norway','NOK','+47'],['DK','Denmark','DKK','+45'],['PL','Poland','PLN','+48'],
    ['CZ','Czechia','CZK','+420'],['HU','Hungary','HUF','+36'],['RO','Romania','RON','+40'],['BG','Bulgaria','BGN','+359'],
    ['CH','Switzerland','CHF','+41'],['IS','Iceland','ISK','+354'],['TR','Türkiye','TRY','+90'],['IL','Israel','ILS','+972'],
    ['AE','United Arab Emirates','AED','+971'],['SA','Saudi Arabia','SAR','+966'],['QA','Qatar','QAR','+974'],['OM','Oman','OMR','+968'],
    ['KW','Kuwait','KWD','+965'],['BH','Bahrain','BHD','+973'],['EG','Egypt','EGP','+20'],['MA','Morocco','MAD','+212'],
    ['ZA','South Africa','ZAR','+27'],['KE','Kenya','KES','+254'],['NG','Nigeria','NGN','+234'],['GH','Ghana','GHS','+233'],
    ['TZ','Tanzania','TZS','+255'],['IN','India','INR','+91'],['PK','Pakistan','PKR','+92'],['BD','Bangladesh','BDT','+880'],
    ['LK','Sri Lanka','LKR','+94'],['CN','China','CNY','+86'],['HK','Hong Kong','HKD','+852'],['TW','Taiwan','TWD','+886'],
    ['JP','Japan','JPY','+81'],['KR','South Korea','KRW','+82'],['SG','Singapore','SGD','+65'],['MY','Malaysia','MYR','+60'],
    ['TH','Thailand','THB','+66'],['VN','Vietnam','VND','+84'],['ID','Indonesia','IDR','+62'],['PH','Philippines','PHP','+63'],
    ['PG','Papua New Guinea','PGK','+675'],['FJ','Fiji','FJD','+679'],['BR','Brazil','BRL','+55'],['AR','Argentina','ARS','+54'],
    ['CL','Chile','CLP','+56'],['CO','Colombia','COP','+57'],['PE','Peru','PEN','+51'],['MX','Mexico','MXN','+52'],
    ['PA','Panama','USD','+507'],['UY','Uruguay','UYU','+598']
  ];
  // Currencies the converter can price (ECB reference set). Other currencies still work for listings; they just are not converted.
  const CONVERTIBLE = ['AUD','BGN','BRL','CAD','CHF','CNY','CZK','DKK','EUR','GBP','HKD','HUF','IDR','ILS','INR','ISK','JPY','KRW','MXN','MYR','NOK','NZD','PHP','PLN','RON','SEK','SGD','THB','TRY','USD','ZAR'];
  const FALLBACK = {USD:1,AUD:1.52,EUR:0.92,GBP:0.79,NZD:1.65,CAD:1.37,SGD:1.34,JPY:150,CNY:7.2,INR:83,HKD:7.8,KRW:1350,CHF:0.88,SEK:10.5,NOK:10.6,DKK:6.9,PLN:4,CZK:23,HUF:360,RON:4.6,BGN:1.8,TRY:32,ZAR:18.5,BRL:5,MXN:17,IDR:15800,MYR:4.7,PHP:56,THB:36,ILS:3.7,ISK:138};
  const REGIONS = {
    AU:['WA','NSW','VIC','QLD','SA','TAS','NT','ACT'],
    NZ:['Northland','Auckland','Waikato','Bay of Plenty','Gisborne','Hawke\'s Bay','Taranaki','Manawatū-Whanganui','Wellington','Tasman','Nelson','Marlborough','West Coast','Canterbury','Otago','Southland'],
    US:['Alabama','Alaska','Arizona','Arkansas','California','Colorado','Connecticut','Delaware','District of Columbia','Florida','Georgia','Hawaii','Idaho','Illinois','Indiana','Iowa','Kansas','Kentucky','Louisiana','Maine','Maryland','Massachusetts','Michigan','Minnesota','Mississippi','Missouri','Montana','Nebraska','Nevada','New Hampshire','New Jersey','New Mexico','New York','North Carolina','North Dakota','Ohio','Oklahoma','Oregon','Pennsylvania','Rhode Island','South Carolina','South Dakota','Tennessee','Texas','Utah','Vermont','Virginia','Washington','West Virginia','Wisconsin','Wyoming'],
    CA:['Alberta','British Columbia','Manitoba','New Brunswick','Newfoundland and Labrador','Northwest Territories','Nova Scotia','Nunavut','Ontario','Prince Edward Island','Quebec','Saskatchewan','Yukon'],
    GB:['England','Scotland','Wales','Northern Ireland']
  };
  const AU_ZONES = {WA:'Australia/Perth',NT:'Australia/Darwin',SA:'Australia/Adelaide',QLD:'Australia/Brisbane',NSW:'Australia/Sydney',ACT:'Australia/Sydney',VIC:'Australia/Melbourne',TAS:'Australia/Hobart'};
  const COUNTRY_ZONE = {AU:'Australia/Sydney',NZ:'Pacific/Auckland',US:'America/New_York',CA:'America/Toronto',GB:'Europe/London',IE:'Europe/Dublin',DE:'Europe/Berlin',FR:'Europe/Paris',NL:'Europe/Amsterdam',BE:'Europe/Brussels',ES:'Europe/Madrid',IT:'Europe/Rome',PT:'Europe/Lisbon',AT:'Europe/Vienna',FI:'Europe/Helsinki',GR:'Europe/Athens',SE:'Europe/Stockholm',NO:'Europe/Oslo',DK:'Europe/Copenhagen',PL:'Europe/Warsaw',CZ:'Europe/Prague',HU:'Europe/Budapest',RO:'Europe/Bucharest',BG:'Europe/Sofia',CH:'Europe/Zurich',IS:'Atlantic/Reykjavik',TR:'Europe/Istanbul',IL:'Asia/Jerusalem',AE:'Asia/Dubai',SA:'Asia/Riyadh',QA:'Asia/Qatar',OM:'Asia/Muscat',KW:'Asia/Kuwait',BH:'Asia/Bahrain',EG:'Africa/Cairo',MA:'Africa/Casablanca',ZA:'Africa/Johannesburg',KE:'Africa/Nairobi',NG:'Africa/Lagos',GH:'Africa/Accra',TZ:'Africa/Dar_es_Salaam',IN:'Asia/Kolkata',PK:'Asia/Karachi',BD:'Asia/Dhaka',LK:'Asia/Colombo',CN:'Asia/Shanghai',HK:'Asia/Hong_Kong',TW:'Asia/Taipei',JP:'Asia/Tokyo',KR:'Asia/Seoul',SG:'Asia/Singapore',MY:'Asia/Kuala_Lumpur',TH:'Asia/Bangkok',VN:'Asia/Ho_Chi_Minh',ID:'Asia/Jakarta',PH:'Asia/Manila',PG:'Pacific/Port_Moresby',FJ:'Pacific/Fiji',BR:'America/Sao_Paulo',AR:'America/Argentina/Buenos_Aires',CL:'America/Santiago',CO:'America/Bogota',PE:'America/Lima',MX:'America/Mexico_City',PA:'America/Panama',UY:'America/Montevideo'};
  const US_PACIFIC = ['California','Oregon','Washington','Nevada'];
  const US_MOUNTAIN = ['Arizona','Colorado','Idaho','Montana','New Mexico','Utah','Wyoming'];
  const US_CENTRAL = ['Alabama','Arkansas','Illinois','Iowa','Kansas','Louisiana','Minnesota','Mississippi','Missouri','Nebraska','North Dakota','Oklahoma','South Dakota','Texas','Wisconsin','Tennessee'];
  const ZONES = [...new Set([...Object.values(AU_ZONES),...Object.values(COUNTRY_ZONE),'America/Los_Angeles','America/Denver','America/Chicago','America/Vancouver','Pacific/Honolulu','America/Anchorage','UTC'])].sort();

  const countryByCode = new Map(COUNTRIES.map(row=>[row[0],row]));
  const countryName = code => countryByCode.get(code)?.[1] || code;
  const currencyFor = code => countryByCode.get(code)?.[2] || 'USD';
  const dialFor = code => countryByCode.get(code)?.[3] || '';
  const zoneFor = (country,region) => {
    if (country==='AU') return AU_ZONES[region] || COUNTRY_ZONE.AU;
    if (country==='US') return US_PACIFIC.includes(region) ? 'America/Los_Angeles' : US_MOUNTAIN.includes(region) ? 'America/Denver' : US_CENTRAL.includes(region) ? 'America/Chicago' : region==='Hawaii' ? 'Pacific/Honolulu' : region==='Alaska' ? 'America/Anchorage' : 'America/New_York';
    if (country==='CA') return ['British Columbia'].includes(region) ? 'America/Vancouver' : ['Alberta'].includes(region) ? 'America/Edmonton' : ['Manitoba','Saskatchewan'].includes(region) ? 'America/Winnipeg' : 'America/Toronto';
    return COUNTRY_ZONE[country] || 'UTC';
  };
  const esc = value => String(value ?? '').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));

  const store = {
    get(key) { try { return localStorage.getItem(key); } catch { return null; } },
    set(key,value) { try { localStorage.setItem(key,value); } catch { /* storage unavailable */ } },
    del(key) { try { localStorage.removeItem(key); } catch { /* storage unavailable */ } }
  };

  function detectCountry() {
    const saved = store.get('cj-country');
    if (saved && countryByCode.has(saved)) return saved;
    for (const tag of navigator.languages || [navigator.language || '']) {
      const region = String(tag).split('-')[1]?.toUpperCase();
      if (region && countryByCode.has(region)) return region;
    }
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    const match = Object.entries(COUNTRY_ZONE).find(([,value])=>value===zone);
    return match ? match[0] : zone.startsWith('Australia/') ? 'AU' : 'AU';
  }
  let rates = {...FALLBACK};
  let ratesLive = false;
  let ratesDate = '';
  const REFRESH_MS = 4*3600*1000;
  const publicPage = () => !['admin','account','submit'].includes(document.body?.dataset.marketPage);
  try {
    const cached = JSON.parse(store.get('cj-rates') || 'null');
    if (cached?.rates?.USD) { rates = {...FALLBACK,...cached.rates}; ratesLive = true; ratesDate = cached.date || ''; }
    if (!cached || Date.now()-cached.t > REFRESH_MS) refreshRates(!cached);
  } catch { refreshRates(true); }
  async function refreshRates(first) {
    try {
      const response = await fetch('https://api.frankfurter.dev/v1/latest?base=USD',{signal:AbortSignal.timeout(5000)});
      if (!response.ok) return;
      const data = await response.json();
      if (data?.rates) {
        store.set('cj-rates',JSON.stringify({t:Date.now(),date:data.date || '',rates:{USD:1,...data.rates}}));
        // A first-time visitor was shown approximate fallback prices: reload once so they see the real rates.
        if (first && publicPage() && !sessionStorage.getItem('cj-rates-reloaded')) { sessionStorage.setItem('cj-rates-reloaded','1'); location.reload(); }
      }
    } catch { /* keep cached or fallback rates */ }
  }

  const country = () => detectCountry();
  const currency = () => {
    const saved = store.get('cj-currency');
    return saved && /^[A-Z]{3}$/.test(saved) ? saved : currencyFor(country());
  };
  const locale = () => navigator.language || 'en-AU';
  const fmt = (value,code,digits) => {
    const amount = Number(value);
    if (!Number.isFinite(amount)) return '';
    try {
      return new Intl.NumberFormat(locale(),{style:'currency',currency:code || 'AUD',maximumFractionDigits:digits ?? (Number.isInteger(amount) ? 0 : 2),minimumFractionDigits:digits ?? (Number.isInteger(amount) ? 0 : 2)}).format(amount);
    } catch { return amount.toFixed(2)+' '+code; }
  };
  const convert = (value,from,to) => {
    const source = from || 'AUD', target = to || currency();
    if (source===target) return Number(value);
    if (!rates[source] || !rates[target]) return null;
    return Number(value) / rates[source] * rates[target];
  };
  // Price for display: converted and marked approximate when the visitor's currency differs.
  const price = (value,from,options={}) => {
    const source = from || 'AUD';
    const target = options.target || currency();
    const converted = convert(value,source,target);
    if (source===target || converted===null) return fmt(value,source,options.digits)+' '+source;
    const rounded = Math.abs(converted) >= 100 ? Math.round(converted) : Math.round(converted*100)/100;
    return '≈ '+fmt(rounded,target,Math.abs(converted) >= 100 ? 0 : 2)+' '+target;
  };
  const listedNote = (value,from) => {
    const source = from || 'AUD';
    return source===currency() || convert(value,source,currency())===null ? '' : 'Listed at '+fmt(value,source)+' '+source;
  };

  const countryOptions = selected => COUNTRIES.map(([code,name])=>`<option value="${code}"${code===selected?' selected':''}>${esc(name)}</option>`).join('');
  const currencyOptions = (selected,all=false) => {
    const codes = all ? [...new Set([...COUNTRIES.map(row=>row[2]),...CONVERTIBLE])].sort() : CONVERTIBLE;
    const list = codes.includes(selected) || !selected ? codes : [...codes,selected].sort();
    const names = new Intl.DisplayNames([locale()],{type:'currency'});
    return list.map(code=>`<option value="${code}"${code===selected?' selected':''}>${code} · ${esc((()=>{try{return names.of(code)}catch{return code}})())}</option>`).join('');
  };
  const zoneOptions = selected => (ZONES.includes(selected) || !selected ? ZONES : [...ZONES,selected].sort()).map(zone=>`<option${zone===selected?' selected':''}>${esc(zone)}</option>`).join('');

  window.cjWorld = {countries:COUNTRIES,regions:REGIONS,zones:ZONES,convertible:CONVERTIBLE,countryName,currencyFor,dialFor,zoneFor,country,currency,fmt,convert,price,listedNote,
    countryOptions,currencyOptions,zoneOptions,ratesLive:()=>ratesLive,ratesDate:()=>ratesDate,
    setCountry(code) { store.set('cj-country',code); store.del('cj-currency'); },
    setCurrency(code) { store.set('cj-currency',code); }};

  // Visitor region switcher in the public header (not in the signed-in workspaces, which show native currencies).
  function installSwitcher() {
    const page = document.body?.dataset.marketPage;
    if (['admin','account','submit'].includes(page)) return;
    // On the homepage the switcher sits beside "View All Containers" instead of in the header.
    const viewAll = document.querySelector('.stock-section .section-head > a.outline');
    const nav = document.querySelector('.header .nav');
    if ((!nav && !viewAll) || document.querySelector('.cj-region')) return;
    const current = currency(), place = country();
    const box = document.createElement('details');
    box.className = 'cj-region';
    box.innerHTML = `<summary aria-label="Country and currency: ${esc(countryName(place))}, ${current}"><span aria-hidden="true">🌐</span> ${place} · ${current}</summary>
      <div class="cj-region-panel"><label>Country<select data-cj-country>${countryOptions(place)}</select></label>
      <label>Currency<select data-cj-currency>${currencyOptions(current)}</select></label>
      <p>Prices are converted for your convenience and are approximate. You pay in the currency the seller lists.</p>
      <p data-cj-rate-note>${ratesLive ? 'Rates: European Central Bank reference rates'+(ratesDate ? ', '+esc(ratesDate) : '')+'. Refreshed every few hours.' : 'Live rates are unavailable, so approximate built-in rates are being used.'}</p></div>`;
    if (viewAll) {
      const actions = document.createElement('div');
      actions.className = 'section-head-actions';
      viewAll.before(actions);
      box.classList.add('cj-region-inline');
      actions.append(box,viewAll);
    } else {
      const menu = nav.querySelector('.menu');
      nav.insertBefore(box,menu || null);
    }
    const footer = document.querySelector('.footer-bottom');
    if (footer && !footer.querySelector('[data-cj-footer-region]')) {
      const link = document.createElement('button');
      link.type = 'button'; link.className = 'cj-footer-region'; link.dataset.cjFooterRegion = '1';
      link.textContent = `${countryName(place)} · ${current}: change`;
      link.addEventListener('click',()=>{ box.open = true; box.scrollIntoView({block:'center',behavior:'smooth'}); box.querySelector('select')?.focus(); });
      footer.append(link);
    }
    box.querySelector('[data-cj-country]').addEventListener('change',event=>{ window.cjWorld.setCountry(event.target.value); location.reload(); });
    box.querySelector('[data-cj-currency]').addEventListener('change',event=>{ window.cjWorld.setCurrency(event.target.value); location.reload(); });
  }
  if (document.readyState==='loading') document.addEventListener('DOMContentLoaded',installSwitcher); else installSwitcher();
})();
