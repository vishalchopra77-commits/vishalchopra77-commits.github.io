(() => {
  const directory = '/directory/container-inspection/';
  const request = '/market/request/?channel=Container%20Inspection';
  const states = ['WA', 'NSW', 'VIC', 'QLD', 'SA', 'TAS', 'NT', 'ACT'];
  const services = ['Pre-purchase photo report', 'On-hire / off-hire condition survey', 'Damage and repair assessment', 'Shipping / CSC survey', 'Other'];
  const equipment = ['Standard dry container', 'High cube', 'Refrigerated', 'Open top / flat rack', 'ISO tank', 'Other'];
  const providers = window.marketDemo.visible("inspectors");

  const reviews = window.marketDemo.inspectorReviews;
  const profileLink = provider => directory + 'profile/?inspector=' + provider.id;
  const logo = provider => `<span class="carrier-logo ${provider.color}" aria-hidden="true"><i></i>${provider.mark}</span>`;
  const verifiedBadge = record => record.verified ? '<span class="verified-provider-badge" title="Business details checked by our team"><span aria-hidden="true">✓</span>Verified</span>' : '';
  const credentialRows = record => {
    const esc = value => String(value).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
    const site = /^https?:\/\/[^\s"'<>]+$/i.test(record.website || '') ? `<a href="${esc(record.website)}" rel="nofollow noopener" target="_blank">${esc(record.website.replace(/^https?:\/\//i, ''))}</a>` : '';
    return [['Years trading', record.yearsTrading], ['Licences and accreditations', record.certifications], ['Opening hours', record.hours], ['Languages', record.languages], ['Ports and depots', record.ports]]
      .filter(([, value]) => value).map(([label, value]) => `<div><dt>${label}</dt><dd>${esc(value)}</dd></div>`).join('') + (site ? `<div><dt>Website</dt><dd>${site}</dd></div>` : '');
  };
  
  const badge = provider => !provider.live ? '<span class="sample-badge" title="An example profile, not a real business">Example profile</span>' : (provider.featured ? '<span class="featured-provider-badge"><span aria-hidden="true">★</span>Featured</span>' : '') + verifiedBadge(provider);
  const pills = values => `<div class="carrier-pills">${values.map(value => `<span>${value}</span>`).join('')}</div>`;
  const averageRating = reviews.reduce((total, review) => total + review.rating, 0) / reviews.length;
  const rating = `<span class="carrier-stars" aria-hidden="true">★★★★★</span> <strong>${averageRating.toFixed(1)}</strong> (${reviews.length} sample reviews)`;
  const params = new URLSearchParams(location.search);

  function card(provider) {
    const url = profileLink(provider);
    return `<article class="carrier-card${provider.featured ? ' is-featured' : ''}">
      <div class="carrier-card-top">${logo(provider)}<div><div class="carrier-name-row"><h3><a href="${url}">${provider.name}</a></h3>${badge(provider)}</div>
      <p>${provider.town}, ${provider.state}</p></div>
      <div class="carrier-card-actions"><a class="outline carrier-profile-link" href="${url}">View Profile</a><a class="btn" href="${url}#direct-quote">Get a Quote</a></div></div>
      <div class="carrier-card-description"><p><strong>Coverage</strong> ${provider.coverage}</p></div>
      <div class="carrier-card-specs"><div><strong>Inspection services</strong>${pills(provider.services)}</div><div><strong>Container types</strong>${pills(provider.equipment)}</div><div><strong>Attendance</strong>${pills(provider.attendance)}</div></div>
      <div class="carrier-card-foot"><span>Confirm inspection scope and depot access before booking</span><a href="${url}#inspector-checks">Inspector checks</a></div></article>`;
  }

  function fillSelects(root) {
    for (const [key, values] of Object.entries({states, services, equipment})) {
      for (const select of root.querySelectorAll(`[data-${key}]`)) {
        for (const value of values) select.add(new Option(value, value));
      }
    }
  }

  const filters = document.querySelector('[data-inspection-filters]');
  if (filters) {
    fillSelects(filters);
    const sort = document.querySelector('#carrier-sort');
    const results = document.querySelector('#carrier-results');
    const chips = document.querySelector('#active-carrier-filters');
    const count = document.querySelector('#carrier-count');
    const panel = filters.closest('details');
    const narrow = matchMedia('(max-width: 790px)');
    panel.open = !narrow.matches;
    narrow.addEventListener('change', event => { panel.open = !event.matches; });
    for (const field of filters.querySelectorAll('input, select')) {
      if (params.has(field.name)) field.value = params.get(field.name);
    }
    sort.value = params.get('sort') || '';
    function render() {
      const input = Object.fromEntries(new FormData(filters));
      const matches = providers.filter(provider =>
        true &&
        (!input.state || provider.state === input.state) &&
        (!input.service || provider.services.includes(input.service)) &&
        (!input.equipment || provider.equipment.includes(input.equipment)) &&
        (!input.attendance || provider.attendance.includes(input.attendance)) &&
        `${provider.name} ${provider.town} ${provider.state} ${provider.coverage}`.toLowerCase().includes(input.q.trim().toLowerCase())
      );
      matches.sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)) || (sort.value ? a[sort.value].localeCompare(b[sort.value]) : 0));
      count.textContent = `${matches.length} inspector${matches.length === 1 ? '' : 's'}`;
      results.innerHTML = matches.map(card).join('') || '<div class="empty">No inspectors match these filters.</div>';
      chips.replaceChildren();
      for (const [key, value] of Object.entries(input).filter(([, value]) => value.trim())) {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'tag';
        chip.textContent = key === 'min-rating' ? `${value}★ and up ×` : value + ' ×';
        chip.setAttribute('aria-label', 'Remove ' + value + ' filter');
        chip.addEventListener('click', () => { filters.elements[key].value = ''; render(); filters.elements[key].focus(); });
        chips.append(chip);
      }
      const query = new URLSearchParams(Object.entries({...input, sort: sort.value}).filter(([, value]) => value.trim()));
      history.replaceState(null, '', location.pathname + (query.size ? '?' + query : ''));
    }
    filters.addEventListener('submit', event => event.preventDefault());
    filters.addEventListener('input', render);
    filters.addEventListener('reset', event => {
      event.preventDefault();
      for (const field of filters.querySelectorAll('input, select')) field.value = '';
      sort.value = '';
      render();
    });
    sort.addEventListener('change', render);
    filters.querySelector('.filter-done').addEventListener('click', () => {
      panel.open = false;
      const heading = document.querySelector('#inspection-results-heading');
      heading.tabIndex = -1;
      heading.focus();
    });
    render();
  }

  function quoteForm(provider) {
    return `<form id="direct-quote-form">
      <fieldset data-contact><legend>Your contact details</legend><div class="direct-fields">
        <label>Account type<select name="account" required><option value="">Choose an account type</option><option>Personal</option><option>Business</option></select></label>
        <label data-business hidden>Business name<input name="business" maxlength="120" autocomplete="organization" disabled></label>
        <label>Full name<input name="name" autocomplete="name" maxlength="120" required></label>
        <label>Email<input type="email" name="email" autocomplete="email" maxlength="120" required></label>
        <label>Phone<input type="tel" name="phone" autocomplete="tel" maxlength="40" pattern="[0-9+\\(\\)\\s\\-]{8,20}" title="Enter a phone number, for example 0412 345 678" required></label>
      </div>${provider ? '' : '<button class="btn inspection-step" type="button" data-continue>Continue to Inspection Details</button>'}</fieldset>
      <div class="inspection-job" ${provider ? '' : 'hidden'} data-job>
      <fieldset><legend>Inspection requirements</legend><div class="direct-fields">
        <label>Inspection type<select name="service" data-services required><option value="">Select a service</option></select></label>
        <label data-other hidden>Describe the inspection<input name="other" maxlength="150" disabled></label>
        <label>Intended use<select name="purpose" required><option value="">Select intended use</option><option>Storage or site use</option><option>Buying or bidding</option><option>Shipping</option><option>Hire handover or return</option><option>Damage assessment</option><option>Other / not sure</option></select></label>
        <label>Full depot or site address<input name="address" required maxlength="250" placeholder="Depot, street address, suburb, state and postcode"></label>
        <label>Depot access<select name="access" required><option value="">Select access status</option><option>Access confirmed</option><option>Access needs arranging</option><option>Not sure</option></select></label>
        <label>Report needed by <small>Optional</small><input type="date" name="deadline"></label>
        <label>Listing or lot reference <small>Optional</small><input name="lot" maxlength="120"></label>
      </div></fieldset>
      <fieldset><legend>Container details</legend><div class="direct-fields">
        <label>Container size<select name="size" required><option value="">Select size</option><option>10 ft</option><option>20 ft</option><option>40 ft</option><option>Other / not sure</option></select></label>
        <label>Container type<select name="equipment" data-equipment required><option value="">Select type</option><option>Not sure</option></select></label>
        <label>Number of containers<input type="number" name="quantity" min="1" max="10000" value="1" required></label>
        <label>Container IDs <small>Optional</small><input name="ids" maxlength="250" pattern="([A-Za-z]{4}[0-9]{7}[ ,]*)*" title="Four letters then seven digits, for example ABCU1234567. Separate several with commas." placeholder="e.g. ABCU1234567"></label>
        <label class="direct-wide">Report requirements or known damage <small>Optional</small><textarea name="notes" rows="3" maxlength="1200" placeholder="Include photos needed, damage, loaded or empty status, or special access instructions."></textarea></label>
      </div></fieldset>
      <button class="btn" type="submit">Review Request</button>
      </div>
    </form><section class="inspection-review" data-review hidden><h3 tabindex="-1">Review your inspection request</h3><dl class="profile-specs" data-summary></dl><button class="outline" type="button" data-edit>Edit Request</button> <button class="btn" type="button" data-download>Download Request</button><p role="status" data-status></p></section>`;
  }

  function setupQuote(section, provider) {
    fillSelects(section);
    const form = section.querySelector('form');
    const job = form.querySelector('[data-job]');
    const contact = form.querySelector('[data-contact]');
    const review = section.querySelector('[data-review]');
    const status = review.querySelector('[data-status]');
    const fields = [
      ['account','Account type'], ['business','Business'], ['name','Full name'], ['email','Email'], ['phone','Phone'],
      ['service','Inspection type'], ['other','Other inspection'], ['purpose','Intended use'], ['address','Full depot or site address'], ['access','Depot access'],
      ['deadline','Report needed by'], ['lot','Listing or lot reference'], ['size','Container size'], ['equipment','Container type'],
      ['quantity','Number of containers'], ['ids','Container IDs'], ['notes','Report requirements or known damage']
    ];
    const updateOptional = (field, selector, shown) => {
      form.querySelector(selector).hidden = !shown;
      form.elements[field].disabled = !shown;
      form.elements[field].required = shown;
    };
    form.elements.account.addEventListener('change', () => updateOptional('business', '[data-business]', form.elements.account.value === 'Business'));
    form.elements.service.addEventListener('change', () => updateOptional('other', '[data-other]', form.elements.service.value === 'Other'));
    if (provider) {
      for (const option of [...form.elements.service.options]) {
        if (option.value && option.value !== 'Other' && !provider.services.includes(option.value)) option.remove();
      }
    } else {
      job.querySelectorAll('input, select, textarea, button').forEach(control => { control.disabled = true; });
      form.querySelector('[data-continue]').addEventListener('click', event => {
        if (![...contact.querySelectorAll('input, select')].every(control => control.reportValidity())) return;
        job.hidden = false;
        job.querySelectorAll('input, select, textarea, button').forEach(control => { control.disabled = false; });
        updateOptional('other', '[data-other]', form.elements.service.value === 'Other');
        event.currentTarget.hidden = true;
        form.elements.service.focus();
      });
    }
    const lot = inventory.find(item => item.mode === 'Auction' && String(item.id) === params.get('auctionLot'));
    if (lot) {
      form.elements.lot.value = lot.title + ' · ' + lot.city + ', ' + lot.state;
      form.elements.size.value = lot.size + ' ft';
      form.elements.purpose.value = 'Buying or bidding';
      form.elements.service.value = services[0];
      if (lot.title.toLowerCase().includes('high cube')) form.elements.equipment.value = 'High cube';
    }

    let rows = [];
    form.addEventListener('submit', event => {
      event.preventDefault();
      if (job.hidden) { form.querySelector('[data-continue]').click(); return; }
      const values = new FormData(form);
      rows = fields.map(([key, label]) => [label, values.get(key)?.trim()]).filter(([, value]) => value);
      if (provider) rows.unshift(['Inspector', provider.name + '']);
      const summary = review.querySelector('[data-summary]');
      summary.replaceChildren(...rows.map(([label, value]) => {
        const group = document.createElement('div');
        const term = document.createElement('dt');
        const detail = document.createElement('dd');
        term.textContent = label;
        detail.textContent = value;
        group.append(term, detail);
        return group;
      }));
      form.hidden = true;
      review.hidden = false;
      status.textContent = '';
      review.querySelector('h3').focus();
    });
    review.querySelector('[data-edit]').addEventListener('click', () => {
      review.hidden = true;
      form.hidden = false;
      form.elements.account.focus();
    });
    review.querySelector('[data-download]').addEventListener('click', () => {
      const summary = ['Container Junction — Inspection Request', '', ...rows.map(([label, value]) => label + ': ' + value)].join('\n');
      const url = URL.createObjectURL(new Blob([summary], {type: 'text/plain;charset=utf-8'}));
      const link = document.createElement('a');
      link.href = url;
      link.download = 'container-inspection-request.txt';
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      status.textContent = 'Your request is ready to share. No enquiry has been sent.';
    });
  }

  const quotePage = document.querySelector('#inspection-request');
  if (quotePage) {
    quotePage.innerHTML = '<h2>Start with your contact details</h2><p>This preview lets you review and download a request to share with inspectors. It does not create an account or send an enquiry.</p>' + quoteForm();
    setupQuote(quotePage);
  }

  const profile = document.querySelector('#inspection-profile');
  if (profile) {
    const provider = providers.find(item => item.id === (params.get('inspector') || providers[0]?.id));
    if (!provider) {
      profile.innerHTML = `<section class="wrap section"><h1>Inspector profile unavailable</h1><a class="btn" href="${directory}">Browse Inspectors</a></section>`;
      return;
    }
    document.title = provider.name + ' | Container Junction';
    const photos = window.marketDemo.directoryGallery('inspectors',provider);
    const tabs = [['overview','Overview'],['gallery','Gallery'],['inspector-checks','Inspector Checks'],['direct-quote','Get a Quote']].filter(([id])=>(id!=='gallery'||photos.length)&&(id!=='reviews'||!provider.live));
    const heading = (id, title) => `<div class="profile-heading-row"><h2 id="${id}">${title}</h2><a class="profile-top-link inspection-up" href="#profile-top" aria-label="Back to top">↑</a></div>`;
    profile.innerHTML = `
      <div class="wrap profile-breadcrumb"><a href="${directory}">Container Inspection Directory</a></div>
      <section class="wrap profile-heading"><div class="profile-banner inspection-photo inspection-photo-${provider.photo}" aria-hidden="true"></div>
      ${provider.live ? '' : `<p class="wrap sample-notice" role="note"><strong>Example profile.</strong> This is not a real business. Requests made on this page are not sent to anyone. <a href="${directory}">Browse providers</a>.</p>`}
      <div class="profile-identity">${logo(provider)}<div><div class="carrier-name-row">${badge(provider)}</div><h1>${provider.name}</h1><p>${provider.coverage}</p>${provider.live?'':`<a href="#reviews" class="profile-review-link">${rating}</a>`}</div><a class="btn profile-primary-quote" href="#direct-quote">Get a Quote</a></div></section>
      <nav class="wrap profile-sections" aria-label="Profile sections">${tabs.map(([id,title]) => `<a href="#${id}">${title}</a>`).join('')}</nav>
      <div class="wrap profile-layout"><div class="profile-content">
      <section aria-labelledby="overview">${heading('overview','Overview')}<div class="profile-about"><h3>About ${provider.name}</h3><p>${provider.content?.description || `This inspection business serves ${provider.coverage}.`}</p><p>For pre-purchase work, ask for the exact container number, dated photos, visible defects and anything the inspector could not access. For a hire handover, specify whether you need an on-hire report, off-hire report or both.</p></div>
      <dl class="profile-specs"><div><dt>Inspection services</dt><dd>${provider.services.join(', ')}</dd></div><div><dt>Container types</dt><dd>${provider.equipment.join(', ')}</dd></div><div><dt>Attendance</dt><dd>${provider.attendance.join(', ')}</dd></div>${credentialRows(provider)}<div><dt>Pricing</dt><dd>Request an itemised quote covering the visit, report and any depot handling charges.</dd></div></dl></section>
      <section aria-labelledby="gallery"${photos.length?'':' hidden'}>${heading('gallery','Inspection gallery')}<p>Photos of container areas covered in a condition report.</p>
      <div class="profile-gallery"><div class="profile-gallery-stage"><div class="gallery-main inspection-photo" role="img"></div><div class="gallery-controls"><button class="outline" type="button" data-photo-step="-1">Previous</button><p aria-live="polite" data-caption></p><button class="outline" type="button" data-photo-step="1">Next</button></div></div>
      <div class="gallery-thumbs">${photos.map((photo,index) => `<button type="button" class="inspection-photo" data-photo="${index}" aria-label="${photo.label || 'Photo '+(index+1)}" aria-pressed="false"></button>`).join('')}</div></div></section>
      <section aria-labelledby="example-job" hidden>${heading('example-job','Example inspection job')}<div class="profile-example"><p>${provider.example}</p><details><summary>What’s in a sample report?</summary><ul><li>Container ID, size, type and inspection date</li><li>Photos and notes on accessible doors, seals, interior, floor and exterior</li><li>Visible dents, corrosion, holes or prior repairs</li><li>Access limitations and recommended follow-up</li></ul></details></div></section>
      <section aria-labelledby="inspector-checks">${heading('inspector-checks','Inspector checks')}<dl class="profile-specs">
      <div><dt>Credentials and insurance</dt><dd>Ask who will attend and confirm their relevant qualifications and insurance.</dd></div><div><dt>Depot access</dt><dd>Confirm the depot will make the specific unit accessible and ask about handling fees.</dd></div><div><dt>Reporting</dt><dd>Confirm photo coverage, turnaround and any inspection limits.</dd></div><div><dt>Shipping / CSC</dt><dd>Ask who is authorised to carry out the required examination and what documentation you will receive.</dd></div></dl></section>
      <section aria-labelledby="reviews" hidden>${heading('reviews','Reviews')}<p>${rating}. These are illustrative reviews.</p><label class="inspection-review-filter">Filter reviews<select data-rating><option value="">All star ratings</option><option value="5">5 stars</option><option value="4">4 stars</option></select></label><div data-reviews></div></section>
      <section class="direct-quote" aria-labelledby="direct-quote" data-direct-quote>${heading('direct-quote','Get a Quote from ' + provider.name)}<p>Preview a direct request for this inspector. You can download your request to share. No enquiry will be sent.</p>${quoteForm(provider)}</section>
      <section class="profile-quote profile-quote-bottom"><h2>Get Multiple Quotes</h2><p>Prepare one inspection request to compare providers.</p><a class="btn" href="${request}">Post Your Request</a></section>
      </div><aside class="profile-aside">
      <section class="profile-single-quote"><h2>Get a Quote from ${provider.name}</h2><p>Prepare a direct inspection request.</p><a class="outline carrier-profile-link" href="#direct-quote">Get a Quote</a></section>
      <div class="profile-quote"><h2>Get Quotes from Multiple Inspectors</h2><p>Tell us where the container is and what you’d like checked so inspectors can quote on the same job.</p><a class="btn" href="${request}">Post Your Request</a></div>
      <a class="outline" href="${directory}">Browse Other Inspectors</a></aside></div>`;
    const quoteSection = profile.querySelector('[data-direct-quote]');
    if (provider.live) {
      // A live provider receives requests through the member inbox, not the sample preview form.
      quoteSection.querySelector('form')?.remove();
      const note = quoteSection.querySelector('p');
      note.textContent = 'Send your request to ' + provider.name + ' through your Container Junction account. Your contact details stay private unless you choose to share them.';
      const link = document.createElement('a');
      link.className = 'btn';
      link.textContent = 'Request a Quote';
      link.href = '/market/request/?channel=' + encodeURIComponent('Container Inspection') + '&provider=' + encodeURIComponent(provider.id);
      quoteSection.append(link);
    } else setupQuote(quoteSection, provider);
    let activePhoto = 0;
    const image = profile.querySelector('.gallery-main');
    const caption = profile.querySelector('[data-caption]');
    const thumbs = profile.querySelectorAll('[data-photo]');
    thumbs.forEach((button,index)=>window.marketDemo.showDirectoryPhoto(button,photos[index],'inspection-photo-'));
    function showPhoto(index) {
      activePhoto = (index + photos.length) % photos.length;
      image.className = 'gallery-main inspection-photo';
      window.marketDemo.showDirectoryPhoto(image,photos[activePhoto],'inspection-photo-');
      image.setAttribute('aria-label', photos[activePhoto].label || 'Photo '+(activePhoto+1));
      caption.textContent = (activePhoto + 1) + ' of ' + photos.length + ' · ' + (photos[activePhoto].label || 'Photo '+(activePhoto+1));
      thumbs.forEach(button => button.setAttribute('aria-pressed', String(Number(button.dataset.photo) === activePhoto)));
    }
    thumbs.forEach(button => button.addEventListener('click', () => showPhoto(Number(button.dataset.photo))));
    profile.querySelectorAll('[data-photo-step]').forEach(button => button.addEventListener('click', () => showPhoto(activePhoto + Number(button.dataset.photoStep))));
    if(photos.length) {
      showPhoto(activePhoto);
      const cover=profile.querySelector('.profile-banner');
      cover.className='profile-banner inspection-photo';
      window.marketDemo.showDirectoryPhoto(cover,photos[0],'inspection-photo-');
    } else if(provider.live) profile.querySelector('.profile-banner').hidden=true;
    const ratingFilter = profile.querySelector('[data-rating]');
    const reviewList = profile.querySelector('[data-reviews]');
    function renderReviews() {
      reviewList.innerHTML = reviews.filter(review => !ratingFilter.value || review.rating === Number(ratingFilter.value)).map(review =>
        `<article class="inspection-review-card"><strong>${review.initial} · Sample customer</strong><p><span class="carrier-stars" role="img" aria-label="${review.rating} out of 5 stars">${'★'.repeat(review.rating)}${'☆'.repeat(5 - review.rating)}</span> · ${review.type}</p><p>${review.quote}</p></article>`
      ).join('');
    }
    ratingFilter.addEventListener('change', renderReviews);
    renderReviews();
    const links = [...profile.querySelectorAll('.profile-sections a')];
    function updateTabs() {
      const active = links.find(link => link.hash === location.hash) || links[0];
      links.forEach(link => {
        if (link === active) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    }
    addEventListener('hashchange', updateTabs);
    updateTabs();
    if (location.hash) requestAnimationFrame(() => document.getElementById(location.hash.slice(1))?.scrollIntoView());
  }
})();
