(function(){
 'use strict';
 var doc=document, triggers=doc.querySelectorAll('[data-venera-search]');
 if(!triggers.length||!window.HTMLDialogElement||typeof HTMLDialogElement.prototype.showModal!=='function')return;
 var source=doc.currentScript.src, pending, styles, requested, active=false;
 var readyStyle=doc.createElement('style');readyStyle.textContent='.venera-search-trigger:is(:hover,:focus-visible){background:var(--header-cta-bg,#f2e4e8);color:var(--bg-dark,#23141d)}';doc.head.append(readyStyle);
 doc.documentElement.classList.add('venera-search-ready');
 triggers.forEach(function(el){el.style.removeProperty('display');});
 function fetchAsset(tag,url){
  return new Promise(function(resolve,reject){
   var node=doc.createElement(tag);node.onload=resolve;node.onerror=function(){node.remove();reject(new Error('Local asset unavailable'));};
   if(tag==='link'){node.rel='stylesheet';node.href=new URL(url,source).href;}else node.src=new URL(url,source).href;
   doc.head.append(node);
  });
 }
 function ensure(){
  if(!pending){
   // Keep the loaded stylesheet when only the script needs another attempt.
   if(!styles)styles=fetchAsset('link','venera-search.css').catch(function(err){styles=null;throw err;});
   pending=styles.then(function(){return fetchAsset('script','venera-search.sha256-cbe3f9cb2afbd916384e621bb51a776f180d210912df81b27f93e970e5c410ad.js');})
    .then(function(){active=true;doc.removeEventListener('click',click,true);})
    .catch(function(err){pending=null;throw err;});
  }
  return pending;
 }
 function click(e){
  var button=e.target.closest?.('[data-venera-search]');if(!button||active||requested)return;
  requested=button;button.setAttribute('aria-busy','true');
  ensure().then(function(){
   button.removeAttribute('aria-busy');requested=null;
   // A service or another modal may have opened while the search assets loaded.
   if(button.isConnected&&!doc.querySelector('dialog[open]'))button.click();
  },function(){
   button.removeAttribute('aria-busy');requested=null;
   var note=doc.getElementById('venera-search-unavailable');
   if(!note){note=doc.createElement('span');note.id='venera-search-unavailable';note.className='sr-only';note.setAttribute('role','status');button.after(note);}
   note.textContent='Не удалось открыть поиск. Попробуйте ещё раз. Цены и запись также доступны в навигации сайта.';
  });
 }
 function anchor(){if(!active&&/^#venera-(?:faq|price|work|master|lab-idea)-/.test(location.hash))ensure().catch(function(){});}
 doc.addEventListener('click',click,true);window.addEventListener('hashchange',anchor);anchor();
}());