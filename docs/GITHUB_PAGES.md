# Опубликовать Едульку на GitHub Pages

В репозитории уже лежат самодостаточный `index.html`, манифест, service worker и иконки, а `.github/workflows/pages.yml` автоматически публикует `main` в Pages после включения Pages.

## Почему сейчас не могу включить Pages сам

Этот репозиторий сейчас **private**, а GitHub API не разрешил включить Pages в его настройках. Нужен один шаг от владельца: сделать репозиторий public (бесплатный вариант) либо оставить private на тарифе, который поддерживает private Pages.

## Включение

1. На GitHub откройте **Settings → General → Danger Zone → Change repository visibility** и выберите **Public** (либо оставьте private, если ваш план включает GitHub Pages для private-репозиториев).
2. Откройте **Settings → Pages** и выберите источник **GitHub Actions**.
3. Слейте изменения в `main` или вручную запустите **Actions → Deploy GitHub Pages → Run workflow**.
4. После успешного запуска сайт будет доступен по адресу **https://m1rden.github.io/HomeMenu/**.

Публикуется последний `index.html`, который собирается из исходников командой `node build.mjs`; Pages-workflow также подхватывает `manifest.webmanifest`, `sw.js` и иконки из корня. Отдельно workflow `release.yml` при публикации тега вида `v7.3` пересобирает приложение и прикладывает `index.html` к GitHub Release.

## Важно про данные

Браузер считает `file://` и GitHub Pages разными сайтами, поэтому у них раздельные `localStorage` и IndexedDB. Перед переносом данных экспортируйте JSON в **Аккаунт → Данные → Экспорт в файл**, откройте Pages-версию и импортируйте его там. При включённой синхронизации Яндекс Диска устройства смогут объединять данные через общий файл.
