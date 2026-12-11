(function () {
  'use strict';
  // Intersection of individually mapped real studio photos: Ideas board and Color Lab.
  // Stable IDs identify source photos, not a palette name, recipe or album position.
  var shared = new Set(['03','04','08','09','10','14','17','19','20','22','23','24','25','27','28','29','30','diana-02','diana-03','diana-04','diana-05','diana-06','diana-07','diana-08','diana-09','diana-10']);
  function idFromAsset(asset) {
    var match=/^assets\/photos\/(gallery|diana)\/(\d\d)-(?:thumb|full)\.webp$/.exec(asset||'');
    return match ? (match[1]==='diana'?'diana-':'')+match[2] : '';
  }
  function relatedIdeas(id) { return (shared.has(id)||id==='06')?'idei-manikyura.html?ideaPhoto='+id+'#catalog':''; }
  function relatedColor(id) { return shared.has(id)?'index.html?palettePhoto='+id+'#color-photos':''; }
  function relatedColorPair(first,second) {
    return first!==second&&shared.has(first)&&shared.has(second)
      ? 'index.html?palettePhotos='+encodeURIComponent(first+','+second)+'#color-photos' : '';
  }
  window.VeneraPhotoFlow=Object.freeze({idFromAsset:idFromAsset,relatedIdeas:relatedIdeas,relatedColor:relatedColor,relatedColorPair:relatedColorPair});
  document.addEventListener('DOMContentLoaded',function(){
    var lab=document.querySelector('[data-venera-module="color-lab"]');
    var panel=document.getElementById('veneraPhotoFlow');
    if(!lab||window.VeneraModules?.['color-lab']===false)return;
    var ideasEnabled=!!panel&&window.VeneraModules?.ideas!==false;
    var preview=document.getElementById('veneraPalettePreview');
    var previewImg=preview?.querySelector('img');
    var narrow=window.matchMedia('(max-width: 600px)');
    function updatePreview(selected){
      if(!preview||!previewImg)return;
      if(!selected||!narrow.matches){preview.hidden=true;previewImg.removeAttribute('src');return;}
      var thumb=(selected.dataset.srcset||'').trim().split(/\s+/)[0];
      if(!/^assets\/photos\/(gallery|diana)\/\d{2}-thumb\.webp$/.test(thumb)){
        preview.hidden=true;previewImg.removeAttribute('src');return;
      }
      if(previewImg.getAttribute('src')!==thumb)previewImg.setAttribute('src',thumb);
      preview.querySelector('.palette-preview-title').textContent=selected.dataset.title||selected.getAttribute('aria-label')||'Выбранный оттенок';
      preview.querySelector('.palette-preview-credit').textContent=selected.dataset.credit||'Из альбома студии';
      preview.hidden=false;
    }
    var activeLink=document.getElementById('veneraPhotoFlowIdea');
    var note=document.getElementById('veneraPhotoFlowNote');
    var comparison=lab.querySelector(".vj-compare-figure");
    var comparePhoto=document.getElementById("vjComparePhoto");
    var pairLink=document.getElementById("veneraPhotoFlowPair");
    var byPhoto=new Map();
    var swatches=Array.from(lab.querySelectorAll('[data-editorial-shade]'));
    swatches.forEach(function(el){var id=idFromAsset(el.dataset.src);if(id)byPhoto.set(id,el);});
    function update(){
      var selected=swatches.find(function(b){return b.getAttribute('aria-pressed')==='true';});
      updatePreview(selected);
      if(!ideasEnabled)return;
      var href=selected?relatedIdeas(idFromAsset(selected.dataset.src)):'';
      activeLink.href=href||'idei-manikyura.html#catalog';
      activeLink.textContent=href?'Эта работа в «Идеях»':'Смотреть все идеи';
      if(pairLink){
        var main=selected?idFromAsset(selected.dataset.src):'';
        var pinned=comparison&&!comparison.hidden?idFromAsset(comparePhoto?.getAttribute('src')):'';
        var canCompare=main!==pinned&&shared.has(main)&&shared.has(pinned);
        pairLink.hidden=!canCompare;
        if(canCompare)pairLink.href='idei-manikyura.html?ideaPair='+encodeURIComponent(pinned+','+main)+'#ideasCompare';
      }
      note.textContent=href?'Откроется карточка с тем же фото.':'Для этой работы отдельной карточки в «Идеях» пока нет.';
    }
    var requested=new URLSearchParams(location.search);
    if(!lab.hasAttribute('data-palette-history-restored')&&!requested.has('palettePair')&&!requested.has('palettePhotos')&&relatedColor(requested.get('palettePhoto'))){
      // Wait for the comparison initializer only if it has not exposed the controls yet.
      var readyControl=lab.querySelector('.venera-palette-pairs');
      var openLinkedPhoto=function(){byPhoto.get(requested.get('palettePhoto'))?.click();};
      if(readyControl?.hidden){
        var ready=new MutationObserver(function(){
          if(!readyControl.hidden){ready.disconnect();openLinkedPhoto();}
        });
        ready.observe(readyControl,{attributes:true,attributeFilter:['hidden']});
      }else openLinkedPhoto();
    }
    new MutationObserver(update).observe(lab,{subtree:true,attributes:true,attributeFilter:['aria-pressed']});
    if(comparison&&comparePhoto){var pairChanges=new MutationObserver(update);pairChanges.observe(comparison,{attributes:true,attributeFilter:['hidden']});pairChanges.observe(comparePhoto,{attributes:true,attributeFilter:['src']});}
    narrow.addEventListener?.('change',update);
    update();if(ideasEnabled)panel.hidden=false;
  },{once:true});
}());
