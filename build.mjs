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
const js=['src/wavy.js','src/part1_core.js','src/part1_shapes.js','src/part2_model.js','src/part3_ui.js','src/part4_act.js','src/recipe_import_bridge.js'].map(S).join('\n');
const html=`<!DOCTYPE html>
<html lang="ru"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Едулька ${APP_VER} — домашнее меню</title>
<meta name="description" content="Едулька — домашнее меню, холодильник, корзина и заказы для Данечки и Анечки.">
<meta name="theme-color" content="#FDFBFF">
<meta name="color-scheme" content="light dark">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Едулька">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="icon.svg" type="image/svg+xml">
<meta name="app-version" content="${APP_VER}">
<script src="https://accounts.google.com/gsi/client" async defer></script>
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
    <button class="role rp" id="rl" data-a="tab" data-id="4"></button>
  </div>
</header>

<main id="v"></main>
<div id="fabw"></div>
<nav class="nav" id="nav" aria-label="Разделы"></nav>
<dialog id="dlg" aria-label="Окно"></dialog>
<dialog id="dlg2" class="mid" aria-label="Небольшое окно"></dialog>
<div id="toast" role="status" aria-live="polite" popover="manual"></div>

<script>
${js}
</script>
</body></html>`;
fs.writeFileSync(path.join(R,'index.html'),html);
console.log('index.html:',Math.round(fs.statSync(path.join(R,'index.html')).size/1024),'KB');
