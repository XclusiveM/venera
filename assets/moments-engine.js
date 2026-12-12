/* VENERA MOMENTS — Reusable Core, Commercial Engine, Visit Context & Sync Adapter (NE TAK) */
(function (root) {
  'use strict';

  var MASTER_MAP = { v: 'venera', j: 'julia', d: 'diana' };
  var MASTER_REV = { venera: 'v', julia: 'j', diana: 'd' };
  var MASTER_LABELS = { venera: 'Венера', julia: 'Юлия', diana: 'Диана' };
  var MASTER_URLS = {
    venera: 'https://bumpix.net/188382',
    julia: 'https://bumpix.net/463374',
    diana: 'https://bumpix.net/561250'
  };
  var SERVICE_LABELS = {
    manicure: 'Маникюр без покрытия',
    coat: 'Маникюр с гель-лаком',
    pedicure: 'Педикюр с гель-лаком'
  };

  function mskTodayIso(nowMs) {
    var d = new Date((nowMs || Date.now()) + 3 * 3600 * 1000);
    return d.toISOString().slice(0, 10);
  }

  function formatDateRu(iso) {
    if (!iso || iso.length < 10) return '';
    var today = mskTodayIso();
    var tom = mskTodayIso(Date.now() + 86400 * 1000);
    if (iso === today) return 'Сегодня';
    if (iso === tom) return 'Завтра';
    var parts = iso.split('-');
    var months = ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
    return Number(parts[2]) + ' ' + (months[Number(parts[1]) - 1] || parts[1]);
  }

  /* ---------- 1. AvailabilityCore ---------- */
  var AvailabilityCore = {
    MASTER_MAP: MASTER_MAP,
    MASTER_REV: MASTER_REV,
    MASTER_LABELS: MASTER_LABELS,
    MASTER_URLS: MASTER_URLS,
    SERVICE_LABELS: SERVICE_LABELS,
    formatDateRu: formatDateRu,

    normalizeState: function (raw) {
      if (!raw || typeof raw !== 'object') return null;
      // Support both live mode (/live/state) and simulator mode (/snapshot)
      if (Array.isArray(raw.offers)) {
        return {
          mode: 'live',
          revision: Number(raw.revision || 0),
          running: !!raw.running,
          maxAge: Number(raw.maxAge) || 360,
          masters: raw.masters || {},
          masterStates: raw.masterStates || {},
          offers: raw.offers.map(function (o) {
            return {
              id: o.id,
              master: MASTER_MAP[o.master] || o.master,
              rawMaster: o.master,
              service: o.service,
              serviceId: o.serviceId,
              serviceLabel: SERVICE_LABELS[o.service] || o.service,
              date: o.date,
              time: o.time,
              minute: o.minute,
              weekday: o.weekday,
              duration: o.duration,
              price: o.price,
              priceStatus: o.priceStatus || null,
              starts: o.starts
            };
          })
        };
      }
      // Simulator /snapshot format (online, revision, busy, checked)
      if (typeof raw.online === 'boolean') {
        var today = mskTodayIso();
        var times = [1020, 1080, 1140, 1200];
        var busy = Array.isArray(raw.busy) ? raw.busy : [];
        var simOffers = [];
        if (raw.online) {
          times.forEach(function (t) {
            var free = !busy.some(function (b) { return t < b[1] && t + 60 > b[0]; });
            if (free) {
              var hh = String(Math.floor(t / 60)).padStart(2, '0');
              var mm = String(t % 60).padStart(2, '0');
              simOffers.push({
                id: 'sim-v-' + today + '-' + t,
                master: 'venera',
                rawMaster: 'v',
                service: 'coat',
                serviceLabel: SERVICE_LABELS.coat,
                date: today,
                time: hh + ':' + mm,
                minute: t,
                weekday: new Date().getDay() === 0 ? 6 : new Date().getDay() - 1,
                duration: 90,
                price: 2500,
                starts: Date.now() / 1000 + 3600
              });
            }
          });
        }
        return {
          mode: 'sim',
          revision: Number(raw.revision || 0),
          online: raw.online,
          checked: raw.checked,
          changed: raw.changed,
          masters: { v: { status: raw.online ? 'OK' : 'OFFLINE', count: simOffers.length } },
          offers: simOffers
        };
      }
      return null;
    },

    // Cluster nearby 15-min starts into independent time windows; if uniqueSlot is true, avoid repeating the same master+date+time for different services
    clusterOffers: function (offers, minGapMinutes, uniqueSlot) {
      var gap = minGapMinutes || 60;
      var sorted = (offers || []).slice().sort(function (a, b) {
        if (a.date !== b.date) return a.date < b.date ? -1 : 1;
        if (a.minute !== b.minute) return a.minute - b.minute;
        // Prefer 'coat' (manicure with gel) as primary representative when deduplicating
        return (a.service === 'coat' ? 0 : 1) - (b.service === 'coat' ? 0 : 1);
      });
      var picked = [];
      var lastByKey = {};
      sorted.forEach(function (o) {
        var key = uniqueSlot ? (o.master + '|' + o.date) : (o.master + '|' + o.service + '|' + o.date);
        if (lastByKey[key] === undefined || (o.minute - lastByKey[key]) >= gap) {
          picked.push(o);
          lastByKey[key] = o.minute;
        }
      });
      return picked;
    },

    freshState: function (state, now) {
      if (!state || state.mode !== 'live') return state;
      var masters = {};
      var statuses = Object.assign({}, state.masterStates);
      Object.keys(state.masters).forEach(function (key) {
        var m = state.masters[key];
        if (m.checked > 0 && now - m.checked <= state.maxAge) masters[key] = m;
        else if (state.masterStates) statuses[key] = m.status === 'ERROR' ? 'ERROR' : 'STALE';
      });
      if (!Object.keys(masters).length && !state.masterStates) return null;
      return Object.assign({}, state, { masters: masters, masterStates: statuses, offers: state.offers.filter(function (o) {
        return o.starts > now && masters[o.rawMaster] && masters[o.rawMaster].status === 'OK';
      }).map(function (o) { return Object.assign({}, o, {validUntil: masters[o.rawMaster].checked + state.maxAge}); }) });
    },

    diffOffers: function (prev, next, selected) {
      var plain = { added: [], removed: [], selectedLost: false, selectedChanged: false };
      if (!next) return plain;
      var nextIds = new Set(next.offers.map(function (o) { return o.id; }));
      var ids = selected ? (selected.componentIds || [selected.id]) : [];
      var master = selected && next.masters[MASTER_REV[selected.master]];
      plain.selectedLost = Boolean(ids.length && master && master.status === 'OK' &&
        ids.some(function (id) { return !nextIds.has(id); }));
      if (ids.length && !plain.selectedLost && master && master.status === 'OK') {
        var chosen = next.offers.filter(function(o){return ids.includes(o.id);});
        plain.selectedChanged = chosen.length === ids.length && (
          chosen.reduce(function(n,o){return n+o.price;},0) !== selected.price ||
          chosen.reduce(function(n,o){return n+o.duration;},0) !== selected.duration);
      }
      if (prev) {
        var prevIds = new Set(prev.offers.map(function (o) { return o.id; }));
        plain.added = next.offers.filter(function (o) {
          var previous = prev.masters[o.rawMaster];
          return !prevIds.has(o.id) && previous && previous.status === 'OK';
        });
        plain.removed = prev.offers.filter(function (o) { return !nextIds.has(o.id); });
      }
      return plain;
    },

    masterStatus: function (state, masterId) {
      if (!state || !state.masters) return { code: 'UNKNOWN', text: 'Время можно выбрать в Bumpix' };
      var key = MASTER_REV[masterId];
      var m = state.masters[key];
      if (state.disconnected) return { code: 'DISCONNECTED', text: 'Посмотрите доступное время в Bumpix' };
      var status = m ? m.status : (state.masterStates || {})[key];
      if (status === 'NO_PUBLISHED_SCHEDULE') return { code: 'UNPUBLISHED', text: 'Проверьте календарь мастера в Bumpix' };
      if (status === 'STALE') return { code: 'STALE', text: 'Посмотрите доступное время в Bumpix' };
      if (status === 'ERROR') return { code: 'ERROR', text: 'Посмотрите доступное время в Bumpix' };
      if (!m || status !== 'OK') return { code: 'UNAVAILABLE', text: 'Время можно выбрать в Bumpix' };

      var myOffers = state.offers.filter(function (o) { return o.master === masterId; });
      if (!myOffers.length) return { code: 'EMPTY', text: 'Свободных окон пока нет' };

      var today = mskTodayIso();
      var hasToday = myOffers.some(function (o) { return o.date === today; });
      var first = myOffers[0];
      if (hasToday) return { code: 'TODAY', text: 'Есть время сегодня · ближайшее в ' + first.time, nearest: first };
      return { code: 'UPCOMING', text: 'Ближайшее время: ' + formatDateRu(first.date) + ', ' + first.time, nearest: first };
    }
  };

  /* ---------- 2. CommercialEngine ---------- */
  var CommercialEngine = {
    categorize: function (offer, addedIds) {
      var cats = [];
      var today = mskTodayIso();
      if (addedIds && addedIds.has(offer.id)) cats.push('AGAIN');
      if (offer.date === today) cats.push('TODAY');
      if (offer.minute >= 1080) cats.push('EVENING');
      if (offer.weekday === 5 || offer.weekday === 6) cats.push('WEEKEND');
      if (offer.duration <= 60) cats.push('QUICK_MOMENT');
      if (offer.date > today) cats.push('PLAN_AHEAD');
      return cats;
    },

    pickEditorialMoment: function (state, diff) {
      if (!state || (state.mode === 'sim' && !state.online)) {
        return {
          code: 'UNAVAILABLE',
          eyebrow: 'VENERA MOMENTS',
          headline: 'Время для себя',
          sub: 'Подскажите удобный день и мастера — мы подберём спокойное время в студии.',
          highlights: []
        };
      }
      var all = state.offers || [];
      if (!all.length) {
        return {
          code: 'EMPTY',
          eyebrow: 'VENERA MOMENTS',
          headline: 'Запланируйте следующий красивый день',
          sub: 'Сейчас открытые окна в расписании обновляются — вы можете выбрать удобный день в Bumpix или написать нам.',
          highlights: []
        };
      }

      var today = mskTodayIso();
      var added = (diff && diff.added) || [];
      var addedIds = new Set(added.map(function (o) { return o.id; }));
      var todayOffers = AvailabilityCore.clusterOffers(all.filter(function (o) { return o.date === today; }), 90, true);
      var eveningOffers = AvailabilityCore.clusterOffers(all.filter(function (o) { return o.minute >= 1080; }), 90, true);

      if (added.length && added.length < all.length) {
        return {
          code: 'AGAIN',
          eyebrow: 'Приятная неожиданность',
          headline: 'Освободилось время для визита',
          sub: 'В расписании только что открылось новое окно. Удобно, если вы ждали ближайшую запись.',
          highlights: AvailabilityCore.clusterOffers(added, 90, true).slice(0, 3)
        };
      }
      if (todayOffers.length === 1) {
        return {
          code: 'SINGLE_FIT',
          eyebrow: 'Ваш момент',
          headline: 'Ваш момент ещё впереди',
          sub: 'Подобрали вариант на сегодня. Доступность времени уточняется в Bumpix.',
          highlights: todayOffers.slice(0, 1)
        };
      }
      if (todayOffers.length > 1) {
        return {
          code: 'TODAY',
          eyebrow: 'Время для себя',
          headline: 'Сегодня — хороший день для себя',
          sub: 'В расписании мастеров есть открытое время уже сегодня. Выберите удобный момент.',
          highlights: todayOffers.slice(0, 3)
        };
      }
      if (eveningOffers.length) {
        return {
          code: 'EVENING',
          eyebrow: 'Вечер для себя',
          headline: 'Оставьте вечер для красоты',
          sub: 'На ближайшие дни доступны вечерние окна после работы — без спешки и суеты.',
          highlights: eveningOffers.slice(0, 3)
        };
      }
      var weekend = AvailabilityCore.clusterOffers(all.filter(function (o) { return o.weekday >= 5; }), 90, true);
      if (weekend.length) {
        return { code: 'WEEKEND', eyebrow: 'Выходные для себя', headline: 'Время для визита в выходные',
          sub: 'Выберите мастера и проверьте свободное время в Bumpix.', highlights: weekend.slice(0, 3) };
      }
      var upcoming = AvailabilityCore.clusterOffers(all, 120, true);
      return {
        code: 'PLAN_AHEAD',
        eyebrow: 'Красота в вашем ритме',
        headline: 'Запланируйте следующий красивый день',
        sub: 'Ближайшие свободные окна уже открыты. Выберите мастера и комфортное время.',
        highlights: upcoming.slice(0, 3)
      };
    },

    findCombos: function (offers, maxCount) {
      // Find BEAUTY_RITUAL: coat/manicure + pedicure back-to-back with same master on same date
      var byMasterDate = {};
      offers.forEach(function (o) {
        var k = o.master + '|' + o.date;
        if (!byMasterDate[k]) byMasterDate[k] = [];
        byMasterDate[k].push(o);
      });
      var combos = [];
      Object.keys(byMasterDate).forEach(function (k) {
        var list = byMasterDate[k];
        var hands = list.filter(function (x) { return x.service === 'coat' || x.service === 'manicure'; });
        var feet = list.filter(function (x) { return x.service === 'pedicure'; });
        for (var i = 0; i < hands.length; i++) {
          var h = hands[i];
          var endH = h.minute + h.duration;
          var matchF = feet.find(function (f) { return f.minute >= endH && f.minute <= endH + 15; });
          if (matchF) {
            combos.push({
              id: h.id + '+combo',
              isCombo: true,
              category: 'BEAUTY_RITUAL',
              master: h.master,
              service: 'combo',
              serviceIds: [h.serviceId, matchF.serviceId],
              componentIds: [h.id, matchF.id],
              serviceLabel: h.serviceLabel + ' + ' + matchF.serviceLabel,
              date: h.date,
              time: h.time,
              minute: h.minute,
              duration: h.duration + matchF.duration,
              price: h.price + matchF.price,
              validUntil: Math.min(h.validUntil || Infinity, matchF.validUntil || Infinity),
              starts: h.starts
            });
            break; // max 1 combo per master/date to avoid flooding
          }
        }
      });
      return combos.slice(0, maxCount || 4);
    },

    matchConcierge: function (state, query) {
      if (!state || !state.offers || !state.offers.length) return [];
      var q = query || {};
      var today = mskTodayIso();

      if (q.intent === 'combo') {
        var combos = this.findCombos(state.offers.filter(function (o) { return !q.master || o.master === q.master; }), Infinity);
        if (q.master) combos = combos.filter(function (c) { return c.master === q.master; });
        if (q.maxPrice) combos = combos.filter(function (c) { return c.price <= q.maxPrice; });
        return combos.slice(0, 4);
      }

      var filtered = state.offers.filter(function (o) {
        if (q.master && o.master !== q.master) return false;
        if (q.maxPrice && o.price > q.maxPrice) return false;
        if (q.intent === 'manicure' && o.service !== 'manicure' && o.service !== 'coat') return false;
        if (q.intent === 'coat' && o.service !== 'coat') return false;
        if (q.intent === 'natural' && o.service !== 'manicure') return false;
        if (q.intent === 'event' && o.service !== 'coat' && o.service !== 'pedicure') return false;
        if (q.intent === 'quick' && o.duration > 60) return false;
        if (q.intent === 'today' && o.date !== today) return false;
        if (q.intent === 'evening' && o.minute < 1080) return false;
        if (q.intent === 'weekend' && o.weekday !== 5 && o.weekday !== 6) return false;
        return true;
      });

      var clustered = AvailabilityCore.clusterOffers(filtered, 90, !q.intent || q.intent === 'today' || q.intent === 'evening' || q.intent === 'weekend');
      return clustered.slice(0, 5).map(function (o) {
        var tag = o.date === today ? 'TODAY'
          : o.minute >= 1080 ? 'EVENING'
          : (o.weekday === 5 || o.weekday === 6) ? 'WEEKEND'
          : o.duration <= 60 ? 'QUICK_MOMENT'
          : 'PERFECT_FIT';
        return Object.assign({}, o, { category: tag });
      });
    }
  };

  /* ---------- 3. VisitContext ---------- */
  var CTX_KEY = 'venera_visit_context_v1';
  var listeners = [];
  function isOfferFresh(offer) {
    var now = Date.now() / 1000;
    return Boolean(offer && offer.validUntil > now && offer.starts > now);
  }
  function withoutOffer(context) {
    var offer = context.selectedOffer;
    var next = Object.assign({}, context, { selectedOffer: null, pendingOffer: false });
    if (offer) {
      [['masterId','master'], ['serviceHint','serviceLabel'], ['date','date'], ['timePref','time']].forEach(function (keys) {
        if (next[keys[0]] === offer[keys[1]]) delete next[keys[0]];
      });
    }
    return next;
  }
  var VisitContext = {
    get: function () {
      try {
        var raw = sessionStorage.getItem(CTX_KEY);
        var context = raw ? JSON.parse(raw) : {};
        if (!context || typeof context !== 'object' || Array.isArray(context)) return {};
        if (!context.selectedOffer || isOfferFresh(context.selectedOffer)) return context;
        var clean = withoutOffer(context);
        try { sessionStorage.setItem(CTX_KEY, JSON.stringify(clean)); } catch (e) {}
        return clean;
      } catch (e) { return {}; }
    },
    isOfferFresh: isOfferFresh,
    patch: function (partial) {
      var next = Object.assign({}, this.get(), partial || {});
      next.updatedAt = Date.now();
      try { sessionStorage.setItem(CTX_KEY, JSON.stringify(next)); } catch (e) {}
      listeners.forEach(function (fn) { try { fn(next); } catch (e) {} });
      return next;
    },
    clearOffer: function () {
      var current = this.get();
      var clean = withoutOffer(current);
      var diff = { selectedOffer: null, pendingOffer: false };
      ['masterId', 'serviceHint', 'date', 'timePref'].forEach(function (key) {
        if (key in current && !(key in clean)) diff[key] = null;
      });
      return this.patch(diff);
    },
    subscribe: function (fn) {
      if (typeof fn === 'function') listeners.push(fn);
    }
  };

  /* ---------- 4. ScheduleSyncAdapter ---------- */
  function resolveEndpoints() {
    var cfg = root.VENERA_MOMENTS_CONFIG || {};
    var location = root.location || {};
    var local = /^(localhost|127(?:\.\d+){3}|192\.168\.|10\.)/.test(location.hostname || '');
    if (cfg.stateUrl && cfg.eventsUrl) return cfg;
    if (local && location.port !== '8145') return { disabled: true };
    // Production domain relative routes (no localhost in production build)
    return {
      stateUrl: '/api/moments/state',
      eventsUrl: '/api/moments/events',
      isSim: false
    };
  }

  function createSyncAdapter(onUpdate) {
    var ep = resolveEndpoints();
    var current = null;
    var receivedAt = 0;
    var inFlight = false;
    var es = null;
    var backoff = 4000;
    var deliveryInterval = 5000;
    var lastSSE = 0;
    var channel = 'CONNECTING';
    var timer = null;
    var nextPollAt = 0;
    var rawState = null;
    var viewKey = null;

    function updateView(via) {
      var norm = AvailabilityCore.freshState(rawState, Date.now() / 1000);
      if (via === 'DISCONNECTED') {
        norm = { mode: 'live', disconnected: true, masters: {}, offers: [] };
      }
      var key = norm ? JSON.stringify([norm.mode, norm.revision, norm.running, norm.disconnected,
        norm.offers.map(function (o) { return o.id; }), norm.masters, norm.masterStates]) : '';
      if (key === viewKey) return;
      viewKey = key;
      var diff = AvailabilityCore.diffOffers(current, norm, VisitContext.get().selectedOffer);
      current = norm;
      onUpdate({ state: current, diff: diff, channel: via, receivedAt: receivedAt });
    }

    function deliver(raw, via) {
      var norm = AvailabilityCore.normalizeState(raw);
      if (!norm || (norm.mode === 'sim' && !ep.isSim)) return;
      rawState = norm;
      receivedAt = Date.now();
      channel = via;
      backoff = 4000;
      nextPollAt = 0;
      updateView(via);
    }

    function poll() {
      if (inFlight || Date.now() < nextPollAt) return;
      inFlight = true;
      var requestState = rawState;
      var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      var tid = ctrl ? setTimeout(function () { ctrl.abort(); }, 4500) : null;
      fetch(ep.stateUrl, { cache: 'no-store', signal: ctrl ? ctrl.signal : undefined })
        .then(function (r) { if (!r.ok) throw Error('HTTP ' + r.status); return r.json(); })
        .then(function (data) { if (rawState === requestState) deliver(data, 'HTTP_FALLBACK'); })
        .catch(function () {
          if (rawState !== requestState) return;
          channel = 'DISCONNECTED';
          backoff = Math.min(30000, Math.round(backoff * 1.5));
          nextPollAt = Date.now() + backoff;
          updateView(channel);
        })
        .finally(function () {
          if (tid) clearTimeout(tid);
          inFlight = false;
        });
    }

    function connectSSE() {
      if (typeof EventSource === 'undefined') { poll(); return; }
      try {
        es = new EventSource(ep.eventsUrl);
        es.addEventListener('heartbeat', function () {
          lastSSE = Date.now();
          if (channel === 'DISCONNECTED' && rawState) {
            channel = 'SSE';
            updateView(channel);
          }
        });
        es.onmessage = function (e) {
          lastSSE = Date.now();
          nextPollAt = 0;
          try { deliver(JSON.parse(e.data), 'SSE'); } catch (err) {}
        };
        es.onerror = function () {
          poll();
        };
      } catch (e) {
        poll();
      }
    }

    function start() {
      if (ep.disabled) {
        onUpdate({ state: null, diff: null, channel: 'OFFLINE_STATIC', receivedAt: Date.now() });
        return;
      }
      poll();
      connectSSE();
      timer = setInterval(function () {
        updateView(channel);
        if (!es || es.readyState !== 1 || Date.now() - lastSSE >= 10000) poll();
      }, deliveryInterval);
    }

    function stop() {
      if (timer) clearInterval(timer);
      if (es) es.close();
    }

    return { start: start, stop: stop, poll: poll, getEndpoints: function () { return ep; } };
  }

  root.VeneraMoments = {
    AvailabilityCore: AvailabilityCore,
    CommercialEngine: CommercialEngine,
    VisitContext: VisitContext,
    createSyncAdapter: createSyncAdapter
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
