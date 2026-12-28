// Сборка одностраничного index.html «Едулька» (шрифты и стили инлайном)
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const R=path.dirname(fileURLToPath(import.meta.url)), S=p=>fs.readFileSync(path.join(R,p),'utf8');
const APP_VER=S('src/part1_core.js').match(/const APP_VER='([^']+)'/)?.[1]||'v0.0.0';
const APP_UPDATE_NOTE=S('src/part1_core.js').match(/const APP_UPDATE_NOTE='([^']+)'/)?.[1]||'Обновление Едульки.';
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
const guidePages=S('src/onboarding-pages.html');
const animateOnboarding=S('src/vendor/animateicons-onboarding.js');
const js=['src/vendor/supabase-js-2.120.1.js','src/wavy.js','src/part1_core.js','src/part1_shapes.js','src/part2_model.js','src/part3_ui.js','src/vendor/qrcode-generator-1.4.4.js','src/vendor/jsqr-1.4.0.js','src/part4_act.js','src/supabase_pilot.js','src/recipe_import_bridge.js'].map(S).join('\n');
const html=`<!DOCTYPE html>
<html lang="ru"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Едулька ${APP_VER} — домашнее меню</title>
<meta name="description" content="Едулька — домашнее меню, холодильник, корзина и заказы для Данечки и Анечки.">
<meta name="theme-color" content="#FDFBFF">
<meta name="color-scheme" content="light dark">
<script>(function(){try{const key=window.__EDULKA_CHANNEL__==='beta'||location.pathname.split('/').includes('beta')?'edulka-beta':'edulka',saved=localStorage.getItem(key)||localStorage.getItem('dom3')||'{}',prefs=JSON.parse(saved),mode=prefs.tmode||prefs.tm||(prefs.dark?'indigo':'yapkg'),prefersDark=matchMedia('(prefers-color-scheme: dark)').matches,km=mode==='auto'?(prefersDark?'indigo':'yapkg'):mode,dark=km==='indigo'||km==='violet',root=document.documentElement,hue=Number(km==='yapkg'?prefs.hue:(prefs.hueBy&&prefs.hueBy[km]!=null?prefs.hueBy[km]:({cream:32,indigo:228,violet:252}[km]||prefs.hue)))||225,surface=dark?(km==='violet'?'hsl(282 44% 10%)':'hsl(222 30% 7%)'):km==='cream'?'#FBF8F1':'hsl('+hue+' 30% 98%)',ink=dark?(km==='violet'?'hsl(282 12% 90%)':'hsl(222 12% 90%)'):km==='cream'?'#28241D':'hsl('+hue+' 16% 10%)';root.style.colorScheme=dark?'dark':'light';root.style.setProperty('--s',surface);root.style.setProperty('--os',ink);document.querySelector('meta[name=theme-color]').content=surface}catch(e){document.documentElement.style.colorScheme='light';document.documentElement.style.setProperty('--s','#FDFBFF');document.documentElement.style.setProperty('--os','#28241D')}})();</script>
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
          <span class="onboard-film-grain" aria-hidden="true"></span>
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
${guidePages}
    </div>
    <footer class="intro-footer">
      <button type="button" class="intro-skip" data-a="introSkip">Пропустить</button>
      <div class="intro-footer-leading"><button type="button" class="intro-back" data-a="introBack" aria-label="Назад" hidden><span class="intro-back-icon" aria-hidden="true"></span></button><button type="button" class="intro-gallery" data-a="guideScanImage" aria-label="Выбрать QR-код из галереи" title="Выбрать QR-код из галереи" hidden><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="3"></rect><circle cx="8.5" cy="8.5" r="1.5"></circle><path d="m21 15-5-5L5 21"></path></svg></button></div>
      <input class="guide-qr-file" type="file" data-guide-qr-file accept="image/*" aria-label="Выберите изображение с QR-кодом" tabindex="-1">
      <div class="guide-choice-actions guide-choice-footer-actions" hidden><button type="button" class="guide-primary-button" data-a="guideRoute" data-id="13"><span data-guide-icon="qr"></span>Да, QR-код у меня</button><button type="button" class="guide-secondary-button" data-a="guideRoute" data-id="12">Пока нет</button></div>
      <button type="button" class="intro-start" data-a="introNext"><span class="intro-start-label">Начать</span> <span class="intro-start-icon" aria-hidden="true"></span></button>
    </footer>
  </section>
</dialog>
<dialog id="dlg" aria-label="Окно"></dialog>
<dialog id="dlg2" class="mid" aria-label="Небольшое окно"></dialog>
<dialog id="webUpdateDialog" class="web-update-dialog" aria-labelledby="web-update-title"></dialog>
<dialog id="avatarEditorDialog" class="avatar-editor-dialog" aria-labelledby="avatar-editor-title"></dialog>
<div id="toast" role="status" aria-live="polite" popover="manual"></div>

<script>
${js}
</script>
<script>
${animateOnboarding}
</script>
</body></html>`;
fs.writeFileSync(path.join(R,'index.html'),html);
fs.writeFileSync(path.join(R,'app-version.json'),JSON.stringify({version:APP_VER,notes:APP_UPDATE_NOTE}));
console.log('index.html:',Math.round(fs.statSync(path.join(R,'index.html')).size/1024),'KB');
