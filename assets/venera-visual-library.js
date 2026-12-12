/* Demo library additions: local approved album photos, not a second booking catalog. */
(function () {
  'use strict';
  var shades = [
    {id:'porcelain', family:'light', label:'Фарфор', shade:'Фарфоровый белый', hex:'#E8E3DD', finish:'gloss', referenceId:'23', directory:'gallery', number:'23', sizes:[412,768], credit:'Из альбома студии', desc:'Мягкий молочно-белый на квадратной форме; для сравнения с перламутром.', alt:'Молочно-белое покрытие на квадратных ногтях'},
    {id:'lavender-ash', family:'effect', label:'Лаванда', shade:'Серо-лавандовый матовый', hex:'#B9ACBE', finish:'matte', referenceId:'diana-09', directory:'diana', number:'09', sizes:[480,750], credit:'Работа Дианы', desc:'Приглушённая лаванда и матовая фактура с серебряными акцентами.', previewNote:'Примерка переносит базовый цвет и финиш.', alt:'Матовые серо-лавандовые ногти с акцентным рисунком'},
    {id:'black-velvet', family:'effect', label:'Бархат', shade:'Чёрный бархат', hex:'#272529', finish:'matte', referenceId:'diana-05', directory:'diana', number:'05', sizes:[480,750], credit:'Работа Дианы', desc:'Глубокое матовое покрытие. Рисунок на фото отдельный; этот образец передаёт цвет и финиш.', alt:'Чёрное матовое покрытие и отдельные ногти с рисунком'},
    {"id":"classic-french","family":"light","label":"Френч","shade":"Классический френч","hex":"#DDB2A5","finish":"gloss","referenceId":"04","directory":"gallery","number":"04","sizes":[412,768],"credit":"Из альбома студии","desc":"Белый край и естественная база. В рецепте передаётся классический френч.","alt":"Классический френч с белым краем","design":"french"},
    {"id":"orchid-bloom","family":"color","label":"Орхидея","shade":"Розовая орхидея","hex":"#C97DB2","finish":"gloss","referenceId":"08","directory":"gallery","number":"08","sizes":[309,576],"credit":"Из альбома студии","desc":"Розовая база и цветочные акценты.","previewNote":"В примерку передаётся базовый цвет, а не рисунок.","alt":"Розовые ногти с цветочным дизайном","design":"motif"},
    {"id":"lemon-bloom","family":"color","label":"Лимон","shade":"Лимонный с цветами","hex":"#D8DC65","finish":"gloss","referenceId":"09","directory":"gallery","number":"09","sizes":[309,576],"credit":"Из альбома студии","desc":"Лимонные ногти и цветочный акцент. Экранный образец передаёт основной оттенок.","alt":"Лимонно-жёлтый маникюр с цветочным акцентом","design":"motif"},
    {"id":"pink-veil","family":"light","label":"Вуаль","shade":"Розовая вуаль","hex":"#E5B9B7","finish":"gloss","referenceId":"29","directory":"gallery","number":"29","sizes":[412,768],"credit":"Из альбома студии","desc":"Прозрачный розовый с мягким блеском. На фото есть отдельные детали дизайна.","alt":"Светло-розовые ногти с мягким глянцем","design":""},
    {"id":"peach-milk","family":"light","label":"Персик","shade":"Персиковое молоко","hex":"#E7AB9E","finish":"gloss","referenceId":"30","directory":"gallery","number":"30","sizes":[412,576],"credit":"Из альбома студии","desc":"Тёплый розово-персиковый тон мягче насыщенного коралла.","alt":"Розово-персиковый маникюр на коротких ногтях","design":""},
    {"id":"ink-geometry","family":"effect","label":"Графика","shade":"Чёрный с геометрией","hex":"#332A31","finish":"gloss","referenceId":"diana-02","directory":"diana","number":"02","sizes":[480,750],"credit":"Работа Дианы","desc":"Глубокий чёрный рядом с прозрачной базой и тонкими линиями.","previewNote":"Линии на фото не переносятся в примерку.","alt":"Чёрно-нюдовый маникюр с тонкими линиями","design":"motif"},
    {"id":"coral-line","family":"color","label":"Коралл","shade":"Яркий коралл","hex":"#EC624D","finish":"gloss","referenceId":"diana-03","directory":"diana","number":"03","sizes":[480,750],"credit":"Работа Дианы","desc":"Тёплый коралл на миндале.","previewNote":"Примерка передаёт однотонную базу без рисунка.","alt":"Коралловый миндаль с рисунком на одном ногте","design":"motif"},
    {"id":"electric-mix","family":"color","label":"Электрик","shade":"Синий электрик","hex":"#2D80D4","finish":"gloss","referenceId":"diana-04","directory":"diana","number":"04","sizes":[480,818],"credit":"Работа Дианы","desc":"Синий акцент взят из разноцветной композиции.","previewNote":"Примерка показывает один выбранный тон.","alt":"Яркий маникюр с синим, розовым и зелёным и принтом","design":"motif"},
    {"id":"fine-french","family":"light","label":"Микрофренч","shade":"Тонкий микрофренч","hex":"#DDB9AA","finish":"gloss","referenceId":"diana-07","directory":"diana","number":"07","sizes":[480,764],"credit":"Работа Дианы","desc":"Тонкая белая кромка на короткой форме. В рецепте передаётся микрофренч.","alt":"Тонкий микрофренч на коротком квадрате","design":"microfrench"},
    {"id":"rose-wave","family":"light","label":"Волны","shade":"Розовый с волнами","hex":"#E3B39E","finish":"gloss","referenceId":"diana-08","directory":"diana","number":"08","sizes":[480,750],"credit":"Работа Дианы","desc":"Нюдовый миндаль с розово-красными линиями. Линии на фото, в рецепте только базовый цвет.","alt":"Нюдовый миндаль с волнистыми линиями","design":"motif"},
    {"id":"gold-line-nude","family":"light","label":"Нюд с золотом","shade":"Нюд с тонким золотом","hex":"#A48479","finish":"gloss","referenceId":"10","directory":"gallery","number":"10","sizes":[380,708],"credit":"Из альбома студии","desc":"Тёплый глянцевый нюд с тонкими золотистыми линиями.","previewNote":"В примерку переносится базовый цвет, а линии остаются только на фото.","design":"metal-line"},
    {"id":"sage-accent","family":"color","label":"Шалфей","shade":"Шалфейный акцент","hex":"#AAB89B","finish":"gloss","referenceId":"17","directory":"gallery","number":"17","sizes":[412,768],"credit":"Из альбома студии","desc":"Мягкий зелёный на одном ногте рядом с коралловым тоном и рисунком.","previewNote":"Примерка показывает оттенок отдельно, без рисунка.","design":"mixed-art"}
  ];
  var lab = document.querySelector('.editorial-swatches');
  var families = document.querySelector('.venera-palette-filters');
  var studio = document.querySelector('.shade-library-grouped .shade-family:last-child .shade-library');
  function button(className, hex, label, swatchClass) {
    var el=document.createElement('button'), swatch=document.createElement('span');
    el.className=className; el.type='button'; el.setAttribute('aria-pressed','false');
    swatch.className=swatchClass; swatch.setAttribute('aria-hidden','true');
    swatch.style.backgroundColor=hex; el.append(swatch);
    if (className==='editorial-swatch') {
      var text=document.createElement('span');text.className='vj-tone-name';text.textContent=label;el.append(text);
    } else { el.append(document.createTextNode(label)); }
    return el;
  }
  if (lab && window.VeneraModules?.['color-lab']!==false) {
    shades.forEach(function (shade) {
      var el=button('editorial-swatch',shade.hex,shade.label,'vj-tone-dot');
      var prefix='assets/photos/'+shade.directory+'/'+shade.number;
      var fullName=shade.shade.toLocaleLowerCase('ru') === shade.label.toLocaleLowerCase('ru')
        ? shade.shade : shade.label + ': ' + shade.shade;
      el.setAttribute('aria-label',fullName);
      el.style.setProperty('--swatch-color',shade.hex);
      Object.assign(el.dataset,{editorialShade:shade.id,family:shade.family,finish:shade.finish,referenceId:shade.referenceId,design:shade.design||"",accent:/^(french|microfrench)$/.test(shade.design||"")?shade.design:"",src:prefix+'-full.webp',srcset:prefix+'-thumb.webp '+shade.sizes[0]+'w, '+prefix+'-full.webp '+shade.sizes[1]+'w',credit:shade.credit,alt:shade.alt,caption:shade.shade,title:shade.shade,desc:shade.desc,previewNote:shade.previewNote||''});
      lab.append(el);
    });
    var count=document.getElementById('veneraPhotoShadeCount');
    var select=document.getElementById('veneraFinishFilter');
    var status=document.getElementById('veneraPaletteStatus');
    var empty=document.getElementById('veneraPaletteEmpty');
    var reset=document.getElementById('veneraPaletteReset');
    var all=Array.from(lab.querySelectorAll('[data-editorial-shade]'));
    all.forEach(function(b){
      var id=window.VeneraPhotoFlow?.idFromAsset(b.dataset.src);
      if(id)b.dataset.referenceId=id;
    });
    var family='all';
    if(count){
      var shadeWord={one:'оттенок',few:'оттенка',many:'оттенков',other:'оттенка'};
      var quantity=new Intl.PluralRules('ru').select(all.length);
      count.textContent=all.length+' '+shadeWord[quantity]+' · на фотографиях работ';
    }
    function applyFilter(){
      var finish=select?.value || 'all';
      var visible=0;
      all.forEach(function(b){
        var finishFit=finish==='all'||(finish==='design'?!!b.dataset.design:(b.dataset.finish||'gloss')===finish);
        b.hidden=(family!=='all'&&b.dataset.family!==family)||!finishFit;
        if(!b.hidden)visible++;
      });
      if(status){
        var active=all.find(function(b){return b.getAttribute('aria-pressed')==='true';});
        var previous=active?.hidden?' Ниже остаётся ранее выбранный цвет.':'';
        status.textContent=(family==='all'&&finish==='all')?'':(visible?'Подходит: '+visible+'.':'Нет фото с таким сочетанием.')+previous;
      }
      if(empty)empty.hidden=visible!==0;
    }
    function chooseFamily(next) {
      family=next;
      families?.querySelectorAll('button').forEach(function(b){b.setAttribute('aria-pressed',String(b.dataset.paletteFilter===next));});
      applyFilter();
    }
    if(families){
      families.hidden=false;
      families.addEventListener('click',function(ev) {
        var selected=ev.target.closest('[data-palette-filter]');if(!selected)return;
        chooseFamily(selected.dataset.paletteFilter);
      });
    }
    if(select){
      var wrap=select.closest('label');if(wrap)wrap.hidden=false;
      select.addEventListener('change',applyFilter);
    }
    lab.addEventListener('click',function(e){if(e.target.closest('[data-editorial-shade]'))queueMicrotask(applyFilter);});
    if(reset)reset.addEventListener('click',function(){
      if(select)select.value='all';chooseFamily('all');
      families?.querySelector('[data-palette-filter="all"]')?.focus();
    });
  }
  if(studio && window.VeneraModules?.['design-studio']===true) {
    shades.forEach(function(shade) {
      var el=button('shade-pill',shade.hex,shade.label,'shade-nail');
      Object.assign(el.dataset,{tryonShade:'',hex:shade.hex,name:shade.shade,finish:shade.finish,accent:/^(french|microfrench)$/.test(shade.design||'')?shade.design:''});
      studio.append(el);
    });
  }
}());
