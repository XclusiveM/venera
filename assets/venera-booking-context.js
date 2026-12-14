(async () => {
  const q = (selector, root = document) => root.querySelector(selector);
  const all = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const el = (tag, cls, text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text) node.textContent = text;
    return node;
  };
  const makeLink = (text, href) => {
    const a = el('a', 'eff-inline', text);
    a.href = href;
    return a;
  };
  const params = () => new URL(location.href).searchParams;
  // The confirmed standard comparison is the same gel-polish service for these masters.
  // This guard allows a general calendar, not a deep link or a promise of availability.
  const standardCalendar = (id, master) =>
    (id === 'mani-gel' && master === 'venera') ||
    (id === 'julia-gel' && master === 'julia') ||
    (id === 'diana-gel' && master === 'diana');

  const booking = q('[data-booking-entry]');
  if (!booking) return;
  const chooser = q('#booking-context-service', booking);
  const context = q('[data-booking-context]', booking);
  const fallbackCalendars = q('[data-booking-fallback]', booking);
  const cards = all('[data-booking-master]', booking);
  const cardMasters = new Set(cards.map(card => card.dataset.bookingMaster));
  const calendarLabel = {venera: 'Календарь Венеры', julia: 'Календарь Юлии', diana: 'Календарь Дианы'};
  const names = new Map();
  const groupKey = item => item.cat + ':' + item.name;
  // Keep the generic no-script disclosure closed; do not apply context before validation.
  const initialQuery = params();
  if (initialQuery.has('service') || initialQuery.has('master')) {
    fallbackCalendars.hidden = true;
    showContext('Проверяем ссылку на услугу или мастера…');
  }
  let catalog;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3000);
  try {
    const response = await fetch(new URL('../data/services.json', document.currentScript.src), {
      cache: 'no-store', signal: controller.signal
    });
    if (response.ok) catalog = await response.json();
  } catch (_) { /* Keep the native fallback; never guess service context. */ }
  finally { clearTimeout(timer); }
  const available = Boolean(catalog?.schemaVersion === 1 && Array.isArray(catalog.masters) && Array.isArray(catalog.services));
  const masters = new Map((available ? catalog.masters : [])
    .filter(master => master && cardMasters.has(master.id) && typeof master.label === 'string')
    .map(master => [master.id, master]));
  const services = (available ? catalog.services : []).filter(item =>
    item && item.status === 'published' && masters.has(item.master) &&
    typeof item.id === 'string' && typeof item.cat === 'string' && typeof item.name === 'string'
  );
  const byId = new Map(services.map(service => [service.id, service]));
  const ready = Boolean(masters.size === cardMasters.size && byId.size && byId.size === services.length);
  const reset = () => makeLink('Выбрать заново', 'booking.html#booking-choose');
  function showContext(text, link) {
    context.hidden = !text;
    context.replaceChildren(document.createTextNode(text), ...(link ? [link] : []));
  }
  services.filter(item => item.cat !== 'men').forEach(item => {
    const key = groupKey(item);
    if (!names.has(key)) names.set(key, []);
    names.get(key).push(item);
  });
  const grouped = Array.from(names.values());
  if (ready) {
    grouped.forEach(options => chooser.add(new Option(options[0].name, options[0].id)));
    q('[data-booking-filter]', booking).hidden = false;
  }

  function renderBooking() {
    const query = params();
    const masterIds = query.getAll('master');
    const serviceIds = query.getAll('service');
    const hasContext = Boolean(masterIds.length || serviceIds.length);
    let issue = !ready && hasContext ? 'Не удалось загрузить список услуг. ' : '';
    if (!issue && (masterIds.length > 1 || serviceIds.length > 1))
      issue = 'В ссылке несколько значений услуги или мастера. ';
    const service = ready && serviceIds.length === 1 ? byId.get(serviceIds[0]) : null;
    const validMaster = ready && masterIds.length === 1 && masters.has(masterIds[0]) ? masterIds[0] : '';
    if (!issue && ((serviceIds.length && !service) || (masterIds.length && !validMaster)))
      issue = 'Не удалось найти выбранную услугу или мастера. ';
    if (!issue && service && validMaster && service.master !== validMaster)
      issue = 'Выбранная услуга не соответствует мастеру в ссылке. ';

    let savedMaster = '';
    if (!hasContext && ready) {
      try {
        const draft = JSON.parse(sessionStorage.getItem('venera_booking_v1'));
        const value = draft?.master || sessionStorage.getItem('venera_master');
        if (masters.has(value)) savedMaster = value;
      } catch (_) { /* Booking works without storage. */ }
    }
    const explicitMaster = issue ? '' : validMaster;
    const options = !issue && service && service.cat !== 'men' ? names.get(groupKey(service)) || [] : [];
    const selectedGroup = !issue && options.length ? options[0].id : '';
    const calendarContext = !issue && service && standardCalendar(service.id, service.master);
    const uk = !issue && service?.cat === 'men';
    chooser.value = selectedGroup;
    if (fallbackCalendars?.isConnected && !ready) {
      fallbackCalendars.hidden = hasContext;
      fallbackCalendars.open = false;
    }

    cards.forEach(card => {
      const id = card.dataset.bookingMaster;
      const offer = options.find(item => item.master === id);
      card.hidden = Boolean(issue || uk || (service && !offer) || (!service && explicitMaster && id !== explicitMaster));
      card.toggleAttribute('data-booking-selected', !card.hidden && id === (explicitMaster || savedMaster));
      const calendar = q('[data-booking-calendar]', card);
      calendar.hidden = Boolean(card.hidden || (service && !(calendarContext && offer && standardCalendar(offer.id, id))));
      const name = q('[data-booking-name]', card);
      name.hidden = !(offer || calendar.hidden || explicitMaster === id);
      const primaryCalendar = Boolean(explicitMaster === id && !calendar.hidden);
      const secondaryCalendar = Boolean(explicitMaster && explicitMaster !== id && !calendar.hidden && calendarContext);
      card.toggleAttribute('data-booking-calendar-primary', primaryCalendar);
      calendar.classList.toggle('btn-ghost', secondaryCalendar);
      if (primaryCalendar || secondaryCalendar) {
        calendar.textContent = calendarLabel[id];
        calendar.setAttribute('aria-label', calendarLabel[id] + ' — Bumpix (новая вкладка)');
      } else {
        calendar.textContent = offer ? 'Календарь мастера' : name.textContent;
        calendar.setAttribute('aria-label', offer
          ? 'Календарь мастера — ' + name.textContent + ', Bumpix (новая вкладка)'
          : name.textContent + ' — календарь Bumpix (новая вкладка)');
      }
      const tariff = q('[data-booking-tariff]', card);
      tariff.hidden = !offer;
      if (!offer) { tariff.textContent = ''; return; }
      const price = Number.isFinite(offer.price) ? new Intl.NumberFormat('ru-RU').format(offer.price) + ' ₽' : 'Стоимость уточняется';
      const mark = Number.isFinite(offer.price) && (id !== 'venera' || offer.approx || offer.from || offer.priceStatus) ? 'Ориентировочно ' : '';
      const duration = Number.isFinite(offer.min) && offer.min > 0
        ? [' · ', offer.min >= 60 ? Math.floor(offer.min / 60) + ' ч' : '', offer.min % 60 ? (offer.min >= 60 ? ' ' : '') + (offer.min % 60) + ' мин' : ''].join('')
        : '';
      tariff.textContent = mark + price + duration + (offer.note ? ' · ' + offer.note : '');
    });
    if (issue) showContext(issue, reset());
    else if (uk) {
      showContext('Мужской уход согласовывается с Венерой в Telegram. ',
        makeLink('Перейти к расчёту', 'muzhskoj-manikyur.html?service=' + encodeURIComponent(service.id) + '#calc'));
    } else if (service?.cat === 'podo') {
      const consult = service.id === 'consult';
      showContext(consult ? 'Консультацию по подологическому уходу согласуйте со студией. ' : 'Подологический уход подбирается с учётом состояния стоп и ногтей. Уточните, с чего начать. ',
        consult ? makeLink('Рассчитать консультацию', 'index.html?service=consult&master=venera#calc')
          : makeLink('О подологическом уходе', 'podolog-novye-vatutinki.html#podo-prices-heading'));
    } else if (calendarContext) {
      showContext('Выбор услуги не передаётся в Bumpix. Наличие свободного времени здесь не подтверждено; проверьте его в календаре мастера.');
    } else if (service) {
      showContext('Возможность записи на эту услугу уточните у мастера. ',
        makeLink('К предварительному расчёту', 'index.html?service=' + encodeURIComponent(service.id) + '&master=' + encodeURIComponent(service.master) + '#calc'));
    } else if (explicitMaster) {
      showContext('Выбран мастер: ' + masters.get(explicitMaster).label + '. Услуга не выбрана. ', reset());
    } else if (ready) {
      showContext('Выберите услугу и время в Bumpix. Запись подтверждается там же.');
    } else showContext('');
  }
  if (ready) chooser.addEventListener('change', () => {
    const url = new URL(location.href);
    const service = byId.get(chooser.value);
    const ids = url.searchParams.getAll('master');
    const matching = service && ids.length === 1 &&
      names.get(groupKey(service))?.find(item => item.master === ids[0]);
    if (service) url.searchParams.set('service', (matching || service).id);
    else url.searchParams.delete('service');
    if (!matching) url.searchParams.delete('master');
    try { history.replaceState(history.state, '', url); } catch (_) {}
    renderBooking();
  });
  window.addEventListener('popstate', renderBooking);
  renderBooking();
  // Reveal normal cards only after the validated state has set calendar visibility.
  if (ready && fallbackCalendars) {
    const list = q('[data-booking-list]', fallbackCalendars);
    if (list) {
      fallbackCalendars.replaceWith(list);
      q('[data-booking-fallback-note]', booking)?.remove();
    }
  }
})();
