const auctionList = '/sea-containers/?mode=Auction';
const listing = document.querySelector('#auction-listing');
const selectedLot = new URLSearchParams(location.search).get('lot') || '2';
const auctionItem = inventory.find(item => item.mode === 'Auction' && String(item.id) === selectedLot);

if (!auctionItem) {
  listing.innerHTML = `<div class="wrap section"><h1>Auction lot unavailable</h1><a class="btn" href="${auctionList}">Browse Auctions</a></div>`;
} else {
  const lot = window.marketDemo.auctionInfo(auctionItem);
  const photos = auctionPhotos[auctionItem.id];
  const sections = [
    ['auction-details', 'Container Details'],
    ['auction-seller', 'Seller Details'],
    ['auction-collection', 'Inspection & Pickup'],
    ['auction-history', 'Bid History']
  ];
  const sectionTitle = (id, title) => `<div class="auction-section-heading"><h2 id="${id}-heading">${title}</h2><a href="#auction-top" class="auction-back-top" aria-label="Back to top">↑</a></div>`;
  const minimumBid = auctionItem.price + (lot.steps.length ? lot.increment : 0);
  const transportParams = new URLSearchParams({ auctionLot: selectedLot });
  const startingTime = auctionTime(auctionItem, auctionItem.startsAt);
  const closingTime = auctionTime(auctionItem, auctionItem.closesAt);
  document.title = `${auctionItem.title} Auction | Container Junction`;
  listing.innerHTML = `
  <div class="wrap auction-wrap" id="auction-top">
    <nav class="auction-crumb" aria-label="Breadcrumb"><a href="/">Home</a><span aria-hidden="true">/</span><a href="${auctionList}">Auctions</a><span aria-hidden="true">/</span><span>Lot ${auctionLotNumber(auctionItem.id)}</span></nav>
    <header class="auction-header"><div><div class="auction-labels"><span class="tag auction">Auction</span><span class="tag">Sample listing</span><a class="tag auction-seller-link" href="#auction-seller">${lot.seller.type}</a></div><h1>${auctionItem.title}</h1><p>${auctionItem.city}, ${auctionItem.state} · ${auctionItem.condition} · Lot ${auctionLotNumber(auctionItem.id)}</p></div><a class="outline" href="${auctionList}">Browse Auctions</a></header>
    <div class="auction-grid">
      <section aria-label="Container photos" class="auction-gallery">
        <div id="auction-photo" class="auction-image" role="img"></div>
        <div class="auction-activity" aria-label="Sample listing activity"><span><strong>${lot.activity.views}</strong> sample views</span><span><strong>${lot.activity.watchers}</strong> sample watchers</span></div>
        <div class="auction-gallery-footer"><p id="auction-caption" aria-live="polite"></p><div class="auction-gallery-nav"><button type="button" class="outline" data-auction-step="-1" aria-label="Previous photo">Previous</button><button type="button" class="outline" data-auction-step="1" aria-label="Next photo">Next</button></div></div>
        <div class="auction-thumbs">${photos.map(([style, label], index) => `<button type="button" class="${style}" data-auction-photo="${index}" aria-label="${label}" aria-pressed="false"></button>`).join('')}</div>
      </section>
      <aside class="auction-bid" aria-labelledby="bid-heading">
        <h2 id="bid-heading">${lot.steps.length ? 'Current example bid' : 'Opening bid'}</h2><p class="auction-price">${priceText(auctionItem)}</p>${auctionClock(auctionItem)}
        <div class="auction-reserve"><strong>${lot.reserve.status}</strong><p>${lot.reserve.disclosedAmount ? `Published reserve: ${priceText({price: lot.reserve.disclosedAmount})}` : 'The seller has set no minimum sale price.'}</p></div>
        <dl><div><dt>Seller</dt><dd><a class="auction-seller-link" href="#auction-seller">${auctionItem.sellerName}</a></dd></div><div><dt>Starts</dt><dd><time datetime="${auctionItem.startsAt}">${startingTime}</time></dd></div><div><dt>Closes</dt><dd>${closingTime}</dd></div><div><dt>Bid increment</dt><dd>${priceText({price:lot.increment})}</dd></div><div><dt>Pickup</dt><dd>${auctionItem.city}, ${auctionItem.state}</dd></div></dl>
        <form id="auction-bid-preview"><label>Your bid (AUD)<input name="amount" type="number" min="${minimumBid}" step="${lot.increment}" required inputmode="numeric" placeholder="${minimumBid}"></label><p>Minimum next bid: ${priceText({price:minimumBid})}</p><p>Check the seller’s payment, GST and loading terms before bidding. Request a transport quote separately.</p><button class="btn" type="submit">Preview Bid</button><p id="auction-bid-note" role="status" hidden></p></form>
        <div class="auction-buyer-actions"><button type="button" class="outline" id="auction-watch" aria-pressed="false">Watch Lot</button><button type="button" class="outline auction-reminder-button" data-reminder-lot="${auctionItem.id}">Remind Me</button></div><p id="auction-watch-status" role="status" hidden></p>
        <p class="auction-disclosure">Illustrative lot. This page does not accept live bids or payments.</p>
      </aside>
    </div>
    <div class="auction-detail-layout">
    <div class="auction-detail-column">
      <nav class="auction-sections" aria-label="Listing sections">${sections.map(([id, title]) => `<a href="#${id}">${title}</a>`).join('')}</nav>
      <section id="auction-details" aria-labelledby="auction-details-heading">${sectionTitle('auction-details', 'Container Details')}<p>${lot.description}</p><dl class="auction-specs"><div><dt>Size</dt><dd>${auctionItem.size} ft</dd></div><div><dt>Type</dt><dd>${lot.type}</dd></div><div><dt>Condition</dt><dd>${auctionItem.condition}</dd></div><div><dt>Colour</dt><dd>${lot.finish}</dd></div><div><dt>Location</dt><dd>${auctionItem.city}, ${auctionItem.state}</dd></div>${window.marketDemo.specRows(lot.specs)}</dl>${window.marketDemo.specChips(lot.specs,'Auction terms')}<h3>Condition notes</h3><p>${lot.condition}</p></section>
      <section id="auction-seller" aria-labelledby="auction-seller-heading">${sectionTitle('auction-seller', 'Seller Details')}
        <div class="auction-seller-panel">
          <span class="tag">${lot.seller.type}</span><h3>${auctionItem.sellerName}</h3><p>${lot.seller.location} · Sample seller</p><p>${lot.seller.about}</p>
          <h4>What the seller handles</h4><p>The seller is responsible for their listing, photos and condition description, authority to sell, auction terms, payment instructions, and handover. Contact the seller about inspection access, pickup and any issue with the container.</p>
          <p>Container Junction provides the listing platform. The seller and buyer deal directly, and applicable consumer rights still apply.</p>
        </div></section>
      <section id="auction-collection" aria-labelledby="auction-collection-heading">${sectionTitle('auction-collection', 'Inspection & Pickup')}<p>${lot.pickup}</p><p>For delivery, ask a carrier about transport, unloading and site placement. <a href="/directory/container-transport/">Browse container transport providers</a>.</p><a class="btn" href="/market/request/?channel=Container%20Transport&lot=${encodeURIComponent(selectedLot)}">Get Transport Quotes</a> <a class="outline" href="/market/request/?channel=Container%20Inspection&lot=${encodeURIComponent(selectedLot)}">Request an Inspection</a></section>
      <section id="auction-history" aria-labelledby="auction-history-heading">${sectionTitle('auction-history', 'Bid History')}${lot.steps.length ? `<p>Illustrative bids for this sample auction.</p><table><thead><tr><th scope="col">Bid</th><th scope="col">Bid amount</th></tr></thead><tbody>${[...lot.steps].reverse().map((offset, index) => `<tr><td>${["1st", "2nd", "3rd"][index] || (index + 1) + "th"} Bid</td><td>${priceText({price: auctionItem.price - offset})}</td></tr>`).join('')}</tbody></table>` : '<p>No bids yet.</p>'}</section>
    </div>
    <aside class="auction-directory" aria-labelledby="auction-directory-heading">
      <h2 id="auction-directory-heading">Container Junction Directory</h2>
      <p>Browse providers or post a project to request quotes for the service you need.</p>
      <div class="auction-directory-cards">
        <article class="auction-directory-card">
          <div class="auction-directory-photo transport" aria-hidden="true"></div>
          <div class="auction-directory-copy"><h3>Container Transport</h3><p>Arrange pickup, delivery and placement for this container.</p>
          <a class="btn" href="/market/request/?channel=Container%20Transport&lot=${encodeURIComponent(selectedLot)}">Post a Transport Project</a>
          <a class="auction-directory-link" href="/directory/container-transport/">Browse Carriers</a></div>
        </article>
        <article class="auction-directory-card">
          <div class="auction-directory-photo inspection" aria-hidden="true"></div>
          <div class="auction-directory-copy"><h3>Container Inspection</h3><p>Request a condition report and photos before you bid or buy.</p>
          <a class="btn" href="/market/request/?channel=Container%20Inspection&lot=${encodeURIComponent(selectedLot)}">Post an Inspection Project</a>
          <a class="auction-directory-link" href="/directory/container-inspection/">Browse Inspectors</a></div>
        </article>
        <article class="auction-directory-card">
          <div class="auction-directory-photo brokers" aria-hidden="true"></div>
          <div class="auction-directory-copy"><h3>Customs Brokers</h3><p>Get help with import paperwork and customs clearance.</p>
          <a class="btn" href="/market/request/?channel=Customs%20Brokers&lot=${encodeURIComponent(selectedLot)}">Post a Customs Project</a>
          <a class="auction-directory-link" href="/directory/customs-brokers/">Browse Customs Brokers</a></div>
        </article>
      </div>
    </aside>
    </div>
  </div>`;
  const sectionLinks = [...listing.querySelectorAll('.auction-sections a')];
  function updateSectionTabs() {
    const active = sectionLinks.find(link => link.hash === location.hash) || sectionLinks[0];
    for (const link of sectionLinks) {
      if (link === active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  }
  addEventListener('hashchange', updateSectionTabs);
  updateSectionTabs();
  if (location.hash) requestAnimationFrame(() => document.getElementById(location.hash.slice(1))?.scrollIntoView());

  const watchButton = listing.querySelector('#auction-watch');
  const watchStatus = listing.querySelector('#auction-watch-status');
  const watchKey = `container-junction:watch:${auctionItem.id}`;
  let watching = false;
  try { watching = localStorage.getItem(watchKey) === 'yes'; } catch {}
  function renderWatch() {
    watchButton.setAttribute('aria-pressed', String(watching));
    watchButton.textContent = watching ? 'Watching Lot' : 'Watch Lot';
  }
  watchButton.addEventListener('click', () => {
    watching = !watching;
    try {
      if (watching) localStorage.setItem(watchKey, 'yes');
      else localStorage.removeItem(watchKey);
      watchStatus.textContent = watching ? 'Added to your watch list on this device.' : 'Removed from your watch list on this device.';
    } catch {
      watchStatus.textContent = watching ? 'You’re watching this lot for this visit.' : 'You’re no longer watching this lot.';
    }
    watchStatus.hidden = false;
    renderWatch();
  });
  renderWatch();

  const image = document.querySelector('#auction-photo');
  const caption = document.querySelector('#auction-caption');
  const thumbs = document.querySelectorAll('[data-auction-photo]');
  let active = 0;
  function showImage(index) {
    active = (index + photos.length) % photos.length;
    const [style, label] = photos[active];
    image.className = `auction-image ${style}`;
    image.setAttribute('aria-label', label);
    caption.textContent = `${active + 1} of ${photos.length} · ${label}`;
    for (const thumb of thumbs) thumb.setAttribute('aria-pressed', String(Number(thumb.dataset.auctionPhoto) === active));
  }
  for (const thumb of thumbs) thumb.addEventListener('click', () => showImage(Number(thumb.dataset.auctionPhoto)));
  for (const button of document.querySelectorAll('[data-auction-step]')) button.addEventListener('click', () => showImage(active + Number(button.dataset.auctionStep)));
  showImage(0);
  const bidForm = document.querySelector('#auction-bid-preview');
  const note = document.querySelector('#auction-bid-note');
  startAuctionClocks();
  bidForm.addEventListener('input', () => { note.hidden = true; });
  bidForm.addEventListener('submit', event => {
    event.preventDefault();
    if (Date.now() < Date.parse(auctionItem.startsAt) || Date.now() >= Date.parse(auctionItem.closesAt)) return;
    note.textContent = `Bid preview: ${priceText({price:bidForm.elements.amount.valueAsNumber})}. No bid was submitted.`;
    note.hidden = false;
  });
}
