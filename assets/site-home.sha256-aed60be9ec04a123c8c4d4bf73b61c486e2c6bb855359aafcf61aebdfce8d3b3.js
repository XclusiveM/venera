/* Венера, ногтевая студия — все интерактивные модули.
   Каждый модуль сам проверяет, есть ли его разметка на странице, и молча выходит, если нет. */
(async function () {
  'use strict';
// Home only: copy the decorative icon from the master-card markup.
function veneraHomeExternalLabel(link, label) {
  link.textContent = label;
  var icon = document.querySelector('#specialists .home-external-arrow');
  if (icon) link.append(' ', icon.cloneNode(true));
}

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function loopModalTab(dialog) {
    // Native modal behavior can move Tab into browser chrome. Mirror site search's local cycle.
    dialog.addEventListener('keydown', function (e) {
      if (!dialog.open || e.defaultPrevented || e.key !== 'Tab' || e.altKey || e.ctrlKey || e.metaKey) return;
      var controls = $$('button, a[href], input, select, textarea, [tabindex]', dialog).filter(function (el) {
        return el.tabIndex >= 0 && !el.matches(':disabled') && !el.closest('[hidden], [inert]') &&
          el.getClientRects().length > 0 && getComputedStyle(el).visibility === 'visible';
      });
      if (!controls.length) return;
      var index = controls.indexOf(document.activeElement);
      var next = index < 0 ? (e.shiftKey ? controls.length - 1 : 0) :
        (index + (e.shiftKey ? -1 : 1) + controls.length) % controls.length;
      e.preventDefault();
      controls[next].focus();
    });
  }
  function json(id) { try { return JSON.parse($('#' + id).textContent); } catch (e) { return {}; } }
  var CFG = json('site-data'), INFO = json('info-data');
  // A quick click in MOMENTS can arrive before the catalog resolves.
  // Keep the latest explicit choice in this page, even without sessionStorage.
  var earlyMoment = null, handleMoment = null;
  if ($('#calc')) {
    document.addEventListener('venera:moment-choice', function (event) {
      if (handleMoment) handleMoment(event.detail);
      else earlyMoment = event.detail;
    });
    document.addEventListener('venera:moment-invalidated', function () { earlyMoment = null; });
  }
    if (window.ResizeObserver && $('.top')) {
      new ResizeObserver(function (entries) {
        document.documentElement.style.setProperty('--top-height', entries[0].target.offsetHeight + 'px');
      }).observe($('.top'));
    }
  /* ---------- Меню ---------- */
  safe('menu', function () {
    var btn = $('.menu-btn'), sheet = $('#menu'); if (!btn || !sheet) return;
    function set(open) { sheet.hidden = !open; btn.setAttribute('aria-expanded', String(open)); }
    btn.addEventListener('click', function () { var open=sheet.hidden;set(open);if(open){var first=$('a',sheet);if(first)first.focus();} });
    $$('a', sheet).forEach(function (a) { a.addEventListener('click', function () { set(false); }); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape'&&!sheet.hidden){set(false);btn.focus();} });
    document.addEventListener('focusin',function(e){if(!sheet.hidden&&!sheet.contains(e.target)&&!btn.contains(e.target))set(false);});
    document.addEventListener('click',function(e){if(!sheet.hidden&&!sheet.contains(e.target)&&!btn.contains(e.target))set(false);});

    var dropBtn = $('#navServicesBtn'), dropMenu = $('#navServicesMenu');
    if (dropBtn && dropMenu) {
      function setDrop(open) { dropMenu.hidden = !open; dropBtn.setAttribute('aria-expanded', String(open)); }
      dropBtn.addEventListener('click', function (e) { e.stopPropagation(); setDrop(dropMenu.hidden); });
      $$('a', dropMenu).forEach(function (a) { a.addEventListener('click', function () { setDrop(false); }); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !dropMenu.hidden) { setDrop(false); dropBtn.focus(); } });
      document.addEventListener('click', function (e) { if (!dropMenu.hidden && !dropMenu.contains(e.target) && !dropBtn.contains(e.target)) setDrop(false); });
      document.addEventListener('focusin', function (e) { if (!dropMenu.hidden && !dropMenu.contains(e.target) && !dropBtn.contains(e.target)) setDrop(false); });
    }
  });

  safe('tryonEditorial', function () {
    var swatches = $$('[data-editorial-shade]');
    var photo = $('#editorialPhoto'), caption = $('#editorialPhotoCaption');
    if (window.VeneraModules?.['color-lab'] === false) return;
    var credit = $('#veneraPalettePhotoCredit'), compareCredit = $('#veneraPaletteCompareCredit');
    var title = $('#editorialShadeTitle'), desc = $('#editorialShadeDesc');
    if (!swatches.length || !photo) return;
    var lab = photo.closest('[data-venera-module="color-lab"]');
    var active = swatches.find(function(b){return b.getAttribute('aria-pressed')==='true';}) || swatches[0];
    var pinned = null, media = photo.closest('.editorial-media'), compare = $('.vj-compare-figure',media);
    var pin=$('#vjComparePin'), clear=$('#vjCompareClear'), compareStatus=$('#vjCompareStatus');
    var comparePhoto=$('#vjComparePhoto');
    function previewRecovery(img) {
      if(!img||!img.parentElement)return function(){};
      var frame=img.parentElement, message=document.createElement('span');
      message.className='palette-preview-status';
      message.setAttribute('role','status');
      message.style.cssText='position:absolute;inset:0;display:grid;place-items:center;text-align:center;padding:1rem;color:#562c41;pointer-events:none';
      frame.style.position='relative';
      frame.append(message);
      function clear(){
        img.style.visibility=''; message.style.background='transparent'; message.textContent='';
      }
      function unavailable(){
        if(!img.getAttribute('src'))return;
        img.style.visibility='hidden';
        message.style.background='#f2e7e4';
        message.textContent='Фото не загрузилось. Выберите другой оттенок.';
      }
      img.addEventListener('load',clear);
      img.addEventListener('error',unavailable);
      if(img.getAttribute('src')&&img.complete&&!img.naturalWidth)unavailable();
      return clear;
    }
    var clearPhotoError=previewRecovery(photo), clearCompareError=previewRecovery(comparePhoto);
    var pairBox=$('.venera-palette-pairs'), pairButtons=$$('[data-palette-pair]');
    var share=$('#vjCompareShare'), shareUrl=$('#vjCompareShareUrl'), shareStatus=$('#vjCompareShareStatus'), sharedPair='';
    function shade(id){return swatches.find(function(b){return b.dataset.editorialShade===id;});}
    function rememberPalette(){
      try{
        history.replaceState(Object.assign({},history.state,{veneraPaletteChoice:{
          active:active.dataset.editorialShade,pinned:pinned?.dataset.editorialShade||''
        }}),'');
      }catch{}
    }

    function applyPair(a,b) {
      if(!a||!b||a===b)return;
      var byFinish=$('#veneraFinishFilter'), all=$('[data-palette-filter="all"]');
      if(byFinish && byFinish.value!=='all'){byFinish.value='all';byFinish.dispatchEvent(new Event('change',{bubbles:true}));}
      if(all?.getAttribute('aria-pressed')!=='true')all?.click();
      pinned=a;activate(b);
    }
    function syncPairs(){
      pairButtons.forEach(function(el) {
        var ids=el.dataset.palettePair.split(',');
        var current=pinned&&pinned.dataset.editorialShade===ids[0]&&active.dataset.editorialShade===ids[1];
        el.setAttribute('aria-pressed',String(!!current));
      });
    }
    function updateCompare(){
      if(!compare||!pin||!clear||!compareStatus)return;
      var show=!!pinned&&pinned!==active;
      compare.hidden=!show;media.classList.toggle('vj-is-comparing',show);
      media.setAttribute('aria-label',show?'Сравнение двух оттенков':'Фотография выбранного оттенка');
      if(share&&shareUrl&&shareStatus) {
        var nextPair=show?pinned.dataset.editorialShade+','+active.dataset.editorialShade:'';
        share.hidden=!nextPair;
        if(nextPair!==sharedPair) {
          sharedPair=nextPair;shareUrl.hidden=true;shareUrl.value='';shareStatus.textContent='';
        }
      }
      clear.hidden=!pinned;
      syncPairs();
      pin.textContent=pinned?'Закрепить выбранный оттенок':'Сравнить с другим оттенком';
      compareStatus.textContent=show?'Сравниваем «'+active.dataset.title+'» и «'+pinned.dataset.title+'».':pinned?'Теперь выберите второй оттенок в палитре.':'';
      if(show){
        if(comparePhoto){
          if(comparePhoto.getAttribute('src')!==pinned.dataset.src)clearCompareError();
          comparePhoto.srcset=pinned.dataset.srcset||'';
          comparePhoto.src=pinned.dataset.src;
          comparePhoto.alt=pinned.dataset.alt;
        }
        $('#vjCompareCaption').textContent=pinned.dataset.title;
        if (compareCredit) compareCredit.textContent=pinned.dataset.credit || 'Из альбома студии';
      }
    }
    if(pin)pin.addEventListener('click',function(){pinned=active;updateCompare();rememberPalette();(active.hidden ? swatches.find(function(b){return !b.hidden;}) || pin : active).focus();});
    if(clear)clear.addEventListener('click',function(){pinned=null;updateCompare();rememberPalette();pin.focus();});
    if(share&&shareUrl&&shareStatus)share.addEventListener('click',async function(){
      var pair=sharedPair;
      if(!pair)return;
      var url=new URL('index.html',location.href);
      url.searchParams.set('palettePair',pair);
      url.hash='color-photos';
      var copied=false;
      try{if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(url.href);copied=true;}}catch{}
      if(pair!==sharedPair)return;
      if(!copied){
        shareUrl.value=url.href;shareUrl.hidden=false;shareUrl.focus();shareUrl.select();
        try{copied=document.execCommand('copy');}catch{}
        if(copied){shareUrl.hidden=true;share.focus();}
      }
      shareStatus.textContent=copied?'Ссылка скопирована.':'Скопируйте выделенную ссылку.';
    });
    function activate(btn) {
      active=btn;updateCompare();
      swatches.forEach(function (other) {
        other.setAttribute('aria-pressed', String(other === btn));
      });
      if (btn.dataset.src) { if(photo.getAttribute('src')!==btn.dataset.src)clearPhotoError(); photo.srcset=btn.dataset.srcset||''; photo.src = btn.dataset.src; }
      if (btn.dataset.alt) photo.alt = btn.dataset.alt;
      if (caption && btn.dataset.caption) caption.textContent = btn.dataset.caption;
      if (credit) credit.textContent = btn.dataset.credit || "Из альбома студии";
      if (title && btn.dataset.title) title.textContent = btn.dataset.title;
      if (desc && btn.dataset.desc) desc.textContent = btn.dataset.desc + (btn.dataset.previewNote && window.VeneraModules?.['design-studio']===true ? ' '+btn.dataset.previewNote : '');
      var hex = (btn.style.getPropertyValue('--swatch-color') || '').trim();
      var shadeName = btn.dataset.title || '';
      // Browsing shades only updates the preview and the explicit handoff link.
      if (/^#[0-9a-f]{6}$/i.test(hex) && window.VeneraModules?.['design-studio']===true) {
        $$('[data-vj-use-shade]').forEach(function (link) {
          var finish = /^(gloss|matte|pearl|chrome|magnetic|glitter)$/.test(btn.dataset.finish || '') ? '&finish=' + btn.dataset.finish : '';
          var reference = /^[a-z0-9-]+$/i.test(btn.dataset.referenceId || '') ? '&reference=' + encodeURIComponent(btn.dataset.referenceId) : '';
          var accent = /^(french|microfrench)$/.test(btn.dataset.accent||'') ? '&accent=' + btn.dataset.accent : '';
          link.href = 'idei-manikyura.html?color=' + hex.slice(1) + '&shade=' + encodeURIComponent(shadeName) + finish + accent + reference + '#tryon';
          if (link.matches(".editorial-actions > .btn")) link.textContent = shadeName ? 'Примерить «' + shadeName + '»' : 'Примерить этот цвет';
        });
      }
    }
    function revealMobilePair() {
      if(!compare||compare.hidden||!matchMedia('(max-width:600px)').matches)return;
      media.focus({preventScroll:true});
      requestAnimationFrame(function(){
        if(document.activeElement===media)media.scrollIntoView({block:'start',behavior:'instant'});
      });
    }
    swatches.forEach(function (btn) {
      btn.addEventListener('click', function (event) {
        var opensPair=!!pinned&&pinned===active&&btn!==active;
        activate(btn);
        if(event.isTrusted)rememberPalette();
        if(opensPair)revealMobilePair();
      });
    });
    if(pairBox && pairButtons.length) {
      // A failed library load leaves the native swatches usable, but not every ready pair.
      var usablePairs=pairButtons.filter(function(button){
        var ids=button.dataset.palettePair.split(',');
        button.hidden=ids.length!==2||ids[0]===ids[1]||!shade(ids[0])||!shade(ids[1]);
        return !button.hidden;
      });
      pairBox.hidden=!usablePairs.length;
      usablePairs.forEach(function(button){
        button.addEventListener('click',function(){
          var ids=button.dataset.palettePair.split(',');
          applyPair(shade(ids[0]),shade(ids[1]));
          rememberPalette();
          revealMobilePair();
        });
      });
      var query=new URLSearchParams(location.search);
      var requested=query.get('palettePair');
      if(requested && /^[a-z0-9-]+,[a-z0-9-]+$/.test(requested)) {
        var ids=requested.split(',');
        applyPair(shade(ids[0]),shade(ids[1]));
      }else if(!requested){
        var photoIds=(query.get('palettePhotos')||'').split(',');
        var photoFlow=window.VeneraPhotoFlow;
        if(photoIds.length===2&&photoFlow?.relatedColorPair(photoIds[0],photoIds[1])){
          var byPhoto=function(id){return swatches.find(function(b){return photoFlow.idFromAsset(b.dataset.src)===id;});};
          applyPair(byPhoto(photoIds[0]),byPhoto(photoIds[1]));
        }
      }
    }
    if(window.VeneraModules?.['design-studio']===true)activate(active);
    try{
      var previous=history.state?.veneraPaletteChoice;
      var previousActive=previous&&shade(previous.active), previousPinned=previous&&shade(previous.pinned);
      if(previousActive){
        if(previousPinned&&previousPinned!==previousActive)applyPair(previousPinned,previousActive);
        else{pinned=previousPinned||null;activate(previousActive);}
        photo.closest('[data-venera-module="color-lab"]')?.setAttribute('data-palette-history-restored','');
      }
    }catch{}
    // Capture only known same-tab Gallery and photo-to-Ideas departures.
    // The pair is already kept in veneraPaletteChoice for this history entry.
    var returnLinks={
      gallery:lab&&$('.editorial-actions a[href="raboty.html#gallery-photos"]',lab),
      idea:lab&&$('#veneraPhotoFlowIdea',lab),
      pair:lab&&$('#veneraPhotoFlowPair',lab)
    };
    function paletteReturnHref(key){
      if(key==='gallery')return 'raboty.html#gallery-photos';
      var flow=window.VeneraPhotoFlow;
      if(!flow||window.VeneraModules?.ideas===false)return '';
      var main=flow.idFromAsset(active.dataset.src);
      if(key==='idea')return flow.relatedIdeas(main);
      var other=pinned&&flow.idFromAsset(pinned.dataset.src);
      return key==='pair'&&flow.relatedColorPair(other,main)
        ? 'idei-manikyura.html?ideaPair='+encodeURIComponent(other+','+main)+'#ideasCompare' : '';
    }
    var colorDisclosure=lab?.closest('details[data-venera-disclosure="color"]');
    var inspirationDisclosure=colorDisclosure?.closest('details.venera-visit-inspiration');
    var familyBox=lab&&$('.venera-palette-filters',lab), finishFilter=lab&&$('#veneraFinishFilter',lab);
    function savePaletteGalleryReturn(value) {
      try {
        var next=Object.assign({},history.state);
        if(value)next.veneraPaletteGalleryReturn=value;
        else delete next.veneraPaletteGalleryReturn;
        history.replaceState(next,'');
      }catch{}
    }
    if(colorDisclosure&&inspirationDisclosure) {
      Object.keys(returnLinks).forEach(function(key){
        var link=returnLinks[key];
        if(!link)return;
        link.addEventListener('click',function(e){
          var expected=paletteReturnHref(key);
          if(e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0||
             !expected||link.getAttribute('href')!==expected||
             (link.target&&link.target!=='_self'))return;
          savePaletteGalleryReturn({
            link:key,hash:location.hash,
            family:familyBox&&!familyBox.hidden?$('[data-palette-filter][aria-pressed="true"]',familyBox)?.dataset.paletteFilter:'',
            finish:finishFilter&&!finishFilter.closest('label')?.hidden?finishFilter.value:'',
            colorOpen:colorDisclosure.open,inspirationOpen:inspirationDisclosure.open,
            keyboardFocus:e.detail===0&&document.activeElement===link
          });
        });
      });
      var galleryBack=history.state?.veneraPaletteGalleryReturn;
      if(galleryBack) {
        savePaletteGalleryReturn(null);
        var key=galleryBack.link===undefined?'gallery':galleryBack.link;
        var link=Object.prototype.hasOwnProperty.call(returnLinks,key)&&returnLinks[key];
        var nav=performance.getEntriesByType('navigation')[0];
        if(link&&nav?.type==='back_forward'&&galleryBack.hash===location.hash){
          inspirationDisclosure.open=galleryBack.inspirationOpen===true;
          colorDisclosure.open=galleryBack.colorOpen===true;
          function restorePaletteReturn(event){
            if(event?.persisted)return;
            requestAnimationFrame(function(){
              // After native form restoration, apply valid controls (including all)
              // through the existing live handlers and their status text.
              var familyButton=familyBox&&!familyBox.hidden&&$$('[data-palette-filter]',familyBox).find(function(b){
                return b.dataset.paletteFilter===galleryBack.family;
              });
              if(familyButton)familyButton.click();
              if(finishFilter&&!finishFilter.closest('label')?.hidden){
                var values=Array.from(finishFilter.options,function(o){return o.value;});
                var finish=values.includes(galleryBack.finish)?galleryBack.finish
                  : (!values.includes(finishFilter.value)&&values.includes('all')?'all':'');
                if(finish){
                  finishFilter.value=finish;
                  finishFilter.dispatchEvent(new Event('change',{bubbles:true}));
                }
              }
              if(!galleryBack.keyboardFocus||!colorDisclosure.open||!inspirationDisclosure.open||!link.getClientRects().length)return;
              if(document.activeElement!==document.body&&document.activeElement!==document.documentElement)return;
              link.focus({preventScroll:true});
              var bounds=link.getBoundingClientRect(), header=$('.top');
              if(bounds.top<(header?.getBoundingClientRect().bottom||0)||bounds.bottom>innerHeight)
                link.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});
            });
          }
          if(document.readyState==='complete')restorePaletteReturn();
          else window.addEventListener('pageshow',restorePaletteReturn,{once:true});
        }
      }
    }
    if(lab)lab.setAttribute('data-palette-ready','');
  });

  /* ---------- Отзывы мастеров с Bumpix ---------- */
  function validatedMasters(list) {
    return (Array.isArray(list) ? list : []).filter(function(m) {
      return m && typeof m.id === 'string' && /^https:\/\/bumpix\.net\/\d+$/.test(m.bookingUrl);
    });
  }
  var masters = validatedMasters(CFG.masters), refreshPortfolioMasters;
  safe('portfolio', function () {
    var items = json('portfolio-data');
    var dialog = $('#portfolioViewer'), img = $('#folioImage');
    var cards = Array.prototype.slice.call(document.querySelectorAll('[data-work-index]'));
    var filterButtons = Array.prototype.slice.call(document.querySelectorAll('[data-work-filter]'));
    if (!dialog || !img || !Array.isArray(items) || !items.length || !cards.length) return;
    var counter = $('#folioCounter'), caption = $('#folioCaption'), bookWork = $('#bookWork');
    var imageStatus = $('#folioImageStatus');
    var trigger = null, current = -1, swipeStart = null, sourceTicket = 0;
    function updateBookingLink(record) {
      if (!bookWork || !record) return;
      var url = profileUrl(record.master);
      bookWork.href = url || 'index.html#specialists';
      if (url && record.master === 'diana') veneraHomeExternalLabel(bookWork, 'Записаться к Диане в Bumpix');
      else bookWork.textContent = 'Выбрать мастера для записи';
    }
    var visibleIds = function () {
      return cards.filter(function (card) { return !card.hidden; })
        .map(function (card) { return Number(card.dataset.workIndex); });
    };
    function loadAt(index) {
      var visible = visibleIds(), record = items[index];
      if (!record || visible.indexOf(index) < 0) return;
      current = index;
      var sourceLabel = $('#folioSource', dialog);
      if (sourceLabel) sourceLabel.textContent = record.master === 'diana' ? 'Работа Дианы' : 'Из альбома студии';
      var colorLink = $('#folioColorReference', dialog);
      if (colorLink) {
        var relatedColor = window.VeneraModules?.['color-lab'] !== false && window.VeneraPhotoFlow?.relatedColor(String(record.id));
        colorLink.hidden = !relatedColor;
        if (relatedColor) colorLink.href = relatedColor;
      }
      var inspirationLink = $('#vjTryWork', dialog);
      if (inspirationLink) {
        inspirationLink.hidden = record.category !== 'manicure' || window.VeneraModules?.['design-studio'] !== true;
        inspirationLink.href = 'idei-manikyura.html?reference=' + encodeURIComponent(String(record.id)) + (record.master === 'diana' ? '&master=diana' : '') + '#tryon';
      }
      updateBookingLink(record);
      img.alt = (record.master === 'diana' ? 'Работа мастера Дианы (Bumpix): ' : 'Фото из галереи студии «Венера»: ') + record.title;
      img.removeAttribute('src');
      img.hidden = true;
      if (imageStatus) imageStatus.textContent = 'Загружаем фото…';
      var ticket = ++sourceTicket, failures = 0, fullReady = false;
      function fetchImage(src, isFull) {
        var loader = new Image();
        loader.onload = function () {
          if (ticket !== sourceTicket || (!isFull && fullReady)) return;
          fullReady = isFull;
          img.src = src;
          img.hidden = false;
          if (imageStatus) imageStatus.textContent = '';
        };
        loader.onerror = function () {
          if (ticket !== sourceTicket || ++failures < 2) return;
          if (imageStatus) imageStatus.textContent = 'Фото не загрузилось. Можно открыть следующую работу или закрыть просмотр.';
        };
        loader.src = src;
      }
      fetchImage(record.thumb, false);
      fetchImage(record.full, true);
      var pos = visible.indexOf(index);
      counter.textContent = (pos + 1) + ' / ' + visible.length;
      caption.textContent = record.title;
      $('.folio-prev', dialog).hidden = visible.length < 2;
      $('.folio-next', dialog).hidden = visible.length < 2;
    }
    function move(by) {
      var visible = visibleIds(), pos = visible.indexOf(current);
      if (pos < 0 || visible.length < 2) return;
      loadAt(visible[(pos + by + visible.length) % visible.length]);
    }
    function openViewer(index, el) {
      var record = items[index]; if (!record || !dialog.showModal) return;
      trigger = el;
      document.body.classList.add('folio-open');
      dialog.showModal();
      loadAt(index);
      $('.folio-close', dialog).focus();
    }
    cards.forEach(function (el) {
      el.addEventListener('click', function (e) {
        var index = Number(el.dataset.workIndex);
        if (!dialog.showModal || !items[index] || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        e.preventDefault();
        openViewer(index, el);
      });
    });
    loopModalTab(dialog);
    $('.folio-close', dialog).addEventListener('click', function () { dialog.close(); });
    $('.folio-prev', dialog).addEventListener('click', function () { move(-1); });
    $('.folio-next', dialog).addEventListener('click', function () { move(1); });
    dialog.addEventListener('click', function (e) { if (e.target === dialog) dialog.close(); });
    dialog.addEventListener('close', function () {
      sourceTicket++;
      document.body.classList.remove('folio-open');
      if (trigger && trigger.isConnected) trigger.focus();
    });
    document.addEventListener('keydown', function (e) {
      if (!dialog.open) return;
      if (e.key === 'ArrowLeft') { e.preventDefault(); move(-1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); move(1); }
    });
    var view = $('.folio-visual', dialog);
    view.addEventListener('touchstart', function (e) {
      if (e.touches.length !== 1) { swipeStart = null; return; }
      swipeStart = {x:e.touches[0].clientX, y:e.touches[0].clientY};
    }, {passive:true});
    view.addEventListener('touchend', function (e) {
      if (!swipeStart || !e.changedTouches.length) return;
      var dx=e.changedTouches[0].clientX-swipeStart.x;
      var dy=e.changedTouches[0].clientY-swipeStart.y;
      swipeStart=null;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy)*1.25) move(dx > 0 ? -1 : 1);
    }, {passive:true});
    var masterFilter=$('#workMaster');
    var workStatus=$('#workMasterStatus');
    var urlMaster = new URLSearchParams(location.search).get('master');
    var savedGallery=masterFilter ? history.state?.veneraGalleryFilter : null;
    function rememberGallery() {
      if(!masterFilter)return;
      try {
        history.replaceState(Object.assign({},history.state,{veneraGalleryFilter:{
          master:masterFilter.value,category:category
        }}),'');
      } catch (e) {}
    }
    function syncMasterOptions(first) {
      if (!masterFilter) return;
      var previous=first ? (typeof savedGallery?.master==='string' ? savedGallery.master : urlMaster) : masterFilter.value;
      var visibleEntries=masters.map(function(m){return [m.id,m.label];});
      var signature=JSON.stringify(visibleEntries);
      if (masterFilter.dataset.catalogMasters===signature) return;
      masterFilter.dataset.catalogMasters=signature;
      masterFilter.options.length=1;
      masters.forEach(function(m){
        var label=m.id==='diana'?m.label+' — портфолио Bumpix (10)':m.label;
        masterFilter.append(new Option(label,m.id));
      });
      if(previous&&masters.some(function(m){return m.id===previous;})) masterFilter.value=previous;
      filterWorks();
    }
    var category=filterButtons.some(function(b){return b.dataset.workFilter===savedGallery?.category;})
      ? savedGallery.category : 'all';
    filterButtons.forEach(function (b) {b.setAttribute('aria-pressed',String(b.dataset.workFilter===category));});
    function filterWorks() {
      var master=masterFilter?masterFilter.value:'';
      cards.forEach(function(card){
        var item=items[Number(card.dataset.workIndex)];
        card.hidden=(category!=='all'&&card.dataset.workKind!==category)||
          (!!master&&item.master!==master);
      });
      if(workStatus){
        workStatus.replaceChildren();
        var shown=visibleIds().length;
        if(master==='diana'&&shown) workStatus.append('Диана · портфолио Bumpix. Работ в выборке: '+shown+'.');
        if(!shown){
          var hasMasterPhotos=master&&items.some(function(item){return item.master===master;});
          workStatus.append(hasMasterPhotos?'У этого мастера пока нет фотографий в выбранной категории. ':master?'Нет фотографий с подтверждённым авторством для этого мастера. ':'В этой категории пока нет фотографий. ');
          var url=master&&profileUrl(master);
          if(url){
            var link=document.createElement('a');link.href=url;link.textContent='Открыть профиль в Bumpix';
            link.target='_blank';link.rel='noopener noreferrer';workStatus.append(link);
          }
        }
      }
    }
    if(masterFilter){masterFilter.addEventListener('change',function(){filterWorks();rememberGallery();});}
    filterButtons.forEach(function(b){
      b.addEventListener('click',function(){
        category=b.dataset.workFilter;
        filterButtons.forEach(function(other){other.setAttribute('aria-pressed',String(other===b));});
        filterWorks();
        rememberGallery();
      });
    });
    refreshPortfolioMasters=function(){
      syncMasterOptions(false);
      if(dialog.open)updateBookingLink(items[current]);
    };
    syncMasterOptions(true);
    filterWorks();
    var masterControls=$('.folio-master-filter'), categoryControls=$('.folio-filters');
    if(masterControls&&masterFilter)masterControls.hidden=false;
    if(categoryControls&&filterButtons.length)categoryControls.hidden=false;
  });


  safe('reviews', function () {
    var list = json('reviews-data');
    var grid = $('#reviewsGrid'), empty = $('#reviewsEmpty'), moreBtn = $('#reviewsMore');
    var status = $('#reviewsStatus'), heading = $('#reviews-title');
    var intro = $('#reviewsIntro'), filter = $('#reviewsFilter'), fallback = $('#reviewsFallback');
    var filterBtns = $$('[data-rev-master]');
    if (!grid || !Array.isArray(list) || !list.length) return;
    // A cached legacy page has neither the explanatory intro nor the named filter/fallback.
    var supportsEditorial = !!(intro && filter && fallback && heading && moreBtn &&
      filter.querySelector('[data-rev-master="all"]') &&
      filter.querySelector('[data-rev-master="venera"]') &&
      filter.querySelector('[data-rev-master="julia"]'));
    var activeMaster = 'all', expanded = false;
    // The source is already newest-first within each of the two published masters.
    var selectedReviews = supportsEditorial ? ['venera', 'julia'].map(function (master) {
      return list.find(function (r) { return r.master === master; });
    }).filter(Boolean) : [];
    var editorial = selectedReviews.length === 2;

    function renderReviews() {
      var filtered = activeMaster === 'all' ? list : list.filter(function (r) { return r.master === activeMaster; });
      grid.replaceChildren();
      if (!filtered.length) {
        if (empty) {
          empty.hidden = false;
          empty.replaceChildren();
          var p = document.createElement('p');
          p.textContent = 'У Дианы в профиле Bumpix пока нет опубликованных отзывов — вы можете посмотреть её портфолио или записаться напрямую.';
          var a = document.createElement('a');
          a.className = 'btn btn-sm';
          a.href = 'raboty.html?master=diana';
          a.textContent = 'Портфолио Дианы →';
          empty.append(p, a);
        }
        if (moreBtn) moreBtn.hidden = true;
        if (status) status.textContent = 'У Дианы пока нет опубликованных отзывов.';
        return;
      }
      if (empty) empty.hidden = true;
      var limit = expanded ? filtered.length : Math.min(5, filtered.length);
      var visible = editorial ? selectedReviews : filtered.slice(0, limit);
      if (intro) intro.textContent = editorial ? 'Подборка отзывов о Венере и Юлии из Bumpix.' : 'Отзывы о Венере и Юлии из Bumpix.';
      if (status) status.textContent = 'Показано отзывов: ' + visible.length + ' из ' + filtered.length + '.';
      var featuredItem = visible[0];
      var streamItems = visible.slice(1);

      function buildMeta(r) {
        var foot = document.createElement('div');
        foot.className = 'review-editorial-meta';
        var who = document.createElement('strong');
        who.textContent = r.author || 'Клиент';
        var info = document.createElement('span');
        info.textContent = (r.masterName || r.master) + (r.date ? ' · ' + r.date : '');
        var srcLink = document.createElement('a');
        srcLink.href = r.source || 'https://bumpix.net/';
        srcLink.target = '_blank';
        srcLink.rel = 'noopener noreferrer';
        veneraHomeExternalLabel(srcLink, 'Bumpix');
        foot.append(who, info, srcLink);
        return foot;
      }

      if (featuredItem) {
        var feat = document.createElement('article');
        feat.className = 'review-featured';
        var q = document.createElement('blockquote');
        q.textContent = featuredItem.text || '';
        feat.append(q, buildMeta(featuredItem));
        grid.append(feat);
      }

      if (streamItems.length) {
        var stream = document.createElement('div');
        stream.className = 'reviews-stream';
        streamItems.forEach(function (r) {
          var item = document.createElement('article');
          item.className = 'review-stream-item';
          var body = document.createElement('p');
          body.textContent = r.text || '';
          item.append(body, buildMeta(r));
          stream.append(item);
        });
        grid.append(stream);
      }

      if (moreBtn) {
        moreBtn.hidden = editorial ? filtered.length <= visible.length : filtered.length <= 5 || expanded;
        moreBtn.textContent = 'Показать все отзывы';
      }
    }

    function setMaster(m, showAll) {
      activeMaster = m;
      editorial = false;
      expanded = !!showAll;
      filterBtns.forEach(function (b) {
        b.setAttribute('aria-pressed', String(b.dataset.revMaster === m));
      });
      renderReviews();
    }

    filterBtns.forEach(function (b) {
      b.addEventListener('click', function () { setMaster(b.dataset.revMaster, supportsEditorial && b.dataset.revMaster === 'all'); });
    });
    if (moreBtn) moreBtn.addEventListener('click', function () {
      if (supportsEditorial) {
        setMaster(activeMaster, true);
        // The editorial selection is not a prefix of the full list.
        if (heading) heading.focus();
      } else {
        var previousCount = grid.querySelectorAll('article').length;
        setMaster(activeMaster, true);
        var firstNew = grid.querySelectorAll('article')[previousCount];
        if (firstNew) {
          firstNew.tabIndex = -1;
          firstNew.focus();
        }
      }
    });
    $$('[data-filter-review]').forEach(function (link) {
      link.addEventListener('click', function (e) {
        if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        setMaster(link.dataset.filterReview);
        if (heading) requestAnimationFrame(function () { heading.focus({preventScroll:true}); });
      });
    });
    if (supportsEditorial && !editorial) setMaster(activeMaster, false);
    else renderReviews();
    if (supportsEditorial) {
      filter.hidden = false;
      fallback.hidden = true;
    }
  });

  var ORIGINAL_SERVICES = (CFG.services || []).slice();
  var catalogLoaded = false;
  var catalogAbort = new AbortController();
  var catalogTimer = setTimeout(function(){catalogAbort.abort();}, 3000);
  /* Единый каталог услуг: при сетевой ошибке сохраняем встроенный прайс из страницы. */
  try {
    var response = await fetch('data/services.json', { cache: 'no-store', signal: catalogAbort.signal });
    if (!response.ok) throw new Error('HTTP ' + response.status);
    var catalog = await response.json();
    if (catalog.schemaVersion !== 1 || !Array.isArray(catalog.services) ||
        !Array.isArray(catalog.categories) || !catalog.categories.length || !Array.isArray(catalog.extras)) {
      throw new Error('Некорректная структура каталога');
    }
    var categoryIds = catalog.categories.map(function (c) { return c.id; });
    var seenIds = {};
    catalog.services.forEach(function (item) {
      if (!item || typeof item.id !== 'string' || seenIds[item.id] ||
          typeof item.name !== 'string' || !item.name.trim() ||
          categoryIds.indexOf(item.cat) < 0 ||
          (item.price !== null && (!Number.isInteger(item.price) || item.price < 0)) ||
          (item.min !== null && (!Number.isInteger(item.min) || item.min < 1))) {
        throw new Error('Ошибка данных услуги');
      }
      seenIds[item.id] = true;
    });
    var extraIds={};
    catalog.extras.forEach(function(item){
      if(!item||typeof item.id!=='string'||extraIds[item.id]||typeof item.name!=='string'||!item.name.trim()||(item.price!==null&&(!Number.isSafeInteger(item.price)||item.price<0))){
        throw new Error('Ошибка данных дополнения');
      }
      extraIds[item.id]=true;
    });
    if (Array.isArray(catalog.masters) && catalog.masters.length) CFG.masters = catalog.masters;
    catalogLoaded = true;
    CFG.services = catalog.services.filter(function (item) {
      return !item.status || item.status === 'published';
    });
    CFG.extras = catalog.extras.filter(function (item) {
      return !item.status || item.status === 'published';
    });
    CFG.cats = catalog.categories;
    CFG.individualVisit = catalog.individualVisit;
  } catch (error) {
    if (window.console) console.warn('[catalog] Встроенный прайс используется как резервный', error);
  } finally { clearTimeout(catalogTimer); }
  /* Обновляем существующие таблицы прайса из единого каталога, не используя innerHTML
     с пользовательскими данными. Скрытые услуги убираем из таблиц. */
  function syncPriceTables() {
    var byName = {}, byId = {};
    (CFG.services || []).forEach(function (item) { byId[item.id] = item; if ((item.master || 'venera') === 'venera') byName[item.name] = item; });
    var originalByName = {};
    ORIGINAL_SERVICES.forEach(function (item) {
      if ((item.master || 'venera') !== 'venera') return;
      originalByName[item.name] = item;
      if (byId[item.id]) byName[item.name] = byId[item.id];
    });
    document.querySelectorAll('table.prices tr:not(.cat)').forEach(function (row) {
      var cells = row.querySelectorAll('td');
      if (cells.length !== 2) return;
      var info = cells[0].querySelector('[data-info]');
      var raw = info ? info.getAttribute('data-info') : '';
      if (!raw) {
        var clone = cells[0].cloneNode(true);
        clone.querySelectorAll('small,button').forEach(function (n) { n.remove(); });
        raw = clone.textContent.trim();
      }
      var rowId = row.dataset.serviceId;
      var item = rowId ? byId[rowId] : byName[raw];
      if (rowId && !item && catalogLoaded) { row.hidden = true; return; }
      if (!item && catalogLoaded && originalByName[raw]) { row.hidden = true; return; }
      if (!item) return;
      if (item.status && item.status !== 'published') { row.hidden = true; return; }
      if (info) info.setAttribute('data-info', item.name);
      var titleNode = cells[0].firstChild;
      if (titleNode && titleNode.nodeType === 3) titleNode.textContent = item.name + ' ';
      cells[1].textContent = item.price === null ? 'По запросу' : (item.priceStatus && document.getElementById('prices-diana') ? '≈ ' : '') + new Intl.NumberFormat('ru-RU').format(item.price) + ' ₽';
      var small = cells[0].querySelector('small');
      if (small) {
        var minutes = item.min;
        var duration = minutes ? (minutes >= 60 ? Math.floor(minutes / 60) + ' ч' + (minutes % 60 ? ' ' + minutes % 60 + ' мин' : '') : minutes + ' мин') : '';
        small.textContent = [duration, item.note].filter(Boolean).join(' · ');
      }
    });
  }
  syncPriceTables();
  var SVC = CFG.services || [];
  function fmt(n) { return n == null ? 'по запросу' : new Intl.NumberFormat('ru-RU').format(n) + ' ₽'; }
  function dur(m) { if (!m) return ''; var h = Math.floor(m / 60), mm = m % 60; return h && mm ? h + ' ч ' + mm + ' мин' : h ? h + ' ч' : mm + ' мин'; }
  // Visible prices use stable IDs, including hero cards and FAQ copy.
  $$('[data-price-id],[data-duration-id]').forEach(function(el){
    var id=el.dataset.priceId||el.dataset.durationId;
    var item=SVC.concat(CFG.extras||[]).find(function(s){return s.id===id;});
    el.textContent=el.dataset.priceId ? fmt(item&&item.price) : item&&item.min ? dur(item.min) : 'по запросу';
  });
  masters = validatedMasters(CFG.masters);
  if (refreshPortfolioMasters) safe('portfolio masters', refreshPortfolioMasters);
  function masterById(id) { return masters.find(function(m) { return m.id === id; }); }
  function profileUrl(id) {
    var entry=masterById(id);
    return entry&&entry.availability==='listed'?entry.bookingUrl:null;
  }
  function tgUrl(text) { return 'https://t.me/' + CFG.tg + '?text=' + encodeURIComponent(text); }
  function find(name) {
    for (var i = 0; i < SVC.length; i++) if (SVC[i].name === name) return SVC[i];
    for (var j = 0; j < ORIGINAL_SERVICES.length; j++) {
      if (ORIGINAL_SERVICES[j].name === name) {
        for (var k = 0; k < SVC.length; k++) if (SVC[k].id === ORIGINAL_SERVICES[j].id) return SVC[k];
      }
    }
    return null;
  }
  function safe(name, fn) { try { fn(); } catch (e) { if (window.console) console.error('[' + name + ']', e); } }

  var toastT;
  function say(t) { var el = $('#toast'); if (!el) return; el.textContent = t; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(function () { el.classList.remove('on'); }, 3200); }

  /* ---------- Метрика: цели (работают, только если счётчик подключён и есть согласие) ---------- */
  var metrikaReady = false;
  var metrikaGoals = new Set([
    'book_click','telegram_click','phone_click','info_open','quiz_done','foot_quiz','map_open','share','gift_order',
    'site_search_open','site_search_result_open','section_open','calculator_use','studio_tryon_use'
  ]);
  function goal(n) {
    if (!metrikaReady || !metrikaGoals.has(n)) return;
    try {
      if (localStorage.getItem('venera_consent') === 'yes' && typeof window.ym === 'function')
        window.ym(CFG.metrika, 'reachGoal', n);
    } catch (e) {}
  }
  document.addEventListener('venera:search-open', function () { goal('site_search_open'); });
  document.addEventListener('venera:search-result', function () { goal('site_search_result_open'); });
  document.addEventListener('toggle', function (e) {
    if (e.target.open && e.target.matches('details[data-venera-disclosure]')) goal('section_open');
  }, true);
  document.addEventListener('change', function (e) {
    if (e.target.matches('#nailShape,#nailLength')) goal('studio_tryon_use');
  });
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a,button'); if (!a) return;
    var h = a.getAttribute('href') || '';
    if (h.indexOf('bumpix.net') > -1) goal('book_click');
    else if (h.indexOf('t.me/') > -1) goal('telegram_click');
    else if (h.indexOf('tel:') === 0) goal('phone_click');
    if (a.dataset.goal) goal(a.dataset.goal);
    if (a.closest('#calc') && a.matches('#svcList button,#extras button,#booking-review summary')) goal('calculator_use');
    if (a.closest('#tryon') && a.matches('.sw,[data-shape],[data-studio-shade]')) goal('studio_tryon_use');
  }, true);

  // Keyboard navigation for all tab groups; skip tabs unavailable to a master.
  $$('[role="tablist"]').forEach(function(group){
    group.addEventListener('keydown',function(e){
      if(e.defaultPrevented||['ArrowLeft','ArrowRight','Home','End'].indexOf(e.key)<0)return;
      var tabs=$$('[role="tab"]',group).filter(function(t){return !t.hidden&&!t.disabled;});
      var index=tabs.indexOf(document.activeElement);if(index<0||!tabs.length)return;
      e.preventDefault();var next=e.key==='Home'?0:e.key==='End'?tabs.length-1:(index+(e.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;
      tabs[next].focus();tabs[next].click();
    });
  });

  /* ---------- Мобильная кнопка записи ---------- */
  safe('mcta', function () {
    var c = $('#mcta'); if (!c) return;
    var start = $('[data-hero-end]'), end = $('.foot-site');
    var past = !start, atEnd = false;
    function upd() { c.classList.toggle('show', past && !atEnd); }
    if (!('IntersectionObserver' in window)) { c.classList.add('show'); return; }
    if (start) new IntersectionObserver(function (e) { past = !e[0].isIntersecting && e[0].boundingClientRect.top < 0; upd(); }).observe(start);
    if (end) new IntersectionObserver(function (e) { atEnd = e[0].isIntersecting; upd(); }).observe(end);
    document.addEventListener('focusin', function (e) { if (e.target.matches('input,textarea,select')) c.classList.remove('show'); });
    document.addEventListener('focusout', upd);
    upd();
  });

  /* ---------- Окно-шторка ---------- */
  var sheet = $('#sheet'), sheetBody = $('#sheetBody'), lastFocus = null;
  var sheetPanel = sheet && $('.sheet-in', sheet);
  // Deterministic Russian hyphenation where browser dictionaries are unavailable.
  var sheetBreaks = {
    'Наращивание':'На­ра­щи­ва­ние',
    'Консультация':'Кон­суль­та­ция',
    'Подологический':'По­до­ло­ги­че­ский',
    'Коррекционная':'Кор­рек­ци­он­ная',
    'последующего':'после­дую­щего',
    'Тейпирование':'Тей­пи­ро­ва­ние',
    'онихолизисе':'они­хо­ли­зи­се',
    'онихомикозе':'они­хо­ми­ко­зе'
  };
  function openSheet(html, opener) {
    if (!sheet) return;
    lastFocus = opener || document.activeElement;
    sheetBody.innerHTML = html;
    if (sheet.showModal) sheet.showModal(); else sheet.setAttribute('open', '');
    var f = $('h3', sheetBody);
    if (f) {
      f.classList.add('sheet-display-title');
      f.setAttribute('tabindex', '-1');
      var title = f.textContent;
      if (title.split(' ').some(function (word) { return Object.prototype.hasOwnProperty.call(sheetBreaks, word); })) {
        f.classList.add('sheet-title-has-breaks');
        f.setAttribute('aria-label', title);
        f.replaceChildren(...title.split(/(\s+)/).map(function (word) {
          if (!Object.prototype.hasOwnProperty.call(sheetBreaks, word)) return document.createTextNode(word);
          var span = document.createElement('span');
          span.className = 'sheet-title-break';
          span.textContent = sheetBreaks[word];
          return span;
        }));
      }
      f.focus({preventScroll:true});
    }
    // Only the inner body scrolls when the enlarged layout has its own controls row.
    if (sheetPanel) sheetPanel.scrollTop = 0;
    sheetBody.scrollTop = 0;
  }
  function closeSheet() { if (!sheet) return; if (sheet.close) sheet.close(); else sheet.removeAttribute('open'); }
  if (sheet) {
    loopModalTab(sheet);
    $('.sheet-close', sheet).addEventListener('click', closeSheet);
    sheet.addEventListener('click', function (e) { if (e.target === sheet) closeSheet(); });
    sheet.addEventListener('close', function () {
      var opener = lastFocus; lastFocus = null;
      if (opener && opener.isConnected && typeof opener.focus === 'function') opener.focus({preventScroll:true});
    });
  }
  function esc(t) { var d = document.createElement('div'); d.textContent = String(t == null ? '' : t); return d.innerHTML.replace(/\"/g, '&quot;').replace(/'/g, '&#39;'); }
  function safeHref(url) { try { var u = new URL(url, location.href); return u.protocol === 'https:' || u.protocol === 'http:' ? esc(u.href) : '#'; } catch (e) { return '#'; } }

  /* ---------- «Что это?» ---------- */
  function openInfo(name, serviceId, opener) {
    var d = INFO[name];
    var service = serviceId ? SVC.find(function(item){return item.id===serviceId;}) : find(name);
    if (!d && !service) return;
    var master = service && masterById(service.master || 'venera');
    var limitations = service && service.cat === 'podo' && ['ingrown','system'].includes(service.id);
    var source = service && service.cat === 'men' ? 'muzhskoj-manikyur.html' : 'index.html';
    var target = service && !limitations && master && master.availability === 'listed'
      ? source + '?service=' + encodeURIComponent(service.id) + '#calc' : '';
    var approximate = service && Number.isFinite(service.price) && service.priceStatus === 'verify-with-master';
    var meta = service ? '<div class="sheet-meta"><span>' +
      esc(service.price==null?'Стоимость уточняется':(approximate?'≈ ':'')+fmt(service.price)) + '</span><span>' +
      esc(service.min?dur(service.min):'Длительность уточняется') + '</span></div>' : '';
    var priceNote = approximate ? '<p class="muted">Уточните стоимость у мастера.</p>' : '';
    var whatText = d && d.what;
    var compositionText = service && service.note;
    var suitabilityText = d && d.why;
    if (name === 'Френч') {
      whatText = 'Дизайн с тонкой линией по краю ногтя. Цвет линии и форму можно согласовать с мастером.';
      compositionText = 'Это дополнение к основной услуге. Сумма ниже относится только к дизайну.';
      suitabilityText = '';
    }
    if (service && service.id === 'system') {
      whatText = 'Индивидуально подобранная скоба или пластина для ногтя. Возможность установки оценивает специалист на очной консультации.';
      compositionText = 'До визита уточните, что входит в стоимость, нужна ли отдельная консультация и сколько стоят повторные визиты.';
      suitabilityText = '';
    }
    var what = whatText ? '<h4>Что это</h4><p>' + esc(whatText) + '</p>' : '';
    var composition = compositionText ? '<h4>Что входит и что уточнить</h4><p>' + esc(compositionText) + '</p>' : '';
    var suitability = suitabilityText ? '<h4>Кому подходит</h4><p>' + esc(suitabilityText) + '</p>' : '';
    var frenchPrices = name === 'Френч' ? (CFG.extras || []).filter(function (x) { return x.name === name && x.status === 'published'; }) : [];
    var prices = frenchPrices.length ? '<h4>Доплата за френч</h4><dl class="vj-sheet-price-list">' + frenchPrices.map(function (x) {
      var m = masterById(x.master || 'venera');
      return '<div><dt>' + esc(m ? m.label : 'Мастер') + '</dt><dd>' + esc(x.from && x.price != null ? 'от ' + fmt(x.price) : fmt(x.price)) + '</dd></div>';
    }).join('') + '</dl>' : '';
    var extras = service && (CFG.extras || []).filter(function(extra){
      return (extra.master || 'venera') === (service.master || 'venera') && (extra.appliesTo || []).includes(service.id);
    });
    var compatible = extras && extras.length ? '<h4>Можно добавить</h4><p>' +
      esc(extras.map(function(x){return x.name;}).join(', ')) + '</p>' : '';
    openSheet('<h3 id="sheetTitle">' + esc(service?service.name:name) + '</h3>' + meta + priceNote +
      (master ? '<p>Мастер: ' + esc(master.label) + '</p>' : '') + what + composition + prices + suitability + compatible +
      (!what && !composition ? '<p>Подробности процедуры уточните у мастера.</p>' : '') +
      (limitations ? '<p>При боли или воспалении сначала обратитесь к врачу.</p>' : '') +
      (target ? '<div class="actions"><a class="btn" href="' + esc(target) + '">В калькулятор</a></div>' : ''), opener);
    goal('info_open');
  }
  function serviceInfoButton(service) {
    var info = document.createElement('button');
    info.type = 'button'; info.className = 'info-btn';
    var infoBadge = document.createElement('span'); infoBadge.setAttribute('aria-hidden', 'true'); infoBadge.textContent = 'i';
    info.append(infoBadge);
    var master = masterById(service.master || 'venera');
    info.setAttribute('aria-label', 'Подробнее: ' + service.name + (master ? '. Мастер: ' + master.label : ''));
    info.dataset.info = service.name; info.dataset.serviceId = service.id;
    return info;
  }
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-info]'); if (b) { e.preventDefault(); var row=b.closest('[data-service-id]');openInfo(b.dataset.info,b.dataset.serviceId||(row&&row.dataset.serviceId),b); } });

  /* ---------- Калькулятор: несколько услуг, комментарий и честный итог ---------- */
  var tryonState = { shape: 'миндаль', shade: 'вишня', touched: false };
  safe('priceNavigation', function () {
    if (!$('h2[id^="prices-"]')) return;
    var master = '';
    var categoryNav, categoryCount;
    $$('h2[id^="prices-"],table.prices').forEach(function (node) {
      if (node.tagName === 'H2') {
        master = node.id;
        categoryCount = 0;
        categoryNav = document.createElement('nav');
        categoryNav.className = 'price-jump';
        categoryNav.setAttribute('aria-label', 'Категории: ' + node.textContent);
        node.after(categoryNav);
        return;
      }
      if (!master || !$('.cat',node)) return;
      node.id = master + '-category-' + (++categoryCount);
      var jump = document.createElement('a');
      jump.href = '#' + node.id;
      jump.textContent = $('.cat',node).textContent.trim();
      categoryNav.append(jump);
      $$('tr[data-service-id]',node).forEach(function (row) {
        var item = SVC.find(function (service) { return service.id === row.dataset.serviceId; });
        if (!item) return;
        var cell = row.cells[0];
        var name = Array.from(cell.childNodes).find(function (child) {
          return child.nodeType === 3 && child.textContent.trim();
        });
        if (!name) return;
        var link = document.createElement('a');
        link.className = 'price-service-link';
        link.textContent = name.textContent.trim();
        link.href = (item.cat === 'men' ? 'muzhskoj-manikyur.html' : 'index.html')
          + '?service=' + encodeURIComponent(item.id) + '#calc';
        var serviceTop = document.createElement('span');
        serviceTop.className = 'price-service-top';
        serviceTop.append(link, serviceInfoButton(item));
        name.replaceWith(serviceTop);
      });
    });
    var mobileJump = document.createElement('label');
    mobileJump.className = 'price-mobile-jump';
    mobileJump.textContent = 'Мастер и категория';
    var select = document.createElement('select');
    select.append(new Option('Выберите раздел прайса', ''));
    $$('nav.price-jump a').forEach(function (link) {
      var parentName = link.parentNode.getAttribute('aria-label') || '';
      var prefix = parentName.startsWith('Категории: ') ? parentName.slice(11) + ' · ' : '';
      select.append(new Option(prefix + link.textContent, link.hash));
    });
    function syncPriceSection() {
      select.value = location.hash;
      if (select.selectedIndex === -1) select.selectedIndex = 0;
    }
    select.addEventListener('change', function () {
      if (!select.value) return;
      var section = document.getElementById(select.value.slice(1));
      if (section) {
        try { history.replaceState(history.state, '', select.value); } catch (error) { /* Local file URLs can restrict history updates. */ }
        section.tabIndex = -1;
        section.focus({preventScroll:true});
        section.scrollIntoView();
      }
    });
    mobileJump.append(select);
    $('nav.price-jump').before(mobileJump);
    window.addEventListener('hashchange', syncPriceSection);
    syncPriceSection();
    // Catalog hydration changes ledger heights. Re-anchor exact rows as well as categories,
    // without replacing the saved scroll position on a history traversal.
    var priceHash = location.hash;
    var navigation = performance.getEntriesByType('navigation')[0];
    if (/^#prices?-/.test(priceHash) && (!navigation || navigation.type !== 'back_forward')) {
      requestAnimationFrame(function(){
        if(location.hash !== priceHash) return;
        var target = document.getElementById(priceHash.slice(1));
        if (target && target.closest('.rate-ledger')) target.scrollIntoView({block:'start',behavior:'instant'});
      });
    }
  });
  safe('calc', function mountHomeCalculator() {
    var root = $('#calc'); if (!root) return;
    var aCalcStyles = document.getElementById('venera-a-calc-style');
    if (aCalcStyles) {
      // The A-only CSS marker distinguishes a usable layout from 503 or an old stylesheet.
      var stylesReady = getComputedStyle(root).getPropertyValue('--venera-a-calc-ready').trim() === '1';
      if (!stylesReady) {
        if (!aCalcStyles.sheet) aCalcStyles.addEventListener('load', function () { safe('calc', mountHomeCalculator); }, {once:true});
        return; // Existing native prices/master links remain visible without a mounted calculator.
      }
      if (root.hasAttribute('data-venera-a-calc-mounted')) return;
      root.setAttribute('data-venera-a-calc-mounted','');
    }
    var mensManicurePage = root.dataset.mensManicure === 'true';
    var list = $('#svcList'), extrasBox = $('#extras'), tab = 'mani', compareServiceKey = '';
    var picks = {}, addons = {}, noteInput, copyButton, statusNode, message = '';
    var draftKey = 'venera_booking_v1';
    var timeGroups = ['whenDay', 'whenTime'];
    var studioClock = new Intl.DateTimeFormat('en-GB', {
      timeZone:'Europe/Moscow', year:'numeric', month:'2-digit', day:'2-digit', hour:'2-digit', hourCycle:'h23'
    });
    function studioTime() {
      return Object.fromEntries(studioClock.formatToParts().map(function(part){return [part.type,part.value];}));
    }
    var stamp = function(t){return [t.year,t.month,t.day].join('-');};
    var dateStamp = stamp(studioTime());
    var preferenceEnds = {'утром':12, 'днём':18, 'вечером':24};
    function refreshTimePreferences() {
      var now = studioTime();
      var today = stamp(now);
      if (dateStamp !== today) {
        dateStamp = today;
        timeGroups.forEach(function(id){$$('#'+id+' .chip', root).forEach(function(el){el.setAttribute('aria-pressed','false');});});
      }
      var wantsToday = selectedChip('whenDay') === 'сегодня';
      var hasPastTime=false;
      $$('#whenTime .chip', root).forEach(function(el){
        el.disabled = Boolean(wantsToday && Number(now.hour) >= preferenceEnds[el.textContent.trim().toLowerCase()]);
        if (el.disabled) {
          el.setAttribute('aria-pressed','false');
          hasPastTime=true;
        }
      });
      if (pastTimeHint) pastTimeHint.hidden=!hasPastTime;
    }
    var estimateScope = mensManicurePage ? 'men' : 'main';
    var hadEntryEstimate = !!readEntryEstimate();
    var draft = readDraft();
    var master = mensManicurePage ? 'venera' : (masterById(draft.master) ? draft.master : '');

    function objectRecord(value) {
      return !!value && typeof value === 'object' && !Array.isArray(value);
    }
    function validOrder(value) {
      return objectRecord(value) && objectRecord(value.picks) && Array.isArray(value.addons);
    }
    function readEntryEstimate() {
      var entry = history.state?.veneraEstimateEntry;
      if (entry?.scope !== estimateScope || !masterById(entry.master) || !validOrder(entry.order)) return null;
      if (mensManicurePage && entry.master !== 'venera') return null;
      return entry;
    }
    function readSessionDraft() {
      var orders = Object.create(null), savedMaster = '';
      try { savedMaster = sessionStorage.getItem('venera_master') || ''; } catch (_) {}
      try {
        var stored = JSON.parse(sessionStorage.getItem(draftKey));
        if (objectRecord(stored?.orders)) {
          masters.forEach(function (item) {
            var order = stored.orders[item.id];
            if (validOrder(order)) orders[item.id] = order;
          });
          if (masterById(stored.master)) savedMaster = stored.master;
        }
      } catch (_) {}
      return {master: savedMaster, orders: orders};
    }
    function readDraft() {
      var entryEstimate = readEntryEstimate();
      var saved = readSessionDraft();
      // Each estimate entry restores its edited selection, independently of newer links.
      // The session draft remains the default for a fresh, neutral visit.
      if (entryEstimate) {
        saved.master = entryEstimate.master;
        saved.orders[entryEstimate.master] = entryEstimate.order;
      }
      return saved;
    }

    function restoreOrder() {
      var order = draft.orders[master];
      picks = {}; addons = {};
      if (!order) {
        if (mensManicurePage && available().some(function(s){return s.id==='men-mani';})) picks.men = 'men-mani';
      } else {
        available().forEach(function (s) {
          if (order.picks && order.picks[s.cat] === s.id) {
            clearConflicts(s);
            picks[s.cat] = s.id;
          }
        });
        eligibleExtras().forEach(function (extra) {
          if (Array.isArray(order.addons) && order.addons.includes(extra.id)) addons[extra.id] = true;
        });
      }
      var first = available()[0];
      tab = mensManicurePage ? 'men' : (order && available().some(function(s){return s.cat===order.tab;}) ? order.tab : first ? first.cat : 'mani');
      privateInput.checked = Boolean(picks.men && order && order.privateVisit === true);
      timeGroups.forEach(function (id) {
        var chips = $$('#'+id+' .chip', root);
        chips.forEach(function (chip) {
          chip.setAttribute('aria-pressed', String(Boolean(order && order.date === dateStamp && order[id] === chip.textContent.trim().toLowerCase())));
        });
      });
    }

    function mergeMenSelection(base) {
      // Scope the male editor to its own choice and the established conflicts.
      // Other retained services and shared timing belong to the latest tab draft.
      var order = Object.assign({}, base);
      var selected = Object.assign({}, base?.picks);
      var men = picks.men;
      if (men) {
        delete selected.podo;
        if (men === 'men-mani' || men === 'men-both') delete selected.mani;
        if (men === 'men-pedi' || men === 'men-both') delete selected.pedi;
        selected.men = men;
      } else delete selected.men;
      order.picks = selected;
      var existingAddons = Array.isArray(base?.addons) ? base.addons : [];
      order.addons = (CFG.extras || []).filter(function (extra) {
        return (extra.master || 'venera') === master && existingAddons.includes(extra.id) &&
          (extra.appliesTo || []).some(function (id) { return Object.values(selected).includes(id); });
      }).map(function (extra) { return extra.id; });
      order.privateVisit = privateInput.checked && Boolean(men);
      return order;
    }

    function saveOrder() {
      if (!master) return;
      var order = draft.orders[master] || {};
      if (mensManicurePage) {
        order = mergeMenSelection(order);
      } else {
        draft.master = master;
        order.picks = picks;
        order.addons = extras().map(function (extra) { return extra.id; });
        order.privateVisit = Boolean(picks.men && chosen().length === 1 && privateInput.checked);
        order.tab = tab;
      }
      order.date = dateStamp;
      timeGroups.forEach(function (id) { order[id] = selectedChip(id); });
      draft.orders[master] = order;
      rememberEntryEstimate(order);
      // Update only this master's selection; a historical entry must not replace
      // newer estimates belonging to other masters.
      try {
        var latest = readSessionDraft();
        latest.orders[master] = mensManicurePage ? mergeMenSelection(latest.orders[master]) : order;
        if (!mensManicurePage) latest.master = master;
        sessionStorage.setItem(draftKey, JSON.stringify(latest));
      } catch (_) {}
    }

    function rememberEntryEstimate(order) {
      // Only calculator selections go into this snapshot; free text is separate.
      if (!master || !validOrder(order)) return;
      try {
        history.replaceState(Object.assign({},history.state,{veneraEstimateEntry:{
          scope:estimateScope,master:master,order:order
        }}),'');
      } catch (_) {}
    }

    function compatibleServices(id) {
      return chosen().map(function(previous){
        return SVC.find(function(next){
          return next.master === id && next.cat === previous.cat && next.name === previous.name;
        });
      });
    }
    function chooseMaster(id) {
      if (master === id) return;
      var matching = compatibleServices(id);
      if (matching.some(function(service){return !service;})) return;
      clearUnavailableLinkNotice();
      var selectedExtras = extras().map(function(extra){return extra.name;});
      var priorTab = tab;
      master = id;
      restoreOrder();
      if (matching.length) {
        picks = Object.fromEntries(matching.map(function(service){return [service.cat,service.id];}));
        addons = Object.fromEntries(eligibleExtras().filter(function(extra){return selectedExtras.includes(extra.name);})
          .map(function(extra){return [extra.id,true];}));
        tab = available().some(function(service){return service.cat===priorTab;}) ? priorTab : matching[0].cat;
      }
      var moments = window.VeneraMoments;
      if (moments && moments.VisitContext.get().selectedOffer) moments.VisitContext.clearOffer();
      saveOrder();
      render();
      var keptExtras = extras().map(function(extra){return extra.name;});
      var omitted = selectedExtras.filter(function(name){return !keptExtras.includes(name);});
      updateMasterTransferNotice(omitted);
    }
    var masterSelect=document.createElement('div');masterSelect.className='booking-master-switch';masterSelect.setAttribute('role','group');masterSelect.setAttribute('aria-label','Выбор мастера');
    var masterLabel=document.createElement('strong');masterLabel.textContent='Мастер';masterSelect.append(masterLabel);
    masters.forEach(function(entry){
      var button=document.createElement('button');
      button.type='button';button.className='btn btn-line';button.textContent=entry.label;button.dataset.master=entry.id;
      button.addEventListener('click', function(){ chooseMaster(entry.id); });
      masterSelect.append(button);
    });
    var masterNote=document.createElement('p');masterNote.className='booking-master-note';masterNote.id='bookingMasterNote';masterNote.hidden=true;
    masterSelect.append(masterNote);
    var masterTransferNotice=document.createElement('p');masterTransferNotice.className='booking-context';masterTransferNotice.id='bookingMasterTransferNotice';masterTransferNotice.setAttribute('role','status');masterTransferNotice.hidden=true;
    function updateMasterTransferNotice(omitted){
      masterTransferNotice.hidden=!omitted.length;
      masterTransferNotice.textContent=omitted.length ? 'Не включено в расчёт у выбранного мастера: '+omitted.join(', ')+'. Уточните совместимость перед записью.' : '';
    }
    if (!mensManicurePage) {
      list.parentNode.insertBefore(masterSelect,list.parentNode.firstChild);
      masterSelect.after(masterTransferNotice);
    }
    var groups = {
      mani: [{title:'Маникюр',ids:['mani-gel','mani-plain']},{title:'Наращивание и коррекция',ids:['ext','corr-gel','corr-poly']}],
      pedi: [{title:'Педикюр',ids:['smart','pedi-toes','pedi-gel']}],
      podo: [{title:'Комплексный уход',ids:['podo-pedi']},{title:'Локальная обработка',ids:['ingrown','feet','toes','callus','system']},{title:'Консультация',ids:['consult']},{title:'Дополнительные процедуры',ids:["podo-dressing","podo-taping","podo-sampling","podo-tamponade","podo-callus-relief","podo-onycholysis","podo-onychomycosis"]}],
      men: [{title:'Мужской уход',ids:['men-mani','men-pedi','men-both']}]
    };
    var sectionIntro = {mani:'Выберите один вариант маникюра. Наращивание и коррекция — альтернативы, а не дополнительные услуги.',
      pedi:'Выберите один вариант педикюра: процедуры различаются составом и не суммируются.',
      podo:'Выберите одну основную процедуру для предварительного расчёта. Совмещение обработок и необходимость дополнительных процедур согласовываются с мастером.',
      men:'Выберите уход и добавьте пожелания. Стоимость ориентировочная; итог и время визита подтверждает Венера в Telegram.'};
    var params = new URLSearchParams(location.search);
    extrasBox.replaceChildren();
    (CFG.extras||[]).forEach(function(x){var button=document.createElement('button');button.type='button';button.className='extra';button.dataset.extra=x.id;button.setAttribute('aria-pressed','false');button.textContent=x.name+' · '+(x.from?'от ':'')+fmt(x.price);extrasBox.append(button);});
    var banner = document.createElement('div');banner.className='booking-selection booking-selection-v2';banner.setAttribute('role','status');
    var selectionText=document.createElement('strong');
    var reset=document.createElement('button');reset.type='button';reset.className='booking-reset';reset.textContent='Очистить';
    banner.append(selectionText,reset);list.parentNode.insertBefore(banner,list);
    var help=document.createElement('p');help.className='booking-context';help.id='bookingContext';list.parentNode.insertBefore(help,list);
    var wrap=document.createElement('div');wrap.className='booking-entry';
    var label=document.createElement('label');label.htmlFor='bookingComment';label.textContent='Пожелания к записи';
    noteInput=document.createElement('textarea');noteInput.id='bookingComment';noteInput.rows=2;noteInput.maxLength=500;
    noteInput.placeholder='Например: хочу маникюр и педикюр в один визит';
    var idea = params.get('idea');
    var noteScope=estimateScope;
    // Keep edits for this estimate's history entry, not in URL, shared storage, or analytics.
    function restoreEstimateNote() {
      var noteState=history.state?.veneraEstimateNote;
      var originIdea=idea && !mensManicurePage ? 'Идея маникюра: ' + idea : '';
      var value=noteState?.scope===noteScope && typeof noteState.value==='string' ? noteState.value : originIdea;
      noteInput.value=value.slice(0,noteInput.maxLength);
    }
    restoreEstimateNote();
    function rememberEstimateNote() {
      try {
        history.replaceState(Object.assign({},history.state,{veneraEstimateNote:{
          scope:noteScope,value:noteInput.value.slice(0,noteInput.maxLength)
        }}),'');
      } catch (e) {}
    }

    // Keep an explicitly selected, known album photo with the local estimate.
    // The local path is not a booking payload and is never added to an external URL.
    var ideaPhoto = !mensManicurePage && idea ? params.get('ideaPhoto') : '';
    var labPhotoPath = window.VeneraModules?.['color-lab'] !== false && window.VeneraPhotoFlow?.relatedColor(ideaPhoto);
    var ideasPhotoPath = window.VeneraModules?.ideas !== false && window.VeneraPhotoFlow?.relatedIdeas(ideaPhoto);
    var samePhotoPath = labPhotoPath || ideasPhotoPath;
    var ideaPreview, removeIdeaPhoto, hasIdeaPhoto = !!samePhotoPath;
    function clearIdeaPhoto() {
      if (!hasIdeaPhoto) return;
      hasIdeaPhoto=false;
      ideaPreview.hidden=true;
      try {
        var next=new URL(location.href);
        next.searchParams.delete('ideaPhoto');
        if (next.href!==location.href) history.replaceState(history.state,'',next);
      } catch (_) {}
    }
    if (hasIdeaPhoto) {
      ideaPreview=document.createElement('aside');ideaPreview.className='booking-idea-reference';ideaPreview.hidden=true;
      ideaPreview.setAttribute('aria-label','Фото для ориентира');
      var ideaTitle=document.createElement('strong');ideaTitle.textContent='Фото для ориентира';
      var ideaNote=document.createElement('p');ideaNote.textContent='Можно посмотреть исходный кадр. Фото остаётся на сайте и не передаётся в Bumpix.';
      var ideaActions=document.createElement('div');ideaActions.className='booking-idea-reference-actions';
      var ideaLink=document.createElement('a');ideaLink.href=samePhotoPath;ideaLink.textContent=labPhotoPath?'Открыть в Color Lab':'Открыть исходную работу в «Идеях»';
      removeIdeaPhoto=document.createElement('button');removeIdeaPhoto.type='button';removeIdeaPhoto.textContent='Убрать фото';
      removeIdeaPhoto.addEventListener('click',function(){clearIdeaPhoto();if(preferences&&!preferences.open)prefHeading.focus({preventScroll:true});else noteInput.focus({preventScroll:true});});
      ideaActions.append(ideaLink,removeIdeaPhoto);ideaPreview.append(ideaTitle,ideaNote,ideaActions);wrap.append(ideaPreview);
    }
    var hint=document.createElement('p');hint.className='booking-hint';hint.textContent='Расчёт предварительный. Совместимость, длительность и итоговую стоимость подтверждает мастер.';
    var privateNoteHint=document.createElement('p');privateNoteHint.className='booking-hint';privateNoteHint.id='bookingCommentPrivacy';
    privateNoteHint.textContent='Пожелания не попадут в черновик Telegram автоматически. Скопируйте услуги и пожелания и вставьте текст в чат.';
    noteInput.setAttribute('aria-describedby',privateNoteHint.id);
    wrap.append(label,noteInput,privateNoteHint,hint);
    var send=$('#sendReq');send.parentNode.insertBefore(wrap,send);
    var privateBox=document.createElement('div');privateBox.className='booking-private';
    var privateLabel=document.createElement('label');
    var privateInput=document.createElement('input');privateInput.type='checkbox';privateInput.id='privateVisit';
    privateInput.setAttribute('aria-describedby','privateVisitHelp privateVisitPrice');
    var privateTitle=document.createElement('span');privateTitle.textContent='Запросить визит без других клиентов';
    privateLabel.append(privateInput,privateTitle);
    var privateHelp=document.createElement('p');privateHelp.id='privateVisitHelp';privateHelp.className='booking-hint';
    privateHelp.textContent='Доплата зависит от длительности выбранного ухода: она покрывает резерв времени мастеров. Стоимость самой процедуры учитывается один раз. Венера подтвердит доплату и возможность визита без других клиентов.';
    var privatePrice=document.createElement('p');privatePrice.id='privateVisitPrice';privatePrice.className='booking-private-price';
    privatePrice.setAttribute('role','status');privateBox.append(privateLabel,privateHelp,privatePrice);
    if (mensManicurePage) list.parentNode.append(privateBox);
    var summary = $('.summary', root);
    summary.id = 'booking-review';
    summary.tabIndex = -1;
    summary.setAttribute('aria-label', 'Расчёт и запись');
    if (!mensManicurePage || matchMedia('(max-width:680px)').matches) {
      var prefDay=$('#whenDay',root),prefTime=$('#whenTime',root);
      if (prefDay && prefTime) {
        var beforePrefs=prefDay.previousElementSibling;
        var preferences=document.createElement('details');
        preferences.className='booking-visit-preferences';
        preferences.open=!matchMedia('(max-width:680px)').matches;
        var prefHeading=document.createElement('summary');
        prefHeading.textContent='Уточнить время и пожелания';
        summary.insertBefore(preferences,prefDay);
        if(ideaPreview) summary.insertBefore(ideaPreview,preferences);
        if(beforePrefs&&beforePrefs.classList.contains('label')) beforePrefs.hidden=true;
        preferences.append(prefHeading,prefDay,prefTime,wrap);
      }
    }
    var timeOptions=$('#whenTime',root),pastTimeHint;
    if(timeOptions){
      pastTimeHint=document.createElement('p');
      pastTimeHint.className='booking-hint booking-past-time';
      pastTimeHint.textContent='Прошедшее время сегодня недоступно.';
      pastTimeHint.hidden=true;
      timeOptions.insertAdjacentElement('afterend',pastTimeHint);
    }
    var mini = document.createElement('div');
    mini.className = 'booking-mini';
    var miniInfo = document.createElement('div');
    var miniTotal = document.createElement('strong');
    var miniTime = document.createElement('span');
    miniInfo.append(miniTotal, miniTime);
    var miniLink = document.createElement('a');
    miniLink.href = '#booking-review';
    miniLink.className = 'btn';
    miniLink.textContent = 'К итогу';
    window.addEventListener('hashchange', function (event) {
      // Preserve native anchor navigation. A new review record starts from
      // the visible estimate; traversing to an existing one restores its own.
      var from = new URL(event.oldURL);
      if (from.pathname !== location.pathname || from.search !== location.search) return;
      var reviewHash = '#booking-review';
      if (from.hash !== reviewHash && location.hash !== reviewHash) return;
      if (readEntryEstimate()) {
        draft = readDraft();
        if (!mensManicurePage) master = draft.master;
        restoreOrder();
        restoreEstimateNote();
        updateMasterTransferNotice([]);
        render();
      } else if (location.hash === reviewHash) {
        rememberEntryEstimate(draft.orders[master]);
        if (!history.state?.veneraEstimateNote) rememberEstimateNote();
      }
    });
    mini.append(miniInfo, miniLink);
    // The mini total follows service selection, never the detailed review.
    list.parentNode.prepend(mini);
    var bookingLink=$('.summary > a.btn:not(#sendReq)',root);
    var bookingBumpixHint;
    if(bookingLink){
      bookingBumpixHint=document.createElement('p');
      bookingBumpixHint.className='booking-hint';
      bookingBumpixHint.id='bookingBumpixHint';
      bookingBumpixHint.hidden=true;
      bookingBumpixHint.textContent='В Bumpix выберите услугу и время заново. Дополнения из расчёта не переносятся.';
      bookingLink.before(bookingBumpixHint);
      bookingLink.setAttribute('aria-describedby',bookingBumpixHint.id);
      // At the narrowest widths, keep the already-approved handoff after the
      // total and before the detailed estimate. Move only the noninteractive
      // list so that visual and reading order agree, without moving focus.
      var estimateLines=$('#lines',root);
      if(estimateLines && estimateLines.parentNode===summary){
        var narrowReview=matchMedia('(max-width:360px)');
        function placeEstimateLines(){
          if(narrowReview.matches){
            if(bookingLink.nextElementSibling!==estimateLines)bookingLink.after(estimateLines);
          }else if(bookingBumpixHint.previousElementSibling!==estimateLines){
            bookingBumpixHint.before(estimateLines);
          }
        }
        placeEstimateLines();
        if(narrowReview.addEventListener)narrowReview.addEventListener('change',placeEstimateLines);
        else if(narrowReview.addListener)narrowReview.addListener(placeEstimateLines);
      }
    }
    copyButton=document.createElement('button');copyButton.type='button';copyButton.id='copyRequest';copyButton.className='booking-copy-btn';copyButton.textContent='Скопировать услуги и пожелания';
    statusNode=document.createElement('span');statusNode.className='booking-hint';statusNode.setAttribute('role','status');
    var preview=document.createElement('details');preview.className='booking-preview';
    var previewLabel=document.createElement('summary');previewLabel.textContent='Посмотреть текст заявки';
    var previewText=document.createElement('pre');previewText.id='requestPreview';preview.append(previewLabel,previewText);
    var actionsRow=document.createElement('div');actionsRow.className='booking-actions-row';
    actionsRow.append(copyButton,statusNode,preview);
    send.parentNode.insertBefore(actionsRow,send.nextSibling);
    if (mensManicurePage && matchMedia('(max-width:680px)').matches) {
      // Keep estimate and handoff visible without opening optional visit preferences.
      var estimate=document.createElement('p');
      estimate.className='booking-men-estimate';
      estimate.textContent='Цена и длительность предварительные. Венера подтвердит их перед записью.';
      estimate.id='menBookingEstimate';
      $('#lines',root).insertAdjacentElement('afterend',estimate);
      $('#total',root).setAttribute('aria-describedby',estimate.id);
      if (hint.parentNode===wrap) hint.remove();
      var note=summary.querySelector(':scope > p.note:last-child');
      if (note) {
        note.classList.add('booking-men-handoff');
        note.textContent='В Telegram откроется черновик без личных пожеланий. Если вы их скопировали, вставьте текст в чат перед отправкой.';
        send.insertAdjacentElement('afterend',note);
        note.id='menBookingHandoff';
        send.setAttribute('aria-describedby',note.id);
      }
      copyButton.textContent='Скопировать заявку';
      previewLabel.textContent='Посмотреть текст';
      actionsRow.setAttribute('role','group');
      actionsRow.setAttribute('aria-label','Дополнительные действия с заявкой');
    }
    function available(){
      if (!master) return [];
      return SVC.filter(function(s){return (s.master||'venera')===master && (!mensManicurePage || s.cat==='men');});
    }
    function chosen(){return ['mani','pedi','men','podo'].map(function(cat){return available().find(function(s){return s.id===picks[cat];});}).filter(Boolean);}
    function eligibleExtras(){
      var ids=chosen().map(function (service) { return service.id; });
      return (CFG.extras||[]).filter(function(x){
        return (x.master||'venera')===master && (x.appliesTo||[]).some(function(id){return ids.includes(id);});
      });
    }
    function canAddExtras(){return eligibleExtras().length>0;}
    function extras(){return eligibleExtras().filter(function(x){return !!addons[x.id];});}
    function clearConflicts(s){
      if(s.cat==='podo'){delete picks.mani;delete picks.pedi;delete picks.men;addons={};}
      else{
        delete picks.podo;
        if(s.cat==='mani'){if(picks.men==='men-mani'||picks.men==='men-both')delete picks.men;}
        if(s.cat==='pedi'){if(picks.men==='men-pedi'||picks.men==='men-both')delete picks.men;}
        if(s.cat==='men'){
          if(s.id==='men-both'){delete picks.mani;delete picks.pedi;addons={};}
          if(s.id==='men-mani'){delete picks.mani;addons={};}
          if(s.id==='men-pedi')delete picks.pedi;
        }
      }
    }
    function select(s, preserveFocus){clearUnavailableLinkNotice();updateMasterTransferNotice([]);if(picks[s.cat]===s.id)delete picks[s.cat];else{clearConflicts(s);picks[s.cat]=s.id;}
      addons=Object.fromEntries(extras().map(function(extra){return [extra.id,true];}));
      if (!picks.men) privateInput.checked=false;
      saveOrder();render(preserveFocus ? s.id : null);}
    function render(focusServiceId){
      var focusButton;
      list.replaceChildren();help.textContent=sectionIntro[tab];
      var blockedMasters=[];
      $$('.booking-master-switch button',root).forEach(function(btn){
        var mid = btn.dataset.master;
        var active = mid === master;
        btn.setAttribute('aria-pressed',String(active));
        var supported = compatibleServices(mid);
        var hasTab = SVC.some(function(s){ return (s.master||'venera') === mid && s.cat === tab; });
        btn.disabled = !active && (supported.some(function(service){return !service;}) || (!supported.length && !hasTab));
        if (btn.disabled) blockedMasters.push(btn.textContent + (supported.length
          ? ': не выполняет весь выбранный набор услуг.'
          : ': нет услуг в этой категории.'));
      });
      var explanation=blockedMasters.join(' ');
      if(masterNote.textContent!==explanation)masterNote.textContent=explanation;
      masterNote.hidden=!explanation;
      if(explanation)masterSelect.setAttribute('aria-describedby',masterNote.id);
      else masterSelect.removeAttribute('aria-describedby');
      if (!master && !mensManicurePage) {
        var compareWrap = document.createElement('div');
        compareWrap.className = 'calc-compare-grid';
        // One source-attested group, matching the explicit standard comparison
        // in venera-price-destination.js. Never infer equivalence from a label.
        var standardGel={venera:'mani-gel',julia:'julia-gel',diana:'diana-gel'};
        var masterCase={venera:['Венеру','Венеры'],julia:['Юлию','Юлии'],diana:['Диану','Дианы']};
        var categoryServices=SVC.filter(function(s){return s.cat===tab;});
        function serviceMaster(s){return s.master||'venera';}
        function isStandardGel(s){
          return s.cat==='mani'&&Object.prototype.hasOwnProperty.call(standardGel,serviceMaster(s))&&
            standardGel[serviceMaster(s)]===s.id;
        }
        function serviceKey(s){return isStandardGel(s)?'standard:gel':serviceMaster(s)+':'+s.id;}
        var chooser=document.createElement('label');
        chooser.className='calc-compare-chooser-label';
        chooser.htmlFor='calcCompareService';
        chooser.textContent='Услуга для сравнения';
        var chooserSelect=document.createElement('select');
        chooserSelect.id='calcCompareService';
        chooserSelect.className='calc-compare-chooser';
        chooserSelect.add(new Option('Выберите услугу',''));
        categoryServices.forEach(function(s){
          var key=serviceKey(s);
          if(Array.from(chooserSelect.options).some(function(o){return o.value===key;})) return;
          var owner=masterById(serviceMaster(s));
          var label=isStandardGel(s)?'Маникюр с гель-лаком':s.name+(owner?' · '+owner.label:'');
          chooserSelect.add(new Option(label,key));
        });
        chooserSelect.value=compareServiceKey;
        if(!chooserSelect.value)compareServiceKey='';
        chooserSelect.addEventListener('change',function(){
          compareServiceKey=chooserSelect.value;
          render();
          $('#calcCompareService',root).focus({preventScroll:true});
        });
        var compareNote=document.createElement('p');
        compareNote.className='muted';
        compareNote.textContent=compareServiceKey==='standard:gel'
          ? 'Сравниваем только маникюр с гель-лаком. Длительность и известный состав показаны отдельно.'
          : compareServiceKey?'Для других мастеров сопоставимый состав не подтверждён. Их услуги можно посмотреть отдельно.'
          : 'Можно сначала выбрать мастера и посмотреть его услуги.';
        list.append(chooser,chooserSelect,compareNote);
        masters.forEach(function(m){
          var mServices=categoryServices.filter(function(s){return serviceMaster(s)===m.id;});
          var offer=compareServiceKey&&mServices.find(function(s){return serviceKey(s)===compareServiceKey;});
          var card=document.createElement('article');
          card.className='calc-compare-card';
          var h=document.createElement('h3');h.textContent=m.label;
          var spec=document.createElement('p');spec.className='muted calc-compare-specialties';spec.textContent=m.specialties.join(', ');
          var info=document.createElement('p');info.className='calc-compare-price';
          if(offer){
            info.textContent=offer.price==null?'Уточнить стоимость':
              (offer.priceStatus?'≈ ':'')+fmt(offer.price);
            if(offer.price!=null&&offer.priceStatus){
              var qualifier=document.createElement('span');
              qualifier.className='calc-compare-qualifier';
              qualifier.textContent=' · цену уточнит мастер';
              info.append(qualifier);
            }
            var details=document.createElement('p');
            details.className='muted calc-compare-terms';
            details.textContent=(Number.isInteger(offer.min)&&offer.min>0
              ?'Длительность: '+(offer.priceStatus==='verify-with-master'?'≈ ':'')+dur(offer.min)
              :'Длительность уточняется')+
              '. '+(offer.id==='mani-gel'&&offer.note?'Состав: '+offer.note+'.':'Состав уточнит мастер.');
            card.append(h,spec,info,details);
          }else{
            info.textContent=!mServices.length?'В этой категории услуг нет':
              compareServiceKey?'Сопоставимое предложение не подтверждено':'';
            card.append(h,spec,info);
          }
          var pickBtn=document.createElement('button');
          pickBtn.type='button';pickBtn.className='btn btn-sm';
          pickBtn.disabled=!mServices.length;
          var forms=Object.prototype.hasOwnProperty.call(masterCase,m.id)?masterCase[m.id]:null;
          pickBtn.textContent=forms?'Выбрать '+forms[0]:'Выбрать мастера: '+m.label;
          if(offer)pickBtn.setAttribute('aria-label',pickBtn.textContent+', '+offer.name.toLowerCase());
          if(compareServiceKey&&!offer&&mServices.length)pickBtn.textContent=forms?'Другие услуги '+forms[1]:'Другие услуги: '+m.label;
          pickBtn.addEventListener('click',function(){
            var hadFocus=document.activeElement===pickBtn;
            chooseMaster(m.id);
            if(offer&&master===m.id&&picks[offer.cat]!==offer.id)select(offer,false);
            var focusService=hadFocus&&!pickBtn.isConnected&&
              ($('.svc[data-selected="true"] .nm',list)||$('.svc .nm',list));
            if(focusService)focusService.focus();
          });
          card.append(pickBtn);
          compareWrap.append(card);
        });
        if(compareServiceKey&&categoryServices.some(function(s){return serviceKey(s)===compareServiceKey&&s.priceStatus;})){
          var legend=document.createElement('p');
          legend.id='calcCompareLegend';
          legend.className='muted calc-compare-legend';
          legend.textContent='≈ — цену и длительность уточнит мастер.';
          compareWrap.setAttribute('aria-describedby',legend.id);
          list.append(legend);
        }
        compareWrap.setAttribute('role','group');
        compareWrap.setAttribute('aria-label','Предложения мастеров');
        list.append(compareWrap);
        extrasBox.hidden = true;
        $$('.tab',root).forEach(function(el){
          el.hidden = !SVC.some(function(s){ return s.cat === el.dataset.tab; });
          el.setAttribute('aria-selected', String(el.dataset.tab === tab));
          el.tabIndex = !el.hidden && el.dataset.tab === tab ? 0 : -1;
          if(el.tabIndex===0 && el.id) list.setAttribute('aria-labelledby',el.id);
        });
        recalc();
        return;
      }
      var displayGroups=master==='venera'?groups:{};
      var categoryGroups=(displayGroups[tab]||[]).slice();
      var groupedIds=categoryGroups.reduce(function(ids,g){return ids.concat(g.ids);},[]);
      var additional=available().filter(function(s){return s.cat===tab&&groupedIds.indexOf(s.id)<0;});
      if(additional.length)categoryGroups.push({title:'Другие услуги',ids:additional.map(function(s){return s.id;})});
      if (!available().some(function(s){return s.cat===tab;})) {
        var empty=document.createElement('p');empty.className='muted';
        empty.textContent='Для этой категории нет подтверждённых услуг. Выберите другую категорию или мастера.';
        list.append(empty);
      }
      categoryGroups.forEach(function(g){
        var group=document.createElement('section');group.className='booking-group';
        var head=document.createElement('h3');head.className='booking-group-title';head.textContent=g.title;group.append(head);
        var choices=document.createElement('div');choices.className='booking-group-choices';
        g.ids.forEach(function(id){
          var s=available().find(function(item){return item.id===id;});if(!s)return;
          var row=document.createElement('div');row.className='svc svc-compact';row.dataset.selected=String(picks[s.cat]===s.id);
          var btn=document.createElement('button');btn.type='button';btn.className='nm';
          btn.setAttribute('aria-pressed',String(picks[s.cat]===s.id));
          var dot=document.createElement('span');dot.className='dot';dot.setAttribute('aria-hidden','true');
          var title=document.createElement('span');title.className='booking-service-name';title.textContent=s.name;
          if(s.note){var detail=document.createElement('small');detail.textContent=' '+s.note;title.append(detail);}
          var srPrice=document.createElement('span');srPrice.className='sr-only';srPrice.textContent=', '+(s.price==null?'цена по запросу':s.priceStatus?'ориентировочно '+fmt(s.price)+', уточнит мастер':fmt(s.price));
          btn.append(dot,title,srPrice);btn.addEventListener('click',function(){select(s,document.activeElement===btn);});row.append(btn);
          if(s.id===focusServiceId)focusButton=btn;
          row.append(serviceInfoButton(s));
          var price=document.createElement('div');price.className='pr';price.textContent=s.price==null?'По запросу':(s.priceStatus?'≈ ':'')+fmt(s.price);
          if(s.min){var time=document.createElement('small');time.textContent=dur(s.min);price.append(time);}
          row.append(price);choices.append(row);
        });
        group.append(choices);list.append(group);
      });
      var extraVisible=canAddExtras();extrasBox.hidden=!extraVisible;
      $$('.extra',root).forEach(function(el){var x=eligibleExtras().find(function(e){return e.id===el.dataset.extra;});el.hidden=!x;});
      $$('.extra',root).forEach(function(el){el.setAttribute('aria-pressed',String(extraVisible&&!!addons[el.dataset.extra]));});
      $$('.tab',root).forEach(function(el){
        el.hidden=mensManicurePage||!available().some(function(s){return s.cat===el.dataset.tab;});
        el.setAttribute('aria-selected',String(el.dataset.tab===tab));
        el.tabIndex = !el.hidden && el.dataset.tab === tab ? 0 : -1;
        if(el.tabIndex===0 && el.id) list.setAttribute('aria-labelledby',el.id);
      });
      var tabsWrap=$('.tabs',root);if(tabsWrap)tabsWrap.hidden=mensManicurePage;
      recalc();
      if(focusButton)focusButton.focus();
    }
    function selectedChip(id){var el=$('#'+id+' [aria-pressed="true"]');return el?el.textContent.trim().toLowerCase():'';}
    function recalc(){
      refreshTimePreferences();
      var sv=chosen(),add=extras(),unknown=sv.concat(add).some(function(x){return x.price==null;});
      summary.dataset.hasSelection=String(sv.length>0);
      if (ideaPreview) ideaPreview.hidden=!hasIdeaPhoto||!sv.some(function(x){return x.cat==='mani';});
      var selectedMaster=masterById(master);
      var visitMasterCopy=$('#bookingConfirmMaster',root);
      if(visitMasterCopy)visitMasterCopy.textContent=(selectedMaster?selectedMaster.label:'Мастер')+' подтвердит время визита в переписке.';
      var studioChannel=selectedMaster&&selectedMaster.availability==='listed'&&selectedMaster.requestChannel==='studio';
      send.hidden=!studioChannel;
      veneraHomeExternalLabel(send, 'Открыть черновик в Telegram');
      var price=sv.reduce(function(v,x){return v+(x.price||0);},0)+add.reduce(function(v,x){return v+x.price;},0);
      var timed=sv.concat(add);
      var mins=sv.length&&timed.every(function(x){return Number.isInteger(x.min)&&x.min>0;})?timed.reduce(function(v,x){return v+x.min;},0):null;
      var fromPrice=add.some(function(x){return x.from;});
      var approx=sv.some(function(x){return !!x.priceStatus;});
      var privateAllowed=sv.length===1&&sv[0].cat==='men';
      privateBox.hidden=!privateAllowed;
      if(!privateAllowed)privateInput.checked=false;
      var privateQuote=null;
      if(privateAllowed&&CFG.individualVisit&&!CFG.individualVisit.reviewRequired&&!unknown&&mins!=null&&window.BookingPricing){
        privateQuote=window.BookingPricing.individualVisit(SVC,CFG.individualVisit,master,price,mins);
      }
      privatePrice.hidden=!privateInput.checked;
      privatePrice.textContent=!sv.length?'Выберите услуги для расчёта доплаты':privateQuote ? 'Доплата: '+fmt(privateQuote.surcharge)+' за '+dur(mins) : 'Доплату и возможность визита уточнит Венера.';
      var privateUnknown=privateInput.checked&&!privateQuote;
      var finalPrice=privateInput.checked&&privateQuote?privateQuote.total:price;
      approx=approx||(privateInput.checked&&privateQuote&&privateQuote.estimated);
      var pricePrefix=fromPrice?'от ':approx?'≈ ':'';
      var totalText=unknown||privateUnknown?'Стоимость уточняется':pricePrefix+fmt(finalPrice);
      if(privateInput.checked&&!privateQuote&&CFG.individualVisit&&CFG.individualVisit.reviewRequired&&sv.length){
        privatePrice.textContent='Базовая стоимость услуги: '+(unknown?'уточняется':(fromPrice?'от ':approx?'≈ ':'')+fmt(price))+'. Доплата за индивидуальный визит без других гостей — по согласованию с Венерой.';
      }
      if(bookingLink){
        var profile=profileUrl(master);
        bookingLink.hidden=!!picks.men||privateInput.checked||!sv.length||!profile;
        bookingBumpixHint.hidden=bookingLink.hidden;
        if (profile) bookingLink.href=profile; else bookingLink.removeAttribute('href');
        bookingLink.target='_blank';bookingLink.rel='noopener';
        bookingLink.textContent='Выбрать услугу и время в Bumpix';
      }
      statusNode.textContent='';
      var names=sv.map(function(x){return x.name;});
      selectionText.textContent=names.length?'В вашем списке: '+names.join(' + '):'Услуги не выбраны';
      reset.hidden=!names.length;
      var lines=$('#lines');lines.replaceChildren();
      function line(a,b){var li=document.createElement('li'),left=document.createElement('span'),right=document.createElement('span');left.textContent=a;right.textContent=b;li.append(left,right);lines.append(li);}
      sv.forEach(function(x){line(x.name,x.price==null?'По запросу':(x.priceStatus?'≈ ':'')+fmt(x.price));});
      add.forEach(function(x){line('Дополнительно: '+x.name,(x.from?'от ':'+')+fmt(x.price));});
      if(privateInput.checked&&sv.length)line('Индивидуальный визит',privateQuote?'+ '+fmt(privateQuote.surcharge):'По запросу');
      var total=$('#total'),time=$('#time');
      miniTotal.textContent=!master?(compareServiceKey?'Сравните предложения и выберите мастера':'Выберите услугу'):sv.length?totalText:'Выберите услугу';
      miniTime.textContent=sv.length?(mins==null?'Время уточняется':dur(mins)):'';
      miniLink.hidden=!sv.length;
      if(!sv.length){total.textContent=!master?'Мастер не выбран':'Выберите услугу';total.classList.add('ask');time.textContent='';message='';previewText.textContent=!master?'Сначала выберите мастера и услуги':'Выберите услуги';send.removeAttribute('href');send.setAttribute('aria-disabled','true');copyButton.disabled=true;return;}
      var amountTail=/^(.*?)(\d+\u00a0)(₽)$/u.exec(totalText);
      if(amountTail){
        var tail=document.createElement('span'),currency=document.createElement('span');
        tail.className='total-tail';currency.className='total-currency';
        currency.textContent='\u00a0'+amountTail[3];
        tail.append(amountTail[2].trimEnd(),currency);
        var prefix=/^(≈ |от )/u.exec(amountTail[1]);
        if(prefix){
          var qualifier=document.createElement('span');
          qualifier.className='total-qualifier';
          qualifier.textContent=prefix[0];
          total.replaceChildren(qualifier,amountTail[1].slice(prefix[0].length),tail);
        }else total.replaceChildren(amountTail[1],tail);
      }else total.textContent=totalText;
      total.classList.toggle('ask',unknown||privateUnknown);
      time.textContent=mins==null?'Время уточняется':'≈ '+dur(mins);
      var parts=['Здравствуйте! Хочу записаться к '+(selectedMaster?selectedMaster.bookingName:'мастеру')+' на следующие услуги:'];
      sv.forEach(function(x){parts.push('• '+x.name+' — '+(x.price==null?'по запросу':x.priceStatus?'ориентировочно '+fmt(x.price)+', уточнит мастер':fmt(x.price)));});
      add.forEach(function(x){parts.push('• '+x.name+' — '+(x.from?'от ':'')+fmt(x.price));});
      if(privateInput.checked){
        parts.push('','Прошу уточнить возможность индивидуального визита без других гостей.');
        parts.push('Стоимость выбранных услуг: '+(unknown?'по запросу':fmt(price)));
        parts.push('Доплата: '+(privateQuote?fmt(privateQuote.surcharge):'по запросу'));
        if(privateQuote)privateQuote.breakdown.forEach(function(x){parts.push('  '+x.label+': '+fmt(x.surcharge));});
        if(privateQuote) parts.push('Расчёт только за время визита по максимальным тарифам мастеров, за вычетом выбранных услуг. Расписание не проверяется.');
      }
      parts.push('','Предварительная стоимость: '+(unknown||privateUnknown?'уточняется':pricePrefix+fmt(finalPrice)));
      parts.push('Предварительное время: '+(mins==null?'уточняется':dur(mins)));
      if(picks.mani&&tryonState.touched)parts.push('Пожелания: форма '+tryonState.shape+', оттенок '+tryonState.shade+'.');
      var day=selectedChip('whenDay'),hour=selectedChip('whenTime');
      var moments = window.VeneraMoments;
      var context = moments ? moments.VisitContext.get() : {};
      if (picks.mani) {
        if (context.lookbookName) parts.push('Образ: '+context.lookbookName);
        var design = [context.shadeName,context.shape,context.nailLength,context.finish,context.nailAccent].filter(Boolean);
        if (design.length) parts.push('Пожелания к дизайну: '+design.join(' · '));
      }
      var offer = context.selectedOffer;
      var offerServices = offer && (offer.serviceIds || [offer.serviceId]);
      if (offer && !add.length && !privateInput.checked && offer.master === master && offer.starts > Date.now()/1000 && offer.validUntil > Date.now()/1000 &&
          offerServices.length === sv.length && offerServices.every(function(id){return sv.some(function(service){return service.id===id;});}))
        parts.push('Ориентир MOMENTS: '+offer.date+' в '+offer.time+'. Проверьте доступность в Bumpix.');
      else if(day||hour)parts.push('Удобное время: '+[day,hour].filter(Boolean).join(', ')+'.');
      var closing='Подтвердите, пожалуйста, стоимость и время'+(privateInput.checked?', а также возможность визита без других клиентов':'')+'. Это заявка, время ещё не забронировано.';
      var telegramDraft=parts.concat('', closing).join('\n');
      if(noteInput.value.trim())parts.push('Комментарий: '+noteInput.value.trim());
      parts.push('',closing);
      message=parts.join('\n');previewText.textContent=message;
      if(studioChannel){send.href=tgUrl(telegramDraft);send.removeAttribute('aria-disabled');}
      else{send.removeAttribute('href');send.setAttribute('aria-disabled','true');}
      copyButton.disabled=false;
    }
    reset.addEventListener('click',function(){updateMasterTransferNotice([]);picks={};addons={};privateInput.checked=false;noteInput.value='';rememberEstimateNote();clearIdeaPhoto();if(window.VeneraMoments && window.VeneraMoments.VisitContext)window.VeneraMoments.VisitContext.clearOffer();timeGroups.forEach(function(id){$$('#'+id+' .chip',root).forEach(function(chip){chip.setAttribute('aria-pressed','false');});});saveOrder();render();var focusTab=$('[data-tab][aria-selected="true"]',root)||$('.tab',root);if(focusTab)focusTab.focus();});
    var categoryTabs=$$('.tab[role="tab"]',root);
    var categoryStrip=$('.tabs[role="tablist"]',root);
    if(categoryStrip&&!mensManicurePage)categoryStrip.addEventListener('focusin',function(event){
      var focused=event.target;
      if(!categoryTabs.includes(focused))return;
      // Native focus scrolling can stop at an adjacent snap point. Reveal the
      // full focused tab inside this strip, without moving document scroll.
      requestAnimationFrame(function(){
        if(document.activeElement!==focused||categoryStrip.scrollWidth<=categoryStrip.clientWidth)return;
        var stripBox=categoryStrip.getBoundingClientRect(),tabBox=focused.getBoundingClientRect();
        var left=stripBox.left+categoryStrip.clientLeft,right=left+categoryStrip.clientWidth;
        if(tabBox.left>=left+4&&tabBox.right<=right-4)return;
        var desired=categoryStrip.scrollLeft+tabBox.left-left-4;
        categoryStrip.scrollTo({left:Math.max(0,Math.min(categoryStrip.scrollWidth-categoryStrip.clientWidth,desired)),behavior:'instant'});
      });
    });
    if (!mensManicurePage) {
      list.setAttribute('role','tabpanel');
      list.removeAttribute('aria-label');
    }
    function selectCategory(el) {
      tab=el.dataset.tab;
      saveOrder();
      render();
    }
    categoryTabs.forEach(function(el){
      if (!mensManicurePage) {
        if (!el.id) el.id='calc-category-'+el.dataset.tab;
        el.setAttribute('aria-controls',list.id);
      }
      el.addEventListener('click',function(){selectCategory(el);});
    });
    $$('.extra',root).forEach(function(el){el.addEventListener('click',function(){if(!canAddExtras())return;updateMasterTransferNotice([]);addons[el.dataset.extra]=!addons[el.dataset.extra];saveOrder();render();});});
    ['whenDay','whenTime'].forEach(function(id){$$('#'+id+' .chip').forEach(function(el){el.addEventListener('click',function(){var on=el.getAttribute('aria-pressed')!=='true';$$('#'+id+' .chip').forEach(function(x){x.setAttribute('aria-pressed','false');});el.setAttribute('aria-pressed',String(on));refreshTimePreferences();saveOrder();recalc();});});});
    noteInput.addEventListener('input',function(){rememberEstimateNote();recalc();});document.addEventListener('tryon:change',recalc);
    privateInput.addEventListener('change', function(){saveOrder();recalc();});
    function copyFallback() {
      var wasOpen=preview.open;
      preview.open=true;
      var selection=window.getSelection();
      function revealForManualCopy(text) {
        statusNode.textContent=text;
        previewText.tabIndex=-1;
        previewText.setAttribute('aria-label','Текст заявки для ручного копирования');
        previewText.focus({preventScroll:true});
        requestAnimationFrame(function(){
          requestAnimationFrame(function(){
            if(document.activeElement===previewText) previewLabel.scrollIntoView({block:'center',behavior:'instant'});
          });
        });
      }
      if (!selection) {
        revealForManualCopy('Выделите и скопируйте текст заявки, затем вставьте его в чат Telegram.');
        return;
      }
      var range=document.createRange();
      range.selectNodeContents(previewText);
      selection.removeAllRanges();selection.addRange(range);
      var copied=false;
      try {copied=document.execCommand('copy');} catch (_) {}
      if (copied) {
        selection.removeAllRanges();
        preview.open=wasOpen;
        statusNode.textContent='Скопировано. Вставьте текст в чат Telegram.';
      } else {
        revealForManualCopy('Текст выделен. Скопируйте его и вставьте в чат Telegram.');
        selection.removeAllRanges();selection.addRange(range);
      }
    }
    var latestCopyAttempt=0;
    copyButton.addEventListener('click',async function(){
      if(!message)return;
      var attempt=++latestCopyAttempt, text=message, copied=false;
      try {
        if(navigator.clipboard&&navigator.clipboard.writeText){
          await navigator.clipboard.writeText(text);
          copied=true;
        }
      } catch (_) {}
      if(attempt!==latestCopyAttempt||text!==message)return;
      if(copied)statusNode.textContent='Скопировано. Вставьте текст в чат Telegram.';
      else copyFallback();
    });
    send.addEventListener('click',function(e){if(!message)e.preventDefault();});
    var requestedMaster = masterById(params.get('master'));
    var requestedService = params.get('service');
    var initial = SVC.find(function(s){return s.id === requestedService && (!mensManicurePage || s.cat === 'men');});
    var unavailableLink = Boolean(requestedService && !initial);
    var applyLink = !hadEntryEstimate;
    if (applyLink && !mensManicurePage && !unavailableLink) {
      if (initial) master = initial.master || 'venera';
      else if (requestedMaster) master = requestedMaster.id;
    }
    restoreOrder();
    function clearUnavailableLinkNotice() {
      if (linkNotice) { linkNotice.remove(); linkNotice = null; }
    }
    if (unavailableLink) {
      var linkNotice = document.createElement('p');
      linkNotice.className = 'booking-context';
      linkNotice.id = 'bookingUnavailableLink';
      linkNotice.setAttribute('role','status');
      linkNotice.textContent = chosen().length
        ? 'Эта услуга больше недоступна для расчёта. Ваш список сохранён.'
        : 'Эта услуга недоступна для расчёта. Выберите другую услугу.';
      mini.after(linkNotice);
    }
    if (applyLink && !unavailableLink && (initial || (!mensManicurePage && requestedMaster))) {
      if (initial) {
        clearConflicts(initial);
        tab = initial.cat;
        picks[tab] = initial.id;
        if (!picks.men) privateInput.checked = false;
      }
      saveOrder();
    }
    function applyMoment(offer) {
      var ctx = window.VeneraMoments && window.VeneraMoments.VisitContext;
      if (!ctx || !ctx.isOfferFresh(offer) || mensManicurePage || !masterById(offer.master)) return;
      master = offer.master;
      restoreOrder();
      var selected = (offer.serviceIds || [offer.serviceId]).filter(Boolean);
      if (!selected.length && !offer.isCombo) {
        var compatible = available().filter(function (s) {
          return s.name === offer.serviceLabel && s.price === offer.price && s.min === offer.duration;
        });
        if (compatible.length === 1) {
          selected = [compatible[0].id];
          window.VeneraMoments.VisitContext.patch({selectedOffer: Object.assign({}, offer, {serviceId: compatible[0].id})});
        }
      }
      var matched = available().filter(function (service) { return selected.includes(service.id); });
      if (selected.length && matched.length === selected.length) {
        picks = {}; addons = {}; privateInput.checked = false;
        timeGroups.forEach(function(id){$$('#'+id+' .chip',root).forEach(function(chip){chip.setAttribute('aria-pressed','false');});});
        matched.forEach(function (service) { picks[service.cat] = service.id; });
        tab = matched[0].cat;
      }
      saveOrder();
      render();
    }
    handleMoment = applyMoment;
    var contextAtStart = window.VeneraMoments && window.VeneraMoments.VisitContext.get();
    var initialMoment = earlyMoment || (contextAtStart && contextAtStart.pendingOffer && contextAtStart.selectedOffer);
    earlyMoment = null;
    if (contextAtStart && contextAtStart.pendingOffer) window.VeneraMoments.VisitContext.patch({pendingOffer:false});
    if (initialMoment && initialMoment.validUntil > Date.now()/1000 && initialMoment.starts > Date.now()/1000)
      applyMoment(initialMoment);
    document.addEventListener('venera:moment-update', recalc);
    window.setInterval(recalc, 60000);
    document.addEventListener('visibilitychange', function(){if(!document.hidden)recalc();});
    window.addEventListener('pageshow', function (event) {
      if (!event.persisted) return;
      draft = readDraft();
      if (!mensManicurePage) master = masterById(draft.master) ? draft.master : '';
      restoreOrder();
      render();
    });
    render();
    if (aCalcStyles) {
      // Static A controls are unavailable until the scoped styles and initial render succeeded.
      Array.from(root.children).filter(function(panel) {
        return panel.hasAttribute('data-venera-a-calc-panel');
      }).forEach(function(panel) {
        panel.hidden = false;
        panel.removeAttribute('inert');
      });
    }
  });

  /* ---------- Примерка ---------- */
  var SH = { oval: 9, almond: 17, square: 6 };
  function nailD(shape, w) {
    var e = SH[shape], nw = w - 8, L = w > 30 ? 34 : 31, x0 = 4, y0 = 6 - e, top;
    function f(n) { return Math.round(n * 10) / 10; }
    if (shape === 'square') top = 'L' + x0 + ' ' + (y0 + 4) + ' Q' + x0 + ' ' + y0 + ' ' + (x0 + 4) + ' ' + y0 + ' L' + (x0 + nw - 4) + ' ' + y0 + ' Q' + (x0 + nw) + ' ' + y0 + ' ' + (x0 + nw) + ' ' + (y0 + 4);
    else if (shape === 'oval') top = 'L' + x0 + ' ' + f(y0 + nw / 2) + ' A' + f(nw / 2) + ' ' + f(nw / 2) + ' 0 0 1 ' + (x0 + nw) + ' ' + f(y0 + nw / 2);
    else top = 'L' + x0 + ' ' + f(y0 + nw * .95) + ' C' + x0 + ' ' + f(y0 + nw * .3) + ' ' + f(x0 + nw * .32) + ' ' + (y0 + 1) + ' ' + f(x0 + nw / 2) + ' ' + (y0 - 3) + ' C' + f(x0 + nw * .68) + ' ' + (y0 + 1) + ' ' + (x0 + nw) + ' ' + f(y0 + nw * .3) + ' ' + (x0 + nw) + ' ' + f(y0 + nw * .95);
    return 'M' + x0 + ' ' + L + ' ' + top + ' L' + (x0 + nw) + ' ' + L + ' Q' + f(x0 + nw / 2) + ' ' + (L + 7) + ' ' + x0 + ' ' + L + ' Z';
  }
  safe('tryon', function () {
    var svg = $('#tryonSvg'); if (!svg) return;
    var names = { oval: 'овал', almond: 'миндаль', square: 'квадрат' }, shape = 'almond', shade = $('.sw[aria-pressed="true"]');
    function apply() {
      $$('g[transform]', svg).forEach(function (g) {
        var r = $('rect', g); if (!r) return; var w = +r.getAttribute('width'), d = nailD(shape, w);
        $$('.nail,.nail-clip', g).forEach(function (p) { p.setAttribute('d', d); });
        var tip = $('.tip', g); if (tip) tip.setAttribute('height', String(30 + SH[shape] - 2));
      });
      var fin = shade.dataset.finish || '';
      $('.s1', svg).setAttribute('stop-color', shade.dataset.c1); $('.s2', svg).setAttribute('stop-color', shade.dataset.c2);
      $$('.tip', svg).forEach(function (t) { t.setAttribute('opacity', fin === 'french' ? '1' : '0'); });
      $$('.glit', svg).forEach(function (t) { t.setAttribute('opacity', fin === 'glitter' ? '.9' : '0'); });
      tryonState.shape = names[shape]; tryonState.shade = shade.dataset.name.toLowerCase();
      $('#choice').textContent = tryonState.shape + ', ' + tryonState.shade;
      svg.setAttribute('aria-label', 'Схема руки: ' + tryonState.shape + ', ' + tryonState.shade);
      $('#sendChoice').href = tgUrl('Здравствуйте! Хочу маникюр: форма ' + tryonState.shape + ', оттенок ' + tryonState.shade + '. Подскажите свободное время?');
      document.dispatchEvent(new CustomEvent('tryon:change'));
    }
    $$('[data-shape]').forEach(function (b) { b.addEventListener('click', function () { $$('[data-shape]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); shape = b.dataset.shape; tryonState.touched = true; apply(); }); });
    $$('.sw').forEach(function (b) { b.addEventListener('click', function () { $$('.sw').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); shade = b; tryonState.touched = true; apply(); }); });
    window.__tryon = function (s, n) { var a = $('[data-shape="' + s + '"]'), c = $('.sw[data-name="' + n + '"]'); if (a) a.click(); if (c) c.click(); };
    apply();

    /* Квиз «подобрать за 3 вопроса» */
    var Q = [['occ', 'Повод', [['day', 'Каждый день'], ['work', 'Работа, офис'], ['party', 'Праздник'], ['date', 'Свидание'], ['vac', 'Отпуск']]],
      ['mood', 'Настроение', [['calm', 'Спокойное'], ['bright', 'Яркое'], ['classic', 'Классика']]],
      ['len', 'Длина', [['short', 'Короткие'], ['mid', 'Средние'], ['long', 'Длинные']]]];
    var qb = $('#quizBtn'); if (!qb) return;
    qb.addEventListener('click', function () {
      var a = {};
      openSheet('<h3 id="sheetTitle">Подберём форму и оттенок</h3>' + Q.map(function (q) { return '<div class="q-step"><div class="ctl-label">' + q[1] + '</div><div class="chips" data-q="' + q[0] + '">' + q[2].map(function (o) { return '<button class="chip" type="button" data-v="' + o[0] + '" aria-pressed="false">' + o[1] + '</button>'; }).join('') + '</div></div>'; }).join('') + '<div id="qRes" hidden><p>Попробуйте: <b id="qPick"></b></p><p class="muted" id="qWhy"></p><button class="btn" type="button" id="qShow">Применить к заявке</button></div>');
      var pick;
      $$('[data-q]', sheetBody).forEach(function (g) { $$('.chip', g).forEach(function (b) { b.addEventListener('click', function () { $$('.chip', g).forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); a[g.dataset.q] = b.dataset.v; res(); }); }); });
      function res() {
        if (!a.occ || !a.mood || !a.len) return;
        var s = a.len === 'short' ? 'oval' : a.len === 'long' ? 'almond' : (a.occ === 'work' ? 'square' : 'almond'), c;
        if (a.mood === 'classic') c = (a.occ === 'party' || a.occ === 'date') ? 'Вишня' : 'Френч';
        else if (a.mood === 'calm') c = a.occ === 'party' ? 'Блёстки' : a.occ === 'vac' ? 'Молочный' : 'Нюд';
        else c = a.occ === 'party' ? 'Блёстки' : a.occ === 'work' ? 'Слива' : 'Вишня';
        var why = { day: 'практично и не надоест за 3 недели', work: 'аккуратно и уместно на любой встрече', party: 'заметно в свете и на фото', date: 'женственно и смело', vac: 'свежо на загорелой коже' }[a.occ];
        pick = [s, c]; $('#qPick').textContent = names[s] + ', ' + c.toLowerCase(); $('#qWhy').textContent = 'Почему: ' + why + '. Окончательно решите вместе с мастером.'; $('#qRes').hidden = false;
      }
      sheetBody.addEventListener('click', function (e) { if (e.target.id === 'qShow' && pick) { window.__tryon(pick[0], pick[1]); closeSheet(); goal('quiz_done'); var st = $('.tryon'); if (st) st.scrollIntoView({ behavior: 'smooth', block: 'center' }); say('Форма и цвет добавлены к заявке'); } });
    });
  });

  /* ---------- Подология ---------- */
  safe('podo', function () {
    var foot = $('#foot'); if (!foot) return;
    var MAP = {
      feet: ['Обработка стоп', 'Косметический уход за огрубевшей кожей стоп. Болезненные или глубокие трещины требуют врачебного осмотра.'],
      toes: ['Утолщённые и сложные ногти', 'Аккуратная аппаратная обработка утолщённых ногтей и кожи вокруг ногтевой пластины.'],
      callus: ['Обработка мозоли', 'Бережный уход за участками огрубевшей кожи. При боли, повреждении кожи или воспалении сначала обратитесь к врачу.'],
      ingrown: ['Обработка вросшего ногтя', 'Если ноготь врастает, есть боль или воспаление, сначала требуется медицинская оценка. Возможность последующего ухода обсудите со специалистом.'],
      consult: ['Консультация', 'Мастер расскажет о доступном косметическом уходе. Диагностика и лечение заболеваний требуют обращения к врачу.'],
      doctor: ['Требуется осмотр врача', 'При острой боли, отёке, гное или активном воспалении мы не проводим косметическую обработку. Пожалуйста, сначала обратитесь к профильному врачу.']
    };
    var currentService;
    function show(k) {
      var m = MAP[k]; if (!m) return;
      var s = SVC.find(function (service) { return service.id === k; });
      currentService = s;
      $('#podoTitle').textContent = m[0];
      $('#podoText').textContent = m[1];
      var isDoctor = k === 'doctor';
      var needsDoctor = isDoctor || k === 'ingrown' || k === 'system';
      var meta = $('#podoMeta');
      if (meta) meta.hidden = needsDoctor;
      var quote = $('#podoQuoteNote');
      if (quote) quote.hidden = isDoctor || !needsDoctor;
      var moreBtn = $('#podoMore');
      if (moreBtn) moreBtn.hidden = !s;
      if (!isDoctor) {
        $('#podoPrice').textContent = s ? fmt(s.price) : '';
        $('#podoTime').textContent = s ? dur(s.min) : '';
      }
      var book = $('.podo-card .actions a.btn');
      if (book) {
        book.hidden = Boolean(needsDoctor || !s);
        if (s && !book.hidden) book.href = 'index.html?service=' + encodeURIComponent(s.id) + '#calc';
      }
      $$('.hot', foot).forEach(function (h) { h.setAttribute('aria-pressed', String(h.dataset.podo === k)); });
      if (isDoctor) goal('foot_quiz');
    }
    var answer = $('#podoAnswer'), home = answer && answer.parentNode;
    var narrow = window.matchMedia('(max-width: 700px)');
    var active = $('.hot[aria-pressed="true"]', foot);
    function placeAnswer() {
      if (!answer || !home || !active) return;
      if (narrow.matches) active.after(answer);
      else if (answer.parentNode !== home) home.prepend(answer);
    }
    $$('.hot', foot).forEach(function (h) {
      if (answer) h.setAttribute('aria-controls', answer.id);
      h.addEventListener('click', function () {
        active = h;
        show(h.dataset.podo);
        placeAnswer();
      });
    });
    if (narrow.addEventListener) narrow.addEventListener('change', placeAnswer);
    else if (narrow.addListener) narrow.addListener(placeAnswer);
    placeAnswer();
    var podoMoreBtn = $('#podoMore');
    if (podoMoreBtn) podoMoreBtn.addEventListener('click', function (e) { if (currentService) openInfo(currentService.name, currentService.id, e.currentTarget); });
    show('feet');
  });

  /* ---------- Маршруты и карта ---------- */
  safe('routes', function () {
    var box = $('#mapBox'); if (!box) return;
    $$('.vj-route-planner').forEach(function (panel) {
      var origin=$('.vj-route-origin',panel), mode=$('.vj-route-mode',panel), result=$('.vj-route-result',panel);
      var status=$('.vj-route-status',panel), controls=$('.vj-route-fields',panel);
      if(!origin||!mode||!result||!status||!controls)return;
      // Static, generated link is also the no-script fallback and the only destination source.
      var route=new URL(result.href), points=(route.searchParams.get('rtext')||'').split('~');
      if(points.length!==2||!points[1])return;
      var destination=points[1];
      function updateLink(){
        var from=origin.value.trim().replace(/~/g,' ');
        var travel=['auto','pd','mt'].indexOf(mode.value)>=0 ? mode.value : 'auto';
        route.search='?mode=routes&rtext='+encodeURIComponent(from)+'~'+encodeURIComponent(destination)+'&rtt='+travel;
        result.href=route.href;
        status.textContent=from ? 'Яндекс Карты уточнят адрес при открытии.' : 'Можно оставить «Откуда» пустым и выбрать старт в Яндекс Картах.';
      }
      origin.addEventListener('input',updateLink);
      mode.addEventListener('change',updateLink);
      updateLink();
      controls.hidden=false;
    });
    var tabs = $$('.route-tab');
    tabs.forEach(function (tab) {
      var key=tab.dataset.route;
      var panel=$('[data-route-info="'+key+'"]');
      if(!panel)return;
      tab.id='route-tab-'+key;panel.id='route-panel-'+key;
      tab.setAttribute('aria-controls',panel.id);
      panel.setAttribute('role','tabpanel');panel.setAttribute('aria-labelledby',tab.id);
    });
    function selectRoute(tab) {
      tabs.forEach(function (item) {
        item.setAttribute('aria-selected', String(item === tab));
        item.tabIndex = item === tab ? 0 : -1;
      });
      box.dataset.route = tab.dataset.route;
      $$('[data-route-info]').forEach(function (info) { info.hidden = info.dataset.routeInfo !== tab.dataset.route; });
    }
    tabs.forEach(function (tab, index) {
      tab.tabIndex = tab.getAttribute('aria-selected') === 'true' ? 0 : -1;
      tab.addEventListener('click', function () { selectRoute(tab); });
      tab.addEventListener('keydown', function (event) {
        var offset = {ArrowRight: 1, ArrowLeft: -1}[event.key];
        var next = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1
          : offset ? (index + offset + tabs.length) % tabs.length : -1;
        if (next < 0) return;
        event.preventDefault();
        selectRoute(tabs[next]);
        tabs[next].focus();
      });
    });
    var live = $('#mapLive'), btn = $('#mapBtn');
    var cl = $('#mapClose');
    if (btn && live) {
      btn.setAttribute('aria-controls',live.id);btn.setAttribute('aria-expanded','false');
      btn.addEventListener('click', function () {
        var f = $('iframe', live); if (!f.getAttribute('src')) f.src = f.dataset.src;
        live.hidden = false;btn.setAttribute('aria-expanded','true');
        if(cl)cl.focus();goal('map_open');
      });
    }
    if (cl && live) cl.addEventListener('click', function () {
      // Unload the third-party document, rather than only hiding it.
      var frame = $('iframe', live);
      if (frame) frame.removeAttribute('src');
      live.hidden = true;
      if(btn){btn.setAttribute('aria-expanded','false');btn.focus();}
    });
    $$('[data-copy-addr]').forEach(function (copyBtn) {
      copyBtn.addEventListener('click', function () {
        var addr = copyBtn.dataset.copyAddr || 'Новые Ватутинки, 6-я Нововатутинская улица, 5';
        function copySelected() {
          var field = copyBtn.nextElementSibling;
          if (!field || !field.matches('[data-address-copy-field]')) {
            field = document.createElement('textarea');
            field.dataset.addressCopyField = '';
            field.readOnly = true;
            field.rows = 2;
            field.setAttribute('aria-label', 'Адрес студии');
            copyBtn.after(field);
          }
          field.value = addr;
          field.focus();
          field.select();
          var copied = false;
          try { copied = document.execCommand('copy'); } catch (e) {}
          if (copied) {
            field.remove();
            copyBtn.focus();
            say('Адрес скопирован');
          } else {
            say('Скопируйте выделенный адрес');
          }
        }
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(addr).then(function () { say('Адрес скопирован'); }).catch(copySelected);
        } else {
          copySelected();
        }
      });
    });
  });

  /* ---------- Посоветовать подруге ---------- */
  safe('share', function () {
    var b = $('#shareBtn'); if (!b) return;
    b.addEventListener('click', function () {
      var url = /^https?:/.test(location.href) ? location.href.split('#')[0] : CFG.book;
      var text = 'Хожу на маникюр на 6-й Нововатутинской, 5. Советую, вот цены и запись:';
      goal('share');
      if (navigator.share) { navigator.share({ title: 'Венера, ногтевая студия', text: text, url: url }).catch(function () {}); return; }
      window.open('https://t.me/share/url?url=' + encodeURIComponent(url) + '&text=' + encodeURIComponent(text), '_blank', 'noopener');
    });
  });

  /* ---------- Сертификат ---------- */
  safe('gift', function () {
    var root = $('#gift'); if (!root) return;
    var cv = $('#giftCanvas'), ctx = cv && cv.getContext('2d'); if (!ctx) return;
    var byName = function (n) { return [n, null]; };
    function giftServices(g) {
      return SVC.filter(function(service){return service.name === g[0];});
    }
    function giftPrice(g) {
      if (g[2] || who === 'him') return g[1];
      var tariffs = giftServices(g).filter(function(service){
        return !giftMaster.value || service.master === giftMaster.value;
      }).map(function(service){return service.price;});
      return tariffs.length && tariffs.every(function(price){return price===tariffs[0];}) ? tariffs[0] : null;
    }
    function giftIsEstimate(g) {
      return !g[2] && (who === 'him' || giftServices(g).some(function(service) {
        return (!giftMaster.value || service.master === giftMaster.value) && !!service.priceStatus;
      }));
    }
    var masterLabel=document.createElement('label');
    masterLabel.className='field-label';
    masterLabel.textContent='Предпочтительный мастер';
    var giftMaster=document.createElement('select');
    masterLabel.append(giftMaster);
    $('#giftOpts').after(masterLabel);
    giftMaster.addEventListener('change',function(){opts();draw();rememberGiftPreview();});
    var G = { her: [byName('Маникюр с гель-лаком'), byName('Педикюр с гель-лаком'), byName('Смарт-педикюр'), ['Сумма 3 000 ₽', 3000, 1], ['Сумма 5 000 ₽', 5000, 1]],
      him: [['Мужской маникюр', null], ['Мужской педикюр', null], ['Сумма 3 000 ₽', 3000, 1], ['Сумма 5 000 ₽', 5000, 1]] };
    var who = (location.hash === '#him' || location.search.indexOf('for=him') !== -1) ? 'him' : 'her', idx = 0;
    var theme = who === 'him' ? 'graphite' : 'burgundy';
    var THEMES = {
      light: { bg: '#F6F1EC', panel: '#EFE6DF', accent: '#8F163B', bar: '#8F163B', ink: '#23141D', muted: '#5F4E56', line: 'rgba(143,22,59,.24)', subline: 'rgba(35,20,29,.12)', mono1: '#8F163B', mono2: '#23141D' },
      burgundy: { bg: '#23141D', panel: '#2F1C27', accent: '#E8B68A', bar: '#8F163B', ink: '#FAF5F3', muted: '#D4C2CB', line: 'rgba(232,182,138,.36)', subline: 'rgba(250,245,243,.14)', mono1: '#E8B68A', mono2: '#FAF5F3' },
      graphite: { bg: '#171A1E', panel: '#20242A', accent: '#D6B484', bar: '#7A5429', ink: '#F5F2EC', muted: '#C2BDB4', line: 'rgba(214,180,132,.36)', subline: 'rgba(245,242,236,.14)', mono1: '#D6B484', mono2: '#F5F2EC' }
    };
    var giftFields=['gTo','gFrom','gWish'];
    var savedGift=history.state?.veneraGiftPreview;
    if(savedGift){
      if(savedGift.who==='her'||savedGift.who==='him')who=savedGift.who;
      if(Number.isInteger(savedGift.idx)&&G[who][savedGift.idx])idx=savedGift.idx;
      if(Object.prototype.hasOwnProperty.call(THEMES,savedGift.theme))theme=savedGift.theme;
      giftFields.forEach(function(id){
        var field=$('#'+id), value=savedGift.fields?.[id];
        if(typeof value==='string')field.value=value.slice(0,field.maxLength);
      });
    }
    function rememberGiftPreview(){
      try {
        var fields={};
        giftFields.forEach(function(id){fields[id]=$('#'+id).value;});
        history.replaceState(Object.assign({},history.state,{veneraGiftPreview:{
          who:who,idx:idx,theme:theme,master:giftMaster.value,fields:fields
        }}),'');
      } catch (e) {}
    }
    function syncThemeButtons() {
      $$('[data-gift-theme]', root).forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.giftTheme === theme)); });
    }
    function syncTabState() {
      root.setAttribute('data-who', who);
      $$('[data-gift]', root).forEach(function (x) {
        var selected=x.dataset.gift === who;
        x.setAttribute('aria-selected', String(selected));
        x.tabIndex=selected ? 0 : -1;
      });
      syncThemeButtons();
    }
    syncTabState();
    function item() {
      var selected = G[who][idx];
      return [selected[0], giftPrice(selected), selected[2], giftIsEstimate(selected)];
    }
    function refreshGiftMasters() {
      var selected = G[who][idx];
      var previous = giftMaster.value;
      var ids = new Set(giftServices(selected).map(function(service){return service.master;}));
      giftMaster.replaceChildren(new Option('Любой доступный мастер',''));
      masters.filter(function(master){
        return master.availability === 'listed' && (selected[2] || ids.has(master.id));
      }).forEach(function(master){giftMaster.append(new Option(master.label,master.id));});
      if (Array.from(giftMaster.options).some(function(o){return o.value === previous;})) giftMaster.value=previous;
    }
    function opts(restoreFocus) {
      refreshGiftMasters();
      var box = $('#giftOpts'); box.replaceChildren();
      G[who].forEach(function (g, i) {
        var b = document.createElement('button'); b.type = 'button'; b.className = 'opt'; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', String(i === idx));
        b.tabIndex = i === idx ? 0 : -1;
        var t = document.createElement('b'); t.textContent = g[0];
        var s = document.createElement('small');
        var tariff = giftPrice(g);
        s.textContent = g[2] ? 'на любые услуги' : (tariff == null ? 'стоимость уточнит мастер' : giftIsEstimate(g) ? '≈ '+fmt(tariff)+' · уточнит мастер' : fmt(tariff));
        b.append(t, s); b.addEventListener('click', function () { var focused = document.activeElement === b; idx = i; opts(focused); draw(); rememberGiftPreview(); }); box.appendChild(b);
      });
      if (restoreFocus) box.children[idx].focus();
    }
    $('#giftOpts').addEventListener('keydown', function (event) {
      if (!event.target.matches('[role="radio"]')) return;
      var count = G[who].length;
      if (event.key === 'ArrowRight' || event.key === 'ArrowDown') idx = (idx + 1) % count;
      else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') idx = (idx + count - 1) % count;
      else if (event.key === 'Home') idx = 0;
      else if (event.key === 'End') idx = count - 1;
      else return;
      event.preventDefault();
      opts(true);
      draw();
      rememberGiftPreview();
    });
    function wrap(t, x, y, max, lh) { var w = t.split(' '), line = '', n = 0; w.forEach(function (word) { var test = line ? line + ' ' + word : word; if (ctx.measureText(test).width > max && line) { ctx.fillText(line, x, y + n * lh, max); n++; line = word; } else line = test; }); if (line) { ctx.fillText(line, x, y + n * lh, max); n++; } return n; }
    function draw() {
      var W = 1200, H = 760, him = who === 'him', it = item();
      var T = THEMES[theme] || THEMES.burgundy;
      var bg = T.bg, panel = T.panel, accent = T.accent, bar = T.bar, ink = T.ink, muted = T.muted, line = T.line, subline = T.subline;

      ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = panel; ctx.fillRect(W - 296, 0, 296, H);

      ctx.strokeStyle = line; ctx.lineWidth = 2; ctx.strokeRect(32, 32, W - 64, H - 64);
      ctx.strokeStyle = subline; ctx.lineWidth = 1; ctx.strokeRect(42, 42, W - 84, H - 84);

      ctx.fillStyle = bar; ctx.fillRect(80, 76, 56, 3);
      ctx.fillStyle = subline; ctx.fillRect(W - 296, 42, 1, H - 84);

      /* Правый плакет — авторская линейная V-монограмма */
      ctx.strokeStyle = line; ctx.lineWidth = 1.5;
      ctx.strokeRect(W - 248, 80, 200, H - 160);
      ctx.save();
      ctx.translate(W - 204, 162);
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.strokeStyle = T.mono1; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(16, 18); ctx.lineTo(56, 90); ctx.lineTo(96, 18); ctx.stroke();
      ctx.strokeStyle = T.mono2; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(28, 18); ctx.lineTo(56, 70); ctx.lineTo(84, 18);
      ctx.moveTo(28, 102); ctx.lineTo(84, 102); ctx.stroke();
      ctx.restore();
      ctx.textAlign = 'center';
      ctx.fillStyle = ink; ctx.font = '600 20px Golos, Arial'; ctx.fillText('ВЕНЕРА', W - 148, 340);
      ctx.fillStyle = muted; ctx.font = '18px Golos, Arial'; ctx.fillText('НОВЫЕ ВАТУТИНКИ', W - 148, 372);
      ctx.fillStyle = bar; ctx.fillRect(W - 180, 404, 64, 2);
      ctx.fillStyle = muted; ctx.font = '19px Golos, Arial';
      ctx.fillText(him ? 'ДЛЯ НЕГО' : 'ПЕРСОНАЛЬНО', W - 148, H - 118);

      /* Основная типографика открытки */
      ctx.textAlign = 'left';
      ctx.fillStyle = accent; ctx.font = '600 22px Golos, Arial';
      ctx.fillText(him ? 'ОБРАЗЕЦ · СЕРТИФИКАТ ДЛЯ НЕГО' : 'ОБРАЗЕЦ · ПОДАРОЧНЫЙ СЕРТИФИКАТ', 80, 118);
      ctx.fillStyle = ink; ctx.font = '60px Tenor, Georgia'; ctx.fillText('Венера', 80, 190);
      ctx.fillStyle = muted; ctx.font = '24px Golos, Arial'; ctx.fillText('ногтевая студия', 80, 228);

      ctx.fillStyle = ink; ctx.font = '50px Tenor, Georgia';
      var n = wrap(it[0], 80, 326, 720, 58), y = 326 + n * 58;
      ctx.font = '600 28px Golos, Arial'; ctx.fillStyle = accent;
      var priceLabel = it[2] ? 'на любые услуги студии' : (it[1] == null ? 'стоимость уточнит мастер' : (it[3] ? '≈ ' + fmt(it[1]) + ' · уточнит мастер' : fmt(it[1])));
      ctx.fillText(priceLabel, 80, y + 6);
      y += 58;

      var to = $('#gTo').value.trim(), from = $('#gFrom').value.trim(), wish = $('#gWish').value.trim();
      ctx.font = '27px Golos, Arial'; ctx.fillStyle = ink;
      if (to) { ctx.fillText('Для: ' + to, 80, y, 720); y += 40; }
      if (from) { ctx.fillText(/^от\s/i.test(from) ? from.charAt(0).toUpperCase() + from.slice(1) : 'От: ' + from, 80, y, 720); y += 40; }
      if (wish) { ctx.font = '27px Tenor, Georgia'; ctx.fillStyle = muted; var limit = 618 - y; if (limit > 8) { ctx.save(); ctx.beginPath(); ctx.rect(80, y-20, 720, limit+12); ctx.clip(); wrap('«' + wish + '»', 80, y + 8, 720, 36); ctx.restore(); } }

      ctx.fillStyle = subline; ctx.fillRect(80, H - 134, W - 404, 1);
      ctx.font = '24px Golos, Arial'; ctx.fillStyle = muted;
      ctx.fillText('№ ________   ·   Действует после подтверждения мастером', 80, H - 88);
      ctx.fillText('Москва, ' + CFG.addr, 80, H - 52);
      var themeButton = $('[data-gift-theme="' + theme + '"]', root);
      var previewLabel = ['Образец подарочной открытки «Венера»', it[0], priceLabel,
        themeButton ? 'Оформление: ' + themeButton.textContent.trim() : '',
        to ? 'Для: ' + to : '', from ? 'От: ' + from.replace(/^от\s+/i, '') : '',
        wish ? 'Пожелание: ' + wish : '', 'Действует после подтверждения мастером'
      ].filter(Boolean).map(function (part) { return /[.!?…]$/.test(part) ? part : part + '.'; }).join(' ');
      cv.setAttribute('aria-label', previewLabel);
      var t = 'Здравствуйте! Хочу подарочный сертификат: ' + it[0].replace(/ /g, ' ') +
        (giftMaster.value ? '. Предпочтительный мастер: '+masterById(giftMaster.value).label+'. Подтвердите возможность' : '') +
        '. Как оформить и оплатить?';
      $('#gOrder').href = tgUrl(t);
    }
    $$('[data-gift]', root).forEach(function (b) { b.addEventListener('click', function () { who = b.dataset.gift; theme = who === 'him' ? 'graphite' : 'burgundy'; syncTabState(); idx = 0; opts(); draw(); rememberGiftPreview(); }); });
    $$('[data-gift-theme]', root).forEach(function (b) { b.addEventListener('click', function () { theme = b.dataset.giftTheme; syncThemeButtons(); draw(); rememberGiftPreview(); }); });
    giftFields.forEach(function (id) { $('#' + id).addEventListener('input', function(){draw();rememberGiftPreview();}); });
    $('#gDownload').addEventListener('click', function () {
      var status = $('#giftPngStatus');
      try {
        draw();
        var png = cv.toDataURL('image/png'), dialog = $('#giftPng');
        var a = $('#giftPngSave');
        if (status) status.textContent = '';
        if (dialog && a && typeof dialog.showModal === 'function') {
          var image = $('#giftPngImage');
          image.alt = cv.getAttribute('aria-label');
          image.src = png; a.href = png; dialog.showModal();
        } else {
          a = document.createElement('a'); a.href = png; a.download = 'sertifikat-venera.png';
          document.body.appendChild(a); a.click(); a.remove();
        }
      } catch (e) { if (status) status.textContent = 'Не удалось сохранить открытку. Попробуйте ещё раз.'; }
    });
    if ($('#giftPngClose')) $('#giftPngClose').addEventListener('click', function(){ $('#giftPng').close(); });
    var giftPngDialog = $('#giftPng');
    if (giftPngDialog) loopModalTab(giftPngDialog);
    if (giftPngDialog) giftPngDialog.addEventListener('close', function () {
      var opener = $('#gDownload');
      if (opener && !opener.disabled) opener.focus({preventScroll: true});
    });
    $('#gOrder').addEventListener('click', function () { goal('gift_order'); });
    opts();
    if(savedGift?.master && Array.from(giftMaster.options).some(function(o){return o.value===savedGift.master;})){
      giftMaster.value=savedGift.master;opts();
    }
    var ready = document.fonts && document.fonts.load ? Promise.all([document.fonts.load('58px Tenor'), document.fonts.load('30px Golos'), document.fonts.load('600 24px Golos')]) : Promise.resolve();
    draw();
    document.documentElement.setAttribute('data-venera-gift-ready', '');
    ready.then(draw, draw);
  });


  /* ---------- Портфолио: реальные фотографии, фильтры, клавиатура, свайпы ---------- */
  /* ---------- Главная: подбор оттенка на реальных фотографиях ---------- */
  /* ---------- Яндекс Метрика с согласием ---------- */
  safe('metrika', function () {
    // Never auto-activate in DEMO; approval and ID have to be explicitly configured for production.
    if (!CFG.analytics || CFG.analytics.environment !== 'production' || CFG.analytics.enabled !== true ||
        location.protocol !== 'https:' || typeof CFG.metrika !== 'string' || !/^\d{4,15}$/.test(CFG.metrika)) return;
    var key = 'venera_consent', v = null; try { v = localStorage.getItem(key); } catch (e) {}
    function load() { if (metrikaReady) return; metrikaReady = true; (function (m, e, t, r, i, k, a) { m[i] = m[i] || function () { (m[i].a = m[i].a || []).push(arguments); }; m[i].l = 1 * new Date(); k = e.createElement(t); a = e.getElementsByTagName(t)[0]; k.async = 1; k.src = r; a.parentNode.insertBefore(k, a); })(window, document, 'script', 'https://mc.yandex.ru/metrika/tag.js', 'ym'); window.ym(CFG.metrika, 'init', { defer: true, clickmap: false, trackLinks: false, accurateTrackBounce: false, webvisor: false, trackHash: false, disableYtm: true }); }
    if (v === 'yes') { load(); return; } if (v === 'no') return;
    var c = $('#consent'); if (!c) return;
    c.innerHTML = '<p>Сайт может использовать cookie Яндекс Метрики, чтобы понимать, какие разделы полезны. <a href="politika.html">Подробнее</a></p><div class="actions"><button class="btn btn-sm" type="button" data-c="yes">Хорошо</button><button class="btn btn-sm btn-line" type="button" data-c="no">Без статистики</button></div>';
    c.hidden = false;
    $$('[data-c]', c).forEach(function (b) { b.addEventListener('click', function () { try { localStorage.setItem(key, b.dataset.c); } catch (e) {} c.hidden = true; if (b.dataset.c === 'yes') load(); }); });
  });
})();
