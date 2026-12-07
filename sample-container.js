const sampleId = Number(new URLSearchParams(location.search).get('item'));
const sample = inventory.find(item => item.id === sampleId);
const sampleRoot = document.querySelector('#sample-listing');

if (!sample) {
  sampleRoot.innerHTML = '<h1>Listing unavailable</h1><p><a class="outline" href="/sea-containers/">Browse Containers</a></p>';
} else if (sample.mode === 'Auction') {
  location.replace('/sea-containers/auction/?lot=' + sample.id);
} else {
  const hire = sample.mode === 'Hire';
  const info = window.marketDemo.fixedInfo(sample);
  const browseUrl = '/sea-containers/?mode=' + (hire ? 'Hire' : 'Buy+Now');
  document.title = sample.title + ' | Container Junction';
  sampleRoot.innerHTML = `
    <p><a href="${browseUrl}">← Back to ${hire ? 'Hire' : 'Buy Now'} listings</a></p>
    <p class="sample-notice" role="note"><strong>Sample listing.</strong> This is an example of how a listing looks. It is not a real container, and there is no seller to contact. <a href="${browseUrl}">Browse real listings</a>.</p>
    <div class="sample-listing-grid">
      <div class="sample-listing-photo photo p${sample.image}" role="img" aria-label="Photo of ${sample.title}"></div>
      <article class="sample-listing-panel">
        <p class="sample-label">${sample.mode}</p>
        <h1>${sample.title}</h1>
        <p>${sample.city}, ${sample.state}</p>
        <p class="pricing">${priceText(sample)} <small>${hire ? 'per week' : 'fixed price'}</small></p>
        <dl><dt>Size</dt><dd>${sample.size} ft</dd><dt>Condition</dt><dd>${sample.condition}</dd>${info.kind ? `<dt>Type</dt><dd>${info.kind}</dd>` : ''}${hire ? `<dt>Example minimum hire</dt><dd>${info.hireTerm}</dd>` : ''}</dl>
      </article>
    </div>
    <div class="sample-listing-grid">
      <section class="sample-listing-panel">
        <h2>Container Details</h2>
        <p>${info.description}</p><dl class="auction-specs">${window.marketDemo.specRows(info.specs)}</dl>${window.marketDemo.specChips(info.specs,hire ? 'Hire terms' : 'Sale terms')}${sample.content?.conditionNotes ? `<h3>Condition notes</h3><p>${sample.content.conditionNotes}</p>` : ''}
      </section>
      <section class="sample-listing-panel">
        <h2>Inspection &amp; Pickup</h2>
        <p>${info.pickup}</p>
        <div class="info-actions"><a class="outline" href="/directory/container-transport/">Find Transport</a><a class="outline" href="/directory/container-inspection/">Find an Inspector</a></div>
      </section>
    </div>`;
}
