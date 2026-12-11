(() => {
  if (window.VeneraModules?.['design-studio'] === false) return;
  const canvas = document.getElementById('nailCanvas');
  const ctx = canvas?.getContext('2d');
  if (!ctx) return;

  const get = id => document.getElementById(id);
  const skin = get('skinTone');
  const color = get('nailColor');
  const shape = get('nailShape');
  const length = get('nailLength');
  const finish = get('nailFinish');
  const accent = get('nailAccent');
  const masterSel = get('nailMaster');
  const lookNameInput = get('lookName');

  const handBase = window.VeneraTryonBase;
  const setStageError = () => {
    const error=get('vjStageError');
    if(error){error.hidden=false;error.textContent='Демонстрационное изображение кисти не загрузилось. Обновите страницу, чтобы повторить.';}
  };
  if (!handBase) { setStageError(); return; }
  const handArtwork = new Image();
  handArtwork.decoding = 'async';
  let handLoaded = false, plateLightMaps = [];
  handArtwork.onload = () => {
    if(handArtwork.naturalWidth!==handBase.sourceSize[0]||handArtwork.naturalHeight!==handBase.sourceSize[1]){
      setStageError();return;
    }
    try { plateLightMaps = nails.map(bakePlateLight); } catch { plateLightMaps = []; }
    handLoaded = true; draw();
  };
  handArtwork.onerror = setStageError;
  handArtwork.src = handBase.src;

  const skinFilters = {
    porcelain: 'brightness(1.06) saturate(0.88) contrast(0.98)',
    light:     'none',
    medium:    'brightness(0.91) saturate(1.12) sepia(0.11) contrast(1.03)',
    deep:      'brightness(0.75) saturate(1.16) sepia(0.22) contrast(1.07)',
  };

  const nails = ['little','ring','middle','index','thumb'].map(name=>handBase.anchors[name]);
  const context = window.VeneraMoments?.VisitContext;
  const referenceParam = new URLSearchParams(location.search).get('reference');
  let chosenReference = null;
  try {
    const listed = JSON.parse(get('vjReferences')?.textContent || '{}');
    if (referenceParam && Object.prototype.hasOwnProperty.call(listed, referenceParam)) {
      chosenReference = listed[referenceParam];
    } else if (!location.search) {
      const previous = context?.get().referenceId;
      if (previous && Object.prototype.hasOwnProperty.call(listed, previous)) chosenReference = listed[previous];
    }
    const box = get('vjInspiration');
    if (chosenReference && box) {
      const im = get('vjInspirationPhoto');
      im.src = chosenReference.thumb;
      im.alt = chosenReference.alt || chosenReference.title;
      const credit=get('vjInspirationCredit'); if(credit&&chosenReference.source)credit.textContent=chosenReference.source;
      get('vjInspirationTitle').textContent = chosenReference.title;
      box.hidden = false;
      context?.patch({referenceId: referenceParam || context?.get().referenceId, lookbookName: chosenReference.title});
    }
  } catch {}

  const label = el => el && el.selectedOptions && el.selectedOptions[0] ? el.selectedOptions[0].textContent : '';

  function gradient(targetCtx, x0, y0, x1, y1, colors) {
    const g = targetCtx.createLinearGradient(x0, y0, x1, y1);
    colors.forEach(([stop, c]) => g.addColorStop(stop, c));
    return g;
  }

  function traceNailShape(target, shapeVal, width, plate, extension, bias) {
    const left = -width / 2, right = width / 2, bottom = 0;
    const top = -(plate + extension);
    const tipX = width * bias;
    const square = shapeVal === 'square';
    const oval = shapeVal === 'oval';
    const almond = shapeVal === 'almond';
    const tips = {square:.44,squoval:.32,ballerina:.23,oval:.24,almond:.145,stiletto:0};
    const edge = width * tips[shapeVal];
    const rim = Math.min(extension + 2, width * (square ? .12 : oval ? .26 : almond ? .44 : .39));
    const sideRatio = square ? .97 : oval ? .92 : almond ? .62 : .76;
    target.beginPath();
    target.moveTo(left * .68, -plate * .08);
    target.bezierCurveTo(left, -plate * .28, left, -plate * .64, left * (oval ? .94 : .90), -plate * (almond ? .68 : .80));
    const shoulderY = almond ? top + rim * .22 : top;
    target.quadraticCurveTo(left * sideRatio, top + rim, tipX - edge, shoulderY);
    if (almond) {
      // Rounded nose, tapered flanks; leave the stiletto apex sharply pointed.
      target.bezierCurveTo(tipX - edge * .48, top - rim * .07, tipX + edge * .48, top - rim * .07, tipX + edge, shoulderY);
    } else if (square || shapeVal === 'ballerina') target.lineTo(tipX + edge, top);
    else target.quadraticCurveTo(tipX, top - rim * .14, tipX + edge, top);
    target.quadraticCurveTo(right * sideRatio, top + rim, right * (oval ? .94 : .90), -plate * (almond ? .68 : .80));
    target.bezierCurveTo(right, -plate * .63, right, -plate * .28, right * .68, -plate * .08);
    target.quadraticCurveTo(width * bias * .3, plate * .055, left * .68, -plate * .08);
    target.closePath();
    return {left, right, top, bottom};
  }

  function bakePlateLight([x,y,angle,width,plate]) {
    const density=2;
    const W=Math.round(width*density), H=Math.round(plate*density);
    const sampler=document.createElement('canvas');
    sampler.width=W;sampler.height=H;
    const sample=sampler.getContext('2d',{willReadFrequently:true});
    sample.translate(W/2,H);sample.scale(W/width,H/plate);
    sample.rotate(-angle*Math.PI/180);sample.translate(-x,-y);
    sample.drawImage(handArtwork,0,0,420,480);
    const pixels=sample.getImageData(0,0,W,H);
    const lum=new Float32Array(W*H);
    for(let i=0;i<lum.length;i++) {
      const o=i*4;
      lum[i]=.2126*pixels.data[o]+.7152*pixels.data[o+1]+.0722*pixels.data[o+2];
    }
    const fade=(a,b,t)=>{const u=Math.max(0,Math.min(1,(t-a)/(b-a)));return u*u*(3-2*u);};
    const output=sample.createImageData(W,H);
    let mid=0,count=0;
    for(let v=Math.floor(H*.30);v<Math.ceil(H*.65);v++) {
      for(let u=Math.floor(W*.35);u<Math.ceil(W*.65);u++){mid+=lum[v*W+u];count++;}
    }
    mid/=count;
    for(let v=3;v<H-3;v++)for(let u=3;u<W-3;u++){
      // Internal plate only: transparent at cuticle, sidewalls and native free edge.
      // No sampled skin or reflection can be painted onto an artificial extension.
      const kx=Math.abs((u+.5)/W-.5)*2;
      const ky=(v+.5)/H;
      const alpha=(1-fade(.42,.70,kx))*fade(.14,.28,ky)*(1-fade(.68,.87,ky));
      if(alpha<=0)continue;
      let avg=0,weight=0;
      for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){
        const w=(3-Math.abs(dx))*(3-Math.abs(dy));
        avg+=w*lum[(v+dy)*W+u+dx];weight+=w;
      }
      const here=lum[v*W+u], low=avg/weight;
      const tone=Math.max(54,Math.min(202,128+(here-low)*2.65+(low-mid)*1.25));
      const o=(v*W+u)*4;
      output.data[o]=output.data[o+1]=output.data[o+2]=tone;
      output.data[o+3]=Math.round(230*alpha);
    }
    sample.putImageData(output,0,0);
    return sampler;
  }

  function usesNeutralGlossRelief() {
    // The local review accepted this effect for short, opaque neutral gloss only.
    // Avoid reintroducing a gloss cue into a matte or high-chroma material.
    if(finish.value!=='gloss'||length.value!=='short'||accent.value!=='none') return false;
    const hex=color.value;
    if(!/^#[\da-f]{6}$/i.test(hex)) return false;
    const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);
    const hi=Math.max(...rgb), lo=Math.min(...rgb);
    return (hi+lo)/2>=.56 && hi-lo<=.25;
  }

  function drawNail(x, y, angle, w, plate, bias, idx) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle * Math.PI / 180);
    const extra = { short: 0, medium: .18, long: .39 }[length.value];
    const h = plate * (1 + extra);
    const extLen = h - plate;
    const { left, right, top, bottom } = traceNailShape(ctx, shape.value, w, plate, extLen, bias);

    // Subtle cast shadow under free edge + soft lateral fold ambient occlusion
    ctx.save();
    ctx.shadowColor = extLen > 1 ? 'rgba(34, 12, 18, 0.24)' : 'rgba(38, 14, 22, 0.16)';
    ctx.shadowBlur = extLen > 1 ? 3.2 : 1.6;
    ctx.shadowOffsetX = 0.35;
    ctx.shadowOffsetY = extLen > 1 ? 1.1 : 0.45;
    ctx.fillStyle = color.value;
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.clip();

    // Keep the cuticle transition warm and shallower than the lateral depth.
    ctx.fillStyle = gradient(ctx, 0, bottom + 1, 0, bottom - 7.5, [
      [0, 'rgba(59, 27, 24, 0.21)'],
      [0.36, 'rgba(64, 30, 27, 0.09)'],
      [0.75, 'rgba(255, 244, 236, 0.025)'],
      [1, 'rgba(255, 244, 236, 0)'],
    ]);
    ctx.fillRect(left - 2, bottom - 8, w + 4, 11);

    // Transverse 3D C-curve shading (lateral folds deeper, apex off-center)
    ctx.fillStyle = gradient(ctx, left, 0, right, 0, [
      [0, 'rgba(18, 5, 12, 0.32)'],
      [0.14, 'rgba(18, 5, 12, 0.12)'],
      [0.34, 'rgba(255, 252, 248, 0.10)'],
      [0.58, 'rgba(255, 252, 248, 0.02)'],
      [0.86, 'rgba(18, 5, 12, 0.16)'],
      [1, 'rgba(18, 5, 12, 0.36)'],
    ]);
    ctx.fillRect(left - 2, top - 10, w + 4, h + 20);

    // Longitudinal apex depth (slight richness near cuticle & tip)
    ctx.fillStyle = gradient(ctx, 0, bottom, 0, top, [
      [0, 'rgba(28, 10, 18, 0.14)'],
      [0.45, 'rgba(255, 250, 245, 0.05)'],
      [1, 'rgba(28, 10, 18, 0.10)'],
    ]);
    ctx.fillRect(left - 2, top - 10, w + 4, h + 20);

    // Transfer only source luminance into the opaque coat, behind the finish glints.
    // The existing nail path clip is a second, hard gate around this local texture.
    const f = finish.value;
    const plateLight=usesNeutralGlossRelief()?plateLightMaps[idx]:null;
    if(plateLight){
      ctx.save();
      ctx.globalCompositeOperation='soft-light';
      ctx.globalAlpha=.83;
      ctx.drawImage(plateLight,left,-plate,w,plate);
      ctx.restore();
    }

    if (f === 'matte') {
      const velvet = ctx.createRadialGradient(-w * 0.10, -h * 0.42, 1, 0, -h * 0.42, w * 0.65);
      velvet.addColorStop(0, 'rgba(255, 248, 244, 0.14)');
      velvet.addColorStop(0.6, 'rgba(255, 246, 240, 0.05)');
      velvet.addColorStop(1, 'rgba(22, 8, 14, 0.08)');
      ctx.fillStyle = velvet;
      ctx.fillRect(left - 2, top - 10, w + 4, h + 24);
    } else if (f === 'pearl') {
      ctx.fillStyle = gradient(ctx, left, top * 0.85, right, bottom, [
        [0, 'rgba(250, 224, 246, 0.36)'],
        [0.32, 'rgba(255, 252, 248, 0.56)'],
        [0.62, 'rgba(202, 236, 242, 0.36)'],
        [0.86, 'rgba(246, 224, 212, 0.24)'],
        [1, 'rgba(36, 13, 28, 0.16)'],
      ]);
      ctx.fillRect(left - 2, top - 10, w + 4, h + 24);
    } else if (f === 'chrome') {
      ctx.fillStyle = gradient(ctx, left, 0, right, 0, [
        [0, 'rgba(20, 8, 16, 0.26)'],
        [0.22, 'rgba(248, 232, 224, 0.34)'],
        [0.42, 'rgba(255, 252, 248, 0.66)'],
        [0.64, 'rgba(220, 188, 178, 0.22)'],
        [0.85, 'rgba(255, 246, 240, 0.32)'],
        [1, 'rgba(20, 8, 16, 0.28)'],
      ]);
      ctx.fillRect(left - 2, top - 10, w + 4, h + 24);
      ctx.fillStyle = gradient(ctx, 0, top, 0, bottom, [
        [0, 'rgba(255, 248, 242, 0.22)'],
        [0.48, 'rgba(255, 255, 255, 0.08)'],
        [1, 'rgba(26, 10, 20, 0.16)'],
      ]);
      ctx.fillRect(left - 2, top - 10, w + 4, h + 24);
    } else if (f === 'magnetic') {
      ctx.fillStyle = 'rgba(12, 4, 10, 0.30)';
      ctx.fillRect(left - 2, top - 10, w + 4, h + 24);
      // An elongated magnetic reflection follows the curvature of this plate.
      // Keep the band narrow, changing angle, width and strength on each finger.
      const [x,y,angle,width,reach,peak]=[
        [-.06,-.48,.29,.145,.34,.61],[-.04,-.48,.35,.15,.37,.63],
        [-.03,-.47,.31,.16,.38,.65],[-.05,-.46,.38,.145,.35,.61],
        [-.04,-.47,.34,.135,.36,.63],
      ][idx];
      ctx.save();
      ctx.translate(w*x,h*y);ctx.rotate(angle);ctx.scale(w*width,h*reach);
      const cat=ctx.createRadialGradient(0,0,0,0,0,1);
      cat.addColorStop(0,'rgba(255, 248, 240, '+peak+')');
      cat.addColorStop(.38,'rgba(255, 232, 222, .40)');
      cat.addColorStop(.67,'rgba(244, 200, 201, .16)');
      cat.addColorStop(1,'rgba(244, 200, 201, 0)');
      ctx.fillStyle=cat;ctx.fillRect(-1,-1,2,2);
      ctx.restore();
    } else if (f === 'glitter') {
      for (let k = 0; k < 24; k++) {
        const s1 = Math.sin((idx + 1) * 19.3 + k * 73.1) * 0.5 + 0.5;
        const s2 = Math.cos((idx + 2) * 31.7 + k * 47.9) * 0.5 + 0.5;
        const gx = (s1 - 0.5) * w * 0.84;
        const gy = top + 2 + s2 * (h - 4);
        const r = 0.45 + ((k * 7 + idx) % 4) * 0.26;
        ctx.fillStyle = k % 3 === 0 ? 'rgba(255, 242, 206, 0.88)'
          : k % 3 === 1 ? 'rgba(255, 255, 255, 0.90)'
          : 'rgba(245, 214, 196, 0.78)';
        ctx.beginPath();
        ctx.arc(gx, gy, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // French / Micro-french / Gold accent (filled tip clipped to shape so almond/stiletto tips read cleanly)
    const accentMode = accent.value;
    const doFrench = accentMode === 'french' || accentMode === 'microfrench';
    if (doFrench) {
      const micro = accentMode === 'microfrench';
      const ratios = {
        square:    micro ? [0.065, 0.095] : [0.16, 0.21],
        squoval:   micro ? [0.070, 0.110] : [0.17, 0.24],
        ballerina: micro ? [0.075, 0.125] : [0.185, 0.27],
        oval:      micro ? [0.085, 0.165] : [0.21, 0.34],
        almond:    micro ? [0.100, 0.220] : [0.25, 0.45],
        stiletto:  micro ? [0.115, 0.250] : [0.27, 0.50],
      }[shape.value] || [0.18, 0.25];
      const smileY = top + Math.max(micro ? 2.2 : 4.6, h * ratios[0]);
      const wingY  = top + Math.max(micro ? 2.8 : 5.8, h * ratios[1]);
      const ctrlY  = 2 * smileY - wingY;
      const cx = w * bias * 0.45;

      ctx.beginPath();
      ctx.moveTo(left - 3, top - 6);
      ctx.lineTo(right + 3, top - 6);
      ctx.lineTo(right + 3, wingY);
      ctx.quadraticCurveTo(cx, ctrlY, left - 3, wingY);
      ctx.closePath();
      ctx.fillStyle = 'rgba(252, 244, 236, 0.96)';
      ctx.fill();

      // Crisp subtle smile-line shadow for depth under topcoat
      ctx.strokeStyle = 'rgba(130, 96, 92, 0.14)';
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(left - 2, wingY);
      ctx.quadraticCurveTo(cx, ctrlY, right + 2, wingY);
      ctx.stroke();
    } else if (accentMode === 'gold' && (idx === 2 || idx === 3)) {
      ctx.strokeStyle = 'rgba(232, 182, 138, 0.94)';
      ctx.lineWidth = 1.65;
      ctx.beginPath();
      ctx.moveTo(left + w * 0.16, bottom - 3.5);
      ctx.quadraticCurveTo(w * 0.04, top + h * 0.34, right - w * 0.20, top + h * 0.14);
      ctx.stroke();
    }

    // Fade the reflection at both ends rather than stamping the same stripe on each plate.
    if (f !== 'matte') {
      const axes = [
        [-.16, -.50, .29, -.09], [-.19, -.46, .32, -.05],
        [-.18, -.44, .33, -.03], [-.13, -.48, .30, -.01],
        [-.10, -.45, .29, -.08],
      ];
      const [x,y,extent,tilt]=axes[idx];
      const strength={gloss:plateLight ? .30 : .34,pearl:.23,chrome:.43,magnetic:.065,glitter:.18}[f]||0;
      const softReflection=(rx,ry,radiusX,radiusY,rotation,opacity)=>{
        ctx.save();
        ctx.translate(rx,ry);ctx.rotate(rotation);ctx.scale(radiusX,radiusY);
        const sheen=ctx.createRadialGradient(0,0,0,0,0,1);
        sheen.addColorStop(0,'rgba(255, 250, 241, '+opacity+')');
        sheen.addColorStop(.52,'rgba(255, 251, 244, '+opacity*.63+')');
        sheen.addColorStop(1,'rgba(255, 251, 244, 0)');
        ctx.fillStyle=sheen;ctx.fillRect(-1,-1,2,2);
        ctx.restore();
      };
      softReflection(w*x,h*y,w*.115,h*extent,tilt,strength);
      if(f==='gloss'||f==='chrome') softReflection(w*.23,-h*.43,w*.065,h*.24,.04,.085);
    }

    ctx.restore();
    ctx.restore();
  }

  function currentDetail() {
    const accentMode = accent.value;
    const accentLabel = accentMode === 'microfrench' ? 'микрофренч'
      : accentMode === 'gold' ? 'золотой акцент'
      : accentMode === 'french' ? 'с френчем' : 'без доп. дизайна';
    return {
      skin: label(skin),
      color: color.value.toUpperCase(),
      colorName: color.dataset.shadeName || (color.value.toUpperCase() === '#8F163B' ? 'Рубин' : color.value.toUpperCase()),
      shape: label(shape),
      length: label(length),
      finish: label(finish),
      accent: accentLabel,
      master: masterSel.value ? label(masterSel) : 'Не выбран',
      masterId: masterSel.value,
      lookName: lookNameInput && lookNameInput.value.trim() ? lookNameInput.value.trim() : 'Мой образ VENERA',
    };
  }

  function draw() {
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    ctx.fillStyle = '#f5ebe4';
    ctx.fillRect(0, 0, 420, 480);

    if (handLoaded) {
      ctx.save();
      ctx.filter = skinFilters[skin.value] || 'none';
      ctx.drawImage(handArtwork, 0, 0, 420, 480);
      ctx.restore();
    }

    if (handLoaded) nails.forEach((args, idx) => drawNail(...args, idx));

    ['downloadNails','downloadLookCard','shareLook'].forEach(id => { const button = get(id); if (button) button.disabled = !handLoaded; });
    document.querySelectorAll('[data-quick-field]').forEach(chip=>{
      const field=get(chip.dataset.quickField);chip.setAttribute('aria-pressed',String(!!field&&field.value===chip.dataset.quickValue));
    });
    const d = currentDetail();
    const summaryText = [d.skin, d.colorName, d.shape, d.length, d.finish, d.accent].join(' · ');
    const choiceEl = get('choiceLabel');
    if (choiceEl) choiceEl.textContent = summaryText;
    const stage = get('vjStageSelection'), original = get('vjDesignOriginal'), toggle = get('vjOriginalToggle');
    const name=get('vjLacquerName'),dot=get('vjLacquerDot'),keep=get('vjKeepSample');
    if(stage)stage.textContent = d.shape + ' · ' + d.finish;
    if(name)name.textContent=/^#[0-9a-f]{6}$/i.test(d.colorName)&&d.color==='#8F163B'?'Рубин':d.colorName;
    if(dot)dot.style.background=d.color;
    if(keep)keep.disabled=!handLoaded;
    if(get('vjZoomPreview'))get('vjZoomPreview').disabled=!handLoaded;
    if(original){original.style.filter=skinFilters[skin.value]||'none';original.alt=handBase.plainAlt;}
    if(toggle)toggle.disabled = !handLoaded;

    canvas.setAttribute('aria-label', 'Виртуальная примерка на пяти ногтях. ' + handBase.disclosure + '. ' + summaryText);

    // Update MY LOOK card preview metadata if present
    const mapText = (id, val) => { const el = get(id); if (el) el.textContent = val; };
    mapText('lookCardTitle', d.lookName);
    mapText('lookCardShape', d.shape);
    mapText('lookCardLength', d.length);
    mapText('lookCardShade', d.colorName);
    mapText('lookCardFinish', d.finish);
    mapText('lookCardAccent', d.accent);
    mapText('lookCardMaster', d.master);
    const swatchEl = get('lookCardSwatch');
    if (swatchEl) swatchEl.style.background = d.color;

    const askEl = get('askDesign');
    if (askEl) {
      askEl.href = 'index.html' + (d.masterId ? '?master=' + encodeURIComponent(d.masterId) : '') + '#calc';
      askEl.onclick = () => saveLook();
    }
    document.querySelectorAll('[data-tryon-shade]').forEach(btn => {
      btn.setAttribute('aria-pressed', String(btn.dataset.hex?.toUpperCase() === d.color &&
        (!btn.dataset.finish || btn.dataset.finish === finish.value)));
    });

    // Highlight active shape tile if #shapeExamples exists
    document.querySelectorAll('[data-shape-pick]').forEach(btn => {
      btn.setAttribute('aria-pressed', String(btn.dataset.shapePick === shape.value));
    });
  }

  function isLocalPreview(){
    const host=location.hostname, octets=host.split('.');
    return location.protocol==='file:'||host==='localhost'||host==='[::1]'||
      host.startsWith('127.')||host.startsWith('192.168.')||host.startsWith('10.')||
      (octets[0]==='172'&&Number(octets[1])>=16&&Number(octets[1])<=31);
  }
  function buildShareUrl() {
    const u = new URL(location.href);
    u.search = "";
    const p = u.searchParams;
    p.set('skin', skin.value);
    p.set('color', color.value.replace('#', ''));
    const shadeName=(color.dataset.shadeName||'').trim().slice(0,60);
    if(shadeName)p.set('shade',shadeName);
    const look=(lookNameInput?.value||'').trim().slice(0,28);
    if(look)p.set('look',look);
    p.set('shape', shape.value);
    p.set('len', length.value);
    p.set('finish', finish.value);
    if (accent) p.set('accent', accent.value);
    if (masterSel.value) p.set('master', masterSel.value);
    if (chosenReference && (referenceParam || context?.get().referenceId)) p.set('reference', referenceParam || context.get().referenceId);
    u.hash = 'tryon';
    return u.toString();
  }

  function restoreFromUrl() {
    const saved = context?.get() || {};
    const p = new URLSearchParams(location.search || saved.designQuery || '');
    if (lookNameInput && p.has('look')) lookNameInput.value = p.get('look').slice(0, 28);
    else if (lookNameInput && !location.search && saved.lookbookName) lookNameInput.value = saved.lookbookName;
    if (!location.search && /^#[0-9a-f]{6}$/i.test(saved.shadeHex || '')) {
      p.set('color', saved.shadeHex.slice(1));
    }
    if (p.has('skin') && skinFilters[p.get('skin')]) skin.value = p.get('skin');
    if (p.has('color') && /^[0-9a-fA-F]{6}$/.test(p.get('color'))) {
      color.value = '#' + p.get('color');
      var matched = Array.from(document.querySelectorAll('[data-tryon-shade]')).find(function (b) {
        return b.dataset.hex && b.dataset.hex.toUpperCase() === color.value.toUpperCase();
      });
      color.dataset.shadeName = p.get('shade') || (matched && matched.dataset.name) || (!location.search && saved.shadeName) || color.value.toUpperCase();
    }
    if (p.has('shape') && Array.from(shape.options).some(o => o.value === p.get('shape'))) shape.value = p.get('shape');
    if (p.has('len') && Array.from(length.options).some(o => o.value === p.get('len'))) length.value = p.get('len');
    if (p.has('finish') && Array.from(finish.options).some(o => o.value === p.get('finish'))) finish.value = p.get('finish');
    if (!p.has('accent') && p.get('french') === '1') accent.value = 'french';
    if (p.has('accent') && accent && Array.from(accent.options).some(o => o.value === p.get('accent'))) accent.value = p.get('accent');
    if (p.has('master') && Array.from(masterSel.options).some(o => o.value === p.get('master'))) masterSel.value = p.get('master');
  }

  function renderLookCardPng() {
    const d = currentDetail();
    const out = document.createElement('canvas');
    out.width = 1080; out.height = 1350;
    const c = out.getContext('2d');

    // Card background
    c.fillStyle = '#23141D';
    c.fillRect(0, 0, 1080, 1350);
    c.strokeStyle = 'rgba(232, 182, 138, 0.45)';
    c.lineWidth = 3;
    c.strokeRect(36, 36, 1008, 1278);

    // Header + linear V monogram
    c.fillStyle = '#E8B68A';
    c.font = '500 22px system-ui, sans-serif';
    c.fillText('VENERA · MY LOOK', 80, 96);
    c.save();
    c.translate(932, 68);
    c.strokeStyle = '#E8B68A';
    c.lineWidth = 2.6;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(12, 12); c.lineTo(34, 56); c.lineTo(56, 12);
    c.stroke();
    c.strokeStyle = '#FAF5F3';
    c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(16, 12); c.lineTo(34, 48); c.lineTo(52, 12);
    c.moveTo(18, 62); c.lineTo(50, 62);
    c.stroke();
    c.restore();
    c.fillStyle = '#FFF6EE';
    c.font = '400 54px Georgia, serif';
    c.fillText(d.lookName.slice(0, 24), 80, 166);

    // Hand render framed
    c.save();
    c.beginPath();
    c.roundRect(80, 206, 920, 740, 24);
    c.clip();
    c.drawImage(canvas, 80, 145, 920, 1050);
    c.restore();

    // Specs grid
    const specs = [
      ['Форма', d.shape],
      ['Длина', d.length],
      ['Оттенок', d.colorName],
      ['Покрытие', d.finish],
      ['Дизайн', d.accent],
      ['Мастер', d.master],
    ];
    specs.forEach(([k, v], i) => {
      const col = i % 3;
      const row = Math.floor(i / 3);
      const sx = 80 + col * 315;
      const sy = 1015 + row * 98;
      c.fillStyle = 'rgba(232, 182, 138, 0.78)';
      c.font = '500 18px system-ui, sans-serif';
      c.fillText(k.toUpperCase(), sx, sy);
      c.fillStyle = '#FFF6EE';
      c.font = '500 26px system-ui, sans-serif';
      const label = String(v);
      let shown = label, size = 26;
      while (size > 20 && c.measureText(label).width > 280) {
        size -= 1; c.font = '500 ' + size + 'px system-ui, sans-serif';
      }
      while (shown.length > 1 && c.measureText(shown === label ? shown : shown + '…').width > 280) shown = shown.slice(0, -1);
      c.fillText(shown === label ? shown : shown + '…', sx, sy + 36);
    });

    // Footer disclaimer
    c.strokeStyle = 'rgba(232, 182, 138, 0.25)';
    c.beginPath(); c.moveTo(80, 1228); c.lineTo(1000, 1228); c.stroke();
    c.fillStyle = 'rgba(255, 246, 238, 0.72)';
    c.font = '400 20px system-ui, sans-serif';
    c.fillText(handBase.disclosure+' · Виртуальная примерка', 80, 1270);
    return out.toDataURL('image/png');
  }

  function triggerDownload(dataUrl, filename) {
    const link = document.createElement('a');
    link.href = dataUrl;
    if ('download' in link) link.download = filename;
    else { link.target = '_blank'; link.rel = 'noopener'; }
    document.body.append(link);
    link.click();
    link.remove();
  }

  function saveLook() {
    const d = currentDetail();
    context?.patch({lookbookName:lookNameInput.value.trim() || chosenReference?.title || '', shadeName:d.colorName, shadeHex:d.color,
      shape:d.shape, finish:d.finish, nailLength:d.length, nailAccent:d.accent,
      masterId:d.masterId || null, designQuery:new URL(buildShareUrl()).search});
  }

  function updateLook() {
    draw();
    saveLook();
  }

  // Event bindings
  [skin, color, shape, length, finish, accent, masterSel, lookNameInput].filter(Boolean).forEach(el => {
    el.addEventListener('input', () => {
      if (el === color) color.dataset.shadeName = color.value.toUpperCase();
      updateLook();
    });
  });

  // Shade library buttons
  document.querySelectorAll('[data-tryon-shade]').forEach(btn => {
    btn.addEventListener('click', () => {
      if (btn.dataset.hex) {
        color.value = btn.dataset.hex;
        color.dataset.shadeName = btn.dataset.name || btn.dataset.hex;
      }
      if (btn.dataset.finish && finish) finish.value = btn.dataset.finish;
      if (btn.dataset.accent && accent) accent.value = btn.dataset.accent;
      if (btn.dataset.shape && shape) shape.value = btn.dataset.shape;
      document.querySelectorAll('[data-tryon-shade]').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
      updateLook();
    });
  });

  // Shape visual tiles
  document.querySelectorAll('[data-shape-pick]').forEach(btn => {
    btn.addEventListener('click', () => {
      shape.value = btn.dataset.shapePick;
      updateLook();
    });
  });

  (() => {
    const tabs=[...document.querySelectorAll('[data-design-tab]')];
    const panels=[...document.querySelectorAll('[data-design-panel]')];
    if(!tabs.length||!panels.length)return;
    const select=key=>{
      tabs.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.designTab===key)));
      panels.forEach(p=>p.hidden=p.dataset.designPanel!==key);
    };
    tabs.forEach(b=>b.addEventListener('click',()=>select(b.dataset.designTab)));
    select(chosenReference ? 'details' : 'color');
    const before=get('vjDesignOriginal'),toggle=get('vjOriginalToggle');
    const keep=get('vjKeepSample'),show=get('vjShowSample'),sample=get('vjSampleImage'),mode=get('vjLacquerMode'),info=get('vjLacquerStatus');
    let original=false,showing=false,saved=null,savedBitmap=null;
    function setView(next){
      original=next==='before';
      showing=next==='sample'&&!!saved;
      before.hidden=!original;if(sample)sample.hidden=!showing;
      if(original||showing)canvas.setAttribute('aria-hidden','true');
      else canvas.removeAttribute('aria-hidden');
      toggle.setAttribute('aria-pressed',String(original));
      toggle.textContent=original?'Вернуть образ':'Без покрытия';
      if(show){show.setAttribute('aria-pressed',String(showing));show.textContent=showing?'Вернуться к Б':'Показать А';}
      if(mode)mode.textContent=original?'БЕЗ ПОКРЫТИЯ':showing?'ВАРИАНТ А':saved?'ВАРИАНТ Б':'ВАШ ОБРАЗ';
      if(showing&&saved){
        get('vjLacquerName').textContent=saved.colorName;get('vjStageSelection').textContent=saved.shape+' · '+saved.finish;get('vjLacquerDot').style.background=saved.color;
      }else if(!original){draw();}
    }
    toggle?.addEventListener('click',()=>{
      if(!original&&!before.getAttribute('src'))before.src=handArtwork.src;
      setView(original?'current':'before');
    });
    keep?.addEventListener('click',()=>{
      try{
        const data=canvas.toDataURL('image/webp',.88);
        // Place the frozen canvas on the same coordinate basis as the visible sample.
        const bitmap=document.createElement('canvas');
        bitmap.width=canvas.width;bitmap.height=canvas.height;
        bitmap.getContext('2d').drawImage(canvas,0,0);
        savedBitmap=bitmap;
        saved=currentDetail();
        if(/^#[0-9a-f]{6}$/i.test(saved.colorName)&&saved.color==='#8F163B')saved.colorName='Рубин';
        sample.src=data;sample.alt='Вариант А: '+[saved.colorName,saved.shape,saved.length,saved.finish,saved.accent].join(' · ');
        show.disabled=false;keep.textContent='Обновить А';
        setView('current');if(info)info.textContent='Вариант А сохранён для сравнения. Теперь измените настройки варианта Б.';
      }catch{if(info)info.textContent='Не удалось сохранить вариант для сравнения.';}
    });
    show?.addEventListener('click',()=>setView(showing?'current':'sample'));
    const zoom=get('vjZoomPreview'), zoomDialog=get('vjZoomDialog'), zoomCanvas=get('vjZoomCanvas');
    zoom?.addEventListener('click',()=>{
      if(!handLoaded||!zoomCanvas||typeof zoomDialog?.showModal!=='function')return;
      // The display images can still be decoding when the user requests zoom.
      const source=original?handArtwork:showing?savedBitmap:canvas;
      if(!source)return;
      const sw=source.naturalWidth||source.width,sh=source.naturalHeight||source.height;
      if(!sw||!sh)return;
      const detail=showing&&saved?saved:currentDetail();
      const summary=original?'Без покрытия':[detail.colorName,detail.shape,detail.length,detail.finish].join(' · ');
      const zoomContext=zoomCanvas.getContext('2d');if(!zoomContext)return;
      zoomContext.clearRect(0,0,zoomCanvas.width,zoomCanvas.height);
      zoomContext.filter=original?(skinFilters[skin.value]||'none'):'none';
      const crop={x:handBase.zoomCrop.x*sw/420,y:handBase.zoomCrop.y*sh/480,w:handBase.zoomCrop.w*sw/420,h:handBase.zoomCrop.h*sh/480};
      const scale=Math.min(zoomCanvas.width/crop.w,zoomCanvas.height/crop.h);
      const w=crop.w*scale,h=crop.h*scale;
      zoomContext.drawImage(source,crop.x,crop.y,crop.w,crop.h,(zoomCanvas.width-w)/2,(zoomCanvas.height-h)/2,w,h);
      zoomCanvas.setAttribute('aria-label','Крупный план: '+summary+'. '+handBase.disclosure);
      get('vjZoomDescription').textContent=summary;
      if(!zoomDialog.open)zoomDialog.showModal();
      get('vjZoomClose')?.focus();
    });
    get('vjZoomClose')?.addEventListener('click',()=>zoomDialog?.close());
    zoomDialog?.addEventListener('close',()=>zoom?.focus());

    document.querySelectorAll('.vj-design-controls input,.vj-design-controls select,.vj-design-panel button').forEach(ctrl=>{
      const clear=()=>{if(original||showing)setView('current');};
      ctrl.addEventListener('input',clear);ctrl.addEventListener('change',clear);ctrl.addEventListener('click',clear);
    });
    const sh=shape.closest('label');if(sh){sh.hidden=true;shape.tabIndex=-1;}
    // Keep the select as the single source of truth; visually replace common dropdowns with large native buttons.
    [
      [length,'Длина',[['short','Короткая'],['medium','Средняя'],['long','Длинная']]],
      [finish,'Покрытие',[['gloss','Глянец'],['matte','Матовое'],['pearl','Перламутр'],['chrome','Хром'],['magnetic','Кошачий глаз'],['glitter','Блёстки']]],
      [accent,'Акцент',[['none','Без акцента'],['french','Френч'],['microfrench','Микрофренч'],['gold','Золото']]]
    ].forEach(([field,title,values])=>{
      const group=document.createElement('div');group.className='vj-quick-setting';group.setAttribute('role','group');group.setAttribute('aria-label',title);
      const legend=document.createElement('strong');legend.textContent=title;group.append(legend);
      values.forEach(([value,text])=>{
        const chip=document.createElement('button');chip.type='button';chip.className='vj-design-tab';chip.textContent=text;
        chip.dataset.quickValue=value;chip.dataset.quickField=field.id;
        chip.addEventListener('click',()=>{field.value=value;field.dispatchEvent(new Event('input',{bubbles:true}));});
        group.append(chip);
      });
      const parent=field.closest('label');parent.after(group);parent.hidden=true;field.tabIndex=-1;
    });

  })();

  // Collection "Try in configurator" links
  document.querySelectorAll('[data-collection-try]').forEach(btn => {
    btn.addEventListener('click', () => {
      if (btn.dataset.hex) { color.value = btn.dataset.hex; color.dataset.shadeName = btn.dataset.name || btn.dataset.hex; }
      if (btn.dataset.shape) shape.value = btn.dataset.shape;
      if (btn.dataset.finish) finish.value = btn.dataset.finish;
      length.value = btn.dataset.length || 'medium';
      masterSel.value = Array.from(masterSel.options).some(o=>o.value===btn.dataset.master) ? btn.dataset.master : '';
      accent.value = btn.dataset.accent || 'none';
      if (lookNameInput && btn.dataset.collectionName) lookNameInput.value = btn.dataset.collectionName;
      if(chosenReference){chosenReference=null;const panel=get('vjInspiration');if(panel)panel.hidden=true;context?.patch({referenceId:''});}
      try {const u=new URL(location.href);u.searchParams.delete('reference');history.replaceState(null,'',u);} catch {}

      updateLook();
      document.getElementById('tryon')?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    });
  });

  function renderVariantPng() {
    const out=document.createElement('canvas');
    out.width=canvas.width;out.height=canvas.height;
    const c=out.getContext('2d');c.drawImage(canvas,0,0);
    c.fillStyle='#242025';c.fillRect(0,out.height-54,out.width,54);
    c.font='500 23px system-ui, sans-serif';c.fillStyle='#faf0ea';
    c.fillText(handBase.disclosure,26,out.height-19,out.width-52);
    return out.toDataURL('image/png');
  }

  function showPng(makePng, filename) {
    const status = get('lookShareStatus');
    try {
      const png = makePng();
      if (!png || !png.startsWith('data:image/png;base64,')) throw new Error('PNG unavailable');
      const modal = get('vjPng'), image = get('vjPngImage'), save = get('vjPngDownload');
      if (!modal || !image || !save || typeof modal.showModal !== 'function') {
        triggerDownload(png, filename); return;
      }
      image.src = png; save.href = png; save.download = filename;
      if (!modal.open) modal.showModal();
    } catch (e) {
      if (status) status.textContent = 'Не удалось создать PNG. Обновите страницу или сохраните ссылку на образ.';
    }
  }
  get('vjPngClose')?.addEventListener('click', () => get('vjPng')?.close());
  get('downloadNails')?.addEventListener('click', () => showPng(renderVariantPng, 'venera-variant.png'));
  get('downloadLookCard')?.addEventListener('click', () => showPng(renderLookCardPng, 'venera-my-look.png'));

  async function copyLookUrl(url) {
    const status = get('lookShareStatus');
    try {
      await navigator.clipboard.writeText(url);
      if (status) status.textContent = 'Ссылка на образ скопирована.';
      get('lookCopyField')?.remove();
      return;
    } catch {}
    let field = get('lookCopyField');
    if (!field) {
      field = document.createElement('input');
      field.id = 'lookCopyField';
      field.type = 'url';
      field.readOnly = true;
      field.setAttribute('aria-label', 'Ссылка на образ');
      if (!status) return;
      status.after(field);
    }
    field.value = url;
    field.focus({preventScroll:true});
    field.select();
    let copied = false;
    try { copied = document.execCommand('copy'); } catch {}
    if (copied) field.remove();
    status.textContent = copied ? 'Ссылка на образ скопирована.' : 'Выделите и скопируйте ссылку.';
  }

  get('copyLookLink')?.addEventListener('click', async () => {
    await copyLookUrl(buildShareUrl());
    if (isLocalPreview()) {
      const status=get('lookShareStatus');
      if(status)status.textContent+=' Тестовая ссылка работает только дома. Вне сети отправьте PNG.';
    }
  });

  get('shareLook')?.addEventListener('click', async () => {
    const d = currentDetail();
    const url = buildShareUrl();
    const status = get('lookShareStatus');
    if (isLocalPreview()) {
      showPng(renderLookCardPng, 'venera-my-look.png');
      if (status) status.textContent = 'Сохраните PNG, чтобы отправить образ за пределы домашней сети.';
      return;
    }
    if (navigator.share) {
      try {
        await navigator.share({ title: d.lookName + ' · Венера', text: `${d.shape}, ${d.length}, ${d.colorName}, ${d.finish}`, url });
        return;
      } catch (error) {
        if (error.name === 'AbortError') return;
      }
    }
    triggerDownload(renderLookCardPng(), 'venera-my-look.png');
    await copyLookUrl(url);
    if (status) status.textContent += ' Карточка MY LOOK подготовлена в PNG.';
  });

  const savedKey = 'venera_looks';
  function loadSavedLooks() {
    try {
      const entries = JSON.parse(localStorage.getItem(savedKey) || '[]');
      return Array.isArray(entries) ? entries.filter(e => e && typeof e.url === 'string').slice(0, 12) : [];
    } catch { return []; }
  }
  function renderSavedLooks() {
    const list = get('vjSavedList'), count = get('vjSavedCount');
    if (!list || !count) return;
    list.replaceChildren();
    let shown = 0;
    for (const item of loadSavedLooks()) {
      let u;
      try { u = new URL(item.url, location.href); } catch { continue; }
      if (!u.pathname.endsWith('/idei-manikyura.html') || !u.search) continue;
      const back = new URL(location.href);
      back.search = u.search;
      back.hash = 'tryon';
      if (typeof item.lookName === 'string') back.searchParams.set('look', item.lookName.slice(0, 28));
      const li = document.createElement('li');
      const link = document.createElement('a');
      link.href = back.toString();
      link.textContent = item.lookName || 'Мой образ';
      const detail = document.createElement('small');
      detail.textContent = [item.shape, item.length, item.colorName].filter(Boolean).join(' · ');
      li.append(link, detail);
      list.append(li);
      shown++;
    }
    count.textContent = '(' + shown + ')';
    if (!shown) {
      const empty = document.createElement('li');
      empty.textContent = 'Пока нет сохранённых образов.';
      list.append(empty);
    }
  }
  get('saveLookFav')?.addEventListener('click', () => {
    const d = currentDetail(), st = get('lookShareStatus'), url = buildShareUrl();
    try {
      const arr = loadSavedLooks().filter(e => e.url !== url || e.lookName !== d.lookName);
      arr.unshift({ ...d, url, savedAt: new Date().toISOString().slice(0, 10) });
      localStorage.setItem(savedKey, JSON.stringify(arr.slice(0, 12)));
      renderSavedLooks();
      const saved = get('vjSavedLooks'); if (saved) saved.open = true;
      if (st) st.textContent = 'Образ сохранён. Откройте его в разделе «Мои образы».';
    } catch {
      if (st) st.textContent = 'Сохраните карточку в PNG: избранное сейчас недоступно.';
    }
  });

  get('resetNails')?.addEventListener('click', () => {
    const before=get('vjOriginalToggle');if(before?.getAttribute('aria-pressed')==='true')before.click();
    skin.value = 'light';
    color.value = '#8f163b';
    color.dataset.shadeName = 'Рубин';
    shape.value = 'almond';
    length.value = 'medium';
    finish.value = 'gloss';
    if (accent) accent.value = 'none';
    masterSel.value = '';
    if (lookNameInput) lookNameInput.value = '';
    chosenReference=null;
    const ref=get('vjInspiration');
    if(ref){ref.hidden=true;get('vjInspirationPhoto')?.removeAttribute('src');}
    try {
      const url = new URL(location.href);
      ['skin','color','shade','shape','len','finish','accent','french','master','reference','look'].forEach(k=>url.searchParams.delete(k));
      url.hash='tryon';history.replaceState(null,'',url);
    } catch {}
    draw();
    context?.patch({lookbookName:'',shadeName:'',shadeHex:'',shape:'',finish:'',nailLength:'',nailAccent:'',designQuery:'',masterId:null,referenceId:''});
  });

  restoreFromUrl();
  draw();
  renderSavedLooks();
})();
