// Сборка одностраничного index.html «Едулька» (шрифты и стили инлайном)
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const R=path.dirname(fileURLToPath(import.meta.url)), S=p=>fs.readFileSync(path.join(R,p),'utf8');
const APP_VER=S('src/part1_core.js').match(/const APP_VER='([^']+)'/)?.[1]||'v0.0.0';
const b64=f=>fs.readFileSync(path.join(R,'src/fonts/'+f)).toString('base64');
const fontFace=(fam,file,weight,ur)=>`@font-face{font-family:'${fam}';font-style:normal;font-weight:${weight};font-display:swap;src:url(data:font/woff2;base64,${b64(file)}) format('woff2');${ur?`unicode-range:${ur};`:''}}`;
const CYR='U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116';
const LAT='U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD';
const fonts=[
 fontFace('Unbounded','unbounded-cyr.woff2','600 900',CYR),fontFace('Unbounded','unbounded-lat.woff2','600 900',LAT),
 fontFace('Manrope','manrope-cyr.woff2','400 700',CYR),fontFace('Manrope','manrope-lat.woff2','400 700',LAT),
 fontFace('JetBrains Mono','jbmono-cyr.woff2','400 700',CYR),fontFace('JetBrains Mono','jbmono-lat.woff2','400 700',LAT)
].join('\n');
const css=S('src/style.css');
const animateChevron=S('src/vendor/animateicons-chevron-right.js');
const js=['src/vendor/supabase-js-2.120.1.js','src/wavy.js','src/part1_core.js','src/part1_shapes.js','src/part2_model.js','src/part3_ui.js','src/part4_act.js','src/supabase_pilot.js','src/recipe_import_bridge.js'].map(S).join('\n');
const html=`<!DOCTYPE html>
<html lang="ru"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Едулька ${APP_VER} — домашнее меню</title>
<meta name="description" content="Едулька — домашнее меню, холодильник, корзина и заказы для Данечки и Анечки.">
<meta name="theme-color" content="#FDFBFF">
<meta name="color-scheme" content="light dark">
<script>(function(){try{const key=window.__EDULKA_CHANNEL__==='beta'||location.pathname.split('/').includes('beta')?'edulka-beta':'edulka',saved=localStorage.getItem(key)||localStorage.getItem('dom3')||'{}',prefs=JSON.parse(saved),mode=prefs.tmode||prefs.tm||(prefs.dark?'indigo':'violet'),prefersDark=matchMedia('(prefers-color-scheme: dark)').matches,km=mode==='auto'?(prefersDark?'indigo':'yapkg'):mode,dark=km==='indigo'||km==='violet',root=document.documentElement,hue=Number(km==='yapkg'?prefs.hue:(prefs.hueBy&&prefs.hueBy[km]!=null?prefs.hueBy[km]:({cream:32,indigo:228,violet:252}[km]||prefs.hue)))||262,surface=dark?(km==='violet'?'hsl(282 44% 10%)':'hsl(222 30% 7%)'):km==='cream'?'#FBF8F1':'hsl('+hue+' 30% 98%)',ink=dark?(km==='violet'?'hsl(282 12% 90%)':'hsl(222 12% 90%)'):km==='cream'?'#28241D':'hsl('+hue+' 16% 10%)';root.style.colorScheme=dark?'dark':'light';root.style.setProperty('--s',surface);root.style.setProperty('--os',ink);document.querySelector('meta[name=theme-color]').content=surface}catch(e){document.documentElement.style.colorScheme='light';document.documentElement.style.setProperty('--s','#FDFBFF');document.documentElement.style.setProperty('--os','#28241D')}})();</script>
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Едулька">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="icon.svg" type="image/svg+xml">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/iconoir-icons/iconoir@main/css/iconoir.css">
<meta name="app-version" content="${APP_VER}">
<style>
${fonts}
${css}
</style>
</head><body>

<header>
  <div class="brand" data-a="top" id="brand">
    <div class="brand-ic" id="brandIc"></div>
    <div class="brand-tx">
      <h1 id="ttl">Меню</h1>
      <span class="ver" id="ver">ЕДУЛЬКА ${APP_VER}</span>
    </div>
  </div>
  <div class="hr">
    <button class="ib rp" id="bell" data-a="bell" aria-label="Уведомления"></button>
    <button class="role rp" id="rl" data-a="quickRole" aria-label="Быстро переключить пользователя"></button>
  </div>
</header>

<main id="v"></main>
<div id="fabw"></div>
<nav class="nav" id="nav" aria-label="Разделы"></nav>
<dialog id="introDlg" class="intro-dialog" aria-labelledby="intro-title" aria-describedby="intro-description">
  <section class="intro-card">
    <header class="intro-head">
      <div class="intro-brand"><span class="intro-mark" aria-hidden="true"><i class="iconoir-peace-hand intro-hand"></i></span><span>Знакомство</span></div>
      <button type="button" class="intro-close" data-a="introSkip" aria-label="Закрыть знакомство">×</button>
    </header>
    <div class="intro-progress" aria-hidden="true"><span></span></div>
    <div class="intro-scroll">
      <section class="intro-page" data-intro-page="1">
        <div class="intro-hero" aria-hidden="true">
          <span class="intro-ripple intro-ripple-a"></span><span class="intro-ripple intro-ripple-b"></span><span class="intro-ripple intro-ripple-c"></span>
          <img class="intro-pot" src="food.png" alt="">
          <span class="intro-feature intro-dishes"><i>🍝</i>Блюда</span>
          <span class="intro-feature intro-cart"><i>🛒</i>Корзина</span>
          <span class="intro-feature intro-timer"><i>⏱️</i>Таймер</span>
          <span class="intro-feature intro-fridge"><i>🧊</i>Холодильник</span>
          <span class="intro-feature intro-plan"><i>📅</i>План</span>
        </div>
        <div class="intro-copy">
          <p class="intro-eyebrow">Добро пожаловать</p>
          <h1 id="intro-title" tabindex="-1">Домашнее меню<br>для двоих.</h1>
          <p id="intro-description">За пару шагов настроим приложение под вашу кухню — или вы сразу перейдёте к меню.</p>
          <div class="intro-note"><span class="intro-note-icon" aria-hidden="true">!</span><p>Это знакомство можно будет снова пройти позднее во вкладке «Аккаунт».</p></div>
        </div>
      </section>
      <section class="intro-page intro-how-page" data-intro-page="2" hidden aria-labelledby="intro-how-title" aria-describedby="intro-how-description">
        <div class="intro-how">
          <h1 id="intro-how-title" tabindex="-1">Как это работает</h1>
          <p class="intro-how-lead" id="intro-how-description">Сначала повар добавляет блюда в меню. Затем — всего три шага до ужина.</p>
          <ol class="intro-steps">
            <li class="intro-step-card"><span class="intro-step-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M3 10h18l-2 10H5L3 10Z"/><path d="m8 10 4-6 4 6M9 14v3m6-3v3"/></svg><b>1</b></span><span class="intro-step-copy"><strong>Выбираете блюда</strong><small>Листаете меню и добавляете порции — калории и время считаются сами.</small></span></li>
            <li class="intro-step-card"><span class="intro-step-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="m22 2-7 20-4-9-9-4 20-7Z"/><path d="M22 2 11 13"/></svg><b>2</b></span><span class="intro-step-copy"><strong>Отправляете заказ</strong><small>Заказ сразу приходит повару — прямо в приложении.</small></span></li>
            <li class="intro-step-card"><span class="intro-step-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6M12 2v3"/></svg><b>3</b></span><span class="intro-step-copy"><strong>Готовите по шагам</strong><small>Пошаговый рецепт, нужные продукты и таймер, который не остановится.</small></span></li>
          </ol>
          <div class="intro-extras"><span class="intro-extra-icons" aria-hidden="true"><i>❄</i><i>▦</i><i>▣</i></span><span>В придачу: <b>холодильник, план на неделю</b> и свои рецепты.</span></div>
        </div>
      </section>
      <section class="intro-page intro-role-page" data-intro-page="3" hidden aria-labelledby="intro-role-title" aria-describedby="intro-role-description">
        <div class="intro-copy">
          <p class="intro-eyebrow">Шаг 3 · ваш формат</p>
          <h1 id="intro-role-title" tabindex="-1">Кто будет готовить?</h1>
          <p id="intro-role-description">Выберите режим, который подходит вам. Его можно поменять в профиле в любой момент.</p>
          <div class="intro-role-options" role="radiogroup" aria-label="Выберите роль">
            <button type="button" class="intro-role-choice" role="radio" aria-checked="false" data-a="introRolePick" data-id="guest">
              <span class="intro-role-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 10h16l-1.5 9h-13L4 10Z"/><path d="M7 7c0-1.2 1-2 2-2m3 2c0-1.2 1-2 2-2m3 2c0-1.2 1-2 2-2"/><path d="M3 10h18"/></svg></span>
              <b>Клиент</b><small>Выбирать блюда, смотреть состав и отправлять заказ.</small><span class="intro-role-check" aria-hidden="true">✓</span>
            </button>
            <button type="button" class="intro-role-choice" role="radio" aria-checked="false" data-a="introRolePick" data-id="admin">
              <span class="intro-role-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 13h16l-1.4 7H5.4L4 13Z"/><path d="M7 13V9a5 5 0 0 1 10 0v4M9 9h6"/><path d="M3 13h18"/></svg></span>
              <b>Повар</b><small>Добавлять рецепты, собирать меню и принимать заказы.</small><span class="intro-role-check" aria-hidden="true">✓</span>
            </button>
          </div>
        </div>
      </section>
    </div>
    <footer class="intro-footer">
      <button type="button" class="intro-skip" data-a="introSkip">Пропустить</button>
      <button type="button" class="intro-back" data-a="introBack" aria-label="Назад" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6M9 12h12"/></svg></button>
      <button type="button" class="intro-start" data-a="introNext"><span class="intro-start-label">Начать</span> <span class="intro-start-icon" aria-hidden="true"></span></button>
    </footer>
  </section>
</dialog>
<dialog id="dlg" aria-label="Окно"></dialog>
<dialog id="dlg2" class="mid" aria-label="Небольшое окно"></dialog>
<div id="toast" role="status" aria-live="polite" popover="manual"></div>

<script>
${js}
</script>
<script>
${animateChevron}
</script>
</body></html>`;
fs.writeFileSync(path.join(R,'index.html'),html);
console.log('index.html:',Math.round(fs.statSync(path.join(R,'index.html')).size/1024),'KB');
