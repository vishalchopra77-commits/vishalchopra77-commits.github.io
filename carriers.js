const carrierDirectory = '/directory/container-transport/';
const requestPage = '/market/request/?channel=Container%20Transport';
const brokerDirectory = '/directory/customs-brokers/';
const carriers = window.marketDemo.visible("carriers");

const carrierAbout = window.marketDemo.carrierAbout;

const brokers = window.marketDemo.visible("brokers");

const sampleReviews = window.marketDemo.sampleReviews;
const brokerReviews = window.marketDemo.brokerReviews;
const averageRating = reviews => (reviews.reduce((total, review) => total + review.rating, 0) / reviews.length).toFixed(1);
const reviewDate = new Intl.DateTimeFormat('en-AU', {dateStyle: 'medium', timeZone: 'UTC'});
const stars = (rating, label = rating) => `<span class="carrier-stars" role="img" aria-label="${label} out of 5 stars"><span aria-hidden="true">${'★'.repeat(Math.floor(rating))}${'☆'.repeat(5 - Math.floor(rating))}</span></span>`;
function ratingSummary(reviews = sampleReviews) {
  const rating = averageRating(reviews);
  return `<span class="carrier-rating">${stars(Math.round(Number(rating)), rating)} <strong>${rating}</strong> <span>(${reviews.length} sample reviews)</span></span>`;
}
const quoteLink = record => profileLink(record) + '#direct-quote';
const profileLink = record => brokers.some(broker=>broker.id===record.id)
  ? brokerDirectory + 'profile/?broker=' + encodeURIComponent(record.id)
  : carrierDirectory + 'profile/?carrier=' + encodeURIComponent(record.id);
const logo = carrier => `<span class="carrier-logo ${carrier.color}" aria-hidden="true"><i></i>${carrier.mark}</span>`;
const pills = items => items.map(item => `<span>${item}</span>`).join('');
const verifiedBadge = record => record.verified ? '<span class="verified-provider-badge" title="Business details checked by our team"><span aria-hidden="true">✓</span>Verified</span>' : '';
const credentialRows = record => {
  const esc = value => String(value).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const site = /^https?:\/\/[^\s"'<>]+$/i.test(record.website || '') ? `<a href="${esc(record.website)}" rel="nofollow noopener" target="_blank">${esc(record.website.replace(/^https?:\/\//i, ''))}</a>` : '';
  return [['Years trading', record.yearsTrading], ['Licences and accreditations', record.certifications], ['Opening hours', record.hours], ['Languages', record.languages], ['Ports and depots', record.ports]]
    .filter(([, value]) => value).map(([label, value]) => `<div><dt>${label}</dt><dd>${esc(value)}</dd></div>`).join('') + (site ? `<div><dt>Website</dt><dd>${site}</dd></div>` : '');
};
const featuredBadge = record => !record.live ? '<span class="sample-badge" title="An example profile, not a real business">Example profile</span>' : (record.featured ? '<span class="featured-provider-badge"><span aria-hidden="true">★</span>Featured</span>' : '') + verifiedBadge(record);
const carrierCard = carrier => `
<article class="carrier-card${carrier.featured ? ' is-featured' : ''}">
  <div class="carrier-card-top">
    ${logo(carrier)}
    <div><div class="carrier-name-row"><h3><a href="${profileLink(carrier)}">${carrier.name}</a></h3>${featuredBadge(carrier)}</div>
      <p>${carrier.town}, ${carrier.state} · ${carrier.companyType}</p>
    </div>
    <div class="carrier-card-actions">
      <a class="outline carrier-profile-link" href="${profileLink(carrier)}">View Profile</a>
      <a class="btn" href="${quoteLink(carrier)}">Get a Quote</a>
    </div>
  </div>
  <div class="carrier-card-description"><p>${carrier.overview}</p><p class="carrier-coverage"><strong>Coverage</strong> ${carrier.coverage} <span aria-hidden="true">·</span> <strong>Example route</strong> ${carrier.route}</p></div>
  <div class="carrier-card-specs">
    <div><strong>Services</strong><div class="carrier-pills">${pills(carrier.services)}</div></div>
    <div><strong>Equipment</strong><div class="carrier-pills">${pills(carrier.equipment)}</div></div>
    <div><strong>Shipment types</strong><div class="carrier-pills">${pills(carrier.shipments)}</div></div>
    <div><strong>Freight</strong><div class="carrier-pills">${pills(carrier.freight)}</div></div>
    <div><strong>Container sizes</strong><div class="carrier-pills">${pills(carrier.sizes)}</div></div>
    <div><strong>Fleet</strong><p>${carrier.fleet} vehicles</p></div>
  </div>
  <div class="carrier-card-foot"><span>Insurance and port access: confirm for your job</span><a href="${profileLink(carrier)}#carrier-checks">Carrier checks</a></div>
</article>`;

const brokerCard = broker => `
<article class="carrier-card${broker.featured ? ' is-featured' : ''}">
  <div class="carrier-card-top">
    ${logo(broker)}
    <div><div class="carrier-name-row"><h3><a href="${profileLink(broker)}">${broker.name}</a></h3>${featuredBadge(broker)}</div>
    <p>${broker.town}, ${broker.state} · ${broker.companyType}</p></div>
    <div class="carrier-card-actions"><a class="outline carrier-profile-link" href="${profileLink(broker)}">View Profile</a><a class="btn" href="${quoteLink(broker)}">Get a Quote</a></div>
  </div>
  <div class="carrier-card-description"><p>${broker.coverage}</p></div>
  <div class="carrier-card-specs"><div><strong>Broker services</strong><div class="carrier-pills">${pills(broker.services)}</div></div><div><strong>Commodity specialisations</strong><div class="carrier-pills">${pills(broker.commodities)}</div></div><div><strong>Example trade lane</strong><p>${broker.route}</p></div></div>
  <div class="carrier-card-foot"><span>Broker credentials: confirm before booking</span><a href="${profileLink(broker)}#carrier-checks">Broker checks</a></div>
</article>`;

const carrierFilters = document.querySelector('#carrier-filters');
if (carrierFilters) {
  const brokerMode = document.body.dataset.page === 'brokers';
  const records = brokerMode ? brokers : carriers;
  const cardTemplate = brokerMode ? brokerCard : carrierCard;
  const sampleRating = Number(averageRating(brokerMode ? brokerReviews : sampleReviews));
  const resultArea = document.querySelector('#carrier-results');
  const sortOrder = document.querySelector('#carrier-sort');
  const count = document.querySelector('#carrier-count');
  const activeFilters = document.querySelector('#active-carrier-filters');
  const panel = document.querySelector('.carrier-filter-panel');
  const narrow = matchMedia('(max-width: 790px)');
  const params = new URLSearchParams(location.search);
  for (const field of carrierFilters.querySelectorAll('input, select')) {
    if (params.has(field.name)) field.value = params.get(field.name);
  }
  sortOrder.value = params.get('sort') || '';
  const setPanel = () => { panel.open = !narrow.matches; };
  narrow.addEventListener('change', setPanel);
  setPanel();

  function renderCarriers() {
    const state = Object.fromEntries(new FormData(carrierFilters));
    const query = state.q.trim().toLowerCase();
    const origin = (state.origin || '').trim().toLowerCase();
    const destination = (state.destination || '').trim().toLowerCase();
    const matches = records.filter(carrier =>
      true &&
      (!query || `${carrier.name} ${carrier.town} ${carrier.state} ${carrier.coverage}`.toLowerCase().includes(query)) &&
      (!origin || carrier.origins.toLowerCase().includes(origin)) &&
      (!destination || carrier.destinations.toLowerCase().includes(destination)) &&
      (!state.state || carrier.state === state.state) &&
      (!state['company-type'] || carrier.companyType === state['company-type']) &&
      (!state.freight || carrier.freight.includes(state.freight)) &&
      (!state.commodity || carrier.commodities.includes(state.commodity)) &&
      (!state.service || carrier.services.includes(state.service)) &&
      (!state.equipment || carrier.equipment.includes(state.equipment)) &&
      (!state.size || carrier.sizes.includes(state.size)));
    matches.sort((a, b) => {
      const featuredOrder = Number(Boolean(b.featured)) - Number(Boolean(a.featured));
      if (featuredOrder || !sortOrder.value) return featuredOrder;
      return a[sortOrder.value].localeCompare(b[sortOrder.value]) || a.name.localeCompare(b.name);
    });
    const noun = brokerMode ? 'broker' : 'carrier';
    count.textContent = `${matches.length} ${noun}${matches.length === 1 ? '' : 's'}`;
    resultArea.innerHTML = matches.length ? matches.map(cardTemplate).join('') : `<div class="directory-empty"><p>No ${noun}s match these filters.</p><button type="button" class="text-btn" id="carrier-reset">Clear filters</button></div>`;
    resultArea.querySelector('#carrier-reset')?.addEventListener('click', () => carrierFilters.reset());
    activeFilters.replaceChildren(...Object.entries(state).filter(([, value]) => value.trim()).map(([name, value]) => {
      const chip = document.createElement('button');
      const prefixes = {origin: 'From ', destination: 'To '};
      chip.type = 'button';
      chip.className = 'carrier-filter-chip';
      chip.textContent = name === 'min-rating' ? `${value}★ and up ×` : `${prefixes[name] || ''}${value} ×`;
      chip.setAttribute('aria-label', `Remove ${name} filter: ${value}`);
      chip.addEventListener('click', () => {
        carrierFilters.elements[name].value = '';
        renderCarriers();
        if (panel.open) carrierFilters.elements[name].focus();
        else panel.querySelector('summary').focus();
      });
      return chip;
    }));
    const search = new URLSearchParams(Object.entries({...state, sort: sortOrder.value}).filter(([, value]) => value.trim()));
    history.replaceState(null, '', location.pathname + (search.size ? '?' + search.toString() : ''));
  }

  carrierFilters.addEventListener('input', renderCarriers);
  carrierFilters.addEventListener('submit', event => event.preventDefault());
  carrierFilters.addEventListener('reset', event => {
    event.preventDefault();
    for (const field of carrierFilters.querySelectorAll('input, select')) field.value = '';
    renderCarriers();
  });
  sortOrder.addEventListener('change', renderCarriers);
  carrierFilters.querySelector('.filter-done').addEventListener('click', () => {
    panel.open = false;
    document.querySelector('.carrier-results-head').scrollIntoView();
  });
  renderCarriers();
}

const profile = document.querySelector('#carrier-profile');
if (profile) {
  const brokerProfile = document.body.dataset.page === 'broker-profile';
  const providers = brokerProfile ? brokers : carriers;
  const id = new URLSearchParams(location.search).get(brokerProfile ? 'broker' : 'carrier');
  const carrier = id ? providers.find(item => item.id === id) : providers[0];
  const photos = carrier ? window.marketDemo.directoryGallery(brokerProfile?'brokers':'carriers',carrier) : [];
  const photoTheme = brokerProfile ? 'carrier-photo broker-photo' : 'carrier-photo';
  const directoryUrl = brokerProfile ? brokerDirectory : carrierDirectory;
  const providerName = brokerProfile ? 'broker' : 'carrier';
  const reviews = brokerProfile ? brokerReviews : sampleReviews;
  const reviewTopics = [...new Set(reviews.flatMap(review => review.topics))];
  const profileRating = averageRating(reviews);
  if (!carrier) {
    profile.innerHTML = `<section class="wrap section"><h1>Provider profile unavailable</h1><a class="btn" href="${directoryUrl}">Browse Directory</a></section>`;
  } else {
    document.title = carrier.name + ' | Container Junction';
    profile.innerHTML = `
    <div class="wrap profile-breadcrumb"><a href="${directoryUrl}">${brokerProfile ? 'Customs Brokers Directory' : 'Container Transport Directory'}</a></div>
    <section class="wrap profile-heading">
      <div class="profile-banner ${photoTheme} photo-${carrier.photo}" aria-hidden="true"></div>
      ${carrier.live ? '' : `<p class="wrap sample-notice" role="note"><strong>Example profile.</strong> This is not a real business. Requests made on this page are not sent to anyone. <a href="${directoryUrl}">Browse providers</a>.</p>`}
      <div class="profile-identity">
        ${logo(carrier)}<div><div class="carrier-name-row">${featuredBadge(carrier)}</div><h1>${carrier.name}</h1><p>${carrier.town}, ${carrier.state} · ${carrier.companyType}</p><p>${carrier.coverage}</p></div><a class="btn profile-primary-quote" href="#direct-quote">Get a Quote</a>
      </div>
    </section>
    <nav class="wrap profile-sections" aria-label="Profile sections">
      <a href="#overview-heading">Overview</a>${photos.length?'<a href="#gallery-heading">Gallery</a>':''}<a href="#carrier-checks">${brokerProfile ? 'Broker Checks' : 'Carrier Checks'}</a><a href="#direct-quote">Get a Quote</a>
    </nav>
    <div class="wrap profile-layout">
      <div class="profile-content">
        <section aria-labelledby="overview-heading"><h2 id="overview-heading">Overview</h2><div class="profile-about"><h3>About ${carrier.name}</h3>${(carrier.about || carrierAbout[carrier.id]).map(paragraph => `<p>${paragraph}</p>`).join('')}</div>
          <div class="profile-highlights" hidden><h3>What customers highlighted in the sample reviews</h3><div class="carrier-pills">${reviewTopics.map(topic => `<a href="#carrier-feedback" data-review-topic="${topic}">${topic} · ${reviews.filter(review => review.topics.includes(topic)).length}</a>`).join('')}</div></div>
          <dl class="profile-specs">${brokerProfile ? `
            <div><dt>Office</dt><dd>${carrier.town}, ${carrier.state}</dd></div>
            <div><dt>Provider type</dt><dd>${carrier.companyType}</dd></div>
            <div><dt>Example trade lane</dt><dd>${carrier.route}</dd></div>
            <div><dt>Services</dt><dd>${carrier.services.join(', ')}</dd></div><div><dt>Commodity specialisations</dt><dd>${carrier.commodities.join(', ')}</dd></div>${credentialRows(carrier)}` : `
            <div><dt>Service area</dt><dd>${carrier.coverage}</dd></div>
            <div><dt>Container sizes</dt><dd>${carrier.sizes.join(', ')}</dd></div>
            <div><dt>Transport services</dt><dd>${carrier.services.join(', ')}</dd></div>
            <div><dt>Equipment</dt><dd>${carrier.equipment.join(', ')}</dd></div><div><dt>Fleet</dt><dd>${carrier.fleet} vehicles</dd></div><div><dt>Example route</dt><dd>${carrier.route}</dd></div><div><dt>Shipment types</dt><dd>${carrier.shipments.join(', ')}</dd></div><div><dt>Freight types</dt><dd>${carrier.freight.join(', ')}</dd></div>${credentialRows(carrier)}
          ` }</dl></section>
        <section aria-labelledby="gallery-heading"${photos.length?'':' hidden'}><h2 id="gallery-heading">${brokerProfile ? 'Brokerage gallery' : 'Fleet and job gallery'}</h2><p>${brokerProfile ? 'Port, documentation and depot photos.' : 'Fleet and transport photos.'}</p>
          <div class="profile-gallery"><div class="profile-gallery-stage"><div id="carrier-gallery-image" class="gallery-main ${photoTheme} " role="img" aria-label=""></div>
          <div class="gallery-controls"><button type="button" class="outline" data-gallery-step="-1">Previous</button><p id="gallery-caption" aria-live="polite"></p><button type="button" class="outline" data-gallery-step="1">Next</button></div></div>
          <div class="gallery-thumbs" aria-label="Choose a gallery photo">${photos.map((description, index) => `<button type="button" class="${photoTheme} " data-gallery-photo="${index}" aria-label="${description.label || 'Photo '+(index+1)}" aria-pressed="${index === 0}"></button>`).join('')}</div></div>
        </section>
        <section aria-labelledby="example-job" hidden><h2 id="example-job">${brokerProfile ? 'Example import shipment' : 'Example transport job'}</h2><div class="profile-example"><h3>${carrier.route}</h3><p>${carrier.example}</p></div></section>
        <section aria-labelledby="quote-details"><h2 id="quote-details">What to include in your request</h2><p>${carrier.notes}</p></section>
        <section aria-labelledby="carrier-checks"><h2 id="carrier-checks">${brokerProfile ? 'Broker checks' : 'Carrier checks'}</h2>
          <dl class="profile-specs">${brokerProfile ? `
            <div><dt>Broker credentials</dt><dd>Ask the provider who will handle customs clearance and confirm their credentials.</dd></div>
            <div><dt>Quote inclusions</dt><dd>Ask for clearance, freight, local handling and any inspection coordination to be itemised.</dd></div>
            <div><dt>Import documentation</dt><dd>Confirm which shipment documents the broker needs before arrival.</dd></div>
            <div><dt>Local delivery</dt><dd>Confirm whether port-to-door delivery is included if you need it.</dd></div>` : `<div><dt>Business details</dt><dd>Business registration has not been verified.</dd></div><div><dt>Insurance</dt><dd>Confirm coverage with the carrier before booking.</dd></div><div><dt>Port and depot access</dt><dd>Confirm any terminal or depot access requirements for your job.</dd></div><div><dt>Loading and placement</dt><dd>Confirm site access and equipment before accepting a quote.</dd></div>` }</dl></section>
        <section aria-labelledby="carrier-feedback" hidden><h2 id="carrier-feedback">Reviews</h2>
          <p>These example reviews illustrate how customer feedback will appear on a live profile.</p>
          <div class="review-score"><div><strong>${profileRating}<small> / 5</small></strong>${stars(Math.round(Number(profileRating)), profileRating)}<p>${reviews.length} sample reviews</p></div>
            <div class="review-bars">${[5, 4, 3, 2, 1].map(rating => {
              const total = reviews.filter(review => review.rating === rating).length;
              return `<div><span>${rating} star</span><meter min="0" max="${reviews.length}" value="${total}" aria-label="${total} sample reviews with ${rating} stars"></meter><span>${total}</span></div>`;
            }).join('')}</div>
          </div>
          <div class="review-controls">
            <label>Rating<select id="review-rating"><option value="">All ratings</option><option value="5">5 stars</option><option value="4">4 stars</option></select></label>
            <label>Topic<select id="review-topic"><option value="">All topics</option>${reviewTopics.map(topic => `<option>${topic}</option>`).join('')}</select></label>
            <label>Sort by<select id="review-sort"><option value="recent">Newest first</option><option value="high">Highest rating</option><option value="low">Lowest rating</option></select></label>
          </div>
          <p id="review-count" aria-live="polite"></p><div id="carrier-reviews"></div>
        </section>
        <section id="direct-quote" class="direct-quote" aria-labelledby="direct-quote-heading">
          <h2 id="direct-quote-heading">Get a Quote from ${carrier.name}</h2>
          <p>Enter your contact and shipment details to preview a request for this ${providerName}.</p>
          <form id="direct-quote-form" method="post">
            <fieldset><legend>Contact details</legend><div class="direct-fields">
              <label>Company name<input name="company" autocomplete="organization" maxlength="120" required></label>
              <label>Full name<input name="contact" autocomplete="name" maxlength="120" required></label>
              <label>Email<input type="email" name="email" autocomplete="email" maxlength="254" required></label>
              <label>Phone<input type="tel" name="phone" autocomplete="tel" maxlength="40" pattern="[0-9+\\(\\)\\s\\-]{8,20}" title="Enter a phone number, for example 0412 345 678" required></label>
              <label class="direct-wide">Industry <small>Optional</small><select name="industry"><option value="">Select industry</option><option>Construction</option><option>Freight and logistics</option><option>Retail and wholesale</option><option>Manufacturing</option><option>Agriculture</option><option>Personal</option><option>Other</option></select></label>
            </div></fieldset>
            ${brokerProfile ? `
            <fieldset><legend>Import shipment</legend><div class="direct-fields">
              <label>Service needed<select name="service" required><option value="">Select service</option>${carrier.services.map(service => `<option>${service}</option>`).join('')}<option>Not sure</option></select></label>
              <label>Origin country and city<input name="origin" list="origin-places" maxlength="120" placeholder="e.g. China, Shenzhen" required><datalist id="origin-places"><option>China, Shanghai</option><option>China, Shenzhen</option><option>China, Ningbo</option><option>China, Guangzhou</option><option>China, Qingdao</option><option>Hong Kong</option><option>Singapore</option><option>Malaysia, Port Klang</option><option>Vietnam, Ho Chi Minh City</option><option>Thailand, Laem Chabang</option><option>Indonesia, Jakarta</option><option>India, Mumbai</option><option>Japan, Yokohama</option><option>South Korea, Busan</option><option>New Zealand, Auckland</option><option>United States, Los Angeles</option><option>United Kingdom, Felixstowe</option><option>Germany, Hamburg</option><option>Italy, Genoa</option><option>United Arab Emirates, Dubai</option></datalist></label>
              <label>Arrival port<select name="port" required><option value="">Select port</option><option>Other port (add details below)</option><option>Fremantle (Perth)</option><option>Port Botany (Sydney)</option><option>Melbourne</option><option>Brisbane</option><option>Adelaide</option><option>Darwin</option><option>Hobart</option><option>Other or not sure</option></select></label>
              <label>Expected arrival <small>Optional</small><input type="date" name="arrival"></label>
              <label>Shipment size<select name="shipment"><option value="">Select if known</option><option>Full container (FCL)</option><option>Shared container (LCL)</option><option>Other or unsure</option></select></label>
              <label>Commodity <small>Optional</small><select name="commodity"><option value="">Select if known</option>${carrier.commodities.map(item => `<option>${item}</option>`).join('')}<option>Other</option></select></label>
              <label>Import frequency <small>Optional</small><select name="frequency"><option value="">Select frequency</option><option>First import</option><option>Occasional</option><option>Regular</option></select></label>
              <label>Delivery postcode <small>Optional</small><input name="postcode" inputmode="numeric" maxlength="4" pattern="[0-9]{4}" placeholder="e.g. 6000"></label>
              <label class="direct-wide">Goods and shipment details<textarea name="description" rows="3" maxlength="1000" required placeholder="Describe the goods, number of packages and any inspection or delivery needs."></textarea></label>
            </div></fieldset>` : `
            <fieldset><legend>Pickup and delivery</legend><div class="direct-fields">
              <label>Pickup date<input type="date" name="pickup-date" required></label>
              <label>Full pickup address<input name="pickup" maxlength="250" placeholder="Street address, suburb, state, postcode" required></label>
              <label>Delivery date<input type="date" name="delivery-date" required></label>
              <label>Full delivery address<input name="delivery" maxlength="250" placeholder="Street address, suburb, state, postcode" required></label>
              <label>Frequency<select name="frequency" required><option value="">Select frequency</option><option>One-off</option><option>Weekly</option><option>Fortnightly</option><option>Monthly</option><option>Other recurring schedule</option></select></label>
            </div></fieldset>
            <fieldset><legend>Shipment requirements</legend><div class="direct-fields">
              <label>Shipment type<select name="shipment"><option value="">Select if known</option><option>Port to site</option><option>Site to port</option><option>Depot transfer</option><option>Site to site</option><option>Interstate haulage</option></select></label>
              <label>Specialised service<select name="specialised"><option value="">Select if needed</option><option>Ground placement</option><option>Empty container return</option><option>Terminal pickup</option><option>Live unload</option><option>Other</option></select></label>
              <label>Freight type<select name="freight"><option value="">Select if known</option><option>Empty container</option><option>Loaded container</option><option>Refrigerated container</option><option>Other</option></select></label>
              <label>Truck type<select name="truck"><option value="">No preference</option><option>Sidelifter</option><option>Tilt tray</option><option>Skel trailer</option><option>Flatbed</option><option>Crane truck</option></select></label>
              <label class="direct-wide">Description <small>Optional</small><textarea name="description" rows="3" maxlength="1000" placeholder="Include container size, loaded weight, site access or handling instructions."></textarea></label>
            </div></fieldset>
            `}
            <p class="direct-preview-note">Preview only. The form does not send your details to the ${providerName}.</p>
            <button class="btn" type="submit">Preview request (not sent)</button>
            <p id="direct-quote-status" class="direct-confirmation" tabindex="-1" role="status" hidden></p>
          </form>
        </section>
        <section id="multiple-quotes" class="profile-quote profile-quote-bottom" aria-labelledby="multiple-quotes-heading">
          <h2 id="multiple-quotes-heading">Get Multiple Quotes</h2><p>${brokerProfile ? 'Describe your shipment once to compare quotes from customs brokers.' : 'Prepare one transport request to compare quotes from multiple carriers.'}</p>
          <a class="btn" href="${brokerProfile ? '/market/request/?channel=Customs%20Brokers' : requestPage}">Get Multiple Quotes</a>
        </section>
      </div>
      <aside class="profile-aside">
        <section class="profile-single-quote" aria-labelledby="sidebar-direct-quote">
          <h2 id="sidebar-direct-quote">Get a Quote from ${carrier.name}</h2>
          <p>Request a quote directly from this ${providerName}.</p>
          <a class="outline carrier-profile-link" href="#direct-quote">Get a Quote</a>
        </section>
        <div class="profile-quote"><h2>${brokerProfile ? 'Get multiple broker quotes' : 'Get multiple transport quotes'}</h2><p>${brokerProfile ? 'Share the goods, origin and arrival port in one request.' : 'Add your route and container details to prepare a quote request.'}</p><a class="btn" href="${brokerProfile ? '/market/request/?channel=Customs%20Brokers' : '/market/request/?channel=Container%20Transport'}">Post Your Request</a></div>
        <a class="outline" href="${directoryUrl}">${brokerProfile ? 'Browse Other Brokers' : 'Browse Other Carriers'}</a>
      </aside>
    </div>`;
    const sectionLinks = [...document.querySelectorAll('.profile-sections a')];
    for (const link of sectionLinks) {
      const sectionTarget = document.getElementById(link.hash.slice(1));
      const heading = sectionTarget.matches('h2') ? sectionTarget : sectionTarget.querySelector('h2');
      const headingRow = document.createElement('div');
      headingRow.className = 'profile-section-heading';
      const topLink = document.createElement('a');
      topLink.className = 'profile-back-to-top';
      topLink.href = '#profile-top';
      topLink.setAttribute('aria-label', 'Back to top');
      topLink.title = 'Back to top';
      topLink.textContent = '↑';
      heading.before(headingRow);
      headingRow.append(heading, topLink);
    }

    function updateSectionLinks() {
      const hash = location.hash;
      const activeLink = sectionLinks.find(link => link.hash === hash) || sectionLinks[0];
      for (const link of sectionLinks) {
        if (link === activeLink) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      }
    }
    window.addEventListener('hashchange', updateSectionLinks);
    updateSectionLinks();

    if (carrier.live) {
      // A live provider receives requests through the member inbox, not the sample preview form.
      const liveForm = document.querySelector('#direct-quote-form');
      liveForm.hidden = true;
      const note = document.createElement('p');
      note.textContent = 'Send your request to ' + carrier.name + ' through your Container Junction account. Your contact details stay private unless you choose to share them.';
      const link = document.createElement('a');
      link.className = 'btn';
      link.textContent = 'Request a Quote';
      link.href = '/market/request/?channel=' + encodeURIComponent(brokerProfile ? 'Customs Brokers' : 'Container Transport') + '&provider=' + encodeURIComponent(carrier.id);
      liveForm.before(note, link);
    }

    const quoteForm = document.querySelector('#direct-quote-form');
    const pickupDate = quoteForm.elements['pickup-date'];
    const deliveryDate = quoteForm.elements['delivery-date'];
    const quoteStatus = document.querySelector('#direct-quote-status');
    quoteForm.addEventListener('input', () => {
      if (deliveryDate && pickupDate) deliveryDate.min = pickupDate.value;
      quoteStatus.hidden = true;
    });
    quoteForm.addEventListener('submit', event => {
      event.preventDefault();
      quoteStatus.textContent = `Your quote request for ${carrier.name} is ready to preview. No information was sent.`;
      quoteStatus.hidden = false;
      quoteStatus.focus();
    });

    const gallery = document.querySelector('#carrier-gallery-image');
    const caption = document.querySelector('#gallery-caption');
    const thumbnails = document.querySelectorAll('[data-gallery-photo]');
    let activePhoto = 0;
    thumbnails.forEach((button,index)=>window.marketDemo.showDirectoryPhoto(button,photos[index],'photo-'));
    function showPhoto(index) {
      activePhoto = (index + photos.length) % photos.length;
      const description = photos[activePhoto].label || 'Photo '+(activePhoto+1);
      gallery.className = `gallery-main ${photoTheme}`;
      window.marketDemo.showDirectoryPhoto(gallery,photos[activePhoto],'photo-');
      gallery.setAttribute('aria-label', description);
      caption.textContent = `${activePhoto + 1} of ${photos.length} · ${description}`;
      for (const button of thumbnails) button.setAttribute('aria-pressed', String(Number(button.dataset.galleryPhoto) === activePhoto));
    }
    for (const thumbnail of thumbnails) thumbnail.addEventListener('click', () => showPhoto(Number(thumbnail.dataset.galleryPhoto)));
    for (const control of document.querySelectorAll('[data-gallery-step]')) {
      control.addEventListener('click', () => showPhoto(activePhoto + Number(control.dataset.galleryStep)));
    }
    if(photos.length) {
      showPhoto(activePhoto);
      const cover=profile.querySelector('.profile-banner');
      cover.className=`profile-banner ${photoTheme}`;
      window.marketDemo.showDirectoryPhoto(cover,photos[0],'photo-');
    } else if(carrier.live) profile.querySelector('.profile-banner').hidden=true;

    const ratingFilter = document.querySelector('#review-rating');
    const topicFilter = document.querySelector('#review-topic');
    const reviewSort = document.querySelector('#review-sort');
    const reviewArea = document.querySelector('#carrier-reviews');
    const reviewCount = document.querySelector('#review-count');
    function renderReviews() {
      const matches = reviews.filter(review =>
        (!ratingFilter.value || review.rating === Number(ratingFilter.value)) &&
        (!topicFilter.value || review.topics.includes(topicFilter.value)));
      if (reviewSort.value === 'high') matches.sort((a, b) => b.rating - a.rating);
      if (reviewSort.value === 'low') matches.sort((a, b) => a.rating - b.rating);
      reviewCount.textContent = `Showing ${matches.length} of ${reviews.length} sample reviews`;
      reviewArea.innerHTML = matches.length ? matches.map(review => `
        <article class="carrier-review">
          <div class="review-byline"><span class="review-avatar" aria-hidden="true">${review.author.slice(0, 1)}</span><div><strong>${review.author}</strong><time datetime="${review.date}">${reviewDate.format(new Date(review.date))}</time></div>${stars(review.rating)}</div>
          <h3>${review.title}</h3><p>${review.text}</p>
          <div class="carrier-pills">${pills(review.topics)}</div><p class="review-job"><strong>Example lane</strong> ${carrier.route}</p>
        </article>`).join('') : '<div class="directory-empty"><p>No sample reviews match these filters.</p></div>';
    }
    for (const control of [ratingFilter, topicFilter, reviewSort]) control.addEventListener('change', renderReviews);
    for (const link of document.querySelectorAll('[data-review-topic]')) {
      link.addEventListener('click', () => {
        ratingFilter.value = '';
        topicFilter.value = link.dataset.reviewTopic;
        renderReviews();
      });
    }
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
    renderReviews();
  }
}

const quoteCarrier = document.querySelector('#quote-carrier');
if (quoteCarrier) {
  const requestedId = new URLSearchParams(location.search).get('carrier');
  const requestedCarrier = carriers.find(carrier => carrier.id === requestedId);
  if (requestedCarrier) {
    quoteCarrier.textContent = `Selected carrier: ${requestedCarrier.name}`;
    quoteCarrier.hidden = false;
    document.querySelector('.request-hero h1').textContent = 'Get a Transport Quote';
    document.title = 'Get a Transport Quote | Container Junction';
  }
}
