const reminderZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
const reminderDateFormat = new Intl.DateTimeFormat('en-AU', {dateStyle: 'medium', timeStyle: 'short'});
const formatReminderTime = date => reminderDateFormat.format(date);

function openAuctionReminder(item) {
  const auction = item.mode === 'Auction';
  const closeAt = auction ? Date.parse(item.closesAt) : Infinity;
  if (Date.now() >= closeAt) return;
  dialogContent.innerHTML = `
    <h2>${auction ? 'Set two auction reminders' : 'Set listing reminders'}</h2>
    <p>${escapeCard(item.title)} · ${escapeCard(item.city)}, ${escapeCard(item.state)}</p>
    <p>${auction ? 'We suggest one reminder the day before and another an hour before bidding closes.' : 'Choose when you’d like a reminder to revisit this listing.'} Remove the second if you only want one.</p>
    <p>Times use your device’s timezone (${reminderZone}).${auction ? ` The auction closes ${formatReminderTime(new Date(closeAt))} in that timezone.` : ''}</p>
    <form id="auction-reminder-form" method="post">
      <label>Mobile number<input type="tel" name="mobile" autocomplete="tel" required placeholder="04xx xxx xxx"></label>
      <div id="auction-reminder-times"></div>
      <button type="button" class="outline" id="add-auction-reminder">Add Another Date &amp; Time</button>
      <label class="reminder-consent"><input type="checkbox" name="consent" checked required> I’d like SMS reminders for this ${auction ? 'auction' : 'listing'}.</label>
      <p class="reminder-preview-note">Preview only. Your mobile number and reminder times are not sent or saved.</p>
      <button type="submit" class="btn">Preview Reminders</button>
      <div id="auction-reminder-review" class="reminder-review" role="status" hidden></div>
    </form>`;

  const form = document.querySelector('#auction-reminder-form');
  const mobile = form.elements.mobile;
  const dates = document.querySelector('#auction-reminder-times');
  const review = document.querySelector('#auction-reminder-review');
  const addButton = document.querySelector('#add-auction-reminder');

  function updateRows() {
    const rows = [...dates.children];
    rows.forEach((row, index) => {
      row.querySelector('label span').textContent = `Reminder ${index + 1} date & time`;
      const remove = row.querySelector('button');
      remove.hidden = index === 0;
      remove.setAttribute('aria-label', `Remove reminder ${index + 1}`);
    });
  }

  function addRow(focus) {
    const row = document.createElement('div');
    row.className = 'reminder-date-row';
    row.innerHTML = '<label><span></span><input type="datetime-local" name="reminder-time" required></label><button class="outline" type="button">Remove</button>';
    dates.append(row);
    row.querySelector('button').addEventListener('click', () => {
      row.remove();
      updateRows();
      for (const field of dates.querySelectorAll('input')) field.setCustomValidity('');
      review.hidden = true;
      addButton.focus();
    });
    updateRows();
    if (focus) row.querySelector('input').focus();
  }

  addRow(false);
  addRow(false);
  addButton.addEventListener('click', () => { addRow(true); review.hidden = true; });
  form.addEventListener('input', () => {
    mobile.setCustomValidity('');
    for (const field of dates.querySelectorAll('input')) field.setCustomValidity('');
    review.hidden = true;
  });

  form.addEventListener('submit', event => {
    event.preventDefault();
    const number = mobile.value.replace(/[\s()-]/g, '');
    if (!/^(?:04\d{8}|\+[1-9]\d{7,14})$/.test(number)) {
      mobile.setCustomValidity('Enter your mobile number with the country code, such as +61 4xx xxx xxx or +1 555 123 4567.');
      mobile.reportValidity();
      return;
    }
    const times = new Set();
    const now = Date.now();
    for (const field of dates.querySelectorAll('input')) {
      const time = new Date(field.value).getTime();
      if (time <= now || time >= closeAt || times.has(time)) {
        const message = times.has(time) ? 'Choose a different date and time for each reminder.' : auction ? 'Choose a future date and time before the auction closes.' : 'Choose a future date and time.';
        field.setCustomValidity(message);
        field.reportValidity();
        return;
      }
      times.add(time);
    }
    const title = document.createElement('strong');
    title.textContent = 'Reminder preview';
    const list = document.createElement('ul');
    for (const time of [...times].sort((a, b) => a - b)) {
      const row = document.createElement('li');
      row.textContent = formatReminderTime(new Date(time));
      list.append(row);
    }
    const note = document.createElement('p');
    note.textContent = 'No SMS reminders have been scheduled.';
    const done = document.createElement('button');
    done.type = 'button';
    done.className = 'btn';
    done.textContent = 'Done';
    done.addEventListener('click', () => dialog.close());
    review.replaceChildren(title, list, note, done);
    review.hidden = false;
  });
  dialog.showModal();
}

document.addEventListener('click', event => {
  const button = event.target.closest('[data-reminder-lot]');
  if (!button) return;
  const item = inventory.find(record => String(record.id) === button.dataset.reminderLot) || (window.publishedContainers || []).map(row=>({...row,closesAt:row.closes_at})).find(row=>row.id===button.dataset.reminderLot);
  if (item) openAuctionReminder(item);
});
