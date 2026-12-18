/* ==========================================================================
   Material 3 Expressive · Circular Wavy Progress Indicator (чистый JS + SVG)
   Порт логики androidx.compose.material3.WavyProgressIndicator.kt:
   - прогресс идёт по дуге окружности с плавным выбросом наружу (amplitude)
   - амплитуда плавно «затухает» у концов активной дуги (envelope),
     поэтому волна не обрывается, а переходит в круглые торцы
   - фаза волны живёт отдельно от прогресса и течёт непрерывно
   API: cwRing(progress, opts) -> SVG-строка; WAVY.attach(el, opts) -> контроллер
   opts: size, strokeWidth, amplitude, wavelength, waveSpeed, color, trackColor, animated
   ========================================================================== */
(function(root){
  const NS='http://www.w3.org/2000/svg';
  const DEF={size:120,strokeWidth:10,amplitude:4.5,wavelength:40,waveSpeed:1.6,color:'currentColor',trackColor:'',animated:true,gap:0,cap:'round'};

  function opt(o){return Object.assign({},DEF,o||{})}

  function pathFor(progress,O,phase){
    const cx=O.size/2,cy=O.size/2,R=(O.size-O.strokeWidth)/2-O.amplitude-1;
    const A=Math.max(0,O.amplitude), lam=Math.max(8,O.wavelength);
    const k=(2*Math.PI*R)/Math.max(6,lam);            // длина волны в радианах на окружность
    const p=Math.max(0,Math.min(1,+progress||0));
    const total=2*Math.PI;
    const span=total*Math.min(.999,p);
    if(span<=0.0001)return '';
    const steps=Math.max(18,Math.round(span*R/1.6));
    let d='';
    for(let i=0;i<=steps;i++){
      const tt=i/steps, th=-Math.PI/2+span*tt;         // начинаем сверху, идём по часовой
      // плавный «выброс»: тонкая трубка на концах и полная амплитуда в середине дуги
      const w=Math.min(1,tt/0.10, (1-tt)/0.10);
      const env=w*w*(3-2*w);
      const rr=R+A*env*Math.sin(k*th-phase);
      const x=cx+(rr-O.amplitude)*Math.cos(th);          // базовая окружность — середина волны
      const y=cy+(rr-O.amplitude)*Math.sin(th);
      d+=(i?'L':'M')+x.toFixed(2)+' '+y.toFixed(2);
    }
    return d;
  }

  function trackPath(O){
    const cx=O.size/2,cy=O.size/2,R=(O.size-O.strokeWidth)/2-O.amplitude-1;
    return `M ${cx} ${cy-R} A ${R} ${R} 0 1 1 ${cx-(0.01)} ${cy-R} `;
  }

  function svg(O,progress,phase){
    const sw=O.strokeWidth, r=(O.size/2)-sw/2;
    const pad=sw/2+1;
    return `<svg class="wcp" viewBox="0 0 ${O.size} ${O.size}" width="${O.size}" height="${O.size}" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round((progress||0)*100)}" style="overflow:visible;display:block">
      <circle class="wcp-tr" cx="${O.size/2}" cy="${O.size/2}" r="${r-O.amplitude-1}" fill="none" stroke="${O.trackColor||'currentColor'}" stroke-opacity=".22" stroke-width="${sw}" stroke-linecap="round"/>
      <path class="wcp-ac" d="${pathFor(progress,O,phase)}" fill="none" stroke="${O.color}" stroke-width="${sw}" stroke-linecap="${O.cap}" stroke-linejoin="round"/>
    </svg>`;
  }

  /* мгновенная отрисовка (без анимации): для статичных мест */
  function cwRing(progress,o){const O=opt(o);return svg(O,progress||0,0)}

  /* контроллер: плавный довод прогресса + бегущая фаза, rAF, пауза вне экрана */
  const C={items:new Map(),raf:0,last:0,reduce:false};
  try{C.reduce=matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){}
  function ensure(){if(C.raf)return;C.last=performance.now();C.raf=requestAnimationFrame(tick)}
  function tick(now){
    C.raf=0;const dt=Math.min(64,now-C.last);C.last=now;let alive=false;
    C.items.forEach((it,el)=>{
      if(!el.isConnected){C.items.delete(el);return}
      const O=it.o,t=dt/1000;
      // довод прогресса (ease-out, чтобы не «прыгало»)
      const diff=it.target-it.p;
      if(Math.abs(diff)>0.0008)it.p+=diff*Math.min(1,t*10);else it.p=it.target;
      if(O.animated)it.phase=(it.phase+O.waveSpeed*t)%(2*Math.PI);
      const p=it.p,ph=it.phase;
      if(!it.prev||Math.abs(p-it.prev.p)>0.0015||ph!==it.prev.ph||it.dirty){
        const ac=el.querySelector('.wcp-ac');if(ac)ac.setAttribute('d',pathFor(p,O,ph));
        el.setAttribute('aria-valuenow',Math.round(p*100));
        it.prev={p,ph};it.dirty=false;
      }
      alive=true;
    });
    if(alive)ensure();
  }
  function attach(el,o){
    if(typeof el==='string')el=document.querySelector(el);
    if(!el)return null;
    const O=opt(o),p=+(el.dataset.progress||0);
    el.innerHTML=svg(O,p,0);
    el.style.width=O.size+'px';el.style.height=O.size+'px';
    const it={o:O,p,target:p,phase:0,prev:null,dirty:true};
    C.items.set(el,it);
    if(O.animated&&!C.reduce&&typeof requestAnimationFrame==='function')ensure();
    it.set=v=>{it.target=Math.max(0,Math.min(1,+v||0));it.dirty=true;ensure()};
    it.setSpeed=v=>{it.o.waveSpeed=v};
    it.stop=()=>{C.items.delete(el)};
    return it;
  }
  root.cwRing=cwRing;
  /* авто-оживление всех волнистых колец в контейнере (прогресс + бегущая волна) */
  function wavyInit(root){
    if(!root||!root.querySelectorAll)return;
    root.querySelectorAll('.cpw[data-progress]').forEach(w=>{
      if(w._cw)return;
      const small=w.classList.contains('cp-mini');
      const big=w.classList.contains('cp-big');
      const sz=small?56:120, sw=small?6:(big?7:6), amp=small?1.6:(big?4.2:2.2), lam=small?26:(big?44:40);
      const p=+(w.dataset.progress||0);
      w._cw=attach(w,{size:sz,strokeWidth:sw,amplitude:amp,wavelength:lam,waveSpeed:big||small?1.3:1.0,color:'var(--p)',trackColor:'var(--sch)',animated:true});
      if(w._cw&&w._cw.set)w._cw.set(p);
    });
  }
  root.wavyInit=wavyInit;
  root.WAVY={attach,opt,pathFor,C,wavyInit};
})(window);
