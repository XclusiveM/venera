(() => {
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
  const updateQuery = (key, value) => {
    const url = new URL(location.href);
    value ? url.searchParams.set(key, value) : url.searchParams.delete(key);
    try { history.replaceState(history.state, '', url); } catch (_) {}
  };
  const params = () => new URL(location.href).searchParams;
  // The confirmed standard comparison is the same gel-polish service for these masters.
  // This guard allows a general calendar, not a deep link or a promise of availability.
  const standardCalendar = (id, master) =>
    (id === 'mani-gel' && master === 'venera') ||
    (id === 'julia-gel' && master === 'julia') ||
    (id === 'diana-gel' && master === 'diana');

  const root = q('#rates-options');
  const modeControl = root && q('.eff-rate-controls', root);
  const stylesheet = q('link[href="assets/venera-price-destination.css"]');
  const styled = () => root && getComputedStyle(root).getPropertyValue('--price-destination-ready').trim() === '1';
  // A stale or missing destination stylesheet leaves the original useful ledger.
  function init() {
    if (!modeControl || !styled()) return;
    const original = q('#eff-by-master');
    const compare = q('#eff-by-service');
    const ledger = q('.rate-ledger', original);
    const masterAside = q('#rates-menu', original);
    const masterCards = all('.rate-master', original);
    const masterId = card => card.getAttribute('aria-labelledby').slice('prices-'.length);
    const masterIds = new Set(masterCards.map(masterId));
    let groups = new Map();
    const searchRows = new Map();
    const rowAliases = new WeakMap();
    function readLedger() {
      groups = new Map();
      searchRows.clear();
      masterCards.forEach(master => {
      const heading = q('h2', master);
      if (!heading) return;
      all('table.prices', master).forEach(table => {
        const name = table.caption.textContent.trim();
        if (!groups.has(name)) groups.set(name, new Map());
        const services = groups.get(name);
        all('tr', table).forEach((row, index) => {
          if (row.cells.length < 2) return;
          const alias = 'venera-price-' + (row.dataset.serviceId || table.id + '-row-' + (index + 1));
          searchRows.set(alias, row);
          rowAliases.set(row, alias);
          const detail = row.cells[0].cloneNode(true);
          all('small, a.rate-deep-action, .rate-deep-context, .rate-deep-title, button', detail).forEach(n => n.remove());
          const label = detail.textContent.replace(/\s+/gu, ' ').trim();
          if (!label) return;
          if (!services.has(label)) services.set(label, []);
          services.get(label).push({ heading, row });
        });
      });
      });
    }
    readLedger();
    if (groups.size) {
      const masterButtons = el('div', 'eff-rate-master-buttons');
      const masterLabel = el('p', 'eff-rate-master-label', 'Выберите мастера');
      masterLabel.id = 'eff-rate-master-label';
      masterButtons.setAttribute('role', 'group');
      masterButtons.setAttribute('aria-labelledby', masterLabel.id);
      const allMasters = el('button', 'eff-rate-all', 'Все мастера');
      allMasters.type = 'button';
      allMasters.setAttribute('aria-controls', ledger.id);
      let activeMaster = '';
      function changeMaster(id) {
        showMaster(id);
        const url = new URL(location.href);
        if (exactHash()) url.hash = '';
        url.searchParams.set('view', 'master');
        url.searchParams.set('priceMaster', activeMaster);
        try { history.pushState(history.state, '', url); } catch (_) {}
      }
      masterCards.forEach(card => {
        const heading = q('h2', card);
        const id = masterId(card);
        card.id = 'eff-master-panel-' + id;
        const button = el('button', '', heading.textContent.trim());
        button.type = 'button';
        button.dataset.priceMaster = id;
        button.setAttribute('aria-controls', card.id);
        button.addEventListener('click', () => changeMaster(activeMaster === id ? 'none' : id));
        masterButtons.append(button);
      });
      allMasters.addEventListener('click', () => changeMaster(activeMaster === 'all' ? 'none' : 'all'));
      masterAside.prepend(masterLabel, masterButtons, allMasters);
      masterAside.dataset.effMasterReady = '';
      const masterCue = el('div', 'eff-rate-master-cue');
      masterCue.hidden = true;
      const compareButton = q('button[aria-controls="eff-by-service"]', modeControl);
      const compareAction = el('button', 'eff-inline', 'Сравнить по услугам');
      compareAction.type = 'button';
      compareAction.addEventListener('click', () => {
        compareButton.click();
        compareButton.focus();
      });
      masterCue.append(el('h2', '', 'Прайс мастера'),
        el('p', '', 'Выберите мастера, чтобы посмотреть его услуги и цены.'), compareAction);
      ledger.prepend(masterCue);
      function showMaster(id) {
        activeMaster = id === 'all' || masterIds.has(id) ? id : 'none';
        masterCue.hidden = activeMaster !== 'none';
        masterCards.forEach(card => { card.hidden = activeMaster !== 'all' && masterId(card) !== activeMaster; });
        all('button', masterButtons).forEach(button => button.setAttribute('aria-expanded', String(activeMaster === 'all' || button.dataset.priceMaster === activeMaster)));
        allMasters.setAttribute('aria-pressed', String(activeMaster === 'all'));
      }

      const form = el('div', 'eff-rate-filter');
      const label = el('label', '', 'Категория');
      label.htmlFor = 'eff-rate-category';
      const select = el('select');
      select.id = label.htmlFor;
      select.setAttribute('aria-controls', 'eff-rate-groups');
      groups.forEach((value, title) => select.add(new Option(title, title)));
      const visibleGroups = el('div', 'eff-rate-groups');
      visibleGroups.id = 'eff-rate-groups';
      const note = el('p', 'eff-rate-note', '≈ — ориентировочная цена. Состав и длительность одноимённых услуг могут различаться.');
      const action = makeLink('Записаться', 'booking.html#booking-choose');
      const disclaimer = q('.disclaimer', ledger)?.cloneNode(true);
      if (disclaimer) disclaimer.hidden = true;
      compare.append(form, note, visibleGroups, ...(disclaimer ? [disclaimer] : []), action);
      form.append(label, select);

      const compactActions = window.matchMedia('(max-width:1049px)');
      const actionOrder = new WeakMap();
      function arrangeActions(anchors) {
        const {controls, primary, master} = actionOrder.get(anchors);
        const focused = document.activeElement;
        const hadFocus = anchors.contains(focused);
        if (!compactActions.matches || controls.length < 2) {
          anchors.replaceChildren(...controls);
        } else {
          const disclosure = el('details', 'eff-rate-extras');
          const summary = el('summary', '', 'Другие действия');
          summary.setAttribute('aria-label', 'Другие действия: ' + master);
          const secondary = el('div', 'eff-rate-extra-actions');
          const remaining = controls.filter(control => control !== primary);
          disclosure.open = remaining.includes(focused);
          secondary.append(...remaining);
          disclosure.append(summary, secondary);
          anchors.replaceChildren(primary, disclosure);
        }
        if (hadFocus) (controls.includes(focused) ? focused : primary).focus({preventScroll:true});
      }
      compactActions.addEventListener('change', () => {
        all('.eff-rate-actions', visibleGroups).forEach(arrangeActions);
      });

      function render() {
        if (disclaimer) disclaimer.hidden = select.value !== 'Подология';
        const services = groups.get(select.value);
        if (!services) return;
        const fragment = document.createDocumentFragment();
        services.forEach((offers, title) => {
          const available = offers.filter(({row}) => !row.hidden);
          if (!available.length) return;
          const article = el('article', 'eff-rate-item');
          article.append(el('h3', '', title));
          const list = el('ul', 'eff-rate-offers');
          available.forEach(({heading, row}) => {
            const item = el('li');
            const desc = el('div', 'eff-rate-label');
            const amount = el('strong', 'eff-rate-money', row.cells[1].textContent.trim());
            desc.append(el('b', '', heading.textContent.trim()));
            all('small', row.cells[0]).forEach(n => desc.append(el('small', '', n.textContent.trim())));
            const anchors = el('div', 'eff-rate-actions');
            const source = q('.price-service-link', row);
            if (source) anchors.append(makeLink('К расчёту', source.getAttribute('href')));
            const info = q('[data-info]', row);
            if (info) anchors.append(info.cloneNode(true));
            const exact = row.id || rowAliases.get(row);
            if (exact) anchors.append(makeLink('Строка прайса', '#' + exact));
            const id = row.dataset.serviceId;
            const master = heading.id.slice(7);
            if (standardCalendar(id, master) || (id === 'consult' && master === 'venera')) {
              const route = 'booking.html?service=' + encodeURIComponent(id) + '&master=' + encodeURIComponent(master) + '#booking-choose';
              anchors.append(makeLink(standardCalendar(id, master) ? 'К записи' : 'Уточнить запись', route));
            }
            if (id === 'ingrown') anchors.append(makeLink('О вросшем ногте', 'vrosshij-nogot.html'));
            if (id === 'system') anchors.append(makeLink('О подологическом уходе', 'podolog-novye-vatutinki.html#podo-prices-heading'));
            item.append(desc, amount);
            if (anchors.childElementCount) {
              const controls = Array.from(anchors.children);
              const primary = controls.find(control => control.getAttribute('href')?.startsWith('booking.html?'))
                || controls.find(control => control.textContent === 'К расчёту')
                || controls[0];
              actionOrder.set(anchors, {controls, primary, master:heading.textContent.trim()});
              arrangeActions(anchors);
              item.append(anchors);
            }
            list.append(item);
          });
          article.append(list);
          fragment.append(article);
        });
        visibleGroups.replaceChildren(fragment);
      }

      function setMode(service) {
        root.dataset.priceView = service ? 'service' : 'master';
        compare.hidden = !service;
        original.hidden = service;
        all('button', modeControl).forEach(button => button.setAttribute('aria-pressed', String(service === (button.getAttribute('aria-controls') === compare.id))));
        if (service) render();
      }
      const exactHash = () => /^#(?:venera-price|prices?)-/u.test(location.hash);
      const syncMode = () => {
        const query = params();
        select.value = groups.has(query.get('category')) ? query.get('category') : groups.keys().next().value;
        const id = location.hash.slice(1);
        const target = exactHash() ? document.getElementById(id) || searchRows.get(id) : null;
        const targetMaster = target?.closest('.rate-master');
        const requestedMaster = query.get('priceMaster');
        const view = query.get('view');
        showMaster(targetMaster ? masterId(targetMaster) : requestedMaster);
        const explicitMaster = requestedMaster === 'all' || masterIds.has(requestedMaster);
        setMode(!target && location.hash !== '#rates-menu' &&
          (view === 'service' || (view !== 'master' && !explicitMaster)));
        if (target && !target.hidden) target.scrollIntoView({block:'start', behavior:'instant'});
      };
      all('button', modeControl).forEach(button => button.addEventListener('click', () => {
        const service = button.getAttribute('aria-controls') === compare.id;
        if (service === !compare.hidden) return;
        const url = new URL(location.href);
        if (service && (exactHash() || location.hash === '#rates-menu')) url.hash = '';
        url.searchParams.set('view', service ? 'service' : 'master');
        if (activeMaster === 'none') url.searchParams.delete('priceMaster');
        else url.searchParams.set('priceMaster', activeMaster);
        try { history.pushState(history.state, '', url); } catch (_) {}
        setMode(service);
      }));
      select.addEventListener('change', () => { render(); updateQuery('category', select.value); });
      // The public controller hydrates only existing tables; observe those nodes,
      // not our comparison or chooser. Its catalog timeout is 3 seconds.
      const refresh = () => {
        readLedger();
        if (compare.hidden) return;
        if (visibleGroups.contains(document.activeElement)) {
          const finish = () => requestAnimationFrame(() => {
            if (visibleGroups.contains(document.activeElement)) return;
            visibleGroups.removeEventListener('focusout', finish);
            if (!compare.hidden && visibleGroups.isConnected) render();
          });
          visibleGroups.addEventListener('focusout', finish);
        } else render();
      };
      const tables = all('table.prices', ledger);
      if (tables.length && !q('.price-service-top', ledger)) {
        const observer = new MutationObserver(() => {
          observer.disconnect();
          clearTimeout(timeout);
          refresh();
        });
        const timeout = setTimeout(() => observer.disconnect(), 4500);
        tables.forEach(table => observer.observe(table, {
          subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['hidden']
        }));
      }
      window.addEventListener('hashchange', syncMode);
      window.addEventListener('popstate', syncMode);
      syncMode();
      modeControl.hidden = false;
      const jumpToPrices = q('.page-hero [data-hero-end] a[href="#rates-menu"]');
      jumpToPrices?.addEventListener('click', event => {
        if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        const activeView = q('button[aria-pressed="true"]', modeControl);
        if (!activeView) return;
        event.preventDefault();
        root.scrollIntoView({block:'start', behavior:'instant'});
        activeView.focus({preventScroll:true});
      });
    }
  }
  if (!modeControl || !stylesheet) return;
  let initialized = false;
  function tryInit() {
    if (initialized) return true;
    if (!stylesheet.sheet || !styled()) return false;
    initialized = true;
    init();
    return true;
  }
  if (!tryInit()) {
    // At link load, WebKit can still be applying the destination stylesheet.
    let timer;
    function rearm() {
      clearTimeout(timer);
      if (tryInit() || !stylesheet.sheet) return;
      let remaining = 8;
      const settle = () => {
        if (!tryInit() && --remaining) timer = setTimeout(settle, 64);
      };
      timer = setTimeout(settle, 64);
    }
    stylesheet.addEventListener('load', rearm, {once:true});
    window.addEventListener('load', rearm, {once:true});
    rearm();
  }
})();
