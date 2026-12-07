// Public reviews section for listing pages and directory profile pages. Self-contained: reads the page address to find what is being reviewed,
// loads approved reviews from the database (public_reviews) and lets signed-in members report one. Writing a review happens in the account area.
(() => {
  const config = window.marketConfig;
  if (!config?.supabaseUrl || !config.publishableKey) return;
  // Star ratings on cards (listing and directory lists): finds cards by their links, asks for the average of approved reviews, shows it only when there is one.
  const cardKinds = [['listing', /^\/market\/listing\/\?id=([0-9a-f-]{36})/i], ['carriers', /profile\/\?carrier=([A-Za-z0-9_-]{1,80})/], ['brokers', /profile\/\?broker=([A-Za-z0-9_-]{1,80})/], ['inspectors', /profile\/\?inspector=([A-Za-z0-9_-]{1,80})/]];
  // Lapse expired provider verifications (idempotent; at most once an hour per browser). pg_cron is not enabled, so pages do this.
  try {
    if (Date.now() - Number(localStorage.getItem('cj-verif-refresh') || 0) > 3600000) {
      localStorage.setItem('cj-verif-refresh', String(Date.now()));
      fetch(config.supabaseUrl + '/rest/v1/rpc/refresh_verification_status', {method: 'POST', headers: {apikey: config.publishableKey, authorization: 'Bearer ' + config.publishableKey, 'content-type': 'application/json'}, body: '{}'}).catch(() => {});
    }
  } catch {}
  let cardTimer = 0;
  const scanCards = async () => {
    const wanted = new Map();
    for (const card of document.querySelectorAll('article:not([data-cj-rated])')) {
      for (const link of card.querySelectorAll('a[href]')) {
        const href = link.getAttribute('href') || '';
        const hit = cardKinds.map(([k, re]) => [k, href.match(re)]).find(([, m]) => m);
        if (!hit) continue;
        card.dataset.cjRated = '1';
        const list = wanted.get(hit[0]) || wanted.set(hit[0], []).get(hit[0]);
        list.push([card, hit[1][1]]);
        break;
      }
    }
    for (const [k, entries] of wanted) {
      try {
        const response = await fetch(config.supabaseUrl + '/rest/v1/rpc/public_review_stats', {
          method: 'POST', headers: {apikey: config.publishableKey, authorization: 'Bearer ' + config.publishableKey, 'content-type': 'application/json'},
          body: JSON.stringify({p_kind: k, p_ids: [...new Set(entries.map(([, id]) => id))]})
        });
        if (!response.ok) continue;
        const stats = new Map((await response.json()).map(row => [row.target_id, row]));
        for (const [card, id] of entries) {
          const row = stats.get(id);
          const heading = card.querySelector('h2, h3');
          if (!row || !heading || card.querySelector('.cj-card-rating')) continue;
          const holder = heading.closest('.carrier-name-row') || heading;
          const line = document.createElement('p');
          line.className = 'cj-card-rating';
          line.innerHTML = `<span style="color:#d98a00;letter-spacing:1px" role="img" aria-label="${row.average} out of 5 stars">${'★'.repeat(Math.round(row.average))}${'☆'.repeat(5 - Math.round(row.average))}</span> <small>${Number(row.average).toFixed(1)} (${row.review_count} review${row.review_count === 1 ? '' : 's'})</small>`;
          line.style.margin = '.2rem 0';
          holder.insertAdjacentElement('afterend', line);
        }
      } catch {}
    }
  };
  const queueScan = () => { clearTimeout(cardTimer); cardTimer = setTimeout(scanCards, 400); };
  const watchCards = () => { queueScan(); new MutationObserver(queueScan).observe(document.body, {childList: true, subtree: true}); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watchCards); else watchCards();

  const path = location.pathname;
  const params = new URLSearchParams(location.search);
  let kind = '', target = '';
  if (path.startsWith('/market/listing')) { kind = 'listing'; target = params.get('id') || ''; if (!/^[0-9a-f-]{36}$/i.test(target)) return; }
  else if (path.startsWith('/directory/container-transport/profile')) { kind = 'carriers'; target = params.get('carrier') || ''; }
  else if (path.startsWith('/directory/customs-brokers/profile')) { kind = 'brokers'; target = params.get('broker') || ''; }
  else if (path.startsWith('/directory/container-inspection/profile')) { kind = 'inspectors'; target = params.get('inspector') || ''; }
  if (!kind || !/^[A-Za-z0-9_-]{1,80}$/.test(target)) return;

  const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const stars = n => `<span class="review-stars" role="img" aria-label="${Number(n)} out of 5 stars">${'★'.repeat(Math.round(n))}${'☆'.repeat(5 - Math.round(n))}</span>`;
  const when = value => new Intl.DateTimeFormat('en-AU', {dateStyle: 'medium'}).format(new Date(value));
  const token = () => {
    try {
      const ref = new URL(config.supabaseUrl).hostname.split('.')[0];
      const session = JSON.parse(localStorage.getItem(`sb-${ref}-auth-token`) || 'null');
      return session?.access_token && (!session.expires_at || session.expires_at * 1000 > Date.now()) ? session.access_token : null;
    } catch { return null; }
  };
  const rpc = (name, body, bearer) => fetch(config.supabaseUrl + '/rest/v1/rpc/' + name, {
    method: 'POST', headers: {apikey: config.publishableKey, authorization: 'Bearer ' + (bearer || config.publishableKey), 'content-type': 'application/json'}, body: JSON.stringify(body)
  });
  const title = () => (document.querySelector('main h1')?.textContent || '').trim();
  const writeHref = () => `/account/?view=reviews&kind=${kind}&target=${encodeURIComponent(target)}&name=${encodeURIComponent(title().slice(0, 100))}`;
  const reasons = [['spam', 'Spam'], ['offensive', 'Offensive or abusive'], ['fake', 'Fake or conflict of interest'], ['personal_info', 'Contains personal information'], ['other', 'Other policy issue']];

  const render = (section, data) => {
    const reviews = data?.reviews || [];
    const summary = data?.count
      ? `<p class="cj-review-summary">${stars(data.average)} <strong>${Number(data.average).toFixed(1)}</strong> out of 5 · ${data.count} review${data.count === 1 ? '' : 's'}</p>`
      : '<p class="cj-review-summary">No reviews yet.</p>';
    section.innerHTML = `<h2>Reviews</h2>${summary}
      <p><a class="outline" href="${writeHref()}">Write a review</a> <small>Reviews are checked by our team before they appear. Please share your own genuine experience.</small></p>
      <div class="cj-review-list">${reviews.map(item => `<article class="cj-review">
        <header>${stars(item.rating)}${item.title ? ` <strong>${esc(item.title)}</strong>` : ''}</header>
        <p class="cj-review-meta">${esc(item.reviewer)} · ${esc(when(item.created_at))}${item.verified ? ' · <span class="cj-review-badge">Contacted the seller</span>' : ''}</p>
        <p>${esc(item.body)}</p>
        ${item.reply ? `<p class="cj-review-reply"><strong>Reply from the owner:</strong> ${esc(item.reply)}</p>` : ''}
        <details class="cj-review-report"><summary>Report this review</summary>
          <form data-report="${esc(item.id)}"><label>Reason <select name="reason">${reasons.map(([value, label]) => `<option value="${value}">${label}</option>`).join('')}</select></label>
          <label>Note (optional) <input name="note" maxlength="500"></label>
          <button class="outline" type="submit">Send report</button> <small class="cj-report-msg" role="status"></small></form></details>
      </article>`).join('')}</div>`;
    for (const form of section.querySelectorAll('[data-report]')) {
      form.addEventListener('submit', async event => {
        event.preventDefault();
        const message = form.querySelector('.cj-report-msg');
        const bearer = token();
        if (!bearer) { location.assign('/account/'); return; }
        message.textContent = 'Sending…';
        try {
          const response = await rpc('report_review', {p_id: form.dataset.report, p_reason: form.reason.value, p_note: form.note.value.trim() || null}, bearer);
          message.textContent = response.ok ? 'Thank you. Our team will look at it.' : (await response.json().catch(() => ({}))).message || 'Could not send the report.';
          if (response.ok) form.querySelector('button').disabled = true;
        } catch { message.textContent = 'Could not send the report.'; }
      });
    }
  };

  const start = async () => {
    const style = document.createElement('style');
    style.textContent = `.cj-reviews { width: min(1180px, calc(100% - 2rem)); margin: 2.5rem auto; box-sizing: border-box; clear: both; overflow-wrap: anywhere; }
.cj-reviews h2 { margin: 0 0 .5rem; }
.cj-review-summary { margin: .25rem 0 .75rem; font-size: 1.05rem; }
.cj-review-list { display: grid; gap: 1rem; margin-top: 1rem; }
.cj-review { background: #fff; border: 1px solid #d9e3e8; border-radius: 10px; padding: 1rem 1.1rem; }
.cj-review p { margin: .35rem 0; }
.cj-review-meta { color: #4a5c66; font-size: .88rem; }
.cj-review-badge { background: #e3f0f6; color: #075777; border-radius: 999px; padding: 1px 8px; font-size: .78rem; font-weight: 700; }
.cj-review-reply { background: #f1f6f9; border-left: 3px solid #075777; padding: .5rem .75rem; border-radius: 4px; }
.cj-review-report { margin-top: .5rem; font-size: .88rem; }
.cj-review-report summary { cursor: pointer; color: #4a5c66; }
.cj-review-report form { display: grid; gap: .5rem; margin-top: .5rem; max-width: 420px; }
.review-stars { color: #d98a00; letter-spacing: 1px; }
`;
    document.head.appendChild(style);
    const section = document.createElement('section');
    section.id = 'cj-reviews'; section.className = 'cj-reviews'; section.setAttribute('aria-live', 'polite');
    (document.querySelector('main') || document.body).appendChild(section);
    try {
      const response = await rpc('public_reviews', {p_kind: kind, p_target: target});
      if (!response.ok) { section.remove(); return; }
      render(section, await response.json());
    } catch { section.remove(); }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
