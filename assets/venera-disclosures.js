(function () {
  'use strict';
  function adaptLongArticleContents() {
    var nav=document.querySelector('main .vj-toc');
    var list=nav?.querySelector(':scope > ul');
    var label=nav?.querySelector(':scope > .vj-kicker');
    if(!list||!label||list.children.length<5)return;
    var media=matchMedia('(max-width:600px)'),fold=null;
    function adapt(){
      if(media.matches){
        if(fold)return;
        var active=nav.contains(document.activeElement)?document.activeElement:null;
        fold=document.createElement('details');
        fold.className='vj-toc-fold';
        var summary=document.createElement('summary');summary.textContent='В этой статье · '+list.children.length+' разделов';
        fold.append(summary,list);nav.append(fold);label.hidden=true;
        if(active){fold.open=true;active.focus({preventScroll:true});}
      } else if(fold){
        var active=fold.contains(document.activeElement)?document.activeElement:null;
        var retained=active&&(list.contains(active)?active:list.querySelector('a'));
        fold.before(list);fold.remove();fold=null;label.hidden=false;
        retained?.focus({preventScroll:true});
      }
    }
    adapt();
    media.addEventListener?.('change',adapt);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',adaptLongArticleContents,{once:true});
  else adaptLongArticleContents();
  function targetFor(hash) {
    if (!hash || hash === '#') return null;
    try { return document.getElementById(decodeURIComponent(hash.slice(1))); }
    catch (_) { return null; }
  }
  function reveal(target) {
    if (!target) return false;
    var changed = false;
    for (var node = target; node && node !== document.body; node = node.parentElement) {
      if (node.tagName === 'DETAILS' && !node.open) {
        node.open = true;
        changed = true;
      }
    }
    return changed;
  }
  function arrive() {
    var target = targetFor(location.hash);
    if (reveal(target)) requestAnimationFrame(function () { target.scrollIntoView({block:'start'}); });
  }
  document.addEventListener('click', function (e) {
    var link = e.target.closest && e.target.closest('a[href]');
    if (!link || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || link.target || link.hasAttribute('download')) return;
    var url = new URL(link.href, location.href);
    if (url.origin !== location.origin || url.pathname !== location.pathname || url.search !== location.search) return;
    reveal(targetFor(url.hash));
  }, true);
  window.addEventListener('hashchange', arrive);
  window.addEventListener('pageshow', arrive);
  document.addEventListener('DOMContentLoaded', arrive, {once:true});
  arrive();
}());