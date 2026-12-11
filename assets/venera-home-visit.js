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
}());
