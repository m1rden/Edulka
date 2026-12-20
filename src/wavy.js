/* ==========================================================================
   Material 3 Expressive · Circular Wavy Progress Indicator
   Порт геометрии из официальных исходников Google:
     androidx.compose.material3.internal.CircularWavyProgressModifiers.kt
     androidx.graphics.shapes.RoundedPolygon / RoundedCorner / Cubic / circle / star
   Идея ровно как в оригинале:
     • numVertices = max(5, round(2πr / wavelength)), r = size/2 − strokeWidth/2
     • track  = RoundedPolygon.circle(numVertices).normalized()
     • active = RoundedPolygon.star(numVertices, innerRadius .75,
                  rounding(r .35, smooth .4), innerRounding(r .5)).normalized()
     • Morph(track → active) по амплитуде (0 — круг, 1 — волнистая звезда)
     • прогресс рисуется сегментом длины дуги; фаза сдвигает сегмент по кругу
       и поворачивает его на −offset·360° — волна «бежит», не меняя прогресс
     • дорожка (track) — остаток окружности с зазором у концов прогресса
   API:
     cwRing(progress, opts) → SVG-строка (статично, для разметки)
     cwBar(progress, opts)  → SVG-строка линейного волнистого индикатора
     WAVY.attach(el, opts)  → контроллер (rAF: плавный довод прогресса + фаза)
     wavyInit(root)         → оживляет все .cpw[data-progress] в контейнере
   ========================================================================== */
(function(root){
  const PI=Math.PI, TAU=2*PI, EPS=1e-6;
  const DEF={size:120,strokeWidth:8,amplitude:1,wavelength:44,waveSpeed:14,color:'var(--p)',trackColor:'var(--sch)',animated:true,gap:4,bar:0,fullTrack:false,settle:0};

  /* ---------- векторная математика (Point из graphics-shapes) ---------- */
  const v=(x,y)=>({x,y});
  const add=(a,b)=>({x:a.x+b.x,y:a.y+b.y});
  const sub=(a,b)=>({x:a.x-b.x,y:a.y-b.y});
  const mul=(a,s)=>({x:a.x*s,y:a.y*s});
  const dot=(a,b)=>a.x*b.x+a.y*b.y;
  const len=a=>Math.hypot(a.x,a.y);
  const dir=a=>{const l=len(a);return l>EPS?{x:a.x/l,y:a.y/l}:{x:0,y:0}};
  const rot90=a=>({x:-a.y,y:a.x});
  const lerp=(a,b,t)=>a+(b-a)*t;
  const lerpP=(a,b,t)=>v(lerp(a.x,b.x,t),lerp(a.y,b.y,t));

  /* ---------- Cubic (anchor0, control0, control1, anchor1) ---------- */
  const cubic=(p0,c0,c1,p1)=>[p0.x,p0.y,c0.x,c0.y,c1.x,c1.y,p1.x,p1.y];
  const straightLine=(a,b)=>cubic(a,v(lerp(a.x,b.x,1/3),lerp(a.y,b.y,1/3)),v(lerp(a.x,b.x,2/3),lerp(a.y,b.y,2/3)),b);
  const reverseC=c=>[c[6],c[7],c[4],c[5],c[2],c[3],c[0],c[1]];
  function circularArc(center,p0,p1){                          // Cubic.circularArc
    const p0d=dir(sub(p0,center)),p1d=dir(sub(p1,center));
    const rp0=rot90(p0d),rp1=rot90(p1d);
    const clockwise=dot(rp0,sub(p1,center))>=0;
    const cosa=dot(p0d,p1d);
    if(cosa>0.999)return straightLine(p0,p1);
    const k=len(sub(p0,center))*4/3*(Math.sqrt(2*(1-cosa))-Math.sqrt(1-cosa*cosa))/(1-cosa)*(clockwise?1:-1);
    return cubic(p0,add(p0,mul(rp0,k)),sub(p1,mul(rp1,k)),p1);
  }
  function lineIntersection(p0,d0,p1,d1){                      // RoundedCorner.lineIntersection
    const rd1=rot90(d1),den=dot(d0,rd1);
    if(Math.abs(den)<EPS)return null;
    const num=dot(sub(p1,p0),rd1);
    if(Math.abs(den)<EPS*Math.abs(num))return null;
    return add(p0,mul(d0,num/den));
  }

  /* ---------- RoundedCorner: скругление вершины тремя кривыми ---------- */
  function roundedCorner(p0,p1,p2,rounding){
    const v01=sub(p0,p1),v21=sub(p2,p1),d01=len(v01),d21=len(v21);
    let d1=v(0,0),d2=v(0,0),cornerRadius=0,smoothing=0,cosAngle=0,sinAngle=0,expectedRoundCut=0;
    if(d01>0&&d21>0){
      d1=dir(v01);d2=dir(v21);
      cornerRadius=(rounding&&rounding.radius)||0;
      smoothing=(rounding&&rounding.smoothing)||0;
      cosAngle=dot(d1,d2);
      sinAngle=Math.sqrt(Math.max(0,1-cosAngle*cosAngle));
      expectedRoundCut=sinAngle>1e-3?cornerRadius*(cosAngle+1)/sinAngle:0;
    }
    const expectedCut=(1+smoothing)*expectedRoundCut;
    const actualSmoothing=allowed=>allowed>expectedCut?smoothing:allowed>expectedRoundCut?smoothing*(allowed-expectedRoundCut)/(expectedCut-expectedRoundCut):0;
    function flanking(cut,smoothVal,corner,sideStart,csi,ocsi,cc,actualR){
      const sd=dir(sub(sideStart,corner));
      const curveStart=add(corner,mul(sd,cut*(1+smoothVal)));
      const p=lerpP(csi,mul(add(csi,ocsi),.5),smoothVal);
      const curveEnd=add(cc,mul(dir(sub(p,cc)),actualR));
      const tangent=rot90(sub(curveEnd,cc));
      const anchorEnd=lineIntersection(sideStart,sd,curveEnd,tangent)||csi;
      const anchorStart=mul(add(curveStart,mul(anchorEnd,2)),1/3);
      return cubic(curveStart,anchorStart,anchorEnd,curveEnd);
    }
    function getCubics(c0,c1){
      const cut=Math.min(c0,c1);
      if(expectedRoundCut<EPS||cut<EPS||cornerRadius<EPS)return [straightLine(p1,p1)];
      const actualRoundCut=Math.min(cut,expectedRoundCut);
      const sm0=actualSmoothing(c0),sm1=actualSmoothing(c1);
      const actualR=cornerRadius*actualRoundCut/expectedRoundCut;
      const centerDistance=Math.sqrt(actualR*actualR+actualRoundCut*actualRoundCut);
      const center=add(p1,mul(dir(mul(add(d1,d2),.5)),centerDistance));
      const csi0=add(p1,mul(d1,actualRoundCut)),csi2=add(p1,mul(d2,actualRoundCut));
      const f0=flanking(actualRoundCut,sm0,p1,p0,csi0,csi2,center,actualR);
      const f2=reverseC(flanking(actualRoundCut,sm1,p1,p2,csi2,csi0,center,actualR));
      return [f0,circularArc(center,v(f0[6],f0[7]),v(f2[0],f2[1])),f2];
    }
    return {getCubics,expectedRoundCut,expectedCut};
  }

  /* ---------- RoundedPolygon: вершины + скругления → кубики ---------- */
  function roundedPolygon(vertices, perVertexRounding){
    const n=vertices.length;
    const corners=[],adj=[];
    for(let i=0;i<n;i++){
      const prev=vertices[(i+n-1)%n],cur=vertices[i],next=vertices[(i+1)%n];
      const rc=roundedCorner(prev,cur,next,perVertexRounding[i]);
      corners.push(rc);
      adj.push(rc.expectedRoundCut);
    }
    const cutAdjusts=[];
    for(let i=0;i<n;i++){
      const eR=corners[i].expectedRoundCut+corners[(i+1)%n].expectedRoundCut;
      const eC=corners[i].expectedCut+corners[(i+1)%n].expectedCut;
      const sideSize=len(sub(vertices[i],vertices[(i+1)%n]));
      cutAdjusts.push(eR>sideSize?[sideSize/eR,0]:eC>sideSize?[1,(sideSize-eR)/(eC-eR)]:[1,1]);
    }
    const cubicLists=[];
    for(let i=0;i<n;i++){
      const cuts=[];
      for(let delta=0;delta<=1;delta++){
        const [roundRatio,cutRatio]=cutAdjusts[(i+n-1+delta)%n];
        cuts.push(corners[i].expectedRoundCut*roundRatio+(corners[i].expectedCut-corners[i].expectedRoundCut)*cutRatio);
      }
      cubicLists.push(corners[i].getCubics(cuts[0],cuts[1]));
    }
    const out=[];
    for(let i=0;i<n;i++){
      for(const c of cubicLists[i])out.push(c);
      const last=cubicLists[i][cubicLists[i].length-1];
      const firstNext=cubicLists[(i+1)%n][0];
      out.push(straightLine(v(last[6],last[7]),v(firstNext[0],firstNext[1])));
    }
    return out;
  }
  function circlePoly(num){                                    // RoundedPolygon.Companion.circle
    const theta=PI/num,R=1/Math.cos(theta),verts=[],roundings=[];
    for(let i=0;i<num;i++){const a=TAU*i/num;verts.push(v(R*Math.cos(a),R*Math.sin(a)));roundings.push({radius:1,smoothing:0})}
    return roundedPolygon(verts,roundings);
  }
  function starPoly(num){                                      // RoundedPolygon.Companion.star
    const outer=1,inner=.75,rOut={radius:.35,smoothing:.4},rIn={radius:.5,smoothing:0};
    const verts=[],roundings=[];
    for(let i=0;i<num;i++){
      let a=TAU*i/num;verts.push(v(outer*Math.cos(a),outer*Math.sin(a)));roundings.push(rOut);
      a=TAU*(i+.5)/num;verts.push(v(inner*Math.cos(a),inner*Math.sin(a)));roundings.push(rIn);
    }
    return roundedPolygon(verts,roundings);
  }
  function polyBounds(cubics){
    let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
    for(const c of cubics)for(let i=0;i<8;i+=2){
      if(c[i]<x0)x0=c[i];if(c[i]>x1)x1=c[i];
      if(c[i+1]<y0)y0=c[i+1];if(c[i+1]>y1)y1=c[i+1];
    }
    return {x0,y0,x1,y1};
  }
  function normalizePoly(cubics){                              // RoundedPolygon.normalized()
    const b=polyBounds(cubics),w=b.x1-b.x0,h=b.y1-b.y0,side=Math.max(w,h);
    const ox=(side-w)/2-b.x0,oy=(side-h)/2-b.y0;
    return cubics.map(c=>c.map((val,i)=>((val+(i%2?oy:ox))/side)));
  }
  /* сэмплирование кубиков в замкнутый полилинию одинаковой параметризации */
  function samplePoly(cubics,count){
    const flat=[];                                            // сырые точки по кубикам
    const per=Math.max(6,Math.ceil(count/Math.max(1,cubics.length)));
    for(const c of cubics){
      for(let s=0;s<per;s++){
        const t=s/per,mt=1-t;
        const b0=mt*mt*mt,b1=3*mt*mt*t,b2=3*mt*t*t,b3=t*t*t;
        flat.push(v(b0*c[0]+b1*c[2]+b2*c[4]+b3*c[6],b0*c[1]+b1*c[3]+b2*c[5]+b3*c[7]));
      }
    }
    // равномерно по длине дуги
    const cum=[0];
    for(let i=1;i<=flat.length;i++){cum.push(cum[i-1]+len(sub(flat[i%flat.length],flat[i-1])))}
    const total=cum[cum.length-1],pts=[];
    let j=0;
    for(let i=0;i<count;i++){
      const target=total*i/count;
      while(j<cum.length-2&&cum[j+1]<target)j++;
      const seg=cum[j+1]-cum[j]||1,t=(target-cum[j])/seg;
      pts.push(lerpP(flat[j],flat[(j+1)%flat.length],t));
    }
    return pts;
  }
  const SHAPES=new Map();
  function shapesFor(num,wantMorph){
    const key=num+(wantMorph?'m':'c');
    if(SHAPES.has(key))return SHAPES.get(key);
    const N=Math.max(120,Math.min(360,num*8));
    const circle=normalizePoly(circlePoly(num));
    let star=null;
    if(wantMorph)star=normalizePoly(starPoly(num));
    const sh={circle:star?samplePoly(circle,N):samplePoly(circle,N),star:star?samplePoly(star,N):null,num};
    SHAPES.set(key,sh);
    return sh;
  }
  /* Morph: интерполяция двух одинаково параметризованных контуров */
  function morphPoints(sh,amp){
    if(!sh.star||amp<=0)return sh.circle;
    if(amp>=1)return sh.star;
    return sh.circle.map((p,i)=>lerpP(p,sh.star[i],amp));
  }
  function cumLengths(pts){
    const cum=[0];
    for(let i=1;i<=pts.length;i++)cum.push(cum[i-1]+len(sub(pts[i%pts.length],pts[i-1])));
    return cum;
  }
  function pointAt(pts,cum,dist){
    const L=cum[cum.length-1];
    let d=((dist%L)+L)%L;
    let lo=0,hi=cum.length-1;
    while(hi-lo>1){const mid=(lo+hi)>>1;if(cum[mid]<=d)lo=mid;else hi=mid}
    const seg=cum[hi]-cum[lo]||1;
    return lerpP(pts[lo%pts.length],pts[hi%pts.length],(d-cum[lo])/seg);
  }
  /* сегмент контура между расстояниями s..e (как PathMeasure.getSegment) */
  function segmentPath(pts,cum,s,e,cx,cy,rotDeg){
    const L=cum[cum.length-1];
    if(e<=s)L;
    const span=e-s;
    if(span<=0.01)return '';
    const steps=Math.max(6,Math.min(240,Math.ceil(span/Math.max(.5,L/220))));
    const cs=Math.cos(rotDeg*PI/180),sn=Math.sin(rotDeg*PI/180);
    let d='';
    for(let i=0;i<=steps;i++){
      const p=pointAt(pts,cum,s+span*i/steps);
      const x=p.x-cx,y=p.y-cy;
      const rx=x*cs-y*sn+cx,ry=x*sn+y*cs+cy;
      d+=(i?'L':'M')+rx.toFixed(2)+' '+ry.toFixed(2);
    }
    return d;
  }

  /* ---------- Отрисовка кругового индикатора ---------- */
  function circleGeom(O){
    const cx=O.size/2,cy=O.size/2;
    const r=Math.max(4,O.size/2-O.strokeWidth/2);
    const numVertices=Math.max(5,Math.round(TAU*r/Math.max(6,O.wavelength)));
    const sh=shapesFor(numVertices,true);
    const k=(O.size-O.strokeWidth)/Math.max(.0001,1);         // normalized 0..1 → px
    return {cx,cy,cum:cumLengths(sh.circle),scale:k,sh,numVertices};
  }
  function scaledPts(pts,scale,off){
    return pts.map(p=>({x:p.x*scale+off,y:p.y*scale+off}));
  }
  let GKEY='',GCACHE=null;
  function geom(O){
    const key=[O.size,O.strokeWidth,O.wavelength].join('|');
    if(key!==GKEY){GCACHE=circleGeom(O);GKEY=key}
    return GCACHE;
  }
  function ringSVG(O,progress,offset){
    const g=geom(O),sw=O.strokeWidth,size=O.size;
    const off=sw/2;
    const amp=Math.max(0,Math.min(1,O.amplitude));
    const p=Math.max(0,Math.min(1,progress));
    const circlePts=scaledPts(g.sh.circle,g.scale,off);
    const circleCum=cumLengths(circlePts);
    const Lc=circleCum[circleCum.length-1];
    /* прогресс: морф круг→звезда по амплитуде, сегмент 0..p, сдвинутый фазой и повёрнутый на −offset·360° */
    const shapePts=scaledPts(morphPoints(g.sh,amp),g.scale,off);
    const shapeCum=cumLengths(shapePts);
    const Ls=shapeCum[shapeCum.length-1];
    const stop=p*Ls,shift=offset*Ls;
    const rot=-(offset*360)%360-90;
    let acD='';
    if(p>=0.999){
      acD=segmentPath(shapePts,shapeCum,0,Ls,g.cx,g.cy,rot);
    }else if(p>0.0005){
      acD=segmentPath(shapePts,shapeCum,shift,stop+shift,g.cx,g.cy,rot);
    }
    /* дорожка: полное полупрозрачное кольцо (полный круг) или остаток с зазором */
    let trD='';
    if(O.fullTrack){
      trD=segmentPath(circlePts,circleCum,0,Lc,g.cx,g.cy,-90);
    }else{
      const spacing=Math.min(stop,O.gap+sw/2);
      const tStart=p*Lc+spacing,tStop=Lc-spacing;
      trD=tStop>tStart?segmentPath(circlePts,circleCum,tStart,tStop,g.cx,g.cy,-90):'';
    }
    return `<svg class="wcp" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(p*100)}" style="overflow:visible;display:block">
      ${trD?`<path class="wcp-tr" d="${trD}" fill="none" stroke="${O.trackColor||'currentColor'}" stroke-opacity="${O.fullTrack?'.5':'.35'}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>`:''}
      ${acD?`<path class="wcp-ac" d="${acD}" fill="none" stroke="${O.color}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>`:''}
    </svg>`;
  }

  /* ---------- Линейный волнистый индикатор (загрузки/полосы) ---------- */
  function cwBar(progress,opts){
    const O=Object.assign({w:220,h:16,strokeWidth:6,amplitude:1,wavelength:28,waveSpeed:14,color:'var(--p)',trackColor:'var(--sch)'},opts||{});
    const p=Math.max(0,Math.min(1,+progress||0));
    const cy=O.h/2;
    const amp=(O.h-O.strokeWidth)/2;
    const y=cy+amp*.75;
    let tr=`<path d="M ${O.strokeWidth/2} ${y} L ${O.w-O.strokeWidth/2} ${y}" fill="none" stroke="${O.trackColor}" stroke-opacity=".35" stroke-width="${O.strokeWidth}" stroke-linecap="round"/>`;
    const x0=O.strokeWidth/2,x1=Math.max(x0,O.w*p);
    if(p<=0)return`<svg class="wbp" viewBox="0 0 ${O.w} ${O.h}" role="progressbar" aria-valuenow="0" aria-valuemin="0" aria-valuemax="100" style="display:block;width:100%;height:${O.h}px">${tr}</svg>`;
    const k=TAU/O.wavelength;
    let d='';const steps=Math.max(8,Math.ceil((x1-x0)/3));
    for(let i=0;i<=steps;i++){
      const t=i/steps,x=x0+(x1-x0)*t;
      const env=Math.min(1,t/0.08,(1-t)/0.08);
      const yy=y+amp*Math.max(0,env)*Math.sin(k*x);
      d+=(i?'L':'M')+x.toFixed(1)+' '+yy.toFixed(2);
    }
    return`<svg class="wbp" viewBox="0 0 ${O.w} ${O.h}" role="progressbar" aria-valuenow="${Math.round(p*100)}" aria-valuemin="0" aria-valuemax="100" style="display:block;width:100%;height:${O.h}px">${tr}<path class="wbp-ac" d="${d}" fill="none" stroke="${O.color}" stroke-width="${O.strokeWidth}" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  }

  /* ---------- Контроллер: rAF, плавный прогресс, бегущая фаза ---------- */
  const C={items:new Map(),raf:0,last:0,reduce:false};
  try{C.reduce=matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){}
  function ensure(){if(C.raf)return;C.last=(typeof performance!=='undefined'?performance.now():Date.now());C.raf=requestAnimationFrame(tick)}
  function tick(now){
    C.raf=0;
    let alive=false;
    C.items.forEach((it,el)=>{
      if(!el.isConnected){C.items.delete(el);return}
      const O=it.o;
      const dt=Math.min(64,now-(C.last||now))||16;
      const t=dt/1000;
      C.cur=it;
      const diff=it.target-it.p;
      if(Math.abs(diff)>0.0006)it.p+=diff*Math.min(1,t*8);else it.p=it.target;
      if(O.settle){
        // один проход: волна бежит, пока полоса заполняется, затем замедляется и замирает
        if(it.spin===undefined)it.spin=1;
        if(it.p>=it.target-0.001)it.spin=Math.max(0,it.spin-t/Math.max(.4,O.settle));
        if(it.spin>0){
          const g=geom(O);
          const dur=Math.max(80,(O.wavelength/Math.max(.1,O.waveSpeed))*1000*g.numVertices)/1000;
          it.phase=(it.phase+t/dur*it.spin)%1;
        }
      }else if(O.animated&&!C.reduce){
        // период = (длина волны / скорость) · число вершин — как в startOffsetAnimation()
        const g=geom(O);
        const dur=Math.max(80,(O.wavelength/Math.max(.1,O.waveSpeed))*1000*g.numVertices)/1000;
        it.phase=(it.phase+t/dur)%1;
      }
      if(!it.prev||Math.abs(it.p-it.prev.p)>0.0012||it.phase!==it.prev.ph||it.dirty||(O.settle&&it.spin>0&&it.spin<1)){
        paint(el,it);
        it.prev={p:it.p,ph:it.phase};it.dirty=false;
      }
      const still=O.settle&&it.spin<=0&&Math.abs(it.target-it.p)<0.001&&!it.dirty;
      if(!still)alive=true;
    });
    if(alive)ensure();
  }
  function paint(el,it){
    const O=it.o;
    if(el.dataset.bar){el.innerHTML=cwBar(it.p,{w:O.w,h:O.h,strokeWidth:O.strokeWidth,amplitude:O.amplitude,wavelength:O.wavelength,color:O.color,trackColor:O.trackColor});return}
    el.innerHTML=ringSVG(O,it.p,it.phase);
    if(el.closest?.('m3e-circular-progress')){const svg=el.querySelector('svg');if(svg){svg.setAttribute('aria-hidden','true');svg.removeAttribute('role');svg.removeAttribute('aria-valuemin');svg.removeAttribute('aria-valuemax');svg.removeAttribute('aria-valuenow')}}
  }
  function attach(el,o){
    if(typeof el==='string')el=el&&document.querySelector(el);
    if(!el)return null;
    const O=Object.assign({},DEF,o||{});
    const p=+(el.dataset.progress||0);
    el.style.width=O.size+'px';el.style.height=O.size+'px';
    const it={o:O,p:O.settle?0:p,target:p,phase:0,prev:null,dirty:true,spin:O.settle?1:undefined};
    paint(el,it);
    C.items.set(el,it);
    if((O.animated||O.force||O.settle)&&!C.reduce&&typeof requestAnimationFrame==='function')ensure();
    it.set=x=>{it.target=Math.max(0,Math.min(1,+x||0));it.dirty=true;if(C.reduce){it.p=it.target;paint(el,it);it.prev={p:it.p,ph:it.phase};it.dirty=false;return}ensure()};
    it.stop=()=>{C.items.delete(el)};
    return it;
  }
  function cwRing(progress,o){
    const O=Object.assign({},DEF,o||{});
    if(O.bar)return cwBar(progress,O);
    return ringSVG(O,Math.max(0,Math.min(1,+progress||0)),0);
  }
  /*
   * M3 Expressive indeterminate linear indicator, ported from the official AndroidX implementation:
   * androidx.compose.material3.internal.LinearWavyProgressModifiers.kt and
   * androidx.compose.material3.ProgressIndicator.kt (AOSP, Apache-2.0).
   * https://github.com/androidx/androidx/blob/androidx-main/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/internal/LinearWavyProgressModifiers.kt
   * Geometry is the same alternating quadratic path; the two active segments use the same
   * 1750ms keyframe timings/easing and the wave phase advances one 20px wavelength per second.
   */
  function m3BezierY(x,x1=.3,y1=0,x2=.8,y2=.15){
    const curve=(t,a,b)=>3*(1-t)*(1-t)*t*a+3*(1-t)*t*t*b+t*t*t;
    const slope=(t,a,b)=>3*(1-t)*(1-t)*a+6*(1-t)*t*(b-a)+3*t*t*(1-b);
    let t=x;
    for(let i=0;i<6;i++){const dx=curve(t,x1,x2)-x,ds=slope(t,x1,x2);if(Math.abs(dx)<1e-6||Math.abs(ds)<1e-6)break;t=Math.max(0,Math.min(1,t-dx/ds))}
    let lo=0,hi=1;for(let i=0;i<12;i++){const v=curve(t,x1,x2);if(Math.abs(v-x)<1e-7)break;if(v<x)lo=t;else hi=t;t=(lo+hi)/2}
    return curve(t,y1,y2);
  }
  function m3Keyframe(time,delay,duration){if(time<=delay)return 0;if(time>=delay+duration)return 1;return m3BezierY((time-delay)/duration)}
  function attachM3IndeterminateLinear(el){
    if(el._m3Wavy)return;
    const NS='http://www.w3.org/2000/svg',height=Math.max(1,+el.dataset.h||10),stroke=Math.max(1,+el.dataset.sw||4),trackStroke=stroke,gap=4,wavelength=Math.max(1,+el.dataset.wl||20),cycle=1750;
    const svg=document.createElementNS(NS,'svg');svg.setAttribute('aria-hidden','true');svg.setAttribute('preserveAspectRatio','none');svg.style.cssText=`display:block;width:100%;height:${height}px;overflow:hidden`;
    const makePath=(className,color,width)=>{const p=document.createElementNS(NS,'path');p.setAttribute('class',className);p.setAttribute('fill','none');p.setAttribute('stroke',color);p.setAttribute('stroke-width',String(width));p.setAttribute('stroke-linecap','round');p.setAttribute('stroke-linejoin','round');svg.appendChild(p);return p};
    const track=makePath('m3w-track','var(--pc)',trackStroke),lineA=makePath('m3w-active','var(--p)',stroke),lineB=makePath('m3w-active','var(--p)',stroke),measure=makePath('m3w-measure','none',0);
    measure.setAttribute('visibility','hidden');el.replaceChildren(svg);el.style.display='block';el.style.width='100%';el.style.height=height+'px';
    let pathWidth=0,pathLength=0,pathScale=1,lastWidth=0,raf=0;
    const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
    function rebuild(){
      const width=el.getBoundingClientRect().width;if(width<1)return;
      if(Math.abs(width-lastWidth)<.25)return;
      lastWidth=width;const half=wavelength/2,mid=height/2;let ax=half,cx=half/2,cy=height-stroke,d=`M 0 ${mid}`,lastX=0;
      while(ax<=width+wavelength*2){d+=` Q ${cx} ${cy+mid} ${ax} ${mid}`;lastX=ax;ax+=half;cx+=half;cy=-cy}
      measure.setAttribute('d',d);lineA.setAttribute('d',d);lineB.setAttribute('d',d);
      svg.setAttribute('viewBox',`0 0 ${width} ${height}`);
      try{pathLength=measure.getTotalLength();pathWidth=measure.getBBox().width||lastX}catch{pathLength=0;pathWidth=lastX}
      pathScale=pathLength/Math.max(1e-6,pathWidth);
    }
    function updateSegment(path,startX,endX,waveShift){
      const from=(startX+waveShift)*pathScale,to=(endX+waveShift)*pathScale,len=Math.max(0,to-from),rest=Math.max(.001,pathLength-len);
      path.setAttribute('stroke-dasharray',`${len} ${rest}`);path.setAttribute('stroke-dashoffset',`${-from}`);
      path.setAttribute('transform',`translate(${-waveShift} 0) scale(1 1)`);
    }
    function frame(now){
      if(!el.isConnected){if(observer)observer.disconnect();return}
      rebuild();if(pathLength>0&&pathWidth>0){
        const width=lastWidth,elapsed=Math.max(0,now-start),time=elapsed%cycle,waveShift=(elapsed%1000)/1000*wavelength,capWidth=height>width?0:Math.max(stroke/2,trackStroke/2),mid=height/2;
        const tails=[m3Keyframe(time,250,1000),m3Keyframe(time,900,850)],heads=[m3Keyframe(time,0,1000),m3Keyframe(time,650,850)];
        const fractions=[[tails[0],heads[0]],[tails[1],heads[1]]];
        let gapNow=gap,nextEnd=width-capWidth,trackD=`M ${nextEnd} ${mid}`;
        for(let i=0;i<fractions.length;i++){
          const [tail,head]=fractions[i],barTail=tail*width,barHead=head*width;
          if(i===0){gapNow=barHead<capWidth?0:Math.min(barHead-capWidth,gap);}
          const adjustedHead=clamp(barHead,capWidth,width-capWidth),adjustedTail=clamp(barTail,capWidth,width-capWidth),visible=barHead>=capWidth,spacing=visible?gapNow+capWidth*2:gapNow;
          if(head>tail){
            const path=i===0?lineA:lineB;
            updateSegment(path,adjustedTail,adjustedHead,waveShift);
            path.style.display='';
          }else (i===0?lineA:lineB).style.display='none';
          if(nextEnd>adjustedHead+spacing)trackD+=` L ${Math.max(capWidth,adjustedHead+spacing)} ${mid}`;
          if(barHead>barTail){nextEnd=Math.max(capWidth,adjustedTail-spacing);trackD+=` M ${nextEnd} ${mid}`}
        }
        if(nextEnd>capWidth)trackD+=` L ${capWidth} ${mid}`;
        track.setAttribute('d',trackD);
      }
      raf=requestAnimationFrame(frame);
    }
    const start=performance.now(),reduce=(()=>{try{return matchMedia('(prefers-reduced-motion: reduce)').matches}catch{return false}})();
    let observer=null;
    if(typeof ResizeObserver==='function'){observer=new ResizeObserver(rebuild);observer.observe(el)}
    el._m3Wavy={stop(){cancelAnimationFrame(raf);observer?.disconnect()}};
    rebuild();
    if(reduce){
      // Keep a calm static segment when the OS requests reduced motion.
      const width=lastWidth,cap=height>width?0:stroke/2;updateSegment(lineA,width*.12,width*.46,0);lineB.style.display='none';track.setAttribute('d',`M ${width-cap} ${height/2} L ${width*.52} ${height/2} M ${width*.06} ${height/2} L ${cap} ${height/2}`);
    }else raf=requestAnimationFrame(frame);
  }
  /* Determinate AndroidX linear path: keep the true quadratic wave and animate its
     PathMeasure segment with SVG stroke dashes (no per-frame getPointAtLength calls). */
  const M3WAVE_PHASE=new Map(),M3WAVE_PROGRESS=new Map();
  function attachM3DeterminateLinear(el){
    if(el._m3Determinate)return;
    const NS='http://www.w3.org/2000/svg',height=Math.max(10,+el.dataset.h||14),stroke=Math.max(3,+el.dataset.sw||8),trackStroke=stroke,wavelength=Math.max(8,+el.dataset.wl||22),waveSpeed=wavelength*.68,gap=4,amplitude=.72,endInset=Math.max(0,+el.dataset.endInset||0);
    const svg=document.createElementNS(NS,'svg');svg.setAttribute('aria-hidden','true');svg.setAttribute('preserveAspectRatio','none');svg.style.cssText=`display:block;width:100%;height:${height}px;overflow:hidden`;
    const makePath=(color,width)=>{const p=document.createElementNS(NS,'path');p.setAttribute('fill','none');p.setAttribute('stroke',color);p.setAttribute('stroke-width',String(width));p.setAttribute('stroke-linecap','round');p.setAttribute('stroke-linejoin','round');svg.appendChild(p);return p};
    const track=makePath('var(--sch)',trackStroke),active=makePath('var(--p)',stroke),measure=makePath('none',0);measure.setAttribute('visibility','hidden');measure.setAttribute('stroke-width','0');
    el.replaceChildren(svg);el.style.display='block';el.style.width='100%';el.style.height=height+'px';
    const targetInitial=Math.max(0,Math.min(1,+el.dataset.progress||0)),skipEntry=el.dataset.noEntry==='1';
    const waveKey=el.dataset.waveKey||'',phase0=waveKey?(M3WAVE_PHASE.get(waveKey)||0):0,previousProgress=waveKey?M3WAVE_PROGRESS.get(waveKey):undefined;let width=0,pathLength=0,pathWidth=0,pathScale=1,raf=0,observer=null,p=Number.isFinite(previousProgress)?previousProgress:(skipEntry?targetInitial:0),target=targetInitial,fromP=p,changeAt=performance.now(),start=performance.now();
    const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
    function rebuild(){
      const w=el.getBoundingClientRect().width;if(w<1)return;
      if(Math.abs(w-width)<.25&&pathLength>0)return;
      width=w;svg.setAttribute('viewBox',`0 0 ${width} ${height}`);
      const mid=height/2,half=wavelength/2;let anchor=half,control=half/2,controlY=(height-stroke)*amplitude,d=`M 0 ${mid}`,lastX=0;
      while(anchor<=width+wavelength*2){d+=` Q ${control} ${mid+controlY} ${anchor} ${mid}`;lastX=anchor;anchor+=half;control+=half;controlY=-controlY}
      measure.setAttribute('d',d);active.setAttribute('d',d);
      try{pathLength=measure.getTotalLength();pathWidth=measure.getBBox().width||lastX}catch{pathLength=0;pathWidth=lastX}
      pathScale=pathLength/Math.max(1e-6,pathWidth);
    }
    function segment(from,to,shift){
      const a=clamp((from+shift)*pathScale,0,pathLength),b=clamp((to+shift)*pathScale,a,pathLength),len=b-a;
      if(len<.15){active.style.display='none';return}
      active.style.display='';active.setAttribute('stroke-dasharray',`${len} ${Math.max(.001,pathLength-len)}`);active.setAttribute('stroke-dashoffset',String(-a));active.setAttribute('transform',`translate(${-shift} 0)`);
    }
    function frame(now){
      if(!el.isConnected){cancelAnimationFrame(raf);observer?.disconnect();return}
      if(!width)rebuild();if(!width){if(!reduced)raf=requestAnimationFrame(frame);return}
      const t=reduced?1:clamp((now-changeAt)/620,0,1),eased=1-Math.pow(1-t,3);p=fromP+(target-fromP)*eased;
      const cap=height>width?0:Math.max(stroke/2,trackStroke/2),head=p*Math.max(0,width-endInset),tail=0,adjHead=clamp(head,cap,width-cap),adjTail=clamp(tail,cap,width-cap);
      const trackGap=head<cap?0:Math.min(head-cap,gap),visible=head>=cap,spacing=visible?trackGap+cap*2:trackGap;
      let next=width-cap,trackD=`M ${next} ${height/2}`;
      if(next>adjHead+spacing)trackD+=` L ${Math.max(cap,adjHead+spacing)} ${height/2}`;
      if(head>tail){next=Math.max(cap,adjTail-spacing);trackD+=` M ${next} ${height/2}`}
      if(next>cap)trackD+=` L ${cap} ${height/2}`;
      track.setAttribute('d',trackD);
      const phase=(phase0+(now-start)/1000*waveSpeed)%wavelength;if(waveKey){M3WAVE_PHASE.set(waveKey,phase);M3WAVE_PROGRESS.set(waveKey,p);if(M3WAVE_PHASE.size>120)M3WAVE_PHASE.delete(M3WAVE_PHASE.keys().next().value);if(M3WAVE_PROGRESS.size>120)M3WAVE_PROGRESS.delete(M3WAVE_PROGRESS.keys().next().value)}segment(adjTail,adjHead,phase);
      if(!reduced)raf=requestAnimationFrame(frame);
    }
    const reduced=(()=>{try{return matchMedia('(prefers-reduced-motion: reduce)').matches}catch{return false}})();
    if(typeof ResizeObserver==='function'){observer=new ResizeObserver(()=>{rebuild();if(reduced)frame(performance.now())});observer.observe(el)}
    el._m3Determinate={set(value){fromP=p;target=clamp(+value||0,0,1);changeAt=performance.now();if(!reduced&&!raf)raf=requestAnimationFrame(frame);else if(reduced)frame(performance.now())},stop(){cancelAnimationFrame(raf);raf=0;observer?.disconnect()}};
    rebuild();frame(start);
    if(!reduced&&!raf)raf=requestAnimationFrame(frame);
  }
  function wavyInit(root){
    if(!root||!root.querySelectorAll)return;
    root.querySelectorAll('.cpw[data-progress]').forEach(w=>{
      if(w._cw)return;
      const small=w.classList.contains('cp-mini'),big=w.classList.contains('cp-big');
      const size=small?56:(big?216:120);
      const sw=small?5:(big?10:7);
      const lam=small?22:(big?46:34);
      const p=+(w.dataset.progress||0);
      const settle=w.dataset.settle?+w.dataset.settle:0;
      w._cw=attach(w,{size,strokeWidth:sw,amplitude:1,wavelength:lam,waveSpeed:big?16:small?12:10,color:'var(--p)',trackColor:'var(--sch)',
        animated:!settle,settle:settle,fullTrack:w.dataset.track==='full'});
      if(w._cw&&w._cw.set)w._cw.set(p);
    });
    root.querySelectorAll('.wbp-live[data-mode="indeterminate"]').forEach(attachM3IndeterminateLinear);
    root.querySelectorAll('.wbp-live[data-mode="determinate"]').forEach(attachM3DeterminateLinear);
    root.querySelectorAll('.wbp-live[data-progress]:not([data-mode="indeterminate"]):not([data-mode="determinate"])').forEach(w=>{
      if(w._cw)return;
      w.style.width='';w.style.height='';
      const wd=Math.max(120,w.clientWidth||220);
      w._cw=attach(w,{bar:1,w:wd,h:+w.dataset.h||16,strokeWidth:+w.dataset.sw||6,amplitude:1,wavelength:+w.dataset.wl||28,waveSpeed:18,color:'var(--p)',trackColor:'var(--sch)',animated:true});
      w._cw.set(+(w.dataset.progress||0));
    });
  }
  root.cwRing=cwRing;root.cwBar=cwBar;root.wavyInit=wavyInit;
  root.WAVY={attach,opt:O=>Object.assign({},DEF,O||{}),morphPoints,circlePoly,starPoly,shapesFor,C};
  if(root.customElements&&!root.customElements.get('m3e-circular-progress')){
    class M3ECircularProgress extends root.HTMLElement{
      static get observedAttributes(){return['value','shape','thickness','amplitude','wavelength','wave-speed','data-size','data-settle','data-track']}
      connectedCallback(){
        this.style.display='inline-block';this.style.position='relative';this.style.flex='none';this.style.verticalAlign='middle';
        this.setAttribute('role','progressbar');this.setAttribute('aria-valuemin','0');this.setAttribute('aria-valuemax','100');
        this._canvas=document.createElement('span');this._canvas.className='m3e-circular-canvas';this._canvas.style.cssText='display:block;width:100%;height:100%';this.replaceChildren(this._canvas);this._sync(true);
      }
      disconnectedCallback(){this._cw?.stop?.();this._cw=null}
      attributeChangedCallback(name,oldValue,newValue){if(oldValue!==newValue&&this.isConnected)this._sync(name!=='value')}
      get value(){return this.hasAttribute('value')?Math.max(0,Math.min(1,+this.getAttribute('value')||0)):undefined}
      set value(v){if(v==null)this.removeAttribute('value');else this.setAttribute('value',String(v))}
      get shape(){return this.getAttribute('shape')||'flat'}set shape(v){this.setAttribute('shape',v==='wavy'?'wavy':'flat')}
      get thickness(){return this.getAttribute('thickness')||'default'}set thickness(v){this.setAttribute('thickness',v==='thick'?'thick':'default')}
      get amplitude(){return this._amplitudeFn||(this.hasAttribute('amplitude')?+this.getAttribute('amplitude'):undefined)}set amplitude(v){if(typeof v==='function'){this._amplitudeFn=v;this._sync(true)}else{this._amplitudeFn=null;this.setAttribute('amplitude',String(v))}}
      get wavelength(){return +this.getAttribute('wavelength')||undefined}set wavelength(v){this.setAttribute('wavelength',String(v))}
      get waveSpeed(){return +this.getAttribute('wave-speed')||undefined}set waveSpeed(v){this.setAttribute('wave-speed',String(v))}
      _sync(rebuild){
        if(!this._canvas)return;
        const determinate=this.hasAttribute('value'),p=determinate?this.value:.25,shape=this.getAttribute('shape')==='wavy'?'wavy':'flat';
        const size=Math.max(24,+this.getAttribute('data-size')||this.clientWidth||52),settle=Math.max(0,+this.getAttribute('data-settle')||0);
        let amplitude=this._amplitudeFn?Math.max(0,Math.min(1,+this._amplitudeFn(p)||0)):(this.hasAttribute('amplitude')?Math.max(0,Math.min(1,+this.getAttribute('amplitude')||0)):(shape==='wavy'?(determinate&&(p<=.1||p>=.95)?0:1):0));
        const O={size,strokeWidth:this.getAttribute('thickness')==='thick'?8:4,amplitude,wavelength:Math.max(8,+this.getAttribute('wavelength')||Math.max(16,size*.72)),waveSpeed:Math.max(.1,+this.getAttribute('wave-speed')||14),color:'var(--p)',trackColor:'var(--sch)',animated:!determinate||(shape==='wavy'&&!settle),settle,fullTrack:this.getAttribute('data-track')==='full'};
        this.setAttribute('aria-valuemin','0');this.setAttribute('aria-valuemax','100');
        if(determinate)this.setAttribute('aria-valuenow',String(Math.round(p*100)));else this.removeAttribute('aria-valuenow');
        if(rebuild||!this._cw){this._cw?.stop?.();this._cw=root.WAVY.attach(this._canvas,O);this._canvas.style.width='100%';this._canvas.style.height='100%';this._cw?.set?.(p)}
        else if(this._cw){this._cw.o.amplitude=amplitude;this._cw.o.animated=O.animated;this._cw.o.settle=settle;this._cw.set(p)}
        const svg=this._canvas.querySelector('svg');if(svg){svg.setAttribute('aria-hidden','true');svg.removeAttribute('role');svg.removeAttribute('aria-valuemin');svg.removeAttribute('aria-valuemax');svg.removeAttribute('aria-valuenow')}
      }
    }
    root.customElements.define('m3e-circular-progress',M3ECircularProgress);
  }
})(window);
