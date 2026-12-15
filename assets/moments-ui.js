/* VENERA MOMENTS — Editorial UI, Concierge, Live Master Statuses & Cross-Page Context */
(function () {
  'use strict';
  if (!window.VeneraMoments) return;

  var Core = window.VeneraMoments.AvailabilityCore;
  var Engine = window.VeneraMoments.CommercialEngine;
  var Ctx = window.VeneraMoments.VisitContext;
  var lastState = null;

  function fmtPrice(n) {
    return n == null ? 'по запросу' : String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' ₽';
  }

  function fmtDur(m) {
    if (!m) return '';
    var h = Math.floor(m / 60), mm = m % 60;
    return (h ? h + ' ч ' : '') + (mm ? mm + ' мин' : '');
  }

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  var intents = [
    { id: 'all', label: 'Ближайшие окна' },
    { id: 'coat', label: 'Обновить покрытие' },
    { id: 'manicure', label: 'Красивый маникюр' },
    { id: 'natural', label: 'Естественные ногти' },
    { id: 'event', label: 'К событию' },
    { id: 'combo', label: 'Маникюр и педикюр' },
    { id: 'quick', label: 'У меня есть час' },
    { id: 'today', label: 'Сегодня' },
    { id: 'evening', label: 'После работы' },
    { id: 'weekend', label: 'В выходные' }
  ];

  var activeIntent = 'all';
  var activeMaster = '';
  var activeBudget = 0;

  var catLabels = {
    TODAY: 'Сегодня',
    EVENING: 'Вечер для себя',
    WEEKEND: 'Выходные',
    AGAIN: 'Свежее окно',
    QUICK_MOMENT: 'Быстрый визит',
    BEAUTY_RITUAL: 'Ритуал красоты',
    PERFECT_FIT: 'Подходит вам'
  };

  function renderOfferRow(offer, selectedId, onChoose) {
    var row = el('div', 'moment-offer' + (selectedId === offer.id ? ' is-selected' : ''));
    var left = el('div', 'moment-offer-main');
    var top = el('div', 'moment-offer-top');
    var when = el('strong', 'moment-offer-when', Core.formatDateRu(offer.date) + ', ' + offer.time);
    top.append(when);
    if (offer.category && catLabels[offer.category]) {
      top.append(el('span', 'moment-offer-tag', catLabels[offer.category]));
    }
    var what = el('span', 'moment-offer-what', offer.serviceLabel + ' · ' + (Core.MASTER_LABELS[offer.master] || offer.master));
    var priceText = offer.priceStatus ? '≈ ' + fmtPrice(offer.price) + ' (уточнить у мастера)' : fmtPrice(offer.price);
    var meta = el('small', 'moment-offer-meta', fmtDur(offer.duration).trim() + ' · ' + priceText);
    left.append(top, what, meta);

    var actions = el('div', 'moment-offer-actions');
    var pickBtn = el('button', 'btn btn-sm' + (selectedId === offer.id ? '' : ' btn-line'), selectedId === offer.id ? 'Выбрано ✓' : 'Отметить время');
    pickBtn.type = 'button';
    pickBtn.dataset.momentChoice = offer.id;
    pickBtn.setAttribute('aria-pressed', String(selectedId === offer.id));
    pickBtn.addEventListener('click', function () { onChoose(offer); });

    actions.append(pickBtn);
    row.append(left, actions);
    return row;
  }

  function selectMoment(offer) {
    if (!Ctx.isOfferFresh(offer)) {
      renderAll(null, null);
      document.dispatchEvent(new Event('venera:moment-update'));
      return;
    }
    Ctx.patch({
      selectedOffer: offer,
      masterId: offer.master,
      serviceHint: offer.serviceLabel,
      date: offer.date,
      timePref: offer.time,
      pendingOffer: !document.getElementById('calc')
    });
    if (!document.getElementById('calc')) {
      window.location.href = 'index.html#calc';
      return;
    }
    document.dispatchEvent(new CustomEvent('venera:moment-choice', {detail: offer}));
    renderAll(lastState, null);
  }

  function bookingFallback(container, masterId, message) {
    var selected = Object.keys(Core.MASTER_URLS).filter(function (id) { return id === masterId; })[0];
    var options = selected ? [selected] : Object.keys(Core.MASTER_URLS);
    if (message) container.append(el('p', 'muted', message));
    var actions = el('div', 'actions');
    options.forEach(function (id) {
      var icon = container.closest('#moments-concierge') && document.querySelector('#specialists .home-external-arrow');
      var link = el('a', 'btn btn-sm', (Core.MASTER_LABELS[id] || id) + ' · расписание' + (icon ? ' ' : ' ↗'));
      if (icon) link.append(icon.cloneNode(true));
      link.href = Core.MASTER_URLS[id];
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.dataset.bookingFallback = id;
      link.addEventListener('click', function () {
        var previous = Ctx.get().selectedOffer;
        if (previous && previous.master !== id) {
          Ctx.clearOffer();
          document.dispatchEvent(new Event('venera:moment-invalidated'));
        }
        Ctx.patch({ masterId: id });
      });
      actions.append(link);
    });
    var draft = el('a', 'hero-textlink', container.id === 'momentsConciergeResults' ? 'Список услуг' : 'Мой список услуг и пожелания');
    var draftMaster = selected || (container.id === "momentsConciergeResults" && options.includes(Ctx.get().masterId) ? Ctx.get().masterId : "");
    draft.href = draftMaster ? "index.html?master=" + encodeURIComponent(draftMaster) + "#calc" : "index.html#calc";
    draft.dataset.bookingFallback = 'draft';
    actions.append(draft);
    if (container.id === 'momentsConciergeResults') {
      var price = el('a', 'hero-textlink', 'Цены');
      var priceMaster = selected || Ctx.get().masterId;
      price.href = Object.keys(Core.MASTER_URLS).includes(priceMaster) ? 'ceny.html#prices-' + encodeURIComponent(priceMaster) : 'ceny.html';
      price.dataset.bookingFallback = 'prices';
      actions.append(price);
    }
    container.append(actions);
    container.append(el('p', 'muted', 'Образ и список услуг остаются в VENERA. Откройте форму мастера, чтобы выбрать услуги и время.'));
  }

  function renderEditorial(state, diff) {
    var root = document.getElementById('momentsEditorial');
    if (!root) return;
    var eyebrow = root.querySelector('[data-m-eyebrow]');
    var title = root.querySelector('[data-m-title]');
    var sub = root.querySelector('[data-m-sub]');
    var pills = root.querySelector('[data-m-highlights]');
    var alertBox = root.querySelector('[data-m-alert]');
    if (!title || !pills) return;

    var m = Engine.pickEditorialMoment(state, diff);
    if (eyebrow) eyebrow.textContent = m.eyebrow;
    title.textContent = m.headline;
    if (sub) sub.textContent = m.sub;

    if (alertBox) {
      if (diff && (diff.selectedLost || diff.selectedChanged)) {
        alertBox.hidden = false;
        alertBox.textContent = diff.selectedChanged ? 'Стоимость или длительность изменились. Проверьте обновлённые условия и выберите вариант снова.'
          : 'Выбранное время больше не отображается в расписании. Выберите другое время или уточните его у мастера.';
        Ctx.clearOffer();
        document.dispatchEvent(new Event('venera:moment-invalidated'));
        document.dispatchEvent(new Event('venera:moment-update'));
      } else {
        if (Ctx.get().selectedOffer) alertBox.hidden = true;
      }
    }

    var ctx = Ctx.get();
    var selId = ctx.selectedOffer ? ctx.selectedOffer.id : null;
    pills.replaceChildren();
    if (!m.highlights.length) {
      pills.append(el('p', 'moments-availability-note', 'Актуальное время можно посмотреть в расписании мастера ниже.'));
      return;
    }

    m.highlights.forEach(function (offer) {
      var chip = el('button', 'moment-pill' + (selId === offer.id ? ' is-selected' : ''));
      chip.type = 'button';
      chip.dataset.momentChoice = offer.id;
      chip.setAttribute('aria-pressed', String(selId === offer.id));
      var t = el('strong', '', Core.formatDateRu(offer.date) + ' · ' + offer.time);
      var s = el('span', '', (Core.MASTER_LABELS[offer.master] || offer.master) + ' — ' + offer.serviceLabel);
      chip.append(t, s);
      chip.addEventListener('click', function () {
        selectMoment(offer);
        var conc = document.getElementById('moments-concierge');
        if (conc) conc.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'nearest' });
      });
      pills.append(chip);
    });
  }

  function availabilityNotice(state, masterId) {
    if (masterId) return Core.masterStatus(state, masterId).text;
    if (state && state.disconnected) return 'Посмотрите доступное время в Bumpix';
    var statuses = Object.values(state ? state.masterStates || {} : {});
    if (statuses.includes('ERROR')) return 'Посмотрите доступное время в Bumpix';
    if (statuses.includes('STALE')) return 'Посмотрите доступное время в Bumpix';
    if (statuses.length && statuses.every(function (s) { return s === 'NO_PUBLISHED_SCHEDULE'; })) {
      return 'Проверьте календари мастеров в Bumpix';
    }
    return 'Выберите мастера и посмотрите его календарь в Bumpix';
  }

  function renderConcierge(state) {
    var box = document.getElementById('momentsConciergeResults');
    if (!box) return;
    var ctxBanner = document.getElementById('momentsContextBanner');
    var ctx = Ctx.get();

    if (ctxBanner) {
      ctxBanner.replaceChildren();
      var parts = [];
      if (ctx.lookbookName) parts.push('Образ: ' + ctx.lookbookName);
      if (ctx.shadeName) parts.push('Оттенок: ' + ctx.shadeName);
      var hasOffer = ctx.selectedOffer && ctx.selectedOffer.validUntil > Date.now()/1000 && ctx.selectedOffer.starts > Date.now()/1000;
      if (hasOffer) {
        parts.push('Окно: ' + Core.formatDateRu(ctx.selectedOffer.date) + ', ' + ctx.selectedOffer.time + ' (' + (Core.MASTER_LABELS[ctx.selectedOffer.master] || ctx.selectedOffer.master) + ')');
      }
      if (parts.length) {
        ctxBanner.hidden = false;
        ctxBanner.append(el('span', '', 'Ваш контекст: ' + parts.join(' · ') + ' '));
        if (hasOffer) {
          var next = el('a', 'hero-textlink', 'Посмотреть расчёт');
          next.href = '#booking-review';
          ctxBanner.append(next);
        }
      } else {
        ctxBanner.hidden = true;
      }
    }

    box.replaceChildren();
    var scope = document.getElementById('moments-concierge');
    var scheduleOk = !!(state && !(state.mode === 'sim' && !state.online) && !state.disconnected
      && Object.values(state.masters || {}).some(function (m) { return m && m.status === 'OK'; }));
    if (scope) scope.dataset.vjSchedule = scheduleOk ? 'live' : 'fallback';
    if(!scheduleOk){
      var title=document.getElementById('momentsHeadline'), intro=document.querySelector('#momentsEditorial [data-m-sub]');
      if(title)title.textContent='Расписание мастеров';
      if(intro)intro.textContent='Откройте календарь мастера, чтобы выбрать услугу и время.';
    }
    if (!state || state.disconnected || (state.mode === 'sim' && !state.online)) {
      var msg = (state && state.running)
        ? 'Не хотите ждать? Выберите время в календаре мастера'
        : 'Выберите мастера. Свободное время видно в его календаре Bumpix.';
      bookingFallback(box, '', msg);
      return;
    }

    var status = activeMaster && Core.masterStatus(state, activeMaster);
    if (status && !['TODAY','UPCOMING','EMPTY'].includes(status.code)) {
      bookingFallback(box, activeMaster, status.text + '.');
      return;
    }

    var matches = Engine.matchConcierge(state, {
      intent: activeIntent === 'all' ? '' : activeIntent,
      master: activeMaster,
      maxPrice: activeBudget
    });

    if (!matches.length) {
      var verified = status ? ['TODAY','UPCOMING','EMPTY'].includes(status.code)
        : Object.values(state.masters).some(function (master) { return master.status === 'OK'; });
      bookingFallback(box, activeMaster || ctx.masterId, verified
        ? 'В опубликованных расписаниях нет окон по этим условиям.'
        : availabilityNotice(state) + '.');
      return;
    }

    var selId = ctx.selectedOffer ? ctx.selectedOffer.id : null;
    matches.forEach(function (offer) {
      box.append(renderOfferRow(offer, selId, selectMoment));
    });
  }

  function renderMasterBadges(state) {
    document.querySelectorAll('[data-master-live-status]').forEach(function (node) {
      var mid = node.getAttribute('data-master-live-status');
      var st = Core.masterStatus(state, mid);
      var confirmed = st.code === 'TODAY' || st.code === 'UPCOMING';
      node.dataset.statusCode = st.code;
      node.classList.toggle('is-confirmed', confirmed);
      node.replaceChildren();
      if (confirmed) {
        var ns = 'http://www.w3.org/2000/svg';
        var svg = document.createElementNS(ns, 'svg');
        svg.setAttribute('class', 'master-clock-icon');
        svg.setAttribute('viewBox', '0 0 16 16');
        svg.setAttribute('fill', 'none');
        svg.setAttribute('aria-hidden', 'true');
        var circle = document.createElementNS(ns, 'circle');
        circle.setAttribute('cx', '8');
        circle.setAttribute('cy', '8');
        circle.setAttribute('r', '6.25');
        circle.setAttribute('stroke', 'currentColor');
        circle.setAttribute('stroke-width', '1.4');
        var hand = document.createElementNS(ns, 'path');
        hand.setAttribute('d', 'M8 4.6v3.6l2.3 1.3');
        hand.setAttribute('stroke', 'currentColor');
        hand.setAttribute('stroke-width', '1.4');
        hand.setAttribute('stroke-linecap', 'round');
        hand.setAttribute('stroke-linejoin', 'round');
        svg.append(circle, hand);
        node.append(svg);
      }
      node.append(document.createTextNode(st.text));
    });
  }

  function renderStudioMatch(state) {
    var box = document.getElementById('momentsStudioMatch');
    if (!box) return;
    var ctx = Ctx.get();
    var list = box.querySelector('[data-studio-slots]');
    var head = box.querySelector('[data-studio-head]');
    if (!list) return;

    if (head) {
      var label = ctx.lookbookName ? 'Подобрать время под образ «' + ctx.lookbookName + '»'
        : ctx.shadeName ? 'Воплотить оттенок «' + ctx.shadeName + '» в студии'
        : 'Ближайшее время для маникюра';
      head.textContent = label;
    }

    list.replaceChildren();
    if (!state || !state.offers || !state.offers.length) {
      var status = ctx.masterId && Core.masterStatus(state, ctx.masterId);
      bookingFallback(list, ctx.masterId, status && !['TODAY','UPCOMING'].includes(status.code)
        ? status.text + '.' : availabilityNotice(state) + '.');
      return;
    }
    var matches = Engine.matchConcierge(state, {
      intent: 'coat',
      master: ctx.masterId || ''
    }).slice(0, 3);
    if (!matches.length) {
      bookingFallback(list, ctx.masterId, 'Посмотрите доступное время на странице мастера.');
      return;
    }
    var selId = ctx.selectedOffer ? ctx.selectedOffer.id : null;
    matches.forEach(function (offer) {
      list.append(renderOfferRow(offer, selId, selectMoment));
    });
  }

  function renderAll(state, diff) {
    var focused = document.activeElement;
    var choice = focused && (focused.dataset.momentChoice || focused.dataset.bookingFallback);
    var region = choice && focused.closest('[id]');
    lastState = state;
    renderEditorial(state, diff);
    renderConcierge(state);
    renderMasterBadges(state);
    renderStudioMatch(state);
    if (region) {
      var replacement = Array.from(region.querySelectorAll('[data-moment-choice], [data-booking-fallback]')).find(function (b) {
        return (b.dataset.momentChoice || b.dataset.bookingFallback) === choice;
      });
      if (replacement) replacement.focus({preventScroll:true});
      else {
        region.tabIndex = -1;
        region.focus({preventScroll:true});
      }
    }
  }

  function initConciergeControls() {
    var intentBar = document.getElementById('momentsIntents');
    if (intentBar) {
      intents.forEach(function (item) {
        var b = el('button', 'chip', item.label);
        b.type = 'button';
        b.setAttribute('aria-pressed', String(item.id === activeIntent));
        b.addEventListener('click', function () {
          activeIntent = item.id;
          intentBar.querySelectorAll('button').forEach(function (x) {
            x.setAttribute('aria-pressed', String(x === b));
          });
          renderConcierge(lastState);
        });
        intentBar.append(b);
      });
    }

    var masterSel = document.getElementById('momentsMasterFilter');
    if (masterSel) {
      var ctx = Ctx.get();
      if (ctx.masterId) { masterSel.value = ctx.masterId; activeMaster = ctx.masterId; }
      masterSel.addEventListener('change', function () {
        activeMaster = masterSel.value;
        Ctx.patch({ masterId: activeMaster || null });
        renderConcierge(lastState);
      });
    }

    var budgetSel = document.getElementById('momentsBudgetFilter');
    if (budgetSel) {
      activeBudget = Number(Ctx.get().budget) || 0;
      if (Array.from(budgetSel.options).some(function (option) { return Number(option.value) === activeBudget; })) budgetSel.value = String(activeBudget);
      budgetSel.addEventListener('change', function () {
        activeBudget = Number(budgetSel.value || 0);
        Ctx.patch({ budget: activeBudget || null });
        renderConcierge(lastState);
      });
    }
  }

  function initLookbookAndColorLab() {
    // 1. LOOKBOOK: "Хочу такой образ"
    document.querySelectorAll('[data-collection-try]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (document.getElementById('nailCanvas')) {
          setTimeout(function () { renderStudioMatch(lastState); }, 0);
          return;
        }
        Ctx.patch({
          lookbookName: btn.dataset.collectionName || 'Образ VENERA',
          shadeHex: btn.dataset.hex || '',
          shadeName: btn.dataset.name || '',
          shape: btn.dataset.shape || '',
          finish: btn.dataset.finish || ''
        });
        renderStudioMatch(lastState);
      });
    });

    // 2. COLOR LAB (nail-studio.html): "Воплотить этот оттенок"
    var palette = document.getElementById('editorialPalette');
    var embodyBtn = document.getElementById('embodyShadeBtn');
    if (palette && embodyBtn) {
      palette.addEventListener('click', function (e) {
        var tile = e.target.closest('.palette-tile');
        if (!tile) return;
        setTimeout(function () {
          var options = Array.from(palette.querySelectorAll('.palette-tile[aria-pressed="true"]'));
          var active = options.find(function (item) {return item === tile;}) || options[options.length - 1];
          var hex = active && /^#[0-9a-f]{6}$/i.test(active.dataset.hex || '') ? active.dataset.hex : '';
          Ctx.patch({ shadeName: active ? active.dataset.name : '', shadeHex: hex });
        }, 0);
      });
    }

    // 3. Configurator (idei-manikyura.html): save configurator context on change
    var nailMaster = document.getElementById('nailMaster');
    var lookName = document.getElementById('lookName');
    if (nailMaster) {
      nailMaster.addEventListener('change', function () {
        Ctx.patch({ masterId: nailMaster.value });
        renderStudioMatch(lastState);
      });
    }
    if (lookName) {
      lookName.addEventListener('input', function () {
        Ctx.patch({ lookbookName: lookName.value.trim() });
        renderStudioMatch(lastState);
      });
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    initConciergeControls();
    initLookbookAndColorLab();
    renderAll(null, null);

    var adapter = window.VeneraMoments.createSyncAdapter(function (payload) {
      renderAll(payload.state, payload.diff);
      document.dispatchEvent(new Event('venera:moment-update'));
    });
    window.VeneraMoments.adapter = adapter;
    var sections = Array.from(document.querySelectorAll('#moments-concierge,#momentsStudioMatch,[data-master-live-status]'));
    if (!sections.length) return;
    if (!window.IntersectionObserver) {
      adapter.start();
      return;
    }
    var observer = new IntersectionObserver(function (entries) {
      if (!entries.some(function (entry) { return entry.isIntersecting; })) return;
      observer.disconnect();
      adapter.start();
    }, {rootMargin:'180px'});
    sections.forEach(function (section) { observer.observe(section); });
  });
})();
