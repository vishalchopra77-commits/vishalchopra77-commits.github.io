const reminderZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
const reminderDateFormat = new Intl.DateTimeFormat('en-AU', {dateStyle: 'medium', timeStyle: 'short'});
const formatReminderTime = date => reminderDateFormat.format(date);

function openAuctionReminder(item) {
  const auction = item.mode === 'Auction';
  const closeAt = auction ? Date.parse(item.closesAt) : Infinity;
  if (Date.now() >= closeAt) return;
  dialogContent.innerHTML = `
    <h2>${auction ? 'Add auction reminders to your calendar' : 'Add listing reminders to your calendar'}</h2>
    <p>${escapeCard(item.title)} · ${escapeCard(item.city)}, ${escapeCard(item.state)}</p>
    <p>${auction ? 'We suggest one reminder the day before and another an hour before bidding closes.' : 'Choose when you’d like a reminder to revisit this listing.'} Remove the second if you only want one.</p>
    <p>Times use your device’s timezone (${reminderZone}).${auction ? ` The auction closes ${formatReminderTime(new Date(closeAt))} in that timezone.` : ''}</p>
    <form id="auction-reminder-form" method="post">
      <div id="auction-reminder-times"></div>
      <button type="button" class="outline" id="add-auction-reminder">Add Another Date &amp; Time</button>
      <p class="reminder-preview-note">This downloads a calendar file (.ics) to your device. Nothing is sent to or saved by Container Junction, and you get no text message or email from us.</p>
      <button type="submit" class="btn">Add to calendar</button>
      <div id="auction-reminder-review" class="reminder-review" role="status" hidden></div>
    </form>`;

  const form = document.querySelector('#auction-reminder-form');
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
    for (const field of dates.querySelectorAll('input')) field.setCustomValidity('');
    review.hidden = true;
  });

  form.addEventListener('submit', event => {
    event.preventDefault();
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
    const stamp = d => new Date(d).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    const esc = t => String(t).replace(/[\\;,]/g, m => '\\' + m).replace(/\r?\n/g, '\\n');
    const link = auction ? `${location.origin}/sea-containers/auction/?lot=${item.id}` : `${location.origin}/sea-containers/`;
    const events = [...times].sort((x, y) => x - y).map((time, index) => [
      'BEGIN:VEVENT', `UID:cj-${item.id}-${time}@containerjunction`, `DTSTAMP:${stamp(Date.now())}`,
      `DTSTART:${stamp(time)}`, `DTEND:${stamp(time + 15 * 60000)}`,
      `SUMMARY:${esc((auction ? 'Auction reminder: ' : 'Listing reminder: ') + item.title)}`,
      `DESCRIPTION:${esc(`Container Junction reminder ${index + 1}. ${link}`)}`,
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Reminder', 'TRIGGER:PT0S', 'END:VALARM', 'END:VEVENT'].join('\r\n'));
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Container Junction//Reminders//EN', ...events, 'END:VCALENDAR'].join('\r\n') + '\r\n';
    const url = URL.createObjectURL(new Blob([ics], {type: 'text/calendar'}));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'container-junction-reminders.ics';
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    const title = document.createElement('strong');
    title.textContent = 'Calendar file downloaded';
    const list = document.createElement('ul');
    for (const time of [...times].sort((x, y) => x - y)) {
      const row = document.createElement('li');
      row.textContent = formatReminderTime(new Date(time));
      list.append(row);
    }
    const note = document.createElement('p');
    note.textContent = 'Open the file to add these reminders to your calendar. If nothing downloaded, check your browser’s download settings.';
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
