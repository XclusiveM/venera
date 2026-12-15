(function(){
  'use strict';
  var el=document.querySelector('.venera-home-chapters-mobile');
  if(!el)return;
  el.addEventListener('click',function(e) {
    var link=e.target.closest('a[href^="#"]');
    if(!link)return;
    var target=document.getElementById(link.hash.slice(1));
    if(!target)return;
    el.open=false;
    if(!target.hasAttribute('tabindex'))target.setAttribute('tabindex','-1');
    target.focus({preventScroll:true});
  });
  el.addEventListener('keydown',function(e){
    if(e.key==='Escape'&&el.open){el.open=false;el.querySelector('summary').focus();}
  });
  // Keep the opened Diana card on this history entry when Portfolio is opened in this tab.
  var works = document.querySelector('#specialists .master-more .master-works-strip[aria-label="Работы Дианы"]');
  if (!works) return;
  var panel = works.closest('details');
  var key = 'veneraDianaPortfolioEntry';
  var entry = location.pathname + location.search + location.hash;
  function syncReturn(restore) {
    var state = history.state;
    var saved = state && state[key];
    if (!saved || saved.entry !== entry) return;
    if (restore) {
      panel.open = true;
      // WebKit can restore only the chapter anchor on a reconstructed page.
      window.addEventListener('pageshow', function settle(e) {
        if (e.persisted || innerWidth !== saved.width || !Number.isFinite(saved.y)) return;
        var firstY = scrollY;
        requestAnimationFrame(function () {
          if (scrollY === firstY && Math.abs(scrollY - saved.y) > 2) {
            window.scrollTo({top:saved.y,behavior:'instant'});
          }
        });
      }, {once:true});
      return;
    }
    try {
      var next = Object.assign({}, state);
      delete next[key];
      history.replaceState(next, '');
    } catch (error) { /* Native page navigation still works. */ }
  }
  var navigation = performance.getEntriesByType('navigation')[0];
  syncReturn(navigation && navigation.type === 'back_forward');
  panel.addEventListener('toggle', function () {
    if (!panel.open) syncReturn(false);
  });
  panel.addEventListener('click', function (e) {
    var link = e.target.closest('a[href="raboty.html?master=diana"]');
    if (!link || !panel.open || e.defaultPrevented || e.button !== 0 ||
        e.metaKey || e.ctrlKey || e.shiftKey || e.altKey ||
        link.hasAttribute('download') || (link.target && link.target !== '_self')) return;
    try {
      var state = history.state;
      if (state !== null && (typeof state !== 'object' || Array.isArray(state))) return;
      var next = Object.assign({}, state);
      next[key] = {entry:entry,width:innerWidth,y:scrollY};
      history.replaceState(next, '');
    } catch (error) { /* Native page navigation still works. */ }
  });
}());
