const contactForm = document.querySelector('#contact-form');
const contactStatus = document.querySelector('#contact-status');
const submitButton = contactForm.querySelector('button');
submitButton.disabled = false;

// Online delivery is OFF unless the owner sets these in market-config.js after the contact-us Edge Function,
// the Turnstile site key and the database flag are all in place. Otherwise the page keeps its download-only behaviour.
const config = window.marketConfig || {};
const online = config.contactUsEnabled === true && Boolean(config.turnstileSiteKey && config.supabaseUrl && config.publishableKey);

let turnstileToken = '';
let turnstileWidget = null;

function downloadEnquiry(fields) {
  const message = [
    'Container Junction — Contact enquiry',
    '',
    'Name: ' + fields.get('name').trim(),
    'Email: ' + fields.get('email').trim(),
    'Topic: ' + fields.get('topic'),
    'Listing or lot reference: ' + (fields.get('reference').trim() || 'None'),
    '',
    fields.get('message').trim()
  ].join('\n');
  const url = URL.createObjectURL(new Blob([message], {type: 'text/plain;charset=utf-8'}));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'container-junction-enquiry.txt';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  contactStatus.textContent = 'Your enquiry file is ready. No message has been sent.';
}

async function sendOnline(fields) {
  if (!turnstileToken) { contactStatus.textContent = 'Please complete the verification check first.'; return; }
  submitButton.disabled = true;
  contactStatus.textContent = 'Sending…';
  try {
    const response = await fetch(config.supabaseUrl.replace(/\/+$/, '') + '/functions/v1/contact-us', {
      method: 'POST',
      headers: {'Content-Type': 'application/json', apikey: config.publishableKey, Authorization: 'Bearer ' + config.publishableKey},
      body: JSON.stringify({
        name: fields.get('name').trim(), email: fields.get('email').trim(), topic: fields.get('topic'),
        reference: fields.get('reference').trim() || null, message: fields.get('message').trim(), turnstileToken
      })
    });
    if (response.ok) {
      contactForm.reset();
      contactStatus.textContent = 'Thanks. We have your message and will reply by email.';
    } else if (response.status === 429) {
      contactStatus.textContent = 'Too many messages from this connection. Please try again later.';
    } else if (response.status === 503) {
      contactStatus.textContent = 'Online contact is not available yet. Please try again later.';
    } else {
      contactStatus.textContent = 'We could not send your message. Please check the form and try again.';
    }
  } catch {
    contactStatus.textContent = 'We could not reach the server. Please try again.';
  } finally {
    turnstileToken = '';
    if (window.turnstile && turnstileWidget !== null) window.turnstile.reset(turnstileWidget);
    submitButton.disabled = false;
  }
}

if (online) {
  document.querySelector('#contact-heading').nextElementSibling.textContent = 'Send us a message and we will reply by email.';
  submitButton.textContent = 'Send Message';
  const holder = document.createElement('div');
  holder.id = 'contact-turnstile';
  submitButton.before(holder);
  const script = document.createElement('script');
  script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
  script.async = true;
  script.onload = () => {
    turnstileWidget = window.turnstile.render(holder, {
      sitekey: config.turnstileSiteKey,
      callback: token => { turnstileToken = token; },
      'expired-callback': () => { turnstileToken = ''; },
      'error-callback': () => { turnstileToken = ''; }
    });
  };
  document.head.append(script);
}

contactForm.addEventListener('submit', event => {
  event.preventDefault();
  const fields = new FormData(contactForm);
  if (online) sendOnline(fields);
  else downloadEnquiry(fields);
});
