(function () {
  'use strict';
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