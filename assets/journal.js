(() => {
  const grid = document.getElementById('journalGrid');
  const filtersEl = document.getElementById('journalFilters');
  const readerEl = document.getElementById('journalReader');
  const issueStatus = document.getElementById('journalIssueStatus');
  const listWrap = document.getElementById('journalListWrap');
  if (!grid || !filtersEl) return;

  let allArticles = [];
  let currentCat = 'all';
  let readerCatalog;

  function esc(str) {
    return String(str || '').replace(/[&<>"']/g, c => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  const textCovers = Object.freeze({"smart-pedikyur-bez-lezvij": "Смарт-педикюр", "nuzhen-li-pereryv-mezhdu-pokrytiyami": "Без покрытия", "muzhskoj-manikyur-bez-glyanca": "Без блеска"});

  // Widths are the existing same-image WebP files, not display dimensions.
  const cardCoverWidths = Object.freeze({
    'gallery/27': [412,768], 'diana/07': [480,764],
    'gallery/16': [412,576],
  });
  const narrowCardCover='calc(100vw - clamp(32px, 8vw, 96px) - 2px)';
  const regularCardSizes='auto, (max-width:620px) '+narrowCardCover+
    ', (max-width:960px) calc(46vw - 12px), (max-width:1200px) calc(30.67vw - 15.33px), (max-width:1330px) calc(33.33vw - 47.33px), 396px';
  const featuredCardSizes='auto, (max-width:670px) '+narrowCardCover+
    ', (max-width:1200px) calc(51.52vw - 1.12px), (max-width:1330px) calc(56vw - 54.88px), 690px';

  function cardCoverAttrs(src, featured) {
    const m=/^assets\/photos\/((?:diana|gallery)\/\d{2})-full\.webp$/.exec(src||'');
    const widths=m&&cardCoverWidths[m[1]];
    if(!widths) return '';
    const thumb=src.replace('-full.webp','-thumb.webp');
    return ' srcset="'+esc(thumb)+' '+widths[0]+'w, '+esc(src)+' '+widths[1]+'w" sizes="'+(featured?featuredCardSizes:regularCardSizes)+'"';
  }

  function renderCards() {
    const issueLead = 'french-i-mikrofrench-v-2026';
    const isIssue = currentCat === 'all';
    const items = isIssue
      ? [...allArticles.filter(a => a.slug === issueLead), ...allArticles.filter(a => a.slug !== issueLead)]
      : allArticles.filter(a => a.category === currentCat);
    grid.classList.toggle('journal-issue-grid', isIssue);
    if (issueStatus) issueStatus.textContent = isIssue ? '' : 'Материалов в рубрике: ' + items.length;


    grid.innerHTML = items.map(a => `
      <article class="journal-card${isIssue && a.slug === issueLead ? ' journal-issue-feature' : ''}" data-journal-cover="${esc(a.slug)}">
        <a class="journal-card-media" href="article-${encodeURIComponent(a.slug)}.html">
          ${a.cover ? `<img src="${esc(a.cover)}"${cardCoverAttrs(a.cover,isIssue && a.slug === issueLead)} alt="${esc(a.coverAlt)}" width="800" height="600" loading="lazy" decoding="async">` : `<span class="journal-editorial-cover"><small aria-hidden="true">VENERA JOURNAL</small>${esc(textCovers[a.slug] || a.categoryLabel)}</span>`}
          <span class="journal-cat-badge">${esc(a.categoryLabel)}</span>
          ${a.cover ? '' : `<span class="vj-sr">${esc(a.title)}</span>`}
        </a>
        <div class="journal-card-body">
          <div class="journal-card-meta">${isIssue && a.slug === issueLead ? '<span class="journal-issue-pick">Выбор редакции</span>' : ''}<span>${esc(a.readTime)} чтения</span></div>
          ${a.cover && a.coverSource ? `<div class="venera-image-credit" data-journal-cover-source>${esc(a.coverSource)}</div>` : ''}
          <h3><a href="article-${encodeURIComponent(a.slug)}.html">${esc(a.title)}</a></h3>
          <p>${esc(a.excerpt)}</p>
          <a class="hero-textlink journal-read-link" href="article-${encodeURIComponent(a.slug)}.html">Читать статью →</a>
        </div>
      </article>
    `).join('');
    for (const img of grid.querySelectorAll('.journal-card-media img')) {
      const showTextCover = () => {
        if (!img.isConnected) return;
        const card = img.closest('.journal-card');
        const meta = items.find(art => art.slug === card?.dataset.journalCover);
        if (!meta) return;
        const cover = document.createElement('span');
        cover.className = 'journal-editorial-cover';
        const mark = document.createElement('small');
        mark.setAttribute('aria-hidden', 'true');
        mark.textContent = 'VENERA JOURNAL';
        cover.append(mark, textCovers[meta.slug] || meta.categoryLabel);
        img.parentElement.setAttribute('aria-label', meta.title);
        img.replaceWith(cover);
        card.querySelector('[data-journal-cover-source]')?.remove();
      };
      // A lazy srcset can report complete with no chosen source yet (WebKit).
      img.addEventListener('error', showTextCover, {once:true});
    }
  }

  function articleMarkup(article) {
    const blocks = article.editorialBlocks || (article.body || []).map(text => ({type:'paragraph', text}));
    return blocks.map(block => block.type === 'heading'
      ? `<h3>${esc(block.text)}</h3>` : `<p>${esc(block.text)}</p>`).join('');
  }

  function loadReaderCatalog() {
    if (!readerCatalog) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 4500);
      readerCatalog = fetch('data/journal.json',{signal:controller.signal})
        .then(response => {
          if (!response.ok) throw new Error('Journal catalog unavailable');
          return response.json();
        })
        .catch(() => {
          readerCatalog = undefined;
          return null;
        })
        .finally(() => clearTimeout(timeout));
    }
    return readerCatalog;
  }

  function openArticle(slug, pushState = true) {
    const art = allArticles.find(a => a.slug === slug);
    if (!art || !readerEl || !listWrap) {
      if (readerEl) readerEl.hidden = true;
      if (listWrap) listWrap.hidden = false;
      return;
    }

    const related = allArticles
      .filter(a => a.slug !== art.slug && a.category === art.category)
      .slice(0, 2);
    if (related.length < 2) {
      allArticles.forEach(a => {
        if (related.length < 2 && a.slug !== art.slug && !related.includes(a)) related.push(a);
      });
    }

    const mensEstimateArticle = art.slug === "muzhskoj-manikyur-bez-glyanca";
    const relatedLinksHtml = (art.relatedServices || []).map((l, i) =>
      `<a class="btn${mensEstimateArticle && i === 0 ? "" : " btn-ghost"}" href="${esc(l.href)}">${esc(l.label)}</a>`
    ).join('');

    readerEl.innerHTML = `
      <div class="journal-reader-top">
        <button type="button" class="hero-textlink" id="journalBackBtn">← Все статьи журнала</button>
        <span class="journal-cat-badge journal-cat-inline">${esc(art.categoryLabel)} · ${esc(art.readTime)} чтения</span>
      </div>
      <h2 class="journal-article-title" id="journalReaderTitle" tabindex="-1">${esc(art.title)}</h2>
      <p class="journal-article-lead">${esc(art.excerpt)}</p>
      ${art.cover ? `<figure class="journal-article-cover">
        <img src="${esc(art.cover)}" alt="${esc(art.coverAlt)}" width="960" height="720" loading="eager" decoding="async">
      ${art.coverSource ? `<figcaption class="venera-image-credit" data-journal-cover-source>${esc(art.coverSource)}</figcaption>` : ''}
      </figure>` : ''}
      <div class="journal-article-body">
        <div class="journal-reader-prose">${articleMarkup(art)}</div>
        <p><a href="article-${encodeURIComponent(art.slug)}.html">Полная статья с иллюстрациями, сравнениями и источниками</a></p>
      </div>
      <div class="journal-article-cta">
        <strong>Связанные разделы студии</strong>
        <div class="journal-cta-links">
          ${relatedLinksHtml}
          ${mensEstimateArticle ? "" : '<a class="btn" href="index.html#moments-concierge">Посмотреть профили и время в Bumpix</a>'}
        </div>
      </div>
      <div class="journal-related">
        <h3>Читайте также</h3>
        <div class="journal-related-grid">
          ${related.map(r => `
            <a class="journal-related-card" href="journal.html?article=${encodeURIComponent(r.slug)}" data-open-article="${esc(r.slug)}">
              <span>${esc(r.categoryLabel)}</span>
              <strong>${esc(r.title)}</strong>
            </a>
          `).join('')}
        </div>
      </div>
    `;

    listWrap.hidden = true;
    readerEl.hidden = false;
    readerEl.setAttribute("aria-labelledby","journalReaderTitle");
    if (pushState) {
      const u = new URL(location.href);
      u.searchParams.set('article', slug);
      history.pushState({ article: slug }, '', u.toString());
    }
    const cover = readerEl.querySelector('.journal-article-cover img');
    if(cover){
      const hideMissingCover=()=>{cover.closest('figure').hidden=true;};
      cover.addEventListener('error', hideMissingCover,{once:true});
      if(cover.complete&&!cover.naturalWidth)hideMissingCover();
    }
    if (!art.editorialBlocks && !art.body) {
      const prose = readerEl.querySelector('.journal-reader-prose');
      const status = document.createElement('p');
      status.className = 'muted';
      status.setAttribute('role','status');
      const retry = document.createElement('button');
      retry.type='button';
      retry.className='hero-textlink';
      retry.textContent='Повторить загрузку';
      function hydrate(fromRetry) {
        const retainFocus=fromRetry && document.activeElement===retry;
        retry.disabled=true;
        status.textContent='Загружаем текст…';
        loadReaderCatalog().then(data => {
          if (!prose.isConnected) return;
          const expanded = data?.articles?.find(item => item.slug === slug && item.status === 'published');
          if (expanded && (expanded.editorialBlocks || expanded.body)){
            prose.innerHTML = articleMarkup(expanded);
            if(retainFocus && (document.activeElement===document.body || document.activeElement===retry)){
              const text=prose.querySelector('p,h3');
              if(text){text.tabIndex=-1;text.focus();}
            }
          } else {
            status.textContent='Текст не загрузился. Повторите попытку или откройте полную статью.';
            retry.disabled=false;
            if(!retry.isConnected)prose.append(retry);
            if(retainFocus && document.activeElement===document.body)retry.focus();
          }
        });
      }
      prose.append(status);
      retry.addEventListener('click',()=>hydrate(true));
      hydrate(false);
    }
    const heading = readerEl.querySelector('#journalReaderTitle');
    heading.focus({ preventScroll: true });
    // The source grid and reader exchange visibility. Scroll after the new
    // layout is committed, so scroll anchoring cannot leave focus offscreen.
    requestAnimationFrame(() => {
      if (!readerEl.hidden && document.activeElement === heading) {
        readerEl.scrollIntoView({ block: 'start', behavior: 'instant' });
      }
    });
  }

  function closeArticle(pushState = true) {
    if (!readerEl || !listWrap) return;
    const wasOpen = !readerEl.hidden;
    readerEl.hidden = true;
    listWrap.hidden = false;
    if (wasOpen) {
      const selectedFilter = filtersEl.querySelector('[aria-pressed="true"]');
      selectedFilter?.focus({ preventScroll: true });
      listWrap.scrollIntoView({ block: 'start', behavior: 'instant' });
    }
    if (pushState) {
      const u = new URL(location.href);
      u.searchParams.delete('article');
      history.pushState({}, '', u.toString());
    }
  }

  document.addEventListener('click', e => {
    const opener = e.target.closest('[data-open-article]');
    if (opener && e.button === 0 && !e.metaKey && !e.ctrlKey && !e.altKey && !e.shiftKey) {
      e.preventDefault();
      openArticle(opener.dataset.openArticle, true);
      return;
    }
    if (e.target.closest('#journalBackBtn')) {
      e.preventDefault();
      closeArticle(true);
    }
  });

  window.addEventListener('popstate', () => {
    const slug = new URLSearchParams(location.search).get('article');
    if (slug) openArticle(slug, false);
    else closeArticle(false);
  });

  Promise.resolve().then(() => {
    const local = document.getElementById('journal-catalog');
    if (local) return JSON.parse(local.textContent);
    return fetch('data/journal.json').then(r => r.json());
  })
    .then(data => {
      allArticles = (data.articles || []).filter(a => a.status === 'published');
      const cats = data.categories || [];
      filtersEl.innerHTML = cats.map(c =>
        `<button type="button" class="chip" data-journal-cat="${esc(c.id)}" aria-pressed="${c.id === currentCat ? 'true' : 'false'}">${esc(c.label)}</button>`
      ).join('');

      filtersEl.addEventListener('click', e => {
        const btn = e.target.closest('[data-journal-cat]');
        if (!btn) return;
        currentCat = btn.dataset.journalCat;
        filtersEl.querySelectorAll('[data-journal-cat]').forEach(b =>
          b.setAttribute('aria-pressed', String(b === btn))
        );
        renderCards();
      });

      renderCards();
      const initialSlug = new URLSearchParams(location.search).get('article');
      if (initialSlug) openArticle(initialSlug, false);
    })
    .catch(() => {
      const fallback=grid.querySelector('.journal-static-list');
      if(fallback && issueStatus)issueStatus.textContent='Не удалось загрузить рубрики. Все статьи доступны в списке ниже.';
      else if(!fallback)grid.innerHTML='<p class="muted">Не удалось загрузить материалы журнала.</p>';
    });
})();
