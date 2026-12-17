/* ==========================================================================
   Rezervacije — kalendar, termini, broj osoba i slanje zahtjeva.

   Postavke (radno vrijeme, koraci, zatvoreni dani…) dolaze iz
   config/rezervacije.json; build.js ih ugradi u <script id="res-config">.

   Datumi se drže kao tekst "YYYY-MM-DD", a računanje ide u UTC-u, pa
   rezultat ne ovisi o vremenskoj zoni gosta. "Danas" i "sada" se računaju
   u vremenskoj zoni restorana (config.timeZone).
   ========================================================================== */

(() => {
  const config = JSON.parse(document.getElementById('res-config').textContent);
  const lang = config.lang;
  const text = document.querySelector('[data-res-text]').dataset;

  const form = document.querySelector('[data-res-form]');
  const done = document.querySelector('[data-res-done]');
  form.hidden = false; // JS radi → prikaži obrazac

  /* ---------- Pomoćne funkcije za datume ---------- */
  const pad = (n) => String(n).padStart(2, '0');
  const toKey = (d) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
  const fromKey = (key) => { const [y, m, d] = key.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); };
  const addDays = (key, n) => { const d = fromKey(key); d.setUTCDate(d.getUTCDate() + n); return toKey(d); };
  const daysBetween = (a, b) => Math.round((fromKey(b) - fromKey(a)) / 86400000);
  const toMinutes = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };
  const toHHMM = (min) => `${pad(Math.floor(min / 60) % 24)}:${pad(min % 60)}`;
  const WEEKDAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

  // Trenutni datum i minute u vremenskoj zoni restorana
  function restaurantNow() {
    const parts = Object.fromEntries(
      new Intl.DateTimeFormat('en-CA', {
        timeZone: config.timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
      }).formatToParts(new Date()).map((p) => [p.type, p.value])
    );
    return { date: `${parts.year}-${parts.month}-${parts.day}`, minutes: Number(parts.hour) * 60 + Number(parts.minute) };
  }

  const fmtLong = (key, locale = lang) => new Intl.DateTimeFormat(locale, {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
  }).format(fromKey(key));

  /* ---------- Pravila: koji dan i koje vrijeme se mogu rezervirati ---------- */
  function isClosedDate(key) {
    if (config.closedDates.includes(key)) return true;
    return config.closedRanges.some((r) => key >= r.from && key <= r.to);
  }

  // Svi termini za dan, poštujući radno vrijeme, zadnji termin i minimalnu najavu
  function slotsFor(key) {
    if (isClosedDate(key)) return [];
    const hours = config.openingHours[WEEKDAYS[fromKey(key).getUTCDay()]];
    if (!hours) return [];

    const open = toMinutes(hours.open);
    let close = toMinutes(hours.close);
    if (close <= open) close += 24 * 60;                  // radi i ako se zatvara iza ponoći
    const last = close - config.lastSeatingMinutesBeforeClose;

    const now = restaurantNow();
    const earliest = now.minutes + config.minNoticeHours * 60;   // u minutama od ponoći "danas"
    const dayOffset = daysBetween(now.date, key) * 24 * 60;

    const slots = [];
    for (let t = open; t <= last; t += config.slotMinutes) {
      if (dayOffset + t >= earliest) slots.push(toHHMM(t));
    }
    return slots;
  }

  const today = () => restaurantNow().date;
  const lastBookable = () => addDays(today(), config.maxDaysAhead);
  const isBookable = (key) => key >= today() && key <= lastBookable() && slotsFor(key).length > 0;

  /* ---------- Stanje obrasca ---------- */
  const state = { date: null, time: null, guests: Math.min(2, config.maxPartySize), view: null };
  { const t = fromKey(today()); state.view = { y: t.getUTCFullYear(), m: t.getUTCMonth() }; }

  /* ---------- Kalendar ---------- */
  const cal = {
    month: form.querySelector('[data-cal-month]'),
    weekdays: form.querySelector('[data-cal-weekdays]'),
    days: form.querySelector('[data-cal-days]'),
    prev: form.querySelector('[data-cal-prev]'),
    next: form.querySelector('[data-cal-next]'),
  };

  // Nazivi dana na jeziku stranice, tjedan počinje ponedjeljkom (1.1.2024. je ponedjeljak)
  const weekdayFmt = new Intl.DateTimeFormat(lang, { weekday: 'short', timeZone: 'UTC' });
  cal.weekdays.innerHTML = Array.from({ length: 7 }, (_, i) => `<span>${weekdayFmt.format(new Date(Date.UTC(2024, 0, 1 + i)))}</span>`).join('');

  const monthFmt = new Intl.DateTimeFormat(lang, { month: 'long', year: 'numeric', timeZone: 'UTC' });
  const dayLabelFmt = new Intl.DateTimeFormat(lang, { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });

  function renderCalendar() {
    const { y, m } = state.view;
    const first = new Date(Date.UTC(y, m, 1));
    const daysInMonth = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    const blanks = (first.getUTCDay() + 6) % 7;            // ponedjeljak = 0
    const t = today();

    cal.month.textContent = monthFmt.format(first);

    let html = '<span></span>'.repeat(blanks);
    for (let d = 1; d <= daysInMonth; d++) {
      const key = toKey(new Date(Date.UTC(y, m, d)));
      const ok = isBookable(key);
      const classes = ['cal__day', key === t ? 'is-today' : '', isClosedDate(key) ? 'is-closed' : ''].filter(Boolean).join(' ');
      html += `<button type="button" class="${classes}" data-date="${key}"`
        + ` aria-label="${dayLabelFmt.format(fromKey(key))}" aria-pressed="${key === state.date}"${ok ? '' : ' disabled'}>${d}</button>`;
    }
    cal.days.innerHTML = html;

    // Ne dozvoli listanje u prošlost ili dalje od maxDaysAhead
    const tDate = fromKey(t);
    cal.prev.disabled = y < tDate.getUTCFullYear() || (y === tDate.getUTCFullYear() && m <= tDate.getUTCMonth());
    cal.next.disabled = toKey(new Date(Date.UTC(y, m + 1, 1))) > lastBookable();
  }

  function shiftMonth(delta) {
    const d = new Date(Date.UTC(state.view.y, state.view.m + delta, 1));
    state.view = { y: d.getUTCFullYear(), m: d.getUTCMonth() };
    renderCalendar();
  }

  cal.prev.addEventListener('click', () => shiftMonth(-1));
  cal.next.addEventListener('click', () => shiftMonth(1));

  cal.days.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-date]');
    if (!btn || btn.disabled) return;
    state.date = btn.dataset.date;
    renderCalendar();
    cal.days.querySelector(`[data-date="${state.date}"]`).focus();
    renderSlots();
    renderSummary();
  });

  // Strelice na tipkovnici: lijevo/desno = dan, gore/dolje = tjedan
  cal.days.addEventListener('keydown', (e) => {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
    if (!step || !e.target.dataset.date) return;
    e.preventDefault();
    const buttons = [...cal.days.querySelectorAll('[data-date]')];
    let i = buttons.indexOf(e.target) + step;
    while (buttons[i] && buttons[i].disabled) i += Math.sign(step);
    if (buttons[i]) buttons[i].focus();
  });

  /* ---------- Broj osoba ---------- */
  const guestsOut = form.querySelector('[data-guests-out]');
  const largeGroup = form.querySelector('[data-large-group]');
  const plural = new Intl.PluralRules(lang);
  const guestsLabel = (n) => `${n} ${{ one: text.guestsOne, few: text.guestsFew }[plural.select(n)] || text.guestsOther}`;

  function renderGuests() {
    guestsOut.textContent = guestsLabel(state.guests);
    form.querySelector('[data-guests-dec]').disabled = state.guests <= 1;
  }

  form.querySelector('[data-guests-dec]').addEventListener('click', () => {
    state.guests = Math.max(1, state.guests - 1);
    largeGroup.hidden = true;
    renderGuests(); renderSummary();
  });
  form.querySelector('[data-guests-inc]').addEventListener('click', () => {
    if (state.guests >= config.maxPartySize) { largeGroup.hidden = false; return; }   // veće grupe → telefon
    state.guests += 1;
    renderGuests(); renderSummary();
  });
  largeGroup.innerHTML = largeGroup.innerHTML.replace('{n}', config.maxPartySize);

  /* ---------- Termini ---------- */
  const slotsEl = form.querySelector('[data-slots]');
  const slotsHint = form.querySelector('[data-slots-hint]');

  function renderSlots() {
    if (!state.date) { slotsEl.innerHTML = ''; slotsHint.textContent = text.pickDate; slotsHint.hidden = false; return; }
    const slots = slotsFor(state.date);
    if (!slots.includes(state.time)) state.time = null;
    slotsEl.innerHTML = slots.map((t) => `<label class="slot"><input type="radio" name="time" value="${t}"${t === state.time ? ' checked' : ''}><span>${t}</span></label>`).join('');
    slotsHint.hidden = slots.length > 0;
    slotsHint.textContent = isClosedDate(state.date) ? text.closedDay : text.noSlots;
  }

  slotsEl.addEventListener('change', (e) => { state.time = e.target.value; renderSummary(); });

  /* ---------- Sažetak ---------- */
  const summaryEl = form.querySelector('[data-summary]');
  const summaryText = () => `${fmtLong(state.date)}, ${state.time}, ${guestsLabel(state.guests)}`;

  function renderSummary() {
    summaryEl.textContent = state.date && state.time ? summaryText() : text.summaryEmpty;
  }

  /* ---------- Provjera polja ---------- */
  const fields = {
    name: (v) => v.trim().length >= 2,
    phone: (v) => v.replace(/\D/g, '').length >= 6,
    email: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()),
  };

  function validate() {
    let firstInvalid = null;
    for (const [name, check] of Object.entries(fields)) {
      const input = form.elements[name];
      const ok = check(input.value);
      input.setAttribute('aria-invalid', String(!ok));
      const err = form.querySelector(`[data-error-for="${name}"]`);
      err.hidden = ok;
      if (ok) input.removeAttribute('aria-describedby'); else { err.id = `err-${name}`; input.setAttribute('aria-describedby', err.id); }
      if (!ok && !firstInvalid) firstInvalid = input;
    }
    return firstInvalid;
  }

  // Greška nestaje čim korisnik ispravi polje
  form.addEventListener('input', (e) => {
    const check = fields[e.target.name];
    if (check && e.target.getAttribute('aria-invalid') === 'true' && check(e.target.value)) {
      e.target.setAttribute('aria-invalid', 'false');
      form.querySelector(`[data-error-for="${e.target.name}"]`).hidden = true;
    }
  });

  /* ---------- Poruke o statusu (s brojem telefona kao rezervom) ---------- */
  const statusEl = form.querySelector('[data-status]');
  function showStatus(message, withPhone) {
    statusEl.textContent = message + (withPhone ? ' ' : '');
    if (withPhone) {
      const a = document.createElement('a');
      a.href = `tel:${config.phone}`;
      a.textContent = config.phoneDisplay;
      statusEl.append(a);
    }
    statusEl.hidden = false;
  }

  /* ---------- Slanje ---------- */
  const submitBtn = form.querySelector('[data-submit]');

  function makeId(date) {
    const rnd = crypto.getRandomValues(new Uint32Array(1))[0].toString(36).toUpperCase().slice(0, 4);
    return `VA-${date.replace(/-/g, '')}-${rnd}`;
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    statusEl.hidden = true;

    if (!state.date) { showStatus(text.errDate); cal.days.querySelector('[data-date]:not([disabled])')?.focus(); return; }
    if (!state.time) { showStatus(text.errTime); (slotsEl.querySelector('input') || cal.days).focus(); return; }
    const invalid = validate();
    if (invalid) { invalid.focus(); return; }

    // Online rezervacije još nisu uključene (nema ključa) → uputi na telefon
    if (!config.email.accessKey) { showStatus(text.notConfigured, true); return; }

    const v = (name) => form.elements[name].value.trim();
    // Struktura rezervacije: ista se kasnije može spremati u bazu za NovaKasu
    const reservation = {
      id: makeId(state.date),
      date: state.date,
      time: state.time,
      guests: state.guests,
      name: v('name'),
      phone: v('phone'),
      email: v('email'),
      note: v('note'),
      lang,
      source: 'web',
      createdAt: new Date().toISOString(),
    };

    // Email restoranu je uvijek na hrvatskom, bez obzira na jezik gosta
    const dateHr = fmtLong(reservation.date, 'hr');
    const payload = {
      access_key: config.email.accessKey,
      subject: `Rezervacija: ${dateHr}, ${reservation.time}, ${reservation.guests} os. (${reservation.name})`,
      from_name: 'Velika ada — web stranica',
      botcheck: form.elements.botcheck.checked,
      email: reservation.email,                         // Web3Forms ga koristi kao "Reply-To"
      'Ime i prezime': reservation.name,
      'Datum': dateHr,
      'Vrijeme': reservation.time,
      'Broj osoba': reservation.guests,
      'Telefon': reservation.phone,
      'Napomena': reservation.note || '—',
      'Jezik gosta': lang.toUpperCase(),
      'ID rezervacije': reservation.id,
      'Podaci (JSON)': JSON.stringify(reservation),
    };

    submitBtn.disabled = true;
    submitBtn.textContent = text.sending;
    try {
      const res = await fetch(config.email.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) throw new Error(data.message || res.status);

      done.querySelector('[data-done-summary]').textContent = summaryText();
      form.hidden = true;
      done.hidden = false;
      done.focus();
      window.scrollTo({ top: 0 });
    } catch (err) {
      showStatus(text.errSend, true);
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = text.submit;
    }
  });

  done.querySelector('[data-again]').addEventListener('click', () => {
    form.reset();
    Object.assign(state, { date: null, time: null });
    renderCalendar(); renderSlots(); renderSummary();
    done.hidden = true;
    form.hidden = false;
  });

  /* ---------- Početno iscrtavanje ---------- */
  renderCalendar();
  renderGuests();
  renderSlots();
  renderSummary();
})();
