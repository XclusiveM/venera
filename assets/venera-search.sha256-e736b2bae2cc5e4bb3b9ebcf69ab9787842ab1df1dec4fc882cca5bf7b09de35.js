/* VENERA local search. No storage, telemetry payloads or remote requests. */
(function (root) {
  'use strict';
  function norm(s) {
    return String(s || '').toLowerCase().replace(/ё/g, 'е').replace(/[^a-zа-я0-9]+/g, ' ').trim();
  }
  var stop = new Set(('а в во на под по у и с со из для к о от про до без не ли как где кто ' +
    'я вы мне есть можно это какой какие чтобы хотела хочу мне надо нужен нужны нужна ' +
    'сколько стоит стоимость цена цены работает делают делаете найти найтись').split(' '));
  var lex = new Map([
    ['цены','прайс'], ['цену','прайс'], ['цена','прайс'], ['стоимость','прайс'], ['стоит','прайс'],
    ['маник','маникюр'], ['педик','педикюр'], ['шеллак','гель лак'], ['шелак','гель лак'],
    ['мужчинам','мужской'], ['мужчина','мужской'], ['мужчин','мужской'], ['мужикам','мужской'],
    ['smart','смарт'], ['што','что'], ['лайнера','лайнер'], ['лайнере','лайнер'],
    ['находитесь','адрес'], ['находится','адрес'], ['расположение','адрес'], ['местоположение','адрес'],
    ['записаться','запись'], ['записатся','запись'], ['запишите','запись'], ['записать','запись'], ['bumpix','расписание'],
    ['подарить','подарок'], ['сертефикат','сертификат'], ['сертфикат','сертификат'],
    ['цвета','цвет'], ['оттенки','оттенок'], ['оттенков','оттенок'], ['фотки','фото'], ['фотографии','фото'],
    ['ногтем','ноготь'], ['ногтя','ноготь'], ['ногтей','ноготь'], ['ногти','ноготь'], ['ногтям','ноготь'],
    ['ногтями','ноготь'], ['наращевание','наращивание'], ['маникер','маникюр']
  ]);
  var phraseRules = [
    [/\bcolor lab\b|колор лаб|колор лэб/g,' цвет палитра '],
    [/\bdesign studio\b|дизайн студио/g,' дизайн примерка '],
    [/кошачь(?:ий|его|им|ем) глаз(?:а|ом)?/g,' кошачий глаз '],
    [/как добраться|где адрес|где вы|где студия/g,' адрес '],
    [/прайс лист/g,' прайс '],
    [/ногти на руках/g,' маникюр '],
    [/ногти на ногах/g,' педикюр '],
    [/мужские руки/g,' мужской маникюр '],
    [/мужские стопы|мужские ноги/g,' мужской педикюр ']
  ];
  function terms(s, query) {
    var text = norm(s);
    phraseRules.forEach(function (pair) { text=text.replace(pair[0],pair[1]); });
    var words=text.split(/ +/);
    return words.filter(function(x){
      // A single typed letter initiates search; one-letter words inside natural queries stay stopwords.
      return x.length===1 ? query&&words.length===1 : x.length>=2&&!stop.has(x);
    }).flatMap(function(x){return (lex.get(x)||x).split(' ');});
  }
  function stem(x) {
    if (!/^[а-я]{5,}$/.test(x)) return x;
    return x.replace(/(иями|ями|ыми|ими|ости|остью|ением|ений|ений|ого|ему|ому|ыми|ими|ая|яя|ое|ее|ий|ый|ой|ам|ям|ах|ях|ов|ев|ей|ом|ем|ю|я|а|ы|и|е|у|о|ь)$/, '');
  }
  function maxEdits(w) { return w.length>=9 ? 2 : w.length>=4 ? 1 : 0; }
  function distance(a,b,cap) {
    if (Math.abs(a.length-b.length)>cap) return cap+1;
    var pp = [], p=Array.from({length:b.length+1},function(_,i){return i;});
    for (var i=1;i<=a.length;i++) {
      var row=[i], min=i;
      for(var j=1;j<=b.length;j++) {
        var d=Math.min(row[j-1]+1,p[j]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));
        if (i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1]) d=Math.min(d,pp[j-2]+1);
        row[j]=d; min=Math.min(min,d);
      }
      if(min>cap) return cap+1;
      pp=p;p=row;
    }
    return p[b.length];
  }
  function option(tokens,w,known,cache) {
    var x=stem(w),v=0;
    for (var t of tokens) {
      if(t===w) return 1;
      var y=stem(t);
      if (x.length>=3&&x===y) v=Math.max(v,.87);
      else if (t.startsWith(w))v=Math.max(v,w.length===1?.54:w.length===2?.71:.82);
      else if(w.length>=3&&t.includes(w))v=Math.max(v,.56);
      else if (!known && maxEdits(w) && t.length>=4 && (w[0]===t[0] || w[1]===t[1])) {
        var key=w+'|'+t;
        if(!cache.has(key)) cache.set(key,distance(w,t,maxEdits(w)));
        var d=cache.get(key);
        if(d<=maxEdits(w)) v=Math.max(v,d===1?.59:.42);
      }
    }
    return v;
  }
  function isSafeHref(url) {
    return /^[a-z0-9.-]+\.html(?:\?(?:ideaPhoto|palettePhoto)=[\w-]+)?(?:#[\w-]+)?$/.test(url);
  }
  function makeSearch(data) {
    var rows = data.filter(function(e){return e[0]!=='system'&&isSafeHref(e[3]);}).map(function(e){
      return [e,terms(e[1]),terms(e[2]),terms(e[4]),norm(e[1])];
    });
    var vocab=new Set(rows.flatMap(function(e){return e[1].concat(e[2],e[3]);}));
    var stems=new Set(Array.from(vocab,stem));
    var tradeRank={service:6,tool:5,contact:5,gift:5,master:5,price:3,shade:3,faq:2,article:1,idea:1,work:0,page:0};
    return function find(input) {
      if (String(input || '').length>100 || /[<>]/.test(String(input || ''))) return [];
      var original=norm(input), tokens=terms(input,true);
      if (!tokens.length && /прайс|цен[аыу]|стоимост|сколько сто/.test(original)) tokens=['прайс'];
      if (!tokens.length || tokens.length>12) return [];
      tokens = tokens.flatMap(function(w){
        if(w.length<8 || vocab.has(w) || stems.has(stem(w))) return [w];
        for(var i=3;i<=w.length-3;i++) {
          var a=w.slice(0,i), b=w.slice(i);
          if((vocab.has(a)||stems.has(stem(a)))&&(vocab.has(b)||stems.has(stem(b)))) return [a,b];
        }
        return [w];
      });
      tokens = [...new Set(tokens)];
      var cost=/цен[ауые]|ценник|стоимост|прайс|сколько сто/.test(original);
      var wantBook=/запис|расписан|свободн|bumpix/.test(original);
      var wantPhoto=/\bphoto\b|фото|галере|портфоли/.test(original);
      var edits=new Map(), rank=[];
      rows.forEach(function(rec, order) {
        var e=rec[0], score=0, matched=0;
        // Generic navigation terms aid ranking, but don't silently drop an unrelated input word.
        tokens.forEach(function(w){
          var known=vocab.has(w)||stems.has(stem(w));
          var t=option(rec[1],w,known,edits)*22;
          var a=option(rec[3],w,known,edits)*12;
          var b=option(rec[2],w,known,edits)*7;
          var best=Math.max(t,a,b);
          if(best>0) {matched++;score+=best;}
        });
        if(matched!==tokens.length) return;
        var phrase=tokens.join(' ');
        if(tokens.length>1&&rec[1].join(' ').includes(phrase)) score+=16;
        if(rec[4]===original)score+=26;
        if(tokens.length===1&&rec[1][0]?.startsWith(tokens[0]))score+=12;
        score+=tradeRank[e[0]]||0;
        if(cost&&e[0]==='price')score+=19;
        if(wantBook&&['tool','master'].includes(e[0]))score+=15;
        if(wantPhoto&&['idea','work'].includes(e[0]))score+=12;
        rank.push([score,order,e]);
      });
      rank.sort(function(a,b){return b[0]-a[0]||a[1]-b[1];});
      return rank.map(function(p){return p[2];});
    };
  }
  if (typeof module!=='undefined' && module.exports) module.exports={makeSearch:makeSearch, isSafeHref:isSafeHref};
  if (!root || !root.document) return;
  var doc=root.document;
  if(root.HTMLDialogElement&&typeof root.HTMLDialogElement.prototype.showModal==='function')doc.documentElement.classList.add('venera-search-ready');
  var scriptUrl=doc.currentScript&&doc.currentScript.src;
  function setId(node,id) {if(!node.id)node.id=id;}
  function assignAnchors() {
    doc.querySelectorAll('.faq details').forEach(function(n,i){setId(n,'venera-faq-'+(i+1));});
    doc.querySelectorAll('table[id^="prices-"][id*="-category-"]').forEach(function(t){
      t.querySelectorAll('tr').forEach(function(r,i){
        if(r.querySelectorAll('td').length===2)setId(r,'venera-price-'+(r.dataset.serviceId||t.id+'-row-'+(i+1)));
      });
    });
    doc.querySelectorAll('#color-ideas .vj-idea-card').forEach(function(n,i){setId(n,'venera-lab-idea-'+(i+1));});
    doc.querySelectorAll('.folio-card[data-work-index]').forEach(function(n){setId(n,'venera-work-'+n.dataset.workIndex);});
    doc.querySelectorAll('.booking-v3-card [data-master-live-status]').forEach(function(n){
      setId(n.closest('.booking-v3-card'),'venera-master-'+n.dataset.masterLiveStatus);
    });
  }
  function gotoAnchor(anchor) {
    var id=null;
    try{id=decodeURIComponent(anchor.slice(1));}catch(e){return;}
    if(!/^venera-(?:faq|price|work|master|lab-idea)-/.test(id))return;
    var node=doc.getElementById(id);
    if(!node)return;
    if(id.startsWith('venera-work-')&&node.hidden)doc.querySelector('[data-work-filter="all"]')?.click();
    for(var el=node; el; el=el.parentElement){if(el.tagName==='DETAILS')el.open=true;}
    requestAnimationFrame(function(){
      node.scrollIntoView({block:'start',behavior:'instant'});
      if(!node.hasAttribute('tabindex')&&node.tagName!=='A')node.setAttribute('tabindex','-1');
      (node.tagName==='DETAILS' ? node.querySelector('summary')||node : node).focus({preventScroll:true});
    });
  }
  assignAnchors();
  gotoAnchor(location.hash);
  root.addEventListener('hashchange',function(){gotoAnchor(location.hash);});
  var labels={service:'Услуга',price:'Цена',master:'Мастер',article:'Журнал',faq:'Ответ',work:'Работа',idea:'Идея',gift:'Сертификат',contact:'Контакты',tool:'Инструмент',shade:'Color Lab',page:'Страница'};
  var suggested=[
    ['Цены','ceny.html'],['Онлайн-запись','booking.html'],['Адрес и маршрут','kontakty.html'],['Идеи маникюра','idei-manikyura.html#catalog']
  ];
  function make(tag,classname,label) {
    var node=doc.createElement(tag); if(classname)node.className=classname;
    if(label)node.textContent=label;return node;
  }
  function highlighted(node,value,query) {
    // Match original letter runs with offsets intact, including Ё/Е. Never interpret text as HTML.
    var q=norm(query).split(' ').filter(function(x){return x&&(x.length>1?!stop.has(x):norm(query).length===1);});
    if(!q.length){node.textContent=value;return node;}
    var at=0;
    for(var m of value.matchAll(/[a-zа-яё0-9]+/giu)){
      var word=m[0], lower=word.toLowerCase().replace(/ё/g,'е'), hit=null;
      for(var part of q){
        var a=lower.indexOf(part);
        if(a<0||(part.length<3&&a!==0))continue;
        if(!hit||a<hit[0]||(a===hit[0]&&part.length>hit[1]))hit=[a,part.length];
      }
      if(!hit)continue;
      var start=m.index+hit[0], end=start+hit[1];
      node.append(doc.createTextNode(value.slice(at,start)),make('mark','venera-search-match',value.slice(start,end)));
      at=end;
    }
    node.append(doc.createTextNode(value.slice(at)));
    return node;
  }
  function emit(name,category) {
    doc.dispatchEvent(new CustomEvent(name,{detail:category?Object.freeze({category:category}):null}));
  }
  var navigating=false;
  var dialog, engine, input, status, list, starters, opener, pending, more, queryGeneration=0, visible=12;
  function readIndex() {
    if(Array.isArray(root.VeneraSearchIndex))return Promise.resolve(root.VeneraSearchIndex);
    if(pending)return pending;
    if(!scriptUrl)return Promise.reject(new Error('Missing local script URL'));
    pending=new Promise(function(ok,fail){
      var script=make('script');
      script.src = new URL('venera-search-index.sha256-0991eac87e958c59c7746482660fd9ca657867354852753aa48f85148571abef.js',scriptUrl).href;
      script.onload=function(){return Array.isArray(root.VeneraSearchIndex)?ok(root.VeneraSearchIndex):fail(new Error('Missing local index'));};
      script.onerror=function(){script.remove();fail(new Error('Local index unavailable'));};
      doc.head.append(script);
    }).catch(function(e){pending=null;throw e;});
    return pending;
  }
  function announce(s){if(status.textContent!==s)status.textContent=s;}
  function show(query) {
    var i=++queryGeneration;
    list.replaceChildren();more.hidden=true;
    starters.hidden=norm(query).length>=1;
    if(!starters.hidden){announce('');return;}
    if(engine){results(query);return;}
    announce('Ищем по сайту…');
    readIndex().then(function(data){
      if(!engine)engine=makeSearch(data);
      if(i===queryGeneration&&dialog.open)results(query);
    },function(){
      if(i!==queryGeneration||!dialog.open)return;
      announce('Поиск пока недоступен. Ниже есть ссылки на цены, запись и другие разделы.');
      starters.hidden=false;
    });
  }
  function enabledModule(e) {
    var dest=e[3];
    var cfg=root.VeneraModules||{};
    if(cfg.ideas===false&&(e[0]==='idea'|| /#ideasCompare|#collections/.test(dest)))return false;
    if(cfg['color-lab']===false&&/palettePhoto|#color-photos|#color-comparison|#venera-lab-idea-/.test(dest))return false;
    if(cfg['design-studio']!==true&&/idei-manikyura\.html(?:\?[^#]*)?#(?:tryon|myLookCard)$/.test(dest))return false;
    return true;
  }
  function results(query) {
    var matches=engine(query).filter(enabledModule);
    list.replaceChildren();more.hidden=matches.length<=visible;
    announce(matches.length?'Найдено: '+matches.length:'Ничего не найдено. Попробуйте изменить запрос.');
    matches.slice(0,visible).forEach(function(e){
      var li=make('li'), a=make('a','venera-search-link');
      a.href=e[3];a.dataset.category=e[0];
      a.append(make('span','venera-search-type',labels[e[0]]||'Страница'),highlighted(make('strong','venera-search-name'),e[1],query));
      if(e[2])a.append(highlighted(make('span','venera-search-description'),e[2],query));
      li.append(a); list.append(li);
    });
  }
  function build() {
    dialog=make('dialog','venera-search-dialog');dialog.id='venera-site-search';
    dialog.setAttribute('aria-labelledby','venera-search-heading');
    var panel=make('div','venera-search-panel');
    var heading=make('h2','venera-search-heading','Поиск по сайту');heading.id='venera-search-heading';
    var close=make('button','venera-search-close','×');close.type='button';close.setAttribute('aria-label','Закрыть поиск');
    close.addEventListener('click',function(){dialog.close();});
    input=make('input','venera-search-input');input.id='venera-search-q';input.type='search';input.autocomplete='off';
    input.setAttribute('autocapitalize','off');input.spellcheck=false;input.maxLength=100;
    input.placeholder='Например, смарт-педикюр';input.setAttribute('aria-label','Что найти на сайте?');
    input.addEventListener('input',function(){visible=12;show(input.value);});
    status=make('p','venera-search-status');status.setAttribute('role','status');
    starters=make('div','venera-search-start');
    starters.append(make('p','','Быстрые переходы'));
    var links=make('div','venera-search-shortcuts');
    suggested.forEach(function(item){var a=make('a','',item[0]);a.href=item[1];links.append(a);});starters.append(links);
    list=make('ul','venera-search-results');list.setAttribute('aria-label','Результаты поиска');
    more=make('button','venera-search-more','Показать ещё');more.type='button';more.hidden=true;
    more.addEventListener('click',function(){var old=visible;visible+=12;results(input.value);list.children[old]?.querySelector('a')?.focus();});
    dialog.addEventListener('click',function(e) {
      if(e.target===dialog){dialog.close();return;}
      var a=e.target.closest('a');
      if(!a||e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return;
      if(a.dataset.category)emit('venera:search-result',a.dataset.category);
      navigating=true;
      dialog.close();
      var to=new URL(a.href), here=new URL(location.href);
      var samePath=to.pathname.replace(/index\.html$/,'')===here.pathname.replace(/index\.html$/,'');
      if(to.origin===here.origin&&samePath&&to.search===here.search&&to.hash){
        e.preventDefault();
        if(to.hash!==here.hash)location.hash=to.hash;
        else gotoAnchor(to.hash);
      }
    });
    dialog.addEventListener('close',function(){
      ++queryGeneration;
      if(!navigating&&opener&&opener.isConnected)opener.focus({preventScroll:true});
      navigating=false;
    });
    dialog.addEventListener('keydown',function(e){
      if(e.key==='Tab'&&!e.altKey&&!e.ctrlKey&&!e.metaKey){
        // Safari's system tab preferences can skip result links or move into browser chrome.
        var controls=Array.from(dialog.querySelectorAll('button:not([disabled]), input:not([disabled]), a[href]')).filter(function(n){
          return n.tabIndex>=0&&n.getClientRects().length>0&&root.getComputedStyle(n).visibility==='visible';
        });
        if(controls.length){
          var index=controls.indexOf(doc.activeElement);
          var next=index<0?(e.shiftKey?controls.length-1:0):(index+(e.shiftKey?-1:1)+controls.length)%controls.length;
          e.preventDefault(); controls[next].focus();
        }
      } else if(e.key==='Escape'){ e.preventDefault();e.stopPropagation();dialog.close(); }
      else if(e.key==='ArrowDown'&&e.target===input){
        var a=list.querySelector('a')||starters.querySelector('a');if(a){e.preventDefault();a.focus();}
      } else if(e.key==='ArrowUp'&&e.target===list.querySelector('a')){e.preventDefault();input.focus();}
      else if(e.key==='Enter'&&e.target===input){
        var hit=list.querySelector('a');if(hit){e.preventDefault();hit.click();}
      }
    });
    panel.append(heading,close,input,status,starters,list,more);
    dialog.append(panel);doc.body.append(dialog);
  }
  doc.addEventListener('click',function(e){
    var trigger=e.target.closest?.('[data-venera-search]');
    if(!trigger)return;
    if(!dialog)build();
    if(typeof dialog.showModal!=='function')return;
    if(dialog.open)return;
    opener=trigger;dialog.showModal();input.focus();visible=12;show(input.value);
    readIndex().then(function(data){if(!engine)engine=makeSearch(data);}).catch(function(){});
    emit('venera:search-open');
  });
}(typeof window==='undefined' ? null : window));
