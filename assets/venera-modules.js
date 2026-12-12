/* Independent local switches. Set an entry to false; no API or storage. */
(function () {
  'use strict';
  // The old generated base is authorized for private development only.
  var host=location.hostname.toLowerCase();
  var privateDemo=host==='localhost'||host==='127.0.0.1'||host==='[::1]'||
    (location.protocol==='file:'&&!host)||/^192[.]168[.]\d{1,3}[.]\d{1,3}$/.test(host);
  var options = Object.freeze({'color-lab': true, ideas: true, 'design-studio': true && privateDemo});
  var anchors = {'color-lab':['color-photos','color-ideas','color-finishes'],ideas:['catalog','collections','trends','atelier-concepts','ideasCompare']};
  window.VeneraModules = options;
  if (options['design-studio'] === true) document.documentElement.setAttribute('data-venera-on-design-studio', '');
  var disabled = Object.keys(options).filter(function(name){return options[name]===false;});
  disabled.forEach(function (name) { document.documentElement.setAttribute('data-venera-off-' + name, ''); });
  if (!disabled.length) {
    document.addEventListener('DOMContentLoaded', function () {
      document.querySelectorAll('a[data-venera-private-href]').forEach(function (link) {
        var href = link.dataset.veneraPrivateHref;
        if (!/^idei-manikyura[.]html(?:\?[^#]+)?#tryon$/.test(href)) return;
        link.href = href;
        if (link.dataset.veneraPrivateLabel) link.textContent = link.dataset.veneraPrivateLabel;
        else link.querySelectorAll('[data-venera-private-label]').forEach(function(label) { label.textContent = label.dataset.veneraPrivateLabel; });
      });
      document.querySelectorAll('a[data-venera-preview-href]').forEach(function (link) {
        var href = link.dataset.veneraPreviewHref;
        if (!/^idei-manikyura[.]html\?[^#]+#tryon$/.test(href)) return;
        link.href = href;
        var label = link.querySelector('[data-venera-preview-label]');
        if (label) label.textContent = 'Примерить →';
        else link.textContent = 'Примерить';
      });
    }, {once:true});
    return;
  }
  function recoverAnchor() {
    var anchor=location.hash.slice(1);
    if (anchor === "myLookCard" && options["design-studio"] === false) {
      var tryon = document.getElementById("tryon");
      var notice = tryon?.querySelector("[data-venera-fallback=design-studio] h2");
      if (notice) {
        try { history.replaceState(history.state, "", "#tryon"); } catch (error) {}
        notice.tabIndex = -1;
        requestAnimationFrame(function () {
          if (location.hash !== "#tryon" && location.hash !== "#myLookCard") return;
          notice.closest("[data-venera-fallback]").scrollIntoView({block:"start",behavior:"instant"});
          notice.focus({preventScroll:true});
        });
      }
      return;
    }
    var module=disabled.find(function(name){return (anchors[name]||[]).includes(anchor);});
    if(!module)return;
    var target=document.getElementById('venera-fallback-'+module);
    if(!target)return;
    try{history.replaceState(null,'','#'+target.id);}catch(error){/* still scroll if history unavailable */}
    target.scrollIntoView({block:'start'});
  }
  function adaptDesignRoutes() {
    if(options['design-studio']!==false)return;
    var photos='raboty.html#gallery-photos';
    var palette=options['color-lab']===false?photos:'index.html#color-photos';
    function calc(name,master) {
      var service=master==='diana'?'diana-gel':'mani-gel';
      return 'index.html?service='+service+(master==='diana'?'&master=diana':'')+'&idea='+encodeURIComponent(name||'')+'#calc';
    }
    document.querySelectorAll('.editorial-actions > [data-vj-use-shade]').forEach(function(a){a.href=photos;a.textContent='Смотреть работы студии';});
    document.querySelectorAll('.ideas-editorial-shot').forEach(function(a){
      var label=a.querySelector(':scope > span > span'); if(label)label.textContent='К палитре →';
      a.href=palette; if(options['color-lab']===false&&label)label.textContent='К работам →';
    });
    document.querySelectorAll('.vj-idea-card').forEach(function(a){
      var title=a.querySelector('strong'), label=a.querySelector('b');
      if(!title||!label)return; a.href=calc(title.textContent.trim()); label.textContent='К расчёту →';
    });
    document.querySelectorAll('.atelier-concepts-primary').forEach(function(a){
      var title=a.closest('article')?.querySelector('h3');
      a.href=calc(title?.textContent.trim()); a.textContent='К расчёту';
    });

  }
  document.addEventListener('DOMContentLoaded',function(){adaptDesignRoutes();recoverAnchor();},{once:true});
  window.addEventListener('hashchange',recoverAnchor);
}());
