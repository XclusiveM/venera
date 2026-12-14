(() => {
  'use strict';
  const colors={
    any:[['Молочная вуаль','EDEAE6'],['Розовый нюд','E8BFC9'],['Вишня','891B3A'],['Лаванда','B2A0CD']],
    neutral:[['Молочный','F0E7DF'],['Тёплый беж','CCAB93'],['Эспрессо','56352F'],['Шампань','CDB68D']],
    black:[['Дымчатый перламутр','CABEC7'],['Холодный розовый','D49EAF'],['Бургунди','621E36'],['Серебристый','A6ABBA']],
    bright:[['Прозрачный розовый','E6BAC3'],['Розовая вуаль','D7A5B5'],['Малиновый','A62F63'],['Мягкий коралл','D77965']],
    blue:[['Ледяное молоко','E2E7EF'],['Холодный нюд','D9B3BE'],['Чернильный синий','314773'],['Серо-голубой','939FB8']],
    green:[['Сливочный','EDE1C7'],['Песочный','CBA98D'],['Тёмная олива','626B49'],['Шалфей','9CA78C']],
    red:[['Молочный нюд','EDE6E5'],['Розово-бежевый','D1A5A9'],['Глубокая вишня','722037'],['Розовый металлик','BE9BAD']]
  };
  const events={
    everyday:['на каждый день','Однотонный дизайн легко сочетать с разной одеждой.','gloss','none'],
    office:['для работы','Акцент оставляем сдержанным, если это нужно для рабочего образа.','gloss','microfrench'],
    date:['для встречи','Мягкий блик добавляет глубину, не перегружая детали образа.','pearl','none'],
    wedding:['для свадьбы','Мягкий перламутр даст блик на фото; оттенок лучше сравнить с тканью.','pearl','none'],
    holiday:['для праздника','Перелив хорошо заметен в вечернем свете.','magnetic','none'],
    vacation:['для отпуска','Спокойная база сочетается с разными вещами в поездке.','gloss','microfrench']
  };
  const lengths={short:'короткая',medium:'средняя',long:'длинная'};
  const lengthInPhrase={short:'короткую',medium:'среднюю',long:'длинную'};
  const shapes={oval:'овал',almond:'миндаль',squoval:'мягкий квадрат',square:'квадрат'};
  const finishNames={gloss:'глянец',pearl:'перламутр',chrome:'хром',magnetic:'«кошачий глаз»',matte:'матовый'};
  const moods={
    soft:[0,'Сдержанный образ','без резкого контраста'],
    classic:[1,'Классика с акцентом','с аккуратным акцентом'],
    bold:[2,'Выразительный образ','с заметным цветом'],
    creative:[3,'Необычная деталь','с необычным финишем']
  };
  function choose(v) {
    const palette=colors[v.outfit]||colors.any, event=events[v.occasion]||events.everyday, mood=moods[v.mood]||moods.soft;
    const length=lengths[v.length]?v.length:(v.occasion==='wedding'?'medium':'short');
    const base=length==='short'?(v.mood==='bold'?'square':'squoval'):length==='long'?'almond':'oval';
    const alt=length==='short'?'oval':'almond';
    const mainFinish=v.mood==='creative'?'chrome':v.mood==='bold'?(v.occasion==='office'?'matte':'magnetic'):event[2];
    const mainAccent=(v.mood==='soft'||v.mood==='classic')?event[3]:'none';
    const simpler=mood[0]===0?1:0, stronger=mood[0]===2?3:2;
    const cards=[
      {tag:'Основной вариант',color:palette[mood[0]],shape:base,finish:mainFinish,accent:mainAccent},
      {tag:'Спокойнее',color:palette[simpler],shape:alt,finish:'gloss',accent:'none'},
      {tag:'Выразительнее',color:palette[stronger],shape:base,finish:v.occasion==='office'?'pearl':stronger===3?'chrome':'magnetic',accent:'none'}
    ];
    const outfit=v.outfit==='any'?'Без привязки к одежде.':'Цвета подобраны под выбранную одежду.';
    const len=v.length==='any'?'Для этого образа предлагаем '+lengthInPhrase[length]+' длину.':'Выбранная длина: '+lengths[length]+'.';
    return {title:mood[1],why:[event[1],outfit,len].join(' '),event:event[0],length,cards};
  }
  if(typeof module!=='undefined'&&module.exports){module.exports={choose};return;}
  const $=id=>document.getElementById(id),root=$('styleForm'),picks=$('vjAdvisorPicks');
  if(!root||!picks)return;
  let recommendation='';
  let recommendationGeneration=0;
  let copyAttempt=0;
  const choiceKey='venera:style-advisor:v1';
  const choices=[...root.querySelectorAll('input[type="radio"]')];
  function currentChoices(){
    return Object.fromEntries(choices.filter(input=>input.checked).map(input=>[input.name,input.value]));
  }
  try{
    const previous=JSON.parse(sessionStorage.getItem(choiceKey)||'null');
    if(previous&&typeof previous==='object'){
      choices.forEach(input=>{if(previous[input.name]===input.value)input.checked=true;});
    }
  }catch{}

  const el=(name,s,cl)=>{const n=document.createElement(name);if(s)n.textContent=s;if(cl)n.className=cl;return n;};
  const description=(choice,length)=>[shapes[choice.shape],lengths[length],finishNames[choice.finish],choice.accent==='microfrench'?'микрофренч':''].filter(Boolean).join(' · ');
  function showPhotoTechnique(card){
    const panel=$('advisorPhotoReference'), link=$('advisorPhotoLink'), copy=$('advisorPhotoCredit');
    if(!panel||!link||!copy)return;
    const tools=window.VeneraPhotoFlow;
    let href='', label='';
    if(window.VeneraModules?.['color-lab']!==false&&tools){
      if(card.accent==='microfrench'){
        href='index.html?palettePair=classic-french%2Cfine-french#color-photos';
        label='Френч и микрофренч: фото из альбома и работа Дианы.';
      } else if(card.finish==='pearl'){
        href=tools.relatedColor('28');
        label='Молочный перламутр: фото из альбома студии.';
      } else if(card.finish==='matte'){
        href=tools.relatedColor('diana-06');
        label='Матовая основа: фото работы Дианы.';
      }
    }
    panel.hidden=!href;
    if(href){link.href=href;copy.textContent=label+' Это пример приёма, а не точное совпадение с эскизом.';}
    else link.removeAttribute('href');
  }
  function update(){
    recommendationGeneration++;
    const v=currentChoices();
    const out=choose(v);
    $('advisorTitle').textContent=out.title;
    $('advisorExplanation').textContent=out.why;
    const first=out.cards[0];
    showPhotoTechnique(first);
    recommendation='Здравствуйте! Хочу обсудить маникюр '+out.event+'. Вариант: '+first.color[0]+'; '+description(first,out.length)+'. Подскажите, доступно ли такое покрытие и сколько будет стоить?';
    picks.replaceChildren();
    out.cards.forEach((card,i)=>{
      const link=el('a',null,'vj-advisor-option');
      const q=new URLSearchParams({color:card.color[1],shade:card.color[0],shape:card.shape,len:out.length,finish:card.finish,accent:card.accent});
      const previewAvailable=window.VeneraModules?.['design-studio']===true;
      const visit=new URLSearchParams({idea:card.color[0]+' · '+description(card,out.length)});
      link.href=previewAvailable?'idei-manikyura.html?'+q.toString()+'#tryon':'index.html?'+visit.toString()+'#calc';
      const swatch=el('i',null,'vj-advisor-swatch');swatch.style.setProperty('--swatch', '#'+card.color[1]);swatch.dataset.finish=card.finish;swatch.dataset.accent=card.accent;swatch.dataset.shape=card.shape;swatch.dataset.length=out.length;swatch.setAttribute('aria-hidden','true');
      const text=el('span');text.append(el('small',card.tag),el('strong',card.color[0]),el('span',description(card,out.length)),el('b',previewAvailable?'Примерить →':'К расчёту →'));
      if(i===0)link.classList.add('is-main');
      link.append(swatch,text);picks.append(link);
    });
    $('advisorFeedback').textContent='';
    $('vjAdvisorFallback').hidden=true;$('vjAdvisorText').value='';
    $('advisorCopy').disabled=false;
  }
  root.addEventListener('change',event=>{
    if(!choices.includes(event.target))return;
    try{sessionStorage.setItem(choiceKey,JSON.stringify(currentChoices()));}catch{}
    update();
  });
  $('advisorCopy').addEventListener('click',async()=>{
    const generation=recommendationGeneration, attempt=++copyAttempt, text=recommendation;
    let copied=false;
    try{if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(text);copied=true;}}catch{}
    if(generation!==recommendationGeneration||attempt!==copyAttempt)return;
    if(!copied){
      const field=$('vjAdvisorText');$('vjAdvisorFallback').hidden=false;field.value=text;field.focus();field.select();field.setSelectionRange(0,field.value.length);
      try{copied=document.execCommand('copy');}catch{}
    }
    $('advisorFeedback').textContent=copied?'Основной вариант скопирован.':'Текст выделен — нажмите «Скопировать».';
  });
  update();
  const layout=$('advisorInteractive'), recovery=$('advisorNativeRecovery');
  if(layout&&recovery&&picks.querySelectorAll('.vj-advisor-option').length===3){
    layout.hidden=false;
    const start=$('advisorStartLabel'), intro=$('advisorIntro');
    if(start)start.textContent='Начать подбор';
    if(intro)intro.textContent='Три идеи для вашего образа: основная, спокойнее и выразительнее. Выберите вариант и добавьте его к расчёту визита.';
    function hideRecovery(){
      if(recovery.contains(document.activeElement))return;
      recovery.hidden=true;
      document.removeEventListener('focusin',afterRecoveryFocus);
    }
    function afterRecoveryFocus(event){if(!recovery.contains(event.target))hideRecovery();}
    // Keep already-focused native links usable while the result arrives.
    if(recovery.contains(document.activeElement))document.addEventListener('focusin',afterRecoveryFocus);
    else hideRecovery();
  }
})();
